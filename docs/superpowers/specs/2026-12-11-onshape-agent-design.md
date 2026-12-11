# Onshape agent setup for FRC robot CAD (hybrid: code-first FeatureScript + browser + budgeted MCP)

## Context

The goal is a Claude Code setup in this repo (`ri24h2026`, a private GitHub repo with one collaborator; it holds only `.gitattributes` and a committed `.env` containing `ONSHAPE_PUBLIC_API_KEY` and `ONSHAPE_SECRET_API_KEY`) that can help CAD a full FRC robot in Onshape. That means modelling parts, using premade (public) FeatureScripts, and inserting COTS parts the way the MKCAD inserter does. It isn't tied to a timed Robot-in-24-Hours build.

Findings that shaped the design:
- **API budget is the binding constraint.** The user is on Free/EDU Student, which allows **2,500 REST calls per user per year**. Onshape's own MCP servers are metered like any other client. Onshape's blog reports a 7-hour FeatureScript MCP session using about 2,500 calls. Forum measurements give per-tool costs of about 3–13 calls (get_featurescript 6, put 3, test_featurescript 4, test_feature 10–13). **Browser UI and public App Store apps are not metered** (onshape-public.github.io/docs/auth/limits).
- **The official Onshape FeatureScript MCP** (Labs, OAuth, `https://fs-mcp.labs.onshape.app/mcp`) only reads and writes Feature Studio code. It can't place features or touch assemblies.
- **altendky/onshape-mcp** (npm `onshape-mcp@0.5.3`, Rust, released 2026-12-09) exposes `onshape_api_search/explain/schema/call` across the whole REST spec, plus `onshape_screenshot`. API-key env vars are `ONSHAPE_MCP_AUTH__ACCESS_KEY` and `ONSHAPE_MCP_AUTH__SECRET_KEY`.
- **MKCAD is effectively unmaintained.** It was superseded by **FRCDesignLib** and its inserter, **FRCDesignApp**, a public App Store app (so not metered) with MIT source at github.com/frcdesign/FRCDesignApp. Library parts are mostly configurable Part Studios. Configurations are passed as `id=value;id=value`.
- No MCP server has a tool for "insert a premade custom feature". FeatureScript itself can `import` another document's Feature Studio or Part Studio and call or instance it, which avoids the API entirely.

**Chosen approach (C, Hybrid):** robot geometry lives as FeatureScript source in this repo, which is free to iterate. The agent pushes and verifies it through Claude in Chrome on cad.onshape.com, which is also free. COTS parts are instanced in code from FRCDesignLib Part Studios, and assembly-only COTS go through the FRCDesignApp panel. Both MCP servers stay connected behind a per-session budget hook, for precise jobs such as reading IDs and creating mates.

Approaches considered:
- **A. API-only** (MCP servers plus recipes). Most precise, but about one agent-day per year on 2,500 calls, so it needs bought calls or a bigger plan.
- **B. Browser-only.** Zero quota, but brittle wherever it has to pick faces or edges in the 3D viewport, such as sketch planes and mates.
- **C. Hybrid (picked).** It takes precision from code and zero cost from the browser, and keeps the API for the few things that need it.

**Goals:** agent-authored, version-controlled robot geometry; premade FeatureScripts usable from code and from the UI; FRCDesignLib COTS insertion; visual self-checks; API use that is visible and capped.
**Non-goals:** a custom MCP server (only if the spike shows the browser loop is unworkable); a full API-driven assembly workflow; MKCAD-specific tooling.
**User decisions:**
- **Only the agent edits the robot document's agent-owned Feature Studios.** Any hand modelling happens in separate documents, so full-replace pushes are safe and no pull-back step is needed.
- **The existing API keys stay.** `.env` is untracked from now on but not rotated, and history is not rewritten. Residual risk: anyone later given repo access can read the keys from history, and their calls would count against the 2,500 quota.

**Anti-goals:** silently burning the yearly API quota; Onshape state drifting from the repo `.fs` source; calling REST from the browser session (session cookies, page `fetch`) to dodge metering. That would circumvent Onshape's limits and is out.

## Implementation plan

### Step 0: Feasibility spike (throwaway, about 1 hour; gates everything below)
Prove these five in a scratch Onshape document before building the rest. Record the results in the design doc.
1. Claude in Chrome can replace a Feature Studio's contents (`pbcopy < file.fs`, then focus the editor, Cmd+A, Cmd+V), commit, and read compile errors from the page.
2. A Feature Studio can `import` a public FRCDesignLib Part Studio and place it with `newInstantiator` / `addInstance(..., {configuration, transform})` / `instantiate`.
3. A Feature Studio can `import` a public premade custom feature and call it as a function.
4. The FRCDesignApp right-panel iframe can be operated from Claude in Chrome (search, click, insert).
5. `onshape-mcp` starts from Claude Code with API keys, and one `onshape_screenshot` call shows up as about 1 call on `https://cad.onshape.com/user/developer`.

Fallbacks (my calls):
- **(1) fails:** push with the official FS MCP `put_featurescript` (about 3 calls per push).
- **(2) or (3) fail:** use browser UI inserts and the Custom Features dialog.
- **(4) fails:** insert assembly-only COTS with one `createInstance` `onshape_api_call` each (budgeted).
- **(5) fails:** replace the `onshape-api` server with hedless/onshape-mcp (Python, API keys, with built-in `add_assembly_instance` and mate tools), launched by the same wrapper script.

### Step 1: Prerequisites (user actions; agent provides instructions)
- Onshape: My account → Preferences → enable **Onshape Labs**. Then App Store → subscribe to **FeatureScript MCP Server** and **FRCDesignApp**.
- API keys already exist in the local `.env`. Keep them, but stop tracking the file: run `git rm --cached .env` and add a `.gitignore` (Step 3). The file stays on disk.
- Install or enable the Claude in Chrome extension, then start sessions with `claude --chrome`, or `/chrome`. Allow cad.onshape.com.
- Create the robot Onshape document. Its did and wid go into the registry (Step 3).

### Step 2: MCP connection: `.mcp.json` (project scope, committed)
```json
{
  "mcpServers": {
    "onshape-featurescript": { "type": "http", "url": "https://fs-mcp.labs.onshape.app/mcp" },
    "onshape-api": { "command": "sh", "args": ["scripts/onshape-mcp.sh"] }
  }
}
```
Claude Code doesn't load `.env` for `.mcp.json` expansion, so a launcher, `scripts/onshape-mcp.sh`, maps the user's existing variable names:
```sh
#!/bin/sh
set -eu
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
set -a; . "$ROOT/.env"; set +a
export ONSHAPE_MCP_AUTH__METHOD=basic
export ONSHAPE_MCP_AUTH__ACCESS_KEY="$ONSHAPE_PUBLIC_API_KEY"
export ONSHAPE_MCP_AUTH__SECRET_KEY="$ONSHAPE_SECRET_API_KEY"
exec npx --yes onshape-mcp@0.5.3
```
Spike item 5 confirms that Claude Code launches project stdio servers with the repo root as the working directory. If it doesn't, the `.mcp.json` entry uses an absolute path instead. After that, run `/mcp` to complete the Onshape OAuth sign-in for `onshape-featurescript`. The version is pinned because altendky's server is "early development".

### Step 3: Repo layout
```
CLAUDE.md                         # operating rules (below)
.mcp.json
.claude/settings.json             # PreToolUse budget hook + permissions
.claude/skills/onshape-cad/SKILL.md
.claude/skills/onshape-cad/references/{push-loop,cots,premade-features,api-recipes}.md
onshape/registry.json             # robot doc: did, wid; element ids by name (Feature Studios, Part Studios, Assembly)
onshape/catalog/cots.json         # FRCDesignLib entries: name → did, vid, eid, partId?, config param ids/values, isAssembly
onshape/catalog/features.json     # premade FS: name → did, vid, eid, exported symbol, params (name, type, units)
onshape/featurescript/<subsystem>.fs   # source of truth, one Feature Studio per subsystem
scripts/onshape-mcp.sh            # launcher: loads .env, maps key names, runs onshape-mcp@0.5.3
scripts/onshape_budget.py         # hook (stdlib only; system python3 is 3.9)
scripts/test_onshape_budget.py
docs/superpowers/specs/2026-12-11-onshape-agent-design.md   # this design, committed
.gitignore                        # .env*, .claude/onshape-budget.local.json, screenshots/
```
After approval, the order is: (1) write this design to the spec path and commit it together with `git rm --cached .env` and the `.gitignore`; (2) invoke superpowers:writing-plans to turn Steps 0–6 into an implementation plan; (3) start with the Step 0 spike.
The catalogs fill in lazily. When a part or feature is first needed, the agent finds its IDs in the browser (free: the IDs are in URLs and the Versions panel) and records them.

### Step 4: API budget hook: `scripts/onshape_budget.py`
- A PreToolUse hook on matcher `mcp__onshape-featurescript__.*|mcp__onshape-api__.*`. It reads the hook JSON from stdin (`tool_name`, `session_id`).
- It keeps a cost table of estimated REST calls per tool. FS MCP values come from the forum measurements, with unknown FS MCP tools at 10. For altendky: `onshape_api_call` 1, `onshape_screenshot` 1, `onshape_api_search/explain/schema` 0 (local spec), auth tools 1.
- The ledger lives in `.claude/onshape-budget.local.json` (gitignored), with fields `{year, year_est, reconciled_actual, sessions:{id:est}}`.
- Caps: 60 estimated calls per session and 2,000 per year (500 held back). Over either cap, the hook emits `hookSpecificOutput.permissionDecision: "ask"` with the running totals, so the user approves each further call. It never hard-blocks.
- It writes a one-line status to stderr after every Onshape tool call so usage stays visible.
- The skill's session start and end steps read the true usage from `https://cad.onshape.com/user/developer` in the browser (free) and store it as `reconciled_actual`.

### Step 5: Skill: `.claude/skills/onshape-cad`
- **push-loop.md:** edit `onshape/featurescript/<x>.fs` → `pbcopy` → Feature Studio tab (URL from the registry) → paste → commit → read errors → open the Part Studio → check for red features → screenshot isometric, front and top (free) → `git commit` the `.fs` once it regenerates cleanly. The Feature Studio is never hand-edited without syncing back to the repo.
- **cots.md:** for Part Studio COTS, use an `import` plus `addInstance` in the subsystem FeatureScript, with the config from `cots.json`. For assembly-only COTS, use the FRCDesignApp panel insert via the browser, then one fastened mate to a mate connector that the FeatureScript emits (`opMateConnector`), created through `onshape_api_call` (Assembly features, `BTMMate-64` with `mateType FASTENED`; about 2–4 calls).
- **premade-features.md:** the preferred route is to `import` the public Feature Studio and call its exported feature from our code. The exported symbol and parameters are read from the public source in the browser. The alternative, for one-off use, is the Custom Features dialog in the Part Studio via the browser.
- **api-recipes.md:** budgeted `onshape_api_call` recipes, each with its call cost: get feature list (to copy custom-feature namespace and params), createInstance with `documentId/versionId/elementId/configuration`, mate connector and mate bodies, and configuration encoding.

### Step 6: `CLAUDE.md` (short operating rules)
Browser first, API last. State the estimated call cost before any Onshape MCP call, and never call Onshape MCP tools in a loop. Read `onshape/registry.json` and the catalogs before searching. Repo `.fs` files are the source of truth. Build the robot in subsystem Part Studios positioned in robot coordinates (a master-skeleton style), so the top-level assembly mostly needs whole-Part-Studio inserts plus a fasten, and mates only for moving mechanisms.

## Verification
1. **Unit tests:** run `python3 -m unittest scripts/test_onshape_budget.py`. It covers allow under the cap, ask over the session and year caps, ledger increments, an unknown tool getting the default cost, and a malformed stdin failing open with a warning.
2. **Connections and secrets:** `git ls-files` no longer lists `.env`, and `git check-ignore .env` matches. `claude mcp list` shows both servers connected. `/mcp` shows the FS MCP authorized. One `onshape_auth_status` call succeeds.
3. **Hook live:** one cheap `onshape-api` call prints a budget line and increments the ledger. The Developer page delta matches within ±2.
4. **End-to-end acceptance:** prompt something like "Create a drivetrain frame from 2x1 box tube, 27×27 in outer, with four swerve module mounting points, and place a FRCDesignLib Kraken X60 at each corner." Pass means all of the following:
   - the `.fs` file is committed
   - the Part Studio regenerates with no errors
   - four configured motor instances are present
   - isometric, front and top screenshots are saved
   - the ledger shows ≤ 30 estimated API calls, confirmed on the Developer page
5. **Premade feature:** one catalogued public FeatureScript is called from repo code and regenerates cleanly.

## Revision 1 (2026-12-11): Playwright instead of Claude in Chrome; Qwen helper; supervised use

This revision replaces every mention of Claude in Chrome above.

- **Browser:** one dedicated Chrome window, launched by `scripts/onshape-browser.sh` with its own profile (`~/.ri24h-onshape-chrome`) and remote debugging on `127.0.0.1:9222`. The user's personal Chrome profile is never used. (Chrome doesn't allow remote debugging on the default profile anyway.) Everything browser-side attaches to that window:
  - **`scripts/onshape_push.mjs`** (Playwright, `playwright@1.66.0`) runs the repeatable push loop in one command: paste a `.fs` file into a Feature Studio, commit, read errors, and take screenshots. It prints a JSON result. It's built after the spike confirms the editor steps.
  - **Playwright MCP** (`@playwright/mcp@0.0.87 --cdp-endpoint http://127.0.0.1:9222`) handles one-off exploration: finding library parts, the FRCDesignApp panel, and the Custom Features dialog. It works from the page's accessibility tree rather than screen coordinates.
- **Login:** `scripts/onshape_login.mjs` signs the dedicated window into Onshape using `ONSHAPE_EMAIL` and `ONSHAPE_PASSWORD` from the gitignored `.env`. It only types them into a page whose host is `cad.onshape.com` (or Onshape's sign-in host) and never prints them. The session then persists in the profile. If the account uses SSO or 2FA, the user signs in once by hand in that window instead.
- **Supervised use only (Onshape Terms of Use §4.2.9 forbids "automated means to access the Service"):**
  - The only direct guidance is a 2020 forum reply from an Onshape moderator approving automation of your own model. We treat browser automation as a grey area and keep it light: a headed, visible window; low frequency; acting only on the user's own documents.
  - No scraping of public documents beyond looking up the parts and features being used.
  - No headless or unattended bulk runs.
  - No REST calls from the browser session.
- **Qwen helper:** `scripts/qwen.py` calls the user's OpenAI-compatible endpoint, which has no usage cost:
  - Base URL `http://mw1max.tailb804be.ts.net:8787/v1`; model `Qwen 3.8` (or `Qwen 3.8-LP`); key `DERBY_API_KEY` from `.env`.
  - At most **2 concurrent requests**, enforced with file locks.
  - Use it for high-volume, low-judgment work: building catalog entries, extracting premade-feature parameters, and a first-pass check of screenshots.
  - FeatureScript authoring stays with Claude.
- **Spike changes:** spike checks 1–4 run with Playwright against the dedicated window instead of Claude in Chrome. The prerequisites no longer include installing a Chrome extension.

## Spike results (2026-12-11)

All five checks passed in the scratch document `ri24h-spike` (personal "Owned by me" space). No fallbacks are in force.

| Check | Result | API calls |
|---|---|---|
| 1. Push a Feature Studio from the repo and read errors | PASS | 0 |
| 2. Import a FRCDesignLib Part Studio and instance it in code | PASS (Kraken X60) | 0 |
| 3. Import a public premade feature and call it from code | PASS (Primitive) | 1 (optional, see below) |
| 4. Insert through the FRCDesignApp panel | PASS (Kraken X60 into an Assembly) | 0 |
| 5. `onshape-api` stdio server; measured cost | PASS: `onshape_screenshot` = 1, `onshape_api_call` = 1 | 2 |

The Developer page went 152 → 154 for the two metered calls, and the ledger matched it exactly.

**Account.** Sign-in shows an account chooser. `onshape_login.mjs` picks "My Account" (cad.onshape.com) over the team enterprise, because the API keys and all agent documents belong to the personal account. The personal allocation is the one in use. The "Robotics Team 469" allocation (2,500/yr) is untouched and available if the user decides to spend it.

### FeatureScript formats (verbatim)

- **Header**, as generated by a new Feature Studio:
  ```
  FeatureScript 3132;
  import(path : "onshape/std/common.fs", version : "3132.0");
  ```
- **Imports from another document** use the same form for a Part Studio and a Feature Studio. The path is `<did>/<vid>/<eid>` and the version is the element's *microversion*:
  ```
  Kraken::import(path : "15710549e439233462c28b22/d30a4e26d86f871b72651e91/1dc57d78f0c1662b9387c89f", version : "93f98811d4bb92ae23b8a78a");
  Primitive::import(path : "9cffa92db8b62219498f89af/9e8d47e3cbc6491d8e85582c/0b6d82737663bae0da0618d3", version : "d51b836621b88ea402bba068");
  ```
  - The Feature Studio **Import dialog** writes these lines for free: Search tools → "Import" → Other documents → search or paste the URL → pick the element.
  - The namespace of a placed custom feature (from `getPartStudioFeatures`) encodes the same IDs: `d<did>::v<vid>::e<eid>::m<microversion>`.
- **Instancing a COTS Part Studio:**
  ```
  const inst = newInstantiator(id + "cots");
  addInstance(inst, Kraken::build, { "transform" : transform(vector(3, 0, 0) * inch) });   // optional "configuration" : {...}
  instantiate(context, inst);
  ```
- **Calling a premade feature:**
  - Use `Primitive::primitive(context, id + "prim", definition)`.
  - **Pass every precondition parameter.** Defaults from the annotations are not filled in for a direct call.
  - Enums the module defines need its namespace: `Primitive::PrimitiveShape.CYLINDER` and `Primitive::StartOffsetType.BLIND`. Std enums such as `BoundingType` and `NewBodyOperationType` don't.
  - Query parameters take queries made in code, such as `qCreatedBy(id + "primLoc", EntityType.VERTEX)` for a sketch point, or `qNothing()`.

### Push loop: `scripts/onshape_push.mjs` (browser only, 0 API calls)

```
node scripts/onshape_push.mjs --file <fs> --url <featureStudioUrl> [--partstudio <url>] [--shots <dir>]
→ {"ok": bool, "errors": [str], "screenshots": [path]}; exit 0 ok, 2 errors, 1 bad arguments
```

1. It sets the editor text with Ace's API: `ace.edit(document.querySelector(".ace_editor")).setValue(text, -1)`. It doesn't use the clipboard, so there's no auto-indent or auto-close.
2. It clicks the text "Commit" and waits about 6 s.
3. It reads **compile errors** from the notices pane. The pane opens with `.notice-pane-toggle-button`. Each notice is a `table.feature-script-notice-table`:
   - the icon cell holds `fs-notice-error`, `fs-notice-warning` or `fs-notice-info`
   - row 1 is the message
   - row 2 is `line:col element`
   - notices under `.notices-out-of-date` are stale and are ignored
4. With `--partstudio`, it reads **runtime errors** from the Part Studio feature-list tooltips: `.os-list-item-label[data-bs-original-title]` containing `did not regenerate properly: <msg>`.
   - **Runtime errors don't appear in the Feature Studio gutter.** The notices pane's "Result: Regeneration complete" line shows even when a feature failed, so it is not a pass signal.
5. With `--shots`, it takes iso, front and top views: Shift+7, Shift+1 and Shift+5, then `f` to fit, then two wheel notches out.
   - Known limit: Onshape's fit can clip geometry far from the origin in front and top views.
   - When the framing matters, `onshape_screenshot` gives an exact auto-fit render for 1 call.

### Other UI procedures (all free)

- **Add a feature to a Part Studio:** "Search tools…" → type the feature name → click the result → `.feature-dialog .button-ok`.
- **Find a library part's source IDs:** right-click an inserted instance or custom feature → "Open linked document". The tab URL gives `/documents/<did>/v/<vid>/e/<eid>`. Right-click needs real mouse coordinates, because an icon overlays the label.
- **FRCDesignApp panel** (iframe from `app.frcdesign.org`, opened from the right-hand panel):
  - It has a library switcher: FRCDesignLib, **MKCad (Deprecated, still insertable)**, ConfigLib (FTC), **FeatureScripts**, Version Manager and Auto Assembly.
  - To insert a part: search → click the row → the config dialog → "Insert".
  - FeatureScripts → "Add" puts a curated feature into the Part Studio toolbar. "View options" → "View code" links to its source.
- **New document:** documents home → "Owned by me" → Create. The dialog otherwise defaults to the team space.

### Catalog seeds

- **Kraken X60** (FRCDesignLib):
  - Part Studio "Kraken X60 Part Studio" in "Motor & Servos Parts": did `15710549e439233462c28b22`, V90 vid `d30a4e26d86f871b72651e91`, eid `1dc57d78f0c1662b9387c89f`, microversion `93f98811d4bb92ae23b8a78a`.
  - The Assembly wrapper is in "Motors & Servos": did `1e490f667f2060acc06d66b0`, vid `10c0d00e492c5231f90f1b24`, eid `f000b0eb12c83199847430dc`.
  - Panel config parameters: `List_XdfqJYPEo77Non` (Back Cap Type), `Simplified_Model`, `List_UJv4xof9ltWjt1` (Vendor).
- **Premade features:**
  - FRCDesignApp's curated "FeatureScripts" list is built from `github.com/robot-education/robot-code` → `featurescripts/released/*`. It covers Robot lighten, Quick rib, Robot frame, spacer, shaft, nut strip, bearing hat, gear, print adapter, spline profile, belt, pulley, belt tuner, Multi extrude and Multi revolve, Primitive, Assembly mirror, Robot dogbone fillet and Robot grid.
  - **Primitive** was chosen for the spike because it is the simplest feature on that list. It is widely used through FRCDesignApp and needs no selected geometry beyond a point. Robot frame is the obvious next one, for frame tube.
  - Getting the full parameter list cost one `getPartStudioFeatures` call, after adding the feature once through the UI. The free alternative is reading the source.
