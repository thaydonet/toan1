PRAGMA foreign_keys = ON;

-- 1. Denormalize hierarchy + shared-visibility flags onto questions so listing,
--    stats, and pagination avoid 4-table JOINs and teacher-role subqueries.
ALTER TABLE questions ADD COLUMN is_shared INTEGER NOT NULL DEFAULT 1;
ALTER TABLE questions ADD COLUMN subject_id INTEGER;
ALTER TABLE questions ADD COLUMN chapter_id INTEGER;
ALTER TABLE questions ADD COLUMN lesson_id INTEGER;

-- 2. Backfill existing rows from question_types -> lessons -> chapters -> subjects.
UPDATE questions
SET
  lesson_id = (
    SELECT qt.lesson_id
    FROM question_types qt
    WHERE qt.id = questions.question_type_id
  ),
  chapter_id = (
    SELECT l.chapter_id
    FROM question_types qt
    INNER JOIN lessons l ON l.id = qt.lesson_id
    WHERE qt.id = questions.question_type_id
  ),
  subject_id = (
    SELECT c.subject_id
    FROM question_types qt
    INNER JOIN lessons l ON l.id = qt.lesson_id
    INNER JOIN chapters c ON c.id = l.chapter_id
    WHERE qt.id = questions.question_type_id
  ),
  is_shared = CASE
    WHEN is_active = 1
      AND COALESCE(source, '') <> 'teacher_private'
      AND (created_by IS NULL OR created_by NOT IN (SELECT id FROM users WHERE role = 'teacher'))
    THEN 1
    ELSE 0
  END;

-- 3. Composite covering indexes matching ORDER BY id DESC pagination & filters.
CREATE INDEX IF NOT EXISTS idx_questions_shared_id
  ON questions(is_shared, id DESC);
CREATE INDEX IF NOT EXISTS idx_questions_shared_subject_id
  ON questions(is_shared, subject_id, id DESC);
CREATE INDEX IF NOT EXISTS idx_questions_shared_chapter_id
  ON questions(is_shared, chapter_id, id DESC);
CREATE INDEX IF NOT EXISTS idx_questions_shared_lesson_id
  ON questions(is_shared, lesson_id, id DESC);
CREATE INDEX IF NOT EXISTS idx_questions_shared_qtype_id
  ON questions(is_shared, question_type_id, id DESC);
CREATE INDEX IF NOT EXISTS idx_questions_shared_type_id
  ON questions(is_shared, type, id DESC);
CREATE INDEX IF NOT EXISTS idx_questions_shared_subject_type_id
  ON questions(is_shared, subject_id, type, id DESC);
CREATE INDEX IF NOT EXISTS idx_questions_shared_chapter_type_id
  ON questions(is_shared, chapter_id, type, id DESC);
CREATE INDEX IF NOT EXISTS idx_questions_shared_lesson_type_id
  ON questions(is_shared, lesson_id, type, id DESC);
CREATE INDEX IF NOT EXISTS idx_questions_shared_qtype_type_id
  ON questions(is_shared, question_type_id, type, id DESC);
CREATE INDEX IF NOT EXISTS idx_questions_shared_diff_id
  ON questions(is_shared, difficulty, id DESC);
CREATE INDEX IF NOT EXISTS idx_questions_shared_dynamic_id
  ON questions(is_shared, is_dynamic, id DESC);

-- 4. Single-row D1 cache table for aggregated quizbank hierarchy/stats metadata.
CREATE TABLE IF NOT EXISTS quizbank_meta_cache (
  cache_key TEXT PRIMARY KEY,
  payload_json TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
