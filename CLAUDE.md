# ri24h2026: agent-assisted FRC robot CAD in Onshape

Load the `onshape-cad` skill before any Onshape work (documents, FeatureScript, COTS parts, FRCDesignLib/MKCAD, screenshots).

- **Browser first, API last.** The dedicated Chrome (`sh scripts/onshape-browser.sh`, then `node scripts/onshape_login.mjs`) and public App Store apps such as FRCDesignApp cost no API calls. Every `onshape-featurescript` and `onshape-api` MCP call spends the yearly allocation (2,500 calls on the EDU plan; the `onshape-featurescript` server needs about 3–13 per call).
- State the estimated call cost before any Onshape MCP call. Never call Onshape MCP tools in a loop.
- Budget: run `python3 scripts/onshape_budget.py status` to see it. At session start and end, read the real usage from https://cad.onshape.com/user/developer in the browser, then run `python3 scripts/onshape_budget.py reconcile <n>`. The hook asks before going over 60 per session or 2,000 per year.
- Never call Onshape REST from the browser session (page `fetch`, session cookies) to avoid metering.
- The `.fs` files in `onshape/featurescript/` are the source of truth. Push them with `node scripts/onshape_push.mjs` and commit each one once it regenerates cleanly. Never hand-edit an agent-owned Feature Studio in Onshape.
- Read `onshape/registry.json` and `onshape/catalog/*.json` before searching for documents, parts or features, and add what you find.
- Prefer premade features to hand-written geometry: if `onshape/catalog/features.json` has a feature for the job (box tube, pocketed plate, motor bolt pattern, gears, belts and chain, labels, wiring), import it and call its wrapper (`node scripts/premade.mjs sync <file>`).
- Build each subsystem as a Part Studio positioned in robot coordinates (master skeleton), so the top-level assembly needs only whole-Part-Studio inserts and a fasten. Mates are only for moving mechanisms.
- Browser automation is supervised only: one headed window, light use, the user's own documents (Onshape Terms §4.2.9).
- Secrets stay in the gitignored `.env`. Never print or commit them.
- Hand bulk, low-judgment work (catalog entries, parameter extraction, a first pass over screenshots) to Qwen: `python3 scripts/qwen.py`, at most 2 at once. Write FeatureScript yourself.
- Tests: `npm test`. Work on a branch and don't push unless asked.
