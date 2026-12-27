PRAGMA foreign_keys = ON;

-- D1 Migration 0017: Solve History & Favorites for /giai-toan/

CREATE TABLE IF NOT EXISTS solve_history (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  query TEXT NOT NULL,
  interpreted_as TEXT NOT NULL DEFAULT '',
  result_value TEXT NOT NULL DEFAULT '',
  result_latex TEXT NOT NULL DEFAULT '',
  topic TEXT NOT NULL DEFAULT 'general',
  is_favorite INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_solve_history_user_updated
  ON solve_history (user_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_solve_history_user_fav_updated
  ON solve_history (user_id, is_favorite DESC, updated_at DESC);
