---
name: onshape-cad
description: Use for any Onshape work in this repo - FRC robot CAD, FeatureScript (writing, pushing, debugging), Part Studios and Assemblies, COTS parts (FRCDesignLib, FRCDesignApp, MKCAD), premade/custom features, Onshape screenshots, or the Onshape API budget.
---

# Onshape CAD for FRC robots

This repo is a workspace for many robot designs. Each one is its own Onshape document in the "Claude FRC Robots" folder, and its FeatureScript lives in `onshape/featurescript/<robot>/`, pushed to Onshape through the dedicated browser. The browser costs no API calls. The MCP servers spend a yearly allocation of 2,500 calls, so treat every call like money.

## Session start

1. `sh scripts/onshape-browser.sh` starts the dedicated Chrome, or prints `already running`.
2. `node scripts/onshape_login.mjs` should print `signed-in` or `already-signed-in`.
   - On `needs-credentials`, ask the user to add `ONSHAPE_USER` and `ONSHAPE_PASSWORD` to `.env`.
   - On `needs-human`, ask the user to sign in once in that window.
3. Open https://cad.onshape.com/user/developer in the browser. Read the first usage cell, `N / 2,500`, then run `python3 scripts/onshape_budget.py reconcile N`.
4. Read `onshape/registry.json` and `onshape/catalog/*.json`. The registry holds the folder, every robot under `robots.<key>` with its `status`, and the `scratch` document, each with document and element IDs. The catalogs hold COTS parts and premade features. "Test Robot" (`status: test`) is a sandbox, not a real design.

## Session end

Repeat step 3, so the ledger matches Onshape. Commit any changed `.fs` files and catalogs, and tell the user how many calls the session used.

## Task → route → cost

| Task | Route | API calls |
|---|---|---|
| Start a new robot design | Browser: open the "Claude FRC Robots" folder (URL in the registry), then Create → Document there. The dialog otherwise defaults to the team space, so check it says "Claude FRC Robots". Add a Feature Studio and a Part Studio per subsystem, then add `robots.<key>` (`status: active`) to the registry and create `onshape/featurescript/<key>/`. `npm test` checks that the registry and the directories agree. | 0 |
| Reference before modelling a mechanism | `uv run scripts/kb.py brief <kind>`, open 2–4 of its images with Read, list them in `onshape/featurescript/<robot>/REFERENCES.md` ([knowledge base](references/knowledge-base.md)) | 0 |
| How do humans build X (dimensions, parts, layout) | `uv run scripts/kb.py search "<question>"` | 0 |
| Study a real robot's CAD (one sweep: BOM, materials, made vs bought, Show code per Part Studio, caveats) | `node scripts/kb_study.mjs --url <version, view-only or private-copy url> --key <team-year>`, answer the printed caveats in `notes.md`, then `kb.py ingest study` (≤ 5 per session; [knowledge base](references/knowledge-base.md)) | 0 (API only for untied custom features, ≤ 5 per study) |
| Model or modify robot geometry | Edit `onshape/featurescript/<robot>/<subsystem>.fs`, then [push loop](references/push-loop.md) | 0 |
| Standard FRC geometry: box tube, pocketed plate, motor bolt pattern, gear, pulleys and belt, chain, label, wire run | Catalogued premade feature: its import line, `node scripts/premade.mjs sync <file>`, then a one-line wrapper call ([premade features](references/premade-features.md)) | 0 |
| Check compile and runtime errors | `onshape_push.mjs` output: notices pane plus Part Studio feature list | 0 |
| Look at the model | `onshape_push.mjs --shots <dir>` (iso, front, top) | 0 |
| Exact auto-fit render | `onshape_screenshot` | 1 per view |
| Any COTS part (wheel, shaft, bearing, pulley, gear, gearbox, motor, spacer, electronics) | Search FRCDesignLib (formerly MKCAD) in the FRCDesignApp panel, then route 1 or 2 below. Never model it ([cots](references/cots.md)) | 0 |
| COTS part that has a Part Studio (most of FRCDesignLib) | `import` + `addInstance` in code ([cots](references/cots.md)) | 0 |
| COTS assembly-only, or a quick insert by hand | FRCDesignApp panel in the browser ([cots](references/cots.md)) | 0 |
| Wire up a new premade feature | `onshape_add_features.mjs`, `onshape_show_code.mjs`, then `premade.mjs harvest` (or `precondition` when the dialog needs a selection) ([premade features](references/premade-features.md)) | 0 (1 with `getPartStudioFeatures` instead) |
| Premade feature, one-off in the UI | FRCDesignApp → FeatureScripts → Add | 0 |
| Find did, vid, eid or microversion | Browser: "Open linked document"; Feature Studio Import dialog | 0 |
| Create a document, element or tab | Browser | 0 |
| Put a Part Studio into an assembly | Browser Insert dialog, or `createInstance` ([api recipes](references/api-recipes.md)) | 0 or 1 |
| Fasten or mate in an assembly | Prefer master-skeleton positioning (no mate). Otherwise the recipe | about 3–5 |
| Text of a runtime error the browser didn't show | `evalFeatureScript` + `getFeatureStatus` | 1 |
| Push when the browser route is broken | FS MCP `put_featurescript` (~3) + `test_featurescript` (~4) | ~7 |
| FeatureScript docs | https://cad.onshape.com/FsDoc/ pages (free); FS MCP `search_featurescript_documentation` | 0 / ~1 |

Before any MCP call, say what it costs. The PreToolUse hook prints `Onshape API budget (est): +c -> session s/60, year y/2000`. Over a cap, it asks the user.

## Rules that bite

- **Teams' CAD varies.** Before trusting a robot study's counts or writing its notes, read [Teams' CAD varies: infer, then ask](references/knowledge-base.md#teams-cad-varies-infer-then-ask). Settle what the CAD shows (hidden state, linked sources, context shots, motor sets) yourself. Ask the owner, in one short batch, only what only they know (what ran, which visible copy was built), and record each answer as a notes-header label.
- **Reference before modelling.** Run `kb.py brief <kind>` and look at its reference images before writing a mechanism's FeatureScript; after each `--shots` push, compare against them and the fit checklist ([knowledge base](references/knowledge-base.md)).
- **Import COTS, never model it.** Every wheel, shaft, bearing, pulley, sprocket, gear, gearbox, motor, spacer and electronic part comes from FRCDesignLib: in code if it has a Part Studio, else into the subsystem's Assembly. A stand-in is named "(placeholder)" and listed in `REFERENCES.md` ([cots](references/cots.md)). Don't pre-index the library.
- **Every part you model gets a material** ([push loop › Materials](references/push-loop.md)). `npm test` checks active robots.
- **Orient stock as the references do.** 2x1 drive rails stand on edge: 2" tall, 1" face up.
- **Premade before hand-written.** Check `onshape/catalog/features.json` before writing geometry. If a premade feature does the job, call its wrapper; hand-write FeatureScript only for what none covers. Never edit a `// BEGIN premade` block: change the catalog and rerun `premade.mjs sync`.
- Only the agent edits agent-owned Feature Studios. A push replaces the whole text.
- Never send REST calls from the browser session to get around metering.
- `onshape-api`'s `onshape_api_search`, `onshape_api_explain`, `onshape_api_schema`, `onshape_list_resources`, `onshape_read_resource` and `onshape_error_lookup` are local and free. Use them before guessing a body.
- Supervised browser use only: one headed window, the user's own documents, no bulk crawling of public documents.
- **Never focus the automation window.** Scripts drive it over CDP while it is minimized or behind other apps; this was verified 2026-12-11 with a full push, regeneration check and screenshots. Don't call `page.bringToFront()`. Playwright MCP was measured on 2026-12-11 with cmux frontmost:

  | Playwright MCP action | Effect on the user's focus |
  |---|---|
  | `browser_tabs` select (window open behind other apps) | **Steals focus:** Chrome becomes the frontmost app |
  | `browser_tabs` select (window minimized) | **Steals focus** and un-minimizes the window |
  | `browser_tabs` new | **Steals focus** |
  | `browser_navigate`, `browser_tabs` close, node scripts without `bringToFront` | No change |

  So, in MCP, stay on the current tab and move between elements with `browser_navigate`. In node scripts, use any `context.pages()` entry directly, because pages need no selecting.
- New documents go in the "Claude FRC Robots" folder under "Owned by me", never loose in "Owned by me" and never in the team space "Robotics Team 469", which is where the create dialog defaults.
- The team's API allocation (Robotics Team 469, 2,500/yr) is untouched. Spend it only if the user says so.

## References

- [references/push-loop.md](references/push-loop.md): push, error reading, screenshots, FeatureScript header and imports
- [references/cots.md](references/cots.md): COTS parts in code, the FRCDesignApp panel, fasten recipe
- [references/premade-features.md](references/premade-features.md): which premade feature for which job, the generated wrappers, and adding a new feature
- [references/api-recipes.md](references/api-recipes.md): budgeted `onshape_api_call` recipes with costs
