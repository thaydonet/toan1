# SPRINT 2 PLAN — Experience SDK & Manifest

**Dự án:** TOAN1.COM — Interactive Mathematics Universe  
**Sprint:** 2  
**Tham chiếu:** `docs/MASTER_SPEC.md` (Mục 2.7, 6, 9.2, 11, 12, 13)  
**Trạng thái:** Đang thực hiện

---

## 1. Mục tiêu

Thiết kế và triển khai package `@toan1/experience-sdk` cùng Experience Shell trong `apps/web` để mọi trải nghiệm (Explore, Game, Studio, Solver, Lesson) được khai báo thống nhất qua `ExperienceManifest`, kiểm tra hợp lệ bằng schema validation, tự động sinh route theo pillar, gắn metadata SEO/JSON-LD, và có đầy đủ trạng thái `loading` / `error` / `unsupported` / `instructions` / `accessibleDescription`.

## 2. Phạm vi

- Tạo package `packages/experience-sdk` (`@toan1/experience-sdk`) độc lập với React/Astro/Cloudflare:
  - `schema.ts`: `ExperienceManifest` (`schemaVersion: 1`), kiểm tra hợp lệ `validateExperienceManifest`.
  - `route.ts`: mapping `ExperienceType -> route prefix`, `getExperiencePath`, `buildExperienceSeo` (canonical + `LearningResource` JSON-LD).
  - `registry.ts`: `createExperienceRegistry` kiểm tra schema và đảm bảo `id` + `slug` duy nhất, `list()`, `getById()`, `getByRoute()`, `getStaticRoutes()`.
  - Unit tests đầy đủ trong `packages/experience-sdk/src/index.test.ts`.
- Nâng cấp `apps/web`:
  - Thêm `@toan1/experience-sdk` vào `apps/web/package.json`.
  - Nâng cấp `BaseLayout.astro` hỗ trợ `canonicalPath` và `jsonLd` (thoát ký tự `<` an toàn).
  - Tạo Experience Shell (`ExperienceShell.astro`, `ExperienceHost.tsx`, `ExperienceErrorBoundary.tsx`, `support.ts`).
  - Tạo 2 fixture experiences tối giản để chứng minh quy trình đăng ký một nơi duy nhất:
    1. `harmonic-wave-fixture` (`type: 'explore'`) tại `/explore/harmonic-wave-fixture/`.
    2. `number-balance-fixture` (`type: 'game'`) tại `/play/number-balance-fixture/`.
  - Tạo dynamic route pages `[slug].astro` cho 5 pillar (`explore`, `play`, `create`, `solve`, `learn`) và cập nhật `/explore/`, `/play/` để tự liệt kê các experience đã xuất bản từ registry.
  - Unit test trong `apps/web/src/experiences/registry.test.ts`.

## 3. Ngoài phạm vi

- Không xây dựng `@toan1/math-engine` (Sprint 3).
- Không xây dựng nội dung lớn hoặc cài đặt JSXGraph/Three.js/Phaser.
- Không lưu component code thực thi trong database; manifest chỉ lưu tên component (`component` key) được map an toàn phía frontend.

## 4. File / module dự kiến

- `docs/sprints/SPRINT-2-PLAN.md`, `docs/sprints/SPRINT-2-REPORT.md`
- `packages/experience-sdk/{package.json,tsconfig.json,src/schema.ts,src/route.ts,src/registry.ts,src/index.ts,src/index.test.ts}`
- `apps/web/package.json`
- `apps/web/src/layouts/BaseLayout.astro`, `apps/web/src/styles/components.css`
- `apps/web/src/components/experience/{support.ts,ExperienceErrorBoundary.tsx,ExperienceHost.tsx,ExperienceShell.astro}`
- `apps/web/src/experiences/{types.ts,registry.ts,registry.test.ts}`
- `apps/web/src/experiences/fixtures/harmonic-wave/{manifest.ts,HarmonicWaveFixture.tsx}`
- `apps/web/src/experiences/fixtures/number-balance/{manifest.ts,NumberBalanceFixture.tsx}`
- `apps/web/src/pages/{explore,play,create,solve,learn}/[slug].astro`
- `apps/web/src/pages/{explore,play}/index.astro`

## 5. Acceptance Criteria

- [ ] Thêm experience mới chỉ cần manifest + component và đăng ký tại registry, không phải sửa nhiều file trung tâm.
- [ ] `id` và `slug` trùng lặp hoặc manifest sai schema bị từ chối rõ ràng bởi validator/registry.
- [ ] Cả 2 fixture experiences build ra static route đúng chuẩn (`/explore/harmonic-wave-fixture/`, `/play/number-balance-fixture/`) có SEO canonical + JSON-LD.
- [ ] Experience Shell có đủ trạng thái `loading`, `error`, `unsupported`, hướng dẫn thao tác và mô tả thay thế cho canvas.
- [ ] `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`, `pnpm build` pass và HTTP smoke check trả về 200.

## 6. Test Plan

- `@toan1/experience-sdk`: test valid manifest, invalid fields (kebab-case, enum, empty strings, schemaVersion), duplicate `id`/`slug`, route path mapping cho 5 `ExperienceType`, SEO/JSON-LD builder, filter `list()`.
- `@toan1/web`: test registry chứa đủ fixture đã publish, mỗi `manifest.component` có loader hợp lệ, `checkBrowserSupport` xử lý đúng `svg`, `canvas2d`, `webgl`.
- Chạy `pnpm install`, `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`, `pnpm build` và HTTP check trên dev server.

## 7. Rủi ro và phương án xử lý

| Rủi ro                                                                                       | Phương án xử lý                                                                                                      |
| -------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Dynamic route `[slug].astro` ở pillar chưa có fixture trả mảng rỗng trong `getStaticPaths()` | Kiểm chứng thực tế với `astro build`; ở chế độ static Astro bỏ qua route có `getStaticPaths()` rỗng một cách hợp lệ. |
| JSON-LD trong `<script>` có thể gặp ký tự `<` nếu nội dung thay đổi                          | Escape `<` thành `\u003c` khi serialize `JSON.stringify`.                                                            |
| Quên chạy `pnpm install` sau khi thêm workspace package mới                                  | Chạy `pnpm install` ngay trước khi chạy typecheck/test/build để cập nhật `pnpm-lock.yaml` và workspace symlinks.     |
