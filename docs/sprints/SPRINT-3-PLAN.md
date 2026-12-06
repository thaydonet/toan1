# SPRINT 3 PLAN — `@toan1/math-engine`

**Dự án:** TOAN1.COM — Interactive Mathematics Universe  
**Sprint:** 3  
**Tham chiếu:** `docs/MASTER_SPEC.md` (Mục 4.4, 11, 12, 13) & `docs/ADR/0004-math-engine-isolation.md`  
**Trạng thái:** Đang thực hiện

---

## 1. Mục tiêu

Xây dựng package lõi `@toan1/math-engine` hoàn toàn độc lập với React, Astro, Phaser và Cloudflare Workers runtime; cung cấp bộ parse biểu thức toán học an toàn (tuyệt đối không `eval`/`new Function`), lấy mẫu đồ thị xử lý miền xác định/tiệm cận, đạo hàm sơ cấp + giải tích số, tiện ích vector 2D, tiện ích số học và serialization cấu hình đồ thị có schema version.

## 2. Phạm vi

- Tài liệu đánh giá dependency/giấy phép, phạm vi hỗ trợ và giới hạn toán học tại `docs/MATH_ENGINE.md`.
- Package `packages/math-engine` không có runtime dependencies ngoài:
  - `validation.ts`: giới hạn an toàn (`MAX_EXPRESSION_LENGTH`, `MAX_AST_DEPTH`, `MAX_SAMPLES`), `MathEngineError` và kiểm tra số hữu hạn / khoảng giá trị.
  - `expression.ts`: tokenizer + recursive-descent parser + AST evaluator an toàn (`parseExpression`, `evaluateExpression`, `formatAst`, `collectVariables`).
  - `functions.ts`: `sampleFunction` trả về điểm lấy mẫu và tách đoạn liên tục qua khoảng đứt miền xác định hoặc nhảy dấu tiệm cận đứng.
  - `calculus.ts`: `differentiate` (đạo hàm sơ cấp + rút gọn đại số), `numericalDerivative` (sai phân trung tâm), `numericalIntegral` (quy tắc Simpson hợp thành).
  - `numeric.ts`: `nearlyEqual`, `clamp`, `roundTo`, `findRootBisection`.
  - `vectors.ts`: phép toán vector 2D (`add`, `subtract`, `scale`, `dot`, `magnitude`, `normalize`, `angleBetween`).
  - `serialization.ts`: `serializeGraphConfig` / `deserializeGraphConfig` có `schemaVersion: 1` và kiểm tra lại biểu thức bằng `parseExpression`.
- Bộ unit test chi tiết cho trường hợp chuẩn, miền xác định, độ chính xác số học và input độc hại/lỗi.

## 3. Ngoài phạm vi

- Không xây dựng CAS đầy đủ (không tích phân ký hiệu tổng quát, không biến đổi ma trận/số phức).
- Không phụ thuộc React, Astro, JSXGraph, Phaser hoặc Cloudflare.
- Không tích hợp trực tiếp vào UI Explore/Create trong Sprint 3 (thuộc Sprint 4–5).

## 4. File / module dự kiến

- `docs/MATH_ENGINE.md`, `docs/sprints/SPRINT-3-PLAN.md`, `docs/sprints/SPRINT-3-REPORT.md`
- `packages/math-engine/{package.json,tsconfig.json}`
- `packages/math-engine/src/{index.ts,validation.ts,expression.ts,functions.ts,calculus.ts,numeric.ts,vectors.ts,serialization.ts}`
- `packages/math-engine/src/{expression.test.ts,functions.test.ts,calculus.test.ts,numeric-vectors-serialization.test.ts}`

## 5. Acceptance Criteria

- [ ] `@toan1/math-engine` không phụ thuộc React, Astro, Phaser, Cloudflare và không dùng `eval`/`new Function`.
- [ ] Parse an toàn: đúng thứ tự ưu tiên (`-x^2`, `2^3^2`), nhân ngầm (`2x`, `3(x+1)`), hàm/hằng số trong whitelist; từ chối chuỗi quá dài, lồng ngoặc quá sâu, truy cập thuộc tính (`a.b`), phép gán (`x=1`), hàm lạ.
- [ ] `sampleFunction` xử lý đúng khoảng trống miền xác định (`sqrt(x)`, `ln(x)`) và tách đoạn qua tiệm cận (`1/x`).
- [ ] Đạo hàm ký hiệu khớp đạo hàm số học; tích phân Simpson đạt độ chính xác cao trên các hàm trơn.
- [ ] Serialization có schema version và từ chối payload sai version hoặc chứa biểu thức không hợp lệ.
- [ ] `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`, `pnpm build` đều pass.

## 6. Test Plan

- `expression.test.ts`: kiểm tra ưu tiên toán tử, nhân ngầm, ký tự Unicode (`−`, `·`, `×`), hằng/hàm, lỗi miền (`sqrt(-1)`, `ln(0)`, `1/0`, `asin(2)` -> `NaN`), và từ chối input độc hại/sai cú pháp.
- `functions.test.ts`: kiểm tra lấy mẫu đa thức/lượng giác, `domainGaps` với `sqrt(x)` và `ln(x)`, tách `segments` với `1/x`, và lỗi tham số đầu vào.
- `calculus.test.ts`: đối chiếu `differentiate` với sai phân trung tâm trên đa thức, tích, thương, hàm hợp (`sin`, `cos`, `tan`, `exp`, `ln`, `sqrt`); kiểm tra `numericalIntegral` với giá trị giải tích $\int_0^\pi \sin(x)\,dx = 2$ và $\int_0^2 x^3\,dx = 4$.
- `numeric-vectors-serialization.test.ts`: kiểm tra `nearlyEqual`, `findRootBisection`, các phép toán vector 2D (gồm vector 0), và roundtrip/validation của `serializeGraphConfig` / `deserializeGraphConfig`.

## 7. Rủi ro và phương án xử lý

| Rủi ro                                                            | Phương án xử lý                                                                                                                                                    |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Quy tắc lũy thừa $u^v$ trong đạo hàm gặp cơ số âm hoặc số mũ hằng | Xử lý riêng trường hợp số mũ hằng $u^k$ ($k \cdot u^{k-1} \cdot u'$) trước trường hợp tổng quát $u^v (\dots + \ln(u)\cdot v')$.                                    |
| Nhân ngầm giữa tên hàm (`sin`) và biến (`x`) hoặc hằng số         | Tokenizer nhận diện từ khóa dài nhất; chỉ chèn nhân ngầm sau số, biến/hằng số hoặc `)` khi token sau là `(`, số hoặc định danh, không áp dụng giữa tên hàm và `(`. |
| Nối liền hai nhánh đồ thị qua tiệm cận đứng như `1/x`             | Phát hiện bước nhảy đổi dấu hoặc vượt ngưỡng `maxAbsValue` trong `sampleFunction` và tách `segments`.                                                              |
