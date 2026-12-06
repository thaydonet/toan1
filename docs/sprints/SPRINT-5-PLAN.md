# SPRINT 5 PLAN — Visualization & Create Studio

**Dự án:** TOAN1.COM — Interactive Mathematics Universe  
**Sprint:** 5  
**Tham chiếu:** `docs/MASTER_SPEC.md` (Mục 2.4, 4.6, 11, 12, 13)  
**Trạng thái:** Đang thực hiện

---

## 1. Mục tiêu

Xây dựng package `@toan1/visualization` (graph/geometry adapters, schema cấu hình có version, mã hóa/giải mã URL state an toàn, sanitizer xuất SVG) cùng hai Create Studio bản đầu: **Graph Studio** (`/create/graph-studio/`) và **Geometry Studio** (`/create/geometry-studio/`) có undo/redo, reset, chia sẻ cấu hình qua URL và xuất SVG, hỗ trợ cảm ứng trên điện thoại và không thực thi code người dùng nhập.

## 2. Phạm vi

- Package `packages/visualization` (`@toan1/visualization`) sử dụng `@toan1/math-engine`:
  - `graph-adapter.ts`: `buildGraphScene` lấy mẫu nhiều đồ thị đồng thời, cô lập lỗi từng hàm.
  - `geometry-schema.ts`: `GEOMETRY_CONFIG_SCHEMA_VERSION = 1`, `validateGeometryConfig`, `serializeGeometryConfig`, `deserializeGeometryConfig`, và phép tính/biến hình hình học thuần túy (`distanceBetween`, `midpointOf`, `rotatePoint`, `translatePoint`).
  - `url-state.ts`: mã hóa/giải mã UTF-8 base64url an toàn giới hạn kích thước (`MAX_URL_STATE_LENGTH = 4096`) cho cả Graph Config và Geometry Config.
  - `svg-export.ts`: `prepareExportableSvg` chuẩn hóa XML namespace, nền tối và loại bỏ mọi thẻ `<script>` nếu có.
  - Unit tests đầy đủ trong `packages/visualization/src/index.test.ts`.
- Trong `apps/web`:
  - Helper undo/redo thuần túy `undo-history.ts` + unit test `undo-history.test.ts`.
  - **Graph Studio** (`/create/graph-studio/`): vẽ tối đa 6 hàm cùng lúc, đổi màu, chỉnh tham số `a, b, c`, zoom in/out/reset, undo/redo/reset, chia sẻ URL (`?state=...`), xuất file `.svg`.
  - **Geometry Studio** (`/create/geometry-studio/`): kéo điểm trên mặt phẳng tọa độ (hỗ trợ Pointer Events & bắt lưới `0.5`), công cụ thêm điểm, dựng đoạn thẳng, đường tròn, vector, biến hình nhanh (xoay `+45°` quanh `O`, tịnh tiến `(+1, 0)`), đo độ dài/bán kính trực tiếp, undo/redo/reset, chia sẻ URL (`?state=...`), xuất file `.svg`.
  - Đăng ký vào `registry.ts`, cập nhật `/create/index.astro` và `catalog.ts`.

## 3. Ngoài phạm vi

- Không thực thi JavaScript tùy ý từ người dùng.
- Không thêm Three.js / 3D Studio hoặc Phaser (thuộc Sprint 6 & Sprint 10).
- Không lưu project lên D1/R2 (thuộc Sprint 7+).

## 4. File / module dự kiến

- `docs/sprints/SPRINT-5-PLAN.md`, `docs/sprints/SPRINT-5-REPORT.md`
- `packages/visualization/{package.json,tsconfig.json,src/{index.ts,graph-adapter.ts,geometry-schema.ts,url-state.ts,svg-export.ts,index.test.ts}}`
- `apps/web/package.json`, `apps/web/src/styles/components.css`, `apps/web/src/lib/catalog.ts`
- `apps/web/src/experiences/create/{undo-history.ts,undo-history.test.ts}`
- `apps/web/src/experiences/create/graph-studio/{manifest.ts,GraphStudio.tsx}`
- `apps/web/src/experiences/create/geometry-studio/{manifest.ts,GeometryStudio.tsx}`
- `apps/web/src/experiences/{registry.ts,registry.test.ts}`
- `apps/web/src/pages/create/index.astro`

## 5. Acceptance Criteria

- [ ] Undo/redo và Reset hoạt động chính xác trên cả Graph Studio và Geometry Studio.
- [ ] Cấu hình Graph và Geometry có `schemaVersion: 1`, serialize/deserialize an toàn và có unit tests cho roundtrip + payload lỗi.
- [ ] Không thực thi mã do người dùng nhập; mọi URL `?state=` đều đi qua validator trước khi áp dụng.
- [ ] Xuất SVG tạo file SVG hợp lệ, an toàn (không chứa `<script>`).
- [ ] `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`, `pnpm build` pass và `/create/`, `/create/graph-studio/`, `/create/geometry-studio/` trả `HTTP 200`.

## 6. Test Plan

- `@toan1/visualization`: test `buildGraphScene`, `serializeGeometryConfig`/`deserializeGeometryConfig` (lỗi tham chiếu điểm, sai version), `encodeGraphConfigToUrlParam`/`decodeGraphConfigFromUrlParam`, `encodeGeometryConfigToUrlParam`/`decodeGeometryConfigFromUrlParam` (UTF-8, quá kích thước, payload hỏng), `rotatePoint`/`translatePoint`/`distanceBetween`, và `prepareExportableSvg` (strip `<script>`).
- `@toan1/web`: test `undo-history.ts` (push, undo, redo, branch reset, giới hạn 30 bước) và `registry.test.ts`.
- Chạy `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`, `pnpm build` và HTTP check.

## 7. Rủi ro và phương án xử lý

| Rủi ro                                                                          | Phương án xử lý                                                                                                       |
| ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Chia sẻ URL chứa ký tự tiếng Việt hoặc biểu thức đặc biệt gây lỗi `btoa`/`atob` | Chuyển chuỗi qua `TextEncoder` / `TextDecoder` UTF-8 trước khi mã hóa base64url.                                      |
| Chuỗi `?state=` quá dài hoặc bị chỉnh sửa tay làm crash giao diện               | Giới hạn `MAX_URL_STATE_LENGTH = 4096`, bọc `try/catch` và chạy qua `validateGraphConfig` / `validateGeometryConfig`. |
| Kéo điểm trên mobile bị cuộn trang hoặc mất thao tác                            | Giữ `touch-action: none` trên handle kéo và hỗ trợ hoàn tác `Undo` ngay trên thanh công cụ.                           |
