# SPRINT 7 REPORT — Cloudflare Worker API & D1 Migrations

**Dự án:** TOAN1.COM — Interactive Mathematics Universe  
**Sprint:** 7  
**Trạng thái:** **DONE** (toàn bộ acceptance criteria đạt)  
**Ngày hoàn thành:** 2026-12-04

---

## 1. Đã hoàn thành

- **D1 Migrations & Tài liệu vận hành (`docs/DATABASE.md`, `apps/api/migrations/`):**
  - `0001_initial_schema.sql`: tạo 5 bảng `experiences`, `challenges`, `attempts`, `projects`, `feedback` và các index theo đúng Mục 5.2 của Master Spec (`PRAGMA foreign_keys = ON`).
  - `0002_seed_local_challenges.sql`: nạp dữ liệu mẫu idempotent (`INSERT OR IGNORE`) cho local/preview.
  - `apps/api/wrangler.toml`: cấu hình binding `DB` (`toan1-local`) và phần `[env.preview]` (chưa đụng production ID/route/secret).
- **Worker API Modular Monolith (`apps/api/src/`):**
  - `middleware/cors.ts`: kiểm tra `ALLOWED_ORIGIN`, xử lý `OPTIONS` preflight, gắn security headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY`, `Cache-Control: no-store`).
  - `middleware/rate-limit.ts`: `InMemoryRateLimiter` giới hạn tốc độ theo IP/route (`attempts`: 30/phút, `projects`: 20/phút, `feedback`: 10/phút) trả `429` + header `Retry-After`.
  - `middleware/body-limit.ts`: `readJsonBodyWithLimit` giới hạn payload tối đa `16.384` bytes, trả `413` hoặc `400`.
  - `validators/schemas.ts`: kiểm tra đầu vào cho attempt, feedback, project và bộ lọc `?type=`.
  - `repositories/`: `d1-repository.ts` (truy vấn D1 tham số hóa hoàn toàn bằng `.prepare().bind()`) và `memory-repository.ts` (cho unit test độc lập).
  - `services/challenge-service.ts`: tách `PublicChallenge` (không làm lộ `correctIndex`) và chấm điểm attempt phía server.
  - `routes/router.ts`: triển khai `/api/v1/health`, `/api/v1/experiences`, `/api/v1/challenges/today`, `/api/v1/challenges/:id/attempts`, `/api/v1/projects`, `/api/v1/projects/:id`, `/api/v1/feedback` và `404` JSON.
  - Không triển khai authentication hay ghi log dữ liệu nhạy cảm.

## 2. File đã tạo / cập nhật

- Tài liệu: `docs/DATABASE.md`, `docs/sprints/SPRINT-7-PLAN.md`, `docs/sprints/SPRINT-7-REPORT.md`
- D1 & Wrangler:
  - `apps/api/wrangler.toml`
  - `apps/api/migrations/{0001_initial_schema.sql,0002_seed_local_challenges.sql}`
- API Modules & Tests:
  - `apps/api/src/middleware/{cors.ts,rate-limit.ts,body-limit.ts}`
  - `apps/api/src/validators/schemas.ts`
  - `apps/api/src/repositories/{types.ts,d1-repository.ts,memory-repository.ts}`
  - `apps/api/src/services/challenge-service.ts`
  - `apps/api/src/routes/router.ts`
  - `apps/api/src/{index.ts,index.test.ts}`

## 3. Lệnh kiểm tra đã chạy và kết quả

- `pnpm --filter @toan1/api exec wrangler d1 migrations apply toan1-local --local`: áp dụng thành công `0001_initial_schema.sql` (11 commands) và `0002_seed_local_challenges.sql` (3 commands).
- `pnpm --filter @toan1/api exec wrangler d1 execute toan1-local --local --command "SELECT count(*) AS experiences_count FROM experiences; SELECT count(*) AS challenges_count FROM challenges;"`: trả về `experiences_count: 4`, `challenges_count: 1`.
- `pnpm lint` & `pnpm format:check`: pass (exit code 0).
- `pnpm typecheck`: pass trên 7 workspace projects (`apps/api` và `apps/web` đều 0 errors).
- `pnpm test`: pass **56/56 tests** toàn workspace (`apps/api`: **7 passed** cho health, CORS preflight, experiences filter, today challenge không lộ đáp án + chấm attempt, validation/413/429 rate-limit, shareable/private projects, 404).
- `pnpm build`: pass toàn bộ packages và 16 trang tĩnh của `@toan1/web`.

## 4. Rủi ro & lưu ý

- `InMemoryRateLimiter` hoạt động trong phạm vi từng isolate Worker; ở giai đoạn preview/production quy mô lớn có thể gắn Cloudflare Rate Limiting binding hoặc KV/Durable Object mà không đổi interface `RateLimiter`.
- Chưa chạy `wrangler deploy` hay migration lên `--remote` theo đúng quy tắc bảo vệ môi trường production.

## 5. Hướng dẫn chạy thử cục bộ

```bash
# Áp dụng migrations local
pnpm --filter @toan1/api exec wrangler d1 migrations apply toan1-local --local

# Chạy Worker API local
pnpm dev:api
```

## 6. Đề xuất sprint tiếp theo

Sau khi chủ dự án duyệt Sprint 7, thực hiện **Sprint 8 — Learn + MDX + KaTeX + SEO**:

- Thiết lập pipeline MDX + `remark-math` / `rehype-katex` và `@astrojs/sitemap` (tuyệt đối không chạy script tùy ý trong MDX).
- Xây dựng bộ bài học mẫu tiếng Việt cho `/learn/[slug]/` có công thức KaTeX và liên kết hai chiều `Learn ↔ Explore`.
- Hoàn thiện sitemap, canonical và structured data crawlable.
