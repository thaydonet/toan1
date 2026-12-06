# ADR 0004: Tách Biệt Math Engine và Cấm Thực Thi Mã Động

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-04

## Bối cảnh

TOAN1 cho phép người dùng nhập biểu thức toán học, thay đổi tham số, vẽ đồ thị và kiểm tra lời giải. Việc dùng `eval` hoặc `new Function` trên chuỗi nhập từ người dùng tạo rủi ro bảo mật nghiêm trọng (XSS/code injection) và trộn lẫn logic toán với React/Astro gây khó kiểm thử.

## Quyết định

1. Toàn bộ logic toán học cốt lõi sẽ nằm trong package độc lập `@toan1/math-engine` (triển khai ở Sprint 3), **không phụ thuộc** React, Astro, Phaser hay Cloudflare runtime.
2. **Tuyệt đối cấm** sử dụng `eval`, `new Function` hoặc thực thi mã JavaScript tùy ý từ input người dùng hoặc nội dung MDX.
3. Kết quả tính toán quan trọng và kết quả từ AI (ở các sprint sau) phải có kiểm thử độc lập hoặc nêu rõ trạng thái chưa xác minh.

## Hệ quả

- **Tích cực:** Logic toán chạy được đồng nhất trên browser, Cloudflare Worker và Vitest; an toàn trước input độc hại.
- **Ràng buộc:** Phải xây dựng parser/evaluator an toàn thông qua thư viện toán được kiểm soát và định nghĩa rõ giới hạn miền hỗ trợ.
