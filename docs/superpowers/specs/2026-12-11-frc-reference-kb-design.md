# FRC CAD reference knowledge base (Postgres + pgvector): design

## Context

When the agent CADs FRC robots in Onshape, it works without real-world references. Two problems follow:

- **(a)** It doesn't know the niche facts: typical dimensions, which COTS parts teams use, and how a mechanism is normally laid out.
- **(b)** It fits parts together in ways that don't work physically, and the results don't look right.

The user's experience is that visual references are what make a design "fit" and "look right". The user also reports that methods changed drastically around 2022–23 (swerve, Krakens, top-down Onshape workflows), so modern references matter most.

The outcome is a local, searchable reference database of how humans actually CAD FRC robots: text, real robot CAD studies, images and distilled rules of thumb. Before and during modelling, the agent queries it, looks at reference images, and checks its screenshots against them.

**Decided with the user (2026-12-11):**
- **Chief Delphi.** A curated list of threads is fetched slowly. There is no category crawling and no `/search`. Its robots.txt blocks AI crawlers by name and says `ai-train=no`, so storage is for private reference only.
- **Onshape CAD studies.** Studies run in the browser only, with 0 API calls. They are supervised and cover a few robots at a time, never bulk.
- **Embedding and reranking.** Both run on mw1max over the tailnet, and the user has now exposed them. **No models run on this Mac.** Verified on 2026-12-11; both endpoints use HTTPS with no auth, and system Python 3.9 and uv's Python both accept the TLS certificate.
  - **Embeddings, `https://mw1max.tailb804be.ts.net:9444/v1`:** this is Ollama. The embedding models are `qwen3-embedding:0.6b` (1024 dims), `:4b` (2560 dims, about 1 s per small batch), `qwen3-embedding-8b-q5-k-m` (4096 dims), `bge-m3` and `nomic-embed-text`. `honcho-*` belong to another app and are left alone.
  - **Reranking, `https://mw1max.tailb804be.ts.net:9445/v1/rerank`:** this is llama.cpp serving `Qwen3-Reranker-0.6B-Q8`. It takes `{model, query, documents, top_n}` and returns `results[{index, relevance_score}]` in about 0.2 s. It runs with `n_ctx 2048`.

**Recon facts:**
- **Spectrum's collection.** Its page embeds all 1,027 robots as JSON: `{"team","year","teamName","description","format","links"}`. Of these, 542 have Onshape links, and 381 of those are from 2023 onward. The complex robot the user linked is FRC 4946 The Alpha Dogs, 2026, Houston finalist.
- **frcdesign.org.** The site is Astro Starlight, with source at `github.com/frcdesign/FRCDesign.org`. It has **no license**, so the clone stays private and gitignored. It has about 150–200 pages, including the recommended-FeatureScripts list.
- **The YouTube talk** is "High Fidelity Block CAD (FIRST Mentor Conference Presentation, Orion DeYoe)".
- **The Derby gateway** at `mw1max:8787/v1` serves Qwen 3.8 with vision, which is used for image captions through `scripts/qwen.py`. Embeddings and reranking use the endpoints above, not Derby.
- **Tools on this Mac.** Docker (colima) and `uv` are present. Postgres, yt-dlp and ffmpeg are not installed. System `python3` is 3.9.

## Approach

**Postgres 17 + pgvector in Docker:** the image is `pgvector/pgvector:pg17`, run under colima, already running, bound to `127.0.0.1:5433`.

**The repo is the source of truth and the database is a rebuildable index.** This matches how `.fs` files are treated.
- Committed: curated lists, study observations, and Claude-written facts and patterns.
- Gitignored: raw third-party content (page dumps, the frcdesign clone, Chief Delphi JSON, images, screenshots), in the same way as `onshape/vendor/`.

**Search is hybrid.** It combines Postgres full-text search and vector cosine similarity (`qwen3-embedding:4b`), fused with RRF, then reranked by Qwen3-Reranker on mw1max. Chunks are embedded during ingest. If mw1max can't be reached, the rows keep `embedding NULL`, search falls back to full-text and says so, and `kb embed` backfills them later.

Alternatives I rejected:
- **Markdown notes plus grep:** no semantic or image search, and it won't scale to 1k robots with images.
- **SQLite + sqlite-vec:** workable, but the user suggested Postgres, which has stronger full-text search and JSONB.

The tools are a **CLI, not an MCP server**. Bash already reaches it, so there is no extra server.

### Data model (`kb/schema.sql`)
- **`source`**:
  - columns: `kind` (spectrum, chiefdelphi, frcdesign, youtube, study, team469, manual), `url` (unique), `title`, `author`, `year`, `fetched_at`, `raw_path`, `meta` (jsonb)
- **`robot`**:
  - columns: `team`, `year`, `name`, `team_name`, `game`, `description`, `cad_links` (jsonb, including parsed did, wid, eid), `achievements`, `exemplar`, `study_status` (indexed, queued, studied)
  - `era` is generated: `modern` for 2023 and later, `transition` for 2022, `legacy` for earlier years
- **`mechanism`**:
  - columns: `robot_id`, `kind`, `summary`, `params` (jsonb: motors, ratio, travel, belt or chain, tube sizes, materials), `source_id`
  - `kind` comes from a controlled vocabulary in `kblib.MECHANISM_KINDS`: swerve, tank, elevator, arm-pivot, wrist, telescope, intake-ground, intake-funnel, shooter, hood, turret, indexer, end-effector, climber, dumper, bumper, electronics
- **`image`**: `sha256`, `path` (absolute, under `kb/media/`), `url`, `source_id`, `robot_id`, `mechanism_id`, `view` (iso, front, side, top, photo, render, slide, diagram), `caption`, `caption_model`, `tags`
- **`chunk`**: every searchable unit. That covers doc sections, Chief Delphi posts, transcript segments, image captions, facts, study notes and mechanism summaries.
  - columns: `source_id`, `robot_id`, `mechanism_id`, `image_id`, `heading`, `body`, `content_hash`, `embedding halfvec(2560)`, `embed_model`
  - `tsv` is a generated column with a GIN index
  - an HNSW index uses `halfvec_cosine_ops`. pgvector indexes `vector` only up to 2,000 dimensions but `halfvec` up to 4,000, so 2560 fits.
  - chunks stay at 400 tokens or fewer, which keeps query plus document inside the reranker's 2,048-token context
- **`fact`**:
  - columns: `topic`, `mechanism_kind`, `statement`, `value` (jsonb: min, typical, max, unit), `era`, `confidence`, `evidence` (jsonb: URL, robot, where), `from_file`
  - each fact is mirrored as a chunk

### Layout
```
kb/compose.yml                     Postgres+pgvector service (127.0.0.1:5433, named volume)
kb/schema.sql
kb/sources/chiefdelphi-threads.json   curated thread list (url, team, year, why); committed, user can prune
kb/sources/exemplars.json             robots chosen for browser studies (4946-2026, 469-2026 docs, Kyle's dumper [awaiting link], …)
kb/studies/<team>-<year>/study.json   DOM extract: tabs, instance tree, BOM rows, feature names, shot list (committed)
kb/studies/<team>-<year>/notes.md     Claude's observations: mechanisms, how parts fit, estimated dims (committed)
kb/curated/facts/*.json               Claude-verified rules of thumb with evidence (committed)
kb/curated/patterns/<kind>.md         mechanism patterns: parts, dim ranges seen, fit rules, reference robots + image ids
kb/eval/queries.json                  ~15 fixed queries with expected sources, for retrieval checks
kb/raw/, kb/media/                    gitignored: page dumps, frcdesign clone, CD JSON, transcripts, images, study screenshots
scripts/kblib.py                      pure stdlib (py3.9): parsers, chunker, era, RRF, embed/rerank HTTP clients, validators
scripts/kb.py                         CLI, `uv run` with PEP 723 deps (psycopg[binary], pypdf, beautifulsoup4)
scripts/kb_study.mjs + scripts/lib/study.mjs   browser study (Playwright over CDP, reuses scripts/lib/browser.mjs connect())
scripts/test_kblib.py, scripts/test_kb_curated.py, scripts/test_study_lib.mjs   (picked up by `npm test`)
```
Reused code:
- `scripts/lib/browser.mjs`: `connect()`, `loadDotEnv()`, `CDP_URL`
- the view and screenshot sequence in `scripts/onshape_push.mjs`: Shift+7, Shift+1 and Shift+5, then `f` to fit; also its `openElement()` pattern
- `scripts/qwen.py` `chat(prompt, images=…, schema=…)` for captions and first-pass fact extraction. It holds the 2-slot limit, and the model runs on mw1max.

### Ingestion pipelines (`uv run scripts/kb.py ingest <source>`)
1. **`spectrum`**:
   - fetches the page once and parses the embedded JSON
   - writes about 1,027 robot rows, parsing the did, wid and eid from each Onshape URL
   - robots with Chief Delphi links seed the thread list
2. **`frcdesign`**:
   - makes a shallow, sparse `git clone` into `kb/raw/frcdesign`
   - chunks the md/mdx files by heading, mapping each file path to its site URL
   - captions the page images with Qwen vision, giving it the page context
   - diffs the recommended-FeatureScripts list against `onshape/catalog/features.json` and reports the gaps without adding anything
3. **`chiefdelphi`**:
   - **Building the candidate list.** The list starts from Spectrum's Chief Delphi links. At most 5 tag-listing fetches add more (`/tag/cadrelease.json`, which robots.txt allows); `/search` is not used.
   - **Selection.** Claude picks about 50–100 threads that are 2023 or later and have a CAD release or tech binder, favouring strong results and a spread of mechanisms. The list is committed.
   - **Fetching.** Each thread is fetched as `/t/<id>.json`, keeping the first post and posts by the original poster. A request goes out at most every 10 s, under a generic User-Agent with no personal details.
   - **What it stores.**
     - text chunks
     - Onshape links, which are added to the robot rows
     - tech-binder PDFs, with text extracted by pypdf
     - images: at most 15 per thread, captioned
4. **`youtube <url>`**:
   - `brew install yt-dlp ffmpeg` is a one-time install
   - downloads the English subtitles and turns them into timestamped transcript chunks
   - extracts slide frames with ffmpeg scene detection (not a model) and captions them with Qwen
   - with no subtitles, it stops and asks the user; there is no local Whisper
   - Claude then writes `kb/curated/patterns/workflow-high-fidelity-block-cad.md`
5. **`study <key>`**: loads `kb/studies/<key>/` (study.json, notes.md and screenshots), creating mechanism, image and chunk rows.
6. **`curated`**: loads `kb/curated/**` into fact and chunk rows. `kb rebuild` drops the database and re-runs every step from the committed files plus `kb/raw`.

### Browser robot studies (0 API calls)
- **Command:** `node scripts/kb_study.mjs --url <onshape doc> --key 4946-2026 [--max-elements 12]`.
- **What it captures.** It opens the document in the dedicated Chrome and never focuses it. It then reads:
  - the tab list (element names and types)
  - the main assembly's instance tree and BOM table, from the DOM
  - the feature-list names of the Part Studios
  - the Variables table, if one is present

  It takes iso, front, side and top shots of the main assembly, and iso and front shots of each subsystem tab.
- **Output.** It writes `study.json` and puts the shots under `kb/media/studies/<key>/`.
- **Review.** Qwen writes first-pass captions. Claude reviews the shots with the Read tool and writes `notes.md`, which covers the mechanisms, how they fit (bearings, spacers, belt paths, motor mounts) and estimated dimensions labelled as estimates.
- **Rules**, written into the skill:
  - at most 5 studies per session
  - each study is run by hand, never in a loop over the index
  - only exemplars or robots a current design needs
  - the team 469 2026 documents are found in the browser through the team's space
- No face-picking measurements in v1: dimensions come from the BOM, the variables and comparison against known COTS sizes.

### Embedding and reranking (on mw1max, live)
- **Configuration.** The defaults live in `kblib`, and `.env` can override them:
  - `KB_EMBED_URL=https://mw1max.tailb804be.ts.net:9444/v1`
  - `KB_EMBED_MODEL=qwen3-embedding:4b`
  - `KB_RERANK_URL=https://mw1max.tailb804be.ts.net:9445/v1/rerank`
  - `KB_RERANK_MODEL=Qwen3-Reranker-0.6B-Q8`
  - `KB_EMBED_API_KEY` is optional; none is needed today

  None of this is secret, but it sits with the rest of the configuration.
- **Model choice.** I picked the 4b model: noticeably better retrieval than 0.6b at about the same speed. The 8b model's 4,096 dimensions would exceed pgvector's indexable limit.
- **Queries and documents.**
  - Queries get Qwen3-Embedding's instruction prefix (`Instruct: Given a question about FRC robot CAD, retrieve passages and image captions that answer it\nQuery: …`); documents get no prefix.
  - Embedding requests go in batches of 32.
  - Rerank documents are cut to about 4,000 characters, because `n_ctx` is 2048.
- **Failure handling.** An endpoint error never fails an ingest: the row keeps `embedding NULL` and the error is logged. Search notes when reranking or vectors were skipped.
- **Model changes:** a different model runs `kb embed --rebuild`, which re-embeds everything and alters the column dimension.
- **Load on mw1max.** Batches are serial with no parallel embedding requests, because mw1max also serves other models.

### Query interface (what the agent uses while designing)
- `kb search "<query>" [--kind elevator] [--era modern|all] [--source frcdesign,chiefdelphi,…] [--images] [--k 8] [--json]`.
  - **Steps:** full-text top 50 plus vector top 50, fused with RRF (k=60), then rerank the top 30 and return the top k.
  - **Each hit has:** type, title, team-year, URL, snippet and absolute image paths, which the agent opens with Read.
  - **Default eras:** modern plus transition. Legacy only appears with `--era all`.
- `kb brief <mechanism-kind>` gives a one-page reference brief: the curated pattern, the top facts with evidence, 4 reference images (paths), the exemplar robots and a fit checklist. This is the main pre-modelling step.
- `kb robot <team> <year>`, `kb images --kind … --view …`, `kb stats`, `kb dump` (pg_dump into gitignored `kb/backups/`).

### Workflow integration
- New `.claude/skills/onshape-cad/references/knowledge-base.md`, plus route rows in `SKILL.md`:
  - **Before modelling a mechanism:** run `kb brief <kind>`, then look at 2–4 reference images and list the chosen references in `onshape/featurescript/<robot>/REFERENCES.md`.
  - **After each push with `--shots`:** compare the shots with the reference images and the fit checklist (proportions, clearance to the frame perimeter and bumpers, bolt and belt access, bearing capture, wire paths), then write down any deviations.
- `CLAUDE.md` gets one bullet: "Reference before modelling: `uv run scripts/kb.py brief <kind>`; KB setup in the skill reference."
- `package.json` scripts: `kb:up` (`docker compose -f kb/compose.yml up -d`) and `test:kb` (DB integration through `uv run`).
- `.gitignore` gets `kb/raw/`, `kb/media/` and `kb/backups/`.
- Memory, saved at implementation start:
  - feedback: "never run models on this Mac; embeddings are on mw1max:9444 (Ollama) and reranking on mw1max:9445 (llama.cpp)"
  - project: "FRC reference KB" (location and status)

## Execution order
On approval:
1. Write the spec to `docs/superpowers/specs/2026-12-11-frc-reference-kb-design.md` and invoke superpowers:writing-plans.
2. Work on a new branch `frc-reference-kb`, cut from the current `multi-robot-layout` HEAD so the `CLAUDE.md` edits stay consistent.

Then the build order:

0. **Spike (throwaway):** on 4946's document in the dedicated browser, confirm that the instance tree, BOM, tab list and feature names can be read from the DOM and that the shots work. Also confirm that `uv run` with psycopg reaches pgvector in colima. This step gates step 6.
1. Infrastructure: compose, schema, `kblib`, the `kb.py` skeleton (`init`, `stats`, `dump`) and unit tests.
2. Spectrum ingest.
3. frcdesign ingest with captions.
4. YouTube talk, plus Claude's workflow pattern.
5. Chief Delphi curated list and ingest.
6. Study script, then a first batch: 4946-2026, the team 469 2026 documents and about 3 picked exemplars. Kyle's dumper follows when its link arrives.
7. Curated facts and patterns for the mechanism kinds the sources cover.
8. `search` (hybrid plus rerank), `brief`, the skill and `CLAUDE.md` integration, and the eval queries with hit@5 for full-text alone, hybrid, and hybrid plus rerank.

The embed and rerank clients are built in step 1 against a stub and pointed at mw1max from the first ingest, so nothing is blocked.

Rulings I made (cost if wrong):
- 2022 counts as "transition" and is included by default. If wrong, legacy-era results leak into the default view; one flag flips it.
- The database runs in Docker rather than Homebrew. If wrong, colima has to be running; switching later is one line.
- The tools are a CLI rather than an MCP server. If wrong, an MCP wrapper can be added later.
- Images are stored locally in a gitignored folder. If wrong, there is disk use of a few GB.

## Verification
- `npm test` stays green. The new stdlib tests cover:
  - Spectrum parsing on a synthetic fixture
  - Onshape URL parsing
  - era classification
  - the markdown chunker
  - Chief Delphi post-to-text conversion with link and image extraction
  - RRF fusion
  - the embed and rerank clients against a local `http.server` stub, including the unreachable-endpoint fallback and the query prefix
  - curated and sources JSON validation
  - study DOM-extract parsing

  Fixtures are synthetic, not copied third-party text.
- `npm run kb:up && uv run scripts/kb.py init && uv run scripts/kb.py stats` should show:
  - about 1,027 robots, of which about 381 are modern Onshape
  - more than 1,000 frcdesign chunks
  - Chief Delphi threads equal to the list size
  - the studies, with images captioned
- `npm run test:kb`: the schema applies, a fixture ingests, and full-text search returns the expected hit. With stub embeddings, the hybrid path also returns it.
- Smoke queries return relevant hits with URLs and image paths, and Claude opens the images:
  - `kb search "MAXSwerve bellypan"`
  - `kb search "cascade elevator rigging"`
  - `kb brief intake-ground`
- Onshape budget: the Developer page shows the same usage at the start and end of the session (0 calls), followed by `onshape_budget.py reconcile`.
- `kb stats` reports 0 chunks with `embedding NULL` after ingest. `kb eval` reports `kb/eval/queries.json` hit@5 for full-text alone, hybrid, and hybrid plus rerank, and hybrid plus rerank should be at least as good as full-text alone.
- Acceptance: `kb brief intake-ground` produces a usable brief with modern references and images, and Claude uses it to model one intake in Test Robot, writing `REFERENCES.md` and comparing the shots.

## Spike results (2026-12-11)

Developer page: 157 / 2,500 at the session start, the same as the ledger. The spike made 0 API calls.

**Database**
- `docker compose` is version 5.8.1.
- The image is pinned to **`pgvector/pgvector:1.0.0-pg17`** (pgvector 1.0.0 on PostgreSQL 17.12). `pg17` currently resolves to the same digest.
- `halfvec(2560)` works with an HNSW `halfvec_cosine_ops` index.
- Under `uv run`, Python 3.13 connects with psycopg 3.3.10. pypdf is 7.3.1.

**Onshape DOM**, on 4946's "MOTO MOTO", a view-only link share; every step below works:

| Need | How |
|---|---|
| Element tabs | `tab-list-item.os-tab-bar-tab`: `data-id` is the eid, `data-icon-src` is `assembly`, `partstudio` and so on, and the name is in `.os-tab-name` |
| Assembly instance tree | `.ns-assembly-instance-row .assemblyTreeName`. Top-level rows only, while the tree is collapsed. |
| BOM | Click `div.tool[data-bs-original-title="Bill of Materials"]`. Select `select.bom-type-selector` → "Structured". Then `a.os-table-more-button-control` → "Expand all", and "Add column" (`.add-bom-column`) → "Name". |
| BOM rows | Each of the two column groups `os-table.os-bom-table .os-tbody` has `.os-tr` rows with `.os-td` cells. Read `input.value`, falling back to `innerText`, and join the two groups by row index. The table is virtualized, so scroll `div.tables-container` by 0.8 × `clientHeight` and dedupe by Item. |
| BOM content | The Item column carries `⌄`/`›` on assemblies, and its dotted depth (`1.1.24`) gives the hierarchy. The headers are `Item, Quantity, Part number, Description, Name`. 4946 has 519 structured rows, of which 81 have vendor part numbers (WCP-, 217-, REV-, TTB-, am-, McMaster). |
| Per-subsystem shots | Right-click the instance row, then "Hide other instances", then take the shots. To restore, right-click empty canvas → **"Show all instances"**. Never use "Show all": it also turns on every mate connector and sketch. Reloading the page also resets the view. |
| Views | Shift+7 iso, Shift+1 front, **Shift+4 right**, Shift+5 top, then `f` to fit. Shift+3 is Left. Clip the screenshot to the `canvas` bounding box minus 100 px at the bottom, to cut the toolbar. |
| Linked sub-documents | "Open linked document" on 4946's instances redirects to the documents home, because the sub-documents aren't shared. A public robot is therefore studied through its top assembly: the structured BOM, the tree, and isolated shots of each top-level instance. |
| Part Studio feature names | `.os-list-item-label`, the same as the push script, when a document has its own Part Studios. |
| Variables table | Not spiked. v1 records variables only when the variable-table panel is visible, and skips them otherwise. |

## Results (2026-12-11)

`uv run scripts/kb.py eval` over the 16 queries in `kb/eval/queries.json`, run while the Chief Delphi ingest was at about 43 of 72 threads:

| Mode | hit@5 | Misses |
|---|---|---|
| Full-text only | 0.812 | intake roller speed, block CAD workflow, spinning hopper floor |
| Hybrid (full-text plus vectors, RRF) | 0.938 | block CAD workflow |
| Hybrid plus rerank | 1.0 | none |

An earlier run, before rerank retried with shorter documents, scored full-text 0.75, hybrid 0.938 and rerank 1.0, with two queries falling back from rerank.

Spot check of `kb search "turret ring bearing driven by a roller pinion" --images`:
- The top image is 1678's 2022 hood rack and pinion: related but not a turret ring.
- The third is a needle bearing on a WCP flywheel shaft: relevant to bearing choice.

Both captions match their images.
