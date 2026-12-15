# FRC CAD reference knowledge base

A local, searchable index of how humans actually CAD FRC robots. Use it so the geometry fits and looks like a real robot: niche dimensions, which COTS parts teams use, how mechanisms sit in the frame, and above all reference images.

Era matters. Methods changed around 2022–23 (swerve, Krakens, top-down Onshape layouts), so searches default to `modern` (2023 and later) plus `transition` (2022). Curated facts and patterns count in every era.

## Setup

- `npm run kb:up` starts Postgres 17 + pgvector (Docker under colima, 127.0.0.1:5433).
- `uv run scripts/kb.py init` creates the schema (idempotent); `stats` shows the counts.
- `uv run scripts/kb.py rebuild` drops everything and re-ingests from `kb/raw/` plus the committed files.
- `dump` writes a `pg_dump` to `kb/backups/` (gitignored).
- Models run on mw1max, never on this Mac: embeddings `qwen3-embedding:4b` (:9444), rerank `Qwen3-Reranker-0.6B` (:9445), captions Qwen vision via `scripts/qwen.py` (Derby :8787). If mw1max is down, search falls back to full-text and says so; `kb.py embed` backfills vectors later.

## Using it while designing

1. **Before modelling a mechanism:** `uv run scripts/kb.py brief <kind>`. Kinds: swerve, tank, elevator, arm-pivot, wrist, telescope, intake-ground, intake-funnel, shooter, hood, turret, indexer, end-effector, climber, dumper, bumper, electronics.
2. **Look:** open 2–4 of the brief's reference images with Read. Look at proportions, where the mechanism sits relative to the frame and bumpers, and how its parts are held: bearings, spacers, belt paths, motor mounts.
3. **Record:** list the references you chose in `onshape/featurescript/<robot>/REFERENCES.md` (robot, image path, what you took from it).
4. **After each `onshape_push.mjs --shots` push:** compare the shots with the references and the brief's fit checklist, and note any deviations in `REFERENCES.md`.

Ad-hoc questions:

- `uv run scripts/kb.py search "cascade elevator rigging"`, with options `--kind`, `--era modern|all`, `--source study,chiefdelphi,frcdesign,youtube,spectrum,curated`, `--images`, `--json`.
- `uv run scripts/kb.py robot 4946 2026`
- `uv run scripts/kb.py images --kind turret --view iso`

Hits include absolute image paths; open them with Read.

## Sources and their rules

- **Spectrum 3847 CAD collection:** about 1,000 robots with CAD links.
- **frcdesign.org:** text, images and the recommended FeatureScripts. It has no license, so the clone stays in gitignored `kb/raw/` and nothing from it is committed.
- **Chief Delphi:** only the threads in `kb/sources/chiefdelphi-threads.json`, fetched at least 10 s apart with a generic User-Agent. No `/search` and no category crawling; for private reference only. To add threads, edit the list (`kb.py cd-candidates` suggests some) and run `kb.py ingest chiefdelphi`.
- **YouTube talks:** `kb/sources/videos.json` (transcripts plus captioned slides).
- **Browser robot studies.** They cost 0 API calls. Every team's CAD follows its own conventions: see [Teams' CAD varies](#teams-cad-varies-infer-then-ask) before writing the notes.
  - Run `node scripts/kb_study.mjs --url <url> --key <team-year[-suffix]>`. Then write `kb/studies/<key>/notes.md` and run `kb.py ingest study <key>`.
  - **Read the team's own write-up before the notes.** Find its Chief Delphi release or reveal thread with a web search (not CD's `/search`), add it to `chiefdelphi-threads.json`, run `kb.py ingest chiefdelphi`, and read its posts and tech book in the KB. A binder linked off Chief Delphi (a Google Drive PDF, a team site) goes in the thread's `binders` list, and the ingest downloads it like a PDF in a post (5940-2025, 2026-12-13). Ingest reads only the original poster's posts on the first page (20 posts), so read the team's answers further down with `kb.py search` or the thread itself. Binders made of images (5460-2025's published Google Doc) have no text to ingest. 1987's tech book corrected two BOM readings: which motor drove the dye rotor, and where the cycloidal was. Teams' names for mechanisms can be type names ("dye rotor"), so search the KB for them, and give one type the same `type` param across robots.
  - **Limits:** at most 5 robots per session, one run each, never in a loop. Pick exemplars from `kb/sources/exemplars.json`, or a robot a current design needs.
  - **Never study someone else's live editable workspace.** The study hides and shows instances and adds BOM columns, and in a `/w/` those changes persist for its owners. It would undo the hiding an owner did to mark what is on the robot. The script refuses. View-only link shares are fine: their column changes are local. Our own documents (any `did` in `onshape/registry.json`) are allowed, so a design of ours can be swept the same way.
  - **Study a private copy when a version or view can't show the BOM columns** (versions refuse new columns, and public views have no BOM). Use hamburger menu → "Copy workspace…" (public documents: "Make a copy to edit"), go to Owned by me → Claude FRC Robots → "Copy here", and name the copy "STUDY COPY … (delete after study)". Then run:

    ```
    node scripts/kb_study.mjs --url <copy /w/ url> --key <key> --copy-of <original url> [--hidden-off-robot]
    ```

    study.json records the original as `url` and the copy as `studiedFrom`. Move the copy to the trash afterwards. For a team workspace whose owner marked the as-built robot by hiding instances, first create a version there (with the owner's say-so), copy, and pass the version as `--copy-of` (469-2026, 2026-12-11: version "As-built view (study)").
  - **`--hidden-off-robot`:** hidden top-level instances are not on the robot. They get no isolated shots, and their BOM rows are marked `offRobot` and left out of `sourcing`.
  - **BOM column quirks (2026-12-11):** after a pick, the Add column dropdown stays open and Escape doesn't close it, so the script opens it only when it is closed. A new column can take several seconds to appear in the header.
  - **After a rule improves,** `node scripts/kb_reclassify.mjs <key>` reruns `finishStudy` (scripts/lib/study.mjs) on the saved study. It recomputes everything derived: `source`, `offRobot` (hidden with `--hidden-off-robot`, plus instances the notes header labels `excluded` or `superseded`; a key written as a BOM path, "SHT0000 › SHT1000 Shooter", leaves out a subassembly at any depth, for the owner's answers about old versions kept inside a visible subassembly), pieces, families, processes, origins, the summaries and the caveats. It needs no browser; re-ingest afterwards.
  - **One sweep (study.json version 3, 2026-12-11).** The user's goal: "an updated robot study ability that catches more caveats in one sweep", because many more robots are coming. One run captures:
    - **Instances**, with their state (suppressed, hidden, rigid) and their tree badges: "Subassembly contains mate error", "Versioned … from other document" (so `linked`), "Has degrees of freedom", in-context references, and an error overlay. For linked instances it also records the linked document's URL at its version (`linkedUrl`), read by stubbing `window.open` behind "Open linked document", so no tab opens.
    - **One level of nested instances** (`nestedInstances`): each visible top-level subassembly is expanded in the tree, read and collapsed. With `--hidden-off-robot`, a child hidden inside a visible subassembly is left out of the counts too. Owners hide old versions there, not only at the top level: in 469 the user had already hidden the old shooter, the old indexer and a post-Troy camera mount inside SHT0000, plus a second turret copy inside SHT4000_V2. The caveats "hidden inside a subassembly" and "hidden at top level, shown inside" catch the rest.
      - **Reading the tree.** It is virtualised: about 45 rows exist at a time, and one expanded subassembly pushes later top-level rows out (469's SHT4000_V2 has 140+ children). So both the parent scan and each child list are scrolled reads.
        - Row `data-id`s are instance paths, with a child written `parentId.childId`, so children are found by id prefix.
        - A row is scrolled into view before its expander gets the event sequence.
        - Each parent's open state is read fresh: expansion persists between visits, and an open row is read as it is, then left open.
      - **Linked sources of repeated subassemblies.** A subassembly found under two parents, or also at the top level, gets its `linkedUrl` (at most 12). The same document element in every copy means one part inserted twice; versions may differ (469's SHT2000 Turret, the user, 2026-12-12). Different elements mean different designs under one name: 469's INT_1000 inside the old INT0000 links to the old intake document.
    - **Whole-robot shots, twice.** `main-*` are zoom-to-fit. `robot-*` are framed on the drivetrain (`pickChassisInstance`: Zoom to selection, then five wheel steps out; a positive wheel delta zooms out in Onshape), because a camera's field-of-view body can be many times the robot (469's intake Limelight). Read `main-*` for geometry far outside the robot, such as a stray plate floating below 469's frame.
    - **The structured BOM** with Name, Material and, when offered, Mass and Appearance (an empty assembly's BOM offers no Appearance). `bomColumnsOffered` records the Add-column list. The dropdown stays open after use and blocks the next menu, so the script closes it with its own button. "Expand all" can take well over 3 s with Mass and Appearance on a big robot (469: 976 rows); the script waits up to 60 s for a child row, and the caveat "BOM not expanded" catches a BOM that stayed top-level.
    - **Isolated shots** of each top-level instance. **Context shots** (`context-*`) of loose parts and generic names ("Part 3 <2>"), highlighted where they sit, close up and from the top, so the notes can say what they do.
    - **Fix-up runs.** When one step failed, `--only bom` re-reads instances and the BOM, `--only nested` re-reads instances and the nested tree with its linked sources, `--only robot` re-takes the framed `robot-*` shots, `--only shots` re-takes those and the isolated shots (a wrapper's children too), `--only features` re-reads the feature and part lists of saved Part Studios whose list came back empty, and `--only code` re-reads Show code that failed or has features with no call (parsed before 2026-12-14, when a call that follows other feature blocks inside its own was missed: 3005-2025-block wraps them in `if (true)`). Each merges into the saved `study.json` and keeps the rest, so a bug costs one short run, not a full restudy.
    - **Sign in first.** A lapsed Onshape session still opens public and link-shared documents, with a reduced UI: the tab menu has no Show code, Properties or Applications (3005-2025-block, 2026-12-14). The study checks the session before it starts and refuses signed out; run `node scripts/onshape_login.mjs`.
    - **Browser waits in a background window.** The automation window sits behind other apps, where `requestAnimationFrame` doesn't fire. So in-page polling (`page.waitForFunction`, rAF or throttled timers) stalls and only times out (3005, 2026-12-12). The script polls from Node instead (`waitUntil`). A Part Studio's feature list renders seconds after the page, and again after Show code reloads it, and "Parts (0)" can show before the studio regenerates: `featureListOf` waits until the list holds a parts folder and stops growing. The feature tree and the parts list are separate panes, each virtualised to about 45 rows, so each is scrolled and read on its own. The caveat "feature list incomplete" names lists that are still empty or whose part count differs from "Parts (n)".
    - **Feature folders hide features.** Teams file features in folders ("Top & Bottom Panels (8)"; 3005 files all of them), and the UI list shows only the folder. Matching therefore also uses the feature names from Show code, and `match.folders` records the folders.
    - **Feature lists and Show code** for every Part Studio in the document and, within the caps, in each linked team document (`--max-code`, default 40 studios; `--max-linked`, default 12 documents; `--max-per-linked`, default 6 studios in each). Show code works in versions once the Part Studio is the active tab (`scripts/lib/showcode.mjs`). A view-only link share does not open the documents it links to (4946, 2026-12-11): those are recorded in `linkedDocs` as not readable.
  - **Made vs bought tags** (`classifySource` in `scripts/lib/study.mjs`, a heuristic to confirm against the shots):
    - **COTS:** vendor numbers in Part number or Name (WCP-, REV-, am-, TTB-, 217-, CTRE, McMaster), COTS words (bearing, pulley, Kraken, BHCS, regulator…), file-style STEP names, and anything inside a COTS assembly.
    - **Team:** "custom", "3D printed" and team-coded names ("3A35: …"), and other named rows.
    - **Unknown:** blank rows.

    Version views refuse new BOM columns (so study a private copy); then `sourcing.materialColumn` is false.
  - **What finishStudy derives** (`scripts/lib/study_insights.mjs`; `kb_reclassify.mjs` reruns it):
    - `pieces` per row: quantity times every parent's. A structured BOM gives quantities per parent (a MAXSwerve module row of 2 lists 1 NEO), so plain sums undercount. All totals use pieces.
    - `family` (material families: "Aluminum - 6061" and "6061-T6" are one), and for team parts `process` (printed, bent sheet, router-cut plate, cut tube, turned, soft goods, machined, unknown) and `stock` (tube size, wall and length, round-tube OD, plate thickness from names). For bought parts, `origin`: vendor-number, mcmaster, onshape-standard, generated (belts, chain and custom pulleys made by a FeatureScript), vendor-step or other.
    - `ecad`: rows that are layers of an exported circuit board (4946's "new_MPM 1": 173 silkscreen, soldermask and pad bodies). They count as one board, not as parts.
    - `duplicates`: team subassemblies in more than one on-robot group, and two versions shown together (469: the SHT2000 Turret under SHT0000 and SHT4000_V2; INT_1000 both top-level and inside INT0000; SHT4000_V2 beside SHT4000 Indexer).
    - `electrics`: motors and cameras by model, per top-level group, each counted once (a motor modelled as an assembly holding itself counts one). `sameMotorSets` pairs subassemblies in different groups with the same motors (three or more, or two plus a shared name code): likely two versions of one mechanism, which hiding top-level instances can't separate (469: SHT0000 › SHT1000 Shooter and SHT1100, 5 Kraken X44 each; INT0000 and INT_1000).
    - `hardware` (fasteners by kind and their share of the pieces), `numbering` (the team's part-code patterns and coverage), `mass` (per subsystem, when the Mass column was read), `appearance` (team parts' colour names per material family, from the swatch RGB: 469 prints dark grey PETG and leaves 6061 at Onshape's light grey).
    - `derives` (2026-12-13, for the High Fidelity Block CAD workflow): which documents the Part Studios *derive* parts from, each with the studios that do. `usage.features[].derivedFrom` holds each Derived feature's source (`did`, `vid`, `eid`), and `usage.extrudeBounds` counts extrude end conditions (`UP_TO_FACE` against `BLIND`), since that workflow builds detail up to the faces of the derived blocks. A Block CAD document isn't an instance of the robot, so `doc` is null for it and the notes name it. Pass `--max-per-linked` high enough to read every studio of a subsystem document.
    - `code[]`: per Part Studio, Show-code `usage` (custom features by library and built-in counts; libraries named from `onshape/catalog/features.json`, same-document Feature Studios by tab, and other Feature Studios by the commonest descriptive feature name across the whole study, because teams rename instances: 3005 renamed Surface Text features "3A09"… after the parts they label; a generic `myFeature` keeps its studio id) and `match`, which ties parts to the features that made them from names. Ties come from same names, belt sizes, generator name signatures (`Tube 1"x1"x23"`, "N Tooth Custom Pulley", "Chain with N links", "Custom Spacer"), one untied part sharing a telling word with a feature ("Belt & Pulley Gen" → "23t pulley hex"), or a studio's only part-making feature. Features that change parts rather than make them (pocketing such as Part Lighten, Fillet All Edges, chamfers, labels, Tube Converter) are listed as `modifiers` and raise no caveat: the shots show which parts are pocketed or rounded.
    - `caveats`: everything the notes must answer: duplicates (a duplicate inside another duplicate folds into it, and traced linked sources say whether the copies are one part inserted twice), two versions shown, loose or generic-named top-level parts, names that suggest unused parts, Part Studios named as old in linked documents (3005's "OLD - 4D: Camera Mount"), CAD errors (with the reason from the instance's tooltip) and broken instances, newer versions (instances pinned to an older version of their document, told apart from subassemblies that only contain such instances), floating and suppressed instances, team parts without material, material spelled several ways, printed parts with no plastic named, Material cells naming no material, team parts with vendor-style names, PCB fragments, a BOM mass over 135 lb without the battery and bumpers (duplicates or off-robot parts still counted; bumpers are found by any ancestor named bumper or BMPnnnn, as with 469's BMP0000 inside the drivetrain), more motors than a power distribution has channels (24), cameras in the CAD (with the owner asked how many ran when there are more than two), possible two versions with the same motors, a BOM that didn't expand, missing columns, linked documents not readable, Part Studios whose code wasn't read, and custom features not tied to parts. The run prints them. Instance caveats skip hidden, suppressed and notes-`excluded` instances.
    - Not automatic: geometry far outside the robot (read `main-*` and `robot-*`). It is usually a part displaced by a failed mate, not a spare (469: an intake plate that belongs across from its twin, below the frame; INT_1000 has a mate error). Reconcile the camera caveat with what the team says ran (469: 14 Limelights in the CAD, of which 3 are a duplicated turret, 1 a top-level copy of a turret mount and 1 the unused intake camera; six ran).
  - **Exact feature → part map, only when names can't settle it** (the user, 2026-12-11: "API only when you cant discern the featurescript from contextual clues/names. Cap it at what seems reasonable"). For a Part Studio whose caveat "custom feature not tied to parts" matters to the study, one `evalFeatureScript` call (recipe in `api-recipes.md`) lists the parts each custom feature made or touched. Cap: **5 calls per study**. Take the studios with the most untied custom features, state the cost first, and record the result in that `code[]` entry as `apiMap`.
  - **`## Feature scripts` and `## Caveats` sections (required from version 3; `npm test` checks them).** Feature scripts: which custom FeatureScripts the team uses, in which Part Studios, and for which parts (from `code[]`). Say which documents or studios weren't readable. Caveats: answer each item of the printed caveats list, as resolved (with how), asked of the owner, or left open. Loose and generic-named parts get a role from their context shots.
  - **`## Made vs bought` section (required for version 2 studies; `npm test` checks it).** Record, for each subassembly:
    - which parts and assemblies the team made and which are imported. Confirm the heuristic tags against the shots: vendor-detailed geometry (motor fins, bearing seals, pulley teeth) and vendor names look imported, while plain pocketed plates and team-numbered parts are made.
    - **Bought means the team didn't design it, wherever the model came from.** 469's Pololu voltage regulators are COTS, imported as vendor STEP files because they aren't in FRCDesignLib (the user, 2026-12-11). A team-numbered part cut from stock (`Tube 1"x1"x23"`) or a "Custom" pulley is made. File-style names (`s18v20x-step-up-step-down-voltage-regulator`) mark vendor STEP imports.
    - which materials the team assigns to its own parts (for example 6061-T6 plates, polycarbonate guards, printed PLA or Nylon), and which team parts carry none.
    - If the view has no BOM or no Material column, write "materials not readable in this view" and estimate from the appearance (translucent polycarbonate, anodised colours, printed-part colours), marking each one *estimate*.
  - **Notes header** (`<!-- kb: {...} -->` at the top of `notes.md`, checked by `npm test`):
    - `mechanisms`: kind (from `MECHANISM_KINDS`), summary and params.
    - `subsystems`: maps a subassembly name to mechanism kinds, for example `{"SHT0000": ["turret", "shooter"]}`, so its shots link to the right mechanism.
    - `role`: `"team-reference"` for a team's own robot that shows how the team works but isn't best practice. It is not marked as an exemplar, and its shots rank after the exemplars and other sources in briefs. The default role is exemplar.
    - `team` and `year`: required for a named key such as `kyle-dumper`. A named design gets its own robot record and never merges into the team's competition robot.
  - **Re-ingesting** after editing notes replaces the notes chunks and drops mechanisms the header no longer lists. Captions come from the cache in `kb/raw/captions.jsonl`; delete an image's line there to re-caption it.
  - **Robot CAD often holds versions that never coexisted** (for example, three shooters on top of each other). In the notes header, label every top-level instance: `"instances": {"SHT0000": "as-built", "SHT1100": "superseded", "CLM0000": "excluded"}`. Valid labels are as-built, superseded, alternative, unknown, excluded and duplicate. Excluded means never on the robot and is ignored entirely; duplicate is a copy of something counted elsewhere (469: the turret's copy of DTN3339, which is fixed to the chassis). Superseded, excluded and duplicate all leave the rows out of the counts, and a key written as a BOM path ("SHT0000 › SHT2000 Turret › DTN3339") reaches inside subassemblies. Whole-robot shots are captioned as overlapping variants when superseded, alternative or excluded instances appear in them (not for unknown ones). Superseded parts are kept out of briefs, and excluded subassemblies get no shots or parts list.
- **Curated (committed, written by Claude):** facts in `kb/curated/facts/*.json`, each with evidence; patterns in `kb/curated/patterns/<kind>.md`, each with a fit checklist. Load them with `kb.py ingest curated`; `npm test` validates them.

## Teams' CAD varies: infer, then ask

No CAD convention is universal. The study's rules were tuned on eleven robots and a block CAD (469, 3005, 4946, 316, 1987, 2910 and 359 by 2026-12-12; 1678, 5940, 5460 and 3005's 2025 pair, then 2026's 9470, 1706, 6800 and 604 by 2026-12-14), and every new team will break some of them. Treat each caveat as a question about *this* team's practice, not as a fact about the robot. For each caveat, decide whether the CAD itself settles it or only the owner knows. In the notes' `## Caveats`, record how each was settled: "resolved from context", "resolved, traced", "resolved, the user" (quoted, with the date) or "open".

**Where teams differ (seen so far):**
- **Naming.**
  - Some use subsystem codes (469: `SHT1101A`, `INT_MK2_1100-C`), some part-number prefixes (3005: `3A09:`).
  - Some number every part in digit groups and put the words in Description (2910: Name `21-01-04`, Description "Inner Frame Rails"), which look like vendor STEP names. Others use a Part number column (1987: `PRT-077`, `ASM-012`), or plain words with no codes at all (359).
  - Stock can sit in Description instead of the name (2910: `4"OD 3.875"ID, 23"L`).
  - Many leave generic "Part N" names: 469's loose gussets and its bumper pieces.
  - Some rename feature instances after parts (3005's Surface Text named "3A09").
  - Codes take many shapes: team-year-kind-number (1678: `1678-25-P-0701`, assemblies `1678-2025-B-0700`), kind letter and number (5940: `P-0201`, `A-0200`, written by a "Parametric Part Numbers" feature), team-season-subsystem-kind (5460: `5460-FRC25-201-D05`, D for detail and A for assembly), team-year-subsystem-material+thickness (9470: `9470-2026-SHO-ALU25-MAIN` is 1/4" aluminium in the shooter; the study reads the thickness code as stock).
  - A name can code the material and contradict the Material column (9470: `…-PETGHF-…` prints set to "3D Printed PLA"). The caveat "material in the name differs" catches it; the name is usually right.
  - The code can sit in Part number while the Name stays descriptive or generic (6800: `VR26P-2044E` on a "Part 1", `VR26P-1136B` on "Battery Bottom Panel"). A team code there beats COTS words in the name. Old seasons' codes mark carried-over parts (6800's frame `VR25A-1100A`).
  - Cut stock can keep the stock's SKU in Part number and the team code in the name (1706: `A-RB-10-001-BACK` with `WCP-1428`). The name's code wins over a vendor SKU. 1706's codes also carry stock length (`RB-XX-A-27.729-TT`, a tube 27.729" long).
  - Some names are jokes, with no code at all (604: "Bart Simpson", "Roman Balcony", "Reverse Pants", "Dyeper").

  Don't infer a role from a name alone. Use where the part sits (context shots), its material, its mass and its neighbours.
- **Old versions.**
  - Some teams keep them in the robot assembly: 469 had an old shooter and an old indexer inside SHT0000, an old intake at the top level, and a post-Troy camera mount.
  - Others keep them in other documents or branches, or as suppressed reference copies (3005's drivetrain copies inside Bumpers).
  - Clues: the same motor set, `_V2`/`MK2` suffixes, linked sources in different documents, Part Studios named "OLD" or "Copy".
  - Two robots can share a name. 6800's March reveal and binder describe the first Downpour, a turret robot. The rebuilt robot took the name and the first became "Drizzle". Check a binder's date and event against the CAD before citing its numbers.
- **Hiding.**
  - Owners hide at the top level, inside subassemblies, or not at all, and they forget some (469's CLM1010).
  - Use `--hidden-off-robot` only when the owner says hidden means off the robot.
  - A team's public CAD may hide nothing at all.
- **Duplicates.** The same element can be inserted twice (469's turret: trace the linked sources), or different designs can share one name (469's INT_1000 inside the old intake).
- **Structure.**
  - One document per subsystem with linked documents (469: five), or a few documents (3005's "(PUBLIC)" ones).
  - A view-only link share hides the linked documents (4946), or opens them without Show code: the tab menu holds only "Open in new browser tab" and "Applications" (5940; the study reads feature lists instead). An enterprise link can open one subsystem document and not the rest (1678).
  - Not every team models in Onshape: 5460 imports from SolidWorks to share. Each bought model then arrives split into bodies, with no masses or materials and no feature tree to read.
  - Layout and block CAD can sit in their own document, with the field elements and the wires inside it (3005-2025-block).
  - Published "(PUBLIC)" documents can be copies whose derives still point at the team's private originals (3005-2025). A copy's elements get new ids (tab folders keep theirs), so element ids can't match a copy to its original; matching part names can (`BLOCK CAD - …`).
  - Bumpers and the battery sit at the top level (3005's "9: Bumpers") or deep in the drivetrain (469's BMP0000), or loose in the drivetrain with no bumper assembly at all (9470: `…-ALU125-BACKING` and `…-FOAM` rows; the study now finds bumper parts by name and foam material too).
  - The whole robot can sit inside one wrapper subassembly (359: "Main", a version from another document). The study then groups by, and isolates, the wrapper's children.
  - Subassemblies can keep generator names (316: the shooter is "Assembly 1"); their isolated shots say what they are.
  - Hopper walls can live in the intake or the bumper assembly (359), not in a hopper subsystem.
- **Materials and mass.**
  - Materials can be complete or missing (469: 55 team rows without one), and spellings drift.
  - Colour can encode material (3005: blue = PLA) or be left at the default.
  - Modelled masses are approximations (3005's battery is 15 lb) and rows go missing, so treat BOM totals as estimates.
  - Bumpers can be placeholder bodies with a large mass (316: 38 lb); the study leaves bumper parts out of the robot mass.
  - "Backing" names shooter plates too (6800: "Feeder Backing", "Hood Backing"), so it counts as bumper only in the drivetrain or frame. Battery mounts ("Battery Bottom Panel", "Battery Standoff") are not battery mass.
  - Material names carry alloys (316: "Aluminum - 2024"), woods (1987: "Walnut, Black"), foams (359: "Pool Noodle") and composites (2910: "CF Foam Sandwhich Board").
- **Bought parts.**
  - Teams use FRCDesignLib, vendor STEP files, McMaster, or their own generators for bought stock (3005's shaft generator models REV hex shafts).
  - Made vs bought follows what the part is, not the tool that drew it.
  - Fasteners may be fully modelled (469: a third of all pieces; 2910: 59%; 9470: 67%, 438 of them rivets; 6800: 65%) or absent (604: 18 screws, nuts and washers in all).
  - Bought modules can be single simplified bodies with no motors inside (1987: "Simplified Swerve X2"), so motor counts run low. Or they can be simplified and still hold their motors (5940: "Simplified Swerve X2i" with Kraken X60s). "Block …" names mean the same stand-in (1706: "Block Thrifty Swerve Narrow A"), and a plain name can too (604: "WCP Swerve X2" with no motors, so no caveat fires).
  - A bought part can go by a bare catalogue number (1706: `KC080XP0`, a Kaydon Reali-Slim turret bearing).
  - A motor can be an assembly holding itself, next to a plain motor row of the same name (1706's spindexer, 469's roller floor). That is two motors, not one model split into bodies.
  - A team's BOM template can leave out Quantity (1706): every row reads as one piece. The study now adds Quantity when the Add-column list offers it, and the caveat "no Quantity column" names a BOM read without it (`--only bom` fixes a saved study).
  - Motors can be named only by SKU (5460: `WCP-0940` for a Kraken X60) or by gearbox ("VersaPlanetary … with BAG").
  - Mounts named after the bought part they hold (1987: "Limelight Plate", "X2I + CANnect Mount") are the team's. Supports, billets and shields are mounts too (6800: "Front Limelight Support"; 604: "Side Camera Shield"), and so is a group named in the plural (6800: "VR26A-1400A Limelights"). A team can model camera mounts with no cameras in them (604).
  - Teams print parts from vendor designs and give them COTS names (359: motor spacers; 1987: "PDH Strain Reliever"); a print material means made. A bought kit can hold team parts (359's climber kit).
  - One bought model can come in as many same-name bodies (359: 96 "REV-21-2120"; 3005: REV's Mini Power Module in 100), inflating row counts.
  - A game piece can be modelled in the BOM (2910: "Fuel" in the shooter); label it `excluded`.
- **FeatureScripts:** public libraries or in-house ones, generic `myFeature` names, and folders that hide features (3005).
- **The CAD versus the robot.**
  - Cameras and motors that never ran stay in the CAD (469: 14 Limelights for 6 that ran).
  - Changes made after the release are missing (5940 swapped its pivot X60 for an X44 and dropped a RealSense; the CAD has neither change).
  - Cable chains can be modelled straight at full length, standing far above the robot (5940; the user, 2026-12-14).
  - Pinned versions mean the assembly lags what was built.
  - The as-built state may be one named version, not the workspace.

**Infer, and say so in the notes,** when the evidence is in the CAD:
- the hidden or suppressed state;
- a traced linked source;
- where a part sits in a context shot;
- its material and mass;
- matching motor sets;
- version pins.

Also infer when the answer wouldn't change a count or a lesson.

**Ask the owner** only what only they know:
- which of two *visible* copies or versions was on the robot;
- what ran at competition;
- what was removed or replaced, and when;
- whether a team-looking part was bought, when it matters.

How to ask:
- Ask in one batch after the sweep, about five questions at most.
- Name the instance and the evidence in each question, and offer your best guess, so they can answer in a word.
- When the robot isn't the user's team's, there is no one to ask (exemplar robots): leave the caveat open with the best inference, and report counts with and without the doubtful parts.

**Make answers reproducible.** Record them as notes-header labels (`superseded`, `duplicate`, `excluded`, with BOM-path keys such as "SHT0000 › SHT1000 Shooter" for parts inside subassemblies), so `kb_reclassify.mjs` gives the same counts. When a new kind of variance shows up:
1. Add a rule or a caveat to `scripts/lib/study_insights.mjs`, with a test built from that robot's rows.
2. Re-derive the saved studies.
3. Add the example to this list.
