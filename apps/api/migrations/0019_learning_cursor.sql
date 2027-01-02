-- SQLite indexes include rowid as a tie-breaker for per-account insertion order.
CREATE INDEX IF NOT EXISTS idx_learning_events_owner ON learning_events(user_id);
