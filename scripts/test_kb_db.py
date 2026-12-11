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


class RobotLinkTests(DbTestCase):
    def test_robot_links_merge_by_url(self):
        rid = kb_db.upsert_robot(self.conn, team=2, year=2024, name="R", cad_links=[{"url": "u1"}, {"url": "u2"}])
        kb_db.upsert_robot(self.conn, team=2, year=2024, name="R", cad_links=[{"url": "u1", "did": "d"}])
        links = self.conn.execute("SELECT cad_links FROM robot WHERE id = %s", (rid,)).fetchone()[0]
        self.assertEqual(sorted(l["url"] for l in links), ["u1", "u2"])
        self.assertIn({"url": "u1", "did": "d"}, links)


class ImageTests(DbTestCase):
    def test_store_image_dedupes_and_writes_caption_chunk(self):
        import tempfile
        import kb_ingest
        src = kb_db.upsert_source(self.conn, kind="manual", url="https://example.test/img")
        with tempfile.TemporaryDirectory() as tmp:
            img = Path(tmp) / "a.png"
            img.write_bytes(b"\x89PNG\r\n\x1a\nfake-image")
            media = Path(tmp) / "media"
            kw = dict(source_id=src, url="https://example.test/img", heading="Page › Elevator",
                      context="cascade elevator", era="modern", media_dir="manual",
                      caption={"caption": "A two-stage cascade elevator with bearing blocks.", "kinds": ["elevator"],
                               "view": "iso", "model": "stub"}, media_root=media)
            first = kb_ingest.store_image(self.conn, self.cfg, img, **kw)
            second = kb_ingest.store_image(self.conn, self.cfg, img, **kw)
            self.assertEqual(first, second)
            path = self.conn.execute("SELECT path FROM image WHERE id = %s", (first,)).fetchone()[0]
            self.assertTrue(path.endswith(".png"))
        st = kb_db.stats(self.conn)
        self.assertEqual((st["images"], st["images_captioned"], st["chunks_by_type"].get("caption")), (1, 1, 1))
        kinds = self.conn.execute("SELECT kinds FROM chunk WHERE image_id = %s", (first,)).fetchone()[0]
        self.assertEqual(kinds, ["elevator"])


class ChiefDelphiTests(DbTestCase):
    def test_cd_ingest_skips_404(self):
        import json, tempfile
        import kb_ingest
        lst = {"threads": [
            {"id": 111, "url": "https://www.chiefdelphi.com/t/gone/111", "title": "Gone", "team": 9001, "year": 2024,
             "why": "deleted thread"},
            {"id": 222, "url": "https://www.chiefdelphi.com/t/robot-cad/222", "title": "9002 CAD Release", "team": 9002,
             "year": 2025, "why": "test"}]}
        topic = {"title": "9002 CAD Release", "post_stream": {"posts": [
            {"post_number": 1, "username": "op", "cooked": "<p>Elevator with <a href=\"https://cad.onshape.com/documents/"
             "0123456789abcdef01234567/w/89abcdef0123456789abcdef/e/fedcba9876543210fedcba98\">CAD</a></p>"},
            {"post_number": 2, "username": "fan", "cooked": "<p>congrats!</p>"},
            {"post_number": 3, "username": "op", "cooked": "<p>Swerve: MK4i, 6.75:1</p>"}]}}

        def fake_fetch(url, **kw):
            if "/t/111" in url:
                raise kblib.NotFound("404 " + url)
            return json.dumps(topic).encode()
        orig = kb_ingest.fetch_url
        kb_ingest.fetch_url = fake_fetch
        try:
            with tempfile.TemporaryDirectory() as tmp:
                lp = Path(tmp) / "threads.json"
                lp.write_text(json.dumps(lst))
                out = kb_ingest.ingest_chiefdelphi(self.conn, self.cfg, raw_dir=Path(tmp), list_path=lp, delay=0,
                                                   captions=False)
        finally:
            kb_ingest.fetch_url = orig
        self.assertEqual((out["threads"], out["skipped"]), (1, 1))
        bodies = [r[0] for r in self.conn.execute("SELECT body FROM chunk WHERE ctype = 'post'").fetchall()]
        self.assertEqual(len(bodies), 2)  # only the original poster's posts
        self.assertFalse(any("congrats" in b for b in bodies))
        links = self.conn.execute("SELECT cad_links FROM robot WHERE team = 9002").fetchone()[0]
        self.assertEqual(links[0]["did"], "0123456789abcdef01234567")


class StudyTests(DbTestCase):
    def test_study_ingest(self):
        import json, tempfile
        import kb_ingest
        with tempfile.TemporaryDirectory() as tmp:
            sdir = Path(tmp) / "9001-2024"
            sdir.mkdir()
            shot = Path(tmp) / "main-iso.png"
            shot.write_bytes(b"\x89PNG\r\n\x1a\nstudy-shot")
            (sdir / "study.json").write_text(json.dumps({
                "version": 1, "key": "9001-2024", "takenAt": "2026-12-11T00:00:00Z",
                "url": "https://cad.onshape.com/documents/0123456789abcdef01234567/w/89abcdef0123456789abcdef/e/"
                       "fedcba9876543210fedcba98",
                "tabs": [{"name": "Robot", "type": "assembly", "eid": "e"}], "mainAssembly": "Robot",
                "instances": ["Elevator <1>", "Drivetrain <1>"],
                "bom": [{"item": "1", "depth": 0, "isAssembly": True, "qty": 1, "partNumber": "", "description": "",
                         "name": "Elevator", "vendor": ""},
                        {"item": "1.1", "depth": 1, "isAssembly": False, "qty": 2, "partNumber": "WCP-0941",
                         "description": "Kraken X44", "name": "Kraken X44 Brushless Motor", "vendor": ""}],
                "features": {}, "variables": [], "errors": [],
                "shots": [{"file": str(shot), "view": "iso", "subject": "main"}]}))
            (sdir / "notes.md").write_text(
                '<!-- kb: {"key": "9001-2024", "mechanisms": [{"kind": "elevator", "summary": "two-stage cascade", '
                '"params": {"motors": [{"model": "Kraken X44", "n": 2}]}}]} -->\n# 9001 2024\n\n## Overview\n\n'
                'Cascade elevator.\n\n## How it fits\n\nBearing blocks ride the 2x1 stage tubes.\n')
            out = kb_ingest.ingest_study(self.conn, self.cfg, "9001-2024", studies_dir=Path(tmp), captions=False,
                                         media_root=Path(tmp) / "media")
        self.assertEqual((out["mechanisms"], out["images"]), (1, 1))
        row = self.conn.execute("SELECT exemplar, study_status FROM robot WHERE team = 9001 AND year = 2024").fetchone()
        self.assertEqual(row, (True, "studied"))
        types = kb_db.stats(self.conn)["chunks_by_type"]
        self.assertGreaterEqual(types.get("study", 0), 3)  # notes + BOM summary + instance list
        bom = self.conn.execute("SELECT body FROM chunk WHERE heading LIKE '%%BOM%%'").fetchone()[0]
        self.assertIn("2 × Kraken X44 Brushless Motor (WCP-0941)", bom)


class SpectrumIngestTests(DbTestCase):
    def test_spectrum_ingest_twice_same_counts(self):
        import tempfile
        import kb_ingest
        html = (Path(__file__).resolve().parent / "fixtures" / "kb" / "spectrum_page.html").read_bytes()
        calls = []
        orig = kb_ingest.fetch_url
        kb_ingest.fetch_url = lambda url, **kw: calls.append(url) or html
        try:
            with tempfile.TemporaryDirectory() as raw:
                first = kb_ingest.ingest_spectrum(self.conn, self.cfg, raw_dir=Path(raw))
                second = kb_ingest.ingest_spectrum(self.conn, self.cfg, raw_dir=Path(raw))
        finally:
            kb_ingest.fetch_url = orig
        self.assertEqual(len(calls), 1)  # the second run reads the cached page
        self.assertEqual((first["robots"], first["modern_onshape"]), (3, 1))
        self.assertEqual(first["cd_links"], ["https://www.chiefdelphi.com/t/test-cad-release/123456"])
        self.assertEqual(second["robots"], 3)
        st = kb_db.stats(self.conn)
        self.assertEqual((st["robots"], st["chunks"]), (3, 3))
        era = self.conn.execute("SELECT c.era FROM chunk c JOIN robot r ON r.id = c.robot_id WHERE r.team = 9002"
                                ).fetchone()[0]
        self.assertEqual(era, "legacy")


if __name__ == "__main__":
    unittest.main()
