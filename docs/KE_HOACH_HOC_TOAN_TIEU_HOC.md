# KẾ HOẠCH PHÁT TRIỂN PHÂN HỆ `/hoc-toan/` — TIỂU HỌC (LỚP 1, 2, 3, 4, 5)

**Dự án:** TOAN1.COM — _Interactive Mathematics Universe_  
**Phạm vi:** `/hoc-toan/` → Cấp Tiểu học → Lớp 1, 2, 3, 4, 5 (SGK _Kết nối tri thức với cuộc sống_ — GDPT 2018)  
**Tài liệu gốc đối chiếu:** [TOAN1_MASTER_SPEC_v1.md](../TOAN1_MASTER_SPEC_v1.md) · [huong-dan.md](../huong-dan.md) · [LONG_TERM_ROADMAP.md](./LONG_TERM_ROADMAP.md)  
**Trạng thái:** Bản kế hoạch chi tiết để triển khai theo từng Sprint (chưa chỉnh sửa code)

---

## Mục lục

1. [Tổng quan, Định vị & Nguyên tắc Sư phạm (Tiểu học Lớp 1–5)](#1-tổng-quan-định-vị--nguyên-tắc-sư-phạm-tiểu-học-lớp-15)
2. [Kiểm toán Hiện trạng Mã nguồn (`/hoc-toan/` hiện có)](#2-kiểm-toán-hiện-trạng-mã-nguồn-hoc-toan-hiện-có)
3. [Kiến trúc Kỹ thuật & Hệ thống Thành phần Mới](#3-kiến-trúc-kỹ-thuật--hệ-thống-thành-phần-mới)
4. [Kế hoạch Chi tiết Từng Lớp (Lớp 1, 2, 3, 4, 5)](#4-kế-hoạch-chi-tiết-từng-lớp-lớp-1-2-3-4-5)
   - [4.1. Toán Lớp 1](#41-toán-lớp-1)
   - [4.2. Toán Lớp 2](#42-toán-lớp-2)
   - [4.3. Toán Lớp 3](#43-toán-lớp-3)
   - [4.4. Toán Lớp 4](#44-toán-lớp-4)
   - [4.5. Toán Lớp 5](#45-toán-lớp-5)
5. [Thiết kế Luồng Giao diện & Trải nghiệm Người dùng (UI/UX Blueprint)](#5-thiết-kế-luồng-giao-diện--trải-nghiệm-người-dùng-uiux-blueprint)
6. [Lộ trình Triển khai theo Sprint (Sprint H0 → Sprint H7)](#6-lộ-trình-triển-khai-theo-sprint-sprint-h0--sprint-h7)
7. [Kiểm thử, Hiệu năng, SEO & Checklist Nghiệm thu](#7-kiểm-thử-hiệu-năng-seo--checklist-nghiệm-thu)

---

## 1. Tổng quan, Định vị & Nguyên tắc Sư phạm (Tiểu học Lớp 1–5)

### 1.1. Định vị sản phẩm

Bám sát `TOAN1_MASTER_SPEC_v1.md`, phân hệ `/hoc-toan/` cấp Tiểu học không phải là một danh mục văn bản tĩnh hay một LMS nặng nề bắt buộc đăng nhập. Mục tiêu là biến từng bài học Toán Lớp 1–5 thành một **trải nghiệm học tập tương tác trực quan**, chạy mượt trên điện thoại, máy tính bảng và máy tính bàn, miễn phí hoàn toàn:

- **Immersive & Experience-first:** Học sinh được _chạm, kéo, đếm, tách-gộp, xoay hình, đặt tính_ ngay trên trình duyệt trước khi ghi nhớ công thức.
- **Instant Start:** Vào thẳng bài học và lưu tiến độ tự động trên thiết bị (`localStorage`), không khóa sau màn hình đăng nhập; đồng bộ lên Cloudflare D1 khi người dùng tự nguyện đăng nhập tại `/tai-khoan/`.
- **Show, then explain:** Trực quan hóa hiện tượng toán học trước, giải thích ngắn gọn bằng ngôn ngữ phù hợp lứa tuổi sau.
- **Chuẩn chương trình GDPT 2018:** Bám sát cấu trúc **Tập 1 & Tập 2**, hệ thống **Chủ đề** và **Bài học** của bộ sách _Kết nối tri thức với cuộc sống_ từ Lớp 1 đến Lớp 5.
- **Mathematical correctness:** Mọi câu hỏi sinh tự động (procedural generator) và mọi học cụ đều phải qua kiểm tra toán học độc lập, tuyệt đối không dùng `eval`/`new Function`.

### 1.2. Mô hình Sư phạm CPA (Concrete – Pictorial – Abstract)

Mỗi bài học chuẩn trong `/hoc-toan/lop-[1..5]/[slug]/` được thiết kế theo chu trình 4 bước khép kín:

1. **Bước 1 — Khám phá trực quan (_Concrete / Explore_):**
   - Học sinh thao tác trực tiếp trên học cụ ảo (ví dụ: kéo táo vào khung 10 ô, nhảy bước trên tia số, kéo kim đồng hồ, chia chiếc bánh phân số, mở hình khai triển hộp chữ nhật) để trả lời 1–2 nhiệm vụ khám phá ngắn.
2. **Bước 2 — Hình ảnh & Lý thuyết (_Pictorial → Abstract_):**
   - Trình bày kiến thức trọng tâm qua sơ đồ/hình SVG minh họa, thẻ ghi nhớ ngắn (`summaryCard`), ví dụ từng bước có thể mở rộng, mục _Lỗi hay gặp_ và nút **Nghe đọc bài** (TTS tiếng Việt).
3. **Bước 3 — Luyện tập phân hóa (_Practice_):**
   - Đa dạng hóa 7 dạng tương tác (không chỉ chọn A/B/C/D), kết hợp **bộ sinh bài vô hạn** theo 3 mức độ: **Cơ bản** → **Thành thạo** → **Thử thách**. Phản hồi tức thì kèm giải thích từng bước.
4. **Bước 4 — Kiểm tra & Chẩn đoán (_Check & Mastery_):**
   - Bộ câu hỏi kiểm tra tách biệt (không trùng lặp y hệt với câu luyện tập), chấm điểm theo kỹ năng (`skillId`), đạt `>= 80%` để hoàn thành bài học và nhận ⭐ sao / xu thưởng; nếu `< 80%` thì gợi ý quay lại đúng kỹ năng/bài cần ôn.

### 1.3. Phân tầng UX theo 3 nhóm tuổi Tiểu học

| Nhóm tuổi               | Lớp áp dụng                   | Đặc điểm tâm lý & nhận thức                                                                            | Quy chuẩn UX/UI bắt buộc                                                                                                                                                                                                 |
| :---------------------- | :---------------------------- | :----------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Đầu cấp** (`early`)   | **Lớp 1 – Lớp 2** (6–8 tuổi)  | Đọc chữ chậm, thích hình khối màu sắc, dễ nản nếu nhiều chữ, thao tác ngón tay chưa thật chính xác     | Nút chạm tối thiểu `52–56px`; chữ to (`17–18px`); câu hỏi ngắn 1–2 dòng; ưu tiên hình SVG & kéo/chạm trực tiếp; **có loa đọc đề tiếng Việt (`0.85x`)**; bàn phím số lớn riêng trên mobile; hiệu ứng chúc mừng nhẹ nhàng. |
| **Giữa cấp** (`middle`) | **Lớp 3** (8–9 tuổi)          | Bắt đầu làm quen bảng nhân chia 2–9, đặt tính nhiều chữ số, đơn vị đo lường & bài toán 2 bước          | Cân bằng trực quan + ký hiệu toán; bổ sung học cụ **Đặt tính rồi tính theo cột**; bài toán lời văn có gợi ý sơ đồ đoạn thẳng; bật **Bảng nháp tay** cạnh đề bài.                                                         |
| **Cuối cấp** (`upper`)  | **Lớp 4 – Lớp 5** (9–11 tuổi) | Tư duy trừu tượng phát triển (số lớn, phân số, số thập phân, tỉ số %, hình học 2D/3D, chuyển động đều) | Hiển thị đầy đủ công thức KaTeX rõ ràng; học cụ chuyên sâu (thước đo độ, ê-ke, cắt ghép diện tích, mở hình 3D, mô phỏng chuyển động); hỗ trợ lời giải từng bước nhiều chặng và ôn tập chuyển cấp lên THCS.               |

---

## 2. Kiểm toán Hiện trạng Mã nguồn (`/hoc-toan/` hiện có)

### 2.1. Kiến trúc file & route hiện tại

Phân hệ `/hoc-toan/` hiện đang vận hành trên nền Astro + React Islands với các file chính:

- **Trang Astro (SSG):**
  - `apps/web/src/pages/hoc-toan/index.astro` → cổng chọn cấp học (Tiểu học local; THCS & THPT liên kết ngoài tới Booktoan).
  - `apps/web/src/pages/hoc-toan/[gradePath]/index.astro` → trang lộ trình từng lớp (`/hoc-toan/lop-1/` ... `/hoc-toan/lop-5/`).
  - `apps/web/src/pages/hoc-toan/[gradePath]/[slug].astro` → trang chi tiết bài học & trang ôn tập chủ đề (`chuong-[slug]`).
  - `apps/web/src/pages/hoc-toan/[gradePath]/tien-do.astro` → trang xem tiến độ cục bộ theo lớp.
- **Logic & Dữ liệu:**
  - `apps/web/src/lib/hoc-toan/service.ts` — định nghĩa schema, tra cứu bài/chủ đề, chấm điểm `gradeLearningEvent`, tổng hợp `summarizeLearning`, lưu trữ `localStorage`.
  - `apps/web/src/lib/hoc-toan/useLearningProgress.ts` — hook React đọc/ghi tiến độ `math-learning-v1:guest`.
  - `apps/web/src/lib/hoc-toan/service.test.ts` — unit test hiện có.
  - `apps/web/src/data/hoc-toan/math1.json` → `math5.json` — kho dữ liệu tĩnh 5 lớp Tiểu học.
- **Giao diện React & CSS:**
  - `apps/web/src/components/hoc-toan/LearningCourseOverview.tsx`
  - `apps/web/src/components/hoc-toan/MathLearningView.tsx`
  - `apps/web/src/components/hoc-toan/LearningTheory.tsx`
  - `apps/web/src/components/hoc-toan/LearningQuiz.tsx`
  - `apps/web/src/components/hoc-toan/MathContent.tsx`
  - `apps/web/src/components/hoc-toan/LearningIcons.tsx`
  - `apps/web/src/components/hoc-toan/hoc-toan.css`

### 2.2. Thống kê dữ liệu hiện tại (`math1.json` – `math5.json`)

|    Lớp    | File dữ liệu    |    Dung lượng (bytes)     | Số chủ đề | Số bài học | Số skills | Số câu hỏi tĩnh | Độ dài lý thuyết TB | Số hoạt động thực hành | `chapter.review` |
| :-------: | :-------------- | :-----------------------: | :-------: | :--------: | :-------: | :-------------: | :-----------------: | :--------------------: | :--------------: |
| **Lớp 1** | `math1.json`    |          156.226          |    10     |     41     |    41     |   205 (5/bài)   |   ~196 ký tự/bài    |           3            |       0/10       |
| **Lớp 2** | `math2.json`    |          278.025          |    14     |     75     |    75     |   375 (5/bài)   |   ~197 ký tự/bài    |           3            |       0/14       |
| **Lớp 3** | `math3.json`    |          309.693          |    16     |     81     |    81     |   405 (5/bài)   |   ~207 ký tự/bài    |           3            |       0/16       |
| **Lớp 4** | `math4.json`    |          297.002          |    13     |     73     |    73     |   365 (5/bài)   |   ~232 ký tự/bài    |           3            |       0/13       |
| **Lớp 5** | `math5.json`    |          319.747          |    12     |     75     |    75     |   375 (5/bài)   |   ~242 ký tự/bài    |           3            |       0/12       |
| **Tổng**  | **5 file JSON** | **1.360.693 (~1,30 MiB)** |  **65**   |  **345**   |  **345**  |    **1.725**    | **~215 ký tự/bài**  |         **15**         |     **0/65**     |

### 2.3. Tám (8) Lỗi & Khoảng trống cần giải quyết triệt để

1. **Lỗi hiển thị Markdown thô trong `MathContent.tsx`:**
   - Hàm `renderMathHtml()` trong `apps/web/src/components/hoc-toan/MathContent.tsx` hiện chỉ tách các cặp KaTeX (`$$...$$`, `\[...\]`, `\(...\)`, `$...$`) rồi `escapeHtml` toàn bộ văn bản ngoài công thức.
   - Hệ quả thực tế trong dữ liệu `math1..5.json`:
     - **141 bài học** hiển thị nguyên ký tự `**...**` trên màn hình (Lớp 2: 29 bài; Lớp 3: 31 bài; Lớp 4: 41 bài; Lớp 5: 40 bài).
     - **61 bài học** hiển thị nguyên ký tự backtick `` `...` `` (Lớp 1: 3 bài; Lớp 2: 13 bài; Lớp 3: 19 bài; Lớp 4: 6 bài; Lớp 5: 20 bài).
2. **Thiếu hoàn toàn trực quan hóa & học cụ tương tác:**
   - **0/345 bài học** có hình minh họa `<svg>`, sơ đồ, tia số, hình khối hay widget tương tác thao tác tay. Mọi bài hình học (nhận biết hình vuông/tròn/tam giác, xem đồng hồ, đo góc, diện tích, hình hộp chữ nhật) đều chỉ là chữ thuần.
3. **Nội dung lý thuyết, mục tiêu và kỹ năng còn mỏng / rập khuôn:**
   - Toàn bộ **345/345 bài** hiện chỉ có đúng **1 skill/bài** (nên phần chẩn đoán kỹ năng yếu sau kiểm tra chưa phân biệt được các dạng toán khác nhau trong cùng một bài).
   - **100% bài Lớp 3 (81/81)** và **100% bài Lớp 5 (75/75)** dùng mục tiêu mẫu rập khuôn `"Nắm vững kiến thức trọng tâm bài..."` thay vì chuẩn năng lực cụ thể của bài đó.
   - **0/65 chủ đề** có phần tóm tắt/hướng dẫn ôn tập chủ đề (`chapter.review`).
4. **Câu hỏi đơn điệu & trùng lặp giữa Luyện tập và Kiểm tra:**
   - 100% câu hỏi là trắc nghiệm 4 chọn 1 tĩnh. Mỗi bài chỉ có 5 câu, nên tab _Luyện tập_ và _Kiểm tra cuối bài_ dùng đi dùng lại đúng 5 câu đó; học sinh dễ thuộc vị trí đáp án thay vì hiểu bản chất.
5. **Bundle client quá nặng trên mobile:**
   - `apps/web/src/lib/hoc-toan/service.ts` đang import tĩnh cùng lúc cả `math1.json` → `math5.json` (~1,30 MiB JSON gốc) vào mọi trang sử dụng `LearningCourseOverview` và `MathLearningView`. Khi mở 1 bài học Lớp 1 trên điện thoại, trình duyệt vẫn phải tải cả dữ liệu Lớp 2–5.
6. **Gamification và tiến độ bị phân mảnh:**
   - Tiến độ `/hoc-toan/` lưu tại `math-learning-v1:guest` (`useLearningProgress.ts`).
   - Trang chủ trẻ em (`apps/web/src/components/home/KidsHero.astro`) dùng `toan1:kids-progress` (⭐ sao, 🔥 streak).
   - Kho game (`apps/web/src/lib/games/rewards.ts`) dùng `toan1:games-rewards:v1` (xu, huy hiệu, rương ngày).
   - Hệ tài khoản Cloudflare D1 (`apps/api/migrations/0003_auth_exams_bank.sql`) có bảng `users`, `sessions`, `exams`, `bank_questions`, `exam_attempts` nhưng chưa có bảng lưu tiến độ học `/hoc-toan/`.
7. **Thiếu trợ năng học tập cho học sinh nhỏ tuổi:**
   - Lớp 1–2 chưa có nút nghe đọc đề/lý thuyết bằng tiếng Việt (TTS).
   - Chưa có bảng nháp tay (`Scratchpad`) ngay trong bài luyện tập/kiểm tra.
   - Ô tìm kiếm trong `MathLearningView.tsx` so sánh chuỗi có dấu (`includes`), nên gõ `"phan so"` không ra `"Phân số"`.
8. **Thiếu công cụ cho Phụ huynh & Giáo viên và cầu nối ôn thi định kì:**
   - Chưa có trang/tab tổng hợp điểm yếu theo chủ đề, chưa có tính năng in phiếu bài tập A4, chưa có bộ đề ôn kiểm tra định kì (Giữa HK1, Cuối HK1, Giữa HK2, Cuối năm) liên thông với `/thi-toan/`.

---

## 3. Kiến trúc Kỹ thuật & Hệ thống Thành phần Mới

### 3.1. Tách Bundle dữ liệu theo lớp & Nâng cấp Schema v2 (Tương thích ngược)

#### A. Kiến trúc tách dữ liệu theo lớp (Code Splitting & Astro Props)

Thay vì nạp cả 5 file JSON vào client bundle trong `service.ts`, tách thành:

- `apps/web/src/lib/hoc-toan/primary-index.ts`: Chỉ chứa metadata nhẹ của 5 lớp (tên lớp, danh sách chủ đề, slug, tiêu đề bài, thời lượng, số câu hỏi — ~35 KB tổng cho cả 5 lớp) để phục vụ `/hoc-toan/` và thanh điều hướng.
- `apps/web/src/lib/hoc-toan/catalogs/grade-1.ts` ... `grade-5.ts`: Loader riêng từng lớp.
- Ở tầng Astro SSG (`[gradePath]/index.astro`, `[gradePath]/[slug].astro`, `[gradePath]/tien-do.astro`), server build truyền đúng `catalog` của lớp đó (hoặc chỉ `lesson` + `chapter` cần thiết) qua props xuống `MathLearningView`, giảm tối đa dung lượng JS client tải xuống cho mỗi trang.

#### B. Mở rộng TypeScript Schema v2 (`service.ts`)

Tất cả trường mới đều **optional** để đảm bảo 100% tương thích ngược với dữ liệu hiện tại trong quá trình nâng cấp từng lớp:

```ts
export type AgeBand = 'early' | 'middle' | 'upper';

export type ManipulativeId =
  | 'counting-board'
  | 'number-line'
  | 'base-ten-blocks'
  | 'vertical-arithmetic'
  | 'clock-calendar'
  | 'measurement-scale'
  | 'multiplication-array'
  | 'fraction-visualizer'
  | 'angle-lines'
  | 'geometry-area'
  | 'solid-3d-net'
  | 'motion-chart';

export type PrimaryQuestionType =
  | 'mcq' // Chọn 1 đáp án đúng (có thể kèm hình SVG)
  | 'fill_number' // Điền số / phân số / số thập phân bằng bàn phím số lớn
  | 'compare' // Chọn dấu >, <, =
  | 'true_false' // Đúng / Sai
  | 'match_pairs' // Nối cặp biểu thức - kết quả hoặc hình - tên gọi
  | 'sort_order' // Sắp xếp thứ tự tăng dần / giảm dần
  | 'visual_select' // Chạm trực tiếp vào hình đúng / phần tô màu
  | 'word_problem_steps'; // Giải toán có lời văn theo từng bước (tóm tắt -> phép tính -> đáp số)

export type QuestionDifficulty = 'basic' | 'standard' | 'challenge';
export type QuestionRole = 'practice' | 'check' | 'both';

export interface LessonVisualSpec {
  kind: 'svg-preset';
  preset: string; // Ví dụ: 'ten-frame', 'clock-face', 'fraction-bar', 'rect-grid', 'place-value'
  params: Record<string, unknown>;
  caption?: string;
  alt: string;
}

export interface LessonManipulativeSpec {
  id: ManipulativeId;
  title: string;
  prompt: string; // Câu hỏi gợi tò mò ("Show, then explain")
  initialConfig: Record<string, unknown>;
  tasks: string[]; // 2-3 nhiệm vụ khám phá ngắn
}

export interface CommonMistakeItem {
  wrong: string;
  why: string;
  fix: string;
}
```

Các trường bổ sung vào `LearningLesson` & `LearningQuestion`:

- Trên `LearningLesson`: `ageBand?: AgeBand`, `visual?: LessonVisualSpec`, `manipulative?: LessonManipulativeSpec`, `generatorIds?: string[]`, `summaryCard?: string[]`, `commonMistakes?: CommonMistakeItem[]`, `ttsSummary?: string`.
- Trên `LearningQuestion`: `questionType?: PrimaryQuestionType`, `difficulty?: QuestionDifficulty`, `role?: QuestionRole`, `visual?: LessonVisualSpec`, `acceptedAnswers?: (string | number)[]` (cho dạng `fill_number`), `pairs?: Array<{ left: string; right: string }>` (cho `match_pairs`), `items?: string[]` (cho `sort_order`), `steps?: Array<{ prompt: string; options: string[]; correct: number }>` (cho `word_problem_steps`).

### 3.2. Nâng cấp `MathContent.tsx` & Bộ dựng hình SVG an toàn

- **Sửa lỗi hiển thị Markdown trong `apps/web/src/components/hoc-toan/MathContent.tsx`:**
  - Sau khi tách an toàn các khối KaTeX (`$$...$$`, `\[...\]`, `\(...\)`, `$...$`), xử lý inline formatting trên phần text thường:
    - `**nội dung**` → `<strong>nội dung</strong>`
    - `*nội dung*` → `<em>nội dung</em>`
    - `` `nội dung` `` → `<code>nội dung</code>`
    - `\n` → ngắt đoạn `<br />` hoặc `<p>` / `<ul>` khi gặp danh sách `- `
  - Giữ nghiêm ngặt nguyên tắc escape HTML trước khi bọc thẻ inline whitelist để không bao giờ phát sinh XSS.
- **Thêm `apps/web/src/components/hoc-toan/MathVisualSvg.tsx`:**
  - Component render SVG theo danh sách `preset` khai báo sẵn (khung 10 ô, tia số, khối chục/đơn vị, mặt đồng hồ kim, thước đo cm, lưới ô vuông, hình chữ nhật/vuông/tam giác/hình thang/hình tròn có kích thước, bánh/thanh phân số, góc & đường thẳng, biểu đồ cột/quạt tròn, hình hộp/lập phương 2.5D).
  - Tất cả nhãn SVG đều có `aria-label` và `alt` mô tả đầy đủ.

### 3.3. Thư viện 12 Học cụ Tương tác (`apps/web/src/components/hoc-toan/manipulatives/`)

Mỗi học cụ là một React component độc lập, lazy-load theo bài học (`React.lazy` + `Suspense`), hỗ trợ chạm cảm ứng (pointer events), nút Reset và nhiệm vụ khám phá:

| STT | Component                    | Lớp áp dụng | Tương tác chính (Touch-first)                                                                                                                                                                                       | Công nghệ          |
| :-: | :--------------------------- | :---------: | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :----------------- |
|  1  | `CountingBoard.tsx`          |     1–2     | Chạm thêm/bớt đồ vật (táo, sao, que tính) vào khung 10 ô (Ten-Frame), kéo thanh chia để tách-gộp số (ví dụ `7 = 4 + 3`).                                                                                            | React + SVG        |
|  2  | `NumberLineLab.tsx`          |     1–5     | Kéo con trỏ nhảy bước sang phải (`+`) / trái (`-`) trên tia số; thu phóng trục số từ 0–10, 0–100, 0–1000, phân số hoặc số thập phân; xem điểm làm tròn.                                                             | React + SVG        |
|  3  | `BaseTenBlocks.tsx`          |     1–3     | Kéo thả ô đơn vị (1), thanh chục (10), tấm trăm (100); tự động gộp 10 đơn vị → 1 chục khi cộng có nhớ và tách 1 chục → 10 đơn vị khi trừ có nhớ.                                                                    | React + SVG        |
|  4  | `VerticalArithmeticLab.tsx`  |     1–5     | Đặt tính rồi tính từng cột (từ phải sang trái), điền số từng hàng, hiện ô nhớ/mượn nhỏ phía trên, hỗ trợ đặt dấu phẩy thập phân và chia đặt tính.                                                                   | React              |
|  5  | `ClockAndCalendarLab.tsx`    |     1–3     | Kéo trực tiếp kim giờ / kim phút trên mặt đồng hồ 12h & 24h (đồng bộ đồng hồ số); tra cứu lịch tháng/năm, đếm số ngày giữa 2 mốc.                                                                                   | React + SVG        |
|  6  | `MeasurementScaleLab.tsx`    |     1–4     | Đặt quả cân lên cân đĩa/cân đồng hồ (`kg`, `g`), đổ nước vào ca chia vạch (`l`, `ml`), kéo thước đo vật (`cm`, `dm`, `m`, `mm`), chỉnh nhiệt kế và ghép tiền VN.                                                    | React + SVG        |
|  7  | `MultiplicationArrayLab.tsx` |     2–4     | Kéo lưới hàng × cột (ví dụ `3 × 4`), tách lưới minh họa tính chất phân phối/giao hoán và chia đều thành các nhóm có dư hoặc hết.                                                                                    | React + SVG        |
|  8  | `FractionVisualizer.tsx`     |     4–5     | Chọn mẫu số (chia phần) & tử số (tô màu) trên hình tròn/băng giấy; so sánh 2 phân số song song; hoạt ảnh quy đồng mẫu số và cộng/trừ/nhân phần tô.                                                                  | React + SVG        |
|  9  | `AngleAndLinesLab.tsx`       |     3–4     | Xoay tia tạo góc `0°–180°`, kéo thước đo độ trong suốt và ê-ke ảo để kiểm tra góc vuông, góc nhọn, góc tù, góc bẹt, hai đường vuông góc/song song.                                                                  | React + SVG        |
| 10  | `GeometryAreaLab.tsx`        |     2–5     | Kéo đỉnh/cạnh trên lưới ô vuông; biến hình cắt-ghép trực quan (hình bình hành → HCN, tam giác → nửa HCN, hình thang → HCN) để tự rút ra công thức chu vi & diện tích.                                               | React + SVG        |
| 11  | `Solid3DNetLab.tsx`          | 1, 2, 3, 5  | Xem hình hộp chữ nhật, hình lập phương, hình trụ, hình cầu ở góc nhìn 2.5D/SVG nhẹ; kéo thanh trượt **mở/gấp hình khai triển (Net)** để hiểu $S_{xq}, S_{tp}$ và xếp khối lập phương $1\text{ cm}^3$ tính thể tích. | React + SVG/Canvas |
| 12  | `MotionAndChartLab.tsx`      |     2–5     | Mô phỏng 2 xe chuyển động đều (ngược chiều / cùng chiều) theo thanh thời gian $t$ và bảng $s = v \times t$; kèm mô phỏng tung đồng xu/xúc xắc & biểu đồ cột/quạt tròn.                                              | React + SVG        |

### 3.4. Hệ thống 7 dạng câu hỏi tương tác & Procedural Generator

#### A. Mở rộng `LearningQuiz.tsx`

- Tách chế độ **Luyện tập (`practice`)** và **Kiểm tra (`check`)**:
  - **Luyện tập:** Cho chọn mức độ (_Cơ bản_ / _Thành thạo_ / _Thử thách_), hỗ trợ luyện vô hạn bằng generator, trả lời xong hiện ngay giải thích + hình minh họa + nút _"Bài tương tự"_ hoặc _"Tăng độ khó"_.
  - **Kiểm tra:** Lấy ưu tiên câu hỏi có `role: 'check'` (hoặc câu sinh mới chưa từng xuất hiện trong phiên luyện tập), ẩn đáp án cho tới khi nộp bài, chấm điểm và hiển thị phân tích từng kỹ năng (`skillId`).
- Bổ sung 2 công cụ hỗ trợ ngay trong giao diện làm bài:
  - `NumericKeypad.tsx`: Bàn phím số cỡ lớn (`0–9`, `,`, `/`, xóa) cho màn hình cảm ứng (tránh bàn phím hệ thống che mất đề bài).
  - `ScratchpadCanvas.tsx`: Khung nháp vẽ tay nổi/thu gọn (chọn màu mực, tẩy, xóa sạch) để học sinh Lớp 3–5 đặt tính nhẩm trực tiếp trên máy tính bảng/điện thoại.

#### B. Kiến trúc bộ sinh câu hỏi vô hạn (`apps/web/src/lib/hoc-toan/generators/`)

Tổ chức theo lớp và kỹ năng:

- `types.ts`: Interface `QuestionGenerator { id: string; grade: 1|2|3|4|5; skillId: string; generate(difficulty, rng): LearningQuestion }`.
- `grade1.ts`, `grade2.ts`, `grade3.ts`, `grade4.ts`, `grade5.ts`: Mỗi bài học thuộc mảng Số học, Phép tính, Đo lường, Thời gian, Phân số, Số thập phân, Hình học công thức, Tỉ số %, Chuyển động đều đều có ít nhất 1 generator tương ứng.
- `registry.ts`: Ánh xạ `generatorId` → generator; dùng seeded PRNG (`createSeededRng` tái sử dụng từ `apps/web/src/lib/games/edu-games-engine.ts`) để bảo đảm đề chia sẻ/kiểm thử tái lập được.
- **Quy tắc tự kiểm chứng:** Mọi generator phải đảm bảo các lựa chọn nhiễu (distractors) không trùng nhau, nằm trong phạm vi kiến thức hợp lệ của lớp (ví dụ Lớp 1 không ra số âm hay phân số) và đáp án khớp phép tính chính xác tuyệt đối.

### 3.5. Trợ năng Trẻ em — Giọng đọc Tiếng Việt (TTS)

- Tạo hook `apps/web/src/lib/hoc-toan/useVietnameseSpeech.ts` sử dụng `window.speechSynthesis`:
  - Tự động chọn giọng `vi-VN` tốt nhất có trên thiết bị; chuyển đổi ký hiệu toán thành lời đọc tự nhiên trước khi đọc (ví dụ `12 + 5 = ?` → `"Mười hai cộng năm bằng bao nhiêu?"`, `\frac{3}{4}` → `"ba phần tư"`, `cm^2` → `"xăng-ti-mét vuông"`).
  - Nút loa **🔊 Nghe** đặt cạnh tiêu đề lý thuyết, ví dụ và từng câu hỏi; mặc định tốc độ `0.85` cho Lớp 1–2 và `1.0` cho Lớp 3–5; có nút dừng và tự hủy âm thanh khi chuyển tab/chuyển câu.
  - Nếu trình duyệt không hỗ trợ SpeechSynthesis, nút loa ẩn gọn không gây lỗi.

### 3.6. Gamification thống nhất & Đồng bộ Cloudflare D1

#### A. Liên thông phần thưởng cục bộ (Client-side Bridge)

Khi học sinh hoàn thành thao tác trên `/hoc-toan/`, ngoài việc ghi `LearningEvent` vào `math-learning-v1:guest`, hệ thống đồng thời cộng thưởng vào kho chung (`toan1:kids-progress` và `toan1:games-rewards:v1`) thông qua helper thống nhất (tránh cộng trùng lặp nhiều lần cho cùng 1 bài trong cùng ngày):

- Xác nhận đọc lý thuyết / hoàn thành khám phá học cụ: **+1 ⭐ sao · +5 xu**.
- Hoàn thành 1 lượt luyện tập: **+2 ⭐ sao · +10 xu**.
- Đạt bài kiểm tra lần đầu `>= 80%`: **+5 ⭐ sao · +25 xu** + ghi nhận chuỗi ngày học (`streak`).
- Hoàn thành toàn bộ 1 chủ đề: **+15 ⭐ sao · +50 xu** + mở khóa huy hiệu chủ đề (ví dụ _Cao thủ Bảng cửu chương_, _Nhà thám hiểm Phân số_).

#### B. Đồng bộ Cloudflare D1 cho tài khoản đã đăng nhập (Tùy chọn)

Bổ sung migration mới `apps/api/migrations/0004_learning_progress.sql`:

- Bảng `learning_events`: `id TEXT PRIMARY KEY`, `user_id TEXT NOT NULL`, `grade INTEGER NOT NULL`, `target TEXT NOT NULL`, `kind TEXT NOT NULL CHECK (kind IN ('read','practice','check'))`, `score_pct INTEGER`, `payload_json TEXT NOT NULL`, `created_at TEXT NOT NULL`, khóa ngoại `user_id REFERENCES users(id) ON DELETE CASCADE`, index `(user_id, grade, created_at)`.
- Bảng `learning_streaks`: `user_id TEXT PRIMARY KEY`, `stars INTEGER NOT NULL DEFAULT 0`, `current_streak INTEGER NOT NULL DEFAULT 0`, `best_streak INTEGER NOT NULL DEFAULT 0`, `last_active_date TEXT`, `updated_at TEXT NOT NULL`.
- API Worker (`apps/api/src/routes/learning-routes.ts`):
  - `GET /api/v1/learning/progress` (trả về tiến độ đã lưu trên D1 cho user đang đăng nhập).
  - `POST /api/v1/learning/progress/sync` (nhận danh sách `LearningEvent` cục bộ, validate qua logic chung, merge theo `id` sự kiện không mất dữ liệu cũ, trả về bản tổng hợp mới nhất).

---

## 4. Kế hoạch Chi tiết Từng Lớp (Lớp 1, 2, 3, 4, 5)

> **Quy ước chung cho cả 5 lớp:**
>
> - Giữ nguyên toàn bộ `slug` hiện có của 345 bài học và 65 chủ đề để không gãy SEO/URL đã có (chỉ bổ sung `aliases` nếu cần).
> - Tăng số lượng câu hỏi tĩnh mỗi bài từ **5 câu → tối thiểu 10–12 câu** (5–6 câu `practice` + 5–6 câu `check` không trùng lặp) + **bộ sinh vô hạn**.
> - Tách mỗi bài học thành **2–3 `skills`** rõ ràng (ví dụ: _Đọc/Viết số_, _So sánh_, _Giải toán lời văn_) để chẩn đoán điểm yếu chính xác.
> - Hoàn thiện **100% `chapter.review`** cho cả 65 chủ đề (tóm tắt kiến thức + 12–15 câu tổng hợp cuối chủ đề).
> - Xây dựng **4 đề kiểm tra định kì** cho mỗi lớp (_Giữa HK1_, _Cuối HK1_, _Giữa HK2_, _Cuối năm_) liên thông với `/thi-toan/`.

---

### 4.1. Toán Lớp 1

#### A. Đặc điểm & Định hướng UX Lớp 1

- **Quy mô hiện tại:** 10 chủ đề · 41 bài · 205 câu hỏi · 3 hoạt động thực hành.
- **Vấn đề cần xử lý:** Có 3 bài dính lỗi backtick; câu hỏi còn toàn text thuần (trẻ mới vào lớp 1 chưa đọc thạo); chưa có hình đếm trực quan, chưa có loa đọc đề.
- **Yêu cầu riêng Lớp 1:**
  - **100% bài học** phải có hình minh họa SVG trực quan (`MathVisualSvg`) hoặc học cụ chạm tay.
  - Bật sẵn nút **Nghe đọc đề & đáp án** ở tốc độ `0.85x`.
  - Câu lệnh cực ngắn (tối đa 12–15 từ/câu), sử dụng biểu tượng/hình ảnh song hành chữ, dùng `NumericKeypad` cỡ lớn cho bài điền số.

#### B. Kế hoạch nâng cấp theo từng Chủ đề Lớp 1

| Tập | Chủ đề (Số bài)                                                  | Trọng tâm nâng cấp nội dung & Sửa lỗi                                                                                                    | Học cụ tương tác & Hình SVG                                                                                        | Bộ sinh câu hỏi & Dạng bài ưu tiên                                                                                                             |
| :-: | :--------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------- |
| T1  | **1. Các số từ 0 đến 10** (6 bài)                                | Sửa lỗi backtick; bổ sung ví dụ nhận diện số lượng qua đồ vật quen thuộc; viết `chapter.review` bảng số 0–10 và dấu `<, >, =`.           | `CountingBoard` (Ten-Frame đếm quả/đồ chơi), `NumberLineLab` (0–10), SVG nhóm vật thể để đếm & so sánh.            | `visual_select` (chọn nhóm có đúng $n$ vật), `compare` (`<, >, =`), `sort_order` (xếp 4 số), `fill_number`; generator đếm & so sánh 0–10.      |
| T1  | **2. Làm quen với một số hình phẳng** (3 bài)                    | Phân biệt hình vuông, hình tròn, hình tam giác, hình chữ nhật qua đồ vật thật; hướng dẫn ghép hình.                                      | `GeometryAreaLab` (chế độ ghép hình Tangram/bìa màu đơn giản), SVG tô màu nhận dạng hình ở nhiều góc xoay.         | `visual_select` (chạm đúng hình), `match_pairs` (hình ↔ tên gọi / đồ vật), `fill_number` (đếm số hình tam giác/vuông trong hình ghép).         |
| T1  | **3. Phép cộng, phép trừ trong phạm vi 10** (4 bài)              | Tách thành 2–3 kỹ năng/bài: hiểu ý nghĩa gộp/bớt, bảng cộng trừ phạm vi 10, đọc tranh viết phép tính.                                    | `CountingBoard` (gộp hai nhóm màu, gạch chéo để bớt), `NumberLineLab` (bước nhảy tiến `+` / lùi `-`).              | `fill_number`, `match_pairs` (phép tính ↔ kết quả), `mcq` (chọn phép tính đúng với tranh SVG); generator cộng trừ phạm vi 10.                  |
| T1  | **4. Làm quen với một số hình khối** (3 bài)                     | Nhận biết khối lập phương, khối hộp chữ nhật qua xúc xắc, hộp sữa, viên gạch; vị trí trước-sau, trên-dưới, trái-phải.                    | `Solid3DNetLab` (chế độ xoay 3D đơn giản khối lập phương/hộp chữ nhật + ghép đồ vật).                              | `visual_select` (chọn khối lập phương/hộp chữ nhật), `true_false` (vị trí vật), `match_pairs`.                                                 |
| T1  | **5. Ôn tập học kì 1** (4 bài)                                   | Tổng hợp toàn bộ số 0–10, cộng trừ trong phạm vi 10, hình phẳng & hình khối; thêm lỗi hay gặp khi đếm nhầm số 0.                         | Kết hợp `CountingBoard`, `NumberLineLab` và `GeometryAreaLab`.                                                     | Tổng hợp đa dạng 5 dạng bài; **Đề ôn Giữa HK1 & Cuối HK1 Lớp 1**.                                                                              |
| T2  | **6. Các số đến 100** (4 bài)                                    | Làm rõ cấu tạo số gồm _chục_ và _đơn vị_; cách đọc đặc biệt (`21` hai mươi mốt, `24` hai mươi tư, `25` hai mươi lăm, `15` mười lăm).     | `BaseTenBlocks` (bó 10 que tính / thanh chục & ô đơn vị), bảng số 1–100 tương tác tô màu hàng chục/đơn vị.         | `fill_number` (viết số từ chục & đơn vị), `compare` (so sánh 2 số có 2 chữ số), `sort_order`; generator số đến 100.                            |
| T2  | **7. Độ dài và đo độ dài** (4 bài)                               | So sánh dài-ngắn, cao-thấp; đo bằng gang tay/bước chân và thước thẳng đơn vị `cm` (cách đặt vạch `0` chuẩn).                             | `MeasurementScaleLab` (kéo thước `cm` đặt sát mép bút chì/cục tẩy để đọc số đo), SVG so sánh chiều cao.            | `fill_number` (đọc số đo trên thước — kể cả trường hợp không bắt đầu từ vạch 0), `compare`, `true_false`.                                      |
| T2  | **8. Phép cộng, phép trừ (không nhớ) trong phạm vi 100** (5 bài) | Tách rõ kỹ năng _Tính nhẩm tròn chục_, _Đặt tính thẳng cột_, _Bài toán có lời văn 1 bước_; thêm `commonMistakes` (đặt lệch hàng đơn vị). | `VerticalArithmeticLab` (đặt tính 2 chữ số thẳng cột chục–đơn vị), `BaseTenBlocks` (gộp/bớt thanh chục và đơn vị). | `fill_number` (điền kết quả / điền chữ số còn thiếu trong phép đặt tính), `word_problem_steps`, `compare`; generator cộng trừ không nhớ ≤ 100. |
| T2  | **9. Thời gian, giờ và lịch** (4 bài)                            | Xem giờ đúng trên đồng hồ kim, thứ tự 7 ngày trong tuần, xem tờ lịch ngày.                                                               | `ClockAndCalendarLab` (xoay kim giờ đúng từ 1 đến 12 giờ, bấm chọn thứ ngày trên lịch tuần).                       | `visual_select` (chọn đồng hồ chỉ đúng giờ), `match_pairs` (đồng hồ kim ↔ đồng hồ số), `mcq` (hôm qua/hôm nay/ngày mai).                       |
| T2  | **10. Ôn tập cuối năm** (4 bài)                                  | Hệ thống hóa toàn bộ kiến thức Lớp 1 và bước đệm sang Lớp 2; hoàn thiện 3 hoạt động thực hành thành tương tác.                           | Tổng hợp học cụ Tập 1 + Tập 2.                                                                                     | Bộ generator tổng hợp cả năm; **Đề ôn Giữa HK2 & Cuối năm Lớp 1**.                                                                             |

#### C. Đầu ra mục tiêu Lớp 1

- **41 bài học** chuẩn hóa đầy đủ 100% có hình SVG + TTS + tối thiểu 10 câu/bài (**≥ 410 câu tĩnh** + **18 generator**).
- **10 `chapter.review`** + **3 hoạt động thực hành tương tác** (ghép hình phẳng, đo đồ vật bằng thước `cm`, làm đồng hồ) + **4 đề kiểm tra định kì**.

---

### 4.2. Toán Lớp 2

#### A. Đặc điểm & Định hướng UX Lớp 2

- **Quy mô hiện tại:** 14 chủ đề · 75 bài · 375 câu hỏi · 3 hoạt động thực hành.
- **Vấn đề cần xử lý:** Có **29 bài** lỗi `**bold**` và **13 bài** lỗi backtick; thiếu học cụ tách-gộp qua 10 (cộng trừ có nhớ trong phạm vi 20 và 100) và mô hình nhân/chia trực quan.
- **Yêu cầu riêng Lớp 2:**
  - Giao diện nút lớn (`52px+`), giữ hỗ trợ **Nghe đọc đề (`0.85x–0.9x`)** cho học sinh đọc chậm.
  - Trọng tâm sư phạm: **Kỹ thuật tách số qua 10** (`9 + 5 = 9 + 1 + 4`), **cộng trừ có nhớ trong phạm vi 100**, **bước đầu hiểu bản chất phép nhân (tổng các số hạng bằng nhau) và phép chia (chia đều)**, **số đến 1 000**.

#### B. Kế hoạch nâng cấp theo từng Chủ đề Lớp 2

| Tập | Chủ đề (Số bài)                                               | Trọng tâm nâng cấp nội dung & Sửa lỗi                                                                                                                                  | Học cụ tương tác & Hình SVG                                                                                          | Bộ sinh câu hỏi & Dạng bài ưu tiên                                                                                        |
| :-: | :------------------------------------------------------------ | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------ |
| T1  | **1. Ôn tập và bổ sung** (6 bài)                              | Dọn lỗi Markdown; làm rõ tên gọi thành phần phép tính (_Số hạng – Tổng_, _Số bị trừ – Số trừ – Hiệu_), _Số liền trước – Số liền sau_, _Tia số_, _Hơn – kém bao nhiêu_. | `NumberLineLab` (0–100 đánh dấu số liền trước/sau), sơ đồ đoạn thẳng trực quan bài toán nhiều hơn/ít hơn.            | `fill_number`, `match_pairs` (tên thành phần phép tính), `word_problem_steps` (nhiều hơn/ít hơn); generator ôn Lớp 1 → 2. |
| T1  | **2. Phép cộng, phép trừ trong phạm vi 20** (8 bài)           | Minh họa trực quan chiến lược **làm tròn 10** (`8 + 5 = 8 + 2 + 3`, `13 - 5 = 13 - 3 - 2`) thay vì học vẹt; tách kỹ năng tính nhẩm & giải toán.                        | `CountingBoard` (2 khung 10 ô ghép qua 10), `NumberLineLab` (nhảy 2 bước dừng ở mốc 10).                             | `fill_number`, `sort_order`, `compare`, `true_false`; generator cộng trừ qua 10 trong phạm vi 20.                         |
| T1  | **3. Làm quen với khối lượng, dung tích** (4 bài)             | Hiểu bản chất _nặng hơn – nhẹ hơn_, đơn vị `kg` và `l` (lít), giải toán cộng trừ kèm đơn vị.                                                                           | `MeasurementScaleLab` (cân đĩa thăng bằng, cân đồng hồ `kg`, ca đong nước `1 l`, `2 l`, `5 l`).                      | `fill_number` (đọc cân/ca đong), `compare` (so sánh khối lượng/dung tích), `word_problem_steps`.                          |
| T1  | **4. Phép cộng, phép trừ (có nhớ) trong phạm vi 100** (6 bài) | Làm rõ quy tắc nhớ `1` sang hàng chục khi cộng và mượn `1 chục` khi trừ; bảng `commonMistakes` (quên trả 1).                                                           | `BaseTenBlocks` (tự động đổi 10 ô đơn vị ↔ 1 thanh chục), `VerticalArithmeticLab` (hiển thị ô nhớ/mượn màu nổi bật). | `fill_number` (đặt tính từng cột + tìm `x`/số bị thiếu), `mcq`, `true_false`; generator cộng trừ có nhớ ≤ 100.            |
| T1  | **5. Làm quen với hình phẳng** (4 bài)                        | Phân biệt điểm, đoạn thẳng, đường thẳng, đường cong, đường gấp khúc, ba điểm thẳng hàng, hình tứ giác; tính độ dài đường gấp khúc.                                     | `GeometryAreaLab` (nối điểm vẽ đoạn thẳng/đường gấp khúc, kiểm tra 3 điểm thẳng hàng bằng thước).                    | `fill_number` (tính độ dài đường gấp khúc), `visual_select`, `true_false`.                                                |
| T1  | **6. Ngày – giờ, giờ – phút, ngày – tháng** (4 bài)           | Phân biệt giờ sáng/chiều/tối (`13 giờ` = `1 giờ chiều`), xem đồng hồ hơn kém (`6 giờ 15`, `6 giờ 30`), xem lịch tháng (tháng 28, 30, 31 ngày).                         | `ClockAndCalendarLab` (chế độ 12h ↔ 24h, đồng hồ kim phút nhảy 5 phút/bước, lịch tháng).                             | `match_pairs` (giờ chiều 24h ↔ 12h), `visual_select`, `mcq` (số ngày của tháng).                                          |
| T1  | **7. Ôn tập học kì 1** (4 bài)                                | Hệ thống toàn bộ kiến thức HK1 và bổ sung `chapter.review` tổng hợp.                                                                                                   | Tổng hợp học cụ HK1.                                                                                                 | Generator tổng hợp HK1; **Đề ôn Giữa HK1 & Cuối HK1 Lớp 2**.                                                              |
| T2  | **8. Phép nhân, phép chia** (9 bài)                           | Làm rõ _Thừa số – Tích_, _Số bị chia – Số chia – Thương_, bảng nhân 2, 5 và bảng chia 2, 5; liên hệ giữa nhân và chia.                                                 | `MultiplicationArrayLab` (xếp chấm/ô vuông theo hàng × cột và chia đều thành nhóm).                                  | `fill_number`, `match_pairs`, `word_problem_steps`, `true_false`; generator bảng nhân chia 2 & 5.                         |
| T2  | **9. Làm quen với hình khối** (2 bài)                         | Nhận biết hình trụ, hình cầu (cạnh hình lập phương, hộp chữ nhật); phân biệt vật lăn được và không lăn được.                                                           | `Solid3DNetLab` (xoay quan sát khối trụ, khối cầu, lập phương, hộp chữ nhật).                                        | `visual_select`, `match_pairs` (đồ vật thật ↔ khối hình), `true_false`.                                                   |
| T2  | **10. Các số trong phạm vi 1 000** (7 bài)                    | Cấu tạo số có 3 chữ số (_trăm – chục – đơn vị_), đọc viết số có số 0 ở giữa/cuối (`305`, `450`), so sánh số đến 1 000.                                                 | `BaseTenBlocks` (đầy đủ tấm 100, thanh 10, ô 1), `NumberLineLab` (0–1 000).                                          | `fill_number`, `compare`, `sort_order`; generator số trong phạm vi 1 000.                                                 |
| T2  | **11. Độ dài và đơn vị đo độ dài. Tiền Việt Nam** (4 bài)     | Đơn vị `dm`, `m`, `km` và bảng quy đổi cơ bản (`1 m = 10 dm = 100 cm`); nhận biết tờ tiền Việt Nam và tính tổng/tiền thừa.                                             | `MeasurementScaleLab` (thước `dm`/`cm` + khay chọn mệnh giá tiền Việt Nam trả tiền đồ vật).                          | `fill_number` (đổi đơn vị, tính tiền thối lại), `compare`, `match_pairs`.                                                 |
| T2  | **12. Phép cộng, phép trừ trong phạm vi 1 000** (5 bài)       | Cộng, trừ không nhớ và có nhớ 1 lần trong phạm vi 1 000; làm rõ cột trăm–chục–đơn vị.                                                                                  | `VerticalArithmeticLab` (3 chữ số), `BaseTenBlocks`.                                                                 | `fill_number`, `compare`, `word_problem_steps`; generator cộng trừ ≤ 1 000.                                               |
| T2  | **13. Làm quen với yếu tố thống kê, xác suất** (4 bài)        | Kiểm đếm ghi gạch, đọc biểu đồ tranh; phân biệt sự kiện **chắc chắn – có thể – không thể** xảy ra.                                                                     | `MotionAndChartLab` (bảng kéo thả tạo biểu đồ tranh + túi bóng màu rút ngẫu nhiên kiểm chứng khả năng xảy ra).       | `mcq`, `true_false` (chắc chắn/có thể/không thể), `fill_number` (đọc số liệu từ biểu đồ tranh SVG).                       |
| T2  | **14. Ôn tập cuối năm** (8 bài)                               | Tổng hợp 4 phép tính, đo lường, hình học, thống kê; hoàn thiện 3 hoạt động thực hành tương tác.                                                                        | Tổng hợp học cụ Tập 1 + Tập 2.                                                                                       | Generator tổng hợp cả năm; **Đề ôn Giữa HK2 & Cuối năm Lớp 2**.                                                           |

#### C. Đầu ra mục tiêu Lớp 2

- **75 bài học** sạch 100% lỗi Markdown/backtick, tối thiểu 10 câu/bài (**≥ 750 câu tĩnh** + **26 generator**).
- **14 `chapter.review`** + **3 hoạt động thực hành tương tác** (cân kg/đong lít, lập thời khóa biểu, điều tra lập biểu đồ tranh) + **4 đề kiểm tra định kì**.

---

### 4.3. Toán Lớp 3

#### A. Đặc điểm & Định hướng UX Lớp 3

- **Quy mô hiện tại:** 16 chủ đề · 81 bài · 405 câu hỏi · 3 hoạt động thực hành.
- **Vấn đề cần xử lý:** **81/81 bài** dùng mục tiêu mẫu chung chung; **31 bài** lỗi `**bold**`; **19 bài** lỗi backtick; thiếu học cụ bảng cửu chương 3–9, thước/ê-ke góc vuông, tính chu vi & diện tích hình chữ nhật/hình vuông, đồng hồ chính xác từng phút và số La Mã.
- **Yêu cầu riêng Lớp 3:**
  - Viết lại toàn bộ **81 mục tiêu (`objectives`)** cụ thể theo chuẩn kiến thức kỹ năng từng bài.
  - Bổ sung **Bảng nháp tay (`ScratchpadCanvas`)** vì học sinh bắt đầu nhân chia số có 2–5 chữ số và giải toán 2 bước tính.
  - Phân tách rõ 2–3 kỹ năng trong mỗi bài (ví dụ: _Tính nhẩm / Đặt tính_, _Tìm thành phần chưa biết_, _Bài toán 2 bước_).

#### B. Kế hoạch nâng cấp theo từng Chủ đề Lớp 3

| Tập | Chủ đề (Số bài)                                                         | Trọng tâm nâng cấp nội dung & Sửa lỗi                                                                                                                       | Học cụ tương tác & Hình SVG                                                                                                                                              | Bộ sinh câu hỏi & Dạng bài ưu tiên                                                                                                 |
| :-: | :---------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------- |
| T1  | **1. Ôn tập và bổ sung** (8 bài)                                        | Viết lại 8 mục tiêu cụ thể; sửa lỗi Markdown; nhấn mạnh tìm thành phần chưa biết trong phép tính, ôn cộng trừ ≤ 1 000, gấp một số lên một số lần.           | `NumberLineLab`, sơ đồ đoạn thẳng bài toán nhiều/ít hơn & gấp/giảm một số lần.                                                                                           | `fill_number`, `word_problem_steps`, `match_pairs`; generator tìm thành phần chưa biết.                                            |
| T1  | **2. Bảng nhân, bảng chia** (7 bài)                                     | Hoàn thiện bảng nhân/chia `3, 4, 6, 7, 8, 9`; mẹo ghi nhớ nhanh (đối xứng giao hoán, ngón tay bảng 9); giảm một số đi một số lần & so sánh gấp mấy lần.     | `MultiplicationArrayLab` (lưới bảng cửu chương 1–9 tương tác bấm ô đọc phép tính & phép chia tương ứng).                                                                 | `fill_number` (tốc độ), `match_pairs`, `true_false`, `word_problem_steps`; generator toàn bộ bảng nhân chia 2–9.                   |
| T1  | **3. Làm quen với hình phẳng, hình khối** (7 bài)                       | Điểm ở giữa, trung điểm đoạn thẳng; góc vuông – góc không vuông; tâm, bán kính, đường kính hình tròn; đỉnh – cạnh – mặt của khối lập phương & hộp chữ nhật. | `AngleAndLinesLab` (ê-ke ảo đặt vào góc để kiểm tra vuông/không vuông), `GeometryAreaLab` (tìm trung điểm, vẽ bán kính/đường kính), `Solid3DNetLab` (đếm đỉnh/cạnh/mặt). | `visual_select`, `fill_number` (tính đường kính = $2 \times r$, đếm mặt/đỉnh/cạnh), `true_false`.                                  |
| T1  | **4. Phép nhân, phép chia trong phạm vi 100** (7 bài)                   | Nhân số có 2 chữ số với số có 1 chữ số; chia hết và **chia có dư** (`r < số chia`); biểu thức có ngoặc và thứ tự thực hiện phép tính.                       | `VerticalArithmeticLab` (nhân/chia đặt tính bậc thang), `MultiplicationArrayLab` (chia nhóm dư).                                                                         | `fill_number` (tìm thương và số dư, tính giá trị biểu thức), `true_false`, `word_problem_steps`; generator chia có dư & biểu thức. |
| T1  | **5. Một số đơn vị đo độ dài, khối lượng, dung tích, nhiệt độ** (6 bài) | Bổ sung đơn vị nhỏ hơn (`mm`, `g`, `ml`) và **nhiệt độ (°C)**; bảng quy đổi `1 cm = 10 mm`, `1 kg = 1 000 g`, `1 l = 1 000 ml`.                             | `MeasurementScaleLab` (thước `mm`, cân `g`, xi-lanh chia vạch `ml`, nhiệt kế kéo cột thủy ngân °C).                                                                      | `fill_number` (đọc vạch đo & đổi đơn vị), `compare`, `mcq`.                                                                        |
| T1  | **6. Phép nhân, phép chia trong phạm vi 1 000** (5 bài)                 | Đặt tính nhân/chia số 3 chữ số cho số 1 chữ số (kể cả trường hợp chữ số `0` ở thương); bài toán giải bằng hai bước tính.                                    | `VerticalArithmeticLab` (3 chữ số chia 1 chữ số), sơ đồ tóm tắt 2 bước.                                                                                                  | `fill_number`, `word_problem_steps` (bước 1 → bước 2), `true_false`; generator nhân chia ≤ 1 000.                                  |
| T1  | **7. Ôn tập học kì 1** (4 bài)                                          | Viết `chapter.review` tổng hợp HK1; phân loại dạng toán hay nhầm (thứ tự phép tính, số dư lớn hơn số chia).                                                 | Tổng hợp học cụ HK1.                                                                                                                                                     | Generator tổng hợp HK1; **Đề ôn Giữa HK1 & Cuối HK1 Lớp 3**.                                                                       |
| T2  | **8. Các số đến 10 000** (5 bài)                                        | Đọc viết cấu tạo số 4 chữ số, làm tròn số đến hàng chục/trăm/nghìn, **chữ số La Mã** (I đến XX).                                                            | `NumberLineLab` (trục 0–10 000 minh họa làm tròn), bảng ghép chữ số La Mã I–XX.                                                                                          | `fill_number`, `match_pairs` (số tự nhiên ↔ số La Mã), `sort_order`; generator số đến 10 000 & làm tròn.                           |
| T2  | **9. Chu vi, diện tích một số hình phẳng** (4 bài)                      | Phân biệt rạch ròi **Chu vi** (viền ngoài, `cm`) và **Diện tích** (bề mặt phủ ô vuông `1 cm²`); công thức hình chữ nhật, hình vuông.                        | `GeometryAreaLab` (lưới ô `1 cm²` kéo kích thước dài/rộng thấy trực tiếp số ô vuông tăng lên và đường viền chu vi).                                                      | `fill_number` (tính P, S hoặc tìm cạnh khi biết P/S), `compare`, `word_problem_steps`; generator chu vi/diện tích.                 |
| T2  | **10. Cộng, trừ, nhân, chia trong phạm vi 10 000** (5 bài)              | Đặt tính 4 chữ số; tính nhẩm tròn nghìn/tròn trăm; bài toán rút về đơn vị.                                                                                  | `VerticalArithmeticLab` (4 chữ số).                                                                                                                                      | `fill_number`, `word_problem_steps` (rút về đơn vị), `true_false`; generator 4 phép tính ≤ 10 000.                                 |
| T2  | **11. Các số đến 100 000** (4 bài)                                      | Mở rộng hàng chục nghìn; so sánh và làm tròn đến hàng chục nghìn.                                                                                           | `NumberLineLab` (0–100 000), bảng hàng lớp.                                                                                                                              | `fill_number`, `compare`, `sort_order`; generator số đến 100 000.                                                                  |
| T2  | **12. Cộng, trừ trong phạm vi 100 000** (3 bài)                         | Cộng trừ có nhớ nhiều lần tới 5 chữ số; kiểm tra ước lượng kết quả.                                                                                         | `VerticalArithmeticLab` (5 chữ số).                                                                                                                                      | `fill_number`, `compare`, `word_problem_steps`; generator cộng trừ ≤ 100 000.                                                      |
| T2  | **13. Xem đồng hồ. Tháng – năm. Tiền Việt Nam** (4 bài)                 | Xem giờ chính xác đến từng phút (cả giờ hơn & giờ kém); năm nhuận 366 ngày, tháng 30/31/28–29 ngày; tiền mệnh giá tới 100 000 đồng.                         | `ClockAndCalendarLab` (kim phút chính xác từng vạch 1 phút, chuyển đổi giờ kém ↔ giờ hơn), khay tiền VN mở rộng.                                                         | `fill_number`, `match_pairs`, `word_problem_steps` (tính khoảng thời gian / mua bán).                                              |
| T2  | **14. Nhân, chia trong phạm vi 100 000** (3 bài)                        | Nhân/chia số 5 chữ số cho số 1 chữ số (kể cả phép chia có dư ở phạm vi lớn).                                                                                | `VerticalArithmeticLab` (5 chữ số).                                                                                                                                      | `fill_number`, `true_false`, `word_problem_steps`; generator nhân chia ≤ 100 000.                                                  |
| T2  | **15. Làm quen với yếu tố thống kê, xác suất** (3 bài)                  | Bảng thống kê số liệu 2 dòng; thống kê kết quả lặp lại của phép thử đồng xu/xúc xắc (đếm số lần xuất hiện).                                                 | `MotionAndChartLab` (nút tung đồng xu/xúc xắc 1 lần hoặc 10 lần tự động ghi bảng thống kê).                                                                              | `fill_number` (đọc bảng số liệu), `mcq`, `true_false`.                                                                             |
| T2  | **16. Ôn tập cuối năm** (6 bài)                                         | Hệ thống hóa toàn bộ kiến thức Lớp 3 và chuẩn bị sang Lớp 4; hoàn thiện 3 hoạt động thực hành tương tác.                                                    | Tổng hợp học cụ Tập 1 + Tập 2.                                                                                                                                           | Generator tổng hợp cả năm; **Đề ôn Giữa HK2 & Cuối năm Lớp 3**.                                                                    |

#### C. Đầu ra mục tiêu Lớp 3

- **81 bài học** viết lại mục tiêu chuẩn 100%, sạch lỗi Markdown/backtick, tối thiểu 10 câu/bài (**≥ 810 câu tĩnh** + **30 generator**).
- **16 `chapter.review`** + **3 hoạt động thực hành tương tác** (ê-ke/compa, đo `mm/g/ml/°C`, đo tính P & S) + **4 đề kiểm tra định kì**.

---

### 4.4. Toán Lớp 4

#### A. Đặc điểm & Định hướng UX Lớp 4

- **Quy mô hiện tại:** 13 chủ đề · 73 bài · 365 câu hỏi · 3 hoạt động thực hành.
- **Vấn đề cần xử lý:** **41 bài** lỗi `**bold**` (cao nhất trong 5 lớp) và **6 bài** lỗi backtick; thiếu hoàn toàn học cụ đo góc bằng thước đo độ, vẽ đường vuông góc/song song, hình bình hành/hình thoi và đặc biệt là **toàn bộ hệ thống Phân số (3 chủ đề, 14 bài)** chưa có hình minh họa.
- **Yêu cầu riêng Lớp 4:**
  - Giao diện chuyển sang giai đoạn **Cuối cấp (`upper`)**: hỗ trợ nhập phân số (`a/b`) trên `NumericKeypad`, có **Bảng nháp tay** và sơ đồ minh họa bài toán điển hình (_Tìm hai số khi biết tổng và hiệu_, _Trung bình cộng_, _Tìm phân số của một số_).

#### B. Kế hoạch nâng cấp theo từng Chủ đề Lớp 4

| Tập | Chủ đề (Số bài)                                             | Trọng tâm nâng cấp nội dung & Sửa lỗi                                                                                                                                    | Học cụ tương tác & Hình SVG                                                                                                              | Bộ sinh câu hỏi & Dạng bài ưu tiên                                                                                                               |
| :-: | :---------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------- |
| T1  | **1. Ôn tập và bổ sung** (6 bài)                            | Dọn lỗi Markdown; ôn số đến 100 000, số chẵn/lẻ, biểu thức chứa 1–2–3 chữ và **bài toán Tìm hai số khi biết tổng và hiệu**.                                              | Sơ đồ 2 đoạn thẳng (Số lớn = `(Tổng + Hiệu) : 2`, Số bé = `(Tổng - Hiệu) : 2`).                                                          | `fill_number`, `word_problem_steps` (tổng–hiệu), `mcq`; generator biểu thức chứa chữ & tổng–hiệu.                                                |
| T1  | **2. Góc và đơn vị đo góc** (3 bài)                         | Phân biệt **góc nhọn, góc vuông, góc tù, góc bẹt**; cách đặt tâm thước đo độ trùng đỉnh góc và vạch `0°` trùng cạnh góc.                                                 | `AngleAndLinesLab` (thước đo độ xoay/kéo tự do đặt lên góc để đọc số đo `0°–180°`).                                                      | `fill_number` (đọc số đo trên thước đo độ SVG), `match_pairs` (số đo ↔ loại góc), `visual_select`.                                               |
| T1  | **3. Số có nhiều chữ số** (7 bài)                           | Lớp đơn vị, lớp nghìn, **lớp triệu**; số tự nhiên; dãy số tự nhiên; làm tròn số đến hàng trăm nghìn.                                                                     | Bảng phân lớp 9 cột tương tác (bấm từng chữ số xem giá trị vị trí: trăm triệu → đơn vị).                                                 | `fill_number` (giá trị chữ số, làm tròn), `compare`, `sort_order`; generator số lớp triệu.                                                       |
| T1  | **4. Một số đơn vị đo đại lượng** (5 bài)                   | Đơn vị khối lượng (`yến, tạ, tấn`), diện tích (`dm², m², mm²`), thời gian (`giây, thế kỉ`); quy tắc nhân/chia 10 hoặc 100.                                               | `MeasurementScaleLab` (bảng quy đổi bậc thang trực quan cho khối lượng, diện tích $1\text{ m}^2 = 100\text{ dm}^2$, thời gian & thế kỉ). | `fill_number` (đổi đơn vị hỗn hợp `3 tấn 45 kg = ... kg`), `compare`, `true_false`; generator quy đổi đại lượng.                                 |
| T1  | **5. Phép cộng và phép trừ** (5 bài)                        | Cộng trừ số có nhiều chữ số; tính chất giao hoán & kết hợp để tính thuận tiện (ghép cặp tròn trăm/nghìn).                                                                | `VerticalArithmeticLab` (số đến hàng triệu), thẻ kéo ghép cặp tính nhanh.                                                                | `fill_number`, `match_pairs` (biểu thức tính bằng cách thuận tiện), `word_problem_steps`; generator cộng trừ số lớn.                             |
| T1  | **6. Đường thẳng vuông góc. Đường thẳng song song** (6 bài) | Nhận biết & vẽ đường vuông góc, đường song song; nhận biết **hình bình hành** (2 cặp cạnh đối song song, bằng nhau) và **hình thoi** (4 cạnh bằng nhau).                 | `AngleAndLinesLab` (ê-ke trượt trên thước thẳng vẽ song song/vuông góc), `GeometryAreaLab` (kéo đỉnh hình bình hành/hình thoi).          | `visual_select`, `true_false` (tính chất cạnh/góc), `match_pairs`.                                                                               |
| T1  | **7. Ôn tập học kì 1** (5 bài)                              | Hoàn thiện `chapter.review` tổng hợp toàn bộ HK1 Lớp 4.                                                                                                                  | Tổng hợp học cụ HK1.                                                                                                                     | Generator tổng hợp HK1; **Đề ôn Giữa HK1 & Cuối HK1 Lớp 4**.                                                                                     |
| T2  | **8. Phép nhân và phép chia** (11 bài)                      | Nhân với số có 1–2 chữ số, nhân nhẩm với `10, 100, 1000`, tính chất phân phối; chia cho số có 1–2 chữ số (ước lượng thương), **tìm số trung bình cộng** & rút về đơn vị. | `VerticalArithmeticLab` (nhân 2 chữ số, chia 2 chữ số từng bước + gợi ý ước lượng thương), mô hình san đều cột minh họa Trung bình cộng. | `fill_number`, `word_problem_steps` (trung bình cộng, rút về đơn vị), `true_false`; generator nhân/chia 2 chữ số & TBC.                          |
| T2  | **9. Làm quen với yếu tố thống kê, xác suất** (4 bài)       | **Dãy số liệu**, **biểu đồ cột** (đọc và phân tích tăng/giảm, tổng/trung bình), số lần lặp lại của khả năng xảy ra.                                                      | `MotionAndChartLab` (kéo chỉnh chiều cao cột biểu đồ + mô phỏng rút thẻ/tung xúc xắc).                                                   | `fill_number` (đọc biểu đồ cột SVG), `mcq`, `true_false`.                                                                                        |
| T2  | **10. Phân số** (7 bài)                                     | Khái niệm phân số $\frac{a}{b}$, phân số và phép chia số tự nhiên, **tính chất cơ bản của phân số**, rút gọn phân số, **quy đồng mẫu số**, so sánh phân số.              | `FractionVisualizer` (chia băng giấy/hình tròn thấy $\frac{1}{2} = \frac{2}{4} = \frac{3}{6}$; quy đồng hai thanh bằng nhau để so sánh). | `fill_number` (nhập tử/mẫu phân số rút gọn), `compare` (`<, >, =` 2 phân số), `sort_order`, `visual_select`; generator rút gọn/quy đồng/so sánh. |
| T2  | **11. Phép cộng, phép trừ phân số** (3 bài)                 | Cộng, trừ phân số cùng mẫu số và khác mẫu số (tạo bước quy đồng trung gian rõ ràng); tính chất kết hợp cộng phân số.                                                     | `FractionVisualizer` (gộp/bớt phần tô màu trên thanh quy đồng mẫu).                                                                      | `fill_number` (kết quả phân số tối giản), `match_pairs`, `word_problem_steps`; generator cộng trừ phân số.                                       |
| T2  | **12. Phép nhân, phép chia phân số** (4 bài)                | Nhân phân số (nhân tử với tử, mẫu với mẫu); **chia phân số** (nhân với phân số đảo ngược); **tìm phân số của một số**.                                                   | `FractionVisualizer` (lưới chữ nhật chồng lớp minh họa $\frac{2}{3} \times \frac{3}{4}$), sơ đồ chia đoạn tìm phân số của một số.        | `fill_number`, `word_problem_steps` (tìm phân số của một số), `true_false`; generator nhân/chia phân số.                                         |
| T2  | **13. Ôn tập cuối năm** (7 bài)                             | Tổng hợp số lớn, 4 phép tính số tự nhiên & phân số, hình học, biểu đồ; hoàn thiện 3 hoạt động thực hành tương tác.                                                       | Tổng hợp học cụ Tập 1 + Tập 2.                                                                                                           | Generator tổng hợp cả năm; **Đề ôn Giữa HK2 & Cuối năm Lớp 4**.                                                                                  |

#### C. Đầu ra mục tiêu Lớp 4

- **73 bài học** sạch 100% lỗi Markdown/backtick, tối thiểu 10–12 câu/bài (**≥ 730 câu tĩnh** + **32 generator**).
- **13 `chapter.review`** + **3 hoạt động thực hành tương tác** (đo góc/vẽ song song, quy đổi đại lượng, khảo sát vẽ biểu đồ cột) + **4 đề kiểm tra định kì**.

---

### 4.5. Toán Lớp 5

#### A. Đặc điểm & Định hướng UX Lớp 5

- **Quy mô hiện tại:** 12 chủ đề · 75 bài · 375 câu hỏi · 3 hoạt động thực hành.
- **Vấn đề cần xử lý:** **75/75 bài** dùng mục tiêu mẫu chung chung; **40 bài** lỗi `**bold**` và **20 bài** lỗi backtick; thiếu học cụ số thập phân, tỉ số phần trăm, cắt ghép diện tích tam giác/hình thang/hình tròn, hình khối 3D (hình hộp chữ nhật, lập phương, trụ), mô phỏng chuyển động đều và biểu đồ hình quạt tròn.
- **Yêu cầu riêng Lớp 5:**
  - Viết lại toàn bộ **75 mục tiêu (`objectives`)** cụ thể và chính xác theo SGK.
  - Là lớp cuối cấp Tiểu học: bổ sung các bài/chủ đề luyện nâng cao nhẹ (_Tỉ số – Tổng/Hiệu tỉ_, _Bài toán 2 chuyển động_, _Diện tích hình ghép_, _Tỉ số phần trăm thực tế_) giúp học sinh vững vàng vào Lớp 6.

#### B. Kế hoạch nâng cấp theo từng Chủ đề Lớp 5

| Tập | Chủ đề (Số bài)                                                                        | Trọng tâm nâng cấp nội dung & Sửa lỗi                                                                                                                                            | Học cụ tương tác & Hình SVG                                                                                                                           | Bộ sinh câu hỏi & Dạng bài ưu tiên                                                                                                           |
| :-: | :------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------- |
| T1  | **1. Ôn tập và bổ sung** (9 bài)                                                       | Viết lại 9 mục tiêu; sửa lỗi Markdown; ôn số tự nhiên, phân số, **phân số thập phân**, hỗn số, **Tìm hai số khi biết tổng–tỉ / hiệu–tỉ**.                                        | `FractionVisualizer` (hỗn số & phân số thập phân), sơ đồ chia phần bằng nhau cho bài toán Tổng–Tỉ & Hiệu–Tỉ.                                          | `fill_number`, `word_problem_steps` (tổng–tỉ, hiệu–tỉ), `match_pairs`; generator hỗn số & tổng/hiệu tỉ.                                      |
| T1  | **2. Số thập phân** (5 bài)                                                            | Cấu tạo phần nguyên & phần thập phân; hàng phần mười, phần trăm, phần nghìn; viết số đo đại lượng dưới dạng số thập phân; so sánh và làm tròn.                                   | `NumberLineLab` (zoom từ `0–1` → `0,1` → `0,01` để thấy vị trí số thập phân), bảng hàng thập phân tương tác.                                          | `fill_number`, `compare`, `sort_order`; generator đọc viết/so sánh/làm tròn số thập phân.                                                    |
| T1  | **3. Một số đơn vị đo diện tích** (4 bài)                                              | Bổ sung `km²` và **héc-ta (`ha`)** (`1 ha = 10 000 m²`, `1 km² = 100 ha`); đổi đơn vị diện tích dưới dạng số thập phân.                                                          | `MeasurementScaleLab` (lưới quy đổi $1\text{ km}^2 = 100\text{ ha}$ và tỉ lệ 100 giữa các đơn vị diện tích).                                          | `fill_number` (đổi đơn vị sang số thập phân), `compare`, `word_problem_steps`; generator đổi đơn vị diện tích.                               |
| T1  | **4. Các phép tính với số thập phân** (6 bài)                                          | Đặt tính thẳng dấu phẩy khi cộng/trừ; đếm chữ số thập phân đặt dấu phẩy khi nhân; **chuyển dấu phẩy khi chia cho số thập phân**; nhân/chia nhẩm với `10, 100, 0,1, 0,01`.        | `VerticalArithmeticLab` (chế độ số thập phân: căn thẳng dấu phẩy, hoạt ảnh dịch chuyển dấu phẩy khi chia).                                            | `fill_number`, `true_false` (bắt lỗi đặt sai dấu phẩy), `word_problem_steps`; generator 4 phép tính thập phân.                               |
| T1  | **5. Một số hình phẳng. Chu vi và diện tích** (5 bài)                                  | Diện tích **hình tam giác**, **hình thang**, **chu vi & diện tích hình tròn** ($\pi \approx 3{,}14$); tính diện tích hình ghép phức hợp.                                         | `GeometryAreaLab` (hoạt ảnh kéo ghép 2 tam giác thành HCN, cắt đôi hình thang thành tam giác/HCN, trải chu vi hình tròn dài $d \times 3{,}14$).       | `fill_number` (tính $S, C$ hoặc tìm đáy/chiều cao ngược lại), `visual_select`, `word_problem_steps`; generator tam giác/thang/tròn.          |
| T1  | **6. Ôn tập học kì 1** (6 bài)                                                         | Hoàn thiện `chapter.review` tổng hợp HK1 Lớp 5; lưu ý các lỗi mất điểm hay gặp về dấu phẩy và đơn vị.                                                                            | Tổng hợp học cụ HK1.                                                                                                                                  | Generator tổng hợp HK1; **Đề ôn Giữa HK1 & Cuối HK1 Lớp 5**.                                                                                 |
| T2  | **7. Tỉ số và các bài toán liên quan** (9 bài)                                         | Tỉ số và **tỉ số phần trăm** (`%`); 3 dạng toán phần trăm cốt lõi (_Tìm tỉ số % của 2 số_, _Tìm $p\%$ của $A$_, _Tìm một số biết $p\%$ của nó_); tỉ lệ bản đồ & chia tỉ lệ.      | `FractionVisualizer` (lưới 100 ô vuông tô màu biểu diễn $p\%$), thanh tỉ lệ bản đồ.                                                                   | `fill_number`, `match_pairs` (phân số ↔ thập phân ↔ `%`), `word_problem_steps` (lãi suất/giảm giá/tỉ lệ bản đồ); generator 3 dạng `%`.       |
| T2  | **8. Thể tích. Đơn vị đo thể tích** (4 bài)                                            | Khái niệm thể tích; đơn vị `cm³`, `dm³`, `m³`; bảng quy đổi **nhảy 1 000 lần** (`1 dm³ = 1 000 cm³ = 1 lít`).                                                                    | `Solid3DNetLab` (xếp từng khối lập phương đơn vị `1 cm³` lấp đầy lớp đáy và nhân số lớp).                                                             | `fill_number` (đếm khối lập phương nhỏ, đổi đơn vị `m³ ↔ dm³ ↔ cm³`), `compare`; generator thể tích đơn vị.                                  |
| T2  | **9. Diện tích và thể tích của một số hình khối** (7 bài)                              | Diện tích xung quanh ($S_{xq}$), toàn phần ($S_{tp}$), thể tích ($V$) của **hình hộp chữ nhật** và **hình lập phương**; giới thiệu **hình trụ**.                                 | `Solid3DNetLab` (mở 6 mặt hình khai triển hộp chữ nhật/lập phương ngay trên màn hình để tính $S_{xq}, S_{tp}$ và minh họa $V = a \times b \times c$). | `fill_number` (tính $S_{xq}, S_{tp}, V$, bài toán bể nước/sơn phòng), `true_false`, `word_problem_steps`; generator hình khối.               |
| T2  | **10. Số đo thời gian, vận tốc và các bài toán liên quan đến chuyển động đều** (8 bài) | Cộng/trừ/nhân/chia số đo thời gian (nhớ quy đổi hệ 60); công thức $v = s : t$, $s = v \times t$, $t = s : v$; **chuyển động ngược chiều & cùng chiều**; đổi đơn vị `km/h ↔ m/s`. | `MotionAndChartLab` (đường đua 2 xe chạy trực quan theo thời gian thực, thanh kéo thời gian thấy khoảng cách thay đổi và điểm gặp nhau).              | `fill_number` (tính toán thời gian hệ 60, tính $v, s, t$), `word_problem_steps` (gặp nhau / đuổi kịp), `compare`; generator chuyển động đều. |
| T2  | **11. Một số yếu tố thống kê và xác suất** (4 bài)                                     | **Biểu đồ hình quạt tròn** (đọc tỉ số % & quy đổi số lượng); **tỉ số mô tả số lần lặp lại** của kết quả thí nghiệm ngẫu nhiên.                                                   | `MotionAndChartLab` (biểu đồ quạt tròn tương tác chạm từng miếng quạt xem % & giá trị + mô phỏng tung xúc xắc/quay vòng quay).                        | `fill_number` (tính số liệu từ biểu đồ quạt tròn), `mcq`, `true_false`.                                                                      |
| T2  | **12. Ôn tập cuối năm** (8 bài)                                                        | Tổng hợp trọng tâm toàn bậc Tiểu học & cầu nối tư duy sang Toán 6; hoàn thiện 3 hoạt động thực hành tương tác.                                                                   | Tổng hợp học cụ Tập 1 + Tập 2.                                                                                                                        | Generator tổng hợp cả năm & ôn thi vào lớp 6; **Đề ôn Giữa HK2 & Cuối năm Lớp 5**.                                                           |

#### C. Đầu ra mục tiêu Lớp 5

- **75 bài học** viết lại mục tiêu chuẩn 100%, sạch lỗi Markdown/backtick, tối thiểu 10–12 câu/bài (**≥ 750 câu tĩnh** + **34 generator**).
- **12 `chapter.review`** + **3 hoạt động thực hành tương tác** (cắt ghép tính diện tích, tính diện tích/thể tích hình hộp & lập phương, đọc biểu đồ quạt tròn) + **4 đề kiểm tra định kì**.

---

## 5. Thiết kế Luồng Giao diện & Trải nghiệm Người dùng (UI/UX Blueprint)

### 5.1. Cổng `/hoc-toan/` (`LearningCourseOverview.tsx`)

- Giữ tab chọn 3 cấp học (_Tiểu học_, _THCS_, _THPT_); khi chọn **Tiểu học**:
  - **5 thẻ Lớp 1–5** hiển thị chủ đề màu riêng từng lớp, số bài đã hoàn thành (`x/41`, `x/75`...), huy hiệu sao đã kiếm và nút **"Học tiếp ngay"** trỏ thẳng tới bài đang dở.
  - **Thanh tìm kiếm toàn cấp Tiểu học không dấu** (gõ `"phan so"`, `"dien tich"`, `"bang nhan"` tìm tức thì bài học ở lớp tương ứng).
  - **Thẻ "Thử thách nhanh 5 phút":** Chọn ngẫu nhiên 5 câu từ các bài đã mở của lớp đang chọn để ôn tập hằng ngày.
  - **Danh sách Tập 1 / Tập 2** theo chủ đề bên dưới rõ ràng, gọn trên mobile 1 cột.

### 5.2. Trang Lộ trình Lớp `/hoc-toan/lop-[1..5]/` (`MathLearningView.tsx`)

- Thêm nút chuyển đổi **2 chế độ xem**:
  1. **Bản đồ hành trình (mặc định cho học sinh):** Các chủ đề trình bày như chặng hành trình đánh số rõ ràng, hiện số sao đạt được, trạng thái bài (_Chưa học / Đang học / Hoàn thành / Cần ôn lại_), nổi bật nút _Bài tiếp theo_.
  2. **Mục lục chi tiết (cho Phụ huynh / Giáo viên):** Bảng gọn theo Tập 1 / Tập 2, lọc nhanh theo chủ đề, thanh tìm kiếm không dấu.
- **Khối Ôn thi Định kì:** 4 nút truy cập nhanh **Giữa HK1 · Cuối HK1 · Giữa HK2 · Cuối năm** (mở bài kiểm tra tổng hợp hoặc chuyển sang `/thi-toan/` đã lọc sẵn đúng lớp).
- **Khối Hoạt động thực hành trải nghiệm:** Nâng cấp 3 hoạt động/lớp từ dạng text đóng mở (`<details>`) thành nhiệm vụ từng bước có checklist đánh dấu hoàn thành & nhận sao thưởng.

### 5.3. Trang Chi tiết Bài học `/hoc-toan/lop-[1..5]/[slug]/`

Bố cục 4 tab gọn, 1 hành động chính rõ ràng trên mỗi màn hình:

1. **Tab 1 — Khám phá** _(chỉ hiển thị với bài có `manipulative`, mặc định mở đầu tiên để đúng tinh thần "Show, then explain")_: Học cụ tương tác + 2–3 nhiệm vụ khám phá + nút _"Tôi đã hiểu → Xem lý thuyết"_.
2. **Tab 2 — Lý thuyết & Ví dụ**:
   - Thanh công cụ đầu bài: **🔊 Nghe đọc bài**, thời lượng ước tính, tiến độ bài.
   - _Kiến thức cần nhớ_ (có hình `MathVisualSvg`) → _Các dạng toán & Ví dụ từng bước_ → _Lỗi hay gặp_ → _Thẻ ghi nhớ nhanh_.
   - Nút CTA lớn: _"Đã hiểu bài · Bắt đầu luyện tập →"_.
3. **Tab 3 — Luyện tập**:
   - Chọn mức độ (_Cơ bản / Thành thạo / Thử thách_) hoặc _"Sinh đề mới vô hạn"_.
   - Hiển thị 7 dạng câu hỏi tương tác, nút **🔊 Nghe câu hỏi**, nút bật/tắt **✏️ Nháp tay**, và `NumericKeypad` khi làm bài điền số trên mobile.
4. **Tab 4 — Kiểm tra**:
   - Chọn câu hỏi tách biệt (`role: 'check'` + câu sinh mới), không hiện đáp án trước khi nộp.
   - Nộp bài → Chấm điểm tổng & chi tiết theo từng `skillId` → Gợi ý bài/kỹ năng dưới 80% → Cộng ⭐ sao & xu thưởng nếu đạt `>= 80%`.

### 5.4. Trang Ôn tập Chủ đề `/hoc-toan/lop-[1..5]/chuong-[slug]/`

- Phần 1: **Thẻ ghi nhớ chủ đề (`chapter.review`)** — tóm tắt công thức/quy tắc cốt lõi của cả chủ đề kèm nút lật thẻ/nghe đọc.
- Phần 2: **Danh sách bài trong chủ đề** kèm trạng thái hoàn thành hiện tại.
- Phần 3: **Kiểm tra tổng hợp chủ đề** (12–15 câu lấy đều theo round-robin qua tất cả các `skillId` của chủ đề) + nhận huy hiệu chủ đề khi đạt `>= 80%`.

### 5.5. Trang Tiến độ & Góc Phụ huynh `/hoc-toan/lop-[1..5]/tien-do/`

- **Tổng quan tiến độ:** % hoàn thành Tập 1, Tập 2, tổng ⭐ sao, chuỗi ngày học liên tiếp, đồng bộ tài khoản (nếu đã đăng nhập).
- **Bản đồ Kỹ năng & Bài cần ôn lại:** Nhóm các kỹ năng `< 80%` kèm nút _"Luyện ngay kỹ năng này"_.
- **Góc Phụ huynh / Giáo viên:**
  - Nút **🖨️ In phiếu bài tập (PDF/A4)**: Tự động tạo 10–15 bài toán từ các generator của lớp/chủ đề đang chọn (có tùy chọn _In kèm đáp án ở trang cuối_) dùng CSS `@media print` chuẩn khổ A4, sạch header/footer web.

---

## 6. Lộ trình Triển khai theo Sprint (Sprint H0 → Sprint H7)

### Sprint H0 — Nền tảng Kỹ thuật, Sửa lỗi & Công cụ Audit

- **Mục tiêu:** Sửa triệt để lỗi hiển thị Markdown, giảm dung lượng bundle, hoàn thiện schema v2 và có script kiểm tra chất lượng dữ liệu tự động.
- **File tạo/sửa:**
  - Sửa `apps/web/src/components/hoc-toan/MathContent.tsx` (hỗ trợ `**bold**`, `*italic*`, `` `code` ``, xuống dòng).
  - Sửa `apps/web/src/lib/hoc-toan/service.ts` + tạo `apps/web/src/lib/hoc-toan/primary-index.ts` và `apps/web/src/lib/hoc-toan/catalogs/grade-[1..5].ts`.
  - Cập nhật `apps/web/src/pages/hoc-toan/[gradePath]/index.astro`, `[slug].astro`, `tien-do.astro` truyền đúng dữ liệu từng lớp.
  - Tạo `scripts/audit-hoc-toan.mjs` kiểm tra: lỗi `**`/backtick còn sót, mục tiêu mẫu rập khuôn, đáp án trùng lặp, LaTeX lỗi cú pháp, độ phủ câu hỏi `practice`/`check`.
- **Tiêu chí nghiệm thu (DoD):** Không còn ký tự `**` hoặc `` ` `` hiển thị thô; `service.test.ts` pass 100%; `pnpm --filter @toan1/web build` pass; `audit-hoc-toan.mjs` chạy báo cáo chính xác.

### Sprint H1 — Nâng cấp UX Tiểu học, 7 Dạng câu hỏi, TTS, Bảng nháp & Gamification

- **Mục tiêu:** Hoàn thiện khung giao diện học tập chuẩn CPA, trợ năng cho trẻ em và cầu nối phần thưởng.
- **File tạo/sửa:**
  - Tạo `apps/web/src/components/hoc-toan/MathVisualSvg.tsx` (bộ preset SVG cơ bản).
  - Nâng cấp `apps/web/src/components/hoc-toan/LearningQuiz.tsx` hỗ trợ đủ 7 `PrimaryQuestionType` + 3 mức độ khó + tách pool `practice`/`check`.
  - Tạo `apps/web/src/components/hoc-toan/NumericKeypad.tsx` & `ScratchpadCanvas.tsx`.
  - Tạo `apps/web/src/lib/hoc-toan/useVietnameseSpeech.ts` (TTS tiếng Việt) và helper tìm kiếm tiếng Việt không dấu.
  - Nâng cấp `LearningCourseOverview.tsx`, `MathLearningView.tsx`, `hoc-toan.css` (chế độ Bản đồ hành trình + age-band styling + tích hợp sao/xu/streak từ `rewards.ts` & `toan1:kids-progress`).
- **Tiêu chí nghiệm thu:** Chơi thử đủ 7 dạng câu hỏi trên viewport `375px` và `1280px`; TTS đọc rõ ràng; bảng nháp vẽ/xóa mượt; hoàn thành bài cộng đúng ⭐ sao/xu.

### Sprint H2 — Thư viện 12 Học cụ Tương tác & Framework Sinh câu hỏi Vô hạn

- **Mục tiêu:** Xây dựng hoàn chỉnh 12 học cụ và bộ generator có kiểm chứng toán học.
- **File tạo/sửa:**
  - Tạo `apps/web/src/components/hoc-toan/manipulatives/` gồm 12 component (`CountingBoard.tsx` → `MotionAndChartLab.tsx`) + `ManipulativeHost.tsx` (lazy-load).
  - Tạo `apps/web/src/lib/hoc-toan/generators/` (`types.ts`, `registry.ts`, `grade1.ts` → `grade5.ts`).
  - Tạo `apps/web/src/lib/hoc-toan/generators/generators.test.ts` test từng generator qua 50 seed ngẫu nhiên (không trùng options, đúng phạm vi lớp, đáp án chuẩn xác).
- **Tiêu chí nghiệm thu:** Cả 12 học cụ hoạt động tốt bằng chuột và cảm ứng (touch); `generators.test.ts` pass 100% không có ngoại lệ.

### Sprint H3 — Hoàn thiện Chuyên sâu Toán Lớp 1

- **Mục tiêu:** Biến Lớp 1 thành khóa học mẫu mực đầu cấp cho trẻ 6–7 tuổi.
- **Đầu việc:**
  - Nâng cấp `apps/web/src/data/hoc-toan/math1.json` (10 chủ đề, 41 bài): sửa 3 lỗi backtick; bổ sung `visual`/`manipulative` cho 41/41 bài; nâng lên ≥ 10 câu/bài (`practice` + `check`); tách 2–3 skills/bài; thêm `summaryCard` & `commonMistakes`.
  - Bổ sung 10 `chapter.review`, nâng cấp 3 hoạt động thực hành và tạo 4 đề định kì Lớp 1.
- **Tiêu chí nghiệm thu:** `audit-hoc-toan.mjs --grade 1` đạt 0 lỗi; build & test toàn bộ 41 bài Lớp 1 pass.

### Sprint H4 — Hoàn thiện Chuyên sâu Toán Lớp 2

- **Mục tiêu:** Làm chủ kỹ thuật cộng trừ có nhớ qua 10/100 và bước đầu nhân/chia.
- **Đầu việc:**
  - Nâng cấp `math2.json` (14 chủ đề, 75 bài): dọn sạch 29 lỗi `**` & 13 lỗi backtick; gắn `CountingBoard`, `BaseTenBlocks`, `VerticalArithmeticLab`, `MultiplicationArrayLab`, `ClockAndCalendarLab`, `MeasurementScaleLab`; nâng lên ≥ 10 câu/bài; tách skills.
  - Bổ sung 14 `chapter.review`, nâng cấp 3 hoạt động thực hành và 4 đề định kì Lớp 2.
- **Tiêu chí nghiệm thu:** `audit-hoc-toan.mjs --grade 2` đạt 0 lỗi; build & test toàn bộ 75 bài Lớp 2 pass.

### Sprint H5 — Hoàn thiện Chuyên sâu Toán Lớp 3

- **Mục tiêu:** Viết lại toàn bộ 81 mục tiêu thực chất, hoàn thiện bảng nhân/chia, đo lường & chu vi/diện tích.
- **Đầu việc:**
  - Nâng cấp `math3.json` (16 chủ đề, 81 bài): thay thế 81 mục tiêu mẫu; dọn sạch 31 lỗi `**` & 19 lỗi backtick; gắn học cụ ê-ke, lưới ô vuông chu vi/diện tích, thước `mm`/cân `g`/nhiệt kế, đặt tính nhân/chia 5 chữ số; nâng lên ≥ 10 câu/bài.
  - Bổ sung 16 `chapter.review`, nâng cấp 3 hoạt động thực hành và 4 đề định kì Lớp 3.
- **Tiêu chí nghiệm thu:** `audit-hoc-toan.mjs --grade 3` đạt 0 lỗi, 0 mục tiêu mẫu; build & test pass.

### Sprint H6 — Hoàn thiện Chuyên sâu Toán Lớp 4

- **Mục tiêu:** Giải quyết triệt để cụm Phân số (14 bài) và Hình học Góc / Vuông góc / Song song.
- **Đầu việc:**
  - Nâng cấp `math4.json` (13 chủ đề, 73 bài): dọn sạch 41 lỗi `**` & 6 lỗi backtick; gắn `AngleAndLinesLab` và `FractionVisualizer` xuyên suốt Tập 1 & Tập 2; bổ sung sơ đồ bài toán tổng–hiệu, trung bình cộng, phân số của một số; nâng lên ≥ 10–12 câu/bài.
  - Bổ sung 13 `chapter.review`, nâng cấp 3 hoạt động thực hành và 4 đề định kì Lớp 4.
- **Tiêu chí nghiệm thu:** `audit-hoc-toan.mjs --grade 4` đạt 0 lỗi; build & test pass.

### Sprint H7 — Hoàn thiện Chuyên sâu Toán Lớp 5, Đồng bộ D1 & Góc Phụ huynh/In phiếu

- **Mục tiêu:** Hoàn thiện Lớp 5, đồng bộ tiến độ đám mây (Cloudflare D1) và tính năng Góc Phụ huynh / In phiếu A4.
- **Đầu việc:**
  - Nâng cấp `math5.json` (12 chủ đề, 75 bài): thay thế 75 mục tiêu mẫu; dọn sạch 40 lỗi `**` & 20 lỗi backtick; gắn `NumberLineLab` (số thập phân), `GeometryAreaLab` (tam giác/thang/tròn), `Solid3DNetLab` (khai triển & thể tích), `MotionAndChartLab` (chuyển động đều & quạt tròn); nâng lên ≥ 10–12 câu/bài; bổ sung 12 `chapter.review` và 4 đề định kì Lớp 5.
  - Tạo `apps/api/migrations/0004_learning_progress.sql` và `apps/api/src/routes/learning-routes.ts` + test trong `apps/api/src/`.
  - Tạo `apps/web/src/components/hoc-toan/PrintableWorksheet.tsx` (in phiếu bài tập A4 kèm đáp án tùy chọn) và liên thông 20 đề ôn định kì (4 đề × 5 lớp) với `/thi-toan/`.
- **Tiêu chí nghiệm thu:** Toàn bộ Lớp 1–5 đạt 0 lỗi trên `audit-hoc-toan.mjs`; test API D1 pass; test in phiếu A4 sạch đẹp; `pnpm build` pass toàn repo.

---

## 7. Kiểm thử, Hiệu năng, SEO & Checklist Nghiệm thu

### 7.1. Ma trận Kiểm thử Tự động

- **Web Unit & Content Validation (`pnpm --filter @toan1/web test`):**
  - `service.test.ts`: Kiểm tra toàn bộ 345 bài học và 65 chủ đề (slug duy nhất, ID câu hỏi duy nhất, có đủ câu hỏi luyện tập & kiểm tra, đáp án hợp lệ).
  - `MathContent.test.ts`: Kiểm tra render KaTeX kết hợp `**bold**`, `*italic*`, `` `code` `` và chống XSS (`<script>`, `onerror` bị escape).
  - `generators.test.ts`: Kiểm tra 100% generator sinh đúng định dạng, không chia cho 0, không trùng lựa chọn.
- **API & Database (`pnpm --filter @toan1/api test`):**
  - Kiểm tra xác thực `learning_events`, merge không ghi đè mất tiến độ cũ, bảo vệ phân quyền user trên Cloudflare D1.
- **Build toàn cục (`pnpm build`):**
  - Astro SSG xuất đầy đủ tất cả route `/hoc-toan/`, `/hoc-toan/lop-[1..5]/`, 345 trang bài học, 65 trang ôn tập chủ đề, 5 trang tiến độ mà không có lỗi TypeScript hay build warning nghiêm trọng.

### 7.2. Ngân sách Hiệu năng & Trải nghiệm Di động

- **Bundle size:** Trang bài học mỗi lớp chỉ nạp dữ liệu của đúng lớp đó; các học cụ nặng (`Solid3DNetLab`, `ScratchpadCanvas`, `MotionAndChartLab`) được lazy-load chỉ khi mở bài học có sử dụng. Không kéo `Phaser` hay `Three.js` vào `/hoc-toan/`.
- **Mobile & Touch-first:** Kiểm tra thủ công trên viewport `375×812` (điện thoại) và `768×1024` (tablet):
  - Vùng chạm tối thiểu `48×48px` (Lớp 1–2 ưu tiên `52–56px`).
  - Không tràn ngang (horizontal overflow) với công thức dài hoặc bảng đặt tính.
  - Tôn trọng `prefers-reduced-motion` cho mọi hiệu ứng chuyển động sao/học cụ.

### 7.3. SEO & Khả năng Khám phá

- Mỗi bài học (`/hoc-toan/lop-[1..5]/[slug]/`) có `<title>`, `<meta name="description">` duy nhất từ mục tiêu chuẩn hóa (không còn meta description rập khuôn ở Lớp 3 và Lớp 5), kèm JSON-LD `LearningResource` và `BreadcrumbList`.
- Đảm bảo `apps/web/src/pages/sitemap.xml.ts` liệt kê đầy đủ các URL bài học và chủ đề Tiểu học.
- Kết nối chéo hai chiều giữa `/hoc-toan/` và các phân hệ sẵn có: từ bài học có thể mở nhanh trò chơi luyện phản xạ tương ứng tại `/games/` hoặc làm đề định kì tại `/thi-toan/`.

### 7.4. Checklist Nghiệm thu Tổng thể (Khi hoàn tất cả 8 Sprint)

- [ ] **0/345 bài** còn lỗi hiển thị `**` hoặc `` ` `` thô.
- [ ] **0/345 bài** dùng mục tiêu mẫu chung chung `"Nắm vững kiến thức trọng tâm bài..."`.
- [ ] **100% bài học Lớp 1–5 (345/345)** có hình SVG trực quan hoặc học cụ tương tác phù hợp.
- [ ] **65/65 chủ đề** có `chapter.review` (thẻ ghi nhớ + kiểm tra tổng hợp).
- [ ] **345/345 bài** có ≥ 10 câu hỏi tĩnh tách biệt _Luyện tập_ / _Kiểm tra_ và ≥ 2 `skills`; các bài tính toán/đo lường/hình công thức có bộ sinh vô hạn.
- [ ] **20 đề kiểm tra định kì** (4 kỳ × 5 lớp) hoạt động trơn tru và liên thông `/thi-toan/`.
- [ ] **15 hoạt động thực hành trải nghiệm** (3 hoạt động × 5 lớp) có checklist tương tác.
- [ ] TTS tiếng Việt, Bảng nháp tay, Bàn phím số lớn, In phiếu bài tập A4 và Đồng bộ tiến độ D1 hoạt động ổn định.
- [ ] Toàn bộ test (`pnpm test`) và build (`pnpm build`) vượt qua không lỗi.
