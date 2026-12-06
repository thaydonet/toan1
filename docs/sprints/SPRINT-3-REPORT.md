# SPRINT 3 REPORT — `@toan1/math-engine`

**Dự án:** TOAN1.COM — Interactive Mathematics Universe  
**Sprint:** 3  
**Trạng thái:** **DONE** (toàn bộ acceptance criteria đạt)  
**Ngày hoàn thành:** 2026-12-04

---

## 1. Đã hoàn thành

- **Package `@toan1/math-engine` độc lập hoàn toàn với UI và Cloudflare runtime (`packages/math-engine/`):**
  - Không phụ thuộc React, Astro, Phaser, Three.js hay Cloudflare Workers (`0` runtime dependencies).
  - Tuyệt đối không dùng `eval` hoặc `new Function`.
- **Các module đã triển khai:**
  - `src/validation.ts`: giới hạn `MAX_EXPRESSION_LENGTH = 256`, `MAX_AST_DEPTH = 32`, `MAX_SAMPLES = 5000`, `MathEngineError` và các hàm kiểm tra số hữu hạn / khoảng hợp lệ.
  - `src/expression.ts`: tokenizer + recursive-descent parser + AST evaluator an toàn (`parseExpression`, `evaluateExpression`, `evaluateAst`, `formatAst`, `collectVariables`), hỗ trợ thứ tự ưu tiên chuẩn (`-x^2 === -(x^2)`, `2^3^2 === 512`), nhân ngầm an toàn (`2x`, `3(x+1)`, `(x+1)(x-1)`), hằng số (`pi`, `e`, `tau`), ký tự Unicode (`−`, `·`, `×`), danh sách hàm whitelist, và trả `NaN` cho vi phạm miền thực (`sqrt(-1)`, `ln(0)`, `1/0`, `asin(2)`).
  - `src/functions.ts`: `sampleFunction` lấy mẫu đồ thị, đếm `domainGaps`, và tách `segments` qua khoảng gián đoạn / tiệm cận đứng (`1/x`).
  - `src/calculus.ts`: `differentiate` (đạo hàm ký hiệu sơ cấp + `simplifyAst`), `numericalDerivative` (sai phân trung tâm), `numericalIntegral` (quy tắc Simpson hợp thành).
  - `src/numeric.ts`: `nearlyEqual`, `clamp`, `roundTo`, `findRootBisection`.
  - `src/vectors.ts`: các phép toán vector 2D (`addVectors`, `subtractVectors`, `scaleVector`, `dotProduct`, `vectorMagnitude`, `normalizeVector`, `angleBetweenVectors`) kèm bảo vệ vector `0`.
  - `src/serialization.ts`: `MATH_CONFIG_SCHEMA_VERSION = 1`, `serializeGraphConfig`, `deserializeGraphConfig`, `validateGraphConfig` (kiểm tra lại mọi biểu thức qua `parseExpression`).
- **Tài liệu đánh giá thư viện & giới hạn toán học:** `docs/MATH_ENGINE.md`.

## 2. File đã tạo / cập nhật

- Tài liệu: `docs/MATH_ENGINE.md`, `docs/sprints/SPRINT-3-PLAN.md`, `docs/sprints/SPRINT-3-REPORT.md`
- Package `@toan1/math-engine`:
  - `packages/math-engine/{package.json,tsconfig.json}`
  - `packages/math-engine/src/{index.ts,validation.ts,expression.ts,functions.ts,calculus.ts,numeric.ts,vectors.ts,serialization.ts}`
  - `packages/math-engine/src/{expression.test.ts,functions.test.ts,calculus.test.ts,numeric-vectors-serialization.test.ts}`
- Workspace: `pnpm-lock.yaml`

## 3. Lệnh kiểm tra đã chạy và kết quả

- `pnpm install`: đăng ký `@toan1/math-engine` vào workspace (exit code 0).
- `pnpm lint`: pass (exit code 0).
- `pnpm format:check`: pass (exit code 0).
- `pnpm typecheck`: pass — `@toan1/shared`, `@toan1/experience-sdk`, `@toan1/math-engine`, `@toan1/api` (`tsc --noEmit`) và `@toan1/web` (`astro check && tsc --noEmit`: 37 files, 0 errors, 0 warnings, 0 hints).
- `pnpm test`: pass **36/36 tests** trên toàn workspace:
  - `@toan1/math-engine`: **17 passed** across 4 test files (`expression.test.ts`: 6, `functions.test.ts`: 4, `calculus.test.ts`: 4, `numeric-vectors-serialization.test.ts`: 3).
  - `@toan1/experience-sdk`: 5 passed.
  - `@toan1/shared`: 2 passed.
  - `@toan1/api`: 2 passed.
  - `@toan1/web`: 10 passed.
- `pnpm build`: pass (build toàn bộ packages & 8 trang tĩnh của `@toan1/web`).

## 4. Giới hạn đã ghi nhận & lưu ý

- Xem chi tiết ở `docs/MATH_ENGINE.md`: chỉ hỗ trợ tập số thực, dùng chuẩn dấu phẩy động IEEE-754, không thay thế CAS toàn diện (không tích phân ký hiệu, không đạo hàm ký hiệu cho hàm không trơn như `abs`), và giới hạn chiều dài chuỗi `256`, độ sâu AST `32`, số mẫu `5000`.
- Lưu ý trong quá trình kiểm thử: đã sửa tokenizer không cho phép nhân ngầm giữa định danh lạ và dấu `(` để mọi lời gọi hàm lạ như `alert(1)` hay `unknownFn(x)` luôn bị từ chối rõ ràng bằng `MathEngineError`.

## 5. Hướng dẫn chạy kiểm thử

```bash
pnpm --filter @toan1/math-engine test
pnpm --filter @toan1/math-engine typecheck
```

## 6. Đề xuất sprint tiếp theo

Sau khi chủ dự án duyệt Sprint 3, thực hiện **Sprint 4 — Explore MVP**:

- Xây dựng 3 trải nghiệm Explore cốt lõi dùng `@toan1/math-engine` + `@toan1/experience-sdk` + JSXGraph/SVG:
  1. `Function Explorer`
  2. `Tangent & Derivative`
  3. `Vector Playground`
- Bảo đảm thao tác chạm trên mobile, nút reset, hướng dẫn ngắn, giải thích và fallback khi renderer gặp lỗi.
