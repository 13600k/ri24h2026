"""Ingest pipelines for the FRC CAD reference knowledge base: one function per source."""
from __future__ import annotations

from pathlib import Path
from typing import Optional

import kb_db
import kblib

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
