# `@toan1/math-engine` — Kiến trúc, Đánh giá Thư viện & Giới hạn Toán học

Tài liệu kỹ thuật cho `@toan1/math-engine` (Sprint 3), tuân thủ Mục 4.4 của [MASTER_SPEC.md](MASTER_SPEC.md) và [ADR 0004](ADR/0004-math-engine-isolation.md).

---

## 1. Đánh giá Dependency, Giấy phép & Tương thích Runtime

| Tiêu chí                                 | `mathjs` (thư viện ngoài)                                     | Core AST Engine thuần TypeScript (được chọn cho MVP)                                                          |
| ---------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Giấy phép                                | Apache-2.0                                                    | Nội bộ dự án (0 runtime dependencies)                                                                         |
| Bundle impact                            | Lớn (~150–200 KB min+gzip nếu không tree-shake kỹ)            | Rất nhỏ (~8–12 KB trước nén, zero transitive deps)                                                            |
| Browser & Cloudflare Workers (`workerd`) | Chạy được với cấu hình phù hợp                                | Chạy thuần JS chuẩn ES2022 ở mọi runtime (Browser, Node, Workers)                                             |
| An toàn sandbox (`eval`/`new Function`)  | Cần giới hạn scope/symbols thủ công để tránh prototype access | Chỉ tạo AST node trong whitelist; không truy cập object property, không gán biến, không `eval`/`new Function` |
| CAS chuyên sâu                           | Chỉ có `derivative`/`simplify` cơ bản                         | Đạo hàm sơ cấp cho tập hàm chuẩn; khi cần CAS/tích phân ký hiệu phức tạp sẽ nối compute service qua adapter   |

**Quyết định:** Sử dụng **Zero-Dependency Safe AST Engine** cho `@toan1/math-engine` ở giai đoạn MVP để kiểm soát tuyệt đối bảo mật parser, bundle size trên di động và khả năng chạy đồng nhất ở Browser lẫn Cloudflare Workers. Kiến trúc module cho phép gắn thêm adapter tới thư viện ngoài hoặc Compute Service riêng (Mục 4.10) khi mở rộng sau MVP.

---

## 2. Phạm vi hỗ trợ

### Hằng số & Hàm được phép (Whitelist)

- **Hằng số:** `pi`, `e`, `tau` (`2*pi`)
- **Toán tử:** `+`, `-`, `*`, `/`, `^` (kết hợp phải: `2^3^2 = 512`), dấu trừ một ngôi (`-x^2 = -(x^2)`), nhân ngầm (`2x`, `3(x+1)`, `(x+1)(x-1)`, `2sin(x)`), ký tự Unicode (`−`, `·`, `×`).
- **Hàm 1 biến:** `sin`, `cos`, `tan`, `asin`, `acos`, `atan`, `sinh`, `cosh`, `tanh`, `sqrt`, `cbrt`, `abs`, `ln`, `log` (log tự nhiên), `log10`, `log2`, `exp`, `floor`, `ceil`, `round`, `sign`.
- **Hàm nhiều biến:** `min(...)`, `max(...)`, `pow(a, b)`.

### Modules cung cấp

1. `expression`: `parseExpression`, `evaluateExpression`, `formatAst`, `collectVariables`.
2. `functions`: `sampleFunction` (lấy mẫu, thống kê `domainGaps`, tách `segments` qua khoảng gián đoạn/tiệm cận đứng).
3. `calculus`: `differentiate` (đạo hàm sơ cấp + rút gọn), `numericalDerivative`, `numericalIntegral` (Composite Simpson).
4. `numeric`: `nearlyEqual`, `clamp`, `roundTo`, `findRootBisection`.
5. `vectors`: `addVectors`, `subtractVectors`, `scaleVector`, `dotProduct`, `vectorMagnitude`, `normalizeVector`, `angleBetweenVectors`.
6. `serialization`: `serializeGraphConfig`, `deserializeGraphConfig` (`schemaVersion: 1`).
7. `validation`: `MAX_EXPRESSION_LENGTH` (256), `MAX_AST_DEPTH` (32), `MAX_SAMPLES` (5000), `MathEngineError`.

---

## 3. Giới hạn toán học & Ràng buộc đã biết

1. **Chỉ hỗ trợ số thực (Real numbers):** Biểu thức vi phạm miền thực như `sqrt(-1)`, `ln(0)`, `1/0`, `asin(2)` trả về `NaN` khi tính giá trị (không hỗ trợ số phức `i`).
2. **Độ chính xác dấu phẩy động IEEE-754:** Các phép toán sử dụng `number` 64-bit của JavaScript; so sánh kết quả số học nên dùng `nearlyEqual` với sai số (`absTol`, `relTol`) thay vì `===`.
3. **Không phải CAS toàn diện:** `differentiate` hỗ trợ quy tắc tổng/hiệu/tích/thương/lũy thừa và đạo hàm hàm hợp cho `sin`, `cos`, `tan`, `exp`, `ln`, `sqrt`, `abs` chưa hỗ trợ (`abs` không khả vi tại `0` và hiện ném `UNSUPPORTED_OPERATION` khi lấy đạo hàm ký hiệu). Không hỗ trợ tích phân ký hiệu hay rút gọn lượng giác phức tạp.
4. **Heuristic tách tiệm cận đứng:** `sampleFunction` tách đoạn khi gặp `NaN`/vô cùng hoặc bước nhảy lớn có đổi dấu; các điểm gián đoạn rất hẹp giữa hai bước mẫu có thể cần tăng `samples`.
5. **Giới hạn bảo vệ tài nguyên:** Chuỗi biểu thức vượt `256` ký tự, AST sâu hơn `32` tầng, hoặc yêu cầu `samples > 5000` sẽ bị từ chối bằng `MathEngineError`.
