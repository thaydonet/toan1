-- Xóa 6 index cũ/dư thừa trên bảng questions để giảm ~33% Rows written khi import/thêm/sửa câu hỏi.
-- Giữ lại:
--   - idx_questions_question_type_id (FK ON DELETE CASCADE)
--   - idx_questions_source_created_by (Ngân hàng GV riêng tư)
--   - 10 composite index idx_questions_shared_* phục vụ phân trang/lọc kho D1 chung.

DROP INDEX IF EXISTS idx_questions_type_active;
DROP INDEX IF EXISTS idx_questions_difficulty_active;
DROP INDEX IF EXISTS idx_questions_is_dynamic;
DROP INDEX IF EXISTS idx_questions_created_at;
DROP INDEX IF EXISTS idx_questions_shared_lesson_type_id;
DROP INDEX IF EXISTS idx_questions_shared_qtype_type_id;
