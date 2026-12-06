# TOAN1 Design System — Blueprint Technical Learning (Bản Vẽ Kỹ Thuật Sáng)

Tài liệu quy chuẩn hệ thống thiết kế cho **TOAN1.COM**, kết hợp phong cách **Bản vẽ kỹ thuật sáng (Blueprint Technical Learning)** với độ tương phản rõ nét, cấu trúc khung bảng mạch lạc và bảng màu xanh lam kỹ thuật.

## 1. Định hướng thẩm mỹ

- **Giấy vẽ kỹ thuật sáng (`--ground`):** nền xanh băng dịu `#ebf5fa` giúp giảm mỏi mắt khi đọc công thức và theo dõi lộ trình học tập dài.
- **Khung nội dung sắc nét (`.panel`):** bề mặt trắng tinh khiết `#ffffff` với viền mảnh `#b9c7d6`, bo góc `10px` (`0.625rem`), đi kèm thanh tiêu đề `.panel-bar` (`#005082`) hoặc `.panel-bar-soft` (`#d8f1f6`) giúp phân tách từng khối chức năng rõ ràng.
- **Dải Blueprint đậm (`.blueprint`, `.band`):** sử dụng nền xanh lam thương hiệu `#005082` và xanh navy sâu `#062c47` phủ lưới tọa độ `32px × 32px` nét mảnh màu cyan (`rgba(100, 200, 220, 0.09)`), dùng cho thanh điều hướng, phần Hero, thẻ nhấn mạnh, bảng đồ thị tương tác và chân trang.
- **Màu nhấn có kiểm soát:** Cyan kỹ thuật (`#64c8dc`) cho điểm nhấn trên nền đậm và đường viền định hướng; Cam đất ấm (`#c2410c`) cho nhãn nổi bật/cảnh báo nhẹ; Xanh lá (`#1e7b4f`) cho trạng thái đúng/hoàn thành; Vàng hổ phách (`#7a4a00` / `#e9a23b`) cho gợi ý.
- **Bảng đồ thị & Canvas toán học:** giữ nền xanh blueprint đậm `#062c47` viền `#005082` để các đường cong SVG (`#56c8ff`), tiếp tuyến (`#8b7cff`), điểm chạm (`#54d6a0`) và lưới tọa độ Phaser 2D luôn đạt độ tương phản tối đa.

## 2. Design Tokens (`apps/web/src/styles/tokens.css`)

| Token                | Giá trị                        | Vai trò                                              |
| -------------------- | ------------------------------ | ---------------------------------------------------- |
| `--brand`            | `#005082`                      | Xanh thương hiệu chính (`.blueprint`, `.panel-bar`)  |
| `--brand-hover`      | `#003a61`                      | Trạng thái hover nút chính / nền navy                |
| `--brand-soft`       | `#ebf5fa`                      | Nền nhấn nhẹ xanh lam                                |
| `--navy`             | `#003a61`                      | Xanh navy đậm cho nhấn mạnh thương hiệu              |
| `--band-bg`          | `#062c47`                      | Nền dải blueprint đậm (Hero, Footer, thẻ nổi bật)    |
| `--ground` / `--bg`  | `#ebf5fa`                      | Nền chính toàn trang (giấy bản vẽ sáng)              |
| `--surface`          | `#ffffff`                      | Bề mặt panel / card chính                            |
| `--surface-raised`   | `#f4f9fc`                      | Bề mặt phụ, ô thông số, hover nhẹ                   |
| `--panel-bar-soft`   | `#d8f1f6`                      | Thanh tiêu đề phụ màu xanh băng                      |
| `--panel-border`     | `#b9c7d6`                      | Viền chuẩn của `.panel` và bảng thông số             |
| `--text`             | `#0e1a2b`                      | Chữ chính trên nền sáng (độ tương phản cao)          |
| `--text-2`           | `#3b4656`                      | Chữ nội dung thứ cấp trên nền sáng                   |
| `--text-muted`       | `#5b6676`                      | Chữ chú thích, mô tả phụ                             |
| `--on-brand`         | `#cfe3ef`                      | Chữ chính trên nền `.band` / `.blueprint`            |
| `--on-brand-muted`   | `#a9c9dc`                      | Chữ phụ trên nền `.band` / `.blueprint`              |
| `--accent`           | `#005082`                      | Màu nhấn tương tác chính trên nền sáng               |
| `--accent-cyan`      | `#64c8dc`                      | Cyan kỹ thuật (viền header, nút sáng trên nền đậm)   |
| `--accent-secondary` | `#8b7cff`                      | Màu nhấn phụ cho tiếp tuyến và tham chiếu đồ thị     |
| `--sale`             | `#c2410c`                      | Màu nhấn cam đất cho nhãn/CTA nổi bật                |
| `--sale-soft`        | `#fdece3`                      | Nền dịu cho nhãn cam đất                             |
| `--success`          | `#1e7b4f`                      | Trạng thái đúng / hoàn thành (nền sáng)              |
| `--success-soft`     | `#e4f4ec`                      | Nền dịu trạng thái đúng                              |
| `--warning`          | `#7a4a00`                      | Chữ gợi ý / lưu ý                                    |
| `--warning-soft`     | `#fff7e6`                      | Nền dịu cho hộp gợi ý                                |
| `--amber`            | `#e9a23b`                      | Điểm nhấn vàng hổ phách cho biểu tượng/đánh dấu      |
| `--danger`           | `#be123c`                      | Trạng thái sai / cảnh báo lỗi                        |
| `--danger-soft`      | `#ffe4e6`                      | Nền dịu cho thông báo lỗi                            |
| `--canvas-bg`        | `#062c47`                      | Nền bảng tọa độ SVG & Phaser 2D                      |
| `--border`           | `#e6ebf1`                      | Đường kẻ phân cách nhẹ trong nội bộ card             |
| `--border-strong`    | `#b9c7d6`                      | Đường viền card, input và phân ô                     |
| `--radius-card`      | `0.625rem` (`10px`)            | Bo góc chuẩn `.panel` và card                        |
| `--content-max`      | `1200px`                       | Bề rộng tối đa vùng nội dung                         |

## 3. Ngữ pháp cấu trúc giao diện

- **Thanh thông báo đầu trang (`.top-notice-bar`):** nền `#64c8dc`, viền dưới `2px solid #005082`, chữ đậm `#0e1a2b`, dẫn trực tiếp tới trải nghiệm nổi bật hoặc thử thách trong ngày.
- **Thanh điều hướng dính (`.site-header.blueprint`):** nền `#005082` phủ lưới `32px`, viền dưới `3px solid #64c8dc`, chứa logo `T1 / TOAN1.COM`, 5 cổng học tập tiếng Việt (`Khám phá`, `Trò chơi`, `Sáng tạo`, `Giải toán`, `Học tập`) và nút truy cập nhanh Studio.
- **Khối Panel chuẩn (`.panel` / `.panel-strong`):** khung trắng viền `#b9c7d6` (hoặc viền `2px solid #005082` với `.panel-strong`), gồm:
  - `.panel-bar`: thanh tiêu đề xanh đậm `#005082`, chữ trắng, kèm liên kết hành động bên phải.
  - `.panel-bar-soft`: thanh tiêu đề xanh nhạt `#d8f1f6`, viền dưới `#b9c7d6`, chữ `#0e1a2b`.
  - Chân thẻ thông số 3 cột (`border-t border-[#b9c7d6]`): trình bày Cổng, Cấp độ và Định dạng theo dạng bảng số liệu kỹ thuật (`tabular-nums`).
- **Dải tối tương phản (`.band`):** dùng cho Hero, bảng thông số nổi bật, hộp CTA cuối trang và Footer 4 cột.

## 4. Typography & Ngôn ngữ

- **Sans (`--font-sans`):** `'Be Vietnam Pro', 'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif` — tối ưu hiển thị dấu tiếng Việt sắc nét ở mọi cỡ chữ.
- **Monospace (`--font-mono`):** `'JetBrains Mono', 'Fira Code', ui-monospace, SFMono-Regular, Consolas, monospace` — dùng cho công thức, tọa độ $(x_0, f(x_0))$, độ dốc $f'(x_0)$ và bảng thông số (`tabular-nums`).
- **Ngôn ngữ giao diện:** 100% tiếng Việt tự nhiên, rõ nghĩa toán học trên toàn bộ điều hướng, tiêu đề mục, nút bấm, thẻ khám phá và chân trang.
- Tỷ lệ chữ linh hoạt bằng `clamp()` cho tiêu đề (`h1`, `h2`) từ `375px` tới `1280px+`.

## 5. Responsive & Touch-First

- **Mobile-first (`< 640px`):** 1 cột, điều khiển slider đặt ngay dưới bảng SVG để thao tác thuận tiện bằng ngón cái, kích thước vùng chạm tối thiểu `44px × 44px`.
- **Tablet (`>= 640px`):** lưới 2 cột cho cổng trải nghiệm, thẻ khám phá và tìm kiếm.
- **Desktop (`>= 960px` / `>= 1024px`):** Hero chia 2 cột cân đối (nội dung + CTA bên trái, mô phỏng tương tác SVG bên phải); lưới 5 cổng ngang hàng; bộ thẻ khám phá 3 cột và chân trang 4 cột.
- Không khóa cuộn trang; sử dụng `overflow-x: clip` trên `body` để tránh tràn ngang.

## 6. Chuyển động & Trợ năng (Motion & Accessibility)

- Tôn trọng `@media (prefers-reduced-motion: reduce)`: tắt hiệu ứng chuyển cảnh `.rise`, transition trang trí và đặt animation sóng ở trạng thái tạm dừng mặc định.
- Tự động tạm dừng `requestAnimationFrame` khi tab bị ẩn (`visibilitychange` / `document.hidden`).
- Hỗ trợ bàn phím đầy đủ với `:focus-visible` rõ nét (`2px solid var(--accent-cyan)` trên nền tối / `2px solid var(--brand)` trên nền sáng), skip link tới `#main-content`, `aria-live="polite"` cho phản hồi bài toán, và `<title>`/`<desc>` trên SVG.
