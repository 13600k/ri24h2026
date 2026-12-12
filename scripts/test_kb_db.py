"""Database tests for the knowledge base (scripts/kb_db.py and the ingest functions).

Run with `npm run test:kb` (uv provides psycopg). Under plain `npm test` (system python3 without
psycopg) or with the database down, the whole module is skipped.
"""
from __future__ import annotations

import json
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
                "features": {}, "errors": [],
                "variables": [{"studio": "masterVariables", "name": "chassisWidth", "value": "29 in",
                               "description": "module to module chassis width"}],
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
        var = self.conn.execute("SELECT body FROM chunk WHERE heading LIKE '%%variables%%'").fetchone()[0]
        self.assertIn("chassisWidth = 29 in (module to module chassis width)", var)

    def test_study_v2_ingest_adds_made_vs_bought_and_linked_flags(self):
        import json, tempfile
        import kb_ingest
        with tempfile.TemporaryDirectory() as tmp:
            sdir = Path(tmp) / "9008-2026"
            sdir.mkdir()
            bom = [{"item": "1", "depth": 0, "isAssembly": True, "qty": 1, "partNumber": "", "description": "",
                    "name": "Intake", "vendor": "", "material": "", "source": "team"},
                   {"item": "1.1", "depth": 1, "isAssembly": False, "qty": 2, "partNumber": "", "description": "",
                    "name": "Arm plate", "vendor": "", "material": "Polycarbonate", "source": "team"}]
            (sdir / "study.json").write_text(json.dumps({
                "version": 2, "key": "9008-2026", "url": "https://cad.onshape.com/documents/0123456789abcdef01234567/v/"
                "89abcdef0123456789abcdef/e/fedcba9876543210fedcba98", "tabs": [], "mainAssembly": "Robot",
                "instances": [{"name": "Intake <1>", "linked": False}, {"name": "MK5n <1>", "linked": True}],
                "bom": bom, "bomHeader": ["Item", "Quantity", "Name", "Material"],
                "sourcing": {"materialColumn": True, "assemblies": {"cots": 0, "team": 1, "unknown": 0},
                             "parts": {"cots": {"rows": 0, "qty": 0}, "team": {"rows": 1, "qty": 2},
                                       "unknown": {"rows": 0, "qty": 0}},
                             "materials": {"cots": {}, "team": {"Polycarbonate": 2}, "unknown": {}},
                             "teamPartsWithoutMaterial": 0},
                "features": {}, "variables": [], "shots": [], "errors": []}))
            notes = ('<!-- kb: {"key": "9008-2026", "mechanisms": [{"kind": "intake-ground", "summary": "s"}]} -->\n'
                     "## How it fits\n\nx\n")
            (sdir / "notes.md").write_text(notes)
            with self.assertRaises(ValueError):  # a version 2 study needs the Made vs bought section
                kb_ingest.ingest_study(self.conn, self.cfg, "9008-2026", studies_dir=Path(tmp), captions=False)
            (sdir / "notes.md").write_text(notes + "\n## Made vs bought\n\nPlates are team-made polycarbonate.\n")
            kb_ingest.ingest_study(self.conn, self.cfg, "9008-2026", studies_dir=Path(tmp), captions=False)
        made = self.conn.execute("SELECT body FROM chunk WHERE heading LIKE '%%› made vs bought (BOM)'").fetchone()[0]
        self.assertIn("Arm plate [Polycarbonate]", made)
        inst = self.conn.execute("SELECT body FROM chunk WHERE heading LIKE '%%top-level instances'").fetchone()[0]
        self.assertIn("MK5n <1> (from another document)", inst)
        self.assertNotIn("Intake <1> (from another document)", inst)


class StudyNamedKeyTests(DbTestCase):
    def test_named_study_key_takes_team_and_year_from_the_header(self):
        import json, tempfile
        import kb_ingest
        with tempfile.TemporaryDirectory() as tmp:
            sdir = Path(tmp) / "alice-dumper"
            sdir.mkdir()
            shot = Path(tmp) / "main-iso.png"
            shot.write_bytes(b"\x89PNG\r\n\x1a\nnamed-shot")
            (sdir / "study.json").write_text(json.dumps({
                "key": "alice-dumper", "url": "https://cad.onshape.com/documents/0123456789abcdef01234567/v/"
                "89abcdef0123456789abcdef/e/fedcba9876543210fedcba98", "tabs": [], "instances": [], "bom": [],
                "features": {}, "variables": [], "errors": [],
                "shots": [{"file": str(shot), "view": "iso", "subject": "main"}]}))
            (sdir / "notes.md").write_text(
                '<!-- kb: {"key": "alice-dumper", "team": 9005, "year": 2021, "mechanisms": [{"kind": "dumper", '
                '"summary": "tilting hopper", "params": {}}]} -->\n# Alice\n\n## How it fits\n\nx\n')
            comp = kb_db.upsert_robot(self.conn, team=9005, year=2021, name="Comp Robot", cad_links=[])
            kb_db.mark_studied(self.conn, comp, exemplar=False)  # the team's own robot, studied as a team reference
            out = kb_ingest.ingest_study(self.conn, self.cfg, "alice-dumper", studies_dir=Path(tmp), captions=False,
                                         media_root=Path(tmp) / "media")
        self.assertEqual(out["mechanisms"], 1)
        rows = self.conn.execute("SELECT name, exemplar, study_status, era FROM robot WHERE team = 9005 ORDER BY id").fetchall()
        self.assertEqual(rows, [("Comp Robot", False, "studied", "legacy"),
                                ("Study alice-dumper", True, "studied", "legacy")])  # its own row, not the comp robot's
        self.assertEqual(self.conn.execute("SELECT DISTINCT era FROM chunk WHERE robot_id IS NOT NULL").fetchall(),
                         [("legacy",)])

    def test_unknown_instance_alone_does_not_mark_overlapping_variants(self):
        import json, tempfile
        import kb_ingest
        with tempfile.TemporaryDirectory() as tmp:
            sdir = Path(tmp) / "9007-2024"
            sdir.mkdir()
            shot = Path(tmp) / "main-iso.png"
            shot.write_bytes(b"\x89PNG\r\n\x1a\nunknown-only")
            (sdir / "study.json").write_text(json.dumps({
                "key": "9007-2024", "url": "https://example.org/9007", "tabs": [], "bom": [], "features": {},
                "variables": [], "errors": [], "instances": [{"name": "Drivetrain <1>"}, {"name": "Climber <1>"}],
                "shots": [{"file": str(shot), "view": "iso", "subject": "main"}]}))
            (sdir / "notes.md").write_text(
                '<!-- kb: {"key": "9007-2024", "instances": {"Drivetrain": "as-built", "Climber": "unknown"}, '
                '"mechanisms": [{"kind": "swerve", "summary": "s", "params": {}}]} -->\n# 9007\n\n## How it fits\n\nx\n')
            kb_ingest.ingest_study(self.conn, self.cfg, "9007-2024", studies_dir=Path(tmp), captions=False,
                                   media_root=Path(tmp) / "media")
        heading = self.conn.execute("SELECT heading FROM image").fetchone()[0]
        self.assertNotIn("overlapping variants", heading)

    def test_reingest_drops_mechanisms_no_longer_in_the_header(self):
        import json, tempfile
        import kb_ingest
        with tempfile.TemporaryDirectory() as tmp:
            sdir = Path(tmp) / "9006-2025"
            sdir.mkdir()
            (sdir / "study.json").write_text(json.dumps({"key": "9006-2025", "url": "https://example.org/9006",
                                                         "tabs": [], "instances": [], "bom": [], "features": {},
                                                         "variables": [], "errors": [], "shots": []}))
            notes = ('<!-- kb: {"key": "9006-2025", "mechanisms": [{"kind": "shooter", "summary": "%s", "params": {}}]} '
                     '-->\n# 9006\n\n## How it fits\n\nx\n')
            (sdir / "notes.md").write_text(notes % "first draft")
            kb_ingest.ingest_study(self.conn, self.cfg, "9006-2025", studies_dir=Path(tmp), captions=False)
            (sdir / "notes.md").write_text(notes % "second draft")
            kb_ingest.ingest_study(self.conn, self.cfg, "9006-2025", studies_dir=Path(tmp), captions=False)
        self.assertEqual(self.conn.execute("SELECT summary FROM mechanism").fetchall(), [("second draft",)])

    def test_validate_study_checks_header_team_and_year(self):
        base = ('<!-- kb: {"key": "alice-dumper", %s "mechanisms": [{"kind": "dumper", "summary": "s", "params": {}}]} '
                '-->\n# A\n\n## How it fits\n\nx\n')
        self.assertEqual(kblib.validate_study(base % '"team": 469, "year": 2026,'), [])
        self.assertTrue(kblib.validate_study(base % '"team": "469", "year": 2026,'))
        self.assertTrue(kblib.validate_study(base % '"team": 469, "year": 26,'))


class StudyVariantTests(DbTestCase):
    def test_study_labels_variants_that_never_coexisted(self):
        import json, tempfile
        import kb_ingest
        with tempfile.TemporaryDirectory() as tmp:
            sdir = Path(tmp) / "9002-2026"
            sdir.mkdir()
            shots = []
            for subject in ("main", "SHT0000", "SHT4000_V2", "CLM1010"):
                f = Path(tmp) / ("%s.png" % subject)
                f.write_bytes(b"\x89PNG\r\n\x1a\n" + subject.encode())
                shots.append({"file": str(f), "view": "iso", "subject": subject})
            (sdir / "study.json").write_text(json.dumps({
                "version": 1, "key": "9002-2026", "url": "https://cad.onshape.com/documents/0123456789abcdef01234567/v/"
                "89abcdef0123456789abcdef/e/fedcba9876543210fedcba98", "tabs": [], "mainAssembly": "Robot",
                "instances": [{"name": "SHT0000 <1>", "suppressed": False, "hidden": False},
                              {"name": "SHT4000_V2 <1>", "suppressed": False, "hidden": False},
                              {"name": "CLM0000 <1>", "suppressed": True, "hidden": False},
                              {"name": "CLM1010 <1>", "suppressed": False, "hidden": False}],
                "bom": [], "features": {}, "variables": [], "errors": [], "shots": shots}))
            (sdir / "notes.md").write_text(
                '<!-- kb: {"key": "9002-2026", "mechanisms": [{"kind": "shooter", "summary": "V2 flywheel"}], '
                '"role": "team-reference", "subsystems": {"SHT4000_V2": ["turret", "shooter"]}, '
                '"instances": {"SHT4000_V2": "as-built", "SHT0000": "superseded", "CLM1010": "excluded", '
                '"CLM0000": "excluded"}} -->\n# 9002\n\n## How it fits\n\nx\n')
            kb_ingest.ingest_study(self.conn, self.cfg, "9002-2026", studies_dir=Path(tmp), captions=False,
                                   media_root=Path(tmp) / "media")
        heads = dict(self.conn.execute("SELECT path, heading FROM image").fetchall())
        by_subject = {h.split(" › ")[1].split(" ")[0]: h for h in heads.values()}
        self.assertIn("[superseded]", by_subject["SHT0000"])
        self.assertIn("[as-built]", by_subject["SHT4000_V2"])
        self.assertIn("[overlapping variants]", by_subject["main"])
        inst = self.conn.execute("SELECT body FROM chunk WHERE heading LIKE '%%top-level instances%%'").fetchone()[0]
        self.assertIn("SHT0000 <1> [superseded]", inst)
        self.assertNotIn("CLM", inst)  # excluded: never on the real robot, ignored entirely
        self.assertEqual(self.conn.execute("SELECT exemplar, study_status FROM robot WHERE team = 9002").fetchone(),
                         (False, "studied"))  # a team reference is studied but not held up as an exemplar
        self.assertIn("[team reference]", by_subject["SHT4000_V2"])
        kinds, mech = self.conn.execute(
            "SELECT i.kinds, m.kind FROM image i LEFT JOIN mechanism m ON m.id = i.mechanism_id "
            "WHERE i.heading LIKE '%%SHT4000_V2%%'").fetchone()
        self.assertEqual(kinds[:2], ["turret", "shooter"])
        self.assertEqual(mech, "shooter")  # the header's only mechanism is the shooter
        self.assertNotIn("CLM1010", by_subject)
        main_ctx = self.conn.execute("SELECT heading FROM image WHERE heading LIKE '%%main%%'").fetchone()[0]
        self.assertIn("[overlapping variants]", main_ctx)


class StudyReingestTests(DbTestCase):
    def test_reingest_replaces_edited_notes_and_keeps_captions(self):
        import json, tempfile
        import kb_ingest
        with tempfile.TemporaryDirectory() as tmp:
            sdir = Path(tmp) / "9003-2025"
            sdir.mkdir()
            shot = Path(tmp) / "main-iso.png"
            shot.write_bytes(b"\x89PNG\r\n\x1a\nreingest")
            (sdir / "study.json").write_text(json.dumps({
                "version": 1, "key": "9003-2025", "url": "https://cad.onshape.com/documents/0123456789abcdef01234567/v/"
                "89abcdef0123456789abcdef/e/fedcba9876543210fedcba98", "tabs": [], "instances": [], "bom": [],
                "features": {}, "variables": [], "errors": [], "shots": [{"file": str(shot), "view": "iso", "subject": "main"}]}))
            notes = ('<!-- kb: {"key": "9003-2025", "mechanisms": [{"kind": "elevator", "summary": "cascade"}]} -->\n'
                     "# 9003\n\n## How it fits\n\n%s\n")
            (sdir / "notes.md").write_text(notes % "First draft of the fit notes.")
            cap = {"caption": "iso render of an elevator robot", "kinds": ["elevator"], "view": "iso", "model": "test"}
            orig = kb_ingest.caption_image
            kb_ingest.caption_image = lambda path, context: cap
            try:
                kb_ingest.ingest_study(self.conn, self.cfg, "9003-2025", studies_dir=Path(tmp), media_root=Path(tmp) / "m")
                (sdir / "notes.md").write_text((notes % "Second draft replaces the first.").replace(
                    '"key": "9003-2025",', '"key": "9003-2025", "role": "team-reference",'))
                kb_ingest.ingest_study(self.conn, self.cfg, "9003-2025", studies_dir=Path(tmp), media_root=Path(tmp) / "m")
            finally:
                kb_ingest.caption_image = orig
        bodies = [b for (b,) in self.conn.execute("SELECT body FROM chunk WHERE ctype = 'study'").fetchall()]
        self.assertFalse(any("First draft" in b for b in bodies), bodies)
        self.assertTrue(any("Second draft" in b for b in bodies))
        self.assertEqual(kb_db.stats(self.conn)["chunks_by_type"].get("caption"), 1)
        self.assertIn("[team reference]", self.conn.execute("SELECT heading FROM image").fetchone()[0])
        self.assertIn("[team reference]",
                      self.conn.execute("SELECT heading FROM chunk WHERE ctype = 'caption'").fetchone()[0])

    def test_restudy_prunes_images_the_new_study_no_longer_has(self):
        import json, tempfile
        import kb_ingest
        with tempfile.TemporaryDirectory() as tmp:
            sdir = Path(tmp) / "9009-2025"
            sdir.mkdir()
            old, new = Path(tmp) / "old-iso.png", Path(tmp) / "new-iso.png"
            old.write_bytes(b"\x89PNG\r\n\x1a\nold-shot")
            new.write_bytes(b"\x89PNG\r\n\x1a\nnew-shot")
            study = {"version": 1, "key": "9009-2025", "url": "https://cad.onshape.com/documents/0123456789abcdef01234567/v/"
                     "89abcdef0123456789abcdef/e/fedcba9876543210fedcba98", "tabs": [], "instances": [], "bom": [],
                     "features": {}, "variables": [], "errors": [], "shots": [{"file": str(old), "view": "iso", "subject": "main"}]}
            (sdir / "study.json").write_text(json.dumps(study))
            (sdir / "notes.md").write_text('<!-- kb: {"key": "9009-2025", "mechanisms": [{"kind": "elevator", '
                                           '"summary": "s"}]} -->\n## How it fits\n\nx\n')
            kb_ingest.ingest_study(self.conn, self.cfg, "9009-2025", studies_dir=Path(tmp), captions=False,
                                   media_root=Path(tmp) / "m")
            study["shots"] = [{"file": str(new), "view": "iso", "subject": "main"}]
            (sdir / "study.json").write_text(json.dumps(study))
            kb_ingest.ingest_study(self.conn, self.cfg, "9009-2025", studies_dir=Path(tmp), captions=False,
                                   media_root=Path(tmp) / "m")
        paths = [p for (p,) in self.conn.execute("SELECT path FROM image").fetchall()]
        self.assertEqual(len(paths), 1, paths)


class CuratedTests(DbTestCase):
    def _write(self, root, statement):
        import json
        (root / "facts").mkdir(parents=True, exist_ok=True)
        (root / "patterns").mkdir(parents=True, exist_ok=True)
        (root / "facts" / "swerve.json").write_text(json.dumps({"facts": [
            {"id": "swerve-test-1", "topic": "swerve", "mechanism_kind": "swerve", "statement": statement,
             "value": {"typical": 4, "unit": "in"}, "era": "any", "confidence": "medium",
             "evidence": [{"url": "https://example.org/x", "where": "test"}]}]}))
        (root / "patterns" / "swerve.md").write_text(
            '<!-- kb: {"kind": "swerve", "references": [{"robot": "9001-2024"}]} -->\n# Swerve\n\n'
            "## What it is\n\nFour modules.\n\n## Typical parts\n\nMK4i.\n\n## Dimensions seen\n\n4 in wheels.\n\n"
            "## Fit checklist\n\n- bumper clears wheels\n\n## Reference robots\n\n9001.\n")

    def test_ingest_curated_is_idempotent_and_prunes_edits(self):
        import tempfile
        import kb_ingest
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self._write(root, "Swerve wheels are 4 in in diameter.")
            self.assertEqual(kb_ingest.ingest_curated(self.conn, self.cfg, curated_dir=root), {"facts": 1, "patterns": 1})
            first = kb_db.stats(self.conn)["chunks_by_type"]
            kb_ingest.ingest_curated(self.conn, self.cfg, curated_dir=root)
            self.assertEqual(kb_db.stats(self.conn)["chunks_by_type"], first)
            self._write(root, "Swerve wheels are usually 4 in.")  # edited statement: the old chunk must go
            kb_ingest.ingest_curated(self.conn, self.cfg, curated_dir=root)
        self.assertEqual(kb_db.stats(self.conn)["chunks_by_type"], first)
        body, fact_id, era = self.conn.execute("SELECT body, fact_id, era FROM chunk WHERE ctype = 'fact'").fetchone()
        self.assertIn("usually 4 in", body)
        self.assertEqual((fact_id, era), ("swerve-test-1", "any"))
        self.assertEqual(self.conn.execute("SELECT statement FROM fact").fetchone()[0], "Swerve wheels are usually 4 in.")
        self.assertGreaterEqual(first.get("pattern", 0), 5)


class SearchTests(DbTestCase):
    def _seed(self, extra=()):
        src = kb_db.upsert_source(self.conn, kind="manual", url="https://example.org/search", title="search fixture")
        chunks = [{"heading": "Elevator", "body": "Bearing block elevator with 2x1 tube stages and a cascade rig."},
                  {"heading": "Swerve", "body": "MAXSwerve modules bolt to a 1/8 in bellypan."},
                  {"heading": "Climber", "body": "Hook climber on a #10-32 bolted gusset at 3:1 reduction."}]
        kb_db.upsert_chunks(self.conn, src, chunks, self.cfg, era="modern")
        for era, body in extra:
            kb_db.upsert_chunks(self.conn, src, [{"heading": "Old", "body": body}], self.cfg, era=era)

    def test_search_modes(self):
        self._seed()
        for mode in ("fts", "hybrid", "rerank"):
            res = kb_db.search(self.conn, self.cfg, "bearing block elevator", mode=mode)
            self.assertTrue(res["hits"], mode)
            self.assertIn("Bearing block elevator", res["hits"][0]["snippet"], mode)
            self.assertEqual(res["notes"], [], mode)
            hit = res["hits"][0]
            for key in ("chunk_id", "type", "heading", "snippet", "url", "source_kind", "era", "kinds", "image_path",
                        "related_images", "score"):
                self.assertIn(key, hit)

    def test_related_images_prefer_studies(self):
        import tempfile
        import kb_ingest
        rid = kb_db.upsert_robot(self.conn, team=9004, year=2025, name="Comp Robot", cad_links=[])
        cd = kb_db.upsert_source(self.conn, kind="chiefdelphi", url="https://example.org/cd", title="cd")
        st = kb_db.upsert_source(self.conn, kind="study", url="https://example.org/st", title="st")
        with tempfile.TemporaryDirectory() as tmp:
            for name, src, view in (("cd.jpg", cd, "photo"), ("study.png", st, "iso")):
                f = Path(tmp) / name
                f.write_bytes(name.encode())
                kb_ingest.store_image(self.conn, self.cfg, f, source_id=src, url="https://example.org/x", heading=name,
                                      context="", era="modern", media_dir="t", robot_id=rid, view=view, caption=False,
                                      media_root=Path(tmp) / "m")
        kb_db.upsert_chunks(self.conn, cd, [{"heading": "Release", "body": "Turret slip ring release thread."}],
                            self.cfg, era="modern", robot_id=rid)
        hit = kb_db.search(self.conn, self.cfg, "turret slip ring", mode="fts")["hits"][0]
        self.assertTrue(hit["related_images"][0].endswith(".png"), hit["related_images"])

    def test_search_falls_back_without_vectors(self):
        self._seed()
        self.stub.close()
        res = kb_db.search(self.conn, self.cfg, "bearing block elevator", mode="rerank")
        self.assertIn("Bearing block elevator", res["hits"][0]["snippet"])
        self.assertTrue(any("vectors skipped" in n for n in res["notes"]), res["notes"])

    def test_search_hostile_punctuation(self):
        self._seed()
        for q in ("#10-32", '1/2" hex', "2x1", '"MAXSwerve"', "R: 3:1", "", "&|!()"):
            kb_db.search(self.conn, self.cfg, q, mode="rerank")

    def test_era_default_excludes_legacy(self):
        self._seed(extra=[("legacy", "Bearing block elevator from 2015 in kitbot channel."),
                          ("any", "Fact: bearing block elevator stages overlap by 4 in.")])
        bodies = [h["snippet"] for h in kb_db.search(self.conn, self.cfg, "bearing block elevator", mode="fts")["hits"]]
        self.assertFalse(any("2015" in b for b in bodies))
        self.assertTrue(any("overlap" in b for b in bodies))  # era-neutral curated facts always count
        bodies = [h["snippet"] for h in kb_db.search(self.conn, self.cfg, "bearing block elevator", eras=None,
                                                    mode="fts")["hits"]]
        self.assertTrue(any("2015" in b for b in bodies))


class QueryTests(DbTestCase):
    def test_brief_assembles_pattern_facts_images_exemplars_and_checklist(self):
        import json, tempfile
        import kb_ingest, kb_query
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "facts").mkdir()
            (root / "patterns").mkdir()
            (root / "facts" / "intake.json").write_text(json.dumps({"facts": [
                {"id": "intake-roller-gap", "topic": "intake", "mechanism_kind": "intake-ground",
                 "statement": "Roller-to-bumper gap is about 1 in.", "value": {"typical": 1, "unit": "in"},
                 "era": "modern", "confidence": "medium", "evidence": [{"url": "https://example.org/i", "where": "t"}]}]}))
            (root / "patterns" / "intake-ground.md").write_text(
                '<!-- kb: {"kind": "intake-ground", "references": [{"robot": "9001-2024"}]} -->\n# Ground intake\n\n'
                "## What it is\n\nFull-width rollers.\n\n## Typical parts\n\nCompliant wheels.\n\n## Dimensions seen\n\n"
                "2.25 in wheels.\n\n## Fit checklist\n\n- roller clears the bumper by 1 in\n\n## Reference robots\n\n9001.\n")
            kb_ingest.ingest_curated(self.conn, self.cfg, curated_dir=root)
            rid = kb_db.upsert_robot(self.conn, team=9001, year=2024, name="Comp Robot", cad_links=[])
            src = kb_db.upsert_source(self.conn, kind="study", url="https://example.org/study", title="study")
            kb_db.add_mechanism(self.conn, robot_id=rid, kind="intake-ground", summary="over-bumper roller intake",
                                params={}, source_id=src)
            kb_db.mark_studied(self.conn, rid)
            shot = root / "intake-iso.png"
            shot.write_bytes(b"\x89PNG\r\n\x1a\nintake-shot")
            kb_ingest.store_image(self.conn, self.cfg, shot, source_id=src, url="https://example.org/study",
                                  heading="Study 9001-2024 › intake", context="intake", era="modern",
                                  media_dir="studies", robot_id=rid, view="iso", media_root=root / "media",
                                  caption={"caption": "Ground intake roller iso view", "kinds": ["intake-ground"],
                                           "view": "iso", "model": "test"})
            md = kb_query.brief(self.conn, self.cfg, "intake-ground", curated_dir=root)
        self.assertIn("Full-width rollers.", md)
        self.assertIn("Roller-to-bumper gap is about 1 in.", md)
        self.assertIn("media/studies", md)
        self.assertIn("9001 2024", md)
        self.assertIn("Study 9001-2024 › intake", md)  # which study and subassembly, not just team and year
        self.assertIn("roller clears the bumper by 1 in", md)
        self.assertIn(kblib.GENERIC_FIT_CHECKLIST[0], md)
        self.assertIn("No curated pattern", kb_query.brief(self.conn, self.cfg, "climber", curated_dir=Path("/nonexistent")))

    def test_brief_ranks_team_reference_shots_after_other_sources(self):
        import tempfile
        import kb_ingest, kb_query
        root = Path(tempfile.mkdtemp())
        self.addCleanup(__import__("shutil").rmtree, root, True)
        ref = kb_db.upsert_robot(self.conn, team=9004, year=2026, name="Comp Robot", cad_links=[])
        kb_db.mark_studied(self.conn, ref, exemplar=False)
        study = kb_db.upsert_source(self.conn, kind="study", url="https://example.org/s9004", title="study")
        doc = kb_db.upsert_source(self.conn, kind="frcdesign", url="https://example.org/doc", title="doc")
        for name, src, rid in (("team-ref", study, ref), ("course", doc, None)):
            shot = root / ("%s.png" % name)
            shot.write_bytes(b"\x89PNG\r\n\x1a\n" + name.encode())
            kb_ingest.store_image(self.conn, self.cfg, shot, source_id=src, url="https://example.org/" + name,
                                  heading=name, context="intake", era="modern", media_dir="t", robot_id=rid,
                                  view="iso", media_root=root / "media",
                                  caption={"caption": "ground intake rollers " + name, "kinds": ["intake-ground"],
                                           "view": "iso", "model": "test"})
        heads = [r[6].split(" › ")[0] for r in kb_query._reference_images(self.conn, self.cfg, "intake-ground")[0]]
        self.assertEqual(heads, ["course", "team-ref"])  # no rerank: SQL order
        rows, _ = kb_query._reference_images(self.conn, self.cfg, "intake-ground", n=1)  # reranked
        self.assertEqual(rows[0][6].split(" › ")[0], "course")

    def test_evaluate_reports_hit_at_k_per_mode(self):
        import kb_query
        src = kb_db.upsert_source(self.conn, kind="manual", url="https://example.org/elevator", title="e")
        kb_db.upsert_chunks(self.conn, src, [{"heading": "Elevator", "body": "Cascade elevator rigging with Dyneema."}],
                            self.cfg, era="modern")
        res = kb_query.evaluate(self.conn, self.cfg, [{"q": "cascade elevator rigging", "expect": ["example.org/elevator"]},
                                                     {"q": "turret slip ring", "expect": ["nowhere"]}], k=5)
        self.assertEqual(res["fts"]["hit@5"], 0.5)
        self.assertEqual(set(res), {"fts", "hybrid", "rerank"})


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


@unittest.skipUnless(psycopg is not None, "psycopg is not available")
class VideoListTests(unittest.TestCase):
    def test_record_video_keeps_keys_the_ingest_does_not_set(self):
        import tempfile
        import kb_ingest
        with tempfile.TemporaryDirectory() as tmp:
            orig = kb_ingest.VIDEOS_FILE
            kb_ingest.VIDEOS_FILE = Path(tmp) / "videos.json"
            try:
                kb_ingest.VIDEOS_FILE.write_text(json.dumps({"videos": [
                    {"url": "https://www.youtube.com/shorts/apHuSv7LxyQ", "no_captions": True, "why": "469 pit stop"},
                    "https://youtu.be/GBdY-TMNkeI"]}))
                kb_ingest._record_video({"url": "https://www.youtube.com/watch?v=apHuSv7LxyQ", "crop": None, "threshold": None})
                videos = json.loads(kb_ingest.VIDEOS_FILE.read_text())["videos"]
            finally:
                kb_ingest.VIDEOS_FILE = orig
        self.assertEqual(len(videos), 2)
        self.assertEqual(videos[-1], {"url": "https://www.youtube.com/watch?v=apHuSv7LxyQ", "no_captions": True, "why": "469 pit stop"})


if __name__ == "__main__":
    unittest.main()
