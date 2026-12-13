-- Arena Game Show runs, leaderboard, and live 6-digit PIN rooms
CREATE TABLE IF NOT EXISTS arena_runs (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  nickname TEXT NOT NULL DEFAULT 'Học sinh',
  grade TEXT NOT NULL,
  format TEXT NOT NULL,
  mode TEXT NOT NULL DEFAULT 'don',
  seed TEXT,
  score INTEGER NOT NULL DEFAULT 0,
  correct_count INTEGER NOT NULL DEFAULT 0,
  total_count INTEGER NOT NULL DEFAULT 0,
  best_combo INTEGER NOT NULL DEFAULT 0,
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_arena_runs_board
  ON arena_runs (grade, format, score DESC, created_at DESC);

CREATE TABLE IF NOT EXISTS arena_rooms (
  id TEXT PRIMARY KEY,
  pin_code TEXT NOT NULL UNIQUE,
  host_user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  grade TEXT NOT NULL,
  format TEXT NOT NULL,
  questions_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'waiting',
  current_index INTEGER NOT NULL DEFAULT 0,
  question_started_at TEXT,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_arena_rooms_pin ON arena_rooms (pin_code);

CREATE TABLE IF NOT EXISTS arena_room_players (
  id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL,
  nickname TEXT NOT NULL,
  avatar TEXT NOT NULL DEFAULT '🌟',
  score INTEGER NOT NULL DEFAULT 0,
  combo INTEGER NOT NULL DEFAULT 0,
  last_answered_idx INTEGER NOT NULL DEFAULT -1,
  joined_at TEXT NOT NULL,
  FOREIGN KEY (room_id) REFERENCES arena_rooms(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_arena_room_players_score
  ON arena_room_players (room_id, score DESC, joined_at ASC);
