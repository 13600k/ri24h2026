"""Database tests for the knowledge base (scripts/kb_db.py and the ingest functions).

Run with `npm run test:kb` (uv provides psycopg). Under plain `npm test` (system python3 without
psycopg) or with the database down, the whole module is skipped.
"""
from __future__ import annotations

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import kblib  # noqa: E402
from kb_teststub import ModelStub  # noqa: E402

try:
    import psycopg  # noqa: F401
except ImportError:  # system python3 has no psycopg
    psycopg = None
kb_db = None
if psycopg is not None:
    import kb_db  # noqa: E402  (a missing or broken kb_db must fail loudly, not skip)

TEST_DB = "frc_kb_test"


def _admin_url() -> str:
    return kblib.load_config().db_url


def _test_url() -> str:
    base, _, _ = _admin_url().rpartition("/")
    return base + "/" + TEST_DB


def _db_available() -> bool:
    if kb_db is None:
        return False
    try:
        with psycopg.connect(_admin_url(), connect_timeout=3):
            return True
    except Exception:
        return False


@unittest.skipUnless(_db_available(), "psycopg or the KB database is not available")
class DbTestCase(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with psycopg.connect(_admin_url(), autocommit=True) as admin:
            admin.execute("DROP DATABASE IF EXISTS %s WITH (FORCE)" % TEST_DB)
            admin.execute("CREATE DATABASE %s" % TEST_DB)

    @classmethod
    def tearDownClass(cls):
        with psycopg.connect(_admin_url(), autocommit=True) as admin:
            admin.execute("DROP DATABASE IF EXISTS %s WITH (FORCE)" % TEST_DB)

    def setUp(self):
        self.stub = ModelStub(dims=4)
        self.cfg = self.make_cfg(self.stub)
        self.conn = kb_db.connect(self.cfg)
        kb_db.init_schema(self.conn, self.cfg)
        kb_db.truncate_all(self.conn)

    def tearDown(self):
        self.conn.close()
        self.stub.close()

    @staticmethod
    def make_cfg(stub):
        return kblib.load_config({"KB_DATABASE_URL": _test_url(), "KB_EMBED_URL": stub.base + "/v1",
                                  "KB_RERANK_URL": stub.base + "/v1/rerank", "KB_EMBED_DIMS": "4"})


class SchemaTests(DbTestCase):
    def test_init_schema_idempotent(self):
        kb_db.init_schema(self.conn, self.cfg)
        kb_db.init_schema(self.conn, self.cfg)
        self.assertEqual(kb_db.stats(self.conn)["chunks"], 0)

    def test_upsert_chunks_idempotent(self):
        src = kb_db.upsert_source(self.conn, kind="manual", url="https://example.test/a", title="A")
        chunks = [{"heading": "H", "body": "bearing block on the elevator carriage"},
                  {"heading": "H", "body": "swerve module corner"}]
        first = kb_db.upsert_chunks(self.conn, src, chunks, self.cfg, era="modern")
        second = kb_db.upsert_chunks(self.conn, src, chunks, self.cfg, era="modern")
        self.assertEqual((first["inserted"], first["existing"], first["embedded"]), (2, 0, 2))
        self.assertEqual((second["inserted"], second["existing"]), (0, 2))
        self.assertEqual(kb_db.stats(self.conn)["chunks"], 2)
        self.assertEqual(kb_db.upsert_source(self.conn, kind="manual", url="https://example.test/a"), src)

    def test_ingest_survives_embed_outage(self):
        down = ModelStub(dims=4, embed_fail=-1)
        try:
            cfg = self.make_cfg(down)
            src = kb_db.upsert_source(self.conn, kind="manual", url="https://example.test/b")
            out = kb_db.upsert_chunks(self.conn, src, [{"heading": "", "body": "one"}, {"heading": "", "body": "two"}],
                                      cfg, era="modern")
        finally:
            down.close()
        self.assertEqual((out["inserted"], out["embed_failed"]), (2, 2))
        self.assertEqual(kb_db.stats(self.conn)["chunks_unembedded"], 2)
        filled = kb_db.embed_missing(self.conn, self.cfg)
        self.assertEqual(filled["embedded"], 2)
        self.assertEqual(kb_db.stats(self.conn)["chunks_unembedded"], 0)

    def test_robot_era_generated(self):
        rid = kb_db.upsert_robot(self.conn, team=1678, year=2022, name="Comp Robot")
        again = kb_db.upsert_robot(self.conn, team=1678, year=2022, name="Comp Robot", description="d")
        self.assertEqual(rid, again)
        era = self.conn.execute("SELECT era FROM robot WHERE id = %s", (rid,)).fetchone()[0]
        self.assertEqual(era, "transition")
        none_year = kb_db.upsert_robot(self.conn, team=1, year=None, name="X")
        self.assertEqual(none_year, kb_db.upsert_robot(self.conn, team=1, year=None, name="X"))


if __name__ == "__main__":
    unittest.main()
