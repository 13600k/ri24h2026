"""Tests for scripts/onshape_budget.py (Onshape API budget PreToolUse hook)."""
import datetime
import glob
import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parent
REPO = SCRIPTS.parent
HOOK = SCRIPTS / "onshape_budget.py"
sys.path.insert(0, str(SCRIPTS))

import onshape_budget as ob  # noqa: E402

FS = "mcp__onshape-featurescript__"
API = "mcp__onshape-api__"
D = datetime.date(2026, 12, 11)


def empty():
    return {"year": 2026, "year_est": 0, "reconciled_actual": None,
            "reconciled_on": None, "sessions": {}}


class CostTests(unittest.TestCase):
    def test_cost_known_fs_tool(self):
        self.assertEqual(ob.estimate_cost(FS + "put_featurescript"), 3)
        self.assertEqual(ob.estimate_cost(FS + "test_feature"), 13)
        self.assertEqual(ob.estimate_cost(FS + "get_featurescript"), 6)

    def test_cost_fs_tool_names_from_server(self):
        expected = {"search_featurescript_documentation": 1, "read_featurescript_notes": 2,
                    "edit_featurescript_notes": 3, "logout": 0, "set_api_allocation": 0,
                    "create_feature_studio": 5, "create_geometry": 12, "get_api_usage": 5,
                    "list_feature_studios": 2, "test_featurescript": 4, "whoami": 5}
        for name, cost in expected.items():
            self.assertEqual(ob.estimate_cost(FS + name), cost, name)

    def test_cost_unknown_fs_tool(self):
        self.assertEqual(ob.estimate_cost(FS + "brand_new_tool"), 10)

    def test_cost_api_local_tools_free(self):
        for t in ("onshape_api_search", "onshape_api_explain", "onshape_api_schema",
                  "onshape_list_resources", "onshape_read_resource"):
            self.assertEqual(ob.estimate_cost(API + t), 0, t)

    def test_cost_api_call_and_screenshot(self):
        self.assertEqual(ob.estimate_cost(API + "onshape_api_call"), 1)
        self.assertEqual(ob.estimate_cost(API + "onshape_screenshot"), 1)


class DecideTests(unittest.TestCase):
    def test_under_caps_allows_and_charges(self):
        d, l, s = ob.decide(empty(), API + "onshape_api_call", "s1", D)
        self.assertEqual(d, "allow")
        self.assertEqual(l["year_est"], 1)
        self.assertEqual(l["sessions"]["s1"], 1)
        self.assertIn("session 1/60", s)
        self.assertIn("year 1/2000", s)

    def test_session_cap_asks(self):
        ledger = empty()
        ledger["sessions"] = {"s1": 60}
        ledger["year_est"] = 60
        self.assertEqual(ob.decide(ledger, API + "onshape_api_call", "s1", D)[0], "ask")

    def test_year_cap_asks(self):
        ledger = empty()
        ledger["year_est"] = 2000
        self.assertEqual(ob.decide(ledger, API + "onshape_api_call", "s2", D)[0], "ask")

    def test_ask_still_charges(self):
        ledger = empty()
        ledger["year_est"] = 2000
        d, l, _ = ob.decide(ledger, FS + "put_featurescript", "s2", D)
        self.assertEqual(d, "ask")
        self.assertEqual(l["year_est"], 2003)

    def test_new_year_resets(self):
        ledger = empty()
        ledger["year_est"] = 1999
        ledger["sessions"] = {"old": 5}
        d, l, _ = ob.decide(ledger, API + "onshape_api_call", "s1", datetime.date(2027, 1, 2))
        self.assertEqual(d, "allow")
        self.assertEqual(l["year"], 2027)
        self.assertEqual(l["year_est"], 1)
        self.assertEqual(l["sessions"], {"s1": 1})

    def test_reconcile_sets_year_est(self):
        l = ob.reconcile(empty(), 1234, D)
        self.assertEqual(l["year_est"], 1234)
        self.assertEqual(l["reconciled_actual"], 1234)
        self.assertEqual(l["reconciled_on"], "2026-12-11")


class HookProcessTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.ledger = Path(self.tmp.name) / "onshape-budget.local.json"
        self.env = dict(os.environ, ONSHAPE_BUDGET_LEDGER=str(self.ledger))

    def tearDown(self):
        self.tmp.cleanup()

    def run_hook(self, stdin, args=()):
        return subprocess.run([sys.executable, str(HOOK), *args], input=stdin,
                              capture_output=True, text=True, env=self.env, timeout=30)

    def hook_input(self, tool=API + "onshape_api_call", session="s1"):
        payload = {"tool_name": tool, "hook_event_name": "PreToolUse"}
        if session is not None:
            payload["session_id"] = session
        return json.dumps(payload)

    def read_ledger(self):
        return json.loads(self.ledger.read_text())

    def test_missing_session_id(self):
        r = self.run_hook(self.hook_input(session=None))
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertEqual(self.read_ledger()["sessions"], {"unknown": 1})

    def test_main_under_cap_stdout(self):
        r = self.run_hook(self.hook_input())
        self.assertEqual(r.returncode, 0, r.stderr)
        out = json.loads(r.stdout)
        self.assertIn("systemMessage", out)
        self.assertNotIn("hookSpecificOutput", out)

    def test_main_over_cap_stdout(self):
        ledger = empty()
        ledger["year"] = datetime.date.today().year
        ledger["sessions"] = {"s1": 60}
        ledger["year_est"] = 60
        self.ledger.write_text(json.dumps(ledger))
        r = self.run_hook(self.hook_input())
        self.assertEqual(r.returncode, 0, r.stderr)
        hso = json.loads(r.stdout)["hookSpecificOutput"]
        self.assertEqual(hso["hookEventName"], "PreToolUse")
        self.assertEqual(hso["permissionDecision"], "ask")
        self.assertIn("Onshape API budget", hso["permissionDecisionReason"])

    def test_malformed_stdin_fails_open(self):
        r = self.run_hook("not json")
        self.assertEqual(r.returncode, 0)
        self.assertIn("onshape-budget: warning", r.stderr)
        out = json.loads(r.stdout)  # visible to the user: stderr of an exit-0 hook is not shown
        self.assertIn("NOT counted", out["systemMessage"])
        self.assertNotIn("hookSpecificOutput", out)

    def test_wrong_shape_ledger_is_moved_aside_and_counting_continues(self):
        for bad in ({"year": 2026, "year_est": None, "sessions": {}},
                    {"year": 2026, "year_est": 3, "sessions": ["x"]},
                    {"year": 2026, "year_est": 3, "sessions": {"s1": "7"}}):
            for f in glob.glob(str(self.ledger) + ".corrupt-*"):
                os.remove(f)
            bad["year"] = datetime.date.today().year
            self.ledger.write_text(json.dumps(bad))
            r = self.run_hook(self.hook_input())
            self.assertEqual(r.returncode, 0, r.stderr)
            self.assertEqual(len(glob.glob(str(self.ledger) + ".corrupt-*")), 1, bad)
            self.assertEqual(self.read_ledger()["year_est"], 1, bad)
            self.assertIn("reconcile", json.loads(r.stdout)["systemMessage"])

    def test_corrupt_ledger_warning_is_visible(self):
        self.ledger.write_text("{")
        r = self.run_hook(self.hook_input())
        msg = json.loads(r.stdout)["systemMessage"]
        self.assertIn("Onshape API budget", msg)
        self.assertIn("corrupt ledger", msg)

    def test_corrupt_ledger_is_moved_aside(self):
        self.ledger.write_text("{")
        r = self.run_hook(self.hook_input())
        self.assertEqual(r.returncode, 0, r.stderr)
        moved = glob.glob(str(self.ledger) + ".corrupt-*")
        self.assertEqual(len(moved), 1)
        self.assertEqual(self.read_ledger()["year_est"], 1)

    def test_parallel_hooks_count_every_call(self):
        procs = [subprocess.Popen([sys.executable, str(HOOK)], stdin=subprocess.PIPE,
                                  stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                                  text=True, env=self.env)
                 for _ in range(10)]
        # Feed every hook before waiting on any: communicate() one at a time would serialize them.
        for p in procs:
            p.stdin.write(self.hook_input(session="par"))
            p.stdin.close()
        for p in procs:
            p.wait(timeout=30)
            p.stdout.close()
            p.stderr.close()
        self.assertEqual(self.read_ledger()["year_est"], 10)

    def test_status_and_reconcile_cli(self):
        r1 = self.run_hook("", args=("reconcile", "500"))
        self.assertEqual(r1.returncode, 0, r1.stderr)
        r2 = self.run_hook("", args=("status",))
        self.assertEqual(r2.returncode, 0, r2.stderr)
        self.assertIn("year 500/2000", r2.stdout)

    def test_default_ledger_path_is_repo_root(self):
        env = {k: v for k, v in os.environ.items()
               if k not in ("CLAUDE_PROJECT_DIR", "ONSHAPE_BUDGET_LEDGER")}
        code = ("import sys; sys.path.insert(0, %r); import onshape_budget; "
                "print(onshape_budget.default_ledger_path())" % str(SCRIPTS))
        r = subprocess.run([sys.executable, "-c", code], capture_output=True, text=True,
                           env=env, cwd=self.tmp.name, timeout=30)
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertEqual(Path(r.stdout.strip()),
                         REPO / ".claude" / "onshape-budget.local.json")


if __name__ == "__main__":
    unittest.main()
