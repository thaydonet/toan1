# SPRINT 4 PLAN — Explore MVP

**Dự án:** TOAN1.COM — Interactive Mathematics Universe  
**Sprint:** 4  
**Tham chiếu:** `docs/MASTER_SPEC.md` (Mục 2.2, 3, 11, 12, 13)  
**Trạng thái:** Đang thực hiện

---

## 1. Mục tiêu

Xây dựng 3 trải nghiệm Explore cốt lõi đầu tiên của MVP (`Function Explorer`, `Tangent & Derivative`, `Vector Playground`) sử dụng `@toan1/math-engine` và `@toan1/experience-sdk`, chạy mượt trên cả chuột lẫn cảm ứng điện thoại (Pointer Events + sliders), có câu hỏi gợi tò mò, nhiệm vụ khám phá, giải thích ngắn, công thức mở rộng, nút đặt lại và chia sẻ cấu hình qua URL an toàn.

## 2. Phạm vi

- Thêm `@toan1/math-engine` vào `apps/web`.
- Xây dựng helper toán học thuần túy cho Explore (`apps/web/src/experiences/explore/explore-math.ts`) và thành phần đồ thị SVG 2D hỗ trợ chạm/kéo (`apps/web/src/components/experience/MathBoard2D.tsx`).
- Xây dựng 3 trải nghiệm hoàn chỉnh theo chuẩn `ExperienceManifest`:
  1. **Function Explorer** (`/explore/function-explorer/`): chọn preset hoặc nhập hàm an toàn, chỉnh tham số $a, b, c$, kéo điểm dò $x_p$, quan sát miền xác định / tách đoạn tiệm cận.
  2. **Tangent & Derivative** (`/explore/tangent-derivative/`): kéo trực tiếp điểm tiếp xúc $(x_0, f(x_0))$ trên đồ thị hoặc slider, xem tiếp tuyến, công thức đạo hàm $f'(x)$ (từ `differentiate` hoặc fallback số học), chiều biến thiên và bật/tắt đồ thị $f'(x)$.
  3. **Vector Playground** (`/explore/vector-playground/`): kéo trực tiếp đầu mút 2 vector $\vec{u}, \vec{v}$ trên mặt phẳng (hoặc dùng slider), bật/tắt lưới snap `0.5`, chọn chế độ $\vec{u} + \vec{v}$ (quy tắc hình bình hành), $\vec{u} - \vec{v}$, hoặc $\vec{u}, \vec{v}$, xem độ dài, tích vô hướng, góc giữa hai vector và trạng thái vuông góc.
- Đăng ký vào `apps/web/src/experiences/registry.ts`, cập nhật đường dẫn từ trang chủ (`catalog.ts`) sang đúng route thực tế, và viết unit tests.

## 3. Ngoài phạm vi

- Không thêm 3D / Three.js hoặc Phaser (thuộc Sprint 6 & Sprint 10).
- Không xây Create Studio đa lớp hoặc xuất PNG/SVG (Sprint 5).
- Không xây backend D1/Worker endpoints (Sprint 7).

## 4. File / module dự kiến

- `docs/sprints/SPRINT-4-PLAN.md`, `docs/sprints/SPRINT-4-REPORT.md`
- `apps/web/package.json`, `apps/web/src/styles/components.css`, `apps/web/src/lib/catalog.ts`
- `apps/web/src/components/experience/MathBoard2D.tsx`
- `apps/web/src/experiences/explore/explore-math.ts`, `explore-math.test.ts`
- `apps/web/src/experiences/explore/function-explorer/{manifest.ts,FunctionExplorer.tsx}`
- `apps/web/src/experiences/explore/tangent-derivative/{manifest.ts,TangentDerivative.tsx}`
- `apps/web/src/experiences/explore/vector-playground/{manifest.ts,VectorPlayground.tsx}`
- `apps/web/src/experiences/registry.ts`, `apps/web/src/experiences/registry.test.ts`

## 5. Acceptance Criteria

- [ ] Thay đổi tham số, nhập biểu thức hoặc kéo điểm/vector cập nhật đồ thị chính xác trong phạm vi hỗ trợ của `@toan1/math-engine`.
- [ ] Mọi input biểu thức và tham số URL được validate an toàn qua `parseExpression` / clamp; tuyệt đối không `eval`/`new Function`.
- [ ] Có câu hỏi gợi tò mò, nhiệm vụ khám phá, công thức mở rộng, nút Reset và nút Copy Share URL hoạt động.
- [ ] Hỗ trợ thao tác kéo cảm ứng (`Pointer Events`) mà không khóa cuộn trang trên mobile; không tràn ngang.
- [ ] Có fallback / thông báo lỗi rõ ràng khi biểu thức sai cú pháp hoặc vi phạm miền xác định.
- [ ] `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`, `pnpm build` pass và 3 route mới trả `HTTP 200`.

## 6. Test Plan

- `explore-math.test.ts`: kiểm tra `computeFunctionView` (lấy mẫu, `domainGaps` với `sqrt(x)`, tách nhánh `1/x`, bắt lỗi cú pháp), `computeTangentView` (đạo hàm ký hiệu + fallback số học cho `abs(x)` + chiều biến thiên), `computeVectorView` ($\vec{u}+\vec{v}$, $\vec{u}-\vec{v}$, tích vô hướng, góc, vuông góc, vector 0), và `encodeShareParams`/`readNumericParam`.
- `registry.test.ts`: kiểm tra đủ 3 Explore MVP + 2 fixture có loader hợp lệ.
- Chạy `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`, `pnpm build` và HTTP check cho `/explore/function-explorer/`, `/explore/tangent-derivative/`, `/explore/vector-playground/`.

## 7. Rủi ro và phương án xử lý

| Rủi ro                                                                          | Phương án xử lý                                                                                                                                               |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kéo trên màn hình điện thoại làm cuộn trang thay vì kéo điểm/vector             | Chỉ đặt `touch-action: none` lên handle/vùng tương tác kéo trực tiếp, giữ slider rõ ràng phía dưới để thao tác một tay.                                       |
| Biểu thức người dùng nhập sai cú pháp hoặc không lấy đạo hàm ký hiệu được       | `computeFunctionView` và `computeTangentView` luôn bắt `MathEngineError`, trả lỗi thân thiện hoặc tự động chuyển sang đạo hàm số học (`numericalDerivative`). |
| Query URL do người khác chia sẻ chứa tham số vượt ngưỡng hoặc biểu thức độc hại | Dùng `readNumericParam` giới hạn min/max và `parseExpression` kiểm tra whitelist trước khi render.                                                            |
