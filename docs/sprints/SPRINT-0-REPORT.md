# SPRINT 0 REPORT — Repository & Project Foundation

**Dự án:** TOAN1.COM — Interactive Mathematics Universe  
**Sprint:** 0  
**Trạng thái:** **DONE** (toàn bộ acceptance criteria đạt)  
**Ngày hoàn thành:** 2026-12-04

---

## 1. Đã hoàn thành

- Khởi tạo Git repository (nhánh `main`) và `.gitignore` loại trừ `node_modules/`, `dist/`, `.astro/`, `.wrangler/`, `.env`, `.env.*` (giữ `.env.example`), `coverage/`, logs.
- Chuẩn hóa tài liệu gốc tại `docs/MASTER_SPEC.md`, tạo `README.md`, `.env.example`, kế hoạch `docs/sprints/SPRINT-0-PLAN.md` và 4 ADR nền tảng trong `docs/ADR/`.
- Thiết lập monorepo `pnpm` workspace (`pnpm-workspace.yaml`, `package.json`, `tsconfig.base.json`) với script thống nhất (`dev`, `dev:api`, `build`, `lint`, `format`, `format:check`, `typecheck`, `test`).
- Cấu hình ESLint flat config (`eslint.config.mjs`, cấm `no-eval`, `no-implied-eval`, `no-new-func`) và Prettier (`.prettierrc`, `.prettierignore`, hỗ trợ `.astro`).
- Tạo CI workflow `.github/workflows/ci.yml` chạy `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`, `pnpm build`.
- Tạo 3 workspace packages/apps nền tảng (không xây giao diện sản phẩm Sprint 1):
  - `packages/shared` (`@toan1/shared`): định nghĩa `PillarId`, `PILLAR_IDS`, `HealthPayload`, `createHealthPayload` + unit test.
  - `apps/web` (`@toan1/web`): Astro v7.4.14 + React 19 + TypeScript strict + Cloudflare Workers Static Assets preview config (`wrangler.toml`), trang kiểm chứng tối giản `src/pages/index.astro` nhúng React island `FoundationStatus.tsx` + unit test.
  - `apps/api` (`@toan1/api`): Cloudflare Worker skeleton (`src/index.ts`) phục vụ `GET /api/v1/health` và trả `404` JSON cho route không tồn tại, kèm `wrangler.toml` preview baseline (chưa bật D1/R2/KV bindings, chưa có secret) + unit test.

## 2. File đã tạo / cập nhật

- Root: `.gitignore`, `.env.example`, `README.md`, `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `tsconfig.base.json`, `eslint.config.mjs`, `.prettierrc`, `.prettierignore`
- CI: `.github/workflows/ci.yml`
- Tài liệu: `docs/MASTER_SPEC.md`, `docs/sprints/SPRINT-0-PLAN.md`, `docs/sprints/SPRINT-0-REPORT.md`, `docs/ADR/0001-monorepo-pnpm-workspace.md`, `docs/ADR/0002-astro-react-islands.md`, `docs/ADR/0003-cloudflare-stack.md`, `docs/ADR/0004-math-engine-isolation.md`
- `packages/shared`: `package.json`, `tsconfig.json`, `src/index.ts`, `src/index.test.ts`
- `apps/web`: `package.json`, `tsconfig.json`, `astro.config.mjs`, `wrangler.toml`, `src/pages/index.astro`, `src/components/FoundationStatus.tsx`, `src/components/foundation-status.test.ts`
- `apps/api`: `package.json`, `tsconfig.json`, `wrangler.toml`, `src/index.ts`, `src/index.test.ts`

## 3. Kiến trúc & API mới

- **Monorepo (`pnpm` workspace):** `apps/web` và `apps/api` cùng dùng `@toan1/shared` qua `workspace:*`.
- **Worker API (`@toan1/api`):**
  - `GET /api/v1/health` → `200 OK`, JSON `{ status: 'ok', service: 'toan1-api', version: '0.1.0', timestamp: '<ISO-8601>' }`.
  - Mọi route khác → `404 Not Found`, JSON `{ error: 'Not Found', path }`.

## 4. Lệnh kiểm tra đã chạy và kết quả

- `pnpm install`: thành công (exit code 0), sinh `pnpm-lock.yaml`, chạy build scripts cho `esbuild` và `workerd` nhờ `allowBuilds`.
- `pnpm lint`: pass (exit code 0, không lỗi ESLint).
- `pnpm format:check`: pass (exit code 0, toàn bộ file khớp Prettier).
- `pnpm typecheck`: pass (exit code 0):
  - `@toan1/shared`: `tsc --noEmit` pass.
  - `@toan1/api`: `tsc --noEmit` pass.
  - `@toan1/web`: `astro check && tsc --noEmit` pass (`5 files`, `0 errors`, `0 warnings`, `0 hints`).
- `pnpm test`: pass (exit code 0, tổng 5/5 tests pass):
  - `packages/shared/src/index.test.ts`: 2 passed.
  - `apps/web/src/components/foundation-status.test.ts`: 1 passed.
  - `apps/api/src/index.test.ts`: 2 passed.
- `pnpm build`: pass (exit code 0):
  - `@toan1/shared` (`tsc --noEmit`), `@toan1/api` (`tsc --noEmit`), `@toan1/web` (`astro build` xuất `apps/web/dist/index.html`, 1 page built).
- `pnpm dev`: smoke test khởi động Astro dev server tại `http://localhost:4321/`, nhận HTTP `200` và nội dung `TOAN1.COM`, sau đó tắt process sạch sẽ.

## 5. Việc chưa hoàn thành (thuộc các sprint sau)

- Design system & immersive homepage (Sprint 1).
- Experience SDK & manifest registry (Sprint 2).
- `@toan1/math-engine` (Sprint 3).
- Explore / Create / Play / Learn / Solve và D1/R2/KV bindings (Sprint 4–11).

## 6. Rủi ro & lưu ý

- `astro-eslint-parser@3.2.0` và `eslint-plugin-astro@3.2.3` hiển thị cảnh báo engine Node (`^22.22.3 || ^24.16.0 || >=26.3.0`) trên môi trường Node `24.12.0` hiện tại; toàn bộ lệnh lint/check/build vẫn chạy thành công, nên nâng Node lên `>=24.16.0` ở môi trường dev/CI khi thuận tiện.
- Repository chưa thực hiện `git commit` để chủ dự án xem trước toàn bộ thay đổi.

## 7. Hướng dẫn chạy thử cục bộ

```bash
pnpm install
pnpm dev
```

Mở trình duyệt tại `http://localhost:4321/` để xem trang kiểm chứng nền tảng Sprint 0. Có thể chạy toàn bộ kiểm tra bằng:

```bash
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test
pnpm build
```

## 8. Đề xuất sprint tiếp theo

Sau khi chủ dự án duyệt Sprint 0, thực hiện **Sprint 1 — Immersive design system & homepage**:

- Xây dựng design tokens (`--bg`, `--surface`, `--accent`, ...), typography, responsive shell và navigation tối giản.
- Xây dựng homepage immersive với trải nghiệm nổi bật tương tác nhẹ, 5 portal (`Explore`, `Play`, `Create`, `Solve`, `Learn`), Daily Challenge và Search UI ban đầu.
- Bảo đảm touch-first, `prefers-reduced-motion`, fallback khi không có WebGL và không tải Phaser/Three.js trên trang chủ.
