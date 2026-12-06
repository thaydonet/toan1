# ADR 0002: Astro + React Islands và Lazy-Loading Theo Route

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-04

## Bối cảnh

TOAN1 ưu tiên trải nghiệm tương tác xuất sắc, tốc độ tải ban đầu nhanh trên điện thoại tầm trung và khả năng SEO cho nội dung giải thích/bài học. Nếu đặt toàn bộ website trong một React SPA lớn hoặc tải sẵn Three.js/Phaser ở mọi trang, bundle đầu trang sẽ nặng và chậm.

## Quyết định

Sử dụng **Astro** làm lớp shell, routing, static content (MDX) và SEO metadata; kết hợp **React Islands** chỉ cho các vùng cần tương tác.

- Các trang nội dung tĩnh và landing mặc định không tải JavaScript nặng.
- Các engine đồ họa/game nặng (như Three.js và Phaser) chỉ được nạp lazy ở những route thực sự sử dụng.

## Hệ quả

- **Tích cực:** HTML render sẵn cho SEO và khả năng đọc ngay cả khi JS/WebGL bị hạn chế; giữ bundle trang chủ gọn nhẹ.
- **Ràng buộc:** State tương tác phức tạp nằm gọn trong React Islands và đồng bộ qua URL/API hoặc storage cục bộ khi cần; không chia sẻ một global SPA router.
