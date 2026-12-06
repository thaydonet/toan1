PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS experiences (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  type TEXT NOT NULL CHECK (
    type IN ('explore', 'game', 'studio', 'solver', 'lesson')
  ),
  level TEXT NOT NULL DEFAULT 'beginner',
  manifest_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'published'
    CHECK (status IN ('draft', 'published', 'archived')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_experiences_type_status
ON experiences(type, status);

CREATE TABLE IF NOT EXISTS challenges (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  prompt_md TEXT NOT NULL,
  answer_config_json TEXT,
  difficulty INTEGER NOT NULL DEFAULT 1
    CHECK (difficulty BETWEEN 1 AND 5),
  publish_at TEXT,
  expires_at TEXT,
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'published', 'archived')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_challenges_publish
ON challenges(status, publish_at);

CREATE TABLE IF NOT EXISTS attempts (
  id TEXT PRIMARY KEY,
  challenge_id TEXT NOT NULL,
  anonymous_session_id TEXT,
  answer_json TEXT,
  is_correct INTEGER CHECK (is_correct IN (0, 1)),
  score REAL,
  duration_ms INTEGER,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (challenge_id) REFERENCES challenges(id)
);

CREATE INDEX IF NOT EXISTS idx_attempts_challenge
ON attempts(challenge_id, created_at);

CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  anonymous_session_id TEXT,
  slug TEXT UNIQUE,
  title TEXT NOT NULL,
  project_type TEXT NOT NULL,
  config_json TEXT NOT NULL,
  visibility TEXT NOT NULL DEFAULT 'private'
    CHECK (visibility IN ('private', 'unlisted', 'public')),
  schema_version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_projects_visibility
ON projects(visibility, updated_at);

CREATE TABLE IF NOT EXISTS feedback (
  id TEXT PRIMARY KEY,
  experience_id TEXT,
  category TEXT NOT NULL,
  message TEXT NOT NULL,
  contact TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (experience_id) REFERENCES experiences(id)
);
