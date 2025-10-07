CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

CREATE TABLE IF NOT EXISTS fics (
  id BIGSERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  authors TEXT[] DEFAULT '{}',
  rating DOUBLE PRECISION,
  word_count INTEGER,
  genres TEXT[] DEFAULT '{}',
  tags TEXT[] DEFAULT '{}',
  source_url TEXT,
  source_site TEXT,
  status TEXT,
  chapters INTEGER,
  language TEXT,
  summary TEXT,
  notes TEXT,
  date_published DATE,
  date_added TIMESTAMP DEFAULT NOW(),
  date_modified TIMESTAMP,
  raw_import_row_id BIGINT,
  deleted_at TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_fics_source_url_unique ON fics ((LOWER(source_url))) WHERE source_url IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_fics_rating ON fics (rating);
CREATE INDEX IF NOT EXISTS idx_fics_title_trgm ON fics USING GIN (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_fics_summary_trgm ON fics USING GIN (summary gin_trgm_ops);

CREATE TABLE IF NOT EXISTS imports (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT,
  file_name TEXT,
  rows_received INTEGER DEFAULT 0,
  rows_imported INTEGER DEFAULT 0,
  rows_skipped INTEGER DEFAULT 0,
  rows_errored INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  log_url TEXT
);

CREATE TABLE IF NOT EXISTS reports (
  id BIGSERIAL PRIMARY KEY,
  fic_id BIGINT REFERENCES fics(id) ON DELETE SET NULL,
  type TEXT,
  message TEXT NOT NULL,
  url TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS suggestions (
  id BIGSERIAL PRIMARY KEY,
  email TEXT,
  message TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);



