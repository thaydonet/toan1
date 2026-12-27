-- D1 Migration 0017: Dynamic media overrides (YouTube / R2 / Poster) for /kham-pha/
CREATE TABLE IF NOT EXISTS discovery_media (
  slug TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('video', 'visual')),
  grade INTEGER NOT NULL CHECK (grade >= 1 AND grade <= 12),
  provider TEXT NOT NULL CHECK (provider IN ('youtube-nocookie', 'r2-mp4', 'cloudflare-stream', 'asset-url')),
  source_id TEXT NOT NULL,
  poster_url TEXT NOT NULL DEFAULT '',
  captions_url TEXT NOT NULL DEFAULT '',
  updated_by TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_discovery_media_grade
  ON discovery_media(grade, kind);
