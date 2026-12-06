# SPRINT 5 REPORT — Visualization & Create Studio

**Dự án:** TOAN1.COM — Interactive Mathematics Universe  
**Sprint:** 5  
**Trạng thái:** **DONE** (toàn bộ acceptance criteria đạt)  
**Ngày hoàn thành:** 2026-12-04

---

## 1. Đã hoàn thành

- **Package `@toan1/visualization` (`packages/visualization/`):**
  - `src/graph-adapter.ts`: `buildGraphScene` lấy mẫu nhiều đường cong cùng lúc từ `SerializedGraphConfig`, cô lập lỗi từng hàm nếu biểu thức không hợp lệ.
  - `src/geometry-schema.ts`: `GEOMETRY_CONFIG_SCHEMA_VERSION = 1`, `validateGeometryConfig`, `serializeGeometryConfig`, `deserializeGeometryConfig` (kiểm tra tọa độ hữu hạn, giới hạn số điểm/hình và tham chiếu điểm hợp lệ) cùng các phép toán/biến hình thuần túy (`distanceBetween`, `midpointOf`, `rotatePoint`, `translatePoint`).
  - `src/url-state.ts`: mã hóa/giải mã UTF-8 base64url an toàn giới hạn `MAX_URL_STATE_LENGTH = 4096` (`encodeGraphConfigToUrlParam`, `decodeGraphConfigFromUrlParam`, `encodeGeometryConfigToUrlParam`, `decodeGeometryConfigFromUrlParam`).
  - `src/svg-export.ts`: `prepareExportableSvg` chuẩn hóa `xmlns`, nền tối và loại bỏ mọi thẻ `<script>` phòng vệ.
- **2 Create Studios bản đầu (`apps/web/src/experiences/create/`):**
  - Helper `undo-history.ts` (giới hạn 30 bước hoàn tác/làm lại) + unit test.
  - **Graph Studio** (`/create/graph-studio/`): vẽ tối đa 6 đường cong, đổi màu, chỉnh tham số `a, b, c`, zoom in/out, hoàn tác Undo/Redo/Reset, chia sẻ cấu hình qua URL (`?state=`) và xuất file `.svg`.
  - **Geometry Studio** (`/create/geometry-studio/`): kéo trực tiếp các điểm trên mặt phẳng tọa độ (`Pointer Events` + bắt lưới `0.5`), công cụ `+ Điểm`, `Đoạn thẳng`, `Đường tròn`, `Vector`, biến hình nhanh (`Xoay +45° quanh O`, `Tịnh tiến (+1, 0)`), đo độ dài/bán kính trực tiếp, Undo/Redo/Reset, chia sẻ URL (`?state=`) và xuất file `.svg`.
- **Cổng `/create/` & Catalog:**
  - Cập nhật `apps/web/src/pages/create/index.astro`, `apps/web/src/experiences/registry.ts`, `apps/web/src/lib/catalog.ts`.

## 2. File đã tạo / cập nhật

- Tài liệu: `docs/sprints/SPRINT-5-PLAN.md`, `docs/sprints/SPRINT-5-REPORT.md`
- Package `@toan1/visualization`:
  - `packages/visualization/{package.json,tsconfig.json}`
  - `packages/visualization/src/{index.ts,graph-adapter.ts,geometry-schema.ts,url-state.ts,svg-export.ts,index.test.ts}`
- Create Studios & Web:
  - `apps/web/package.json`, `pnpm-lock.yaml`, `apps/web/src/styles/components.css`, `apps/web/src/lib/catalog.ts`
  - `apps/web/src/experiences/create/{undo-history.ts,undo-history.test.ts}`
  - `apps/web/src/experiences/create/graph-studio/{manifest.ts,GraphStudio.tsx}`
  - `apps/web/src/experiences/create/geometry-studio/{manifest.ts,GeometryStudio.tsx}`
  - `apps/web/src/experiences/{registry.ts,registry.test.ts}`
  - `apps/web/src/pages/create/index.astro`

## 3. Lệnh kiểm tra đã chạy và kết quả

- `pnpm install`: liên kết `@toan1/visualization` vào `@toan1/web` (exit code 0).
- `pnpm lint`: pass (exit code 0).
- `pnpm format:check`: pass (exit code 0).
- `pnpm typecheck`: pass trên 6 workspace projects (`apps/web`: 52 files, 0 errors, 0 warnings, 0 hints).
- `pnpm test`: pass **46/46 tests** toàn workspace:
  - `@toan1/visualization`: 5 passed.
  - `@toan1/math-engine`: 17 passed.
  - `@toan1/experience-sdk`: 5 passed.
  - `@toan1/shared`: 2 passed.
  - `@toan1/api`: 2 passed.
  - `@toan1/web`: 15 passed (bao gồm `undo-history.test.ts` và `registry.test.ts`).
- `pnpm build`: pass — xuất 13 trang tĩnh tại `apps/web/dist/`, xác nhận `/create/graph-studio/index.html` và `/create/geometry-studio/index.html` có `canonical` + `JSON-LD`, bundle studio tách riêng (`GraphStudio` ~6.1 KB, `GeometryStudio` ~7.4 KB), không có Phaser/Three.js.
- HTTP smoke check: `/create/`, `/create/graph-studio/`, `/create/geometry-studio/` đều trả `HTTP 200`.

## 4. Rủi ro & lưu ý

- Xuất ảnh hiện hỗ trợ xuất SVG trực tiếp (`toan1-graph-studio.svg`, `toan1-geometry-studio.svg`); xuất PNG raster có thể bổ sung dễ dàng bằng canvas helper ở sprint sau nếu người dùng cần.
- Kiểm tra trực quan qua Chrome DevTools chưa chạy tự động do Chrome remote debugging chưa bật trong môi trường.

## 5. Hướng dẫn chạy thử

```bash
pnpm dev
```

Mở trình duyệt:

- `http://localhost:4321/create/`
- `http://localhost:4321/create/graph-studio/`
- `http://localhost:4321/create/geometry-studio/`

## 6. Đề xuất sprint tiếp theo

Sau khi chủ dự án duyệt Sprint 5, thực hiện **Sprint 6 — Play MVP**:

- Xây dựng `packages/game-engine` (`@toan1/game-engine`) và các game 2D đầu tiên:
  1. `Logic Puzzle` (React)
  2. `Geometry Challenge 2D` (dùng **Phaser** lazy-loaded chỉ tại route game)
  3. `Daily Challenge` kết nối tiến trình/điểm cục bộ (không yêu cầu tài khoản).
