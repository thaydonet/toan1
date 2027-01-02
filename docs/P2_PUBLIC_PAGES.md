# P2 · Hiệu năng trang công khai

Tiếp nối [P1](P1_SYNC_AND_E2E.md). P2 dùng lại schema của P1. Nếu triển khai cả ba đợt, áp dụng migration 0018 và 0019 theo thứ tự, cập nhật Worker API rồi mới phát hành web.

## Tải trang

- Thanh điều hướng chỉ khởi động chuông thông báo khi có tài khoản và token. Đăng xuất hoặc đổi người dùng sẽ tháo chuông cũ. Trang làm bài thi vẫn tắt thông báo.
- Mã lưu tiến độ THCS và THPT đọc thông tin tài khoản và khóa lưu trữ riêng, tránh tải React và toàn bộ mục lục chỉ để đánh dấu hoàn thành.
- 122 bài THPT bắt đầu tải trắc nghiệm khi còn cách vùng hiển thị 400 px. Trình duyệt tạo câu hỏi sau khi tải xong để thứ tự đáp án hiển thị khớp với đáp án được chấm. Phần này cần JavaScript.
- Kho D1 được chia theo chức năng trong `apps/api/src/repositories/d1/`. Các tuyến API tiếp tục dùng `createD1Repository`. Bộ kiểm thử D1 chạy trên cơ sở dữ liệu tạm của Wrangler.

## Kiểm tra hồi quy

Chạy `pnpm build` rồi `pnpm test:e2e` từ thư mục gốc. Xem hướng dẫn Chromium trong P1. [Kiểm thử trang công khai](../tests/e2e/public-pages.spec.ts) đo tổng kích thước các tệp JavaScript cùng nguồn sau giải nén ở màn hình 390 × 844, khi chưa đăng nhập và chưa cuộn trang. Phép đo loại trừ script nội tuyến và dịch vụ ngoài, không đại diện cho tổng dung lượng mạng.

| Trang           | Trước P2 (byte) | Sau P2 (byte) | Ngưỡng CI (byte) |
| --------------- | --------------: | ------------: | ---------------: |
| Trang chủ       |          251467 |        246531 |           265000 |
| Giới thiệu      |          235636 |          5427 |            15000 |
| Mệnh đề, lớp 10 |         1019084 |         13060 |            30000 |

Kiểm thử xác nhận trang trả HTTP 200, có tiêu đề và URL chính tắc, không tràn ngang ở 320, 390, 768, 1024 và 1440 px. Sau phép đo, Playwright cuộn tới trắc nghiệm và chọn một đáp án. Ca riêng kiểm tra chuông, số thông báo chưa đọc, vị trí hộp thông báo và đăng xuất trên màn hình 320 px.
