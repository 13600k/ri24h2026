"""Database access for the FRC CAD reference knowledge base (psycopg 3; run through `uv run`)."""
from __future__ import annotations

import json
import sys
from typing import Iterable, List, Optional, Sequence

import psycopg

import kblib

TABLES = ("chunk", "fact", "image", "mechanism", "robot", "source", "kb_meta")


def log(msg: str) -> None:
    print("kb: " + msg, file=sys.stderr, flush=True)


def connect(cfg: kblib.Config) -> psycopg.Connection:
    return psycopg.connect(cfg.db_url, autocommit=True)


def vec_literal(vec: Sequence[float]) -> str:
    return "[" + ",".join("%.6g" % x for x in vec) + "]"


def init_schema(conn: psycopg.Connection, cfg: kblib.Config) -> None:
    """Apply kb/schema.sql (idempotent) with the configured embedding dimension."""
    sql = (kblib.REPO / "kb" / "schema.sql").read_text().replace("{dims}", str(cfg.embed_dims))
    conn.execute(sql)
    row = conn.execute("SELECT value FROM kb_meta WHERE key = 'embed_dims'").fetchone()
    if row is None:
        conn.execute("INSERT INTO kb_meta VALUES ('embed_dims', %s), ('embed_model', %s)",
                     (str(cfg.embed_dims), cfg.embed_model))
    elif int(row[0]) != cfg.embed_dims:
        log("schema has %s-dim embeddings but the config says %d: run `kb.py embed --rebuild`"
            % (row[0], cfg.embed_dims))


def drop_all(conn: psycopg.Connection) -> None:
    conn.execute("DROP TABLE IF EXISTS %s CASCADE" % ", ".join(TABLES))


def truncate_all(conn: psycopg.Connection) -> None:
    conn.execute("TRUNCATE chunk, fact, image, mechanism, robot, source RESTART IDENTITY CASCADE")


def upsert_source(conn, *, kind: str, url: str, title=None, author=None, year=None, raw_path=None,
                  meta=None) -> int:
    row = conn.execute(
        """INSERT INTO source (kind, url, title, author, year, raw_path, meta)
           VALUES (%s, %s, %s, %s, %s, %s, %s)
           ON CONFLICT (url) DO UPDATE SET
             kind = EXCLUDED.kind,
             title = COALESCE(EXCLUDED.title, source.title),
             author = COALESCE(EXCLUDED.author, source.author),
             year = COALESCE(EXCLUDED.year, source.year),
             raw_path = COALESCE(EXCLUDED.raw_path, source.raw_path),
             meta = source.meta || EXCLUDED.meta,
             fetched_at = now()
           RETURNING id""",
        (kind, url, title, author, year, raw_path, json.dumps(meta or {}))).fetchone()
    return row[0]


def upsert_robot(conn, *, team: int, year: Optional[int], name: str, team_name=None, description=None,
                 cad_links: Iterable[dict] = (), game=None, achievements=None) -> int:
    """Insert or update a robot keyed on (team, year, name); CAD links merge by URL, newest wins."""
    year = year or None
    links = list(cad_links)
    row = conn.execute(
        """INSERT INTO robot (team, year, name, team_name, description, cad_links, game, achievements)
           VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
           ON CONFLICT (team, year, name) DO UPDATE SET
             team_name = COALESCE(EXCLUDED.team_name, robot.team_name),
             description = COALESCE(EXCLUDED.description, robot.description),
             game = COALESCE(EXCLUDED.game, robot.game),
             achievements = COALESCE(EXCLUDED.achievements, robot.achievements),
             cad_links = EXCLUDED.cad_links || COALESCE(
                 (SELECT jsonb_agg(o) FROM jsonb_array_elements(robot.cad_links) o
                  WHERE NOT EXISTS (SELECT 1 FROM jsonb_array_elements(EXCLUDED.cad_links) n
                                    WHERE n->>'url' = o->>'url')), '[]'::jsonb)
           RETURNING id""",
        (team, year, name, team_name, description, json.dumps(links), game, achievements)).fetchone()
    return row[0]


def add_mechanism(conn, *, robot_id: int, kind: str, summary: str, params: dict, source_id: int) -> int:
    row = conn.execute(
        """INSERT INTO mechanism (robot_id, kind, summary, params, source_id) VALUES (%s, %s, %s, %s, %s)
           ON CONFLICT (robot_id, kind, summary) DO UPDATE SET params = EXCLUDED.params,
             source_id = EXCLUDED.source_id
           RETURNING id""",
        (robot_id, kind, summary, json.dumps(params), source_id)).fetchone()
    return row[0]


def upsert_image(conn, *, path: str, sha256: str, source_id: int, url=None, robot_id=None, mechanism_id=None,
                 view=None, heading=None, caption=None, caption_model=None, kinds: Iterable[str] = ()) -> int:
    row = conn.execute(
        """INSERT INTO image (sha256, path, url, source_id, robot_id, mechanism_id, view, heading, caption,
                              caption_model, kinds)
           VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
           ON CONFLICT (sha256) DO UPDATE SET
             heading = COALESCE(EXCLUDED.heading, image.heading),
             robot_id = COALESCE(EXCLUDED.robot_id, image.robot_id),
             mechanism_id = COALESCE(EXCLUDED.mechanism_id, image.mechanism_id),
             view = COALESCE(EXCLUDED.view, image.view),
             caption = COALESCE(EXCLUDED.caption, image.caption),
             caption_model = COALESCE(EXCLUDED.caption_model, image.caption_model),
             kinds = CASE WHEN cardinality(EXCLUDED.kinds) > 0 THEN EXCLUDED.kinds ELSE image.kinds END
           RETURNING id""",
        (sha256, path, url, source_id, robot_id, mechanism_id, view, heading, caption, caption_model,
         list(kinds))).fetchone()
    return row[0]


def _embed_rows(conn, cfg: kblib.Config, rows: List[tuple]) -> int:
    """Embed [(id, heading, body)] and store the vectors. Raises kblib.ModelError."""
    vecs = kblib.embed([((h or "") + "\n" + b).strip() for _, h, b in rows], cfg)
    with conn.cursor() as cur:
        cur.executemany("UPDATE chunk SET embedding = %s::halfvec, embed_model = %s WHERE id = %s",
                        [(vec_literal(v), cfg.embed_model, r[0]) for r, v in zip(rows, vecs)])
    return len(rows)


def upsert_chunks(conn, source_id: int, chunks: Sequence[dict], cfg: kblib.Config, *, era: str,
                  ctype: str = "doc", robot_id=None, mechanism_id=None, image_id=None, fact_id=None,
                  kinds: Optional[Sequence[str]] = None) -> dict:
    """Insert chunks (idempotent on (source_id, content_hash)) and embed any without a vector.

    Each chunk is {"heading", "body", "url"?, "robot_id"?, "kinds"?, "fact_id"?, "era"?}; per-chunk values override the
    keyword arguments, so one call can carry many robots and embed them in batches. An embedding failure
    never raises: the rows keep embedding NULL for `kb.py embed`, and the count is returned as embed_failed.
    """
    out = {"inserted": 0, "existing": 0, "embedded": 0, "embed_failed": 0}
    pending: List[tuple] = []
    for c in chunks:
        heading, body = c.get("heading") or "", c["body"]
        ks = c.get("kinds")
        if ks is None:
            ks = list(kinds) if kinds is not None else kblib.guess_kinds(heading + " " + body)
        chunk_robot = c.get("robot_id", robot_id)
        chunk_fact, chunk_era = c.get("fact_id", fact_id), c.get("era", era)
        row = conn.execute(
            """INSERT INTO chunk (source_id, robot_id, mechanism_id, image_id, fact_id, ctype, heading, body, url,
                                  era, kinds, content_hash)
               VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
               ON CONFLICT (source_id, content_hash) DO UPDATE SET
                 robot_id = COALESCE(EXCLUDED.robot_id, chunk.robot_id),
                 mechanism_id = COALESCE(EXCLUDED.mechanism_id, chunk.mechanism_id),
                 image_id = COALESCE(EXCLUDED.image_id, chunk.image_id),
                 fact_id = COALESCE(EXCLUDED.fact_id, chunk.fact_id),
                 ctype = EXCLUDED.ctype, url = EXCLUDED.url, era = EXCLUDED.era, kinds = EXCLUDED.kinds
               RETURNING id, (xmax = 0) AS inserted, embedding IS NULL AS unembedded""",
            (source_id, chunk_robot, mechanism_id, image_id, chunk_fact, ctype, heading, body, c.get("url"), chunk_era, ks,
             kblib.content_hash(heading + "\n" + body))).fetchone()
        out["inserted" if row[1] else "existing"] += 1
        if row[2]:
            pending.append((row[0], heading, body))
    if pending:
        try:
            out["embedded"] = _embed_rows(conn, cfg, pending)
        except kblib.ModelError as exc:
            out["embed_failed"] = len(pending)
            log("embedding skipped for %d chunks (backfill with `kb.py embed`): %s" % (len(pending), exc))
    return out


def embed_missing(conn, cfg: kblib.Config, *, rebuild: bool = False, batch: int = 256) -> dict:
    """Embed every chunk without a vector (or, with rebuild, re-embed everything at cfg's dimension)."""
    if rebuild:
        conn.execute("DROP INDEX IF EXISTS chunk_embedding_idx")
        conn.execute("ALTER TABLE chunk ALTER COLUMN embedding TYPE halfvec(%d) USING NULL" % cfg.embed_dims)
        conn.execute("UPDATE chunk SET embed_model = NULL")
        conn.execute("CREATE INDEX chunk_embedding_idx ON chunk USING hnsw (embedding halfvec_cosine_ops)")
        conn.execute("INSERT INTO kb_meta VALUES ('embed_dims', %s), ('embed_model', %s) "
                     "ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value",
                     (str(cfg.embed_dims), cfg.embed_model))
    out = {"embedded": 0, "failed": None}
    while True:
        rows = conn.execute("SELECT id, heading, body FROM chunk WHERE embedding IS NULL ORDER BY id LIMIT %s",
                            (batch,)).fetchall()
        if not rows:
            break
        try:
            out["embedded"] += _embed_rows(conn, cfg, rows)
        except kblib.ModelError as exc:
            out["failed"] = str(exc)
            break
    out["remaining"] = conn.execute("SELECT count(*) FROM chunk WHERE embedding IS NULL").fetchone()[0]
    return out


def stats(conn) -> dict:
    one = lambda sql: conn.execute(sql).fetchone()[0]  # noqa: E731
    return {
        "sources": dict(conn.execute("SELECT kind, count(*) FROM source GROUP BY kind ORDER BY kind").fetchall()),
        "robots": one("SELECT count(*) FROM robot"),
        "robots_modern_onshape": one(
            "SELECT count(*) FROM robot WHERE era = 'modern' AND EXISTS "
            "(SELECT 1 FROM jsonb_array_elements(cad_links) l WHERE l->>'did' IS NOT NULL)"),
        "robots_studied": one("SELECT count(*) FROM robot WHERE study_status = 'studied'"),
        "mechanisms": one("SELECT count(*) FROM mechanism"),
        "chunks": one("SELECT count(*) FROM chunk"),
        "chunks_by_type": dict(conn.execute("SELECT ctype, count(*) FROM chunk GROUP BY ctype ORDER BY 1").fetchall()),
        "chunks_unembedded": one("SELECT count(*) FROM chunk WHERE embedding IS NULL"),
        "images": one("SELECT count(*) FROM image"),
        "images_captioned": one("SELECT count(*) FROM image WHERE caption IS NOT NULL"),
        "facts": one("SELECT count(*) FROM fact"),
    }


def mark_studied(conn, robot_id: int, *, exemplar: bool = True) -> None:
    conn.execute("UPDATE robot SET exemplar = %s, study_status = 'studied' WHERE id = %s", (exemplar, robot_id))


def prune_chunks(conn, source_id: int, keep: Sequence[dict], ctype: Optional[str] = None) -> int:
    """Delete a source's chunks (of one ctype, if given) not in `keep` (chunks as passed to upsert_chunks)."""
    hashes = [kblib.content_hash((c.get("heading") or "") + "\n" + c["body"]) for c in keep]
    return conn.execute("DELETE FROM chunk WHERE source_id = %s AND NOT (content_hash = ANY(%s))"
                        " AND (%s::text IS NULL OR ctype = %s)", (source_id, hashes, ctype, ctype)).rowcount


def upsert_fact(conn, f: dict, from_file: str) -> None:
    conn.execute(
        """INSERT INTO fact (id, topic, mechanism_kind, statement, value, era, confidence, evidence, from_file)
           VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
           ON CONFLICT (id) DO UPDATE SET topic = EXCLUDED.topic, mechanism_kind = EXCLUDED.mechanism_kind,
             statement = EXCLUDED.statement, value = EXCLUDED.value, era = EXCLUDED.era,
             confidence = EXCLUDED.confidence, evidence = EXCLUDED.evidence, from_file = EXCLUDED.from_file""",
        (f["id"], f["topic"], f.get("mechanism_kind"), f["statement"], json.dumps(f.get("value")), f["era"],
         f["confidence"], json.dumps(f["evidence"]), from_file))


# ---------------------------------------------------------------- search

DEFAULT_ERAS = ("modern", "transition")
SEARCH_MODES = ("fts", "hybrid", "rerank")


def _filters(kinds, eras, sources, images_only):
    where, params = [], []
    if eras is not None:  # era-neutral curated chunks ("any") always count
        where.append("c.era = ANY(%s)")
        params.append(list(eras) + ["any"])
    if kinds:
        where.append("c.kinds && %s")
        params.append(list(kinds))
    if sources:
        where.append("s.kind = ANY(%s)")
        params.append(list(sources))
    if images_only:
        where.append("c.image_id IS NOT NULL")
    return (" AND ".join(where) or "true"), params


def search(conn, cfg: kblib.Config, query: str, *, kinds=None, eras=DEFAULT_ERAS, sources=None, images_only=False,
           k: int = 8, mode: str = "rerank") -> dict:
    """Full-text and vector top 50 fused with RRF, then (mode="rerank") the top 30 reranked.

    Degrades instead of failing: without the embedding endpoint it notes "vectors skipped", without the reranker
    "rerank skipped", and returns what full-text found."""
    if mode not in SEARCH_MODES:
        raise ValueError("mode must be one of %s" % (SEARCH_MODES,))
    notes: List[str] = []
    q = (query or "").strip()
    if not q:
        return {"hits": [], "notes": ["empty query"]}
    filt, params = _filters(kinds, eras, sources, images_only)
    base = "FROM chunk c JOIN source s ON s.id = c.source_id"
    rankings = [[r[0] for r in conn.execute(
        "SELECT c.id %s, websearch_to_tsquery('english', %%s) tq WHERE c.tsv @@ tq AND %s "
        "ORDER BY ts_rank_cd(c.tsv, tq) DESC, c.id LIMIT 50" % (base, filt), [q] + params).fetchall()]]
    if mode != "fts":
        try:
            vec = kblib.embed([q], cfg, query=True)[0]
            rankings.append([r[0] for r in conn.execute(
                "SELECT c.id %s WHERE c.embedding IS NOT NULL AND %s ORDER BY c.embedding <=> %%s::halfvec LIMIT 50"
                % (base, filt), params + [vec_literal(vec)]).fetchall()])
        except kblib.ModelError as exc:
            notes.append("vectors skipped: %s" % exc)
    fused = kblib.rrf(rankings)
    order = [(cid, score) for cid, score in fused]
    rows = _hit_rows(conn, [cid for cid, _ in order[:30 if mode == "rerank" else k]])
    if mode == "rerank" and order:
        cands = [cid for cid, _ in order[:30] if cid in rows]
        try:
            ranked = kblib.rerank(q, [_rerank_text(rows[cid]) for cid in cands], cfg, top_n=min(k, len(cands)))
            order = [(cands[i], score) for i, score in ranked]
        except kblib.ModelError as exc:
            notes.append("rerank skipped: %s" % exc)
    hits = []
    for cid, score in order[:k]:
        row = rows.get(cid)
        if row is None:
            continue
        hit = dict(row, score=round(float(score), 4))
        hit["related_images"] = _related_images(conn, row, hit["image_path"])
        hit.pop("_robot_id"), hit.pop("_mechanism_id"), hit.pop("_body")
        hits.append(hit)
    return {"hits": hits, "notes": notes}


def _rerank_text(row: dict) -> str:
    return ((row["heading"] or "") + "\n" + row["_body"]).strip()


def _abs_media(path: Optional[str]) -> Optional[str]:
    if not path:
        return None
    from pathlib import Path
    p = Path(path)
    return str(p if p.is_absolute() else kblib.REPO / p)


def _hit_rows(conn, ids: Sequence[int]) -> dict:
    if not ids:
        return {}
    rows = conn.execute(
        """SELECT c.id, c.ctype, c.heading, c.body, COALESCE(c.url, s.url), s.kind, r.team, r.year, c.era, c.kinds,
                  i.path, c.robot_id, c.mechanism_id
           FROM chunk c JOIN source s ON s.id = c.source_id
           LEFT JOIN robot r ON r.id = c.robot_id LEFT JOIN image i ON i.id = c.image_id
           WHERE c.id = ANY(%s)""", (list(ids),)).fetchall()
    return {r[0]: {"chunk_id": r[0], "type": r[1], "heading": r[2], "snippet": r[3][:300], "url": r[4],
                   "source_kind": r[5], "team": r[6], "year": r[7], "era": r[8], "kinds": list(r[9] or []),
                   "image_path": _abs_media(r[10]), "_robot_id": r[11], "_mechanism_id": r[12], "_body": r[3]}
            for r in rows}


def _related_images(conn, row: dict, own: Optional[str]) -> List[str]:
    if row["_robot_id"] is None:
        return []
    paths = [_abs_media(p) for (p,) in conn.execute(
        """SELECT i.path FROM image i LEFT JOIN source s ON s.id = i.source_id WHERE i.robot_id = %s
             AND COALESCE(i.heading, '') NOT LIKE '%%[superseded]%%'
           ORDER BY (s.kind = 'study') DESC, (i.mechanism_id IS NOT DISTINCT FROM %s) DESC, (i.view IS NOT NULL) DESC,
                    i.id LIMIT 4""",
        (row["_robot_id"], row["_mechanism_id"])).fetchall()]
    return [p for p in paths if p != own][:3]
