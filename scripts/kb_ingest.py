"""Ingest pipelines for the FRC CAD reference knowledge base: one function per source."""
from __future__ import annotations

import hashlib
import json
import re
import shutil
import subprocess
import tempfile
import threading
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Optional

import kb_db
import kblib
import qwen

RAW = kblib.REPO / "kb" / "raw"
SPECTRUM_URL = "https://spectrum3847.org/resources/frc-cad-collection/"


def fetch_url(url: str, **kw) -> bytes:
    """One polite GET (patched in tests)."""
    return kblib.http_get(url, **kw)


def cached_fetch(url: str, path: Path, refresh: bool = False) -> bytes:
    """Return the cached copy at `path`, fetching (and caching) only when missing or on refresh."""
    if path.exists() and not refresh:
        return path.read_bytes()
    body = fetch_url(url)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(body)
    return body


def ingest_spectrum(conn, cfg: kblib.Config, *, refresh: bool = False, raw_dir: Optional[Path] = None) -> dict:
    """Index every robot in Spectrum's FRC CAD collection: one robot row and one summary chunk each."""
    raw_dir = raw_dir or RAW
    page = raw_dir / "spectrum" / "page.html"
    entries = kblib.parse_spectrum(cached_fetch(SPECTRUM_URL, page, refresh).decode("utf-8"))
    src = kb_db.upsert_source(conn, kind="spectrum", url=SPECTRUM_URL, title="Spectrum 3847 FRC CAD collection",
                              author="FRC 3847", raw_path=str(page))
    modern_onshape, cd_links = 0, []
    by_era: dict = {}
    for e in entries:
        links = [dict(url=l, **(kblib.parse_onshape_url(l) or {})) for l in e["links"]]
        game = kblib.GAMES.get(e["year"]) if e["year"] else None
        rid = kb_db.upsert_robot(conn, team=e["team"], year=e["year"], name=e["description"],
                                 team_name=e["team_name"], description=e["description"], cad_links=links, game=game)
        era = kblib.era(e["year"])
        if era == "modern" and e["onshape"]:
            modern_onshape += 1
        cd_links += [l for l in e["links"] if "chiefdelphi.com/t/" in l]
        body = "FRC %d %s %s%s: %s. CAD format: %s. Links: %s" % (
            e["team"], e["team_name"] or "", e["year"] or "year unknown", " (%s)" % game if game else "",
            e["description"], e["format"] or "unknown", " ".join(e["links"]))
        by_era.setdefault(era, []).append({"heading": "Robot CAD release", "body": body, "robot_id": rid,
                                           "url": e["links"][0] if e["links"] else None})
    totals = {"embedded": 0, "embed_failed": 0}
    for era, chunks in by_era.items():
        out = kb_db.upsert_chunks(conn, src, chunks, cfg, era=era, ctype="robot")
        totals["embedded"] += out["embedded"]
        totals["embed_failed"] += out["embed_failed"]
    return {"robots": len(entries), "modern_onshape": modern_onshape, "cd_links": cd_links, **totals}


# ---------------------------------------------------------------- images and captions (Qwen on mw1max)

MEDIA = kblib.REPO / "kb" / "media"
CAPTION_MODEL = qwen.DEFAULT_MODEL
VIEWS = ["iso", "front", "side", "top", "photo", "render", "slide", "diagram", "drawing", "other"]
CAPTION_SCHEMA = {
    "type": "object",
    "properties": {
        "caption": {"type": "string"},
        "kinds": {"type": "array", "items": {"type": "string", "enum": list(kblib.MECHANISM_KINDS)}},
        "view": {"type": "string", "enum": VIEWS},
    },
    "required": ["caption", "kinds", "view"],
    "additionalProperties": False,
}
CAPTION_PROMPT = """You are cataloguing reference images of FRC (FIRST Robotics Competition) robots and robot CAD.
Context from the page this image came from: {context}

Describe the image in at most 120 words, for an engineer who will CAD a similar mechanism. Say what it shows,
the mechanism type, the visible COTS parts (motors, gearboxes, swerve modules, bearings, belts or chain,
pulleys, tube sizes), the materials, how the parts are arranged and attached, and roughly how big things
are relative to each other. Use only team names or numbers that appear in the context. Then list the
mechanism kinds it shows (empty if none) and the kind of view."""

_cache_lock = threading.Lock()
_caption_cache: Optional[dict] = None


def _caption_cache_path() -> Path:
    return RAW / "captions.jsonl"


def _load_caption_cache() -> dict:
    global _caption_cache
    with _cache_lock:
        if _caption_cache is None:
            _caption_cache = {}
            path = _caption_cache_path()
            if path.exists():
                for line in path.read_text().splitlines():
                    try:
                        row = json.loads(line)
                        _caption_cache[(row["sha256"], row["model"])] = row
                    except (ValueError, KeyError):
                        continue
        return _caption_cache


def _image_width(path: Path) -> Optional[int]:
    try:
        out = subprocess.run(["sips", "-g", "pixelWidth", str(path)], capture_output=True, text=True, timeout=30)
        m = re.search(r"pixelWidth:\s*(\d+)", out.stdout)
        return int(m.group(1)) if m else None
    except (OSError, subprocess.TimeoutExpired):
        return None


def caption_image(path: Path, context: str) -> Optional[dict]:
    """{"caption", "kinds", "view", "model"} from Qwen vision (cached by sha256 + model), or None if skipped/failed."""
    data = path.read_bytes()
    sha = hashlib.sha256(data).hexdigest()
    cache = _load_caption_cache()
    if (sha, CAPTION_MODEL) in cache:
        return cache[(sha, CAPTION_MODEL)]
    action, why = kblib.caption_input_plan(str(path), _image_width(path))
    if action == "skip":
        kb_db.log("caption skipped for %s: %s" % (path.name, why))
        return None
    with tempfile.TemporaryDirectory() as tmp:
        feed = path
        if action == "convert":
            feed = Path(tmp) / "img.jpg"
            r = subprocess.run(["sips", "-s", "format", "jpeg", "-Z", "1024", str(path), "--out", str(feed)],
                               capture_output=True, text=True, timeout=60)
            if r.returncode != 0 or not feed.exists():
                kb_db.log("caption skipped for %s: sips could not convert it" % path.name)
                return None
        try:
            reply = qwen.chat(CAPTION_PROMPT.format(context=context[:600]), images=[str(feed)],
                              schema=CAPTION_SCHEMA, max_tokens=1500, extra={"reasoning_effort": "none"})
            parsed = json.loads(reply)
        except (qwen.QwenError, ValueError) as exc:
            kb_db.log("caption failed for %s: %s" % (path.name, str(exc)[:200]))
            return None
    row = {"sha256": sha, "model": CAPTION_MODEL, "caption": str(parsed.get("caption", "")).strip(),
           "kinds": [k for k in parsed.get("kinds", []) if k in kblib.MECHANISM_KINDS],
           "view": parsed.get("view") if parsed.get("view") in VIEWS else "other"}
    if not row["caption"]:
        return None
    with _cache_lock:
        cache[(sha, CAPTION_MODEL)] = row
        _caption_cache_path().parent.mkdir(parents=True, exist_ok=True)
        with open(_caption_cache_path(), "a") as fh:
            fh.write(json.dumps(row) + "\n")
    return row


def _ordered_kinds(*groups) -> list:
    wanted = set(k for g in groups for k in (g or []))
    return [k for k in kblib.MECHANISM_KINDS if k in wanted]


def store_image(conn, cfg: kblib.Config, src_path: Path, *, source_id: int, url: Optional[str], heading: str,
                context: str, era: str, media_dir: str, robot_id=None, mechanism_id=None, view=None,
                caption=None, media_root: Optional[Path] = None, kinds: Optional[list] = None) -> Optional[int]:
    """Copy an image into kb/media, caption it, and index its caption chunk.

    caption: None = caption with Qwen now; a dict = use it; False = store the image without a caption.
    """
    src_path = Path(src_path)
    if not src_path.exists():
        return None
    data = src_path.read_bytes()
    sha = hashlib.sha256(data).hexdigest()
    dest = (media_root or MEDIA) / media_dir / sha[:2] / (sha + (src_path.suffix.lower() or ".bin"))
    if not dest.exists():
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(src_path, dest)
    try:
        rel = str(dest.relative_to(kblib.REPO))
    except ValueError:
        rel = str(dest)
    if caption is None:
        caption = caption_image(dest, context)
    elif caption is False:  # caller decided: no caption for this image
        caption = None
    known = list(kinds or [])  # caller-supplied kinds (e.g. a study's subsystem map) lead, in their order
    kinds = known + [k for k in _ordered_kinds(caption["kinds"] if caption else [], kblib.guess_kinds(context))
                     if k not in known]
    image_id = kb_db.upsert_image(conn, path=rel, sha256=sha, source_id=source_id, url=url, robot_id=robot_id,
                                  mechanism_id=mechanism_id, view=view or (caption or {}).get("view"),
                                  heading=heading, caption=(caption or {}).get("caption"),
                                  caption_model=(caption or {}).get("model"), kinds=kinds)
    if caption:
        kb_db.upsert_chunks(conn, source_id, [{"heading": "%s › image %s" % (heading, sha[:8]),
                                               "body": caption["caption"], "url": url}],
                            cfg, era=era, ctype="caption", image_id=image_id, robot_id=robot_id,
                            mechanism_id=mechanism_id, kinds=kinds)
    return image_id


# ---------------------------------------------------------------- frcdesign.org

FRCDESIGN_GIT = "https://github.com/frcdesign/FRCDesign.org"
FRCDESIGN_SKIP = ("contribution", "feature-guide", "test-content-figure")


def _git(args, cwd=None):
    subprocess.run(["git"] + args, cwd=cwd, check=True, capture_output=True, text=True, timeout=900)


def ensure_frcdesign(raw_dir: Path, refresh: bool = False) -> Path:
    """Shallow, blobless, sparse clone of the frcdesign.org source (docs only, no videos) in kb/raw."""
    repo = raw_dir / "frcdesign"
    if not (repo / ".git").exists():
        raw_dir.mkdir(parents=True, exist_ok=True)
        _git(["clone", "-q", "--depth", "1", "--filter=blob:none", "--no-checkout", FRCDESIGN_GIT, str(repo)])
        refresh = True
    if refresh:
        _git(["sparse-checkout", "init", "--no-cone"], cwd=repo)
        (repo / ".git" / "info" / "sparse-checkout").write_text(
            "/src/content/docs/**\n!/src/content/docs/**/*.webm\n!/src/content/docs/**/*.mp4\n")
        _git(["fetch", "-q", "--depth", "1", "origin"], cwd=repo)
        _git(["checkout", "-q", "-f", "FETCH_HEAD"], cwd=repo)
    return repo


def _norm_feature(name: str) -> str:
    return re.sub(r"[^a-z0-9]", "", re.sub(r"featurescripts?", "", name.lower()))


def ingest_frcdesign(conn, cfg: kblib.Config, *, refresh: bool = False, raw_dir: Optional[Path] = None,
                     captions: bool = True, workers: int = 2) -> dict:
    """Every frcdesign.org page as chunks, plus its images with Qwen captions."""
    raw_dir = raw_dir or RAW
    repo = ensure_frcdesign(raw_dir, refresh)
    docs = repo / "src" / "content" / "docs"
    out = {"pages": 0, "chunks": 0, "images": 0, "images_missing": 0, "captioned": 0, "embed_failed": 0}
    jobs = []
    fs_page = None
    for mdx in sorted(docs.rglob("*.md*")):
        rel_docs = mdx.relative_to(docs)
        if mdx.suffix not in (".md", ".mdx") or rel_docs.parts[0] in FRCDESIGN_SKIP:
            continue
        text = mdx.read_text(encoding="utf-8", errors="replace")
        if rel_docs.as_posix() == "resources/featurescripts.mdx":
            fs_page = text
        title = kblib.frontmatter_title(text) or mdx.stem.replace("-", " ").title()
        url = kblib.frcdesign_url(mdx.relative_to(repo).as_posix())
        src = kb_db.upsert_source(conn, kind="frcdesign", url=url, title=title, author="FRCDesign.org",
                                  raw_path=str(mdx.relative_to(kblib.REPO) if mdx.is_relative_to(kblib.REPO) else mdx))
        chunks = [{"heading": title + (" › " + c["heading"] if c["heading"] else ""), "body": c["body"]}
                  for c in kblib.chunk_markdown(text)]
        res = kb_db.upsert_chunks(conn, src, chunks, cfg, era="modern", ctype="doc")
        out["pages"] += 1
        out["chunks"] += len(chunks)
        out["embed_failed"] += res["embed_failed"]
        for alt, ref, heading in kblib.extract_md_images(text):
            if re.match(r"^[a-z]+:", ref):
                continue
            path = (mdx.parent / ref.split("?")[0]).resolve()
            if not path.exists():
                out["images_missing"] += 1
                continue
            full = title + (" › " + heading if heading else "")
            jobs.append((src, url, path, full, "%s: %s" % (full, alt) if alt else full))
    if captions:
        todo = list({str(j[2]): j for j in jobs}.values())
        with ThreadPoolExecutor(max_workers=workers) as pool:
            for i, _ in enumerate(pool.map(lambda j: caption_image(j[2], j[4]), todo), start=1):
                if i % 25 == 0:
                    kb_db.log("frcdesign captions: %d/%d" % (i, len(todo)))
    for src, url, path, heading, context in jobs:
        cap = caption_image(path, context) if captions else None  # cached by now
        if store_image(conn, cfg, path, source_id=src, url=url, heading=heading, context=context, era="modern",
                       media_dir="frcdesign", caption=cap if cap else False) is not None:
            out["images"] += 1
            out["captioned"] += 1 if cap else 0
    if fs_page:
        catalog = json.loads((kblib.REPO / "onshape" / "catalog" / "features.json").read_text())
        have = {_norm_feature(e.get("name", "")) for e in catalog.values()}
        out["featurescripts_missing"] = [{"name": t, "href": h, "section": sec}
                                         for t, h, sec in kblib.featurescript_cards(fs_page)
                                         if _norm_feature(t) not in have]
    return out


# ---------------------------------------------------------------- YouTube talks

VIDEOS_FILE = kblib.REPO / "kb" / "sources" / "videos.json"
MAX_SLIDES = 150


def load_videos() -> list:
    """kb/sources/videos.json entries as dicts {"url", "crop"?, "threshold"?} (plain URL strings are accepted)."""
    if not VIDEOS_FILE.exists():
        return []
    return [v if isinstance(v, dict) else {"url": v} for v in json.loads(VIDEOS_FILE.read_text())["videos"]]


def _record_video(entry: dict) -> None:
    """Add or update a video in kb/sources/videos.json, keeping keys the entry doesn't set ("why", "no_captions")."""
    old = [v for v in load_videos() if kblib.youtube_id(v["url"]) == kblib.youtube_id(entry["url"])]
    videos = [v for v in load_videos() if kblib.youtube_id(v["url"]) != kblib.youtube_id(entry["url"])]
    merged = {**(old[0] if old else {}), **{k: v for k, v in entry.items() if v is not None}}
    videos.append(merged)
    VIDEOS_FILE.parent.mkdir(parents=True, exist_ok=True)
    VIDEOS_FILE.write_text(json.dumps({"videos": videos}, indent=1) + "\n")


def _extract_slides(vid: str, folder: Path, threshold: float, crop: Optional[str]) -> list:
    """Scene-change frames of the talk as [{"file", "t"}], cached in frames.json; the video is deleted after."""
    index = folder / "frames.json"
    if index.exists() and json.loads(index.read_text()):
        return json.loads(index.read_text())
    video = folder / ("%s.video.mp4" % vid)
    subprocess.run(["yt-dlp", "-q", "-f", "bv*[height<=720][ext=mp4]/bv*[height<=720]", "-o", str(video),
                    "https://www.youtube.com/watch?v=" + vid], check=True, timeout=3600)
    if not video.exists():  # yt-dlp may pick another container
        video = next(folder.glob("%s.video.*" % vid))
    frames = [{"file": "frames/" + f["file"], "t": f["t"]}
              for f in kblib.scene_frames(video, folder / "frames", threshold=threshold, crop=crop)]
    if len(frames) > MAX_SLIDES:
        step = len(frames) / MAX_SLIDES
        frames = [frames[int(i * step)] for i in range(MAX_SLIDES)]
    index.write_text(json.dumps(frames, indent=1))
    video.unlink(missing_ok=True)
    return frames


def ingest_youtube(conn, cfg: kblib.Config, url: str, *, raw_dir: Optional[Path] = None, slides: bool = True,
                   workers: int = 2, threshold: float = 0.3, crop: Optional[str] = None) -> dict:
    """A talk's English subtitles as chapter chunks, plus captioned slide frames (no local speech-to-text).

    For a video-call recording pass crop (the slide area, ffmpeg "w:h:x:y") and a lower threshold (~0.1).
    """
    vid = kblib.youtube_id(url)
    if not vid:
        raise ValueError("not a YouTube URL: %s" % url)
    folder = (raw_dir or RAW) / "youtube" / vid
    folder.mkdir(parents=True, exist_ok=True)
    watch = "https://www.youtube.com/watch?v=" + vid
    info_path = folder / ("%s.info.json" % vid)
    if not list(folder.glob("%s.en*.vtt" % vid)):
        try:
            subprocess.run(["yt-dlp", "-q", "--skip-download", "--write-subs", "--write-auto-subs", "--sub-langs", "en.*",
                            "--sub-format", "vtt", "--write-info-json", "-o", str(folder / "%(id)s.%(ext)s"), watch],
                           check=True, timeout=600)
        except subprocess.CalledProcessError:
            # Subtitles can be rate-limited (HTTP 429) or missing; the title and description still say something.
            if not info_path.exists():
                subprocess.run(["yt-dlp", "-q", "--skip-download", "--write-info-json", "-o", str(folder / "%(id)s.%(ext)s"), watch],
                               check=True, timeout=600)
    vtts = sorted(folder.glob("%s.en*.vtt" % vid), key=lambda p: ("orig" in p.name, p.name))
    info = json.loads(info_path.read_text()) if info_path.exists() else {}
    if not vtts and not (info.get("title") or info.get("description")):
        raise RuntimeError("no English subtitles for %s — ask the user for a transcript" % watch)
    year = int(info["upload_date"][:4]) if info.get("upload_date") else None
    src = kb_db.upsert_source(conn, kind="youtube", url=watch, title=info.get("title"), author=info.get("channel"),
                              year=year, raw_path=str(folder.relative_to(kblib.REPO)) if folder.is_relative_to(kblib.REPO) else str(folder),
                              meta={"duration": info.get("duration")})
    era = kblib.era(year) if year else "modern"
    wins = kblib.transcript_windows(kblib.parse_vtt(vtts[0].read_text()), chapters=info.get("chapters")) if vtts else []
    chunks = [{"heading": "%s › %s" % (info.get("title") or vid, w["heading"]), "body": w["body"],
               "url": "%s&t=%ds" % (watch, int(w["start"]))} for w in wins]
    if info.get("description") or not wins:
        # Without subtitles (a short, or rate-limited) the title and description are all there is.
        body = "\n\n".join(x for x in [info.get("title"), info.get("description", "")[:1600]] if x)
        chunks.append({"heading": "%s › description" % (info.get("title") or vid), "body": body if not wins else info["description"][:1600],
                       "url": watch})
    res = kb_db.upsert_chunks(conn, src, chunks, cfg, era=era, ctype="transcript")
    out = {"windows": len(wins), "slides": 0, "captioned": 0, "embed_failed": res["embed_failed"]}
    if slides and wins:
        frames = _extract_slides(vid, folder, threshold, crop)

        def context_for(t):
            w = max((w for w in wins if w["start"] <= t), key=lambda w: w["start"], default=wins[0])
            return w, "%s, talk slide at %s. Speaker: %s" % (w["heading"], kblib._mmss(t), w["body"][:400])
        jobs = [(folder / f["file"], f["t"]) + context_for(f["t"]) for f in frames]
        with ThreadPoolExecutor(max_workers=workers) as pool:
            caps = list(pool.map(lambda j: caption_image(j[0], j[3]), jobs))
        for (path, t, w, context), cap in zip(jobs, caps):
            if store_image(conn, cfg, path, source_id=src, url="%s&t=%ds" % (watch, int(t)),
                           heading="%s › %s" % (info.get("title") or vid, w["heading"]), context=context, era=era,
                           media_dir="youtube", view="slide", caption=cap if cap else False) is not None:
                out["slides"] += 1
                out["captioned"] += 1 if cap else 0
    _record_video({"url": watch, "crop": crop, "threshold": threshold if threshold != 0.3 else None})
    return out


# ---------------------------------------------------------------- Chief Delphi (curated threads only)

CD_LIST = kblib.REPO / "kb" / "sources" / "chiefdelphi-threads.json"
CD_DELAY = 10.0        # seconds between JSON fetches
CD_FILE_DELAY = 2.0    # seconds between upload downloads
CD_MAX_IMAGES = 15
CD_MAX_PDFS = 5
CD_MAX_PDF_BYTES = 30 * 1024 * 1024


def _polite(delay: float) -> None:
    if delay:
        import time
        time.sleep(delay)


def cd_candidates(conn, cfg: kblib.Config, *, pages: int = 5, raw_dir: Optional[Path] = None,
                  delay: float = CD_DELAY) -> dict:
    """Candidate threads from at most `pages` /tag/cadrelease.json listings plus Spectrum's CD links (no /search)."""
    raw_dir = raw_dir or RAW
    seen = {}
    for page in range(pages):
        if page:
            _polite(delay)
        data = json.loads(fetch_url("%s/tag/cadrelease.json?page=%d" % (kblib.CD_BASE, page)))
        topics = data.get("topic_list", {}).get("topics", [])
        for t in topics:
            seen[t["id"]] = {"id": t["id"], "url": "%s/t/%s/%d" % (kblib.CD_BASE, t.get("slug", "t"), t["id"]),
                             "title": t.get("title"), "created_at": t.get("created_at"),
                             "tags": [x["name"] if isinstance(x, dict) else x for x in t.get("tags", [])],
                             "like_count": t.get("like_count"), "views": t.get("views"),
                             "posts_count": t.get("posts_count"), "from": "tag:cadrelease"}
        if not topics or not data.get("topic_list", {}).get("more_topics_url"):
            break
    for team, year, links in conn.execute("SELECT team, year, cad_links FROM robot").fetchall():
        for l in links:
            tid = kblib.cd_topic_id(l.get("url", ""))
            if tid and tid not in seen:
                seen[tid] = {"id": tid, "url": l["url"].split("?")[0], "team": team, "year": year, "from": "spectrum"}
    path = raw_dir / "chiefdelphi" / "candidates.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(sorted(seen.values(), key=lambda c: c.get("created_at") or "", reverse=True), indent=1))
    return {"candidates": len(seen), "path": str(path)}


def _cd_robot(conn, team: Optional[int], year: int, title: str, links: list) -> Optional[int]:
    if team is None:
        return None
    row = conn.execute("SELECT id, name FROM robot WHERE team = %s AND year = %s "
                       "ORDER BY (name ILIKE 'comp%%') DESC, id LIMIT 1", (team, year)).fetchone()
    name = row[1] if row else "CD: " + title
    return kb_db.upsert_robot(conn, team=team, year=year, name=name, cad_links=links,
                              game=kblib.GAMES.get(year))


def _download(url: str, dest_dir: Path, delay: float, max_bytes: Optional[int] = None) -> Optional[Path]:
    name = hashlib.sha256(url.encode()).hexdigest()[:16] + (Path(url.split("?")[0]).suffix.lower() or ".bin")
    dest = dest_dir / name
    if dest.exists():
        return dest
    _polite(delay)
    try:
        body = fetch_url(url)
    except (kblib.NotFound, kblib.FetchError) as exc:
        kb_db.log("skip %s: %s" % (url, exc))
        return None
    if max_bytes and len(body) > max_bytes:
        kb_db.log("skip %s: %d bytes" % (url, len(body)))
        return None
    dest_dir.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(body)
    return dest


def _pdf_pages(path: Path) -> list:
    try:
        from pypdf import PdfReader
        return [(p.extract_text() or "").strip() for p in PdfReader(str(path)).pages]
    except Exception as exc:  # broken or encrypted PDFs are skipped, not fatal
        kb_db.log("pdf unreadable %s: %s" % (path.name, exc))
        return []


def ingest_chiefdelphi(conn, cfg: kblib.Config, *, refresh: bool = False, raw_dir: Optional[Path] = None,
                       list_path: Optional[Path] = None, delay: float = CD_DELAY, file_delay: float = CD_FILE_DELAY,
                       captions: bool = True, workers: int = 2) -> dict:
    """Ingest only the threads on the committed curated list: original-poster posts, binders and images."""
    raw_dir = raw_dir or RAW
    lst = json.loads((list_path or CD_LIST).read_text())
    problems = kblib.validate_cd_list(lst)
    if problems:
        raise ValueError("chiefdelphi-threads.json: " + "; ".join(problems))
    out = {"threads": 0, "skipped": 0, "chunks": 0, "images": 0, "pdf_pages": 0, "embed_failed": 0}
    fetched_any = False
    for t in lst["threads"]:
        folder = raw_dir / "chiefdelphi" / str(t["id"])
        cache = folder / "topic.json"
        if cache.exists() and not refresh:
            topic = json.loads(cache.read_text())
        else:
            if fetched_any:
                _polite(delay)
            fetched_any = True
            try:
                body = fetch_url("%s/t/%d.json" % (kblib.CD_BASE, t["id"]))
            except (kblib.NotFound, kblib.FetchError) as exc:
                kb_db.log("chiefdelphi: skip thread %d: %s" % (t["id"], exc))
                out["skipped"] += 1
                continue
            folder.mkdir(parents=True, exist_ok=True)
            cache.write_bytes(body)
            topic = json.loads(body)
        posts = topic.get("post_stream", {}).get("posts", [])
        if not posts:
            out["skipped"] += 1
            continue
        op = posts[0].get("username")
        title = topic.get("title") or t.get("title") or "thread %d" % t["id"]
        era = kblib.era(t["year"])
        src = kb_db.upsert_source(conn, kind="chiefdelphi", url=t["url"], title=title,
                                  author=("FRC %d" % t["team"]) if t.get("team") else None, year=t["year"],
                                  raw_path=str(cache), meta={"why": t["why"]})
        extracted = [(p["post_number"], kblib.cd_post_extract(p.get("cooked", ""))) for p in posts
                     if p.get("username") == op]
        links = [dict(url=l, **kblib.parse_onshape_url(l)) for _, e in extracted for l in e["links"]
                 if kblib.parse_onshape_url(l)]
        robot_id = _cd_robot(conn, t.get("team"), t["year"], title, links)
        chunks = [{"heading": "%s › post %d" % (title, n), "body": piece, "url": "%s/%d" % (t["url"], n)}
                  for n, e in extracted for piece in kblib.chunk_text(e["text"])]
        res = kb_db.upsert_chunks(conn, src, chunks, cfg, era=era, ctype="post", robot_id=robot_id)
        out["chunks"] += len(chunks)
        out["embed_failed"] += res["embed_failed"]
        # Binders linked off Chief Delphi (a team site, Google Drive) are listed under the thread's "binders".
        binders = [kblib.binder_download_url(u) for u in t.get("binders", [])]
        pdfs = list(dict.fromkeys([u for _, e in extracted for u in e["pdfs"]] + binders))[:CD_MAX_PDFS]
        for url in pdfs:
            path = _download(url, folder / "files", file_delay, CD_MAX_PDF_BYTES)
            pages = _pdf_pages(path) if path else []
            pchunks = [{"heading": "%s › binder p.%d" % (title, i + 1), "body": piece, "url": url}
                       for i, text in enumerate(pages) for piece in kblib.chunk_text(text)]
            if pchunks:
                res = kb_db.upsert_chunks(conn, src, pchunks, cfg, era=era, ctype="binder", robot_id=robot_id)
                out["embed_failed"] += res["embed_failed"]
                out["pdf_pages"] += len(pages)
        images = list(dict.fromkeys(u for _, e in extracted for u in e["images"]))[:CD_MAX_IMAGES]
        files = [(u, _download(u, folder / "img", file_delay)) for u in images]
        files = [(u, p) for u, p in files if p]
        context = "%s (FRC %s, %d). %s" % (title, t.get("team") or "?", t["year"],
                                            " ".join(e["text"] for _, e in extracted)[:400])
        caps = [None] * len(files)
        if captions:
            with ThreadPoolExecutor(max_workers=workers) as pool:
                caps = list(pool.map(lambda f: caption_image(f[1], context), files))
        for (u, p), cap in zip(files, caps):
            if store_image(conn, cfg, p, source_id=src, url=t["url"], heading=title, context=context, era=era,
                           media_dir="chiefdelphi", robot_id=robot_id, caption=cap if cap else False) is not None:
                out["images"] += 1
        out["threads"] += 1
        kb_db.log("chiefdelphi: %d/%d %s" % (out["threads"] + out["skipped"], len(lst["threads"]), title[:60]))
    return out


# ---------------------------------------------------------------- browser robot studies

STUDIES = kblib.REPO / "kb" / "studies"
EXEMPLARS = kblib.REPO / "kb" / "sources" / "exemplars.json"


def _study_team_year(key: str, header: dict) -> tuple:
    """(team, year) from a '<team>-<year>' key, or from the notes header for named keys like 'kyle-dumper'."""
    m = re.match(r"^(\d+)-(\d{4})", key)
    if m:
        return int(m.group(1)), int(m.group(2))
    return header.get("team"), header.get("year")


def _study_robot(conn, key: str, url: str, header: Optional[dict] = None) -> Optional[int]:
    team, year = _study_team_year(key, header or {})
    if not team:
        return None
    link = dict(url=url, **(kblib.parse_onshape_url(url) or {}))
    if not re.match(r"^\d+-\d{4}", key):
        # a named design (an offseason or challenge robot) is its own robot, never the team's competition robot
        return kb_db.upsert_robot(conn, team=team, year=year, name="Study %s" % key, cad_links=[link],
                                  game=kblib.GAMES.get(year))
    return _cd_robot(conn, team, year, "Study %s" % key, [link])


def ingest_study(conn, cfg: kblib.Config, key: str, *, studies_dir: Optional[Path] = None, captions: bool = True,
                 media_root: Optional[Path] = None, workers: int = 2) -> dict:
    """Load kb/studies/<key>/ (study.json + notes.md + screenshots) as a studied exemplar robot."""
    folder = (studies_dir or STUDIES) / key
    study = json.loads((folder / "study.json").read_text())
    notes_path = folder / "notes.md"
    notes = notes_path.read_text() if notes_path.exists() else ""
    if notes:
        problems = kblib.validate_study(notes, study.get("version", 1))
        if problems:
            raise ValueError("%s: %s" % (notes_path, "; ".join(problems)))
    header = kblib.parse_kb_header(notes) or {"mechanisms": []}
    study_year = _study_team_year(key, header)[1]
    era = kblib.era(study_year) if study_year else "modern"
    src = kb_db.upsert_source(conn, kind="study", url=study["url"], title="Browser study %s" % key,
                              year=study_year, raw_path=str(folder),
                              meta={"takenAt": study.get("takenAt"), "errors": study.get("errors", [])})
    robot_id = _study_robot(conn, key, study["url"], header)
    before = [i for (i,) in conn.execute("SELECT id FROM mechanism WHERE source_id = %s", (src,)).fetchall()]
    mech_ids, keep = {}, set()
    for m in header.get("mechanisms", []):
        mid = kb_db.add_mechanism(conn, robot_id=robot_id, kind=m["kind"], summary=m["summary"],
                                  params=m.get("params", {}), source_id=src)
        keep.add(mid)
        mech_ids.setdefault(m["kind"], mid)
    # mechanisms this study made earlier but no longer declares (edited summaries, or a robot it no longer maps to)
    stale = [i for i in before if i not in keep]
    if stale:
        conn.execute("DELETE FROM mechanism WHERE id = ANY(%s)", (stale,))
    title = "Study %s" % key
    chunks = [{"heading": title + (" › " + c["heading"] if c["heading"] else ""), "body": c["body"]}
              for c in kblib.chunk_markdown(notes)] if notes else []
    for group, lines in kblib.bom_summary(study.get("bom", []), study.get("instances"), header.get("instances")):
        for piece in kblib.chunk_text("\n".join(lines)):
            chunks.append({"heading": "%s › BOM › %s" % (title, group), "body": piece})
    for piece in kblib.chunk_text("\n".join(kblib.made_vs_bought_lines(study.get("bom", []), study.get("sourcing")))):
        chunks.append({"heading": "%s › made vs bought (BOM)" % title, "body": piece})
    for piece in kblib.chunk_text("\n".join(kblib.feature_lines(study))):
        chunks.append({"heading": "%s › feature scripts" % title, "body": piece})
    for piece in kblib.chunk_text("\n".join(kblib.study_findings_lines(study))):
        chunks.append({"heading": "%s › CAD habits and caveats" % title, "body": piece})
    statuses = header.get("instances") or {}
    team_ref = header.get("role") == "team-reference"
    role_tag = " [team reference]" if team_ref else ""
    role_note = ("This robot is a team reference (how the team works), not a best-practice exemplar. "
                 if team_ref else "")
    insts = [i if isinstance(i, dict) else {"name": i} for i in study.get("instances") or []]

    def inst_label(inst: dict) -> Optional[str]:
        if inst.get("suppressed"):
            return "suppressed"
        return statuses.get(kblib.instance_base(inst["name"]))

    live = [i for i in insts if not i.get("suppressed")]
    variants = sorted({kblib.instance_base(i["name"]) for i in live
                       if inst_label(i) in ("superseded", "alternative", "excluded")})  # "unknown" is not a variant
    insts = [i for i in insts if statuses.get(kblib.instance_base(i["name"])) != "excluded"]
    if insts:
        chunks.append({"heading": "%s › top-level instances" % title,
                       "body": "Top-level instances of %s: %s" % (
                           study.get("mainAssembly") or "the robot assembly",
                           "; ".join(i["name"] + (" [%s]" % inst_label(i) if inst_label(i) else "")
                                     + (" (from another document)" if i.get("linked") else "") for i in insts))
                       + ("\nNot all of these existed at once on the real robot; not as-built: %s."
                          % ", ".join(v for v in variants if statuses.get(v) != "excluded") if any(
                              statuses.get(v) != "excluded" for v in variants) else "")})
    by_studio: dict = {}
    for v in study.get("variables") or []:
        by_studio.setdefault(v.get("studio") or "variables", []).append(
            "%s = %s%s" % (v["name"], v["value"], " (%s)" % v["description"] if v.get("description") else ""))
    for studio, lines in by_studio.items():
        for piece in kblib.chunk_text("\n".join(lines)):
            chunks.append({"heading": "%s › variables › %s" % (title, studio), "body": piece})
    for studio, names in (study.get("features") or {}).items():
        for piece in kblib.chunk_text("; ".join(names)):
            chunks.append({"heading": "%s › features › %s" % (title, studio), "body": piece})
    res = kb_db.upsert_chunks(conn, src, chunks, cfg, era=era, ctype="study", robot_id=robot_id)
    kb_db.prune_chunks(conn, src, chunks, ctype="study")  # edited notes replace, never accumulate
    out = {"chunks": len(chunks), "mechanisms": len(mech_ids), "images": 0, "embed_failed": res["embed_failed"]}
    overview = " ".join(c["body"] for c in chunks[:2])[:400]
    shots = [s for s in study.get("shots", []) if (Path(s["file"]).exists() or (kblib.REPO / s["file"]).exists())
             and statuses.get(kblib.instance_base(s.get("subject") or "")) != "excluded"]
    jobs = []
    for s in shots:
        path = Path(s["file"]) if Path(s["file"]).exists() else kblib.REPO / s["file"]
        subject = s.get("subject") or "main"
        status = statuses.get(kblib.instance_base(subject))
        whole = subject == "main" or subject.startswith("tab ")
        if whole and variants:
            label = "overlapping variants"
            warn = ("This view overlays CAD versions that never coexisted on the real robot (not on the as-built "
                    "robot: %s); do not read it as the as-built robot. " % ", ".join(variants))
        elif status:
            label = status
            warn = {"superseded": "This subassembly is a superseded version, not on the as-built robot. ",
                    "alternative": "This subassembly is an alternative design, not on the as-built robot. ",
                    "unknown": "Whether this subassembly was on the real robot is unknown. "}.get(status, "")
        else:
            label, warn = None, ""
        context = "%s%s, %s view of %s. %s" % (warn, title, s.get("view", "iso"), "the whole robot" if subject == "main"
                                                else "subsystem '%s'" % subject, overview)
        heading = "%s › %s%s%s" % (title, subject, " [%s]" % label if label else "", role_tag)
        context = role_note + context
        jobs.append((path, dict(s, heading=heading), context))
    caps = [None] * len(jobs)
    if captions:
        with ThreadPoolExecutor(max_workers=workers) as pool:
            caps = list(pool.map(lambda j: caption_image(j[0], j[2]), jobs))
    kept = []
    for (path, s, context), cap in zip(jobs, caps):
        kinds = list((header.get("subsystems") or {}).get(kblib.instance_base(s.get("subject") or ""), [])) \
            or kblib.guess_kinds(s.get("subject") or "")
        mech = next((mech_ids[k] for k in kinds if k in mech_ids), None)
        image_id = store_image(conn, cfg, path, source_id=src, url=study["url"], heading=s["heading"],
                               context=context, era=era, media_dir="studies", robot_id=robot_id, mechanism_id=mech,
                               view=s.get("view"), caption=cap if cap else False, media_root=media_root,
                               kinds=kinds)
        if image_id is not None:
            out["images"] += 1
            kept.append(image_id)
    # a re-study replaces its shots: drop images (and, by cascade, their caption chunks) it no longer lists
    conn.execute("DELETE FROM image WHERE source_id = %s AND NOT (id = ANY(%s))", (src, kept))
    # captions are keyed on "<image heading> › image <sha8>": drop ones left behind by relabelled images
    live = [h for (h,) in conn.execute(
        "SELECT c.heading FROM chunk c JOIN image i ON i.id = c.image_id WHERE c.source_id = %s AND c.ctype = 'caption' "
        "AND c.heading LIKE i.heading || ' › image %%'", (src,)).fetchall()]
    conn.execute("DELETE FROM chunk WHERE source_id = %s AND ctype = 'caption' AND NOT (heading = ANY(%s))", (src, live))
    if robot_id is not None:
        kb_db.mark_studied(conn, robot_id, exemplar=not team_ref)
    return out


# ---------------------------------------------------------------- curated facts and patterns (committed, Claude-written)

CURATED = kblib.REPO / "kb" / "curated"


def _fact_text(f: dict) -> str:
    v = f.get("value") or {}
    rng = ", ".join("%s %s" % (k, v[k]) for k in ("min", "typical", "max") if k in v)
    ev = "; ".join("%s%s (%s)" % (e.get("robot", "") + " " if e.get("robot") else "", e["where"], e["url"])
                   for e in f["evidence"])
    return "%s%s\nConfidence: %s. Era: %s. Evidence: %s" % (
        f["statement"], (" [%s %s]" % (rng, v["unit"])) if rng else "", f["confidence"], f["era"], ev)


def ingest_curated(conn, cfg: kblib.Config, *, curated_dir: Optional[Path] = None) -> dict:
    """Load kb/curated/facts/*.json and patterns/*.md. One source per file; edits replace, never accumulate."""
    root = curated_dir or CURATED
    out = {"facts": 0, "patterns": 0}
    for path in sorted((root / "facts").glob("*.json")):
        facts = json.loads(path.read_text())["facts"]
        problems = ["%s: %s" % (f.get("id"), p) for f in facts for p in kblib.validate_fact(f)]
        if problems:
            raise ValueError("%s: %s" % (path, "; ".join(problems)))
        rel = _rel(path)
        src = kb_db.upsert_source(conn, kind="curated", url="repo:" + rel, title="Curated facts: " + path.stem)
        for f in facts:
            kb_db.upsert_fact(conn, f, rel)
        chunks = [{"heading": "Fact › %s › %s" % (f["topic"], f["id"]), "body": _fact_text(f), "fact_id": f["id"],
                   "era": f["era"], "kinds": [f["mechanism_kind"]] if f.get("mechanism_kind") else [],
                   "url": f["evidence"][0]["url"]} for f in facts]
        kb_db.upsert_chunks(conn, src, chunks, cfg, era="any", ctype="fact")
        kb_db.prune_chunks(conn, src, chunks)
        ids = [f["id"] for f in facts]
        conn.execute("DELETE FROM fact WHERE from_file = %s AND NOT (id = ANY(%s))", (rel, ids))
        out["facts"] += len(facts)
    for path in sorted((root / "patterns").glob("*.md")):
        text = path.read_text()
        problems = kblib.validate_pattern(text)
        if problems:
            raise ValueError("%s: %s" % (path, "; ".join(problems)))
        kind = kblib.parse_kb_header(text)["kind"]
        title = kblib.frontmatter_title(text) or path.stem
        src = kb_db.upsert_source(conn, kind="curated", url="repo:" + _rel(path), title="Pattern: " + title,
                                  meta={"kind": kind})
        chunks = [{"heading": "Pattern › %s%s" % (title, " › " + c["heading"] if c["heading"] else ""), "body": c["body"],
                   "kinds": [kind] if kind in kblib.MECHANISM_KINDS else []} for c in kblib.chunk_markdown(text)]
        kb_db.upsert_chunks(conn, src, chunks, cfg, era="any", ctype="pattern")
        kb_db.prune_chunks(conn, src, chunks)
        out["patterns"] += 1
    return out


def _rel(path: Path) -> str:
    try:
        return str(path.resolve().relative_to(kblib.REPO))
    except ValueError:
        return str(path)
