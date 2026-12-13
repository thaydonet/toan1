# KẾ HOẠCH PHÁT TRIỂN PHÂN HỆ `/dau-truong-toan/` — GAME SHOW THI ĐẤU TOÁN HỌC (LỚP 1–12)

**Dự án:** TOAN1.COM — _Interactive Mathematics Universe_  
**Phạm vi:** Hợp nhất `/games/?tab=hoc-tap...` và `/dau-truong-toan/` thành **Trung tâm Game Show Thi Đấu Toán Học Lớp 1–12** (Chơi đơn · Đấu lớp 2–6 đội · Thách đấu bạn bè · Phòng thi PIN 6 số)  
**Tài liệu đối chiếu:** [TOAN1_MASTER_SPEC_v1.md](../TOAN1_MASTER_SPEC_v1.md) · [KE_HOACH_HOC_TOAN_TIEU_HOC.md](./KE_HOACH_HOC_TOAN_TIEU_HOC.md) · [KE_HOACH_KHAM_PHA.md](./KE_HOACH_KHAM_PHA.md)  
**Trạng thái:** Bản kế hoạch chi tiết để triển khai theo từng Sprint (chưa chỉnh sửa code)

---

## Mục lục

1. [Phân tích Kiến trúc & Đề xuất Gom `/games/?tab=hoc-tap...` vào `/dau-truong-toan/`](#1-phân-tích-kiến-trúc--đề-xuất-gom-gamestabhoc-tap-vào-dau-truong-toan)
2. [Ý tưởng Sản phẩm — 5 Format "Game Show Thi Đấu Toán Học"](#2-ý-tưởng-sản-phẩm--5-format-game-show-thi-đấu-toán-học)
3. [Kiến trúc Nguồn Câu hỏi Hợp nhất (Lớp 1 → Lớp 12)](#3-kiến-trúc-nguồn-câu-hỏi-hợp-nhất-lớp-1--lớp-12)
4. [Thiết kế Sân khấu Game Show, Âm thanh, Hiệu ứng & Kinh tế Phần thưởng](#4-thiết-kế-sân-khấu-game-show-âm-thanh-hiệu-ứng--kinh-tế-phần-thưởng)
5. [Kiến trúc Kỹ thuật, URL & Backend Cloudflare (Offline-first → Live Room)](#5-kiến-trúc-kỹ-thuật-url--backend-cloudflare-offline-first--live-room)
6. [Lộ trình Triển khai theo Sprint (Sprint D0 → Sprint D5)](#6-lộ-trình-triển-khai-theo-sprint-sprint-d0--sprint-d5)
7. [Kiểm thử, Hiệu năng, Công bằng Thi đấu & Checklist Nghiệm thu](#7-kiểm-thử-hiệu-năng-công-bằng-thi-đấu--checklist-nghiệm-thu)

---

## 1. Phân tích Kiến trúc & Đề xuất Gom `/games/?tab=hoc-tap...` vào `/dau-truong-toan/`

### 1.1. Kết luận kiến trúc: NÊN GOM LÀM MỘT về `/dau-truong-toan/`

Qua kiểm toán trực tiếp mã nguồn hiện tại trong `apps/web/src/`, hệ thống đang bị **phân mảnh và trùng lặp 3 nơi** cho cùng một tính năng thi đấu Toán theo lớp 1–12:

1. **`/dau-truong-toan/` (`DauTruongToanHub.tsx` + `arena-bank.ts`):**
   - Đã dựng giao diện chọn 3 cấp / 12 lớp (`ARENA_CLASS_GRADES` từ `apps/web/src/lib/math-arena.ts`) và 3 chip chế độ (`⚡ Thi nhanh 60s`, `🏆 Bộ 10 câu`, `🎯 Theo chuyên đề`).
   - Nhưng 3 chip chế độ hiện chỉ là `<span>` tĩnh chưa bấm được, còn `DAU_TRUONG_QUESTION_BANK` trong `apps/web/src/data/dau-truong-toan/arena-bank.ts` đang **rỗng 100%** (`'lop-1': []` … `'lop-12': []`) nên học sinh bấm lớp nào cũng thấy màn hình _"đang được chuẩn bị"_.
2. **`/games/?tab=hoc-tap&cap=tieu-hoc&lop=1&mode=don` (`GamesHub.tsx` → `EduGamesSection.tsx` + `GroupBattleGame.tsx`):**
   - Dùng **chính engine `math-arena.ts`** (`ARENA_CLASS_GRADES`, `generateArenaQuestion`), cũng chia 3 cấp / 12 lớp, có đủ `speed60`, `quest10`, `matching` (nối cặp), `GroupBattleGame` (2–6 đội, seed link) và kết nối thanh thưởng `RewardsBar` (`toan1:games-rewards:v1`).
   - Thực chất đây chính là "đấu trường Toán học" nhưng lại đang nằm ẩn trong tab phụ của trang cờ Caro/Vua/Tướng.
3. **`MathArenaGame.tsx` (`apps/web/src/components/thi-toan/MathArenaGame.tsx`):**
   - File tồn dư cũ (không còn được `ThiToanHub.tsx` nhúng) cũng lặp lại đúng 2 chế độ `speed60` và `exam10` từ `math-arena.ts`.

### 1.2. So sánh: Gom thành một vs. Giữ hai nơi tách biệt

| Tiêu chí                 | Phương án A: Giữ tách biệt                                                                             | Phương án B: **Gom vào `/dau-truong-toan/` (Khuyên dùng)**                                                                                 |
| :----------------------- | :----------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------- |
| **Trải nghiệm học sinh** | Bối rối giữa _"Đấu trường Toán"_ (đang trống) và _"Games → Tab Học tập"_ (có bài chơi thật).           | Một địa chỉ duy nhất, rõ ràng: muốn chơi game giải trí vào `/games/`, muốn thi đấu Toán kiểu Game Show vào `/dau-truong-toan/`.            |
| **SEO & URL**            | URL `/games/?tab=hoc-tap&cap=tieu-hoc&lop=1&mode=don` dài, phụ thuộc query string, khó index từng lớp. | URL sạch `/dau-truong-toan/` và 12 trang đích chuẩn SEO `/dau-truong-toan/lop-[1..12]/`.                                                   |
| **Bảo trì mã nguồn**     | Phải cập nhật câu hỏi và UI ở 2–3 chỗ trùng nhau.                                                      | **Single Source of Truth:** 1 kho câu hỏi, 1 sân khấu Game Show, 1 engine tính điểm.                                                       |
| **Phần thưởng & Sao**    | Dễ bị lệch hoặc trùng tên logic.                                                                       | Giữ chung 1 ví Xu / Sao / Huy hiệu (`toan1:games-rewards:v1` + `toan1:kids-progress`) dùng xuyên suốt cả `/games/` và `/dau-truong-toan/`. |

### 1.3. Phân vai rõ ràng 3 cổng sau khi gom

| Cổng / URL              | Vai trò chuyên biệt                            | Thành phần chính                                                                                                                                                                                                                                  |
| :---------------------- | :--------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **`/dau-truong-toan/`** | **Sân khấu Game Show Thi Đấu Toán (Lớp 1–12)** | 5 Format Game Show (Triệu phú, Rung chuông vàng, Tăng tốc 60s, Olympia 4 vòng, Đấu lớp 2–6 đội), thách đấu link seed, phòng PIN 6 số, dùng chung `RewardsBar`.                                                                                    |
| **`/games/`**           | **Kho Trò chơi Trí tuệ & Giải trí**            | 5 game kinh điển (`CaroGame`, `ChessGame`, `XiangqiArena`/`XiangqiPuzzles`/`XiangqiUpsideDown`, `SudokuGame`, `Game2048`) + 3 puzzle (`LogicPuzzle`, `GeometryChallenge`, `DailyChallenge`) + thẻ nổi bật _"🏆 Vào Đấu trường Toán Game Show →"_. |
| **`/thi-toan/`**        | **Phòng Thi Đề Chuẩn (Giáo viên / Admin)**     | Đề thi chính thức trên Cloudflare D1 (`OnlineExamList.tsx`, `OnlineExamRunner.tsx` với TN, Đ/S, TLN, Tự luận chấm tay) + thẻ Phần 2 mở sang `/dau-truong-toan/`.                                                                                  |

### 1.4. Chiến lược chuyển tiếp không gãy liên kết cũ

- Khi người dùng mở link cũ dạng `/games/?tab=hoc-tap&cap=tieu-hoc&lop=1&mode=don&challenge=...` (hoặc `mode=nhom`):
  - `GamesHub.tsx` tự động chuyển hướng sang `/dau-truong-toan/?cap=tieu-hoc&lop=1&mode=don&challenge=...` (hoặc `/dau-truong-toan/lop-1/?mode=don...`), giữ nguyên toàn bộ tham số `cap`, `lop`, `mode`, `challenge` để không gãy bất kỳ link nào đã chia sẻ.
- Loại bỏ `apps/web/src/components/thi-toan/MathArenaGame.tsx` dư thừa sau khi chuyển đủ tính năng sang `/dau-truong-toan/`.

---

## 2. Ý tưởng Sản phẩm — 5 Format "Game Show Thi Đấu Toán Học"

Mỗi lớp (Lớp 1 → Lớp 12) hỗ trợ **3 hình thức chơi** (_Chơi đơn_ · _Đấu nhóm / Máy chiếu lớp học 2–6 đội_ · _Thách đấu bạn bè qua mã Seed_) và **5 Format Game Show** giàu kịch tính:

### Format 1: 💎 Ai là Triệu phú Toán _(15 mốc leo thang)_

- **Luật chơi:** Gồm 15 câu hỏi tăng dần độ khó theo 3 chặng:
  - Chặng 1 (Câu 1–5): _Khởi động (Cơ bản)_ — **Mốc an toàn #1 tại Câu 5**.
  - Chặng 2 (Câu 6–10): _Bứt phá (Thông hiểu)_ — **Mốc an toàn #2 tại Câu 10**.
  - Chặng 3 (Câu 11–15): _Chinh phục (Vận dụng / Nâng cao)_ — **Mốc #15 Triệu phú Toán**.
- **4 Quyền trợ giúp trên sân khấu (`LifelinesBar`):**
  1. **50:50:** Loại bỏ ngẫu nhiên 2 phương án sai.
  2. **Hỏi Cú Toán 1:** Hiển thị gợi ý công thức hoặc bước suy luận đầu tiên (không lộ thẳng đáp án).
  3. **Khảo sát khán giả:** Hiện biểu đồ cột % phân bổ chọn A/B/C/D mô phỏng theo độ khó thực tế của câu hỏi.
  4. **Đổi câu hỏi:** Thay bằng câu khác cùng mức độ (1 lần/ván, hoặc dùng Booster `skipQuestion`).
- **Tùy chọn dừng cuộc chơi:** Tại bất kỳ câu nào (sau mốc 5), học sinh có thể chọn _"Dừng cuộc chơi & Bảo toàn điểm/xu"_ hoặc mạo hiểm trả lời tiếp.

### Format 2: 🔔 Rung Chuông Vàng _(Sinh tồn & Căng thẳng)_

- **Luật chơi:**
  - Có 2 biến thể: **Tiêu chuẩn (3 Trái tim ❤️❤️❤️)** cho luyện tập vui và **Rung Chuông Vàng Khắc nghiệt (1 Mạng duy nhất)** cho thi đấu cao thủ.
  - Chuỗi 20 câu liên tiếp: thời gian mỗi câu rút ngắn dần (`20s` ở câu 1–5 → `15s` ở câu 6–12 → `12s` ở câu 13–20).
  - Cơ chế **Combo Multiplier:** Đúng liên tiếp 3 câu (`×1.5`), 5 câu (`×2`), 10 câu (`×3`).
  - Có thể dùng quyền **Cứu trợ / Phao hồi sinh** (1 lần/trận bằng xu thưởng hoặc Booster) khi trả lời sai ở chế độ 3 tim.
  - Vượt qua câu 20 kích hoạt hiệu ứng **Rung Chuông Vàng**, nhận cúp và huy hiệu.

### Format 3: ⚡ Tăng Tốc 60 Giây _(Speed Blitz — kế thừa `speed60`)_

- **Luật chơi:**
  - 60 giây trả lời liên tục càng nhiều câu càng tốt; chế độ **Fast Turn** (không delay lật đáp án, nhảy ngay câu kế tiếp sau 250ms).
  - Thanh **Combo Fever:** Đúng liên tiếp 5 câu kích hoạt trạng thái _Bùng nổ_ (`×2 điểm`, viền sân khấu phát sáng).
  - Tích hợp 3 Booster từ `RewardsBar`: `+15 giây` (`extraTime`), `50:50` (`fiftyFifty`), `×2 câu kế` (`doubleScore`).

### Format 4: 🏔️ Đường lên Đỉnh Toán Học _(Olympia Mini 4 Vòng)_

Mô phỏng gọn 4 vòng thi truyền hình trong ~4–6 phút mỗi lượt:

1. **Vòng 1 — Khởi động (5 câu · 10s/câu):** Trả lời nhanh kiến thức nền tảng của lớp, mỗi câu đúng +10 điểm.
2. **Vòng 2 — Vượt chướng ngại vật (Nối cặp `Matching`):** Mở 6 cặp thẻ biểu thức ↔ kết quả (kế thừa từ `edu-games-engine.ts`) để giải mã từ khóa / công thức bí mật của vòng (+10 điểm/cặp + 20 điểm từ khóa).
3. **Vòng 3 — Tăng tốc (3 câu tư duy):** Tính điểm theo tốc độ phản xạ (trả lời đúng trong `≤ 5s`: +40đ, `≤ 10s`: +30đ, `≤ 15s`: +20đ, `> 15s`: +10đ).
4. **Vòng 4 — Về đích (Chọn gói câu hỏi & Ngôi sao Hy vọng):**
   - Học sinh chọn gói **10 điểm (Dễ)**, **20 điểm (Trung bình)** hoặc **30 điểm (Thử thách)** cho 3 câu cuối.
   - Cho phép đặt **⭐ Ngôi sao Hy vọng** tối đa 1 lần: trả lời đúng được **×2 số điểm gói**, trả lời sai bị **trừ nửa số điểm gói**.

### Format 5: 🎙️ Game Show Lớp Học & Máy Chiếu _(2–6 Đội — nâng cấp `GroupBattleGame.tsx`)_

Biến màn hình lớp học hoặc máy chiếu thành sân khấu thi đấu trực tiếp giữa các tổ/nhóm:

- **Chế độ Sân khấu Toàn màn hình (`Classroom Stage Mode`):** Phông chữ siêu lớn (đọc rõ từ cuối phòng học), bảng điểm 2–6 đội luôn ghim ở đầu màn hình.
- **Hai luật thi nhóm:**
  - _Luân phiên theo lượt:_ Giống `GroupBattleGame.tsx` nhưng nâng cấp chọn gói điểm `10 / 20 / 30` và đặt ⭐ Ngôi sao Hy vọng cho đội đang thi.
  - _Giành quyền bấm chuông (Buzzer Mode):_ Cả 2–6 đội cùng nhìn 1 câu hỏi trên màn hình chung; đội nào bấm phím nóng (`1`, `2`, `3`, `4`, `5`, `6`) hoặc chạm nút chuông trên tablet trước sẽ được quyền trả lời trong 10 giây; nếu sai, các đội còn lại được cướp điểm!
- **Bục Vinh Quang (Podium 1–2–3):** Kết thúc trận đấu hiện bục trao huy chương Vàng – Bạc – Đồng kèm pháo giấy & nhạc chúc mừng.
- **Thách đấu bạn bè bằng Mã Seed:** Giữ và nâng cấp cơ chế `?challenge=<seed>` hiện có của `GroupBattleGame.tsx` cho phép 2 bạn hoặc cả nhóm làm chung bộ đề y hệt để so điểm.

---

## 3. Kiến trúc Nguồn Câu hỏi Hợp nhất (Lớp 1 → Lớp 12)

Để xóa bỏ hoàn toàn tình trạng `DAU_TRUONG_QUESTION_BANK` đang trống ở tất cả 12 lớp, thiết kế tầng **`ArenaQuestionProvider`** (`apps/web/src/lib/dau-truong/question-provider.ts`) hợp nhất 3 nguồn dữ liệu sẵn có + bổ sung dần:

### 3.1. Ba nguồn câu hỏi hợp nhất

| Nguồn                                                           | Dữ liệu áp dụng                                                                                                                                                                                                                                                                                                 | Vai trò trong Game Show                                                                                                               |
| :-------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------ |
| **Nguồn 1: Bộ sinh vô hạn (Procedural Generators)**             | Kế thừa `apps/web/src/lib/math-arena.ts` (`generateArenaQuestion`) + nối bộ generator chi tiết Lớp 1–5 (`lib/hoc-toan/generators/`) + mở rộng generator Lớp 6–12                                                                                                                                                | Cung cấp câu hỏi không giới hạn cho _Tăng tốc 60s_, _Vòng 2 Matching_, _Thách đấu Seed_ và câu hỏi phụ khi đổi câu.                   |
| **Nguồn 2: Kho câu hỏi SGK & Ngân hàng JSON có sẵn trong repo** | • **Lớp 1–5:** `math1.json`–`math5.json` (1.725 câu hiện có, nâng lên 3.450+ câu sau kế hoạch Tiểu học)<br>• **Lớp 10–12:** `apps/web/src/data/bank/math10.json` (104.974 B), `math11.json` (154.417 B), `math12.json` (133.443 B)<br>• **Lớp 6–9:** Bổ sung `apps/web/src/data/dau-truong-toan/thcs-bank.json` | Phục vụ chế độ **🎯 Theo chuyên đề/chủ đề**, **Ai là Triệu phú (15 mốc phân độ khó)**, và **Olympia (câu tư duy có lời giải KaTeX)**. |
| **Nguồn 3: Ngân hàng Giáo viên / Admin trên Cloudflare D1**     | Bảng `bank_questions` (`apps/api/migrations/0003_auth_exams_bank.sql`) và bộ đề do giáo viên tạo ở `/admin/`                                                                                                                                                                                                    | Giáo viên có thể bấm **"Phát sóng Game Show từ bộ câu hỏi này"** để tổ chức thi đấu trên lớp theo đúng đề ôn tập của mình.            |

### 3.2. Phân bổ độ khó & Nội dung thi đấu theo 3 cấp học

- **Tiểu học (Lớp 1–5):**
  - Đấu trường tập trung: tính nhẩm nhanh, điền số, so sánh `<, >, =`, bảng nhân/chia 2–9, đổi đơn vị đo, phân số, số thập phân, tỉ số %, chu vi/diện tích/thể tích cơ bản và chuyển động đều.
  - Bật tùy chọn **🔊 Đọc câu hỏi (TTS tiếng Việt)** cho Lớp 1–2; hiển thị hình SVG minh họa đơn giản (đồng hồ, phân số, hình phẳng) với câu hỏi hình học.
- **THCS (Lớp 6–9):**
  - Đấu trường tập trung: số nguyên, tính chia hết, lũy thừa, số hữu tỉ, 7 hằng đẳng thức, phân thức, phương trình bậc nhất/bậc hai, Vi-ét, hệ thức lượng tam giác vuông, góc với đường tròn, xác suất thực nghiệm.
  - Bắt buộc render công thức qua `MathContent.tsx` (KaTeX) thay vì plain text như `DauTruongToanHub.tsx` hiện tại.
- **THPT (Lớp 10–12):**
  - Tận dụng ngay kho câu hỏi đồ sộ ở `math10.json`, `math11.json`, `math12.json` + bổ sung câu hỏi tính nhanh 10–25 giây (tìm TXĐ, tính đạo hàm nhanh, đọc bảng biến thiên, tích vô hướng vector, xác suất tổ hợp, logarit, nguyên hàm cơ bản, tọa độ $Oxyz$).

---

## 4. Thiết kế Sân khấu Game Show, Âm thanh, Hiệu ứng & Kinh tế Phần thưởng

### 4.1. Giao diện Sân khấu Game Show (`GameShowStage`)

- **Hai giao diện sân khấu thích ứng lứa tuổi:**
  - _Sân khấu Ánh sáng Tươi vui (Lớp 1–5):_ Tông xanh ngọc – vàng hổ phách – trắng sáng, nút đáp án lớn `>= 56px`, có nhân vật **Cú Toán 1** dẫn chương trình động viên sau mỗi câu.
  - _Sân khấu Trường quay Studio (Lớp 6–12 & Đấu Lớp):_ Tông xanh navy đậm / ánh kim sang trọng kiểu _Đường lên đỉnh Olympia / Ai là triệu phú_, thanh lộ trình 15 mốc bên phải (hoặc thu gọn trên mobile), đồng hồ đếm ngược tròn đổi màu (xanh → vàng ở 10s → đỏ nhấp nháy ở 5s cuối).
- **Trải nghiệm phản hồi tức thì & Thao tác phím tắt:**
  - Hỗ trợ phím `1 / 2 / 3 / 4` hoặc `A / B / C / D` để chọn đáp án cực nhanh trên máy tính; `Space` / `Enter` để sang câu tiếp.
  - Hiệu ứng chọn đáp án: khóa chọn trong 300ms (hồi hộp ngắn ở Triệu phú/Olympia, có nút tắt delay cho Tăng tốc 60s), lật màu xanh lá / đỏ kèm giải thích KaTeX ngắn 1–2 dòng bên dưới.

### 4.2. Bộ Âm thanh Game Show siêu nhẹ (`Web Audio API` — `sound-fx.ts`)

Không tải file MP3/WAV nặng gây chậm mạng; tạo bộ tổng hợp âm thanh thuần TypeScript qua `AudioContext` (~3 KB):

- `playTick()` — tiếng tích tắc 5 giây cuối.
- `playCorrect(combo)` — âm _ting_ hài âm với cao độ tăng dần theo chuỗi combo đúng liên tiếp.
- `playWrong()` — âm trầm nhẹ không gây chói tai trẻ em.
- `playBuzzer(teamIndex)` — âm chuông giành quyền đặc trưng khi bấm Buzzer đội.
- `playMilestone()` — hợp âm rộn ràng khi qua mốc an toàn (Câu 5, 10, 15) hoặc lên Bục Vinh Quang.
- Có nút **🔊/🔇 Âm thanh** luôn ghim ở góc trên sân khấu, lưu tùy chọn trong `localStorage`.

### 4.3. Kinh tế Phần thưởng, Boosters & Bảng Xếp Hạng (Liên thông với `/games/`)

Sử dụng **cùng một hệ thưởng** `apps/web/src/lib/games/rewards.ts` (`toan1:games-rewards:v1`) và `toan1:kids-progress`:

- **Thưởng mỗi trận:** Trả lời đúng + điểm kỹ năng → quy đổi **Điểm hạng (Points)**, **Xu (Coins)** và **⭐ Sao (Stars)** hiển thị trực tiếp trên `RewardsBar` và thanh header `SiteHeader.astro`.
- **Mở rộng Boosters trong `rewards.ts`:**
  - Đang có: `extraTime` (+15s), `fiftyFifty` (50:50), `doubleScore` (×2 điểm), `sudokuHint`.
  - Bổ sung cho Game Show: `skipQuestion` (Đổi câu hỏi), `owlHint` (Gợi ý Cú Toán 1).
- **Huy hiệu Game Show mới (`GAME_BADGES`):**
  - 💎 _Triệu phú Toán học_ (Vượt mốc 15/15 câu Format Ai là Triệu phú).
  - 🔔 _Rung Chuông Vàng_ (Vượt 20 câu chế độ Rung Chuông Vàng).
  - ⚡ _Vua Tốc Độ_ (Đạt ≥ 15 câu đúng trong 60 giây).
  - 🏔️ _Vòng Nguyệt Quế_ (Đạt ≥ 180 điểm ở Olympia 4 Vòng).
  - 🎙️ _Quán quân Lớp học_ (Thắng một trận Đấu nhóm 2–6 đội).
- **Nguyên tắc chống gây nghiện (theo `TOAN1_MASTER_SPEC_v1.md`):** Không có gacha may rủi, không có cơ chế trừ sạch toàn bộ thành tích ngày; bảng xếp hạng tập trung vào **Kỷ lục cá nhân theo lớp**, **Kết quả trận đấu lớp học** và **Vinh danh tuần nhẹ nhàng**.

---

## 5. Kiến trúc Kỹ thuật, URL & Backend Cloudflare (Offline-first → Live Room)

### 5.1. Cấu trúc Route & Redirect

| Route                           | Chức năng                                                                                           | Ghi chú SEO & Tương thích                                                                         |
| :------------------------------ | :-------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------ |
| `/dau-truong-toan/`             | Sảnh chính Game Show: chọn Cấp, Lớp 1–12, Chế độ (_Đơn / Đấu lớp / Thách đấu Seed_) và 5 Format     | Giữ canonical `/dau-truong-toan/`; đọc query `?cap=...&lop=...&mode=...&format=...&challenge=...` |
| `/dau-truong-toan/lop-[1..12]/` | 12 trang tĩnh SSG cho từng lớp (Lớp 1 → Lớp 12), lọc sẵn lớp và chuyên đề của lớp đó                | Bổ sung vào `getSitemapEntries()` trong `apps/web/src/lib/seo.ts`                                 |
| `/dau-truong-toan/phong/`       | _(Giai đoạn 2)_ Nhập **Mã PIN 6 số** để học sinh tham gia phòng Game Show trực tiếp do giáo viên mở | `noindex` (trang phiên thi thời gian thực)                                                        |
| `/games/?tab=hoc-tap...`        | **Redirect mượt sang `/dau-truong-toan/`** giữ nguyên tham số `cap`, `lop`, `mode`, `challenge`     | Không gãy link cũ đã lưu hoặc chia sẻ                                                             |

### 5.2. Cấu trúc Module Frontend mới & tái sử dụng

- **`apps/web/src/lib/dau-truong/`:**
  - `game-show-engine.ts` — toàn bộ logic thuần (trạng thái 15 mốc Triệu phú, khảo sát khán giả, sinh tồn Rung chuông vàng, 4 vòng Olympia, chấm điểm Buzzer nhóm, combo multiplier); tách biệt UI để viết unit test 100%.
  - `question-provider.ts` — bộ tổng hợp câu hỏi theo lớp, chuyên đề và độ khó từ `math-arena.ts`, `math1..5.json`, `math10..12.json`, `thcs-bank.json` và API `/api/v1/...` (khi có kết nối D1).
  - `sound-fx.ts` — bộ tổng hợp âm thanh Web Audio API.
  - `arena-storage.ts` — lưu kỷ lục cá nhân từng lớp/từng format (`toan1:arena-records:v1`) và đồng bộ `rewards.ts`.
- **`apps/web/src/components/dau-truong-toan/`:**
  - `DauTruongToanHub.tsx` — Sảnh chọn lớp, chọn 5 Format, chọn Chế độ, thanh `RewardsBar` và bảng kỷ lục lớp.
  - `GameShowRunner.tsx` — Sân khấu thi đấu cá nhân & thách đấu Seed cho 4 format (Triệu phú, Rung chuông vàng, Tăng tốc 60s, Olympia 4 vòng).
  - `ClassroomShowStage.tsx` — Kế thừa & nâng cấp `GroupBattleGame.tsx` (thêm chế độ Máy chiếu Full-screen, Buzzer phím `1–6`, chọn gói điểm, Ngôi sao Hy vọng, Podium 1–2–3).
  - `LifelinesBar.tsx` — Thanh 4 quyền trợ giúp + Boosters.
  - `ScorePodium.tsx` & `ConfettiBurst.tsx` — Màn hình tổng kết, bục vinh quang, pháo giấy (tắt hiệu ứng khi `prefers-reduced-motion`).
  - `LiveRoomHost.tsx` & `LiveRoomPlayer.tsx` _(Sprint D5)_ — Điều khiển phòng mã PIN 6 số cho giáo viên & học sinh.

### 5.3. Kiến trúc Backend Cloudflare (2 Giai đoạn)

- **Giai đoạn 1 (Chạy tức thì 100% Client — Không cần server):**
  - Toàn bộ 5 Format Game Show, Đấu nhóm máy chiếu tại lớp và Thách đấu qua link Seed hoạt động tức thì offline/online không cần đăng nhập.
- **Giai đoạn 2 (Phòng Game Show Mã PIN 6 số & Vinh danh D1):**
  - Migration `apps/api/migrations/0006_arena_gameshow.sql`:
    - `arena_runs`: `id`, `user_id`, `grade`, `format`, `mode`, `seed`, `score`, `correct_count`, `total_count`, `best_combo`, `duration_seconds`, `created_at`.
    - `arena_rooms`: `id`, `pin_code` (UNIQUE 6 số), `host_user_id`, `title`, `grade`, `format`, `questions_json`, `status` (`waiting` | `playing` | `finished`), `current_index`, `question_started_at`, `created_at`, `expires_at`.
    - `arena_room_players`: `id`, `room_id`, `nickname`, `avatar`, `score`, `combo`, `last_answered_idx`, `joined_at`.
  - API Worker (`apps/api/src/routes/arena-routes.ts`):
    - `POST /api/v1/arena/runs` & `GET /api/v1/arena/leaderboard?grade=...&format=...`
    - `POST /api/v1/arena/rooms` (Giáo viên tạo phòng từ ngân hàng hoặc đề có sẵn → trả về PIN 6 số).
    - `POST /api/v1/arena/rooms/:pin/join`, `GET /api/v1/arena/rooms/:pin/state`, `POST /api/v1/arena/rooms/:pin/next`, `POST /api/v1/arena/rooms/:pin/answer`.
    - Cơ chế đồng bộ giai đoạn đầu dùng HTTP polling nhẹ (`1.5–2s/lần` với payload nhỏ) trên Cloudflare D1 + Worker; khi quy mô lớp học đồng thời lớn có thể nâng cấp sang **Cloudflare Durable Objects + WebSocket** mà không đổi UI client.

---

## 6. Lộ trình Triển khai theo Sprint (Sprint D0 → Sprint D5)

### Sprint D0 — Gom `/games/?tab=hoc-tap` về `/dau-truong-toan/` & Hợp nhất Nguồn Câu hỏi

- **Mục tiêu:** Chấm dứt trùng lặp giữa `/games/` và `/dau-truong-toan/`, kích hoạt ngay câu hỏi thật cho cả 12 lớp.
- **File tạo/sửa:**
  - Sửa `apps/web/src/components/games/GamesHub.tsx`: Redirect mượt `?tab=hoc-tap...` sang `/dau-truong-toan/` giữ nguyên tham số `cap`, `lop`, `mode`, `challenge`; hiển thị thẻ nổi bật dẫn sang `/dau-truong-toan/`.
  - Tạo `apps/web/src/lib/dau-truong/question-provider.ts` kết nối `math-arena.ts` + `math1..5.json` + `math10..12.json`.
  - Cập nhật `DauTruongToanHub.tsx` tích hợp `RewardsBar`, render câu hỏi qua `MathContent.tsx` (KaTeX) và di dời `EduGamesSection` / `GroupBattleGame` vào phạm vi `/dau-truong-toan/`.
  - Xóa `apps/web/src/components/thi-toan/MathArenaGame.tsx` tồn dư.
- **Tiêu chí nghiệm thu (DoD):** Mở `/games/?tab=hoc-tap&cap=tieu-hoc&lop=1&mode=don` chuyển đúng sang `/dau-truong-toan/` ở Lớp 1; cả 12 lớp trên `/dau-truong-toan/` đều có câu hỏi chơi được ngay.

### Sprint D1 — Động cơ Game Show, Âm thanh Web Audio & 2 Format (Tăng tốc 60s + Rung Chuông Vàng)

- **Mục tiêu:** Dựng xong sân khấu Game Show chuẩn, bộ âm thanh Web Audio và 2 format thi đấu đầu tiên.
- **File tạo/sửa:**
  - Tạo `apps/web/src/lib/dau-truong/game-show-engine.ts` + `game-show-engine.test.ts`.
  - Tạo `apps/web/src/lib/dau-truong/sound-fx.ts` & `arena-storage.ts`.
  - Tạo `apps/web/src/components/dau-truong-toan/GameShowRunner.tsx`, `LifelinesBar.tsx`, `ScorePodium.tsx`, `ConfettiBurst.tsx`.
  - Cập nhật `apps/web/src/lib/games/rewards.ts` bổ sung `skipQuestion`, `owlHint` và huy hiệu Game Show mới.
- **Tiêu chí nghiệm thu:** Chơi trọn vẹn _Tăng tốc 60s (Combo Fever)_ và _Rung Chuông Vàng (3 tim / 1 mạng)_ trên mobile & desktop; âm thanh bật/tắt ổn định; trả thưởng về `RewardsBar` và header ⭐ sao chính xác.

### Sprint D2 — Format Ai là Triệu phú Toán (15 mốc) & Đường lên Đỉnh Toán Học (Olympia 4 Vòng)

- **Mục tiêu:** Hoàn thiện 2 format Game Show mang tính biểu tượng và chiều sâu cao nhất.
- **Đầu việc:**
  - Triển khai logic & UI 15 mốc leo thang (mốc an toàn 5, 10, 15), 4 quyền trợ giúp (50:50, Cú Toán 1, Khảo sát khán giả, Đổi câu) và nút dừng cuộc chơi bảo toàn điểm.
  - Triển khai Olympia 4 vòng (_Khởi động → Vượt chướng ngại vật Matching → Tăng tốc chấm theo giây → Về đích chọn gói 10/20/30 + Ngôi sao Hy vọng_).
- **Tiêu chí nghiệm thu:** Unit test kiểm chứng toàn bộ chuyển trạng thái của Triệu phú và 4 vòng Olympia; hiển thị rõ 15 mốc và đồng hồ đếm ngược trên màn hình `375px`.

### Sprint D3 — Sân khấu Lớp Học & Máy Chiếu (`ClassroomShowStage.tsx`) + Thách đấu Seed

- **Mục tiêu:** Nâng cấp `GroupBattleGame.tsx` thành Game Show lớp học chuyên nghiệp.
- **Đầu việc:**
  - Xây `ClassroomShowStage.tsx`: hỗ trợ chế độ **Toàn màn hình Máy chiếu**, chế độ **Buzzer giành quyền (phím 1–6)** bên cạnh chế độ luân phiên, chọn gói `10/20/30`, Ngôi sao Hy vọng và Bục Vinh Quang 1–2–3.
  - Chuẩn hóa link thách đấu `?lop=lop-4&format=olympia&seed=...` để 2 học sinh/nhóm giải cùng 1 bộ đề cố định.
- **Tiêu chí nghiệm thu:** Kiểm thử kịch bản 2–6 đội ở cả 2 chế độ luân phiên & Buzzer; link Seed tái tạo đúng 100% cùng một chuỗi câu hỏi trên hai trình duyệt khác nhau.

### Sprint D4 — 12 Trang đích SEO `/dau-truong-toan/lop-[1..12]/`, Theo chuyên đề & Kho THCS 6–9

- **Mục tiêu:** Tách 12 trang lớp chuẩn SEO, kích hoạt chip `🎯 Theo chuyên đề` và lấp đầy kho câu hỏi chuyên đề Lớp 6–9.
- **Đầu việc:**
  - Tạo route `apps/web/src/pages/dau-truong-toan/lop-[grade].astro` (tĩnh SSG cho `lop-1` → `lop-12`).
  - Kích hoạt lọc câu hỏi theo từng chủ đề/chương của lớp (Lớp 1–5 lấy theo `chapter` từ `math1..5.json`; Lớp 10–12 lấy theo `chapter` từ `math10..12.json`; bổ sung `apps/web/src/data/dau-truong-toan/thcs-bank.json` cho Lớp 6–9).
  - Cập nhật `apps/web/src/lib/seo.ts` (`getSitemapEntries()`) thêm 12 URL `/dau-truong-toan/lop-[1..12]/`.
- **Tiêu chí nghiệm thu:** `pnpm --filter @toan1/web test` và `pnpm build` pass toàn bộ 12 trang lớp mới; kiểm tra KaTeX hiển thị chuẩn trên câu hỏi Lớp 6–12.

### Sprint D5 — Vinh danh Cloudflare D1 & Phòng Game Show Mã PIN 6 số

- **Mục tiêu:** Cho phép giáo viên mở phòng Game Show trực tiếp từ `/admin/` cho cả lớp dùng điện thoại tham gia bằng mã PIN 6 số.
- **Đầu việc:**
  - Tạo `apps/api/migrations/0006_arena_gameshow.sql` và `apps/api/src/routes/arena-routes.ts` (+ test trong `apps/api/src/`).
  - Tạo route `apps/web/src/pages/dau-truong-toan/phong/index.astro`, `LiveRoomHost.tsx`, `LiveRoomPlayer.tsx`.
  - Thêm nút _"Mở Game Show PIN 6 số"_ trong tab Ngân hàng / Quản lý đề của `/admin/`.
- **Tiêu chí nghiệm thu:** Giáo viên tạo phòng ra PIN 6 số; 2+ học sinh nhập PIN tham gia, trả lời từng câu theo nhịp chủ phòng và hiện bảng xếp hạng trực tiếp; test API pass 100%.

---

## 7. Kiểm thử, Hiệu năng, Công bằng Thi đấu & Checklist Nghiệm thu

### 7.1. Ma trận Kiểm thử Tự động

- **Web Unit Tests (`pnpm --filter @toan1/web test`):**
  - `game-show-engine.test.ts`: Kiểm chứng mốc an toàn Triệu phú, 4 quyền trợ giúp, trừ tim Rung Chuông Vàng, điểm tốc độ & Ngôi sao Hy vọng Olympia, Buzzer cướp điểm.
  - `question-provider.test.ts`: Kiểm tra cả 12 lớp × 3 mức độ khó đều trả về câu hỏi hợp lệ, đáp án không trùng, `answerIndex` đúng biên, tái lập chuẩn theo Seed.
  - Giữ & cập nhật `arena-bank.test.ts`, `math-arena.test.ts`, `games-engines.test.ts`.
- **API Tests (`pnpm --filter @toan1/api test`):**
  - Kiểm tra tạo phòng PIN 6 số, chống học sinh gửi đáp án 2 lần cho cùng 1 câu (`last_answered_idx`), kiểm tra hết hạn phòng và rate-limit API công khai.
- **Build (`pnpm build`):** Đảm bảo SSG các trang `/dau-truong-toan/`, `/dau-truong-toan/lop-[1..12]/`, `/dau-truong-toan/phong/`, `/games/` build sạch không lỗi.

### 7.2. Công bằng Thi đấu & Hiệu năng Mobile

- **Khóa thao tác kép:** Sau khi chạm đáp án hoặc hết đồng hồ `0s`, khóa ngay nút chọn để tránh gửi trùng điểm.
- **Công bằng thách đấu Seed:** Khi dùng cùng `seed` và cùng `grade`/`format`, hàm PRNG phải sinh ra thứ tự câu hỏi và thứ tự đáp án giống hệt nhau giữa các người chơi.
- **Hiệu năng:**
  - Không nạp `Phaser` hay `Three.js` vào `/dau-truong-toan/`.
  - Dữ liệu câu hỏi tĩnh theo lớp (`math1..5.json`, `math10..12.json`, `thcs-bank.json`) được **lazy-import theo đúng lớp người dùng chọn**, không nhồi toàn bộ JSON 12 lớp vào bundle khởi tạo.
  - Nút đáp án và chuông đội tối thiểu `48–56px`, hỗ trợ phím tắt bàn phím, tôn trọng `prefers-reduced-motion` cho hiệu ứng pháo giấy.

### 7.3. Checklist Nghiệm thu Tổng thể (Sprint D0 → Sprint D5)

- [ ] Link cũ `/games/?tab=hoc-tap...` tự động chuyển mượt sang `/dau-truong-toan/` giữ đủ tham số.
- [ ] Trang `/games/` gọn gàng với kho game trí tuệ & giải trí, dùng chung ví Xu / Sao / Huy hiệu với `/dau-truong-toan/`.
- [ ] Đủ **12 lớp (Lớp 1–12)** có câu hỏi thật, hỗ trợ KaTeX và lọc được **theo chuyên đề**.
- [ ] Đủ **5 Format Game Show**: Ai là Triệu phú (15 mốc + 4 trợ giúp), Rung Chuông Vàng, Tăng tốc 60s, Olympia 4 vòng, và Sân khấu Lớp học Máy chiếu (2–6 đội + Buzzer).
- [ ] Bộ âm thanh Web Audio bật/tắt mượt mà, không tốn băng thông.
- [ ] Phòng Game Show PIN 6 số (D1) hoạt động ổn định cho giáo viên và học sinh.
- [ ] Toàn bộ `pnpm test` và `pnpm build` vượt qua không lỗi.
