"""Pure helpers for the FRC CAD reference knowledge base (stdlib only, Python 3.9+).

Parsers, the markdown chunker, era rules, RRF fusion, and HTTP clients for the mw1max model
endpoints (embeddings on Ollama :9444, rerank on llama.cpp :9445). No model ever runs locally.
"""
from __future__ import annotations

import hashlib
import json
import os
import re
import time
import urllib.error
import urllib.request
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Optional, Sequence, Tuple

REPO = Path(__file__).resolve().parents[1]

MECHANISM_KINDS = ("swerve", "tank", "elevator", "arm-pivot", "wrist", "telescope", "intake-ground",
                   "intake-funnel", "shooter", "hood", "turret", "indexer", "end-effector", "climber",
                   "dumper", "bumper", "electronics")

QUERY_PREFIX = ("Instruct: Given a question about FRC robot CAD, retrieve passages and image captions "
                "that answer it\nQuery: ")

GENERIC_FIT_CHECKLIST = [
    "Clears the frame perimeter and bumper zone in every position it moves through.",
    "Every bolt can be reached with a tool after assembly.",
    "Every belt and chain has a way to tension it.",
    "Every bearing is captured on both sides.",
    "Every shaft is retained axially (collars, snap rings or shaft-end screws).",
    "No interference: nothing passes through another part.",
    "Each motor has a wire path to the bellypan.",
    "Proportions match the reference images.",
    # user design review of Test Robot, 2026-12-11 (kb/curated/facts/cad-practice.json)
    "Every COTS part (wheels, shafts, bearings, pulleys, sprockets, gears, gearboxes, motors, spacers) is inserted "
    "from FRCDesignLib, not modelled; anything modelled in its place is named '(placeholder)' and listed in REFERENCES.md.",
    "Every part you model has a material (6061-T6, polycarbonate, steel, or printed3d for printed parts).",
    "Box tube is oriented as in the references: 2x1 drive rails stand 2\" tall with the 1\" face up.",
]

EMBED_BATCH = 32
RERANK_MAX_CHARS = 1000  # mw1max llama.cpp reranker: batch 512 tokens for query + document
RERANK_MIN_CHARS = 250   # floor for the halving retry on "too large"
USER_AGENT = "frc-cad-reference/0.1 (personal research)"

DEFAULTS = {
    "KB_DATABASE_URL": "postgresql://kb:kb@127.0.0.1:5433/frc_kb",
    "KB_EMBED_URL": "https://mw1max.tailb804be.ts.net:9444/v1",
    "KB_EMBED_MODEL": "qwen3-embedding:4b",
    "KB_EMBED_DIMS": "2560",
    "KB_RERANK_URL": "https://mw1max.tailb804be.ts.net:9445/v1/rerank",
    "KB_RERANK_MODEL": "Qwen3-Reranker-0.6B-Q8",
}


class ModelError(RuntimeError):
    """An embedding or rerank request failed (unreachable, HTTP error, bad reply)."""


class NotFound(RuntimeError):
    """An HTTP GET returned 404 or 410."""


class FetchError(RuntimeError):
    """An HTTP GET failed for another reason."""


@dataclass(frozen=True)
class Config:
    db_url: str
    embed_url: str
    embed_model: str
    embed_key: Optional[str]
    rerank_url: str
    rerank_model: str
    embed_dims: int = 2560


def read_dotenv(path: Path = REPO / ".env") -> Dict[str, str]:
    out: Dict[str, str] = {}
    if path.exists():
        for line in path.read_text().splitlines():
            name, sep, value = line.strip().partition("=")
            if sep and name.strip() and not name.strip().startswith("#"):
                out[name.strip()] = value.strip().strip("\"'")
    return out


def load_config(env: Optional[Dict[str, str]] = None) -> Config:
    """Config from `env` exactly when given; otherwise os.environ overlaid on the repo .env."""
    if env is None:
        env = dict(read_dotenv())
        env.update(os.environ)
    get = lambda k: env.get(k) or DEFAULTS.get(k)  # noqa: E731
    return Config(db_url=get("KB_DATABASE_URL"), embed_url=get("KB_EMBED_URL"),
                  embed_model=get("KB_EMBED_MODEL"), embed_key=env.get("KB_EMBED_API_KEY") or None,
                  rerank_url=get("KB_RERANK_URL"), rerank_model=get("KB_RERANK_MODEL"),
                  embed_dims=int(get("KB_EMBED_DIMS")))


def era(year: Optional[int]) -> str:
    if not year:
        return "unknown"
    if year >= 2023:
        return "modern"
    if year == 2022:
        return "transition"
    return "legacy"


_KIND_PATTERNS = {
    "swerve": r"\bswerve|maxswerve|\bmk4i?\b|\bmk5n?\b|\bx2i\b|\bsds\b",
    "tank": r"tank drive|west coast|\bwcd\b|differential drive",
    "elevator": r"elevator|cascade|continuous rigging|carriage",
    "arm-pivot": r"\barms?\b|\bpivot",
    "wrist": r"\bwrist",
    "telescope": r"telescop",
    "intake-ground": r"\bintake|slap-?down|over[- ]the[- ]bumper|ground pick",
    "intake-funnel": r"funnel|human player station|station intake|\bchute",
    "shooter": r"shooter|flywheel|launcher",
    "hood": r"\bhood\b",
    "turret": r"turret",
    "indexer": r"indexer|hopper|serializer|\bfeeder|conveyor|dye.?rotor|spindexer",
    "end-effector": r"end[- ]effector|\bclaw\b|gripper|manipulator",
    "climber": r"\bclimb|\bhang(er|ing)?\b|\bwinch",
    "dumper": r"dumper|\bdump\b",
    "bumper": r"\bbumpers?\b",
    "electronics": r"belly ?pan|electronics|\bpdh\b|\bpdp\b|roborio|wiring|\bradio\b",
}


def guess_kinds(text: str) -> List[str]:
    low = text.lower()
    return [k for k in MECHANISM_KINDS if re.search(_KIND_PATTERNS[k], low)]


_ONSHAPE_RE = re.compile(r"([\w-]+\.onshape\.com)/documents/([0-9a-f]{24})"
                         r"(?:/([wvm])/([0-9a-f]{24})(?:/e/([0-9a-f]{24}))?)?")


def parse_onshape_url(url: str) -> Optional[dict]:
    """{"host", "did", "wvm", "wvmid", "eid"} for cad.onshape.com and enterprise (*.onshape.com) links."""
    m = _ONSHAPE_RE.search(url or "")
    if not m:
        return None
    return {"did": m.group(2), "wvm": m.group(3), "host": m.group(1), "wvmid": m.group(4), "eid": m.group(5)}


def content_hash(text: str) -> str:
    return hashlib.sha256(" ".join(text.split()).encode()).hexdigest()


_HEADING_RE = re.compile(r"^(#{1,6})\s+(.*?)\s*#*\s*$")
_IMPORT_RE = re.compile(r"^\s*(import\s.+\sfrom\s|import\s+['\"]|export\s)")
_MD_IMG_RE = re.compile(r"!\[([^\]]*)\]\(([^)\s]+)(?:\s+\"[^\"]*\")?\)")
_MD_LINK_RE = re.compile(r"(?<!!)\[([^\]]+)\]\([^)\s]+\)")
_TAG_RE = re.compile(r"</?[A-Za-z][\w.-]*(?:\s[^<>]*?)?/?>")
_SRC_TAG_RE = re.compile(r"<(?:img|[A-Z][\w.]*)\b[^>]*?\bsrc=\"([^\"]+)\"[^>]*>")


def _attr(tag: str, name: str) -> Optional[str]:
    m = re.search(r'\b%s="([^"]*)"' % name, tag)
    return m.group(1) if m else None


def _clean_inline(line: str) -> str:
    """Markdown/MDX line to plain text: images become [image: alt], tags keep only a title or alt."""
    line = _MD_IMG_RE.sub(lambda m: " [image: %s] " % m.group(1) if m.group(1) else " ", line)
    line = _MD_LINK_RE.sub(lambda m: m.group(1), line)

    def tag(m):
        title, alt = _attr(m.group(0), "title"), _attr(m.group(0), "alt")
        if title:
            return " %s " % title
        if alt:
            return " [image: %s] " % alt
        return " "
    return _TAG_RE.sub(tag, line)


def _strip_frontmatter(text: str) -> str:
    text = text.lstrip("\ufeff")
    if text.startswith("---"):
        end = text.find("\n---", 3)
        if end != -1:
            return text[end + 4:]
    return text


def frontmatter_title(text: str) -> Optional[str]:
    text = text.lstrip("\ufeff")
    if not text.startswith("---"):
        return None
    end = text.find("\n---", 3)
    m = re.search(r"^title:\s*(.+?)\s*$", text[:end if end != -1 else None], re.M)
    return m.group(1).strip("\"'") if m else None


def _split_long(paragraph: str, max_chars: int) -> List[str]:
    out, cur = [], ""
    for word in paragraph.split(" "):
        while len(word) > max_chars:  # pathological unbroken token
            if cur:
                out.append(cur)
                cur = ""
            out.append(word[:max_chars])
            word = word[max_chars:]
        if not cur:
            cur = word
        elif len(cur) + 1 + len(word) <= max_chars:
            cur += " " + word
        else:
            out.append(cur)
            cur = word
    if cur:
        out.append(cur)
    return out


def _pack(paragraphs: List[str], max_chars: int) -> List[str]:
    chunks, cur = [], ""
    for p in paragraphs:
        pieces = _split_long(p, max_chars) if len(p) > max_chars else [p]
        for piece in pieces:
            if not cur:
                cur = piece
            elif len(cur) + 2 + len(piece) <= max_chars:
                cur += "\n\n" + piece
            else:
                chunks.append(cur)
                cur = piece
    if cur:
        chunks.append(cur)
    return chunks


def chunk_markdown(text: str, max_chars: int = 1600) -> List[dict]:
    """Split markdown/MDX into [{"heading": "H1 › H2", "body"}], each body at most max_chars."""
    text = re.sub(r"<!--.*?-->", "", _strip_frontmatter(text), flags=re.S)  # kb headers and authoring notes
    stack: List[Tuple[int, str]] = []
    sections: List[Tuple[str, List[str]]] = []
    lines: List[str] = []

    def flush():
        heading = " › ".join(t for _, t in stack)
        paragraphs = [" ".join(p.split()) if not p.lstrip().startswith("```") else p.strip()
                      for p in re.split(r"\n\s*\n", "\n".join(lines))]
        paragraphs = [p for p in paragraphs if p.strip()]
        if paragraphs:
            sections.append((heading, paragraphs))
        lines.clear()

    in_fence = False
    for line in text.splitlines():
        if line.strip().startswith("```"):
            in_fence = not in_fence
        if not in_fence:
            m = _HEADING_RE.match(line)
            if m:
                flush()
                level = len(m.group(1))
                while stack and stack[-1][0] >= level:
                    stack.pop()
                stack.append((level, m.group(2)))
                continue
            if _IMPORT_RE.match(line):
                continue
            line = _clean_inline(line)
        lines.append(line)
    flush()
    return [{"heading": h, "body": body} for h, paras in sections for body in _pack(paras, max_chars)]


def rrf(rankings: Sequence[Sequence], k: int = 60) -> List[tuple]:
    """Reciprocal rank fusion: [(id, score)] by descending score; ties keep first appearance."""
    scores: Dict = {}
    for ranking in rankings:
        for rank, item in enumerate(ranking, start=1):
            scores[item] = scores.get(item, 0.0) + 1.0 / (k + rank)
    return sorted(scores.items(), key=lambda kv: -kv[1])


def _post_json(url: str, body: dict, key: Optional[str], timeout: int) -> dict:
    headers = {"Content-Type": "application/json"}
    if key:
        headers["Authorization"] = "Bearer " + key
    req = urllib.request.Request(url, data=json.dumps(body).encode(), headers=headers, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return json.loads(resp.read())
    except urllib.error.HTTPError as exc:
        raise ModelError("HTTP %d from %s: %s" % (exc.code, url, exc.read()[:300].decode("utf-8", "replace")))
    except (urllib.error.URLError, OSError, ValueError) as exc:
        raise ModelError("cannot use %s: %s" % (url, exc))


def embed(texts: Sequence[str], cfg: Config, *, query: bool = False) -> List[List[float]]:
    """Embed texts on the configured endpoint, serially in batches of 32. Raises ModelError."""
    url = cfg.embed_url.rstrip("/") + "/embeddings"
    out: List[List[float]] = []
    for start in range(0, len(texts), EMBED_BATCH):
        batch = [(QUERY_PREFIX + t) if query else t for t in texts[start:start + EMBED_BATCH]]
        reply = _post_json(url, {"model": cfg.embed_model, "input": batch}, cfg.embed_key, timeout=180)
        try:
            data = sorted(reply["data"], key=lambda d: d["index"])
            vecs = [d["embedding"] for d in data]
        except (KeyError, TypeError) as exc:
            raise ModelError("bad embedding reply: %s" % exc)
        if len(vecs) != len(batch):
            raise ModelError("asked for %d embeddings, got %d" % (len(batch), len(vecs)))
        out.extend(vecs)
    return out


def rerank(query: str, docs: Sequence[str], cfg: Config, top_n: int) -> List[Tuple[int, float]]:
    """[(doc index, relevance score)] best first. Documents are cut to RERANK_MAX_CHARS. Raises ModelError."""
    limit = RERANK_MAX_CHARS
    while True:  # dense text can exceed the server's token batch even at the default cut: halve and retry
        body = {"model": cfg.rerank_model, "query": query, "documents": [d[:limit] for d in docs], "top_n": top_n}
        try:
            reply = _post_json(cfg.rerank_url, body, cfg.embed_key, timeout=120)
            break
        except ModelError as exc:
            if "too large" not in str(exc) or limit // 2 < RERANK_MIN_CHARS:
                raise
            limit //= 2
    try:
        results = [(int(r["index"]), float(r["relevance_score"])) for r in reply["results"]]
    except (KeyError, TypeError, ValueError) as exc:
        raise ModelError("bad rerank reply: %s" % exc)
    return sorted(results, key=lambda r: -r[1])


def http_get(url: str, *, ua: str = USER_AGENT, timeout: int = 30, retry_429_wait: float = 60.0) -> bytes:
    """GET with a fixed User-Agent. 429: wait and retry once. 404/410: NotFound. Else FetchError."""
    for attempt in range(2):
        req = urllib.request.Request(url, headers={"User-Agent": ua})
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return resp.read()
        except urllib.error.HTTPError as exc:
            if exc.code in (404, 410):
                raise NotFound("%d %s" % (exc.code, url))
            if exc.code == 429 and attempt == 0:
                time.sleep(retry_429_wait)
                continue
            raise FetchError("HTTP %d %s" % (exc.code, url))
        except (urllib.error.URLError, OSError) as exc:
            raise FetchError("%s: %s" % (url, exc))
    raise FetchError("HTTP 429 twice %s" % url)


GAMES = {2014: "Aerial Assist", 2015: "Recycle Rush", 2016: "Stronghold", 2017: "Steamworks", 2018: "Power Up",
         2019: "Destination: Deep Space", 2020: "Infinite Recharge", 2021: "Infinite Recharge",
         2022: "Rapid React", 2023: "Charged Up", 2024: "Crescendo", 2025: "Reefscape", 2026: "Rebuilt"}

_SPECTRUM_RE = re.compile(r'<script type="application/json" id="cad-entries-snapshot">(.*?)</script>', re.S)


def _int_or_none(value) -> Optional[int]:
    try:
        n = int(str(value).strip())
    except (TypeError, ValueError):
        return None
    return n or None


def parse_spectrum(html: str) -> List[dict]:
    """Robots from Spectrum 3847's CAD collection page (its embedded cad-entries-snapshot JSON)."""
    m = _SPECTRUM_RE.search(html)
    if not m:
        raise ValueError("no cad-entries-snapshot JSON in the Spectrum page")
    out = []
    for e in json.loads(m.group(1)):
        team = _int_or_none(e.get("team"))
        if team is None:
            continue
        links = [l for l in (e.get("links") or []) if isinstance(l, str) and l.strip()]
        out.append({"team": team, "year": _int_or_none(e.get("year")), "team_name": e.get("teamName") or None,
                    "description": (e.get("description") or "Robot").strip(), "format": e.get("format") or None,
                    "links": links, "onshape": [p for p in map(parse_onshape_url, links) if p]})
    return out


FRCDESIGN_BASE = "https://frcdesign.org/"


def frcdesign_url(rel_path: str) -> str:
    """Site URL for a docs file: src/content/docs/<path>.md(x) -> https://frcdesign.org/<path>/."""
    p = rel_path.replace("\\", "/")
    if p.startswith("src/content/docs/"):
        p = p[len("src/content/docs/"):]
    p = re.sub(r"\.mdx?$", "", p)
    if p == "index":
        return FRCDESIGN_BASE
    if p.endswith("/index"):
        p = p[: -len("/index")]
    return FRCDESIGN_BASE + p + "/"


def extract_md_images(text: str) -> List[Tuple[str, str, str]]:
    """[(alt, ref, heading)] for every markdown image and src= tag, in order, outside code fences."""
    text = _strip_frontmatter(text)
    stack: List[Tuple[int, str]] = []
    out: List[Tuple[str, str, str]] = []
    in_fence = False
    for line in text.splitlines():
        if line.strip().startswith("```"):
            in_fence = not in_fence
            continue
        if in_fence:
            continue
        m = _HEADING_RE.match(line)
        if m:
            level = len(m.group(1))
            while stack and stack[-1][0] >= level:
                stack.pop()
            stack.append((level, m.group(2)))
            continue
        heading = " › ".join(t for _, t in stack)
        found = [(mm.start(), mm.group(1), mm.group(2)) for mm in _MD_IMG_RE.finditer(line)]
        found += [(mm.start(), _attr(mm.group(0), "alt") or "", mm.group(1)) for mm in _SRC_TAG_RE.finditer(line)]
        out += [(alt, ref, heading) for _, alt, ref in sorted(found)]
    return out


_CARD_RE = re.compile(r"<CustomCard\b[^>]*>")


def featurescript_cards(text: str) -> List[Tuple[str, str, str]]:
    """[(title, href, nearest heading)] for each <CustomCard> on frcdesign's FeatureScripts page."""
    out, heading = [], ""
    for line in text.splitlines():
        m = _HEADING_RE.match(line)
        if m:
            heading = m.group(2)
        for card in _CARD_RE.finditer(line):
            title = _attr(card.group(0), "title")
            if title:
                out.append((title, _attr(card.group(0), "href") or "", heading))
    return out


RASTER_OK = (".png", ".jpg", ".jpeg")


def caption_input_plan(path: str, width: Optional[int]) -> Tuple[str, Optional[str]]:
    """How to feed an image to the vision model: ("skip", why) | ("convert", None) | ("as-is", None).

    SVG is skipped. Anything that is not PNG/JPEG, wider than 1024 px, or of unknown width is converted
    to a JPEG of at most 1024 px (with macOS `sips`, not a model).
    """
    ext = os.path.splitext(path)[1].lower()
    if ext == ".svg":
        return ("skip", "svg is not a raster image")
    if ext not in RASTER_OK or width is None or width > 1024:
        return ("convert", None)
    return ("as-is", None)


_VTT_TIME_RE = re.compile(r"^(\d+):(\d\d):(\d\d)\.(\d{3})\s+-->\s+(\d+):(\d\d):(\d\d)\.(\d{3})")
_VTT_TAG_RE = re.compile(r"<[^>]+>")


def _vtt_seconds(h, m, s, ms) -> float:
    return int(h) * 3600 + int(m) * 60 + int(s) + int(ms) / 1000.0


def parse_vtt(text: str) -> List[Tuple[float, float, str]]:
    """[(start, end, new text)] from WebVTT, dropping the rolling repeats of YouTube auto-captions.

    Each cue's words are appended after removing the longest prefix that repeats the end of what has
    already been emitted, so "A", "A B", "B C" yields "A", "B", "C".
    """
    cues: List[Tuple[float, float, List[str]]] = []
    for line in text.replace("\r\n", "\n").split("\n"):
        m = _VTT_TIME_RE.match(line.strip())
        if m:
            cues.append((_vtt_seconds(*m.groups()[:4]), _vtt_seconds(*m.groups()[4:]), []))
        elif cues and line.strip():
            cues[-1][2].append(line)
    out: List[Tuple[float, float, str]] = []
    emitted: List[str] = []
    for start, end, lines in cues:
        words = " ".join(_VTT_TAG_RE.sub("", l) for l in lines).split()
        if not words:
            continue
        overlap = 0
        for k in range(min(len(words), len(emitted), 40), 0, -1):
            if emitted[-k:] == words[:k]:
                overlap = k
                break
        new = words[overlap:]
        if new:
            emitted.extend(new)
            out.append((start, end, " ".join(new)))
    return out


def _mmss(seconds: float) -> str:
    s = int(round(seconds))
    return "%02d:%02d" % (s // 60, s % 60)


def transcript_windows(cues: Sequence[Tuple[float, float, str]], seconds: int = 60,
                       chapters: Optional[Sequence[dict]] = None, max_chars: int = 1600) -> List[dict]:
    """Group cues into chunks {"heading", "body", "start"}: by chapter when given, else fixed windows.

    Headings are "[mm:ss–mm:ss]" or "<chapter> [mm:ss–mm:ss]"; long groups split into max_chars pieces.
    """
    if not cues:
        return []
    end_all = max(c[1] for c in cues)
    if chapters:
        bounds = [(float(c["start_time"]), c.get("title") or "") for c in chapters]
    else:
        bounds = [(float(t), "") for t in range(0, int(end_all) + 1, seconds)]
    out = []
    for i, (start, title) in enumerate(bounds):
        stop = bounds[i + 1][0] if i + 1 < len(bounds) else float("inf")
        text = " ".join(t for s, _, t in cues if start <= s < stop)
        if not text:
            continue
        shown_stop = min(stop, end_all) if chapters else start + seconds
        heading = ("%s [%s–%s]" % (title, _mmss(start), _mmss(shown_stop))).strip()
        for body in _split_long(text, max_chars):
            out.append({"heading": heading, "body": body, "start": start})
    return out


def parse_showinfo_times(stderr: str) -> List[float]:
    """Frame timestamps from ffmpeg's showinfo filter output."""
    return [float(t) for t in re.findall(r"pts_time:\s*([0-9.]+)", stderr)]


_YT_RE = re.compile(r"(?:youtu\.be/|youtube\.com/(?:watch\?(?:.*&)?v=|embed/|shorts/))([A-Za-z0-9_-]{11})")


def youtube_id(url: str) -> Optional[str]:
    m = _YT_RE.search(url or "")
    return m.group(1) if m else None


def scene_frames(video: Path, frames_dir: Path, threshold: float = 0.3, crop: Optional[str] = None) -> List[dict]:
    """Save a JPEG at every scene change of `video` (ffmpeg, no model): [{"file", "t"}], file relative to frames_dir.

    crop: an ffmpeg crop expression ("w:h:x:y") applied first, e.g. to watch only the slide area of a
    video-call recording, where speaker tiles otherwise drown out slide changes. A video with no scene
    change returns []; any other ffmpeg failure raises RuntimeError.
    """
    import subprocess  # local: only this helper shells out
    frames_dir = Path(frames_dir)
    frames_dir.mkdir(parents=True, exist_ok=True)
    vf = ("crop=%s," % crop if crop else "") + "select='gt(scene,%s)',showinfo" % threshold
    r = subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "info", "-y", "-i", str(video), "-vf", vf,
                        "-fps_mode", "vfr", str(frames_dir / "frame_%04d.jpg")], capture_output=True, text=True)
    files = sorted(frames_dir.glob("frame_*.jpg"))
    if r.returncode != 0 and not files:
        if "received no packets" in r.stderr and "Error opening input" not in r.stderr:
            return []
        raise RuntimeError("ffmpeg failed on %s: %s" % (video, r.stderr.strip()[-400:]))
    times = parse_showinfo_times(r.stderr)
    return [{"file": f.name, "t": t} for f, t in zip(files, times)]


# ---------------------------------------------------------------- Chief Delphi

CD_BASE = "https://www.chiefdelphi.com"
_CD_IMAGE_HOSTS = ("www.chiefdelphi.com/uploads/", "chiefdelphi.com/uploads/", "global.discourse-cdn.com/chiefdelphi/",
                   "i.imgur.com/")
_BLOCK_TAGS = {"p", "br", "li", "div", "tr", "h1", "h2", "h3", "h4", "h5", "h6", "blockquote", "ul", "ol", "table",
               "aside", "pre"}


def _abs_cd(url: str) -> str:
    if url.startswith("//"):
        return "https:" + url
    if url.startswith("/"):
        return CD_BASE + url
    return url


class _CookedParser(__import__("html.parser").parser.HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.text, self.links, self.images = [], [], []
        self.lightbox_depth = 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        cls = a.get("class") or ""
        if tag in _BLOCK_TAGS:
            self.text.append("\n")
        if tag == "a":
            href = _abs_cd(a.get("href") or "")
            if "lightbox" in cls.split():
                self.lightbox_depth += 1
                self.images.append(href)
            elif href and not href.startswith("#"):
                self.links.append(href)
        elif tag == "img" and not self.lightbox_depth:
            if "emoji" in cls or "avatar" in cls:
                return
            self.images.append(_abs_cd(a.get("src") or ""))

    def handle_endtag(self, tag):
        if tag == "a" and self.lightbox_depth:
            self.lightbox_depth -= 1
        if tag in _BLOCK_TAGS:
            self.text.append("\n")

    def handle_data(self, data):
        if not self.lightbox_depth:
            self.text.append(data)


def cd_post_extract(cooked: str) -> dict:
    """{"text", "links", "images", "pdfs"} from a Discourse post's cooked HTML.

    Images: the full-size lightbox href when present, else the img src; emoji, avatars and images off
    Chief Delphi's uploads (or imgur) are dropped. pdfs: links ending in .pdf.
    """
    p = _CookedParser()
    p.feed(cooked or "")
    text = re.sub(r"[ \t]+", " ", "".join(p.text))
    text = re.sub(r"\n\s*\n+", "\n", text).strip()
    images = []
    for u in p.images:
        if any(h in u for h in _CD_IMAGE_HOSTS) and u not in images:
            images.append(u)
    links = list(dict.fromkeys(p.links))
    pdfs = [l for l in links if l.lower().split("?")[0].endswith(".pdf")]
    return {"text": text, "links": links, "images": images, "pdfs": pdfs}


def cd_topic_id(url: str) -> Optional[int]:
    m = re.search(r"chiefdelphi\.com/t/(?:[^/]+/)?(\d+)", url or "")
    return int(m.group(1)) if m else None


def validate_cd_list(obj) -> List[str]:
    """Problems with kb/sources/chiefdelphi-threads.json (empty list = valid)."""
    problems, seen = [], set()
    threads = obj.get("threads") if isinstance(obj, dict) else None
    if not isinstance(threads, list):
        return ["top level must be {\"threads\": [...]}"]
    for i, t in enumerate(threads):
        where = "threads[%d]" % i
        if not isinstance(t, dict):
            problems.append(where + ": not an object")
            continue
        if not isinstance(t.get("id"), int):
            problems.append(where + ": id must be an integer")
        elif t["id"] in seen:
            problems.append(where + ": duplicate id %d" % t["id"])
        else:
            seen.add(t["id"])
        url = t.get("url") or ""
        if not url.startswith(CD_BASE + "/t/") or cd_topic_id(url) != t.get("id"):
            problems.append(where + ": url must be %s/t/<slug>/<id> matching id" % CD_BASE)
        if not isinstance(t.get("year"), int) or t["year"] < 2023:
            problems.append(where + ": year must be 2023 or later")
        if t.get("team") is not None and not isinstance(t.get("team"), int):
            problems.append(where + ": team must be an integer or null")
        if not (t.get("why") or "").strip():
            problems.append(where + ": why is required")
        binders = t.get("binders", [])
        if not isinstance(binders, list) or not all(isinstance(b, str) and b.startswith(("http://", "https://")) for b in binders):
            problems.append(where + ": binders must be a list of http(s) URLs")
    return problems


_DRIVE_FILE_RE = re.compile(r"https://drive\.google\.com/file/d/([\w-]+)")


def binder_download_url(url: str) -> str:
    """A binder link as a direct download: a Google Drive viewer link becomes its uc?export=download URL."""
    m = _DRIVE_FILE_RE.match(url or "")
    return "https://drive.google.com/uc?export=download&id=%s" % m.group(1) if m else url


def chunk_text(text: str, max_chars: int = 1600) -> List[str]:
    """Plain text (lines as paragraphs) packed into pieces of at most max_chars."""
    return _pack([l.strip() for l in text.split("\n") if l.strip()], max_chars)


# ---------------------------------------------------------------- curated files: headers and validators

_KB_HEADER_RE = re.compile(r"^\s*<!--\s*kb:\s*(\{.*?\})\s*-->", re.S)


def parse_kb_header(text: str) -> Optional[dict]:
    """The JSON object in a leading `<!-- kb: {...} -->` comment, or None."""
    m = _KB_HEADER_RE.match(text.lstrip("﻿"))
    if not m:
        return None
    try:
        obj = json.loads(m.group(1))
    except ValueError:
        return None
    return obj if isinstance(obj, dict) else None


# How a top-level subassembly in a study relates to the real robot: CAD often overlays versions that never coexisted.
# "excluded": never on the real robot and to be ignored entirely (no shots, not listed).
INSTANCE_STATUSES = ("as-built", "superseded", "alternative", "unknown", "excluded", "duplicate")


# "team-reference": studied for how a team works, not held up as best practice (not an exemplar).
STUDY_ROLES = ("exemplar", "team-reference")


def instance_base(name: str) -> str:
    """'SHT0000 <1>' -> 'SHT0000'."""
    return re.sub(r"\s*<\d+>\s*$", "", name or "").strip()


def validate_study(text: str, study_version: int = 1) -> List[str]:
    """Problems with a study notes.md: kb header with known mechanism kinds, and a '## How it fits' section.
    From study.json version 2 (BOM material and source captured) a '## Made vs bought' section is required too, and
    from version 3 (Show code, caveats) '## Feature scripts' and '## Caveats', which answer the caveats list."""
    problems = []
    head = parse_kb_header(text)
    if head is None:
        return ["notes.md must start with <!-- kb: {\"key\": ..., \"mechanisms\": [...]} -->"]
    if not head.get("key"):
        problems.append("header: key is required")
    mechs = head.get("mechanisms")
    if not isinstance(mechs, list) or not mechs:
        problems.append("header: mechanisms must be a non-empty list")
    else:
        for i, m in enumerate(mechs):
            if not isinstance(m, dict) or m.get("kind") not in MECHANISM_KINDS:
                problems.append("header: mechanisms[%d].kind must be one of MECHANISM_KINDS" % i)
            elif not (m.get("summary") or "").strip():
                problems.append("header: mechanisms[%d].summary is required" % i)
            elif not isinstance(m.get("params", {}), dict):
                problems.append("header: mechanisms[%d].params must be an object" % i)
    if head.get("role", "exemplar") not in STUDY_ROLES:
        problems.append("header: role must be one of " + ", ".join(STUDY_ROLES))
    if "team" in head and not (isinstance(head["team"], int) and head["team"] > 0):
        problems.append("header: team must be a positive integer")
    if "year" in head and not (isinstance(head["year"], int) and 1992 <= head["year"] <= 2100):
        problems.append("header: year must be a four-digit integer")
    subs = head.get("subsystems", {})
    if not isinstance(subs, dict) or any(not isinstance(v, list) or any(k not in MECHANISM_KINDS for k in v)
                                         for v in subs.values()):
        problems.append("header: subsystems must map subassembly names to lists of MECHANISM_KINDS")
    inst = head.get("instances", {})
    if not isinstance(inst, dict) or any(v not in INSTANCE_STATUSES for v in inst.values()):
        problems.append("header: instances must map subassembly names to one of " + ", ".join(INSTANCE_STATUSES))
    if not re.search(r"^## How it fits\b", text, re.M):
        problems.append("a '## How it fits' section is required")
    if (study_version or 1) >= 2 and not re.search(r"^## Made vs bought\b", text, re.M):
        problems.append("a '## Made vs bought' section is required")
    for section in ("Feature scripts", "Caveats"):
        if (study_version or 1) >= 3 and not re.search(r"^## %s\b" % section, text, re.M):
            problems.append("a '## %s' section is required" % section)
    return problems


EXEMPLAR_STATUSES = ("todo", "studied", "awaiting-link", "inaccessible")


def validate_exemplars(obj) -> List[str]:
    """Problems with kb/sources/exemplars.json (empty list = valid)."""
    robots = obj.get("robots") if isinstance(obj, dict) else None
    if not isinstance(robots, list):
        return ["top level must be {\"robots\": [...]}"]
    problems, seen = [], set()
    for i, r in enumerate(robots):
        where = "robots[%d]" % i
        if not isinstance(r, dict) or not r.get("key"):
            problems.append(where + ": key is required")
            continue
        if r["key"] in seen:
            problems.append(where + ": duplicate key " + r["key"])
        seen.add(r["key"])
        if r.get("status") not in EXEMPLAR_STATUSES:
            problems.append(where + ": status must be one of " + ", ".join(EXEMPLAR_STATUSES))
        elif r["status"] in ("todo", "studied") and not parse_onshape_url(r.get("url") or ""):
            problems.append(where + ": %s needs an Onshape url" % r["status"])
        if not (r.get("why") or "").strip():
            problems.append(where + ": why is required")
    return problems


ERAS = ("modern", "transition", "legacy", "any")
CONFIDENCES = ("high", "medium", "low")
PATTERN_SECTIONS = ("What it is", "Typical parts", "Dimensions seen", "Fit checklist", "Reference robots")


def validate_fact(f) -> List[str]:
    """Problems with one curated fact (empty list = valid)."""
    if not isinstance(f, dict):
        return ["not an object"]
    problems = []
    for key in ("id", "topic", "statement"):
        if not (isinstance(f.get(key), str) and f[key].strip()):
            problems.append("%s is required" % key)
    if f.get("mechanism_kind") is not None and f["mechanism_kind"] not in MECHANISM_KINDS:
        problems.append("mechanism_kind must be null or one of MECHANISM_KINDS")
    if f.get("era") not in ERAS:
        problems.append("era must be one of " + ", ".join(ERAS))
    if f.get("confidence") not in CONFIDENCES:
        problems.append("confidence must be one of " + ", ".join(CONFIDENCES))
    value = f.get("value")
    if value is not None:
        if not isinstance(value, dict) or not value.get("unit"):
            problems.append("value must be null or an object with a unit")
        elif not any(isinstance(value.get(k), (int, float)) for k in ("min", "typical", "max")):
            problems.append("value needs a numeric min, typical or max")
    evidence = f.get("evidence")
    if not isinstance(evidence, list) or not evidence:
        problems.append("at least 1 evidence item is required")
    else:
        for i, e in enumerate(evidence):
            if not isinstance(e, dict) or not (e.get("url") or "").startswith(("http://", "https://")) \
                    or not (e.get("where") or "").strip():
                problems.append("evidence[%d] needs an http(s) url and where" % i)
        if f.get("confidence") == "high" and len(evidence) < 2:
            problems.append("high confidence needs at least 2 evidence items")
    return problems


def validate_pattern(text: str) -> List[str]:
    """Problems with a curated pattern .md (kb header, required sections, bullet fit checklist)."""
    head = parse_kb_header(text)
    if head is None:
        return ["pattern must start with <!-- kb: {\"kind\": ..., \"references\": [...]} -->"]
    problems = []
    if head.get("kind") not in MECHANISM_KINDS + ("workflow",):
        problems.append("kind must be one of MECHANISM_KINDS or 'workflow'")
    refs = head.get("references")
    if not isinstance(refs, list) or not refs or not all(isinstance(r, dict) and r.get("robot") for r in refs):
        problems.append("references must be a non-empty list of {\"robot\": ...}")
    sections = {}
    current = None
    for line in text.splitlines():
        m = re.match(r"^## (.+?)\s*$", line)
        if m:
            current = m.group(1)
            sections[current] = []
        elif current:
            sections[current].append(line)
    for name in PATTERN_SECTIONS:
        if name not in sections:
            problems.append("missing section '## %s'" % name)
    if "Fit checklist" in sections and not any(re.match(r"^\s*[-*] \S", l) for l in sections["Fit checklist"]):
        problems.append("'## Fit checklist' must be a bullet list")
    return problems


def bom_summary(bom: Sequence[dict], instances: Optional[Sequence] = None,
                statuses: Optional[Dict[str, str]] = None) -> List[Tuple[str, List[str]]]:
    """COTS lines ('qty × name (part number)') grouped by top-level subassembly.

    A top-level row with no name (version views cannot add the Name column) takes the name of the matching
    non-suppressed instance, in tree order. Groups whose instance is labelled "excluded" are dropped."""
    statuses = statuses or {}
    live = [instance_base(i["name"] if isinstance(i, dict) else i) for i in instances or []
            if not (isinstance(i, dict) and i.get("suppressed"))]
    groups: List[Tuple[str, List[str]]] = []
    top_index = -1
    current: Optional[List[str]] = None
    for row in bom:
        if row.get("depth") == 0:
            top_index += 1
            if row.get("offRobot"):  # a hidden instance in a --hidden-off-robot study: never on the robot
                current = None
                continue
            label = row.get("name") or (live[top_index] if top_index < len(live) else "") \
                or row.get("description") or "item %s" % row.get("item")
            current = None if statuses.get(instance_base(label)) == "excluded" else []
            if current is not None:
                groups.append((instance_base(label), current))
            continue
        if current is not None and row.get("partNumber"):
            current.append("%d × %s (%s)%s" % (row.get("pieces") or row.get("qty") or 0, row.get("name") or row.get("description"),
                                               row["partNumber"],
                                               " [%s]" % row["material"] if row.get("material") else ""))
    return [(g, lines) for g, lines in groups if lines]


_SOURCE_LABELS = (("cots", "COTS"), ("team", "team-made"), ("unknown", "unknown"))


def _counts(d: Optional[dict]) -> str:
    return ", ".join("%s × %s" % (k, v) for k, v in sorted((d or {}).items(), key=lambda kv: -kv[1]))


def made_vs_bought_lines(bom: Sequence[dict], sourcing: Optional[dict]) -> List[str]:
    """Text for a study's 'made vs bought' chunk: counts by source, materials and their families, how team parts are
    made, where bought parts came from, and the team-made parts with material, process and stock.

    `sourcing` is study.json's summary (scripts/lib/study.mjs sourcingSummary); `source`, `process` and `origin` on
    BOM rows are heuristics, so the notes confirm them against the shots."""
    if not sourcing:
        return []
    unit = "pieces"  # quantity times the parents' quantities once a study is derived (finishStudy)
    parts, asms = sourcing.get("parts") or {}, sourcing.get("assemblies") or {}
    out = ["Parts: " + ", ".join("%d %s rows (%d %s)" % ((parts.get(k) or {}).get("rows", 0), label,
                                                          (parts.get(k) or {}).get("qty", 0), unit)
                                 for k, label in _SOURCE_LABELS) + ".",
           "Assemblies: " + ", ".join("%d %s" % (asms.get(k, 0), label) for k, label in _SOURCE_LABELS) + "."]
    if sourcing.get("materialColumn"):
        for k, label in _SOURCE_LABELS:
            mats = (sourcing.get("materials") or {}).get(k) or {}
            if mats:
                out.append("%s materials: %s." % (label[0].upper() + label[1:], _counts(mats)))
        fams = (sourcing.get("families") or {}).get("team") or {}
        if fams:
            out.append("Team material families: %s." % _counts(fams))
        out.append("Team-made parts with no material: %d rows." % sourcing.get("teamPartsWithoutMaterial", 0))
        for fam, spellings in (sourcing.get("materialSpellings") or {}).items():
            out.append("Material %s is spelled %d ways: %s." % (fam, len(spellings), " | ".join(spellings)))
        if sourcing.get("nonMaterials"):
            out.append("Material cells naming no material: %s." % ", ".join(sourcing["nonMaterials"]))
    else:
        out.append("Materials: not readable in this view (no Material column in the BOM).")
    if sourcing.get("processes"):
        out.append("How team parts are made (guessed from material, name and stock): %s." % _counts(sourcing["processes"]))
    if sourcing.get("origins"):
        out.append("Where bought parts came from: %s." % _counts(sourcing["origins"]))
    if sourcing.get("offRobotRows"):
        out.append("Left out: %d BOM rows under instances not on the robot (hidden or excluded)." % sourcing["offRobotRows"])
    if sourcing.get("ecadRows"):
        out.append("Left out: %d BOM rows that are layers of an exported circuit board." % sourcing["ecadRows"])
    team, seen = [], set()
    for row in bom:
        if row.get("source") != "team" or row.get("isAssembly") or row.get("offRobot") or row.get("ecad"):
            continue
        label = row.get("name") or row.get("description") or row.get("partNumber")
        if not label:
            continue
        tags = []
        if sourcing.get("materialColumn"):
            tags.append(row.get("material") or "no material")
        if row.get("process") and row.get("process") != "unknown":
            tags.append(row["process"])
        stock = row.get("stock") or {}
        if stock.get("size") or stock.get("od") or stock.get("thickness"):
            tags.append("%s %s" % (stock.get("kind"), stock.get("size") or ("%s OD" % stock["od"] if stock.get("od") else "%s thick" % stock.get("thickness"))))
        if tags:
            label += " [%s]" % "; ".join(tags)
        if label not in seen:
            seen.add(label)
            team.append(label)
    if team:
        out.append("Team-made parts: " + "; ".join(team) + ".")
    return out


def study_findings_lines(study: dict) -> List[str]:
    """Text for a study's 'CAD habits and caveats' chunk (study.json from scripts/lib/study.mjs finishStudy):
    part numbering, fastener detail, motors and cameras, mass, appearance, duplicate or doubled subassemblies, instance
    badges and the caveats list."""
    out = []
    num = study.get("numbering") or {}
    if num.get("teamRows"):
        pats = "; ".join("%s: %d (e.g. %s)" % (p["pattern"], p["count"], ", ".join(p["examples"][:3])) for p in num.get("patterns", []))
        out.append("Part numbering: %d%% of team rows carry a code. %s." % (round(100 * num.get("coverage", 0)), pats or "no codes"))
    hw = study.get("hardware") or {}
    if hw.get("partPieces"):
        out.append("Fasteners modelled: %s (%d%% of part pieces)." % (_counts(hw.get("total")) or "none", round(100 * hw.get("share", 0))))
    el = study.get("electrics") or {}
    if el.get("motorPieces") or el.get("cameraPieces"):
        out.append("Motors in the CAD: %s. Cameras: %s. By subsystem: %s." % (
            _counts(el.get("motors")) or "none", _counts(el.get("cameras")) or "none",
            "; ".join("%s %d motors, %d cameras" % (g, v.get("motors", 0), v.get("cameras", 0)) for g, v in (el.get("byGroup") or {}).items())))
    for pair in el.get("sameMotorSets") or []:
        out.append("Same motors (%s) in %s and %s: possibly two versions of one mechanism." % (pair["motors"], pair["a"], pair["b"]))
    mass = study.get("mass")
    if mass:
        out.append("Mass from the BOM: %s lb in total; by subsystem (kg): %s." % (mass.get("totalLb"), _counts(mass.get("bySubsystemKg"))))
    for fam, looks in (study.get("appearance") or {}).items():
        out.append("Team %s parts look: %s." % (fam, _counts(looks)))
    dup = study.get("duplicates") or {}
    for d in dup.get("duplicates", []):
        out.append("Duplicate subassembly %s in %s." % (d["name"], ", ".join(d["groups"])))
    for v in dup.get("versions", []):
        out.append("Two versions shown: %s beside %s." % (v["name"], ", ".join(v["alsoShown"])))
    for c in study.get("caveats") or []:
        out.append("Caveat (%s) %s: %s%s" % (c.get("kind"), c.get("where"), c.get("detail"),
                                           (" Ask: " + c["ask"]) if c.get("ask") else ""))
    return out


def feature_lines(study: dict) -> List[str]:
    """Text for a study's 'feature scripts' chunk: custom FeatureScripts and built-in feature counts per Part Studio
    (from Show code when read, else the feature list), and which parts each feature made."""
    out = []
    for c in study.get("code") or []:
        usage, match = c.get("usage"), c.get("match") or {}
        bits = []
        if usage:
            if usage.get("custom"):
                bits.append("custom: " + _counts(usage["custom"]))
            if usage.get("builtin"):
                bits.append("built-in: " + _counts(usage["builtin"]))
        elif c.get("error"):
            bits.append("code not read (%s)" % c["error"])
        tied = ["%s ← %s%s" % (m["part"], m.get("feature") or m.get("library") or "?", " (API)" if m.get("how") == "API" else "")
                for m in match.get("matched", [])]
        if tied:
            bits.append("parts by feature: " + "; ".join(tied))
        if match.get("modifiers"):
            bits.append("modifies parts: " + ", ".join(match["modifiers"]))
        if match.get("knownElsewhere"):
            bits.append("also uses (tied in another studio): " + ", ".join(match["knownElsewhere"]))
        if match.get("customUnmatched"):
            bits.append("not tied to parts: " + "; ".join(match["customUnmatched"]))
        if match.get("folders"):
            bits.append("feature folders: " + ", ".join(match["folders"][:12]))
        if bits:
            where = c.get("studio") + ((" (%s)" % c["doc"]) if c.get("doc") and c.get("doc") != "main" else "")
            out.append("%s: %s." % (where, " | ".join(bits)))
    return out
