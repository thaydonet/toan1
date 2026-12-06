# SPRINT 7 PLAN — Cloudflare Worker API & D1 Migrations

**Dự án:** TOAN1.COM — Interactive Mathematics Universe  
**Sprint:** 7  
**Tham chiếu:** `docs/MASTER_SPEC.md` (Mục 4.8, 5.2, 6, 8.2, 11, 12, 13)  
**Trạng thái:** Đang thực hiện

---

## 1. Mục tiêu

Xây dựng Cloudflare Worker API theo mô hình modular monolith (`apps/api`) cùng hệ thống migration cho Cloudflare D1 (`experiences`, `challenges`, `attempts`, `projects`, `feedback`), trang bị kiểm tra đầu vào chặt chẽ, giới hạn kích thước payload, rate limiting, CORS & security headers, và bộ kiểm thử đầy đủ cho các tình huống thành công / lỗi / vượt ngưỡng. Không triển khai authentication hay đụng dữ liệu production.

## 2. Phạm vi

- Tài liệu `docs/DATABASE.md` mô tả schema D1 v1, quy trình chạy migration local/preview và kế hoạch rollback vận hành.
- Migrations D1 tại `apps/api/migrations/`:
  - `0001_initial_schema.sql`: tạo 5 bảng (`experiences`, `challenges`, `attempts`, `projects`, `feedback`) và các index theo Mục 5.2 của Master Spec.
  - `0002_seed_local_challenges.sql`: dữ liệu mẫu idempotent cho local/preview.
- Cập nhật `apps/api/wrangler.toml` với binding `DB` cho môi trường local/preview (không cấu hình production ID/route/secret).
- Modular monolith tại `apps/api/src/`:
  - `middleware/`: `cors.ts` (CORS + security headers), `rate-limit.ts` (fixed-window rate limiter), `body-limit.ts` (giới hạn payload 16 KB).
  - `validators/schemas.ts`: kiểm tra dữ liệu cho attempt, feedback, project.
  - `repositories/`: interface `Toan1Repository`, `d1-repository.ts` (tham số hóa `.prepare().bind()`, không nối chuỗi SQL), `memory-repository.ts` (cho unit test độc lập).
  - `services/challenge-service.ts`: lọc trường bí mật (`correctIndex`) khi trả về challenge công khai và chấm điểm khi nộp attempt.
  - `routes/router.ts`: `/api/v1/health`, `/api/v1/experiences`, `/api/v1/challenges/today`, `/api/v1/challenges/:id/attempts`, `/api/v1/projects`, `/api/v1/projects/:id`, `/api/v1/feedback`.
- Mở rộng `apps/api/src/index.test.ts` kiểm thử toàn bộ route, lỗi 400/404/413/429, CORS và bảo mật không lộ đáp án.

## 3. Ngoài phạm vi

- Không tạo bảng `users` / `user_progress` hay endpoint authentication (Sprint sau MVP).
- Không tích hợp AI Provider / `/api/v1/solve` (Sprint 9).
- Không chạy migration lên `--remote` hoặc thay đổi cấu hình production.

## 4. File / module dự kiến

- `docs/DATABASE.md`, `docs/sprints/SPRINT-7-PLAN.md`, `docs/sprints/SPRINT-7-REPORT.md`
- `apps/api/wrangler.toml`
- `apps/api/migrations/{0001_initial_schema.sql,0002_seed_local_challenges.sql}`
- `apps/api/src/middleware/{cors.ts,rate-limit.ts,body-limit.ts}`
- `apps/api/src/validators/schemas.ts`
- `apps/api/src/repositories/{types.ts,d1-repository.ts,memory-repository.ts}`
- `apps/api/src/services/challenge-service.ts`
- `apps/api/src/routes/router.ts`
- `apps/api/src/{index.ts,index.test.ts}`

## 5. Acceptance Criteria

- [ ] Migrations `0001` và `0002` chạy thành công trên D1 local (`wrangler d1 migrations apply toan1-local --local`) và truy vấn kiểm chứng trả về đúng số bản ghi.
- [ ] Tất cả endpoint kiểm tra payload, kích thước body (413), CORS, security headers và rate limit (429 + `Retry-After`).
- [ ] `GET /api/v1/challenges/today` không làm lộ đáp án `correctIndex` ra client.
- [ ] Không ghi log nội dung đề bài / phản hồi cá nhân hoặc secret.
- [ ] `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`, `pnpm build` đều pass.

## 6. Test Plan

- Chạy Vitest trên `apps/api/src/index.test.ts`: test `health`, `OPTIONS` CORS, `experiences`, `challenges/today` (check không lộ đáp án), `attempts` (đúng/sai/404/400/413/429), `projects` (201/200/404/ẩn `private`), `feedback` (201/400/429).
- Chạy `wrangler d1 migrations apply toan1-local --local` và `wrangler d1 execute toan1-local --local --command "..."`.
- Chạy `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`, `pnpm build`.

## 7. Rủi ro và phương án xử lý

| Rủi ro                                                    | Phương án xử lý                                                                                                  |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Lộ đáp án đúng (`correctIndex`) khi trả dữ liệu challenge | Tách DTO `PublicChallenge` chỉ chứa `id`, `slug`, `title`, `promptMd`, `options`, `topic`, `hint`, `difficulty`. |
| SQL injection hoặc kiểu D1 không khớp                     | Chỉ dùng `db.prepare(...).bind(...)` cho mọi truy vấn D1.                                                        |
| Request payload quá lớn làm tốn tài nguyên Worker         | Giới hạn `MAX_BODY_BYTES = 16384` (kiểm tra cả `Content-Length` và độ dài thực tế).                              |
