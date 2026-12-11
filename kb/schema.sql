-- FRC CAD reference knowledge base schema. Idempotent; applied by `kb.py init`.
-- {dims} is replaced with the embedding dimension (2560 for qwen3-embedding:4b).
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS kb_meta (
  key text PRIMARY KEY,
  value text NOT NULL
);

CREATE TABLE IF NOT EXISTS source (
  id bigserial PRIMARY KEY,
  kind text NOT NULL CHECK (kind IN ('spectrum', 'chiefdelphi', 'frcdesign', 'youtube', 'study',
                                     'team469', 'manual', 'curated')),
  url text NOT NULL UNIQUE,
  title text,
  author text,
  year int,
  fetched_at timestamptz NOT NULL DEFAULT now(),
  raw_path text,
  meta jsonb NOT NULL DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS robot (
  id bigserial PRIMARY KEY,
  team int NOT NULL,
  year int,
  name text NOT NULL,
  team_name text,
  game text,
  description text,
  cad_links jsonb NOT NULL DEFAULT '[]',
  achievements text,
  exemplar boolean NOT NULL DEFAULT false,
  study_status text NOT NULL DEFAULT 'indexed' CHECK (study_status IN ('indexed', 'queued', 'studied')),
  era text GENERATED ALWAYS AS (
    CASE WHEN year IS NULL OR year = 0 THEN 'unknown'
         WHEN year >= 2023 THEN 'modern'
         WHEN year = 2022 THEN 'transition'
         ELSE 'legacy' END) STORED,
  UNIQUE NULLS NOT DISTINCT (team, year, name)
);

CREATE TABLE IF NOT EXISTS mechanism (
  id bigserial PRIMARY KEY,
  robot_id bigint REFERENCES robot ON DELETE CASCADE,
  kind text NOT NULL,
  summary text NOT NULL,
  params jsonb NOT NULL DEFAULT '{}',
  source_id bigint REFERENCES source ON DELETE CASCADE,
  UNIQUE NULLS NOT DISTINCT (robot_id, kind, summary)
);

CREATE TABLE IF NOT EXISTS image (
  id bigserial PRIMARY KEY,
  sha256 text NOT NULL UNIQUE,
  path text NOT NULL,                 -- repo-relative, under kb/media/
  url text,
  source_id bigint REFERENCES source ON DELETE CASCADE,
  robot_id bigint REFERENCES robot ON DELETE SET NULL,
  mechanism_id bigint REFERENCES mechanism ON DELETE SET NULL,
  view text,
  heading text,
  caption text,
  caption_model text,
  kinds text[] NOT NULL DEFAULT '{}'
);
CREATE INDEX IF NOT EXISTS image_source_idx ON image (source_id);

CREATE TABLE IF NOT EXISTS fact (
  id text PRIMARY KEY,
  topic text NOT NULL,
  mechanism_kind text,
  statement text NOT NULL,
  value jsonb,
  era text NOT NULL,
  confidence text NOT NULL CHECK (confidence IN ('high', 'medium', 'low')),
  evidence jsonb NOT NULL,
  from_file text NOT NULL
);

CREATE TABLE IF NOT EXISTS chunk (
  id bigserial PRIMARY KEY,
  source_id bigint NOT NULL REFERENCES source ON DELETE CASCADE,
  robot_id bigint REFERENCES robot ON DELETE SET NULL,
  mechanism_id bigint REFERENCES mechanism ON DELETE SET NULL,
  image_id bigint REFERENCES image ON DELETE CASCADE,
  fact_id text REFERENCES fact ON DELETE CASCADE,
  ctype text NOT NULL DEFAULT 'doc',  -- doc|post|transcript|caption|fact|study|pattern|robot|binder
  heading text,
  body text NOT NULL,
  url text,                           -- deep link; NULL means the source URL
  era text NOT NULL,
  kinds text[] NOT NULL DEFAULT '{}',
  content_hash text NOT NULL,
  embedding halfvec({dims}),
  embed_model text,
  tsv tsvector GENERATED ALWAYS AS (to_tsvector('english', coalesce(heading, '') || ' ' || body)) STORED,
  UNIQUE (source_id, content_hash)
);
CREATE INDEX IF NOT EXISTS chunk_tsv_idx ON chunk USING gin (tsv);
CREATE INDEX IF NOT EXISTS chunk_kinds_idx ON chunk USING gin (kinds);
CREATE INDEX IF NOT EXISTS chunk_era_idx ON chunk (era);
CREATE INDEX IF NOT EXISTS chunk_robot_idx ON chunk (robot_id);
CREATE INDEX IF NOT EXISTS chunk_embedding_idx ON chunk USING hnsw (embedding halfvec_cosine_ops);
