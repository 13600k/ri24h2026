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

    Each chunk is {"heading", "body", "url"?, "robot_id"?, "kinds"?}; per-chunk robot_id/kinds override the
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
            (source_id, chunk_robot, mechanism_id, image_id, fact_id, ctype, heading, body, c.get("url"), era, ks,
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


def mark_studied(conn, robot_id: int) -> None:
    conn.execute("UPDATE robot SET exemplar = true, study_status = 'studied' WHERE id = %s", (robot_id,))
