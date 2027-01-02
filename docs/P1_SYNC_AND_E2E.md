# P1 · Đồng bộ tiến độ và kiểm thử trình duyệt

## Phát hành

Tiếp tục sau [P0](P0_PROGRESS_AND_ARENA.md). Áp dụng [0019_learning_cursor.sql](../apps/api/migrations/0019_learning_cursor.sql) lên D1 đích, rồi cập nhật API trước web. Migration bổ sung chỉ mục theo người dùng cho bảng sự kiện hiện có. Không cần chuyển đổi dữ liệu cũ.

## Luồng đồng bộ

- Web gửi `ownerId`, `events` và `cursor` tới `POST /api/v1/learning/progress/sync`. Lần đầu gửi `cursor: null`. Các client cũ bỏ hẳn trường này vẫn nhận phản hồi đầy đủ.
- API trả tối đa 100 sự kiện theo thứ tự ghi, kèm `cursor`, `hasMore`, `syncedCount` và `streak`. Mốc là ID sự kiện cuối cùng trong trang của tài khoản đó. API tra thứ tự ghi bằng SQLite rowid để nhận cả bài làm ngoại tuyến có thời gian tạo cũ. Dữ liệu là nhật ký chỉ thêm mới. Khi không tìm thấy mốc, API đọc từ đầu.
- Web chỉ lưu mốc sau khi ghi tiến độ trên thiết bị. Danh sách ID đã xác nhận được lưu cùng mốc. Khi lịch sử cục bộ bị xóa, web tải lại dữ liệu. Sau lỗi mạng, trình duyệt thử lại khi nhận sự kiện online, khi mở lại bài học hoặc khi bấm đồng bộ.
- Mỗi lô web có tối đa 100 sự kiện. API vẫn hỗ trợ tối đa 500 sự kiện trong giới hạn 2 MiB. Repository D1 ghép 10 dòng mỗi câu INSERT và chạy các câu trong một batch. Khóa chính theo tài khoản và ID sự kiện giúp gửi lại không tạo bản sao.
- Khi ghi mới, D1 tính số sao và ngày hoạt động theo múi giờ Việt Nam. Truy vấn này vẫn tổng hợp trên lịch sử của tài khoản nhưng không chuyển toàn bộ đáp án đến Worker.

## Kiểm thử

Chạy từ thư mục gốc sau khi cài dependencies.

```sh
pnpm test
pnpm --filter @toan1/web build
pnpm exec playwright install chromium --only-shell
pnpm test:e2e
```

Playwright mở bản build Astro tại `127.0.0.1:4328`. Nếu đã có Chromium, có thể chỉ định tệp thực thi bằng `PLAYWRIGHT_CHROMIUM_EXECUTABLE`. Bài kiểm thử chuyển yêu cầu API tới handler thật với kho dữ liệu trong bộ nhớ riêng từng ca. Các kết nối ngoài bị chặn. Kiểm thử D1 trong `apps/api/d1.integration.test.mjs` dùng Wrangler cục bộ, chạy trong `pnpm test`.
