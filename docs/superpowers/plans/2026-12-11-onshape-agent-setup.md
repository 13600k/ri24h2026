# Onshape Agent Setup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Connect Claude Code to Onshape so an agent can CAD FRC robot geometry as repo FeatureScript, use premade FeatureScripts, and insert FRCDesignLib COTS parts, while keeping the 2,500 calls/yr API budget visible and capped.

**Architecture:** Repo `.fs` files are the source of truth. They are pushed and verified through Claude in Chrome on cad.onshape.com, which isn't metered. Two MCP servers are reserved for precise jobs: Onshape's official FeatureScript MCP (HTTP, OAuth) and `onshape-mcp@0.5.3` (stdio, API keys from `.env` via a launcher). A PreToolUse hook estimates every Onshape MCP call against a per-session and per-year ledger, and asks the user once over a cap.

**Tech Stack:** Claude Code (`.mcp.json`, hooks, skills), Python 3.9 stdlib, POSIX sh, npm `onshape-mcp@0.5.3`, Onshape FeatureScript, Claude in Chrome.

**Spec:** `docs/superpowers/specs/2026-12-11-onshape-agent-design.md`

## Global Constraints

- `onshape-mcp` is pinned to `0.5.3`. The FeatureScript MCP URL is exactly `https://fs-mcp.labs.onshape.app/mcp`.
- Python is stdlib-only and must run on system `python3` 3.9: no `match`, and no `X | Y` in runtime annotations without `from __future__ import annotations`.
- Budget caps: **60** estimated calls per session and **2,000** per year (500 held back). Over a cap the hook returns `permissionDecision: "ask"`. It never denies.
- `.env` holds `ONSHAPE_PUBLIC_API_KEY` and `ONSHAPE_SECRET_API_KEY`. Never commit it, and never print values. Print variable names only.
- Never call Onshape REST from the browser session (page `fetch` or session cookies) to avoid metering.
- Only the agent edits agent-owned Feature Studios, so a full-replace push is allowed.
- Work on branch `onshape-agent-setup`. Commit per task and don't push unless the user asks.

## Review Focus

1. **Two Onshape tool calls fire in parallel.** Both get counted; neither update is lost. Pinned by `test_parallel_hooks_count_every_call` (Task 1).
2. **The ledger file is corrupt or half-written.** The hook warns, moves it aside, and keeps working without blocking the tool. Pinned by `test_corrupt_ledger_is_moved_aside` (Task 1).
3. **The hook runs from a subdirectory, or `CLAUDE_PROJECT_DIR` is unset.** The ledger still lives at `<repo>/.claude/onshape-budget.local.json`. Pinned by `test_default_ledger_path_is_repo_root` (Task 1).
4. **`.env` is missing a key or has CRLF line endings.** The launcher fails with a message naming the missing variable, and strips `\r`. Pinned by `test_missing_key_fails_with_name` and `test_crlf_env_is_stripped` (Task 2).
5. **A new year starts, or a session has no `session_id`.** The year totals reset, and calls are charged to session `"unknown"`. Pinned by `test_new_year_resets` and `test_missing_session_id` (Task 1).

---

### Task 1: API budget hook

**Files:**
- Create: `scripts/onshape_budget.py`
- Create: `scripts/test_onshape_budget.py`
- Create: `.claude/settings.json`

**Interfaces:**
- Produces:
  - `estimate_cost(tool_name: str) -> int`
  - `decide(ledger: dict, tool_name: str, session_id: str, today: datetime.date, session_cap: int = 60, year_cap: int = 2000) -> tuple[str, dict, str]`. It returns `(decision, new_ledger, status_line)`, where `decision` is `"allow"` or `"ask"`.
  - `reconcile(ledger: dict, actual: int, today: datetime.date) -> dict`
  - `default_ledger_path() -> pathlib.Path`
  - `main(argv: list[str]) -> int`
  - CLI forms: `python3 scripts/onshape_budget.py` (hook mode, reads stdin), `... status`, and `... reconcile <actual>`.
- Ledger shape: `{"year": int, "year_est": int, "reconciled_actual": int|null, "reconciled_on": "YYYY-MM-DD"|null, "sessions": {session_id: int}}`.

- [ ] **Step 1: Write the failing tests** in `scripts/test_onshape_budget.py`. Use `unittest`, and use temp dirs set through env `ONSHAPE_BUDGET_LEDGER` for the subprocess tests.

```python
FS = "mcp__onshape-featurescript__"; API = "mcp__onshape-api__"
D = datetime.date(2026, 12, 11)
def empty(): return {"year": 2026, "year_est": 0, "reconciled_actual": None, "reconciled_on": None, "sessions": {}}

test_cost_known_fs_tool:        estimate_cost(FS+"put_featurescript") == 3; FS+"test_feature" == 13; FS+"get_featurescript" == 6
test_cost_unknown_fs_tool:      estimate_cost(FS+"brand_new_tool") == 10
test_cost_api_local_tools_free: estimate_cost(API+t) == 0 for t in ("onshape_api_search","onshape_api_explain","onshape_api_schema")
test_cost_api_call_and_screenshot: estimate_cost(API+"onshape_api_call") == 1 == estimate_cost(API+"onshape_screenshot")
test_under_caps_allows_and_charges: d, l, s = decide(empty(), API+"onshape_api_call", "s1", D) -> d == "allow"; l["year_est"] == 1; l["sessions"]["s1"] == 1; "session 1/60" in s and "year 1/2000" in s
test_session_cap_asks:          ledger sessions {"s1": 60}, year_est 60 -> decide(..., API+"onshape_api_call", "s1", D)[0] == "ask"
test_year_cap_asks:             year_est 2000, new session "s2" -> "ask"
test_ask_still_charges:         after an "ask", year_est grew by the tool's cost
test_new_year_resets:           ledger year 2026, year_est 1999, sessions {"old": 5}; decide(..., date(2027,1,2)) -> "allow", year == 2027, year_est == 1, sessions == {"s1": 1}
test_missing_session_id:        subprocess with stdin {"tool_name": API+"onshape_api_call"} -> ledger sessions == {"unknown": 1}
test_reconcile_sets_year_est:   reconcile(empty(), 1234, D) -> year_est == 1234, reconciled_actual == 1234, reconciled_on == "2026-12-11"
test_main_under_cap_stdout:     subprocess -> exit 0; json.loads(stdout) has "systemMessage" and no "hookSpecificOutput"
test_main_over_cap_stdout:      preset ledger over session cap -> json stdout hookSpecificOutput == {"hookEventName": "PreToolUse", "permissionDecision": "ask", "permissionDecisionReason": <contains "Onshape API budget">}
test_malformed_stdin_fails_open: stdin "not json" -> exit 0, stdout == "", "onshape-budget: warning" in stderr
test_corrupt_ledger_is_moved_aside: ledger file "{" -> exit 0, a sibling file matching "onshape-budget.local.json.corrupt-*" exists, new ledger year_est == 1
test_parallel_hooks_count_every_call: 10 concurrent subprocesses (one API call each) on one ledger -> year_est == 10
test_default_ledger_path_is_repo_root: with CLAUDE_PROJECT_DIR and ONSHAPE_BUDGET_LEDGER unset and cwd=/tmp, default_ledger_path() == <repo>/.claude/onshape-budget.local.json
test_status_and_reconcile_cli:  "reconcile 500" then "status" -> stdout contains "year 500/2000"
```

- [ ] **Step 2: Run and confirm the tests fail**
Run: `python3 -m unittest discover -s scripts -p 'test_*.py' -v`
Expected: errors, starting with `ModuleNotFoundError: No module named 'onshape_budget'`.

- [ ] **Step 3: Implement `scripts/onshape_budget.py`** with the interfaces above.
  - **Cost table** (tool suffix → estimate):
    - FS MCP: `get_featurescript` 6, `put_featurescript` 3, `test_featurescript` 4, `test_feature` 13, `create_geometry` 12, `create_feature_studio` 5, `list_feature_studios` 2, `whoami` 5, `get_api_usage` 5. Any other FS MCP tool costs **10**.
    - onshape-api: `onshape_api_call` 1, `onshape_screenshot` 1, `onshape_auth_status` 1, `onshape_auth_login` 1. `onshape_api_search`, `onshape_api_explain`, `onshape_api_schema`, `onshape_error_lookup` and `onshape_mcp_get_started` cost 0. Any other onshape-api tool costs **1**.
  - **Status line format:** `Onshape API budget (est): +{cost} -> session {s}/{session_cap}, year {y}/{year_cap}`. This is emitted as the hook's `systemMessage` JSON field. That is a deliberate change from the spec's "stderr": Claude Code doesn't show stderr from a hook that exits 0.
  - **`status` CLI output:** `Onshape API budget (est): year {y}/{year_cap}; reconciled {actual} on {date}`, or `never reconciled`.
  - **Over-cap reason:** the status line plus ` - over cap; approve to continue. Check real usage at https://cad.onshape.com/user/developer`.
  - **Ledger path:** `ONSHAPE_BUDGET_LEDGER` if set; otherwise `$CLAUDE_PROJECT_DIR/.claude/onshape-budget.local.json`; otherwise `Path(__file__).resolve().parents[1]/.claude/...`.
  - **Concurrency:** hold `fcntl.flock` on a sibling `.lock` file across the whole read-modify-write. Write to a temp file and `os.replace` it into place.
  - **Corrupt ledger:** rename it to `<name>.corrupt-<unix-ts>`, warn on stderr, and start from empty.
  - **Errors:** any exception in hook mode prints `onshape-budget: warning: <msg>` to stderr and exits 0 with no stdout.
- [ ] **Step 4: Run the tests and confirm they all pass.** Same command. Expected: `OK`.
- [ ] **Step 5: Wire the hook** in `.claude/settings.json`:
```json
{
  "hooks": {
    "PreToolUse": [
      { "matcher": "mcp__onshape-featurescript__.*|mcp__onshape-api__.*",
        "hooks": [ { "type": "command", "command": "python3 \"$CLAUDE_PROJECT_DIR/scripts/onshape_budget.py\"" } ] }
    ]
  },
  "permissions": {
    "allow": [
      "mcp__onshape-api__onshape_api_search",
      "mcp__onshape-api__onshape_api_explain",
      "mcp__onshape-api__onshape_api_schema"
    ]
  }
}
```
  Verify: `python3 -m json.tool .claude/settings.json` exits 0.
- [ ] **Step 6: Commit**: `git add scripts/onshape_budget.py scripts/test_onshape_budget.py .claude/settings.json && git commit -m "Add Onshape API budget hook"`.

### Task 2: MCP connection (launcher + `.mcp.json`)

**Files:**
- Create: `scripts/onshape-mcp.sh`
- Create: `scripts/test_onshape_mcp_launcher.py`
- Create: `.mcp.json`

**Interfaces:**
- Consumes: the hook from Task 1, which fires on these server names.
- Produces: MCP server names `onshape-featurescript` and `onshape-api`. Tool names appear as `mcp__onshape-api__onshape_api_call` and so on.

- [ ] **Step 1: Write the failing tests.** Each test copies `scripts/onshape-mcp.sh` into `<tmp>/scripts/`, writes `<tmp>/.env`, puts a stub `npx` in `<tmp>/bin` that prints `env` and `"$@"`, and runs `sh <tmp>/scripts/onshape-mcp.sh` with `PATH=<tmp>/bin:$PATH`.
```
test_maps_env_names:            .env "ONSHAPE_PUBLIC_API_KEY=pub\nONSHAPE_SECRET_API_KEY=sec\n" -> stdout has "ONSHAPE_MCP_AUTH__ACCESS_KEY=pub", "ONSHAPE_MCP_AUTH__SECRET_KEY=sec", "ONSHAPE_MCP_AUTH__METHOD=basic", "--yes onshape-mcp@0.5.3"
test_crlf_env_is_stripped:      same with "\r\n" endings -> "ONSHAPE_MCP_AUTH__ACCESS_KEY=pub\n" (no "\r")
test_missing_key_fails_with_name: .env lacks ONSHAPE_SECRET_API_KEY -> exit != 0 and "ONSHAPE_SECRET_API_KEY" in stderr
test_missing_env_file_fails:    no .env -> exit != 0 and "missing" in stderr and ".env" in stderr
```
- [ ] **Step 2: Run and confirm they fail.** Run `python3 -m unittest discover -s scripts -p 'test_onshape_mcp_launcher.py' -v`. Expected: FAIL, because the script doesn't exist yet.
- [ ] **Step 3: Implement `scripts/onshape-mcp.sh`.** Base it on the script in the spec's Step 2, with three additions:
  - an explicit `[ -f "$ROOT/.env" ] || { echo "onshape-mcp.sh: missing $ROOT/.env" >&2; exit 1; }`
  - `: "${ONSHAPE_SECRET_API_KEY:?...}"`-style checks so the error names the variable
  - `tr -d '\r'` on both values before exporting

  Make it executable.
- [ ] **Step 4: Run and confirm all tests pass.** Run `python3 -m unittest discover -s scripts -p 'test_*.py' -v`. Expected: `OK`, including Task 1's tests.
- [ ] **Step 5: Create `.mcp.json`** exactly as in spec Step 2: `onshape-featurescript` uses `type: http` and the URL, and `onshape-api` uses `command: sh` with `args: ["scripts/onshape-mcp.sh"]`. Verify with `python3 -m json.tool .mcp.json`.
- [ ] **Step 6: Pre-warm the package** so the first MCP start doesn't time out. Run `npx --yes onshape-mcp@0.5.3 --help`. Expected: help text, exit 0.
- [ ] **Step 7: Commit**: `git add scripts/onshape-mcp.sh scripts/test_onshape_mcp_launcher.py .mcp.json && git commit -m "Connect Onshape MCP servers"`.
- [ ] **Step 8: User connects.** Ask the user to restart `claude` in this repo, approve both project MCP servers, and run `/mcp`, then complete the Onshape OAuth sign-in for `onshape-featurescript`. Run `claude mcp list`. Expected: both servers listed as connected. If `onshape-api` fails to start because the working directory isn't the repo root, change the `args` entry to the absolute script path and re-commit.
- [ ] **Step 9: Live check, about 1 call.** Call `mcp__onshape-api__onshape_auth_status`. Expected:
  - it reports authenticated
  - a `systemMessage` budget line appears
  - `python3 scripts/onshape_budget.py status` shows `year 1/2000`
- [ ] **Step 10: Record the real FS MCP tool names.** List the `onshape-featurescript` tool names from `/mcp`. If they differ from the cost-table keys, update the table and the matching tests (keeping the costs), then re-run the tests. Commit with `Match budget cost table to FS MCP tool names`.

### Task 3: Feasibility spike (spec Step 0) and user prerequisites

**Files:**
- Modify: `docs/superpowers/specs/2026-12-11-onshape-agent-design.md` (append a `## Spike results` section)
- Create: `spike/` (throwaway `.fs` files, deleted at the end of the task)

**Interfaces:**
- Produces, for Task 4, recorded in Spike results:
  - the verbatim `FeatureScript NNNN;` header
  - the verbatim import-line formats for a Part Studio and for a Feature Studio
  - the push procedure that worked, with exact keys and buttons
  - where compile errors appear on the page
  - which fallbacks, if any, are now in force

- [ ] **Step 1: User prerequisites.** Ask the user to:
  - enable Onshape Labs (My account → Preferences)
  - subscribe to **FeatureScript MCP Server** and **FRCDesignApp** in the App Store
  - install or enable Claude in Chrome, restart with `claude --chrome`, and allow `cad.onshape.com`

  Then load the `claude-in-chrome` skill.
- [ ] **Step 2: Reconcile the budget.** Open `https://cad.onshape.com/user/developer` in the browser, read the annual API usage, and run `python3 scripts/onshape_budget.py reconcile <n>`.
- [ ] **Step 3: Check 1, push via browser.** Create the scratch document `ri24h-spike` with a Feature Studio `spike` (in the browser). Copy the generated `FeatureScript NNNN;` header. Write `spike/hello.fs`: a feature `spikeCube` that calls `fCuboid` with a 1 in cube. Then:
  1. `pbcopy < spike/hello.fs`
  2. click the editor, then Cmd+A, Cmd+V
  3. commit
  4. add `spikeCube` to Part Studio 1
  5. screenshot

  **Pass:** the cube is visible. Then introduce a deliberate syntax error and push again. **Pass:** the error text can be read from the page.
- [ ] **Step 4: Check 2, COTS by code.** Use FRCDesignApp or public search (browser) to find the FRCDesignLib **Kraken X60** Part Studio. In the Feature Studio, use the Import button to generate its import line and record it verbatim. Add to `spikeCube`:
```
const inst = newInstantiator(id + "cots");
addInstance(inst, Kraken::build, { "configuration" : { /* ids from the import's configuration */ }, "transform" : transform(vector(3, 0, 0) * inch) });
instantiate(context, inst);
```
  **Pass:** the motor body appears 3 in from the origin.
- [ ] **Step 5: Check 3, premade feature by code.** Ask the user which public FeatureScripts their team uses. If they name none, pick any public custom feature from the FRCDesignLib docs. Import its Feature Studio, then call its exported feature from `spikeCube` with `id + "premade"` and a definition map built from its source. **Pass:** it regenerates without errors.
- [ ] **Step 6: Check 4, FRCDesignApp panel.** In a scratch Assembly, open the FRCDesignApp right panel, search "Kraken", and insert it. **Pass:** the instance appears in the instance list.
- [ ] **Step 7: Check 5, API cost.** Read the Developer page usage (A). Make one `onshape_screenshot` of Part Studio 1, then read the usage again (B). **Pass:** B − A ≤ 2, and the ledger shows +1.
- [ ] **Step 8: Record results.** Append `## Spike results` to the spec with:
  - pass or fail per check
  - the verbatim header and import formats
  - the push keystrokes
  - the error location
  - the fallbacks now in force, using the spec's fallback list

  Delete `spike/`. Commit with `Record Onshape spike results`.

### Task 4: Agent knowledge (CLAUDE.md, skill, registry, catalogs)

**Files:**
- Create: `CLAUDE.md`
- Create: `.claude/skills/onshape-cad/SKILL.md`
- Create: `.claude/skills/onshape-cad/references/push-loop.md`
- Create: `.claude/skills/onshape-cad/references/cots.md`
- Create: `.claude/skills/onshape-cad/references/premade-features.md`
- Create: `.claude/skills/onshape-cad/references/api-recipes.md`
- Create: `onshape/registry.json`
- Create: `onshape/catalog/cots.json`
- Create: `onshape/catalog/features.json`

**Interfaces:**
- Consumes: Spike results (Task 3), the budget CLI (Task 1), and the server names (Task 2).
- Produces the JSON shapes that Task 5 fills in:
  - `registry.json`: `{"robot": {"name": str, "did": str, "wid": str, "url": str}, "elements": {name: {"type": "featurestudio"|"partstudio"|"assembly", "eid": str, "source": str|null}}}`
  - `cots.json`: `{key: {"name": str, "did": str, "vid": str, "eid": str, "partId": str|null, "isAssembly": bool, "import": str, "configuration": {paramId: value}, "notes": str}}`
  - `features.json`: `{key: {"name": str, "did": str, "vid": str, "eid": str, "import": str, "symbol": str, "params": [{"name": str, "type": str, "units": str|null}], "source_url": str}}`

- [ ] **Step 1: Write `CLAUDE.md`** with the spec's Step 6 rules, as at most 25 lines. It must also cover:
  - the budget commands (`status`, `reconcile`)
  - "load the onshape-cad skill before any Onshape work"
  - the anti-goal about browser REST
- [ ] **Step 2: Write `SKILL.md`.** Use frontmatter `name: onshape-cad` and a description that triggers on Onshape, FeatureScript, FRC robot CAD, COTS, MKCAD and FRCDesignLib. The body holds:
  - the session start and end budget reconciliation
  - the decision table "task → route (browser / FS code / API) → cost"
  - links to the four references
- [ ] **Step 3: Write the references** from spec Step 5, using Spike results for all verbatim formats and keystrokes:
  - `push-loop.md`: the working push procedure
  - `cots.md`: instantiator code; the FRCDesignApp route for assembly-only parts; the fasten-mate recipe, with a call cost
  - `premade-features.md`: the import-and-call route and the Custom Features dialog route
  - `api-recipes.md`: each recipe gives an `onshape_api_call` operation ID, a body skeleton and an estimated cost. Cover the feature list, `createInstance` with `documentId/versionId/elementId/configuration`, a mate connector, a `BTMMate-64` FASTENED mate, and configuration encoding. Confirm operation IDs with `onshape_api_search`, which is free.
- [ ] **Step 4: Seed the JSON.** Add the spike's Kraken X60 entry to `cots.json`, the spike's premade feature to `features.json`, and set `registry.json` `robot` to empty strings for Task 5 to fill. Verify with `for f in onshape/registry.json onshape/catalog/*.json; do python3 -m json.tool "$f" >/dev/null || echo BAD $f; done`. Expected: no output.
- [ ] **Step 5: Check discovery.** In a fresh `claude` session in the repo, ask "what skills are available?". Expected: `onshape-cad` is listed.
- [ ] **Step 6: Commit**: `git add CLAUDE.md .claude/skills onshape && git commit -m "Add Onshape agent rules, skill and catalogs"`.

### Task 5: End-to-end acceptance (drivetrain frame + premade feature)

**Files:**
- Create: `onshape/featurescript/drivetrain.fs`
- Modify: `onshape/registry.json` and `onshape/catalog/*.json` (fill in IDs)
- Output (not committed): `screenshots/drivetrain-{iso,front,top}.png`

**Interfaces:**
- Consumes: everything above.
- Produces: feature `drivetrainFrame` with these parameters:
  - `outerSize` (default 27 in)
  - `tubeWidth` 2 in
  - `tubeHeight` 1 in
  - `wall` 0.125 in
  - `moduleInset` 2.625 in, a placeholder until the team picks a swerve module

- [ ] **Step 1: Start the session.** Load onshape-cad, reconcile the budget from the Developer page, and note the usage as A.
- [ ] **Step 2: Create the robot document** (the user names it) with a Feature Studio `drivetrain` and a Part Studio `Drivetrain` in the browser. Fill in `registry.json`.
- [ ] **Step 3: Write `drivetrain.fs`.** The square frame of 2×1 box tube has `outerSize` outer dimensions. A `opMateConnector` goes at each of the four module points (±(outerSize/2 − moduleInset), ±(outerSize/2 − moduleInset)) at the frame's bottom plane. A Kraken X60 instance from `cots.json` sits at each point. The catalogued premade feature is called once on the frame.
- [ ] **Step 4: Push and fix.** Use the push loop until the Part Studio regenerates with no red features.
- [ ] **Step 5: Verify, then commit.**
  - Pass conditions:
    - 4 frame members and 4 motor instances in the parts list
    - 4 mate connectors in the feature list
    - the iso, front and top screenshots are saved under `screenshots/`
    - `python3 scripts/onshape_budget.py status` shows ≤ 30 calls for this session
    - Developer page usage B − A ≤ 30
  - Commit with `git add onshape && git commit -m "Add drivetrain frame via Onshape agent"`.
- [ ] **Step 6: Report** the pass or fail of each Verification item in the spec (1–5) to the user. Leave the branch unpushed.
