-- Composite indexes to accelerate submission counts and attempt limits on high-concurrency exams (>500 students)
CREATE INDEX IF NOT EXISTS idx_exam_attempts_exam_status
  ON exam_attempts(exam_id, status);

CREATE INDEX IF NOT EXISTS idx_exam_attempts_exam_user_status
  ON exam_attempts(exam_id, user_id, status);

CREATE INDEX IF NOT EXISTS idx_exam_attempts_exam_email_status
  ON exam_attempts(exam_id, lower(student_email), status);
