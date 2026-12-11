"""Read side of the FRC CAD reference KB: markdown for search hits, mechanism briefs, robot cards, image lists, eval.

Used by scripts/kb.py. Needs psycopg (run through `uv run`).
"""
from __future__ import annotations

import re
from pathlib import Path
from typing import List, Optional, Sequence

import kb_db
import kblib

CURATED = kblib.REPO / "kb" / "curated"
_CONF_ORDER = "CASE confidence WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END"


def render_hits(res: dict, query: str) -> str:
    lines = ["# Search: %s" % query, ""]
    for note in res["notes"]:
        lines.append("> note: %s" % note)
    if res["notes"]:
        lines.append("")
    if not res["hits"]:
        lines.append("No hits.")
    for n, h in enumerate(res["hits"], 1):
        who = " · %s %s" % (h["team"], h["year"]) if h["team"] else ""
        lines.append("%d. **%s** [%s/%s%s, %s] score %s" % (n, h["heading"] or "(untitled)", h["source_kind"], h["type"],
                                                         who, h["era"], h["score"]))
        lines.append("   %s" % h["url"])
        lines.append("   %s" % h["snippet"].replace("\n", " "))
        if h["image_path"]:
            lines.append("   image: %s" % h["image_path"])
        for p in h["related_images"]:
            lines.append("   related: %s" % p)
    return "\n".join(lines) + "\n"


def _pattern_sections(text: str) -> dict:
    body = re.sub(r"^\s*<!--.*?-->\s*", "", text, flags=re.S)
    sections, current = {}, None
    for line in body.splitlines():
        m = re.match(r"^## (.+?)\s*$", line)
        if m:
            current = m.group(1)
            sections[current] = []
        elif current:
            sections[current].append(line)
    return {k: "\n".join(v).strip() for k, v in sections.items()}


def _reference_images(conn, cfg: kblib.Config, kind: str, n: int = 4) -> tuple:
    """Modern image chunks for a kind, reranked against '<kind> reference CAD layout' within tiers: exemplar
    studies, other sources, team-reference studies, whole-robot views of overlapping CAD variants."""
    rows = conn.execute(
        """SELECT i.path, COALESCE(i.caption, c.body), s.kind, r.team, r.year, i.view, c.heading,
                  (s.kind = 'study' AND r.exemplar IS TRUE), COALESCE(i.heading, '') LIKE '%%[overlapping variants]%%'
           FROM chunk c JOIN image i ON i.id = c.image_id JOIN source s ON s.id = c.source_id
           LEFT JOIN robot r ON r.id = COALESCE(i.robot_id, c.robot_id)
           LEFT JOIN mechanism m ON m.id = i.mechanism_id
           WHERE c.era IN ('modern', 'transition', 'any') AND (c.kinds && %s OR i.kinds && %s OR m.kind = %s)
             AND c.heading NOT LIKE '%%[superseded]%%'
           ORDER BY CASE WHEN s.kind = 'study' AND r.exemplar IS TRUE THEN 0
                         WHEN COALESCE(i.heading, '') LIKE '%%[overlapping variants]%%' THEN 3
                         WHEN s.kind = 'study' THEN 2 ELSE 1 END, c.id
           LIMIT 30""",
        ([kind], [kind], kind)).fetchall()
    note = None
    if len(rows) > n:
        try:
            ranked = kblib.rerank("%s reference CAD layout" % kind, [r[1] or "" for r in rows], cfg, top_n=len(rows))
            # exemplar studies, then other sources, then team-reference studies, then overlapping-variant views
            tier = lambda i: 0 if rows[i][7] else (3 if rows[i][8] else (2 if rows[i][2] == "study" else 1))
            rows = [rows[i] for i, _ in sorted(ranked, key=lambda r: tier(r[0]))]
        except kblib.ModelError as exc:
            note = "rerank skipped: %s" % exc
    return rows[:n], note


def brief(conn, cfg: kblib.Config, kind: str, *, curated_dir: Optional[Path] = None) -> str:
    """One-page pre-modelling brief for a mechanism kind, as markdown."""
    root = curated_dir or CURATED
    out = ["# Reference brief: %s" % kind, ""]
    pattern_path = root / "patterns" / ("%s.md" % kind)
    sections = _pattern_sections(pattern_path.read_text()) if pattern_path.exists() else {}
    if sections:
        out.append("Pattern: %s" % pattern_path)
        for name in ("What it is", "Typical parts", "Dimensions seen"):
            if sections.get(name):
                out += ["", "## %s" % name, "", sections[name]]
    else:
        out.append("No curated pattern for %s yet (kb/curated/patterns/%s.md)." % (kind, kind))
    facts = conn.execute(
        "SELECT statement, value, confidence, evidence FROM fact WHERE mechanism_kind = %%s ORDER BY %s, id LIMIT 8"
        % _CONF_ORDER, (kind,)).fetchall()
    out += ["", "## Facts", ""]
    out += ["- %s (%s; %s)" % (st, conf, ev[0]["url"]) for st, _v, conf, ev in facts] or ["- none curated yet"]
    images, note = _reference_images(conn, cfg, kind)
    out += ["", "## Reference images (open with Read)", ""]
    if note:
        out.append("> note: %s" % note)
    for path, caption, skind, team, year, view, heading, _exemplar, _overlap in images:
        who = "%s %s" % (team, year) if team else skind
        if skind == "study" and heading:
            who += ", " + heading.split(" › image ")[0]  # e.g. "Study kyle-dumper › SHT5000 [as-built]"
        out.append("- %s  (%s, %s view)\n  %s" % (kb_db._abs_media(path), who, view or "?",
                                                 (caption or heading or "").replace("\n", " ")[:240]))
    if not images:
        out.append("- none indexed for this kind yet")
    robots = conn.execute(
        """SELECT DISTINCT r.team, r.year, r.name, m.summary FROM mechanism m JOIN robot r ON r.id = m.robot_id
           WHERE m.kind = %s AND r.exemplar ORDER BY r.year DESC, r.team""", (kind,)).fetchall()
    out += ["", "## Exemplar robots", ""]
    out += ["- %s %s %s: %s" % (t, y, n, s) for t, y, n, s in robots] or ["- none studied yet"]
    checklist = [l.strip()[2:] for l in sections.get("Fit checklist", "").splitlines() if l.strip()[:2] in ("- ", "* ")]
    out += ["", "## Fit checklist", ""]
    out += ["- %s" % c for c in checklist + list(kblib.GENERIC_FIT_CHECKLIST)]
    return "\n".join(out) + "\n"


def robot_card(conn, team: int, year: int) -> str:
    robots = conn.execute("SELECT id, name, era, exemplar, study_status, cad_links, description FROM robot "
                          "WHERE team = %s AND year = %s ORDER BY id", (team, year)).fetchall()
    if not robots:
        return "No robot %s %s in the KB.\n" % (team, year)
    out = []
    for rid, name, era, exemplar, status, links, desc in robots:
        out += ["# %s %s: %s" % (team, year, name), "", "era %s · exemplar %s · study %s" % (era, exemplar, status)]
        if desc:
            out += ["", desc]
        out += ["", "## CAD links", ""] + ["- %s" % l["url"] for l in links]
        mechs = conn.execute("SELECT kind, summary FROM mechanism WHERE robot_id = %s ORDER BY kind", (rid,)).fetchall()
        if mechs:
            out += ["", "## Mechanisms", ""] + ["- **%s**: %s" % m for m in mechs]
        imgs = conn.execute("SELECT path, view, heading FROM image WHERE robot_id = %s ORDER BY id LIMIT 24",
                            (rid,)).fetchall()
        if imgs:
            out += ["", "## Images", ""] + ["- %s (%s) %s" % (kb_db._abs_media(p), v or "?", h or "") for p, v, h in imgs]
        out.append("")
    return "\n".join(out)


def images(conn, *, kind: Optional[str] = None, view: Optional[str] = None, limit: int = 20) -> List[dict]:
    where, params = ["true"], []
    if kind:
        where.append("(i.kinds && %s OR m.kind = %s)")
        params += [[kind], kind]
    if view:
        where.append("i.view = %s")
        params.append(view)
    rows = conn.execute(
        """SELECT i.path, i.view, i.caption, r.team, r.year FROM image i LEFT JOIN robot r ON r.id = i.robot_id
           LEFT JOIN mechanism m ON m.id = i.mechanism_id WHERE %s ORDER BY (r.exemplar IS TRUE) DESC, i.id DESC
           LIMIT %%s""" % " AND ".join(where), params + [limit]).fetchall()
    return [{"path": kb_db._abs_media(p), "view": v, "caption": c, "team": t, "year": y} for p, v, c, t, y in rows]


def evaluate(conn, cfg: kblib.Config, queries: Sequence[dict], *, k: int = 5) -> dict:
    """hit@k per search mode: a query hits when any top-k hit's url or heading contains an expected substring."""
    out = {}
    for mode in kb_db.SEARCH_MODES:
        hits, misses, notes = 0, [], set()
        for q in queries:
            res = kb_db.search(conn, cfg, q["q"], k=k, mode=mode)
            notes.update(n.split(":")[0] for n in res["notes"])
            found = any(e in (h["url"] or "") or e in (h["heading"] or "") for h in res["hits"] for e in q["expect"])
            hits += found
            if not found:
                misses.append(q["q"])
        out[mode] = {"hit@%d" % k: round(hits / len(queries), 3) if queries else 0.0, "misses": misses,
                     "notes": sorted(notes)}
    return out
