PRAGMA foreign_keys = ON;

-- Câu hỏi do tài khoản Giáo viên tạo (trước khi có cơ chế teacher_private)
-- phải thuộc Ngân hàng GV riêng tư, không được lộ ở Ngân hàng D1 chung.
UPDATE questions
SET source = 'teacher_private'
WHERE COALESCE(source, '') <> 'teacher_private'
  AND created_by IN (SELECT id FROM users WHERE role = 'teacher');
