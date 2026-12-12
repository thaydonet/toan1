-- D1 Migration 0008: Cloud learning progress & streaks for /hoc-toan/

CREATE TABLE IF NOT EXISTS learning_events (
  id TEXT NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  grade INTEGER NOT NULL CHECK (grade >= 1 AND grade <= 12),
  target TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('read', 'practice', 'check')),
  score_pct INTEGER CHECK (score_pct IS NULL OR (score_pct >= 0 AND score_pct <= 100)),
  payload_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, id)
);

CREATE INDEX IF NOT EXISTS idx_learning_events_user_grade_created
  ON learning_events(user_id, grade, created_at);

CREATE TABLE IF NOT EXISTS learning_streaks (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  stars INTEGER NOT NULL DEFAULT 0,
  current_streak INTEGER NOT NULL DEFAULT 0,
  best_streak INTEGER NOT NULL DEFAULT 0,
  last_active_date TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
