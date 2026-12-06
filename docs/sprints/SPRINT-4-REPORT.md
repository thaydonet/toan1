# SPRINT 4 REPORT — Explore MVP

**Dự án:** TOAN1.COM — Interactive Mathematics Universe  
**Sprint:** 4  
**Trạng thái:** **DONE** (toàn bộ acceptance criteria đạt)  
**Ngày hoàn thành:** 2026-12-04

---

## 1. Đã hoàn thành

- **Liên kết `@toan1/math-engine` vào `@toan1/web` (`apps/web/package.json`)** và xây dựng tầng tính toán Explore (`apps/web/src/experiences/explore/explore-math.ts`) cùng thành phần đồ thị SVG 2D hỗ trợ chạm/kéo (`apps/web/src/components/experience/MathBoard2D.tsx`).
- **Xây dựng hoàn chỉnh 3 trải nghiệm Explore MVP (không dùng Three.js/Phaser, không dùng `eval`/`new Function`):**
  1. **Function Explorer** (`/explore/function-explorer/`):
     - Chọn nhanh 5 mẫu hàm (`a*sin(b*x) + c`, `a*x^2 + b*x + c`, `a*x^3 - 3*x + c`, `a/(x - b) + c`, `a*sqrt(x - b) + c`) hoặc tự nhập biểu thức an toàn.
     - Thanh trượt `a`, `b`, `c`, kéo trực tiếp điểm dò `x` bằng chuột/cảm ứng (`Pointer Events`), hiển thị lỗi cú pháp/miền xác định thân thiện và tự tách nhánh tiệm cận.
  2. **Tangent & Derivative** (`/explore/tangent-derivative/`):
     - Kéo trực tiếp điểm tiếp xúc $(x_0, f(x_0))$ trên đồ thị hoặc thanh trượt `x₀`.
     - Tính đạo hàm ký hiệu `differentiate` + `formatAst` (tự động fallback sang `numericalDerivative` cho hàm không trơn như `abs(x)`), hiển thị hệ số góc, trạng thái đồng biến/nghịch biến/cực trị và bật/tắt đồ thị $f'(x)$.
  3. **Vector Playground** (`/explore/vector-playground/`):
     - Kéo trực tiếp đầu mút vector $\vec{u}$ và $\vec{v}$ trên mặt phẳng tọa độ (hỗ trợ bật/tắt bắt lưới `0.5` và thanh trượt).
     - Chế độ hiển thị `u + v` (quy tắc hình bình hành), `u - v`, hoặc `u, v`; tính độ dài, tích vô hướng, góc giữa hai vector và nhận diện vuông góc `90°`.
- **Trải nghiệm sư phạm & chia sẻ:** Cả 3 trải nghiệm đều có câu hỏi gợi tò mò, nhiệm vụ khám phá, phần `<details>` giải thích công thức, nút đặt lại mặc định, nút chia sẻ cấu hình qua URL (được kiểm tra & clamp an toàn) và liên kết chéo giữa các trải nghiệm.
- **Đăng ký & Catalog:** Cập nhật `apps/web/src/experiences/registry.ts` và `apps/web/src/lib/catalog.ts` để các card trên trang chủ và `/explore/` dẫn thẳng tới 3 route thực tế.

## 2. File đã tạo / cập nhật

- Tài liệu: `docs/sprints/SPRINT-4-PLAN.md`, `docs/sprints/SPRINT-4-REPORT.md`
- Hạ tầng Explore & Shell:
  - `apps/web/package.json`, `pnpm-lock.yaml`
  - `apps/web/src/styles/components.css`, `apps/web/src/lib/catalog.ts`
  - `apps/web/src/components/experience/MathBoard2D.tsx`
  - `apps/web/src/experiences/explore/{explore-math.ts,explore-math.test.ts}`
- 3 Trải nghiệm Explore:
  - `apps/web/src/experiences/explore/function-explorer/{manifest.ts,FunctionExplorer.tsx}`
  - `apps/web/src/experiences/explore/tangent-derivative/{manifest.ts,TangentDerivative.tsx}`
  - `apps/web/src/experiences/explore/vector-playground/{manifest.ts,VectorPlayground.tsx}`
- Registry & Tests:
  - `apps/web/src/experiences/{registry.ts,registry.test.ts}`

## 3. Lệnh kiểm tra đã chạy và kết quả

- `pnpm install`: liên kết `@toan1/math-engine` vào `@toan1/web` (exit code 0).
- `pnpm lint`: pass (exit code 0).
- `pnpm format:check`: pass (exit code 0).
- `pnpm typecheck`: pass trên 5 workspace projects (`apps/web`: 46 files, 0 errors, 0 warnings, 0 hints).
- `pnpm test`: pass **40/40 tests** toàn workspace (`packages/shared`: 2, `packages/experience-sdk`: 5, `packages/math-engine`: 17, `apps/api`: 2, `apps/web`: 14 trong đó có 4 test mới trong `explore-math.test.ts`).
- `pnpm build`: pass — xuất 11 trang tĩnh tại `apps/web/dist/`, bao gồm `/explore/function-explorer/index.html`, `/explore/tangent-derivative/index.html`, `/explore/vector-playground/index.html` (đều có `canonical` + `JSON-LD`), bundle từng trải nghiệm tách riêng (~6.8–9.2 KB), không có chunk Phaser/Three.js.
- HTTP smoke check: `/explore/function-explorer/`, `/explore/tangent-derivative/`, `/explore/vector-playground/` đều trả `HTTP 200`.

## 4. Rủi ro & lưu ý

- Kéo chạm trên điện thoại chỉ khóa `touch-action: none` trên các handle kéo và SVG khi đang kéo, còn toàn bộ trang vẫn cuộn tự nhiên; các thanh trượt luôn sẵn sàng ở dưới canvas.
- Kiểm tra trực quan Chrome DevTools tiếp tục chưa chạy được trong môi trường hiện tại do Chrome chưa bật remote debugging (`DevToolsActivePort`).

## 5. Hướng dẫn chạy thử

```bash
pnpm dev
```

Mở trình duyệt:

- `http://localhost:4321/explore/function-explorer/`
- `http://localhost:4321/explore/tangent-derivative/`
- `http://localhost:4321/explore/vector-playground/`

## 6. Đề xuất sprint tiếp theo

Sau khi chủ dự án duyệt Sprint 4, thực hiện **Sprint 5 — Visualization & Create Studio**:

- Xây dựng package/module visualization adapter thống nhất và hai studio đầu tiên:
  1. **Graph Studio** (`/create/graph-studio/`): vẽ nhiều đồ thị cùng lúc, tùy chỉnh màu/miền nhìn, lưu/khôi phục qua `serializeGraphConfig` (`@toan1/math-engine`) và chia sẻ URL an toàn.
  2. **Geometry Studio** (`/create/geometry-studio/`): dựng điểm, đoạn thẳng, đường tròn, vector cơ bản với undo/reset và xuất SVG/PNG.
