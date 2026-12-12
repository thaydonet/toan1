PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS exam_bank_questions (
  id TEXT PRIMARY KEY,
  exam_id TEXT NOT NULL,
  question_order INTEGER NOT NULL,
  question_uid TEXT NOT NULL,
  source_bank TEXT NOT NULL DEFAULT 'hoc_io_vn',
  bank_question_id INTEGER NOT NULL,
  is_dynamic INTEGER NOT NULL DEFAULT 0 CHECK (is_dynamic IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_exam_bank_questions_exam
  ON exam_bank_questions(exam_id, question_order);
CREATE INDEX IF NOT EXISTS idx_exam_bank_questions_bank_id
  ON exam_bank_questions(source_bank, bank_question_id);
