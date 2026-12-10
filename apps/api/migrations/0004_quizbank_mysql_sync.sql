PRAGMA foreign_keys = ON;

-- 1. subjects (khớp thứ tự cột MySQL nborddz_hocai.subjects)
CREATE TABLE IF NOT EXISTS subjects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT DEFAULT NULL,
  grade INTEGER DEFAULT NULL,
  display_order INTEGER DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  code TEXT NOT NULL DEFAULT ''
);

CREATE UNIQUE INDEX IF NOT EXISTS uk_subjects_code ON subjects(code) WHERE code <> '';
CREATE INDEX IF NOT EXISTS idx_subjects_grade ON subjects(grade);
CREATE INDEX IF NOT EXISTS idx_subjects_display_order ON subjects(display_order);

-- 2. chapters (khớp thứ tự cột MySQL nborddz_hocai.chapters)
CREATE TABLE IF NOT EXISTS chapters (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  subject_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  description TEXT DEFAULT NULL,
  display_order INTEGER DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  code TEXT NOT NULL DEFAULT '',
  order_index INTEGER DEFAULT 0,
  UNIQUE (subject_id, slug),
  FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS uk_chapter_code ON chapters(subject_id, code) WHERE code <> '';
CREATE INDEX IF NOT EXISTS idx_chapters_subject_id ON chapters(subject_id);
CREATE INDEX IF NOT EXISTS idx_chapters_slug ON chapters(slug);
CREATE INDEX IF NOT EXISTS idx_chapters_display_order ON chapters(display_order);

-- 3. lessons (khớp thứ tự cột MySQL nborddz_hocai.lessons)
CREATE TABLE IF NOT EXISTS lessons (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chapter_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  description TEXT DEFAULT NULL,
  display_order INTEGER DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  code TEXT NOT NULL DEFAULT '',
  order_index INTEGER DEFAULT 0,
  duration_minutes INTEGER DEFAULT NULL,
  difficulty_level TEXT DEFAULT NULL CHECK (difficulty_level IS NULL OR difficulty_level IN ('easy', 'medium', 'hard')),
  thumbnail_url TEXT DEFAULT NULL,
  is_published INTEGER NOT NULL DEFAULT 0 CHECK (is_published IN (0, 1)),
  view_count INTEGER DEFAULT 0,
  created_by TEXT DEFAULT NULL,
  updated_by TEXT DEFAULT NULL,
  UNIQUE (chapter_id, slug),
  FOREIGN KEY (chapter_id) REFERENCES chapters(id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS uk_lesson_code ON lessons(chapter_id, code) WHERE code <> '';
CREATE INDEX IF NOT EXISTS idx_lessons_chapter_id ON lessons(chapter_id);
CREATE INDEX IF NOT EXISTS idx_lessons_slug ON lessons(slug);
CREATE INDEX IF NOT EXISTS idx_lessons_display_order ON lessons(display_order);
CREATE INDEX IF NOT EXISTS idx_lessons_chapter_published ON lessons(chapter_id, is_published);

-- 4. question_types (khớp thứ tự cột MySQL nborddz_hocai.question_types)
CREATE TABLE IF NOT EXISTS question_types (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lesson_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  description TEXT DEFAULT NULL,
  display_order INTEGER DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  code TEXT NOT NULL DEFAULT '',
  order_index INTEGER DEFAULT 0,
  difficulty_level TEXT DEFAULT 'medium',
  UNIQUE (lesson_id, slug),
  FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS uk_qtype_code ON question_types(lesson_id, code) WHERE code <> '';
CREATE INDEX IF NOT EXISTS idx_question_types_lesson_id ON question_types(lesson_id);
CREATE INDEX IF NOT EXISTS idx_question_types_slug ON question_types(slug);
CREATE INDEX IF NOT EXISTS idx_question_types_display_order ON question_types(display_order);

-- 5. questions (khớp thứ tự cột MySQL nborddz_hocai.questions)
CREATE TABLE IF NOT EXISTS questions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  question_type_id INTEGER NOT NULL,
  type TEXT DEFAULT 'mcq' CHECK (type IN ('mcq', 'msq', 'tf', 'sa', 'tl')),
  question_text TEXT NOT NULL,
  option_a TEXT NOT NULL DEFAULT '',
  option_b TEXT NOT NULL DEFAULT '',
  option_c TEXT NOT NULL DEFAULT '',
  option_d TEXT NOT NULL DEFAULT '',
  correct_option TEXT NOT NULL DEFAULT '',
  explanation TEXT DEFAULT NULL,
  difficulty TEXT DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard')),
  is_dynamic INTEGER DEFAULT 0 CHECK (is_dynamic IN (0, 1)),
  dynamic_config TEXT DEFAULT NULL,
  source TEXT DEFAULT NULL,
  tags TEXT DEFAULT NULL,
  view_count INTEGER DEFAULT 0,
  use_count INTEGER DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_by TEXT DEFAULT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (question_type_id) REFERENCES question_types(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_questions_question_type_id ON questions(question_type_id);
CREATE INDEX IF NOT EXISTS idx_questions_type_active ON questions(question_type_id, is_active);
CREATE INDEX IF NOT EXISTS idx_questions_difficulty_active ON questions(difficulty, is_active);
CREATE INDEX IF NOT EXISTS idx_questions_is_dynamic ON questions(is_dynamic);
CREATE INDEX IF NOT EXISTS idx_questions_created_at ON questions(created_at);
