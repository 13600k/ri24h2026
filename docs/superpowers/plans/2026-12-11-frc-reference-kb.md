# FRC CAD Reference Knowledge Base Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a local Postgres + pgvector knowledge base of how humans CAD FRC robots. The sources are Spectrum's CAD index, frcdesign.org, a block-CAD talk, curated Chief Delphi threads and browser-only Onshape studies. Search is hybrid and reranked, and a `kb brief <kind>` gives the agent reference images, facts and a fit checklist before it models.

**Architecture:**
- `scripts/kblib.py`: pure stdlib (Python 3.9). It holds the parsers, chunker, RRF and the HTTP clients for embeddings (mw1max:9444), reranking (mw1max:9445) and captions (`scripts/qwen.py` → Derby).
- `scripts/kb_db.py`: psycopg, covering schema, upserts and search SQL.
- `scripts/kb_ingest.py`: one function per source.
- `scripts/kb.py`: the CLI, a PEP 723 script run with `uv run`.
- `scripts/kb_study.mjs`: the browser study (Playwright over CDP).
- The repo's `kb/` holds the committed curated content. Raw third-party content and media are gitignored. The database is rebuildable.

**Tech Stack:** Postgres 17 + pgvector (`halfvec`) in Docker (colima); Python 3.11+ via `uv` (psycopg 3, pypdf); stdlib Python 3.9 for kblib and tests; Node + Playwright 1.66 for the browser; yt-dlp + ffmpeg; Qwen 3.8 vision on Derby; `qwen3-embedding:4b`; `Qwen3-Reranker-0.6B-Q8`.

**Spec:** `docs/superpowers/specs/2026-12-11-frc-reference-kb-design.md`

## Global Constraints

- **No ML model runs on this Mac.**
  - Embeddings: `https://mw1max.tailb804be.ts.net:9444/v1`, model `qwen3-embedding:4b`, 2560 dims.
  - Rerank: `https://mw1max.tailb804be.ts.net:9445/v1/rerank`, model `Qwen3-Reranker-0.6B-Q8`.
  - Captions: `scripts/qwen.py` `chat()` on Derby.
  - Each one can be overridden by `KB_EMBED_URL`, `KB_EMBED_MODEL`, `KB_RERANK_URL`, `KB_RERANK_MODEL` or `KB_EMBED_API_KEY` in `.env`.
- Embedding requests are serial, with batches of 32. Rerank documents are cut to 4,000 characters. Chunks are at most 1,600 characters, which is about 400 tokens.
- Query prefix, verbatim: `Instruct: Given a question about FRC robot CAD, retrieve passages and image captions that answer it\nQuery: `. Documents get no prefix.
- **Database:**
  - URL: `KB_DATABASE_URL`, default `postgresql://kb:kb@127.0.0.1:5433/frc_kb`
  - container: `pgvector/pgvector` pg17, bound to 127.0.0.1:5433 only
  - columns: `embedding halfvec(2560)` with an HNSW index using `halfvec_cosine_ops`
- **Eras** (`kblib.era`): 2023 and later is `modern`, 2022 is `transition`, earlier is `legacy`, and a null or 0 year is `unknown`. Search defaults to modern plus transition.
- **Chief Delphi:**
  - only threads on the committed list, plus at most 5 `/tag/cadrelease.json` listing fetches; never `/search`
  - at least 10 s between JSON fetches and at least 2 s between upload downloads
  - User-Agent `frc-cad-reference/0.1 (personal research)`, with no personal details
  - at most 15 images per thread
- **Onshape:** 0 REST API calls. Studies are browser-only, supervised, at most 5 per session, each run by hand.
- **Storage:**
  - Gitignored: `kb/raw/`, `kb/media/` and `kb/backups/`. Third-party text and images never go into a commit, and test fixtures are synthetic.
  - The database stores repo-relative media paths, and the CLI prints absolute ones.
- `npm test` must stay green under system `python3` 3.9: `kblib.py` and the `test_*.py` files use only the stdlib and `from __future__ import annotations`. `test_kb_db.py` skips when psycopg or the database is missing.
- Commit with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Work on branch `frc-reference-kb`, and don't push.

## Review Focus

1. **mw1max unreachable or failing mid-ingest.** The ingest still finishes: the chunks keep `embedding NULL`, the run reports the count, `kb embed` backfills them, and search returns full-text results with the note "vectors skipped". Tested in Task 2 (`test_ingest_survives_embed_outage`) and Task 9 (`test_search_falls_back_without_vectors`).
2. **Re-running any ingest.** A second run creates no duplicate sources, robots, images or chunks. Tested in Task 2 (`test_upsert_chunks_idempotent`) and Task 3 (`test_spectrum_ingest_twice_same_counts`).
3. **Query text with FRC punctuation**, such as `#10-32`, `1/2" hex`, `2x1`, `"MAXSwerve"` or `R: 3:1`. These must not raise a tsquery error. Tested in Task 9 (`test_search_hostile_punctuation`).
4. **Chief Delphi returning 429, 404 or a deleted thread.** On 429 the client waits 60 s and retries once. On 404 the thread is skipped and logged, and the run continues. Tested in Task 6 (`test_http_get_retries_429_once`, `test_cd_ingest_skips_404`).
5. **Image formats Qwen can't take** (SVG, GIF, WebP, or larger than 1024 px). Everything except SVG is converted to JPEG of at most 1024 px with `sips`; SVG is skipped with a reason. Tested in Task 4 (`test_caption_input_plan`).

---

### Task 0: Spike (throwaway) and session start

**Files:**
- Modify: `docs/superpowers/specs/2026-12-11-frc-reference-kb-design.md`, appending a "Spike results (2026-12-11)" section.

- [ ] **Step 1: Session start.** Run `sh scripts/onshape-browser.sh`, then `node scripts/onshape_login.mjs`. Read `N / 2,500` on https://cad.onshape.com/user/developer, then run `python3 scripts/onshape_budget.py reconcile N`. Record N. The user said tab switching is fine while they are away.
- [ ] **Step 2: Database spike.**
  - Run `docker compose version` and `docker pull pgvector/pgvector:pg17`. Read the pgvector version with `docker run --rm pgvector/pgvector:pg17 sh -c 'ls /usr/share/postgresql/17/extension | grep vector--'`, then pin the exact tag (for example `0.8.1-pg17`) after checking that it exists.
  - Start a throwaway container. Confirm that `CREATE EXTENSION vector; SELECT '[1,2]'::halfvec(2);` works, and that an HNSW index on `halfvec(2560)` builds.
  - Confirm that `uv run --no-project --with 'psycopg[binary]' python -c "import psycopg"` works.
- [ ] **Step 3: Onshape DOM spike.**
  - Open `https://cad.onshape.com/documents/705d953d40f0cc3373a8313b/w/deefd59a3b22618d064531b8/e/eec4de188759a18321ec20c9` (4946, 2026) in the dedicated Chrome, using Playwright MCP `browser_navigate` and `browser_snapshot`.
  - Find the CSS selectors and steps for each of these:
    - (a) element tabs: name, type (Part Studio or Assembly) and element id
    - (b) the assembly instance tree: names and nesting
    - (c) opening the BOM panel and reading its rows: item, name, part number, vendor or description, quantity
    - (d) Part Studio feature-list names (`.os-list-item-label`, already used by the push script)
    - (e) the Variables table, if present
    - (f) the iso, front, side and top shots: Shift+7, Shift+1, Shift+3 for the right view, Shift+5, then `f`
  - Spend at most 1 hour on it.
- [ ] **Step 4: Record the results.** Write the selectors, steps, pinned image tag and anything that failed into the spec's new section. If BOM reading fails, the study falls back to the instance tree plus screenshots; note that in the spec.
- [ ] **Step 5: Commit.** `git add docs/superpowers/specs/2026-12-11-frc-reference-kb-design.md && git commit -m "Record KB spike results"`

### Task 1: kblib core (pure functions, config, model clients)

**Files:**
- Create: `scripts/kblib.py`, `scripts/test_kblib.py`

**Interfaces:**
- Produces (all in `kblib`):
  - **Constants:**
    - `REPO: Path`
    - `MECHANISM_KINDS: tuple[str, ...]` = `("swerve","tank","elevator","arm-pivot","wrist","telescope","intake-ground","intake-funnel","shooter","hood","turret","indexer","end-effector","climber","dumper","bumper","electronics")`
    - `QUERY_PREFIX: str`
    - `GENERIC_FIT_CHECKLIST: list[str]`
  - **`load_config(env: dict | None = None) -> Config`:**
    - `Config` is a frozen dataclass: `db_url, embed_url, embed_model, embed_key, rerank_url, rerank_model, embed_dims=2560`
    - reads `os.environ` overlaid on `REPO/.env`, using the same parsing as `qwen._api_key`
  - **Classification:**
    - `era(year: int | None) -> str`
    - `guess_kinds(text: str) -> list[str]`: a keyword map onto `MECHANISM_KINDS`, deduplicated and in vocabulary order
  - **Parsing:**
    - `parse_onshape_url(url: str) -> dict | None` → `{"did","wvm","wvmid","eid"}`; `eid` may be None
    - `content_hash(text: str) -> str`: sha256 hex of whitespace-normalized text
  - **`chunk_markdown(text: str, max_chars: int = 1600) -> list[dict]`:**
    - returns `[{"heading": "H1 › H2", "body": str}]`
    - strips frontmatter, `import` lines and JSX-only lines
    - splits on headings, then on paragraph boundaries, then hard at `max_chars`
  - **`rrf(rankings: list[list], k: int = 60) -> list[tuple]`:** returns `(id, score)`, sorted by score descending
  - **Model clients:**
    - `class ModelError(RuntimeError)`
    - `embed(texts: list[str], cfg: Config, *, query: bool = False) -> list[list[float]]`: serial batches of 32; raises ModelError
    - `rerank(query: str, docs: list[str], cfg: Config, top_n: int) -> list[tuple[int, float]]`: docs cut to 4,000 characters; raises ModelError
  - **HTTP:** `http_get(url: str, *, ua: str, timeout: int = 30, retry_429_wait: float = 60.0) -> bytes`. On a 429 it sleeps `retry_429_wait` and retries once. A 404 raises `NotFound(RuntimeError)`.

- [ ] **Step 1: Write the failing tests** in `scripts/test_kblib.py` (unittest, stdlib):
  - `test_era`: `era(2023)=="modern"`, `era(2026)=="modern"`, `era(2022)=="transition"`, `era(2019)=="legacy"`, `era(None)=="unknown"`, `era(0)=="unknown"`.
  - `test_parse_onshape_url`:
    - `https://cad.onshape.com/documents/705d953d40f0cc3373a8313b/w/deefd59a3b22618d064531b8/e/eec4de188759a18321ec20c9?renderMode=0` gives `{"did":"705d953d40f0cc3373a8313b","wvm":"w","wvmid":"deefd59a3b22618d064531b8","eid":"eec4de188759a18321ec20c9"}`
    - a `/v/` URL with no `/e/` gives `eid None`
    - a grabcad URL gives `None`
  - `test_chunk_markdown_headings_and_limit`:
    - frontmatter `---\ntitle: X\n---` is dropped
    - `## A` and `### B` give a heading of `"A › B"`
    - a 5,000-character paragraph gives 4 or more chunks, all at most 1,600 characters
    - `import Foo from "./x.astro";` lines are absent
  - `test_rrf`: `rrf([[1,2,3],[3,1]])[0][0] == 1` and `3` ranks above `2`.
  - `test_guess_kinds`: `"two-stage cascade elevator with MAXSwerve"` gives `["swerve","elevator"]`.
  - Stub embed and rerank tests: copy the `Stub` HTTP server pattern from `scripts/test_qwen.py` and add `/v1/embeddings` and `/v1/rerank` handlers.
    - `test_embed_batches_and_prefix`: 70 texts with `query=False` make 3 requests (32, 32, 6) with no prefix. `embed(["q"], cfg, query=True)` sends `QUERY_PREFIX + "q"`.
    - `test_embed_error_raises_model_error`: a stub returning 500 raises `ModelError`.
    - `test_rerank_truncates_and_orders`: a 10,000-character document is sent at 4,000 characters. The result is `[(1, 0.9), (0, 0.1)]`, taken from the stub's `results`.
  - `test_http_get_retries_429_once`: the stub returns 429, then 200 `b"ok"`, with `retry_429_wait=0`. The result is `b"ok"` and the stub saw exactly 2 requests. A 404 raises `NotFound`.
  - `test_load_config_defaults`: with an empty env the defaults are the Global Constraints URLs and models, plus `embed_dims == 2560`. `{"KB_EMBED_MODEL": "x"}` overrides the model.
- [ ] **Step 2: Run** `python3 -m unittest scripts/test_kblib.py -v`. Expected: an ImportError or FAIL.
- [ ] **Step 3: Implement `scripts/kblib.py`** with the signatures above. Use only the stdlib (`urllib.request`, `html.parser`, `hashlib`, `re`, `dataclasses`). The embed request body is `{"model", "input": [..]}` and the response is `data[i].embedding`, sorted by `index`. The rerank body is `{"model","query","documents","top_n"}` and the response is `results[{index, relevance_score}]`. `GENERIC_FIT_CHECKLIST` holds 8 one-line checks:
  - clearance to the frame perimeter and bumper zone
  - every bolt reachable with a tool
  - belts and chains tensionable
  - bearings captured on both sides
  - shafts retained axially
  - nothing passes through another part (interference)
  - a wire path from each motor to the bellypan
  - proportions match the reference images
- [ ] **Step 4: Run** `python3 -m unittest scripts/test_kblib.py -v` and then `npm test`. Expected: both pass.
- [ ] **Step 5: Commit** `scripts/kblib.py scripts/test_kblib.py`, with the message "Add kblib: parsers, chunker, RRF and mw1max model clients".

### Task 2: Database, schema and core CLI

**Files:**
- Create: `kb/compose.yml`, `kb/schema.sql`, `scripts/kb_db.py`, `scripts/kb.py`, `scripts/test_kb_db.py`
- Modify: `.gitignore`, adding `kb/raw/`, `kb/media/` and `kb/backups/`
- Modify: `package.json`, adding the scripts `"kb:up": "docker compose -f kb/compose.yml up -d"` and `"test:kb": "uv run --no-project --with 'psycopg[binary]' python -m unittest scripts/test_kb_db.py -v"`

**Interfaces:**
- Consumes: `kblib.load_config`, `embed`, `content_hash`, `era`, `ModelError`.
- Produces (in `kb_db`):
  - **Connection and schema:**
    - `connect(cfg) -> psycopg.Connection`
    - `init_schema(conn) -> None`: idempotent; applies `kb/schema.sql`
  - **Upserts** (`upsert_chunks` is idempotent on `(source_id, content_hash)`):
    - `upsert_source(conn, *, kind, url, title=None, author=None, year=None, raw_path=None, meta=None) -> int`: keyed on `url`
    - `upsert_robot(conn, *, team, year, name, team_name=None, description=None, cad_links=(), game=None, achievements=None) -> int`: keyed on `(team, year, name)`
    - `upsert_image(conn, *, path, sha256, source_id, url=None, robot_id=None, mechanism_id=None, view=None, heading=None, caption=None, caption_model=None, kinds=()) -> int`: keyed on `sha256`
    - `add_mechanism(conn, *, robot_id, kind, summary, params, source_id) -> int`
    - `upsert_chunks(conn, source_id, chunks: list[dict], cfg, *, era: str, robot_id=None, mechanism_id=None, image_id=None, kinds=None) -> dict`: returns `{"inserted", "existing", "embedded", "embed_failed"}`
      - each chunk dict is `{"heading","body"}`
      - `kinds` defaults to `kblib.guess_kinds(heading + body)`
      - it embeds the new chunks
      - on `ModelError` it leaves `embedding NULL`, counts `embed_failed` and never raises
  - **Maintenance:**
    - `embed_missing(conn, cfg, *, rebuild=False) -> dict`
    - `stats(conn) -> dict`
- **`kb/schema.sql`:**
  - tables: `source`, `robot`, `mechanism`, `image`, `chunk` and `fact`, as in the spec's data model
  - additions to the spec's model:
    - `chunk.era text not null`
    - `chunk.kinds text[] not null default '{}'`
    - `image.heading text`
    - `image.kinds text[]`
  - `robot.era` is a generated column using the same rule as `kblib.era`
  - `chunk.tsv` is `generated always as (to_tsvector('english', coalesce(heading,'') || ' ' || body)) stored`
  - indexes:
    - GIN on `tsv`
    - GIN on `kinds`
    - `hnsw (embedding halfvec_cosine_ops)`
    - unique `(source_id, content_hash)`
- **`kb.py` subcommands in this task:**
  - `init`
  - `stats`
  - `embed [--rebuild]`
  - `dump`: `docker compose -f kb/compose.yml exec -T db pg_dump -U kb -Fc frc_kb` into `kb/backups/frc_kb-YYYYMMDD-HHMM.dump`
  - `rebuild`: drops the schema, re-inits and runs every `ingest` subcommand offline, in order. The ingests are filled in by later tasks.
  - It is a PEP 723 header script (`requires-python >=3.11`, `psycopg[binary]` and `pypdf`, both pinned to exact current versions). Output is JSON on stdout.

- [ ] **Step 1: Write the failing tests** in `scripts/test_kb_db.py`:
  - **Setup.** The module skips when `import psycopg` fails or the server at `KB_DATABASE_URL` can't be reached. `setUpClass` creates the database `frc_kb_test` and drops it at teardown. It uses the Task 1 embedding stub at 4 dims, with `Config(embed_dims=4)` and the schema's dimension parameterized by a `{dims}` placeholder that `init_schema` fills from `cfg.embed_dims`.
  - `test_init_schema_idempotent`: calling it twice raises nothing.
  - `test_upsert_chunks_idempotent`: two identical calls give `inserted` 2 then `existing` 2, and `stats()["chunks"] == 2`.
  - `test_ingest_survives_embed_outage`: with the stub returning 500, `upsert_chunks` returns `embed_failed == 2` and the rows have `embedding IS NULL`. After the stub recovers, `embed_missing` fills both rows.
  - `test_robot_era_generated`: a robot with year 2022 reads back `era == "transition"`.
- [ ] **Step 2: Run** `npm run kb:up && npm run test:kb`. Expected: FAIL, because the modules are missing.
- [ ] **Step 3: Implement** `kb/compose.yml` (the image tag pinned in Task 0, named volume `kb_pgdata`, `restart: unless-stopped`, user, password and db `kb`/`kb`/`frc_kb`), `kb/schema.sql`, `scripts/kb_db.py` and the `scripts/kb.py` subcommands above. Vectors are passed as text `'[a,b,…]'::halfvec`, so no pgvector Python package is needed.
- [ ] **Step 4: Run** `npm run test:kb`, then `uv run scripts/kb.py init && uv run scripts/kb.py stats`, then `npm test`. Expected: the tests pass, `stats` prints zero counts, and `npm test` stays green because `test_kb_db` skips under system Python.
- [ ] **Step 5: Commit** with the message "Add the KB database: compose, schema, kb_db and the core CLI".

### Task 3: Spectrum ingest

**Files:**
- Modify: `scripts/kblib.py`, adding `parse_spectrum(html: str) -> list[dict]`
- Create: `scripts/kb_ingest.py`, with `ingest_spectrum(conn, cfg, *, refresh=False) -> dict`
- Modify: `scripts/kb.py`, adding `ingest spectrum [--refresh]`
- Test: `scripts/test_kblib.py` and `scripts/test_kb_db.py`

**Interfaces:**
- `parse_spectrum`:
  - reads `<script type="application/json" id="cad-entries-snapshot">`
  - returns `[{"team": int, "year": int|None, "team_name", "description", "format", "links": [str], "onshape": [parse_onshape_url results]}]`
  - a year of `"0"` or one that fails to parse becomes None
- `ingest_spectrum`:
  - caches the page at `kb/raw/spectrum/page.html` and fetches only when the cache is missing or `refresh` is set
  - creates one source (`kind="spectrum"`, url = page URL)
  - writes one robot per entry, named by its description
  - adds one chunk per robot (`"<team> <team_name> <year>: <description>; CAD: <format>"`, with the era from the year)
  - returns `{"robots", "modern_onshape", "cd_links"}`
  - `cd_links` lists the entries whose links include chiefdelphi.com, which seeds Task 6

- [ ] **Step 1: Write the failing tests**:
  - `test_parse_spectrum` uses a synthetic fixture of 3 entries inside the script tag: one Onshape 2024 entry, one GrabCAD 2019 entry, and one with year `"0"` and two links. The result has length 3, `[0]["onshape"][0]["did"]` matches, `[2]["year"] is None`, and `len([2]["links"]) == 2`.
  - `test_spectrum_ingest_twice_same_counts` (database): it monkeypatches the fetch to return the fixture. Two runs both give `stats()["robots"] == 3`, with no duplicate chunks.
- [ ] **Step 2: Run** both suites. Expected: FAIL.
- [ ] **Step 3: Implement** the functions above.
- [ ] **Step 4: Run** the tests until they pass, then `uv run scripts/kb.py ingest spectrum`. Expected: `robots` about 1,027 and `modern_onshape` about 381.
- [ ] **Step 5: Commit** with the message "Ingest Spectrum's FRC CAD collection".

### Task 4: frcdesign.org ingest with image captions

**Files:**
- Modify: `scripts/kblib.py`, adding:
  - `frcdesign_url(rel_path: str) -> str`
  - `extract_md_images(text: str) -> list[tuple[str, str]]`
  - `caption_input_plan(path: str, width: int | None) -> tuple[str, str | None]`
- Modify: `scripts/kb_ingest.py`, adding:
  - `caption_image(path: Path, context: str) -> dict`: returns `{"caption","kinds","view"}`, cached
  - `store_image(conn, cfg, src_path, *, source_id, url, heading, context, era, robot_id=None, mechanism_id=None, view=None) -> int | None`
  - `ingest_frcdesign(conn, cfg, *, refresh=False) -> dict`
- Modify: `scripts/kb.py`, adding `ingest frcdesign`
- Test: `scripts/test_kblib.py`

**Interfaces:**
- `frcdesign_url`:
  - Maps `src/content/docs/<path>.md(x)` to `https://frcdesign.org/<path>/`, and `index` maps to its parent. Confirm the content root against the clone and adjust the prefix only if it differs.
- `extract_md_images`:
  - Returns `(alt, ref)` pairs from `![alt](ref)` and from `<img src="ref" alt="alt">`.
- `caption_input_plan`:
  - `("skip", reason)` for `.svg`
  - `("convert", None)` for `.gif` and `.webp`, or when the width is over 1024
  - otherwise `("as-is", None)`
- `caption_image`:
  - Converts with `sips -Z 1024 -s format jpeg <in> --out <tmp>` and calls `qwen.chat(prompt, images=[jpg], schema=CAPTION_SCHEMA)`.
  - The prompt asks for an image of at most 120 words: what it shows, the mechanism, the visible COTS, materials, arrangement and the view.
  - It caches by `sha256 + model` in `kb/raw/captions.jsonl`.
- `store_image`:
  - copies to `kb/media/<kind>/<sha[:2]>/<sha>.<ext>`
  - upserts the image row
  - writes a caption chunk with `image_id` set
- `ingest_frcdesign`:
  - Runs `git clone --depth 1 --filter=blob:none --sparse https://github.com/frcdesign/FRCDesign.org kb/raw/frcdesign` and sparse-checks-out the content and assets folders. Clones only when missing; `--refresh` pulls.
  - Chunks every page into one source per page (`kind="frcdesign"`, `era="modern"`).
  - Captions each referenced image, with the page title and heading as context.
  - Prints the diff between the names on the FeatureScripts page and `onshape/catalog/features.json`, without changing the catalog.
  - Returns `{"pages","chunks","images","embed_failed","featurescripts_missing":[...]}`.

- [ ] **Step 1: Write the failing tests**:
  - `test_frcdesign_url`: `src/content/docs/best-practices/master-sketch-setup.md` gives `https://frcdesign.org/best-practices/master-sketch-setup/`, and `.../learning-course/index.mdx` gives `https://frcdesign.org/learning-course/`.
  - `test_extract_md_images` covers both syntaxes.
  - `test_caption_input_plan`: `x.svg` gives `("skip", …)`, `x.webp` gives `"convert"`, `x.png` at 3000 gives `"convert"`, and `x.png` at 800 gives `"as-is"`.
- [ ] **Step 2: Run** the tests. Expected: FAIL. **Step 3: Implement.** **Step 4:** the tests pass.
- [ ] **Step 5: Run** `uv run scripts/kb.py ingest frcdesign` in the background. Captioning can take about an hour at Qwen's 2 slots. Check that `stats` shows more than 1,000 frcdesign chunks and that `embed_failed == 0`. Read two image paths it prints to check the captions by eye.
- [ ] **Step 6: Commit** with the message "Ingest frcdesign.org with Qwen image captions".

### Task 5: The High Fidelity Block CAD talk

**Files:**
- Modify: `scripts/kblib.py`, adding:
  - `parse_vtt(text: str) -> list[tuple[float, float, str]]`: drops YouTube's rolling duplicate lines
  - `transcript_windows(cues, seconds: int = 60) -> list[dict]`: returns `{"heading": "[mm:ss–mm:ss]", "body", "start"}`
  - `parse_showinfo_times(stderr: str) -> list[float]`
- Modify: `scripts/kb_ingest.py`, adding `ingest_youtube(conn, cfg, url) -> dict`
- Modify: `scripts/kb.py`, adding `ingest youtube <url>`
- Create: `kb/curated/patterns/workflow-high-fidelity-block-cad.md`, written by Claude
- Test: `scripts/test_kblib.py`

**Interfaces:**
- `ingest_youtube`:
  - **Subtitles.** `yt-dlp --skip-download --write-subs --write-auto-subs --sub-langs "en.*" --sub-format vtt --write-info-json -o "kb/raw/youtube/<id>/%(id)s.%(ext)s"`. With no `.vtt`, it exits with the message "no English subtitles — ask the user for a transcript"; there is no local speech-to-text.
  - **Frames.** It downloads `-f "bv*[height<=720]"`, runs `ffmpeg -i v -vf "select='gt(scene,0.3)',showinfo" -vsync vfr kb/raw/youtube/<id>/frame_%04d.jpg` with at most 150 frames, then deletes the video file.
  - **Chunks.** It makes transcript chunks with the URL `…&t=<start>s`, and slide images with view `slide` and the nearest transcript window as context.
  - **Record.** It adds the URL to the committed `kb/sources/videos.json` (`{"videos": [url, …]}`), which `kb rebuild` reads to re-ingest from `kb/raw/youtube/` cache.
  - Returns `{"windows","slides"}`.

- [ ] **Step 1: Write the failing tests**:
  - `test_parse_vtt_dedupes_rolling`: a synthetic VTT with the rolling pattern `A`, then `A B`, then `B C` gives the text `A B C` with no repeats.
  - `test_transcript_windows`: 130 s of cues give 3 windows, and the first heading is `[00:00–01:00]`.
  - `test_parse_showinfo_times`: two synthetic showinfo lines with `pts_time:12.5` and `pts_time:40` give `[12.5, 40.0]`.
- [ ] **Step 2: Run** the tests. Expected: FAIL. **Step 3: Implement.** **Step 4:** the tests pass.
- [ ] **Step 5: Run** `brew install yt-dlp ffmpeg`, then `uv run scripts/kb.py ingest youtube https://youtu.be/GBdY-TMNkeI`.
- [ ] **Step 6: Write the workflow pattern.** Claude reads the transcript windows and views the slides with Read, then writes `kb/curated/patterns/workflow-high-fidelity-block-cad.md` in the pattern format from Task 8: the steps of the workflow, when to use it, how it maps onto this repo's master-skeleton Part Studios, and timestamped evidence links.
- [ ] **Step 7: Commit** with the message "Ingest the High Fidelity Block CAD talk and write its workflow pattern".

### Task 6: Chief Delphi curated threads

**Files:**
- Modify: `scripts/kblib.py`, adding:
  - `cd_post_extract(cooked: str) -> dict`: returns `{"text","links","images","pdfs"}`
  - `validate_cd_list(obj) -> list[str]`
- Modify: `scripts/kb_ingest.py`, adding `cd_candidates(cfg, pages: int = 5) -> list[dict]` and `ingest_chiefdelphi(conn, cfg, *, refresh=False) -> dict`
- Modify: `scripts/kb.py`, adding `cd-candidates` and `ingest chiefdelphi`
- Create: `kb/sources/chiefdelphi-threads.json`
- Test: `scripts/test_kblib.py` and `scripts/test_kb_db.py`

**Interfaces:**
- `cd_post_extract`:
  - **Images.** For an `img` inside `a.lightbox`, it takes the `href`, which is full size; otherwise the `img`'s `src`. It drops `img.emoji`, avatars and anything off `chiefdelphi.com/uploads` or `cad.onshape.com`.
  - **Links.** It returns every `a[href]` outside a lightbox.
  - **PDFs.** It returns the links ending in `.pdf`.
  - **Text.** Block elements become line breaks.
- `cd_candidates`:
  - fetches `https://www.chiefdelphi.com/tag/cadrelease.json?page=N` for N in 0 through 4, at 10 s spacing
  - adds the Chief Delphi links from the Spectrum robots
  - writes `kb/raw/chiefdelphi/candidates.json`
- List format: `kb/sources/chiefdelphi-threads.json` is `{"threads": [{"id": int, "url", "title", "team": int|null, "year": int, "why": str}]}`. `validate_cd_list` requires `year >= 2023`, unique ids, and URLs on `https://www.chiefdelphi.com/t/`.
- `ingest_chiefdelphi`:
  - For each listed thread it fetches `https://www.chiefdelphi.com/t/<id>.json` at 10 s spacing and caches it in `kb/raw/chiefdelphi/<id>.json`.
  - It keeps the posts from `post_stream.posts` whose `username` is the original poster's.
  - It creates one source per thread (`kind="chiefdelphi"`) and text chunks.
  - It adds Onshape links to the matching robot's `cad_links`, creating the robot if needed with `name="CD: <title>"`.
  - It downloads PDFs of at most 30 MB at 2 s spacing and extracts their text with pypdf. Each page becomes a chunk with heading `binder p.N`.
  - It downloads at most 15 images and captions them through `store_image`.
  - A 404 or `NotFound` is logged and skipped.
  - Returns `{"threads","skipped","chunks","images","pdf_pages"}`.

- [ ] **Step 1: Write the failing tests**:
  - `test_cd_post_extract` uses synthetic cooked HTML with a lightbox image, an emoji image, an Onshape link and a `.pdf` link. It expects 1 image (the `href`), and the Onshape and PDF links in `links` and `pdfs`.
  - `test_validate_cd_list`: a 2021 entry or a duplicate id each produce a problem.
  - `test_cd_ingest_skips_404` (database): with `http_get` monkeypatched to raise `NotFound` for one id and return synthetic JSON for another, the result has `threads == 1` and `skipped == 1`.
- [ ] **Step 2: Run** the tests. Expected: FAIL. **Step 3: Implement.** **Step 4:** the tests pass.
- [ ] **Step 5: Build the list.** Run `uv run scripts/kb.py cd-candidates`. Claude then picks 50–100 threads into `kb/sources/chiefdelphi-threads.json`, each with a one-line `why`. The picks are 2023 or later and favour a CAD release with a binder, a strong event result, and a spread across `MECHANISM_KINDS`.
- [ ] **Step 6: Run** `uv run scripts/kb.py ingest chiefdelphi` in the background. It should report `threads` equal to the list size minus `skipped`.
- [ ] **Step 7: Commit** with the message "Ingest curated Chief Delphi CAD release threads".

### Task 7: Browser robot studies

**Files:**
- Create:
  - `scripts/lib/study.mjs`
  - `scripts/test_study_lib.mjs`
  - `scripts/kb_study.mjs`
  - `kb/sources/exemplars.json`
  - `kb/studies/<key>/study.json` and `notes.md` for each studied robot
- Modify: `scripts/kblib.py`, adding `validate_study(obj) -> list[str]` and `validate_exemplars(obj) -> list[str]`
- Modify: `scripts/kb_ingest.py`, adding `ingest_study(conn, cfg, key) -> dict`
- Modify: `scripts/kb.py`, adding `ingest study <key>|--all`

**Interfaces:**
- **`scripts/lib/study.mjs` (pure):**
  - `parseStudyArgs(argv) -> {url, key, maxElements = 12}`. It throws a usage error unless the key matches `/^\d+-\d{4}(-[a-z0-9-]+)?$/`.
  - `pickMainAssembly(tabs: {name, type, eid}[]) -> tab | null`. It prefers an assembly whose name matches `/full|robot|main|comp|final|top/i`, otherwise the first assembly.
  - `normalizeBomRows(rows: string[][], header: string[]) -> {name, partNumber, vendor, qty}[]`, matching the header text case-insensitively.
  - `studyRecord({url, key, tabs, instanceTree, bom, features, variables, shots}) -> object`, with `version: 1` and `takenAt` as an ISO string.
- **`kb_study.mjs`:**
  - It uses `connect()` from `scripts/lib/browser.mjs` and the selectors and steps recorded in Task 0. It opens the URL and reads the tabs. On the main assembly it reads the instance tree and BOM and takes shots: iso Shift+7, front Shift+1, right Shift+3, top Shift+5, each followed by `f`.
  - It then visits up to `maxElements` other tabs. For Part Studios it reads the feature names and the Variables table, and it takes iso and front shots of every tab.
  - It writes `kb/studies/<key>/study.json` and puts the PNGs in `kb/media/studies/<key>/<tab-slug>-<view>.png`.
  - It never calls `bringToFront()`.
  - It prints `{"ok", "key", "tabs", "shots", "bomRows"}`.
- **`kb/sources/exemplars.json`:** `{"robots": [{"key", "team", "year", "url"|null, "why", "status": "todo"|"studied"|"awaiting-link"}]}`. The initial entries are:
  - `4946-2026` (the URL from the spec)
  - `469-2026-<doc>` entries, found in the browser in the team's 2026 documents
  - `kyle-dumper`, with `awaiting-link`
  - 3 picks from the modern Onshape robots in the Chief Delphi list with the strongest results
- **`notes.md`:**
  - It starts with `<!-- kb: {"key": "...", "mechanisms": [{"kind","summary","params"}]} -->`, which `validate_study` checks against `MECHANISM_KINDS`.
  - Its sections are `## Overview`, `## <Mechanism> …` and `## How it fits`. Estimated dimensions are marked `(est.)`.
- **`ingest_study`:** creates the source (`kind="study"`, URL = doc URL), the robot (marked `exemplar=true`, `study_status='studied'`), mechanisms from the header, notes chunks, a BOM summary chunk, a feature-names chunk, and screenshot images through `store_image` with `view` set and the mechanism kinds of the tab.

- [ ] **Step 1: Write the failing tests** in `scripts/test_study_lib.mjs` (node:test):
  - `parseStudyArgs(["--url", u, "--key", "4946-2026"])` gives `maxElements` 12; a bad key throws.
  - `pickMainAssembly` on `[{name:"Intake",type:"assembly"},{name:"Full Robot",type:"assembly"}]` gives "Full Robot"; with no assembly it gives null.
  - `normalizeBomRows` maps the headers `["Item","Name","Part number","Vendor","Quantity"]`.

  In `test_kblib.py`, `test_validate_study` rejects an unknown mechanism kind and a missing `## How it fits`.
- [ ] **Step 2: Run** `npm test`. Expected: FAIL. **Step 3: Implement.** **Step 4:** `npm test` passes.
- [ ] **Step 5: Study the first batch, one robot per run, 5 at most this session:** `node scripts/kb_study.mjs --url <url> --key <key>`.
  - After each run, Claude views the shots with Read and runs a Qwen first-pass caption through `kb.py ingest study`.
  - Claude then writes `notes.md`, runs `uv run scripts/kb.py ingest study <key>` and marks the exemplar `studied`.
  - Order: 4946-2026 first, then the team 469 2026 documents, then the picks.
- [ ] **Step 6: Check the budget.** Read the Developer page again; the usage should be unchanged at 0 calls. Commit with the message "Add browser robot studies and the first exemplar batch", covering the scripts, `exemplars.json` and `kb/studies/*`. The media stays gitignored.

### Task 8: Curated facts and mechanism patterns

**Files:**
- Create: `kb/curated/facts/<topic>.json` (for example `swerve.json`, `elevator.json`, `intake-ground.json`, `structure.json` and `power-transmission.json`) and `kb/curated/patterns/<kind>.md` for each kind with at least 2 modern references.
- Create: `scripts/test_kb_curated.py`
- Modify: `scripts/kblib.py`, adding `validate_fact(obj) -> list[str]` and `validate_pattern(text) -> list[str]`
- Modify: `scripts/kb_ingest.py`, adding `ingest_curated(conn, cfg) -> dict`
- Modify: `scripts/kb.py`, adding `ingest curated`

**Interfaces:**
- **Fact files:** `{"facts": [{"id", "topic", "mechanism_kind": kind|null, "statement", "value": {"min"?,"typical"?,"max"?,"unit"}|null, "era", "confidence": "high"|"medium"|"low", "evidence": [{"url", "robot"?, "where"}]}]}`.
  - Every fact needs at least 1 evidence item, and `high` confidence needs at least 2.
- **Pattern files:**
  - They start with `<!-- kb: {"kind": "...", "references": [{"robot": "4946-2026", "image_ids"?: [...]}]} -->`.
  - Required sections: `## What it is`, `## Typical parts`, `## Dimensions seen`, `## Fit checklist` (a bullet list) and `## Reference robots`.
  - The workflow pattern from Task 5 uses `kind: "workflow"`, which is allowed for patterns only.
- **`ingest_curated`:** upserts facts (keyed on `id`) and mirrors each as a chunk; chunks each pattern by heading. Returns `{"facts","patterns"}`.

- [ ] **Step 1: Write the failing tests**:
  - `test_kb_curated.py` validates every file under `kb/curated/` and `kb/sources/` with the kblib validators, and fails with the list of problems.
  - Unit tests in `test_kblib.py`: a fact with no evidence is rejected; `high` with 1 evidence item is rejected; a pattern without `## Fit checklist` is rejected.
- [ ] **Step 2: Run** `npm test`. Expected: FAIL. **Step 3: Implement** the validators and `ingest_curated`.
- [ ] **Step 4: Write the content.** Claude writes the facts and patterns from the ingested sources, using `kb.py search` (full-text plus vector, available once Task 9 exists; until then the SQL from `kb_db`) and the study notes. Qwen may draft candidate facts in bulk with `qwen.chat` and a schema, but Claude verifies every committed fact against its evidence.
- [ ] **Step 5: Run** `npm test` and `uv run scripts/kb.py ingest curated`. Expected: both pass.
- [ ] **Step 6: Commit** with the message "Add curated FRC CAD facts and mechanism patterns".

### Task 9: Search, brief, eval and workflow integration

**Files:**
- Modify: `scripts/kb_db.py`, adding `search(conn, cfg, query, *, kinds=None, eras=("modern","transition"), sources=None, images_only=False, k=8, mode="rerank") -> dict`
- Modify: `scripts/kb.py`, adding `search`, `brief <kind>`, `robot <team> <year>`, `images [--kind] [--view]` and `eval [--k 5]`
- Create: `kb/eval/queries.json` and `.claude/skills/onshape-cad/references/knowledge-base.md`
- Modify: `.claude/skills/onshape-cad/SKILL.md` (route rows plus a "Reference before modelling" rule) and `CLAUDE.md` (one bullet)
- Test: `scripts/test_kb_db.py`

**Interfaces:**
- **`search`:**
  - `mode` is `"fts"`, `"hybrid"` or `"rerank"`.
  - **Ranking.** It takes the full-text top 50 using `websearch_to_tsquery('english', q)` and `ts_rank_cd`, and the vector top 50 using `embed([q], query=True)` and `<=>` on the filtered set. It fuses them with `kblib.rrf`, then reranks the top 30 with `kblib.rerank` when `mode="rerank"`.
  - **Returns** `{"hits": [{"chunk_id","type","heading","snippet","url","source_kind","team","year","era","kinds","image_path"|None,"related_images":[abs paths ≤3],"score"}], "notes": [str]}`.
    - `type` is one of doc, post, transcript, caption, fact, study, pattern or robot
    - `snippet` is at most 300 characters
    - `image_path` is absolute
  - **Fallback.** When embedding or reranking raises `ModelError`, the search degrades to the next mode and appends to `notes` "vectors skipped: …" or "rerank skipped: …".
- **`kb search`** prints markdown by default, or JSON with `--json`.
- **`kb brief <kind>`** prints markdown with these parts:
  - the sections of `kb/curated/patterns/<kind>.md`
  - the top 8 facts for the kind, by confidence
  - 4 reference images: modern image chunks for the kind, studies first, then reranked against `"<kind> reference CAD layout"`, as absolute paths with captions
  - the exemplar robots that have a mechanism of that kind
  - the fit checklist from the pattern plus `GENERIC_FIT_CHECKLIST`

  If there is no pattern, it says so and still prints the rest.
- **`kb/eval/queries.json`:** `{"queries": [{"q", "kind"?, "expect": [url substring, ...]}]}`, with about 15 entries written after ingest. `kb eval` prints hit@k for each mode.
- **`knowledge-base.md`** covers:
  - setup (`npm run kb:up`, `kb init`, `kb rebuild`)
  - the sources and their rules (Chief Delphi curated only; studies browser-only, at most 5 per session)
  - the modelling loop: `kb brief`, then view 2–4 images, then write `onshape/featurescript/<robot>/REFERENCES.md`; after each `--shots` push, compare against the references and the fit checklist and note any deviations
- **`CLAUDE.md` bullet:** "Reference before modelling: `uv run scripts/kb.py brief <kind>` (FRC CAD reference KB; setup and rules in the onshape-cad skill's `references/knowledge-base.md`)."

- [ ] **Step 1: Write the failing database tests**, using the 4-dimension stub:
  - `test_search_modes`: 3 synthetic chunks, with one clearly matching `"bearing block elevator"`. Every mode returns it first.
  - `test_search_falls_back_without_vectors`: with the embedding stub down, `mode="rerank"` still returns full-text hits, and `notes` contains `"vectors skipped"`.
  - `test_search_hostile_punctuation`: each of `#10-32`, `1/2" hex`, `2x1`, `"MAXSwerve"` and `R: 3:1` returns without an exception.
  - `test_era_default_excludes_legacy`: a legacy-era chunk is absent by default and present with `eras=None`.
- [ ] **Step 2: Run** `npm run test:kb`. Expected: FAIL. **Step 3: Implement.** **Step 4:** `npm run test:kb` and `npm test` pass.
- [ ] **Step 5: Run the smoke queries.**
  - `uv run scripts/kb.py search "MAXSwerve bellypan"` and `search "cascade elevator rigging"` should return relevant modern hits with URLs. Open 2 of the returned image paths with Read.
  - Write `kb/eval/queries.json` and run `uv run scripts/kb.py eval`. Expected: `rerank` hit@5 ≥ `fts` hit@5. Record the numbers in the spec.
- [ ] **Step 6: Commit** with the message "Add KB search, brief and eval, and wire them into the CAD workflow".

### Task 10: Acceptance and wrap-up

- [ ] **Step 1: Check the brief.** Run `uv run scripts/kb.py brief intake-ground`. It should give a pattern, facts, 4 modern reference images (viewed with Read) and a checklist.
- [ ] **Step 2: Model a reference-driven intake in Test Robot.**
  - Use the brief to model one ground intake in a new Feature Studio, `onshape/featurescript/test-robot/intake.fs`, through the normal push loop with premade features first.
  - Write `onshape/featurescript/test-robot/REFERENCES.md`.
  - Push with `--shots` and compare the shots against the references and the checklist, recording any deviations in `REFERENCES.md`.
- [ ] **Step 3: Close the session.**
  - Run `uv run scripts/kb.py stats` (expect 0 chunks with null embeddings) and `uv run scripts/kb.py dump`.
  - Reconcile the Developer page usage at session end; the expected delta is 0.
  - Update the memory `frc-reference-kb` with the status.
- [ ] **Step 4: Commit and hand off.** Commit, then use superpowers:finishing-a-development-branch. Don't push unless asked.
