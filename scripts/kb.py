# /// script
# requires-python = ">=3.11"
# dependencies = ["psycopg[binary]==3.3.10", "pypdf==7.3.1"]
# ///
"""FRC CAD reference knowledge base CLI.

  uv run scripts/kb.py init | stats | embed [--rebuild] | dump | rebuild
  uv run scripts/kb.py ingest spectrum|frcdesign [--refresh] [--no-captions]
  uv run scripts/kb.py cd-candidates [--pages N]; ingest chiefdelphi  (curated list only)
  uv run scripts/kb.py ingest study <key> | --all   (after node scripts/kb_study.mjs and notes.md)
  uv run scripts/kb.py ingest youtube <url> [--no-captions] [--crop w:h:x:y --threshold 0.1]

Start the database first: npm run kb:up. Output is JSON on stdout; progress goes to stderr.
Embeddings and rerank run on mw1max (see kblib.DEFAULTS); nothing runs a model locally.
"""
from __future__ import annotations

import argparse
import datetime
import json
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import kb_db  # noqa: E402
import kb_ingest  # noqa: E402
import kblib  # noqa: E402

# Offline re-ingest steps for `rebuild`, in order: (name, function(conn, cfg) -> dict). Later tasks add to it.
REBUILD_STEPS: list = [
    ("spectrum", lambda conn, cfg: kb_ingest.ingest_spectrum(conn, cfg)),
    ("frcdesign", lambda conn, cfg: kb_ingest.ingest_frcdesign(conn, cfg)),
    ("youtube", lambda conn, cfg: {v["url"]: kb_ingest.ingest_youtube(conn, cfg, v["url"], crop=v.get("crop"),
                                                                     threshold=v.get("threshold", 0.3))
                                   for v in kb_ingest.load_videos()}),
    ("chiefdelphi", lambda conn, cfg: kb_ingest.ingest_chiefdelphi(conn, cfg) if kb_ingest.CD_LIST.exists() else {}),
    ("studies", lambda conn, cfg: {k: kb_ingest.ingest_study(conn, cfg, k) for k in study_keys()}),
]


def study_keys() -> list:
    return sorted(p.parent.name for p in kb_ingest.STUDIES.glob("*/study.json"))


def emit(obj) -> None:
    print(json.dumps(obj, indent=1, default=str))


def cmd_init(conn, cfg, args):
    kb_db.init_schema(conn, cfg)
    emit({"ok": True, "db": cfg.db_url.rsplit("@", 1)[-1], "embed_dims": cfg.embed_dims})


def cmd_stats(conn, cfg, args):
    emit(kb_db.stats(conn))


def cmd_embed(conn, cfg, args):
    emit(kb_db.embed_missing(conn, cfg, rebuild=args.rebuild))


def cmd_dump(conn, cfg, args):
    out_dir = kblib.REPO / "kb" / "backups"
    out_dir.mkdir(parents=True, exist_ok=True)
    path = out_dir / ("frc_kb-%s.dump" % datetime.datetime.now().strftime("%Y%m%d-%H%M"))
    with open(path, "wb") as fh:
        subprocess.run(["docker", "compose", "-f", str(kblib.REPO / "kb" / "compose.yml"), "exec", "-T", "db",
                        "pg_dump", "-U", "kb", "-Fc", "frc_kb"], stdout=fh, check=True)
    emit({"ok": True, "path": str(path), "bytes": path.stat().st_size})


def cmd_rebuild(conn, cfg, args):
    kb_db.drop_all(conn)
    kb_db.init_schema(conn, cfg)
    results = {}
    for name, step in REBUILD_STEPS:
        kb_db.log("rebuild: " + name)
        results[name] = step(conn, cfg)
    emit({"ok": True, "steps": results, "stats": kb_db.stats(conn)})


def cmd_ingest(conn, cfg, args):
    if args.source == "spectrum":
        out = kb_ingest.ingest_spectrum(conn, cfg, refresh=args.refresh)
        out["cd_links"] = len(out["cd_links"])
        emit(out)
    elif args.source == "youtube":
        if not args.target:
            raise SystemExit("usage: kb.py ingest youtube <url>")
        emit(kb_ingest.ingest_youtube(conn, cfg, args.target, slides=not args.no_captions, crop=args.crop,
                                      threshold=args.threshold))
    elif args.source == "study":
        keys = study_keys() if args.all else [args.target]
        if not keys or keys == [None]:
            raise SystemExit("usage: kb.py ingest study <key> | --all")
        emit({k: kb_ingest.ingest_study(conn, cfg, k, captions=not args.no_captions) for k in keys})
    elif args.source == "chiefdelphi":
        emit(kb_ingest.ingest_chiefdelphi(conn, cfg, refresh=args.refresh, captions=not args.no_captions))
    elif args.source == "frcdesign":
        emit(kb_ingest.ingest_frcdesign(conn, cfg, refresh=args.refresh, captions=not args.no_captions))


def cmd_cd_candidates(conn, cfg, args):
    emit(kb_ingest.cd_candidates(conn, cfg, pages=args.pages))


def build_parser() -> argparse.ArgumentParser:
    ap = argparse.ArgumentParser(prog="kb.py", description=__doc__.splitlines()[0])
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("init", help="create the schema (idempotent)").set_defaults(func=cmd_init)
    sub.add_parser("stats", help="counts by table").set_defaults(func=cmd_stats)
    p = sub.add_parser("embed", help="embed chunks that have no vector")
    p.add_argument("--rebuild", action="store_true", help="re-embed everything (after a model change)")
    p.set_defaults(func=cmd_embed)
    p = sub.add_parser("ingest", help="ingest one source")
    p.add_argument("source", choices=["spectrum", "frcdesign", "youtube", "chiefdelphi", "study"])
    p.add_argument("--all", action="store_true", help="study: every kb/studies/<key>/ with a study.json")
    p.add_argument("target", nargs="?", help="youtube: the talk's URL; study: a study key or --all")
    p.add_argument("--refresh", action="store_true", help="re-fetch instead of using kb/raw")
    p.add_argument("--no-captions", action="store_true", help="store images without Qwen captions")
    p.add_argument("--crop", help="youtube: ffmpeg crop w:h:x:y of the slide area (video-call recordings)")
    p.add_argument("--threshold", type=float, default=0.3, help="youtube: scene-change threshold")
    p.set_defaults(func=cmd_ingest)
    p = sub.add_parser("cd-candidates", help="list candidate Chief Delphi CAD-release threads (<= 5 tag pages)")
    p.add_argument("--pages", type=int, default=5, choices=range(1, 6))
    p.set_defaults(func=cmd_cd_candidates)
    sub.add_parser("dump", help="pg_dump into kb/backups/").set_defaults(func=cmd_dump)
    sub.add_parser("rebuild", help="drop everything and re-ingest from kb/raw and the committed files"
                   ).set_defaults(func=cmd_rebuild)
    return ap


def main(argv=None) -> int:
    args = build_parser().parse_args(argv)
    cfg = kblib.load_config()
    with kb_db.connect(cfg) as conn:
        if args.cmd != "rebuild":
            kb_db.init_schema(conn, cfg)
        args.func(conn, cfg, args)
    return 0


if __name__ == "__main__":
    sys.exit(main())
