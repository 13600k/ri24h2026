"""Every committed curated/source file passes its kblib validator (stdlib only, Python 3.9)."""
import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import kblib  # noqa: E402

KB = kblib.REPO / "kb"


class CuratedFilesTests(unittest.TestCase):
    def check(self, problems_by_file):
        bad = {str(p.relative_to(kblib.REPO)): probs for p, probs in problems_by_file if probs}
        self.assertEqual(bad, {}, json.dumps(bad, indent=1))

    def test_facts(self):
        out = []
        for path in sorted((KB / "curated" / "facts").glob("*.json")):
            obj = json.loads(path.read_text())
            facts = obj.get("facts") if isinstance(obj, dict) else None
            if not isinstance(facts, list):
                out.append((path, ["top level must be {\"facts\": [...]}"]))
                continue
            probs = ["facts[%d]: %s" % (i, p) for i, f in enumerate(facts) for p in kblib.validate_fact(f)]
            ids = [f.get("id") for f in facts if isinstance(f, dict)]
            probs += ["duplicate id %s" % i for i in sorted({i for i in ids if ids.count(i) > 1})]
            out.append((path, probs))
        self.check(out)

    def test_fact_ids_unique_across_files(self):
        seen = {}
        for path in sorted((KB / "curated" / "facts").glob("*.json")):
            for f in json.loads(path.read_text()).get("facts", []):
                self.assertNotIn(f["id"], seen, "%s also in %s" % (f["id"], seen.get(f["id"])))
                seen[f["id"]] = path.name

    def test_patterns(self):
        self.check([(p, kblib.validate_pattern(p.read_text())) for p in sorted((KB / "curated" / "patterns").glob("*.md"))])

    def test_studies(self):
        def version(notes):  # version 2 studies (BOM source and material) need a '## Made vs bought' section
            study = notes.parent / "study.json"
            return json.loads(study.read_text()).get("version", 1) if study.exists() else 1
        self.check([(p, kblib.validate_study(p.read_text(), version(p)))
                    for p in sorted((KB / "studies").glob("*/notes.md"))])

    def test_sources(self):
        out = []
        cd = KB / "sources" / "chiefdelphi-threads.json"
        if cd.exists():
            out.append((cd, kblib.validate_cd_list(json.loads(cd.read_text()))))
        ex = KB / "sources" / "exemplars.json"
        if ex.exists():
            out.append((ex, kblib.validate_exemplars(json.loads(ex.read_text()))))
        self.check(out)


if __name__ == "__main__":
    unittest.main()
