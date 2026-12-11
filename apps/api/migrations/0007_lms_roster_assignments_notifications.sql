-- D1 Migration 0007: LMS teacher student roster, assignments & in-app notifications

CREATE TABLE IF NOT EXISTS teacher_students (
  id TEXT PRIMARY KEY,
  teacher_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  class_name TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(teacher_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_teacher_students_teacher
  ON teacher_students(teacher_id, created_at DESC);

CREATE TABLE IF NOT EXISTS assignments (
  id TEXT PRIMARY KEY,
  teacher_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  teacher_name TEXT NOT NULL DEFAULT '',
  assignment_type TEXT NOT NULL DEFAULT 'lesson' CHECK (assignment_type IN ('lesson', 'exam', 'homework')),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  exam_id TEXT REFERENCES exams(id) ON DELETE SET NULL,
  exam_slug TEXT,
  lesson_url TEXT,
  target_class TEXT NOT NULL DEFAULT '',
  due_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_assignments_teacher
  ON assignments(teacher_id, created_at DESC);

CREATE TABLE IF NOT EXISTS assignment_recipients (
  id TEXT PRIMARY KEY,
  assignment_id TEXT NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'assigned' CHECK (status IN ('assigned', 'in_progress', 'completed')),
  completed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(assignment_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_assignment_recipients_student
  ON assignment_recipients(student_id, created_at DESC);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  sender_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  sender_name TEXT NOT NULL DEFAULT '',
  type TEXT NOT NULL DEFAULT 'announcement' CHECK (type IN ('assignment', 'exam', 'announcement')),
  title TEXT NOT NULL,
  message TEXT NOT NULL DEFAULT '',
  link_url TEXT,
  is_read INTEGER NOT NULL DEFAULT 0,
  read_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
  ON notifications(user_id, is_read, created_at DESC);
