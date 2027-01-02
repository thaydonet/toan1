
# Phát hành tiến độ cá nhân và thi xếp hạng

## Thứ tự cập nhật

1. Kiểm tra danh sách migration trên D1 đích. Áp dụng [0018_ranked_arena.sql](../apps/api/migrations/0018_ranked_arena.sql) một lần sau các migration hiện có. Tệp thêm bảng phiên và cột `verified` mặc định bằng 0 cho kết quả cũ.
2. Cập nhật API Worker có binding `DB`, sau đó cập nhật web. API mới từ chối các yêu cầu chỉ gửi điểm từ web cũ. Nếu cần quay lại, giữ schema mở rộng và khôi phục web trước API.
3. Mở Đấu trường Toán, chọn lớp và **Thi xếp hạng**. Thử nộp một lượt, tải lại bảng điểm rồi chuyển lớp để kiểm tra phạm vi kết quả.
4. Kiểm tra trên cùng trình duyệt với hai tài khoản và một phiên khách. Đánh dấu bài đã học, đổi tài khoản, kiểm tra lại lịch sử và đăng nhập lại tài khoản ban đầu.

## Quy tắc dữ liệu

- Tiến độ mới dùng khóa riêng cho từng tài khoản và khách. Khóa khách cũ có thể chứa dữ liệu của nhiều người nên được giữ nguyên, không tự động hiển thị hoặc nhập vào tài khoản. Dữ liệu đã đồng bộ trước đây trên D1 vẫn thuộc tài khoản đã ghi. Bản cập nhật không thể xác định lại chủ sở hữu của dữ liệu đã trộn.
- Đồng bộ tiến độ từ web mới gửi `ownerId` để API kiểm tra với phiên đăng nhập. Lịch sử thi THCS, dấu hoàn thành THCS và THPT vẫn lưu trên thiết bị.
- Các game chơi đơn giữ kỷ lục trên thiết bị. Bảng thi trực tuyến chỉ nhận kết quả từ phiên do server cấp. Người chơi có thể dùng biệt danh công khai, kể cả khi chưa đăng nhập.
- `POST /api/v1/arena/sessions` nhận `grade` từ `lop-1` đến `lop-12`. Server chọn 10 câu, giữ đáp án trong D1, giới hạn 5 phút. Phiên hết hạn được dọn khi tạo phiên mới.
- `POST /api/v1/arena/runs` nhận `sessionId`, mảng `answers` gồm 10 chỉ số từ 0 đến 3 và `nickname` tùy chọn. Mỗi câu đúng được 10 điểm. Mã phiên là khóa duy nhất của kết quả. Nộp lại, đổi tài khoản hoặc quá hạn trả về HTTP 409.
- `GET /api/v1/arena/leaderboard?grade=lop-1&format=ranked` trả về kết quả đã xác minh, ưu tiên điểm cao rồi thời gian ngắn. Bảng xếp hạng tính theo lượt, không xác minh danh tính học sinh.

## Kiểm thử

Chạy `pnpm test` ở thư mục gốc. Để kiểm tra riêng D1, chạy `pnpm --filter @toan1/api exec vitest run d1.integration.test.mjs`. Bộ kiểm thử dùng Wrangler với `persist: false`, áp dụng migration trên D1 cục bộ tạm thời rồi đóng môi trường.
