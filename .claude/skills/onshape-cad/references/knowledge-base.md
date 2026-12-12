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
- **Browser robot studies.** They cost 0 API calls.
  - Run `node scripts/kb_study.mjs --url <url> --key <team-year[-suffix]>`. Then write `kb/studies/<key>/notes.md` and run `kb.py ingest study <key>`.
  - **Limits:** at most 5 robots per session, one run each, never in a loop. Pick exemplars from `kb/sources/exemplars.json`, or a robot a current design needs.
  - **Never study a live editable workspace** (yours or a team's). The study hides and shows instances and adds BOM columns, and in a `/w/` those changes persist for its owners. It would undo the hiding an owner did to mark what is on the robot. The script refuses. View-only link shares are fine: their column changes are local.
  - **Study a private copy when a version or view can't show the BOM columns** (versions refuse new columns, and public views have no BOM). Use hamburger menu → "Copy workspace…" (public documents: "Make a copy to edit"), go to Owned by me → Claude FRC Robots → "Copy here", and name the copy "STUDY COPY … (delete after study)". Then run:

    ```
    node scripts/kb_study.mjs --url <copy /w/ url> --key <key> --copy-of <original url> [--hidden-off-robot]
    ```

    study.json records the original as `url` and the copy as `studiedFrom`. Move the copy to the trash afterwards. For a team workspace whose owner marked the as-built robot by hiding instances, first create a version there (with the owner's say-so), copy, and pass the version as `--copy-of` (469-2026, 2026-12-11: version "As-built view (study)").
  - **`--hidden-off-robot`:** hidden top-level instances are not on the robot. They get no isolated shots, and their BOM rows are marked `offRobot` and left out of `sourcing`.
  - **BOM column quirks (2026-12-11):** after a pick, the Add column dropdown stays open and Escape doesn't close it, so the script opens it only when it is closed. A new column can take several seconds to appear in the header.
  - **After the classifier improves,** `node scripts/kb_reclassify.mjs <key>` recomputes `source`, `offRobot` and `sourcing` from the saved BOM. It needs no browser; re-ingest afterwards.
  - **What a study captures:** the tab list, top-level instances (suppressed, hidden, rigid), the structured BOM, Variable Studio values, Part Studio feature names, and iso and front shots of the whole robot, of each subassembly on its own and of each Part Studio. View-only and public documents offer no BOM table, so those studies have no COTS list. Elements inside tab folders are not opened.
  - **Made vs bought, and materials** (study.json version 2, from 2026-12-11; the user asked for it after reviewing Test Robot):
    - The BOM read adds the **Material** column when the view lacks it, and tags every row `source`: `cots`, `team` or `unknown` (`classifyBom` in `scripts/lib/study.mjs`).
    - The tag is a heuristic. Vendor part numbers (WCP-, REV/217-, am-, TTB-, CTRE, McMaster) and COTS words (bearing, pulley, Kraken, BHCS…) count as COTS, and so does anything inside a COTS assembly. Other named rows count as team-made, and blank rows as unknown.
    - `sourcing` in study.json totals parts by source and materials by source, and counts team parts with no material.
    - Each visited top-level instance gets `linked: true` when its context menu offers "Open linked document". Linked means it comes from another document: a COTS insert, or the team's own subsystem document.
    - Version views may refuse new BOM columns, as they refused Name for 469-2026. Then `sourcing.materialColumn` is false and blank rows stay unknown.
    - The Material read is **unverified until the first version 2 study**: check `errors` and `materialColumn` after that run.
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
  - **Robot CAD often holds versions that never coexisted** (for example, three shooters on top of each other). In the notes header, label every top-level instance: `"instances": {"SHT0000": "as-built", "SHT1100": "superseded", "CLM0000": "excluded"}`. Valid labels are as-built, superseded, alternative, unknown and excluded; excluded means never on the robot, ignored entirely. Whole-robot shots are captioned as overlapping variants when superseded, alternative or excluded instances appear in them (not for unknown ones). Superseded parts are kept out of briefs, and excluded subassemblies get no shots or parts list.
- **Curated (committed, written by Claude):** facts in `kb/curated/facts/*.json`, each with evidence; patterns in `kb/curated/patterns/<kind>.md`, each with a fit checklist. Load them with `kb.py ingest curated`; `npm test` validates them.
