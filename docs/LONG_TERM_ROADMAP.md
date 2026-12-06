# TOAN1.COM — Kế hoạch phát triển dài hạn

**Phiên bản:** 1.0  
**Ngày lập:** 04-12-2026  
**Phạm vi:** 24–36 tháng  
**Trạng thái:** Đề xuất để dùng làm định hướng và tách thành sprint

## 1. Tầm nhìn

TOAN1 trở thành một **vũ trụ Toán học tương tác**: người dùng có thể bắt đầu
từ một hiện tượng, trò chơi hoặc câu hỏi; tự mình thao tác; hiểu bản chất;
sau đó đi tiếp sang bài học, công cụ sáng tạo hoặc lời giải có kiểm chứng.

Sản phẩm cần giữ ba đặc điểm xuyên suốt:

1. **Chạm vào là chạy:** không đăng ký trước, tải nhanh, ưu tiên điện thoại.
2. **Đẹp nhưng có mục đích:** chuyển động và hình ảnh làm rõ ý tưởng Toán, không
   biến thành hiệu ứng trang trí nặng.
3. **Đúng và có thể kiểm tra:** kết quả quan trọng phải đi qua Math Engine,
   kiểm tra số hoặc quy tắc xác minh độc lập.

## 2. Nguyên tắc ưu tiên

- Mỗi quý chỉ chọn 1–2 mục tiêu sản phẩm chính.
- Ưu tiên chiều sâu của một trải nghiệm hoàn chỉnh hơn số lượng demo.
- Mọi trải nghiệm mới phải có câu hỏi dẫn đường, thao tác chính, phản hồi,
  giải thích và đường đi tiếp.
- Dùng chung `ExperienceManifest`, Math Engine, design system và cơ chế URL
  shareable; không tạo các ứng dụng rời rạc trong năm cổng.
- Đo thời gian đến thao tác đầu tiên, tỷ lệ hoàn thành, tốc độ tải và độ chính
  xác trước khi mở rộng tính năng.
- Tài khoản, AI và xã hội hóa chỉ xuất hiện khi chúng giải quyết một nhu cầu đã
  được quan sát; không dùng chúng để bù cho nội dung hoặc UX chưa đủ tốt.

## 3. Lộ trình theo giai đoạn

### Giai đoạn A — Nền tảng có thể tin cậy (0–3 tháng)

**Mục tiêu:** biến MVP hiện tại thành sản phẩm có thể dùng hằng ngày.

- Hoàn thiện Sprint 8: Learn + MDX + KaTeX + SEO, liên kết hai chiều
  `Learn ↔ Explore`.
- Chuẩn hóa 12–20 trải nghiệm đầu tiên theo một schema thống nhất: metadata,
  level, topic, thời lượng, thumbnail, accessibility và trạng thái publish.
- Ra mắt bộ trải nghiệm đại diện cho cả năm cổng: hàm số/đạo hàm, logic,
  hình học, Graph Studio và một bài học có mô phỏng.
- Hoàn thiện Home như cổng vào: tìm kiếm, Continue Exploring, Daily Challenge,
  Discovery cards và trạng thái tải/lỗi/empty rõ ràng.
- Bổ sung kiểm thử visual smoke, keyboard navigation, reduced motion và mobile
  viewport cho các route quan trọng.
- Đo Web Vitals, bundle size, lỗi runtime và tỷ lệ thao tác đầu tiên; không đưa
  Phaser/Three.js vào bundle nếu route không cần.

**Kết quả cần đạt:** một người mới mở trang có thể bắt đầu trải nghiệm trong
vài giây, hiểu mình đang làm gì và quay lại đúng trạng thái gần nhất.

### Giai đoạn B — Vòng lặp khám phá và học tập (3–6 tháng)

**Mục tiêu:** kết nối các trải nghiệm thành hành trình có ý nghĩa.

- Xây dựng **Discovery Graph**: topic → concept → experience → lesson →
  challenge; hỗ trợ related content và prerequisite.
- Mỗi Explore Experience có 3–5 nhiệm vụ khám phá, nút reset, chia sẻ URL và
  phần “Bạn vừa phát hiện điều gì?”.
- Learn có lộ trình ngắn theo chủ đề, checkpoint, bài luyện tập và link mở lại
  mô phỏng đúng cấu hình.
- Play có daily quest, difficulty curve, streak nhẹ và lưu điểm cục bộ; tránh
  leaderboard toàn cầu hoặc cơ chế gây nghiện.
- Create có undo/redo, preset, xuất SVG/PNG và chia sẻ cấu hình qua URL.
- Search hỗ trợ tên chủ đề, tag, công thức phổ biến và câu hỏi tiếng Việt cơ
  bản; kết quả phân biệt rõ “học”, “chơi”, “khám phá”, “tạo”.

**Kết quả cần đạt:** một phiên khám phá có thể dẫn tự nhiên sang bài học hoặc
thử thách tiếp theo, thay vì kết thúc ở một canvas đơn lẻ.

### Giai đoạn C — Nội dung có quy mô (6–12 tháng)

**Mục tiêu:** tăng độ phủ kiến thức mà vẫn giữ chất lượng trải nghiệm.

- Xây dựng content pipeline MDX có frontmatter, preview, review checklist,
  versioning và publish workflow.
- Phát triển thư viện 50–80 experiences theo các cụm: Functions, Calculus,
  Geometry, Probability, Statistics, Algebra, Number Theory, Fractals và Math
  in Real Life.
- Có bộ nội dung theo chương trình phổ thông Việt Nam như một lối đi riêng,
  không biến toàn bộ trang chủ thành danh sách lớp–chương–bài.
- Xây dựng “teacher mode”: link trình chiếu, ẩn/hiện lời giải, hoạt động 10–15
  phút và export worksheet; chưa cần LMS hay quản lý lớp.
- Thêm trang collection/playlist do đội ngũ biên tập tạo: “Đạo hàm bằng hình
  ảnh”, “Hình học chuyển động”, “Toán trong dữ liệu”.
- Thiết lập quy trình kiểm chứng: test Math Engine, test snapshot đồ thị,
  review nội dung và ghi chú giả định/độ chính xác.

**Kết quả cần đạt:** TOAN1 có đủ nội dung để người dùng quay lại nhiều tuần,
nhưng mỗi trang vẫn có một hành động chính rõ ràng.

### Giai đoạn D — Cá nhân hóa có kiểm soát (12–18 tháng)

**Mục tiêu:** giúp người dùng tiếp tục đúng chỗ mà không hy sinh trải nghiệm
instant start.

- Tùy chọn tài khoản nhẹ, đồng bộ progress và project; toàn bộ core content vẫn
  dùng được khi không đăng nhập.
- Hồ sơ tiến bộ theo concept, không chỉ theo điểm: đã thử, đã hiểu, cần luyện,
  yêu thích.
- Recommendation dựa trên topic, level và hành vi đã đồng ý; luôn giải thích
  “Vì sao bạn thấy nội dung này?”.
- Import/export dữ liệu cá nhân và nút xóa dữ liệu rõ ràng.
- Chế độ học sinh, giáo viên và tự học chỉ thay đổi gợi ý/hiển thị, không khóa
  tính năng cốt lõi.
- Thử nghiệm AI Solver ở phạm vi hẹp: gợi ý từng bước, không tự nhận kết quả
  đúng nếu chưa được Math Engine hoặc kiểm tra độc lập xác minh.

**Kết quả cần đạt:** người dùng quay lại có cảm giác được tiếp nối hành trình,
trong khi người dùng mới vẫn vào thẳng trải nghiệm không bị cản trở.

### Giai đoạn E — Hệ sinh thái sáng tạo và mở rộng (18–36 tháng)

**Mục tiêu:** biến TOAN1 thành nền tảng có các tác giả, giáo viên và trải
nghiệm chất lượng cao đóng góp.

- Public Creator Studio với template an toàn, schema validation và preview.
- Review/moderation trước publish; không thực thi JavaScript tùy ý từ nội dung
  người dùng.
- Thư viện public projects, fork/remix có attribution và version history.
- API read-only cho catalog, experiences và challenge khi có nhu cầu tích hợp.
- Multiplayer chỉ áp dụng cho những game cần cộng tác; bắt đầu bằng session
  nhỏ, không xây mạng xã hội toàn diện.
- 3D/Three.js chỉ dùng cho các trải nghiệm mà không gian ba chiều tạo ra giá
  trị học tập rõ ràng; ưu tiên 2D/SVG/Canvas hiệu quả hơn.
- PWA/offline cache có chọn lọc cho bài học và trải nghiệm nhẹ.

**Kết quả cần đạt:** mở rộng nội dung và khả năng sáng tạo mà vẫn giữ tốc độ,
an toàn, tính đúng đắn và ngôn ngữ thiết kế của TOAN1.

## 4. Các track kỹ thuật chạy song song

### Frontend và design system

- Duy trì token màu, spacing, typography, motion và component states trong một
  nguồn dùng chung.
- Tách code theo route để tối ưu bundle; lazy-load React islands, Phaser và
  Three.js.
- Xây dựng component primitives: `ExperienceCard`, `ControlPanel`, `PlotCanvas`,
  `ProgressBadge`, `HintPanel`, `ShareButton`, `ErrorBoundary`.
- Mỗi component cần có mobile, keyboard, focus, loading, error và reduced-motion
  state.

### Math Engine và visualization

- Bổ sung symbolic expressions, numerical methods, geometry primitives,
  probability simulation và validation metadata.
- Mọi engine output có unit test, property test khi phù hợp và ví dụ hiển thị.
- Giữ adapter visualization độc lập để đổi SVG/Canvas/JSXGraph mà không đổi
  domain model.

### API, dữ liệu và vận hành

- D1 là nguồn dữ liệu có cấu trúc; R2 dành cho asset/project lớn; KV chỉ dùng
  cho cache phù hợp.
- Thêm pagination, idempotency cho attempt/project, audit fields và schema
  migration review.
- Rate limit theo route ở production bằng Cloudflare binding/KV/Durable Object
  khi InMemoryRateLimiter không còn đủ.
- Không log đề bài riêng tư, token, email hoặc payload nhạy cảm.
- Preview environment phải chạy migration và seed độc lập; production deploy
  cần approval rõ ràng.

### Quality, accessibility và hiệu năng

- CI bắt buộc: lint, format, typecheck, unit test, build, accessibility smoke.
- Budget ban đầu: trang Home không tải game engine; trải nghiệm tương tác đầu
  tiên phản hồi trong 100ms sau thao tác; ảnh thumbnail dùng kích thước phù hợp.
- Theo dõi lỗi bằng dữ liệu tối thiểu, tôn trọng privacy và có opt-out.
- Kiểm thử thiết bị thật cho Android phổ biến, iPhone và desktop; không chỉ dựa
  vào viewport giả lập.

## 5. Chỉ số cần theo dõi

### Chỉ số trải nghiệm

- Time to first meaningful interaction.
- Tỷ lệ người dùng thao tác với hero/explorer trong phiên đầu.
- Tỷ lệ hoàn thành nhiệm vụ khám phá hoặc challenge.
- Tỷ lệ quay lại trong 7 và 30 ngày.
- Tỷ lệ từ Experience → Lesson/Challenge/Related Experience.
- Số project được tạo, export hoặc chia sẻ.

### Chỉ số chất lượng

- Core Web Vitals và JavaScript error rate.
- Tỷ lệ route thành công, API latency, D1 error rate.
- Tỷ lệ nội dung có test và review hoàn tất.
- Lỗi accessibility nghiêm trọng và số trải nghiệm chưa hỗ trợ mobile.

Không tối ưu thời gian trên trang đơn lẻ nếu nó làm tăng nhầm lẫn, thao tác
thừa hoặc cơ chế gây nghiện. Chỉ số chính là **giá trị học tập và khám phá hoàn
tất**.

## 6. Backlog ưu tiên ngay sau Sprint 7

1. Sprint 8: Learn + MDX + KaTeX + SEO như đã đề xuất trong Sprint 7 report.
2. Sprint 9: Experience quality pass cho 5 cổng, loading/error/empty state,
   share/reset và mobile accessibility.
3. Sprint 10: Discovery Graph v1, related experiences và catalog/search filter.
4. Sprint 11: Play daily quest, local progress và difficulty tuning.
5. Sprint 12: Create export/share URL và project persistence qua API.
6. Sprint 13: observability, performance budget, preview deploy và production
   readiness review.

Sau Sprint 13 mới đánh giá tài khoản, AI Solver mở rộng hoặc multiplayer dựa
trên dữ liệu sử dụng thật.

## 7. Quyết định cần chủ dự án duyệt trước mỗi quý

- Nhóm người dùng ưu tiên trong quý.
- Một trải nghiệm flagship cần hoàn thiện đến mức production.
- Nội dung nào cần biên tập/kiểm chứng chuyên môn.
- Ngân sách hạ tầng và giới hạn sử dụng AI/OCR.
- Có mở tài khoản, public project hoặc creator contribution hay chưa.

Mỗi quý nên kết thúc bằng một bản report gồm: mục tiêu đã đạt, dữ liệu trước và
sau, lỗi còn lại, quyết định tiếp theo và các mục tiêu đã loại bỏ.
