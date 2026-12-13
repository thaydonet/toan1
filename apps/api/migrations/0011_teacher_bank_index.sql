PRAGMA foreign_keys = ON;

CREATE INDEX IF NOT EXISTS idx_questions_source_created_by
  ON questions(source, created_by, is_active);
