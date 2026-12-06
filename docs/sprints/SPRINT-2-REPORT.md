# SPRINT 2 REPORT — Experience SDK & Manifest

**Dự án:** TOAN1.COM — Interactive Mathematics Universe  
**Sprint:** 2  
**Trạng thái:** **DONE** (toàn bộ acceptance criteria đạt)  
**Ngày hoàn thành:** 2026-12-04

---

## 1. Đã hoàn thành

- **Package `@toan1/experience-sdk` (`packages/experience-sdk/`):**
  - `src/schema.ts`: định nghĩa `ExperienceManifest` (`schemaVersion: 1`, `id`, `slug`, `title`, `summary`, `type`, `level`, `topics`, `estimatedMinutes`, `component`, `engine`, `thumbnail`, `featured`, `status`, `seo`, `instructions`, `accessibleDescription`, `requirements`) và hàm kiểm tra `validateExperienceManifest`.
  - `src/route.ts`: map `ExperienceType` → prefix (`/explore`, `/play`, `/create`, `/solve`, `/learn`), hàm `getExperiencePath` và `buildExperienceSeo` sinh canonical path/URL cùng JSON-LD (`LearningResource`).
  - `src/registry.ts`: `createExperienceRegistry` kiểm tra schema toàn bộ manifest, chống trùng `id` và `slug` (ném `ExperienceRegistryError`), hỗ trợ `list(filter)`, `getById`, `getByRoute`, `getStaticRoutes`.
- **Nâng cấp SEO & Experience Shell (`apps/web/`):**
  - `BaseLayout.astro`: hỗ trợ `canonicalPath`, `ogType` và JSON-LD (đã thoát ký tự `<` thành `\u003c`).
  - `ExperienceShell.astro`, `ExperienceHost.tsx`, `ExperienceErrorBoundary.tsx`, `support.ts`: đủ trạng thái `loading` (Suspense), `error` (ErrorBoundary + thiếu component loader), `unsupported` (kiểm tra capability `svg`/`canvas2d`/`webgl`), nút `Đặt lại trạng thái`, ghi nhận lịch sử cục bộ, phần `Hướng dẫn thao tác` và `Mô tả thay thế` cho canvas.
- **2 Fixture Experiences & Dynamic Route Mapping:**
  - Explore fixture: `harmonic-wave-fixture` tại `/explore/harmonic-wave-fixture/`.
  - Game fixture: `number-balance-fixture` tại `/play/number-balance-fixture/`.
  - Đăng ký tập trung tại `apps/web/src/experiences/registry.ts`; tạo sẵn `[slug].astro` cho 5 pillar (`explore`, `play`, `create`, `solve`, `learn`) và cập nhật `/explore/`, `/play/` để tự liệt kê trải nghiệm đã xuất bản từ registry.

## 2. File thay đổi

- Mới tạo:
  - `docs/sprints/SPRINT-2-PLAN.md`, `docs/sprints/SPRINT-2-REPORT.md`
  - `packages/experience-sdk/{package.json,tsconfig.json,src/schema.ts,src/route.ts,src/registry.ts,src/index.ts,src/index.test.ts}`
  - `apps/web/src/components/experience/{support.ts,ExperienceErrorBoundary.tsx,ExperienceHost.tsx,ExperienceShell.astro}`
  - `apps/web/src/experiences/{types.ts,registry.ts,registry.test.ts}`
  - `apps/web/src/experiences/fixtures/harmonic-wave/{manifest.ts,HarmonicWaveFixture.tsx}`
  - `apps/web/src/experiences/fixtures/number-balance/{manifest.ts,NumberBalanceFixture.tsx}`
  - `apps/web/src/pages/{explore,play,create,solve,learn}/[slug].astro`
- Cập nhật:
  - `apps/web/package.json`, `pnpm-lock.yaml`
  - `apps/web/src/layouts/BaseLayout.astro`, `apps/web/src/styles/components.css`
  - `apps/web/src/pages/{explore,play}/index.astro`

## 3. Lệnh kiểm tra đã chạy và kết quả

- `pnpm install`: liên kết `@toan1/experience-sdk` vào `@toan1/web`, cập nhật `pnpm-lock.yaml` (exit code 0).
- `pnpm lint`: pass (exit code 0).
- `pnpm format:check`: pass (exit code 0).
- `pnpm typecheck`: pass — `@toan1/shared`, `@toan1/experience-sdk`, `@toan1/api` (`tsc --noEmit`) và `@toan1/web` (`astro check && tsc --noEmit`: 37 files, 0 errors, 0 warnings, 0 hints).
- `pnpm test`: pass **19/19 tests** (`packages/shared`: 2, `packages/experience-sdk`: 5, `apps/api`: 2, `apps/web`: 10).
- `pnpm build`: pass — xuất 8 trang tĩnh tại `apps/web/dist/`, bao gồm `/explore/harmonic-wave-fixture/index.html` và `/play/number-balance-fixture/index.html`; kiểm tra file build có `rel="canonical"` và `application/ld+json`, hai fixture được code-split thành chunk riêng (~2.2–2.3 KB), không có Phaser/Three.js.
- HTTP smoke check: `/explore/harmonic-wave-fixture/` và `/play/number-balance-fixture/` đều trả `HTTP 200`.

## 4. Việc chưa hoàn thành & rủi ro

- Hai trải nghiệm trong Sprint 2 là fixture tối giản để kiểm chứng SDK/Shell/Registry; các trải nghiệm cốt lõi dùng Math Engine & JSXGraph sẽ được xây dựng ở Sprint 3–4.
- Tương tự Sprint 1, Chrome remote debugging chưa bật trong môi trường nên kiểm tra trực quan qua Chrome DevTools chưa thực hiện tự động.

## 5. Hướng dẫn chạy thử

```bash
pnpm dev
```

Truy cập:

- `http://localhost:4321/explore/harmonic-wave-fixture/`
- `http://localhost:4321/play/number-balance-fixture/`

## 6. Đề xuất sprint tiếp theo

Sau khi chủ dự án duyệt Sprint 2, thực hiện **Sprint 3 — `@toan1/math-engine`**:

- Xây dựng package `@toan1/math-engine` độc lập UI/Cloudflare.
- Hỗ trợ parse biểu thức an toàn (tuyệt đối không `eval`/`new Function`), lấy mẫu hàm số, xử lý miền xác định/lỗi đầu vào, tiện ích giải tích/số học cơ bản, serialization có schema version và bộ unit test cho trường hợp biên.
