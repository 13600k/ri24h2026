"""Tests for scripts/kblib.py (stdlib only; runs under system python3 3.9)."""
from __future__ import annotations

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import kblib  # noqa: E402
from kb_teststub import ModelStub  # noqa: E402


def stub_config(stub: ModelStub, **kw) -> "kblib.Config":
    env = {"KB_EMBED_URL": stub.base + "/v1", "KB_RERANK_URL": stub.base + "/v1/rerank"}
    env.update(kw)
    return kblib.load_config(env)


class PureTests(unittest.TestCase):
    def test_era(self):
        self.assertEqual(kblib.era(2023), "modern")
        self.assertEqual(kblib.era(2026), "modern")
        self.assertEqual(kblib.era(2022), "transition")
        self.assertEqual(kblib.era(2019), "legacy")
        self.assertEqual(kblib.era(None), "unknown")
        self.assertEqual(kblib.era(0), "unknown")

    def test_parse_onshape_url(self):
        url = ("https://cad.onshape.com/documents/705d953d40f0cc3373a8313b/w/deefd59a3b22618d064531b8"
               "/e/eec4de188759a18321ec20c9?renderMode=0")
        self.assertEqual(kblib.parse_onshape_url(url), {
            "did": "705d953d40f0cc3373a8313b", "wvm": "w", "host": "cad.onshape.com",
            "wvmid": "deefd59a3b22618d064531b8", "eid": "eec4de188759a18321ec20c9"})
        v = kblib.parse_onshape_url("https://cad.onshape.com/documents/aaaaaaaaaaaaaaaaaaaaaaaa/v/bbbbbbbbbbbbbbbbbbbbbbbb")
        self.assertEqual((v["wvm"], v["eid"]), ("v", None))
        self.assertIsNone(kblib.parse_onshape_url("https://grabcad.com/library/frc-2881-2022-competition-robot-1"))
        ent = kblib.parse_onshape_url("https://1678.onshape.com/documents/acdaaf42764a293a9452326d/w/"
                                      "f887ef4c6a254c09c73344c3/e/a9684fa7665096e977b19c44?aa=true")
        self.assertEqual((ent["did"], ent["host"]), ("acdaaf42764a293a9452326d", "1678.onshape.com"))
        bare = kblib.parse_onshape_url("https://cad.onshape.com/documents/1c3afd30e1392f01064950dc")
        self.assertEqual((bare["did"], bare["wvm"], bare["wvmid"], bare["eid"]),
                         ("1c3afd30e1392f01064950dc", None, None, None))

    def test_chunk_markdown_headings_and_limit(self):
        long_para = " ".join(["word%d" % i for i in range(900)])  # ~6.6k chars, one paragraph
        text = ("---\ntitle: X\n---\nimport Foo from \"./x.astro\";\n\n# Top\n\nintro text\n\n"
                "## A\n\n### B\n\nshort body\n\n## C\n\n" + long_para + "\n")
        chunks = kblib.chunk_markdown(text)
        bodies = " ".join(c["body"] for c in chunks)
        self.assertNotIn("title: X", bodies)
        self.assertNotIn("import Foo", bodies)
        self.assertTrue(any(c["heading"].endswith("A › B") and "short body" in c["body"] for c in chunks))
        c_chunks = [c for c in chunks if c["heading"].endswith("C")]
        self.assertGreaterEqual(len(c_chunks), 4)
        self.assertTrue(all(len(c["body"]) <= 1600 for c in chunks))

    def test_rrf(self):
        fused = kblib.rrf([[1, 2, 3], [3, 1]])
        self.assertEqual(fused[0][0], 1)
        order = [i for i, _ in fused]
        self.assertLess(order.index(3), order.index(2))

    def test_guess_kinds(self):
        self.assertEqual(kblib.guess_kinds("two-stage cascade elevator with MAXSwerve"), ["swerve", "elevator"])
        # A dye rotor (paintball-loader style spinning hopper, 1987 and 4946 in 2026) is an indexer.
        self.assertEqual(kblib.guess_kinds("our dye rotor prototype"), ["indexer"])
        self.assertEqual(kblib.guess_kinds("Spindexer"), ["indexer"])

    def test_content_hash_ignores_whitespace(self):
        self.assertEqual(kblib.content_hash("a  b\n c"), kblib.content_hash("a b c"))

    def test_parse_spectrum(self):
        html = (Path(__file__).resolve().parent / "fixtures" / "kb" / "spectrum_page.html").read_text()
        entries = kblib.parse_spectrum(html)
        self.assertEqual(len(entries), 3)
        self.assertEqual(entries[0]["team"], 9001)
        self.assertEqual(entries[0]["year"], 2024)
        self.assertEqual(entries[0]["onshape"][0]["did"], "0123456789abcdef01234567")
        self.assertEqual(entries[1]["onshape"], [])
        self.assertIsNone(entries[2]["year"])
        self.assertEqual(len(entries[2]["links"]), 2)

    def test_frcdesign_url(self):
        self.assertEqual(kblib.frcdesign_url("src/content/docs/best-practices/master-sketch-setup.md"),
                         "https://frcdesign.org/best-practices/master-sketch-setup/")
        self.assertEqual(kblib.frcdesign_url("src/content/docs/learning-course/index.mdx"),
                         "https://frcdesign.org/learning-course/")
        self.assertEqual(kblib.frcdesign_url("src/content/docs/index.mdx"), "https://frcdesign.org/")

    def test_extract_md_images(self):
        text = ("# Page\n\n## Rigidity\n\n<ContentFigure src=\"./img/top.webp\" alt=\"Top view\" />\n\n"
                "## Electrical\n\n![wire grommets](./img/grommets.webp)\n<img src=\"https://x.test/a.png\">\n")
        self.assertEqual(kblib.extract_md_images(text), [
            ("Top view", "./img/top.webp", "Page › Rigidity"),
            ("wire grommets", "./img/grommets.webp", "Page › Electrical"),
            ("", "https://x.test/a.png", "Page › Electrical")])

    def test_chunk_markdown_drops_html_comments(self):
        text = '<!-- kb: {"key": "x", "mechanisms": []} -->\n# T\n\n## A\n\nBody <!-- inline note --> text.\n'
        bodies = " ".join(c["body"] for c in kblib.chunk_markdown(text))
        self.assertNotIn("kb:", bodies)
        self.assertNotIn("inline note", bodies)
        self.assertIn("Body", bodies)

    def test_chunk_markdown_strips_tags_keeps_text(self):
        text = ('<a href="https://cad.onshape.com/x"><ContentFigure src="./a.webp" alt="Drive">'
                'Swerve drivetrain with MK4i modules</ContentFigure></a>\n\n'
                '<CustomCard title="Tube Converter" href="https://x">\n\nConverts tubes\n\n</CustomCard>\n')
        body = " ".join(c["body"] for c in kblib.chunk_markdown(text))
        self.assertIn("Swerve drivetrain with MK4i modules", body)
        self.assertIn("[image: Drive]", body)
        self.assertIn("Tube Converter", body)
        self.assertNotIn("ContentFigure", body)
        self.assertNotIn("href", body)

    def test_frontmatter_title(self):
        self.assertEqual(kblib.frontmatter_title("---\ntitle: 2910 Charged Up Drivebase\nx: y\n---\nbody"),
                         "2910 Charged Up Drivebase")
        self.assertIsNone(kblib.frontmatter_title("no frontmatter"))

    def test_featurescript_cards(self):
        text = ('## Recommended\n<CustomCard title="Origin Cube Featurescript" subTitle="" href="https://a">\n'
                '## Other\n<CustomCard title="Gusset Generator" href="https://b">')
        self.assertEqual(kblib.featurescript_cards(text), [
            ("Origin Cube Featurescript", "https://a", "Recommended"), ("Gusset Generator", "https://b", "Other")])

    def test_caption_input_plan(self):
        self.assertEqual(kblib.caption_input_plan("x.svg", None)[0], "skip")
        self.assertEqual(kblib.caption_input_plan("x.webp", 800), ("convert", None))
        self.assertEqual(kblib.caption_input_plan("x.gif", 300), ("convert", None))
        self.assertEqual(kblib.caption_input_plan("x.png", 3000), ("convert", None))
        self.assertEqual(kblib.caption_input_plan("x.png", 800), ("as-is", None))
        self.assertEqual(kblib.caption_input_plan("x.JPG", None), ("convert", None))

    def test_parse_vtt_dedupes_rolling(self):
        vtt = ("WEBVTT\nKind: captions\n\n"
               "00:00:00.000 --> 00:00:02.000 align:start position:0%\n \nA<00:00:01.000><c> big</c>\n\n"
               "00:00:02.000 --> 00:00:02.010 align:start position:0%\nA big\n \n\n"
               "00:00:02.010 --> 00:00:04.000 align:start position:0%\nA big\nbelt<00:00:03.000><c> drive</c>\n\n"
               "00:00:04.000 --> 00:00:06.000\nbelt drive\ntensioner\n")
        cues = kblib.parse_vtt(vtt)
        self.assertEqual(" ".join(t for _, _, t in cues), "A big belt drive tensioner")
        self.assertEqual(cues[0][0], 0.0)
        self.assertEqual(cues[1][0], 2.01)

    def test_transcript_windows(self):
        cues = [(float(t), float(t) + 10, "w%d" % t) for t in range(0, 130, 10)]
        wins = kblib.transcript_windows(cues, seconds=60)
        self.assertEqual(len(wins), 3)
        self.assertEqual(wins[0]["heading"], "[00:00–01:00]")
        self.assertEqual(wins[0]["start"], 0.0)
        self.assertTrue(wins[0]["body"].startswith("w0 w10"))

    def test_transcript_windows_by_chapter(self):
        cues = [(float(t), float(t) + 10, "w%d" % t) for t in range(0, 130, 10)]
        wins = kblib.transcript_windows(cues, chapters=[{"start_time": 0, "title": "Intro"},
                                                        {"start_time": 90, "title": "Layout sketch"}])
        self.assertEqual([w["heading"] for w in wins], ["Intro [00:00–01:30]", "Layout sketch [01:30–02:10]"])
        self.assertEqual(wins[1]["start"], 90.0)
        self.assertEqual(wins[1]["body"], "w90 w100 w110 w120")

    def test_parse_showinfo_times(self):
        err = ("[Parsed_showinfo_1 @ 0x1] n:   0 pts:  12500 pts_time:12.5    duration: 1\n"
               "[Parsed_showinfo_1 @ 0x1] n:   1 pts:  40000 pts_time:40      duration: 1\n")
        self.assertEqual(kblib.parse_showinfo_times(err), [12.5, 40.0])

    def test_youtube_id(self):
        self.assertEqual(kblib.youtube_id("https://youtu.be/GBdY-TMNkeI"), "GBdY-TMNkeI")
        self.assertEqual(kblib.youtube_id("https://www.youtube.com/watch?v=GBdY-TMNkeI&t=5s"), "GBdY-TMNkeI")
        self.assertIsNone(kblib.youtube_id("https://example.com/x"))

    def test_cd_post_extract(self):
        cooked = ('<p>Our 2025 robot CAD: <a href="https://cad.onshape.com/documents/0123456789abcdef01234567/w/'
                  '89abcdef0123456789abcdef/e/fedcba9876543210fedcba98">Onshape</a> and the '
                  '<a href="/uploads/short-url/abc.pdf">tech binder</a> <img class="emoji" src="/images/emoji/smile.png"></p>'
                  '<div class="lightbox-wrapper"><a class="lightbox" href="https://www.chiefdelphi.com/uploads/default/'
                  'original/3X/a/b/full.jpeg"><img src="https://www.chiefdelphi.com/uploads/default/optimized/3X/a/b/'
                  'small.jpeg"></a></div><ul><li>Kraken X60 elevator</li><li>MK4i swerve</li></ul>'
                  '<img src="https://evil.example/tracker.png">')
        out = kblib.cd_post_extract(cooked)
        self.assertEqual(out["images"], ["https://www.chiefdelphi.com/uploads/default/original/3X/a/b/full.jpeg"])
        self.assertIn("https://cad.onshape.com/documents/0123456789abcdef01234567/w/89abcdef0123456789abcdef/e/"
                      "fedcba9876543210fedcba98", out["links"])
        self.assertEqual(out["pdfs"], ["https://www.chiefdelphi.com/uploads/short-url/abc.pdf"])
        self.assertIn("Kraken X60 elevator", out["text"])
        self.assertIn("\n", out["text"])
        self.assertNotIn("<", out["text"])

    def test_validate_cd_list(self):
        good = {"id": 504887, "url": "https://www.chiefdelphi.com/t/3005-robochargers-cad-release-2025/504887",
                "title": "3005 CAD", "team": 3005, "year": 2025, "why": "block CAD talk author"}
        self.assertEqual(kblib.validate_cd_list({"threads": [good]}), [])
        old = dict(good, id=1, url="https://www.chiefdelphi.com/t/x/1", year=2021)
        self.assertTrue(kblib.validate_cd_list({"threads": [good, old]}))
        self.assertTrue(kblib.validate_cd_list({"threads": [good, dict(good)]}))
        self.assertTrue(kblib.validate_cd_list({"threads": [dict(good, url="https://example.com/t/x/504887")]}))
        # A binder linked off Chief Delphi (5940-2025: a Google Drive PDF) is listed under binders.
        drive = "https://drive.google.com/file/d/1_SqgJesNe7Tdq_ZP9_-2ZuEF4tBZFTFI/view?usp=sharing"
        self.assertEqual(kblib.validate_cd_list({"threads": [dict(good, binders=[drive])]}), [])
        self.assertTrue(kblib.validate_cd_list({"threads": [dict(good, binders=["ftp://x/binder.pdf"])]}))
        self.assertTrue(kblib.validate_cd_list({"threads": [dict(good, binders=drive)]}))

    def test_binder_download_url(self):
        self.assertEqual(kblib.binder_download_url("https://drive.google.com/file/d/1_SqgJesNe7Tdq_ZP9_-2ZuEF4tBZFTFI/view?usp=sharing"),
                         "https://drive.google.com/uc?export=download&id=1_SqgJesNe7Tdq_ZP9_-2ZuEF4tBZFTFI")
        self.assertEqual(kblib.binder_download_url("https://example.org/2025-binder.pdf"), "https://example.org/2025-binder.pdf")

    def test_cd_topic_id(self):
        self.assertEqual(kblib.cd_topic_id("https://www.chiefdelphi.com/t/frc-2813-gear-heads-2026-cad-release/519883"),
                         519883)
        self.assertEqual(kblib.cd_topic_id("https://www.chiefdelphi.com/t/some-slug/519883/12"), 519883)
        self.assertIsNone(kblib.cd_topic_id("https://example.com"))

    def test_parse_kb_header(self):
        self.assertEqual(kblib.parse_kb_header('<!-- kb: {"kind": "elevator"} -->\n# T'), {"kind": "elevator"})
        self.assertIsNone(kblib.parse_kb_header("# no header"))

    def test_validate_study(self):
        good = ('<!-- kb: {"key": "4946-2026", "mechanisms": [{"kind": "swerve", "summary": "MK5n corners", '
                '"params": {"modules": "SDS MK5n"}}]} -->\n# 4946\n\n## Overview\n\nx\n\n## How it fits\n\ny\n')
        self.assertEqual(kblib.validate_study(good), [])
        self.assertTrue(kblib.validate_study(good.replace('"swerve"', '"hovercraft"')))
        self.assertTrue(kblib.validate_study(good.replace("## How it fits", "## Notes")))
        self.assertTrue(kblib.validate_study("# no header\n## How it fits\n"))

    def test_validate_study_v2_needs_made_vs_bought(self):
        good = ('<!-- kb: {"key": "4946-2026", "mechanisms": [{"kind": "swerve", "summary": "MK5n corners"}]} -->\n'
                "## How it fits\n\ny\n")
        self.assertEqual(kblib.validate_study(good), [])  # version 1 studies predate the section
        self.assertEqual(kblib.validate_study(good, study_version=2), ["a '## Made vs bought' section is required"])
        self.assertEqual(kblib.validate_study(good + "\n## Made vs bought\n\nz\n", study_version=2), [])

    def test_study_findings_and_feature_lines(self):
        study = {
            "numbering": {"teamRows": 10, "coverage": 0.7, "patterns": [{"pattern": "letters+digits", "count": 7, "examples": ["SHT1101A"]}]},
            "hardware": {"partPieces": 100, "share": 0.33, "total": {"screws": 30, "nuts": 3}},
            "mass": {"totalLb": 112.5, "bySubsystemKg": {"Drivetrain": 30.1}},
            "appearance": {"PLA": {"Blue": 12}},
            "electrics": {"motorPieces": 10, "cameraPieces": 1, "motors": {"Kraken X44": 10}, "cameras": {"Limelight 4": 1},
                          "byGroup": {"SHT0000": {"motors": 5, "cameras": 1}, "SHT1100": {"motors": 5, "cameras": 0}},
                          "sameMotorSets": [{"motors": "5 Kraken X44", "a": "SHT0000 › SHT1000 Shooter", "b": "SHT1100"}]},
            "duplicates": {"duplicates": [{"name": "SHT2000 Turret", "groups": ["SHT0000", "SHT4000_V2"]}],
                           "versions": [{"name": "SHT4000_V2", "alsoShown": ["SHT4000 Indexer"]}]},
            "caveats": [{"kind": "generic name", "where": "Part 3 <2>", "detail": "a loose part", "ask": "What does it do?"}],
            "code": [{"studio": "Roller Floor", "usage": {"custom": {"Tube Converter": 2}, "builtin": {"extrude": 4}},
                      "match": {"matched": [{"part": 'Tube 1"x1"x23"', "feature": "Tube Converter 1"}], "customUnmatched": []}},
                     {"studio": "Arm", "doc": "INT0000 doc", "error": "no access", "match": {"customUnmatched": ["Lightening 1"]}},
                     {"studio": "3A", "usage": {"custom": {"Surface Text": 2}}, "match": {"matched": [], "knownElsewhere": ["myFeature [e8db1f4]"],
                      "folders": ["Side Panels (8)"]}}],
        }
        text = "\n".join(kblib.study_findings_lines(study))
        self.assertIn("Part numbering: 70% of team rows carry a code.", text)
        self.assertIn("Fasteners modelled: screws × 30, nuts × 3 (33% of part pieces).", text)
        self.assertIn("Mass from the BOM: 112.5 lb", text)
        self.assertIn("Team PLA parts look: Blue × 12.", text)
        self.assertIn("Motors in the CAD: Kraken X44 × 10. Cameras: Limelight 4 × 1. By subsystem: SHT0000 5 motors, 1 cameras;", text)
        self.assertIn("Same motors (5 Kraken X44) in SHT0000 › SHT1000 Shooter and SHT1100: possibly two versions", text)
        self.assertIn("Duplicate subassembly SHT2000 Turret in SHT0000, SHT4000_V2.", text)
        self.assertIn("Two versions shown: SHT4000_V2 beside SHT4000 Indexer.", text)
        self.assertIn("Caveat (generic name) Part 3 <2>: a loose part Ask: What does it do?", text)
        feats = "\n".join(kblib.feature_lines(study))
        self.assertIn('Roller Floor: custom: Tube Converter × 2 | built-in: extrude × 4 | parts by feature: Tube 1"x1"x23" ← Tube Converter 1.', feats)
        self.assertIn("Arm (INT0000 doc): code not read (no access) | not tied to parts: Lightening 1.", feats)
        self.assertIn("3A: custom: Surface Text × 2 | also uses (tied in another studio): myFeature [e8db1f4] | feature folders: Side Panels (8).", feats)

    def test_validate_study_v3_needs_feature_scripts_and_caveats(self):
        notes = ('<!-- kb: {"key": "1-2026", "mechanisms": [{"kind": "swerve", "summary": "x"}]} -->\n'
                 "## How it fits\nx\n## Made vs bought\nx\n")
        self.assertEqual(kblib.validate_study(notes, 2), [])
        self.assertEqual(kblib.validate_study(notes, 3), ["a '## Feature scripts' section is required",
                                                          "a '## Caveats' section is required"])
        self.assertEqual(kblib.validate_study(notes + "## Feature scripts\nx\n## Caveats\nx\n", 3), [])

    def test_made_vs_bought_lines(self):
        row = lambda item, asm, src, qty=1, name="", material="": {
            "item": item, "depth": item.count("."), "isAssembly": asm, "qty": qty, "partNumber": "", "name": name,
            "description": "", "material": material, "source": src}
        bom = [row("1", True, "team", name="Intake"), row("1.1", False, "team", 2, "Arm plate", "Polycarbonate"),
               row("1.2", False, "team", 1, "Pivot plate"), row("1.3", False, "cots", 12, "FR8ZZ bearing", "Steel")]
        sourcing = {"materialColumn": True, "assemblies": {"cots": 0, "team": 1, "unknown": 0},
                    "parts": {"cots": {"rows": 1, "qty": 12}, "team": {"rows": 2, "qty": 3}, "unknown": {"rows": 0, "qty": 0}},
                    "materials": {"cots": {"Steel": 12}, "team": {"Polycarbonate": 2, "(none)": 1}, "unknown": {}},
                    "teamPartsWithoutMaterial": 1}
        text = "\n".join(kblib.made_vs_bought_lines(bom, sourcing))
        self.assertIn("Parts: 1 COTS rows (12 pieces), 2 team-made rows (3 pieces), 0 unknown rows (0 pieces).", text)
        self.assertIn("Team-made materials: Polycarbonate × 2, (none) × 1.", text)
        self.assertIn("Team-made parts with no material: 1 rows.", text)
        self.assertIn("Arm plate [Polycarbonate]", text)
        self.assertIn("Pivot plate [no material]", text)
        off = bom + [row("2", False, "team", 1, "Climber hook", "Steel")]
        off[-1]["offRobot"] = True
        text_off = "\n".join(kblib.made_vs_bought_lines(off, dict(sourcing, offRobotRows=1)))
        self.assertNotIn("Climber hook", text_off)
        self.assertIn("Left out: 1 BOM rows under instances not on the robot (hidden or excluded).", text_off)
        no_col = dict(sourcing, materialColumn=False)
        self.assertIn("Materials: not readable in this view", "\n".join(kblib.made_vs_bought_lines(bom, no_col)))
        self.assertEqual(kblib.made_vs_bought_lines([], None), [])

    def test_validate_study_instance_statuses(self):
        base = ('<!-- kb: {"key": "469-2026", "mechanisms": [{"kind": "shooter", "summary": "s"}], '
                '"instances": {"SHT4000_V2": "as-built", "SHT0000": "superseded", "INT0000": "unknown"}} -->\n'
                "## How it fits\n")
        self.assertEqual(kblib.validate_study(base), [])
        self.assertTrue(kblib.validate_study(base.replace('"superseded"', '"maybe"')))
        self.assertEqual(kblib.validate_study(base.replace('"unknown"', '"excluded"')), [])
        self.assertEqual(kblib.validate_study(base.replace('"key": "469-2026",', '"key": "469-2026", "role": "team-reference",')), [])
        self.assertTrue(kblib.validate_study(base.replace('"key": "469-2026",', '"key": "469-2026", "role": "best",')))
        sub = base.replace('"key": "469-2026",', '"key": "469-2026", "subsystems": {"SHT0000": ["turret", "shooter"]},')
        self.assertEqual(kblib.validate_study(sub), [])
        self.assertTrue(kblib.validate_study(sub.replace('"turret"', '"hovercraft"')))

    def test_bom_summary_labels_groups_and_drops_excluded(self):
        row = lambda item, depth, asm, qty=1, pn="", name="", desc="": {"item": item, "depth": depth, "isAssembly": asm,
                                                                       "qty": qty, "partNumber": pn, "name": name,
                                                                       "description": desc}
        bom = [row("1", 0, True), row("1.1", 1, False, 2, "WCP-0941", desc="Kraken X44"),
               row("2", 0, True), row("2.1", 1, False, 4, "REV-29-2912", desc="#10-32 SHCS"),
               row("3", 0, True, name="Bumpers"), row("3.1", 1, False, 1, "X-1", name="Noodle")]
        instances = [{"name": "SHT0000 <1>"}, {"name": "CLM0000 <1>", "suppressed": True}, {"name": "CLM5000 <1>"},
                     {"name": "Bumpers <1>"}]
        out = kblib.bom_summary(bom, instances, {"CLM5000": "excluded", "CLM0000": "excluded"})
        self.assertEqual(out, [("SHT0000", ["2 × Kraken X44 (WCP-0941)"]), ("Bumpers", ["1 × Noodle (X-1)"])])
        bom[1]["material"] = "Steel"
        self.assertEqual(kblib.bom_summary(bom, instances)[0], ("SHT0000", ["2 × Kraken X44 (WCP-0941) [Steel]"]))
        bom[2]["offRobot"] = bom[3]["offRobot"] = True  # rows under a hidden instance are not on the robot
        self.assertEqual([g for g, _ in kblib.bom_summary(bom, instances)], ["SHT0000", "Bumpers"])

    def test_validate_exemplars(self):
        ok = {"robots": [{"key": "4946-2026", "team": 4946, "year": 2026, "url": "https://cad.onshape.com/documents/"
                          "705d953d40f0cc3373a8313b/w/deefd59a3b22618d064531b8/e/eec4de188759a18321ec20c9",
                          "why": "Houston finalist", "status": "todo"},
                         {"key": "kyle-dumper", "team": None, "year": None, "url": None, "why": "block CAD showcase",
                          "status": "awaiting-link"}]}
        self.assertEqual(kblib.validate_exemplars(ok), [])
        bad = {"robots": [dict(ok["robots"][0], status="done"), dict(ok["robots"][1], status="todo")]}
        self.assertEqual(len(kblib.validate_exemplars(bad)), 2)  # bad status; todo without a url

    def _fact(self, **kw):
        f = {"id": "swerve-mk4i-wheelbase", "topic": "swerve", "mechanism_kind": "swerve",
             "statement": "Wheelbase is frame length minus about 5 in for corner modules.",
             "value": {"typical": 22.75, "unit": "in"}, "era": "modern", "confidence": "medium",
             "evidence": [{"url": "https://example.org/a", "robot": "9001-2024", "where": "study notes"}]}
        f.update(kw)
        return f

    def test_validate_fact(self):
        self.assertEqual(kblib.validate_fact(self._fact()), [])
        self.assertTrue(kblib.validate_fact(self._fact(evidence=[])))
        self.assertTrue(kblib.validate_fact(self._fact(confidence="high")))  # high needs 2 evidence items
        two = [{"url": "https://example.org/a", "where": "x"}, {"url": "https://example.org/b", "where": "y"}]
        self.assertEqual(kblib.validate_fact(self._fact(confidence="high", evidence=two)), [])
        self.assertTrue(kblib.validate_fact(self._fact(mechanism_kind="hovercraft")))
        self.assertTrue(kblib.validate_fact(self._fact(era="ancient")))
        self.assertTrue(kblib.validate_fact(self._fact(value={"typical": 3})))  # a value needs a unit

    def test_validate_pattern(self):
        good = ('<!-- kb: {"kind": "intake-ground", "references": [{"robot": "4946-2026"}]} -->\n# Ground intake\n'
                "## What it is\nx\n## Typical parts\nx\n## Dimensions seen\nx\n## Fit checklist\n- a\n"
                "## Reference robots\nx\n")
        self.assertEqual(kblib.validate_pattern(good), [])
        self.assertTrue(kblib.validate_pattern(good.replace("## Fit checklist\n- a\n", "")))
        self.assertTrue(kblib.validate_pattern(good.replace("## Fit checklist\n- a", "## Fit checklist\nprose")))
        self.assertTrue(kblib.validate_pattern(good.replace('"intake-ground"', '"hovercraft"')))
        self.assertEqual(kblib.validate_pattern(good.replace('"intake-ground"', '"workflow"')), [])
        self.assertTrue(kblib.validate_pattern(good.replace('"references": [{"robot": "4946-2026"}]', '"references": []')))

    def test_load_config_defaults(self):
        cfg = kblib.load_config({})
        self.assertEqual(cfg.embed_url, "https://mw1max.tailb804be.ts.net:9444/v1")
        self.assertEqual(cfg.embed_model, "qwen3-embedding:4b")
        self.assertEqual(cfg.rerank_url, "https://mw1max.tailb804be.ts.net:9445/v1/rerank")
        self.assertEqual(cfg.rerank_model, "Qwen3-Reranker-0.6B-Q8")
        self.assertEqual(cfg.db_url, "postgresql://kb:kb@127.0.0.1:5433/frc_kb")
        self.assertEqual(cfg.embed_dims, 2560)
        self.assertEqual(kblib.load_config({"KB_EMBED_MODEL": "x"}).embed_model, "x")


@unittest.skipUnless(__import__("shutil").which("ffmpeg"), "ffmpeg not installed")
class SceneFrameTests(unittest.TestCase):
    def test_scene_frames_finds_a_cut(self):
        import subprocess, tempfile
        with tempfile.TemporaryDirectory() as tmp:
            video = Path(tmp) / "v.mp4"
            subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i",
                            "color=c=red:s=160x120:d=1:r=10", "-f", "lavfi", "-i", "color=c=blue:s=160x120:d=1:r=10",
                            "-filter_complex", "[0][1]concat=n=2:v=1", str(video)], check=True)
            frames = kblib.scene_frames(video, Path(tmp) / "frames")
            self.assertGreaterEqual(len(frames), 1)
            self.assertTrue((Path(tmp) / "frames" / frames[0]["file"]).exists())
            self.assertAlmostEqual(frames[0]["t"], 1.0, delta=0.2)

    def test_scene_frames_static_video_returns_empty(self):
        import subprocess, tempfile
        with tempfile.TemporaryDirectory() as tmp:
            video = Path(tmp) / "still.mp4"
            subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-f", "lavfi", "-i",
                            "color=c=red:s=160x120:d=2:r=10", str(video)], check=True)
            self.assertEqual(kblib.scene_frames(video, Path(tmp) / "frames"), [])

    def test_scene_frames_crop_isolates_the_slide(self):
        import subprocess, tempfile
        with tempfile.TemporaryDirectory() as tmp:
            video = Path(tmp) / "v.mp4"
            # left half changes red->blue at 1 s; right half is noise that dwarfs it in the full frame
            subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error",
                            "-f", "lavfi", "-i", "color=c=red:s=80x120:d=1:r=10",
                            "-f", "lavfi", "-i", "color=c=blue:s=80x120:d=1:r=10",
                            "-f", "lavfi", "-i", "nullsrc=s=80x120:d=2:r=10,geq=random(1)*255:128:128",
                            "-filter_complex", "[0][1]concat=n=2:v=1[l];[l][2]hstack", str(video)], check=True)
            frames = kblib.scene_frames(video, Path(tmp) / "frames", threshold=0.3, crop="iw/2:ih:0:0")
            self.assertEqual(len(frames), 1)
            self.assertAlmostEqual(frames[0]["t"], 1.0, delta=0.2)

    def test_scene_frames_raises_when_ffmpeg_fails(self):
        import tempfile
        with tempfile.TemporaryDirectory() as tmp:
            with self.assertRaises(RuntimeError):
                kblib.scene_frames(Path(tmp) / "missing.mp4", Path(tmp) / "frames")


class ClientTests(unittest.TestCase):
    def setUp(self):
        self.stub = None

    def tearDown(self):
        if self.stub:
            self.stub.close()

    def test_embed_batches_and_prefix(self):
        self.stub = ModelStub(dims=4)
        cfg = stub_config(self.stub)
        texts = ["text %d" % i for i in range(70)]
        vecs = kblib.embed(texts, cfg)
        self.assertEqual(len(vecs), 70)
        sizes = [len(r["body"]["input"]) for r in self.stub.posts("/embeddings")]
        self.assertEqual(sizes, [32, 32, 6])
        self.assertEqual(self.stub.posts("/embeddings")[0]["body"]["input"][0], "text 0")
        self.assertEqual(self.stub.posts("/embeddings")[0]["body"]["model"], "qwen3-embedding:4b")
        # the stub returns data in reverse order: embed must sort by index
        from kb_teststub import fake_vector
        self.assertEqual(vecs[0], fake_vector("text 0", 4))
        kblib.embed(["q"], cfg, query=True)
        self.assertEqual(self.stub.posts("/embeddings")[-1]["body"]["input"], [kblib.QUERY_PREFIX + "q"])

    def test_embed_error_raises_model_error(self):
        self.stub = ModelStub(embed_fail=-1)
        with self.assertRaises(kblib.ModelError):
            kblib.embed(["a"], stub_config(self.stub))

    def test_embed_unreachable_raises_model_error(self):
        cfg = kblib.load_config({"KB_EMBED_URL": "http://127.0.0.1:9/v1"})
        with self.assertRaises(kblib.ModelError):
            kblib.embed(["a"], cfg)

    def test_rerank_shrinks_documents_when_the_server_says_too_large(self):
        self.stub = ModelStub(rerank_max_chars=300)
        docs = ["unrelated " * 1000, "belt tension elevator"]
        out = kblib.rerank("elevator belt tension", docs, stub_config(self.stub), top_n=2)
        self.assertEqual([i for i, _ in out], [1, 0])
        sizes = [len(p["body"]["documents"][0]) for p in self.stub.posts("/rerank")]
        self.assertEqual(sizes, [1000, 500, 250])

    def test_rerank_gives_up_below_the_floor(self):
        self.stub = ModelStub(rerank_max_chars=100)
        with self.assertRaises(kblib.ModelError):
            kblib.rerank("q", ["x" * 1000], stub_config(self.stub), top_n=1)

    def test_rerank_truncates_and_orders(self):
        self.stub = ModelStub()
        docs = ["unrelated " * 1000, "belt tension elevator"]
        out = kblib.rerank("elevator belt tension", docs, stub_config(self.stub), top_n=2)
        self.assertEqual([i for i, _ in out], [1, 0])
        sent = self.stub.posts("/rerank")[0]["body"]
        self.assertEqual(len(sent["documents"][0]), 1000)  # the mw1max reranker takes <= 512 tokens per query + document
        self.assertEqual(sent["model"], "Qwen3-Reranker-0.6B-Q8")
        self.assertEqual(sent["top_n"], 2)

    def test_http_get_retries_429_once(self):
        self.stub = ModelStub(get_statuses=(429, 200), get_body=b"ok")
        body = kblib.http_get(self.stub.base + "/t/1.json", ua="frc-cad-reference/0.1 (personal research)",
                              retry_429_wait=0)
        self.assertEqual(body, b"ok")
        gets = [r for r in self.stub.requests if r["method"] == "GET"]
        self.assertEqual(len(gets), 2)
        self.assertEqual(gets[0]["ua"], "frc-cad-reference/0.1 (personal research)")

    def test_http_get_404_raises_not_found(self):
        self.stub = ModelStub(get_statuses=(404,))
        with self.assertRaises(kblib.NotFound):
            kblib.http_get(self.stub.base + "/t/2.json", ua="x", retry_429_wait=0)


if __name__ == "__main__":
    unittest.main()
