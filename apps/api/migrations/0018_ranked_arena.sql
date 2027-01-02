CREATE TABLE arena_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  grade TEXT NOT NULL,
  answers_json TEXT NOT NULL,
  started_ms INTEGER NOT NULL,
  expires_ms INTEGER NOT NULL
);
CREATE INDEX arena_sessions_expiry ON arena_sessions(expires_ms);
ALTER TABLE arena_runs ADD COLUMN verified INTEGER NOT NULL DEFAULT 0;
CREATE INDEX arena_verified_board ON arena_runs(grade, format, score DESC, correct_count DESC, duration_seconds) WHERE verified = 1;
