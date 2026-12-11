PRAGMA foreign_keys = ON;

ALTER TABLE users ADD COLUMN student_code TEXT NOT NULL DEFAULT '';

ALTER TABLE exams ADD COLUMN is_official_exam INTEGER NOT NULL DEFAULT 1 CHECK (is_official_exam IN (0, 1));
ALTER TABLE exams ADD COLUMN open_at TEXT;
ALTER TABLE exams ADD COLUMN close_at TEXT;
ALTER TABLE exams ADD COLUMN exam_config_json TEXT NOT NULL DEFAULT '{}';

ALTER TABLE exam_attempts ADD COLUMN student_code TEXT NOT NULL DEFAULT '';
ALTER TABLE exam_attempts ADD COLUMN tab_switch_count INTEGER NOT NULL DEFAULT 0;
