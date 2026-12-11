#!/usr/bin/env python3
"""Onshape API budget guard for Claude Code (PreToolUse hook + small CLI).

Estimates how many metered Onshape REST calls each Onshape MCP tool call makes,
keeps a per-session and per-year ledger, and asks the user to approve calls once
a cap is exceeded. It never denies.

Usage:
  python3 scripts/onshape_budget.py              # hook mode: hook JSON on stdin
  python3 scripts/onshape_budget.py status
  python3 scripts/onshape_budget.py reconcile N  # set the year total to the real usage N
"""
from __future__ import annotations

import datetime
import fcntl
import json
import os
import sys
import tempfile
import time
from contextlib import contextmanager
from pathlib import Path

SESSION_CAP = 60
YEAR_CAP = 2000
USAGE_URL = "https://cad.onshape.com/user/developer"

FS_PREFIX = "mcp__onshape-featurescript__"
API_PREFIX = "mcp__onshape-api__"

# Estimated metered REST calls per tool (FS MCP figures from Onshape forum measurements).
FS_COSTS = {
    "get_featurescript": 6,
    "put_featurescript": 3,
    "test_featurescript": 4,
    "test_feature": 13,
    "create_geometry": 12,
    "create_feature_studio": 5,
    "list_feature_studios": 2,
    "whoami": 5,
    "get_api_usage": 5,
    "search_featurescript_documentation": 1,
    "read_featurescript_notes": 2,
    "edit_featurescript_notes": 3,
    "logout": 0,
    "set_api_allocation": 0,
}
FS_DEFAULT = 10
API_COSTS = {
    "onshape_api_call": 1,
    "onshape_screenshot": 1,
    "onshape_auth_status": 1,
    "onshape_auth_login": 1,
    "onshape_api_search": 0,
    "onshape_api_explain": 0,
    "onshape_api_schema": 0,
    "onshape_error_lookup": 0,
    "onshape_mcp_get_started": 0,
    "onshape_list_resources": 0,  # bundled docs, no REST call
    "onshape_read_resource": 0,
}
API_DEFAULT = 1


def estimate_cost(tool_name: str) -> int:
    if tool_name.startswith(FS_PREFIX):
        return FS_COSTS.get(tool_name[len(FS_PREFIX):], FS_DEFAULT)
    if tool_name.startswith(API_PREFIX):
        return API_COSTS.get(tool_name[len(API_PREFIX):], API_DEFAULT)
    return 0


def _empty(year: int) -> dict:
    return {"year": year, "year_est": 0, "reconciled_actual": None,
            "reconciled_on": None, "sessions": {}}


def _current(ledger: dict, today: datetime.date) -> dict:
    """Copy of the ledger, reset if it belongs to another year."""
    if ledger.get("year") != today.year:
        return _empty(today.year)
    out = dict(ledger)
    out["sessions"] = dict(ledger.get("sessions") or {})
    out.setdefault("year_est", 0)
    return out


def _status_line(cost: int, session_total: int, year_total: int,
                 session_cap: int, year_cap: int) -> str:
    return ("Onshape API budget (est): +%d -> session %d/%d, year %d/%d"
            % (cost, session_total, session_cap, year_total, year_cap))


def decide(ledger: dict, tool_name: str, session_id: str, today: datetime.date,
           session_cap: int = SESSION_CAP, year_cap: int = YEAR_CAP) -> tuple[str, dict, str]:
    """Charge the tool's estimated cost and decide whether to allow or ask."""
    new = _current(ledger, today)
    cost = estimate_cost(tool_name)
    before_session = new["sessions"].get(session_id, 0)
    before_year = new["year_est"]
    over = cost > 0 and (before_session >= session_cap or before_year >= year_cap)
    new["sessions"][session_id] = before_session + cost
    new["year_est"] = before_year + cost
    line = _status_line(cost, new["sessions"][session_id], new["year_est"],
                        session_cap, year_cap)
    return ("ask" if over else "allow"), new, line


def reconcile(ledger: dict, actual: int, today: datetime.date) -> dict:
    """Replace the running estimate with the real usage read from Onshape."""
    new = _current(ledger, today)
    new["year_est"] = actual
    new["reconciled_actual"] = actual
    new["reconciled_on"] = today.isoformat()
    return new


def default_ledger_path() -> Path:
    explicit = os.environ.get("ONSHAPE_BUDGET_LEDGER")
    if explicit:
        return Path(explicit)
    project = os.environ.get("CLAUDE_PROJECT_DIR")
    root = Path(project) if project else Path(__file__).resolve().parents[1]
    return root / ".claude" / "onshape-budget.local.json"


_WARNINGS: list = []  # shown to the user in the hook's systemMessage (stderr of an exit-0 hook is not)


def _warn(msg: str) -> None:
    _WARNINGS.append(msg)
    print("onshape-budget: warning: %s" % msg, file=sys.stderr)


def _is_int(value) -> bool:
    return isinstance(value, int) and not isinstance(value, bool)


def _shape_problem(ledger) -> str | None:
    """Why a parsed ledger can't be used, or None if it can."""
    if not isinstance(ledger, dict):
        return "ledger is not a JSON object"
    for key in ("year", "year_est"):
        if key in ledger and not _is_int(ledger[key]):
            return "%s is not an integer" % key
    if ledger.get("reconciled_actual") is not None and not _is_int(ledger["reconciled_actual"]):
        return "reconciled_actual is not an integer"
    sessions = ledger.get("sessions") or {}
    if not isinstance(sessions, dict) or not all(_is_int(v) for v in sessions.values()):
        return "sessions is not a map of session id to integer"
    return None


@contextmanager
def _locked_ledger(path: Path, today: datetime.date):
    """Yield [ledger] under an exclusive lock; the (possibly replaced) ledger is saved on exit."""
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(str(path) + ".lock", "w") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        ledger = _empty(today.year)
        if path.exists():
            try:
                ledger = json.loads(path.read_text())
                problem = _shape_problem(ledger)
                if problem:
                    raise ValueError(problem)
            except ValueError as exc:
                aside = Path("%s.corrupt-%d" % (path, int(time.time())))
                os.replace(path, aside)
                _warn("corrupt ledger moved to %s (%s); the estimate restarts from 0, so reconcile "
                      "from %s" % (aside.name, exc, USAGE_URL))
                ledger = _empty(today.year)
        box = [ledger]
        yield box
        fd, tmp = tempfile.mkstemp(dir=str(path.parent), prefix=path.name, suffix=".tmp")
        with os.fdopen(fd, "w") as fh:
            json.dump(box[0], fh, indent=1, sort_keys=True)
        os.replace(tmp, path)


def _hook(stdin_text: str) -> int:
    del _WARNINGS[:]
    try:
        event = json.loads(stdin_text)
        tool_name = event["tool_name"]
        session_id = event.get("session_id") or "unknown"
        today = datetime.date.today()
        with _locked_ledger(default_ledger_path(), today) as box:
            decision, box[0], line = decide(box[0], tool_name, session_id, today)
    except Exception as exc:  # fail open: never break the user's tool call, but say so
        _warn("%s: %s" % (type(exc).__name__, exc))
        print(json.dumps({"systemMessage": "onshape-budget: NOT counted (%s); the tool call goes "
                                           "ahead unmetered" % "; ".join(_WARNINGS)}))
        return 0
    if _WARNINGS:
        line += " | warning: " + "; ".join(_WARNINGS)
    out = {"systemMessage": line}
    if decision == "ask":
        out["hookSpecificOutput"] = {
            "hookEventName": "PreToolUse",
            "permissionDecision": "ask",
            "permissionDecisionReason": line + " - over cap; approve to continue. "
                                               "Check real usage at " + USAGE_URL,
        }
    print(json.dumps(out))
    return 0


def main(argv: list[str]) -> int:
    today = datetime.date.today()
    if not argv:
        return _hook(sys.stdin.read())
    if argv[0] == "status":
        with _locked_ledger(default_ledger_path(), today) as box:
            ledger = _current(box[0], today)
            box[0] = ledger
        rec = ("reconciled %s on %s" % (ledger["reconciled_actual"], ledger["reconciled_on"])
               if ledger.get("reconciled_actual") is not None else "never reconciled")
        print("Onshape API budget (est): year %d/%d; %s" % (ledger["year_est"], YEAR_CAP, rec))
        return 0
    if argv[0] == "reconcile" and len(argv) == 2 and argv[1].isdigit():
        with _locked_ledger(default_ledger_path(), today) as box:
            box[0] = reconcile(box[0], int(argv[1]), today)
        print("Onshape API budget (est): year %d/%d; reconciled" % (box[0]["year_est"], YEAR_CAP))
        return 0
    print(__doc__, file=sys.stderr)
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
