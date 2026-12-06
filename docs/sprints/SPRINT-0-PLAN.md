# SPRINT 0 PLAN — Repository & Project Foundation

**Dự án:** TOAN1.COM — Interactive Mathematics Universe  
**Sprint:** 0  
**Tham chiếu:** `docs/MASTER_SPEC.md` (Mục 11, 12, 13)  
**Trạng thái:** Đang thực hiện

---

## 1. Mục tiêu

Thiết lập nền tảng repository, cấu trúc monorepo (`pnpm` workspace), công cụ kiểm tra chất lượng code (lint, format, typecheck, unit test, build), CI pipeline, cấu hình Cloudflare preview và tài liệu kiến trúc (README, `.env.example`, ADR) cho TOAN1.COM.

## 2. Phạm vi

- Khởi tạo Git repository với `.gitignore` đầy đủ (không commit `node_modules`, build output hay secrets).
- Thiết lập tài liệu chuẩn: `docs/MASTER_SPEC.md`, `README.md`, `.env.example`, 4 ADR nền tảng trong `docs/ADR/`, và kế hoạch/báo cáo Sprint 0 trong `docs/sprints/`.
- Thiết lập cấu hình root monorepo: `pnpm-workspace.yaml`, `package.json`, `tsconfig.base.json`, ESLint flat config (`eslint.config.mjs`), Prettier (`.prettierrc`, `.prettierignore`), GitHub Actions CI (`.github/workflows/ci.yml`).
- Tạo bộ khung workspace tối thiểu (foundation skeleton, chưa phải UI sản phẩm):
  - `packages/shared` (`@toan1/shared`): types/helpers dùng chung và unit test.
  - `apps/web` (`@toan1/web`): Astro + React + TypeScript + Cloudflare preview config (`wrangler.toml`), trang kiểm chứng foundation tối thiểu và unit test.
  - `apps/api` (`@toan1/api`): Cloudflare Worker API modular monolith skeleton với `GET /api/v1/health`, Cloudflare preview config (`wrangler.toml`), và unit test.

## 3. Ngoài phạm vi

- Không xây dựng giao diện sản phẩm Sprint 1 (homepage immersive, design tokens đầy đủ, 5 portals, search UI, daily challenge).
- Không xây dựng Experience SDK (Sprint 2) hoặc Math Engine (Sprint 3).
- Không tạo database D1/R2/KV thực tế hay migration (Sprint 7).
- Không triển khai authentication/account, OCR, AI provider.
- Không chỉnh sửa DNS, domain production, production secrets hoặc deploy production.

## 4. File / module dự kiến

- `.gitignore`, `.env.example`, `README.md`
- `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `eslint.config.mjs`, `.prettierrc`, `.prettierignore`
- `.github/workflows/ci.yml`
- `docs/MASTER_SPEC.md`, `docs/ADR/0001-*.md` .. `0004-*.md`, `docs/sprints/SPRINT-0-PLAN.md`, `docs/sprints/SPRINT-0-REPORT.md`
- `packages/shared/{package.json,tsconfig.json,src/index.ts,src/index.test.ts}`
- `apps/web/{package.json,tsconfig.json,astro.config.mjs,wrangler.toml,src/pages/index.astro,src/components/FoundationStatus.tsx,src/components/foundation-status.test.ts}`
- `apps/api/{package.json,tsconfig.json,wrangler.toml,src/index.ts,src/index.test.ts}`

## 5. Acceptance Criteria

- [ ] `pnpm install` cài đặt thành công và sinh `pnpm-lock.yaml`.
- [ ] `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`, `pnpm build` đều pass (exit code 0).
- [ ] `pnpm dev` khởi động được dev server và trả HTTP 200 tại `http://localhost:4321`.
- [ ] CI workflow bao gồm install, lint, format check, typecheck, test và build.
- [ ] Cấu hình Cloudflare preview có mặt cho `apps/web` và `apps/api`; không có DNS/domain production hay secret trong repo.
- [ ] Có README, `.env.example` và các ADR cho quyết định kiến trúc cốt lõi.

## 6. Test Plan

- Chạy `pnpm -r test` (Vitest) cho `packages/shared`, `apps/web`, và `apps/api`:
  - `@toan1/shared`: kiểm tra `createHealthPayload`.
  - `@toan1/web`: kiểm tra helper trạng thái foundation (`FoundationStatus`).
  - `@toan1/api`: kiểm tra `GET /api/v1/health` trả status 200 + JSON hợp lệ và route không tồn tại trả 404 JSON.
- Chạy `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm build`.
- Smoke test dev server (`pnpm dev`) bằng HTTP request kiểm tra mã 200.

## 7. Rủi ro và phương án xử lý

| Rủi ro                                                                               | Phương án xử lý                                                                                                                |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| Phiên bản mới của Astro/ESLint/Prettier có thể lệch peer dependency hoặc flat config | Kiểm tra tương thích thực tế khi `pnpm install` và chạy `pnpm lint` + `pnpm typecheck`; cố định phiên bản tương thích nếu cần. |
| pnpm 12 chặn build scripts của `esbuild`/`workerd` trên Windows                      | Khai báo `onlyBuiltDependencies: ["esbuild", "workerd"]` trong `pnpm-workspace.yaml`.                                          |
| Lỡ mở rộng sang UI Sprint 1                                                          | Giữ `apps/web/src/pages/index.astro` ở mức tối giản chỉ để xác nhận Astro + React island + `@toan1/shared` hoạt động.          |
