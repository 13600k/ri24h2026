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
                caption=None, media_root: Optional[Path] = None) -> Optional[int]:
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
    kinds = _ordered_kinds(caption["kinds"] if caption else [], kblib.guess_kinds(context))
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


def _record_video(url: str) -> None:
    data = json.loads(VIDEOS_FILE.read_text()) if VIDEOS_FILE.exists() else {"videos": []}
    if url not in data["videos"]:
        data["videos"].append(url)
        VIDEOS_FILE.parent.mkdir(parents=True, exist_ok=True)
        VIDEOS_FILE.write_text(json.dumps(data, indent=1) + "\n")


def _extract_slides(vid: str, folder: Path) -> list:
    """Scene-change frames of the talk as [{"file", "t"}], cached in frames.json; the video is deleted after."""
    index = folder / "frames.json"
    if index.exists():
        return json.loads(index.read_text())
    video = folder / ("%s.video.mp4" % vid)
    subprocess.run(["yt-dlp", "-q", "-f", "bv*[height<=720][ext=mp4]/bv*[height<=720]", "-o", str(video),
                    "https://www.youtube.com/watch?v=" + vid], check=True, timeout=3600)
    if not video.exists():  # yt-dlp may pick another container
        video = next(folder.glob("%s.video.*" % vid))
    frames_dir = folder / "frames"
    frames_dir.mkdir(exist_ok=True)
    r = subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "info", "-i", str(video), "-vf",
                        "select='gt(scene,0.3)',showinfo", "-vsync", "vfr", str(frames_dir / "frame_%04d.jpg")],
                       capture_output=True, text=True, timeout=3600)
    times = kblib.parse_showinfo_times(r.stderr)
    files = sorted(frames_dir.glob("frame_*.jpg"))
    frames = [{"file": str(f.relative_to(folder)), "t": t} for f, t in zip(files, times)]
    if len(frames) > MAX_SLIDES:
        step = len(frames) / MAX_SLIDES
        frames = [frames[int(i * step)] for i in range(MAX_SLIDES)]
    index.write_text(json.dumps(frames, indent=1))
    video.unlink(missing_ok=True)
    return frames


def ingest_youtube(conn, cfg: kblib.Config, url: str, *, raw_dir: Optional[Path] = None, slides: bool = True,
                   workers: int = 2) -> dict:
    """A talk's English subtitles as chapter chunks, plus captioned slide frames (no local speech-to-text)."""
    vid = kblib.youtube_id(url)
    if not vid:
        raise ValueError("not a YouTube URL: %s" % url)
    folder = (raw_dir or RAW) / "youtube" / vid
    folder.mkdir(parents=True, exist_ok=True)
    watch = "https://www.youtube.com/watch?v=" + vid
    if not list(folder.glob("%s.en*.vtt" % vid)):
        subprocess.run(["yt-dlp", "-q", "--skip-download", "--write-subs", "--write-auto-subs", "--sub-langs", "en.*",
                        "--sub-format", "vtt", "--write-info-json", "-o", str(folder / "%(id)s.%(ext)s"), watch],
                       check=True, timeout=600)
    vtts = sorted(folder.glob("%s.en*.vtt" % vid), key=lambda p: ("orig" in p.name, p.name))
    if not vtts:
        raise RuntimeError("no English subtitles for %s — ask the user for a transcript" % watch)
    info_path = folder / ("%s.info.json" % vid)
    info = json.loads(info_path.read_text()) if info_path.exists() else {}
    year = int(info["upload_date"][:4]) if info.get("upload_date") else None
    src = kb_db.upsert_source(conn, kind="youtube", url=watch, title=info.get("title"), author=info.get("channel"),
                              year=year, raw_path=str(folder.relative_to(kblib.REPO)) if folder.is_relative_to(kblib.REPO) else str(folder),
                              meta={"duration": info.get("duration")})
    era = kblib.era(year) if year else "modern"
    wins = kblib.transcript_windows(kblib.parse_vtt(vtts[0].read_text()), chapters=info.get("chapters"))
    chunks = [{"heading": "%s › %s" % (info.get("title") or vid, w["heading"]), "body": w["body"],
               "url": "%s&t=%ds" % (watch, int(w["start"]))} for w in wins]
    if info.get("description"):
        chunks.append({"heading": "%s › description" % (info.get("title") or vid), "body": info["description"][:1600],
                       "url": watch})
    res = kb_db.upsert_chunks(conn, src, chunks, cfg, era=era, ctype="transcript")
    out = {"windows": len(wins), "slides": 0, "captioned": 0, "embed_failed": res["embed_failed"]}
    if slides:
        frames = _extract_slides(vid, folder)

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
    _record_video(watch)
    return out
