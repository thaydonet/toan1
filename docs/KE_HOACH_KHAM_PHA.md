# KẾ HOẠCH PHÁT TRIỂN PHÂN HỆ `/kham-pha/` — KHÁM PHÁ TOÁN HỌC THEO TỪNG LỚP (LỚP 1–12)

**Dự án:** TOAN1.COM — _Interactive Mathematics Universe_  
**Phạm vi:** `/kham-pha/` → Khám phá chi tiết từng lớp (**Lớp 1 đến Lớp 12** thuộc Tiểu học, THCS, THPT) qua **Hình minh họa · Video · Mô phỏng tương tác · Games**  
**Tài liệu gốc đối chiếu:** [TOAN1_MASTER_SPEC_v1.md](../TOAN1_MASTER_SPEC_v1.md) · [huong-dan.md](../huong-dan.md) · [LONG_TERM_ROADMAP.md](./LONG_TERM_ROADMAP.md) · [KE_HOACH_HOC_TOAN_TIEU_HOC.md](./KE_HOACH_HOC_TOAN_TIEU_HOC.md)  
**Trạng thái:** Bản kế hoạch chi tiết để triển khai theo từng Sprint (chưa chỉnh sửa code)

---

## Mục lục

1. [Tổng quan, Tầm nhìn & Mô hình "4 Cánh cửa Khám phá" (`/kham-pha/`)](#1-tổng-quan-tầm-nhìn--mô-hình-4-cánh-cửa-khám-phá-kham-pha)
2. [Kiểm toán Hiện trạng `/kham-pha/` trong Mã nguồn](#2-kiểm-toán-hiện-trạng-kham-pha-trong-mã-nguồn)
3. [Kiến trúc Route, Schema Dữ liệu & Hạ tầng Hình minh họa / Video / Games](#3-kiến-trúc-route-schema-dữ-liệu--hạ-tầng-hình-minh-họa--video--games)
4. [Kế hoạch Khám phá Chi tiết Từng Lớp Học (Lớp 1 → Lớp 12)](#4-kế-hoạch-khám-phá-chi-tiết-từng-lớp-học-lớp-1--lớp-12)
   - [4.1. Cấp Tiểu học (Lớp 1 – Lớp 5)](#41-cấp-tiểu-học-lớp-1--lớp-5)
   - [4.2. Cấp Trung học cơ sở — THCS (Lớp 6 – Lớp 9)](#42-cấp-trung-học-cơ-sở--thcs-lớp-6--lớp-9)
   - [4.3. Cấp Trung học phổ thông — THPT (Lớp 10 – Lớp 12)](#43-cấp-trung-học-phổ-thông--thpt-lớp-10--lớp-12)
   - [4.4. Bảng tổng hợp chỉ tiêu nội dung 12 lớp](#44-bảng-tổng-hợp-chỉ-tiêu-nội-dung-12-lớp)
5. [Thiết kế Trải nghiệm Giao diện (UI/UX Blueprint) & Hộ chiếu Khám phá](#5-thiết-kế-trải-nghiệm-giao-diện-uiux-blueprint--hộ-chiếu-khám-phá)
6. [Lộ trình Triển khai theo Sprint (Sprint K0 → Sprint K6)](#6-lộ-trình-triển-khai-theo-sprint-sprint-k0--sprint-k6)
7. [Kiểm thử, Hiệu năng Media, An toàn Nội dung & Checklist Nghiệm thu](#7-kiểm-thử-hiệu-năng-media-an-toàn-nội-dung--checklist-nghiệm-thu)

---

## 1. Tổng quan, Tầm nhìn & Mô hình "4 Cánh cửa Khám phá" (`/kham-pha/`)

### 1.1. Tầm nhìn & Nguyên tắc thiết kế

Bám sát `TOAN1_MASTER_SPEC_v1.md` (_Mathematics is an experience · Show, then explain · Free · Touch-first_), `/kham-pha/` là **không gian khơi gợi tò mò và hiểu bản chất Toán học trước khi học công thức**. Thay vì chỉ liệt kê vài công cụ rời rạc theo 3 cấp học như hiện tại, `/kham-pha/` sẽ được tổ chức chi tiết đến **từng lớp học (Lớp 1 → Lớp 12)** để học sinh chọn đúng lớp mình đang học và khám phá ngay theo 4 định dạng trực quan:

1. **🖼️ Hình minh họa & Sơ đồ trực quan (_Visuals / Infographics_):**
   - Poster công thức, sơ đồ cắt ghép, hình học trực giác và infographic tóm tắt chương.
   - Hỗ trợ **Hotspot chạm để xem giải thích**, chế độ ẩn/hiện nhãn tự ôn trí nhớ và nút tải về PNG/SVG cho học sinh, giáo viên.
2. **🎬 Video khám phá ngắn (_Micro-Videos 2–5 phút_):**
   - Video hoạt hình / mô phỏng ngắn giải thích _vì sao công thức đúng_ và ứng dụng trong đời sống.
   - Có mốc thời gian (`chapters`), tóm tắt công thức bằng KaTeX và **2–3 câu hỏi checkpoint** ngay bên dưới để học sinh xác nhận đã hiểu và nhận ⭐ sao thưởng.
3. **🧪 Phòng thí nghiệm & Mô phỏng tương tác (_Interactive Labs_):**
   - Chạm, kéo, thay đổi tham số trực tiếp (`ExperienceHost.tsx` + `@toan1/experience-sdk`).
   - Liên thông tái sử dụng 12 học cụ Tiểu học (đã quy hoạch trong [KE_HOACH_HOC_TOAN_TIEU_HOC.md](./KE_HOACH_HOC_TOAN_TIEU_HOC.md)) và bổ sung bộ phòng thí nghiệm tương tác cho THCS & THPT.
4. **🎮 Games khám phá theo lớp (_Discovery Games_):**
   - Mini-game gắn với chủ đề đang học của từng lớp, kết nối trực tiếp với hệ thống trò chơi có sẵn tại `/games/` (`EduGamesSection`, `GroupBattleGame`, `CaroGame`, `ChessGame`, `XiangqiArena`, `SudokuGame`, `Game2048`) và `experiences/play/*` (`LogicPuzzle`, `GeometryChallenge`, `DailyChallenge`).

### 1.2. Bản đồ liên kết 2 chiều trong hệ sinh thái TOAN1.COM

Mỗi trang khám phá lớp `/kham-pha/lop-[1..12]/` là điểm hội tụ liên thông hai chiều với các cổng còn lại:

- **`/kham-pha/` ↔ `/hoc-toan/`:** Từ một Hình minh họa, Video hoặc Lab trong `/kham-pha/lop-5/`, học sinh bấm sang đúng bài học SGK Kết nối tri thức tại `/hoc-toan/lop-5/[slug]/` (hoặc ngược lại). Với Lớp 6–12, liên kết tới lộ trình THCS/THPT tương ứng.
- **`/kham-pha/` ↔ `/games/`:** Mỗi lớp ở `/kham-pha/` hiển thị các Game phù hợp độ tuổi & chủ đề; điểm sao/xu kiếm được cộng chung vào `toan1:kids-progress` và `toan1:games-rewards:v1`.
- **`/kham-pha/` ↔ `/thi-toan/`:** Sau khi khám phá xong một chủ đề lớn, học sinh có nút chuyển sang làm đề kiểm tra hoặc Đấu trường Toán (`/dau-truong-toan/`) đúng lớp đó.

---

## 2. Kiểm toán Hiện trạng `/kham-pha/` trong Mã nguồn

### 2.1. Hạ tầng và tài sản đang có trong repo

Qua kiểm tra mã nguồn hiện tại của `apps/web`:

- **Route trang `/kham-pha/` và redirect cũ:**
  - `apps/web/src/pages/kham-pha/index.astro`: Đang hiển thị 3 khối cấp học (`KHAM_PHA_GROUPS` trong `apps/web/src/lib/kham-pha.ts`).
  - `apps/web/src/pages/kham-pha/[slug].astro`: Tạo trang tĩnh cho các manifest có `type` là `'explore'` hoặc `'studio'`, render bằng `apps/web/src/components/experience/ExperienceShell.astro` + `ExperienceHost.tsx`.
  - `apps/web/src/pages/explore/index.astro`, `apps/web/src/pages/explore/[slug].astro`, `apps/web/src/pages/create/[slug].astro`: Redirect các slug tiếng Anh cũ (`LEGACY_EXPLORE_REDIRECTS`, `LEGACY_CREATE_REDIRECTS`) về `/kham-pha/`.
- **6 tiện ích đang publish trên `/kham-pha/` (trong `apps/web/src/experiences/registry.ts`):**
  1. `geometry-studio` → `/kham-pha/ve-hinh-hoc-2d/` (gắn nhóm Tiểu học Lớp 1–5)
  2. `probability-lab` → `/kham-pha/phong-thi-nghiem-xac-suat/` (gắn nhóm Tiểu học Lớp 1–5)
  3. `graph-studio` → `/kham-pha/ve-do-thi-ham-so/` (gắn nhóm THCS Lớp 6–9)
  4. `function-explorer` → `/kham-pha/kham-pha-ham-so/` (gắn nhóm THCS Lớp 6–9)
  5. `vector-playground` → `/kham-pha/kham-pha-vector-2d/` (gắn nhóm THPT Lớp 10–12)
  6. `tangent-derivative` → `/kham-pha/tiep-tuyen-va-dao-ham/` (gắn nhóm THPT Lớp 10–12)
- **Tài sản Game & Play hiện có:**
  - `apps/web/src/experiences/play/`: `logic-puzzle` (`LogicPuzzle.tsx`), `geometry-challenge` (`GeometryChallenge.tsx`), `daily-challenge` (`DailyChallengeGame.tsx`).
  - `apps/web/src/components/games/`: `GamesHub.tsx` gồm 5 game giải trí (`CaroGame`, `ChessGame`, `XiangqiArena`/`XiangqiPuzzles`/`XiangqiUpsideDown`, `SudokuGame`, `Game2048`) và `EduGamesSection.tsx` hỗ trợ chọn từ **Lớp 1 đến Lớp 12** với 4 chế độ (`speed60`, `quest10`, `matching`, `GroupBattleGame`), dùng chung kho thưởng `apps/web/src/lib/games/rewards.ts` (`toan1:games-rewards:v1`).
- **Dữ liệu chương trình 12 lớp sẵn có trong repo:**
  - Tiểu học: `math1.json` (10 chủ đề), `math2.json` (14 chủ đề), `math3.json` (16 chủ đề), `math4.json` (13 chủ đề), `math5.json` (12 chủ đề).
  - THCS (`thcs-links.json`): Lớp 6 (9 chương), Lớp 7 (10 chương), Lớp 8 (10 chương), Lớp 9 (10 chương).
  - THPT (`thpt-links.json`): Lớp 10 (12 chương), Lớp 11 (12 chương), Lớp 12 (9 chương).

### 2.2. Sáu (6) Khoảng trống cần khắc phục

1. **Chưa có trang khám phá riêng cho từng lớp (`/kham-pha/lop-1/` → `/kham-pha/lop-12/`):** Hiện tại chỉ gom thô thành 3 khối cấp học, học sinh Lớp 1 và Lớp 5 thấy nội dung giống nhau, học sinh Lớp 8 và Lớp 12 không có mục tiêu khám phá riêng.
2. **Thiếu hoàn toàn thư viện Hình minh họa & Infographic:** `discovery-card` trên `/kham-pha/` hiện chỉ là thẻ text, chưa hiển thị `thumbnail` thực tế dù `ExperienceManifest` đã có trường `thumbnail`. Chưa có trang xem hình minh họa phóng to hay chạm hotspot giải thích.
3. **Chưa có hạ tầng Video khám phá:** Chưa có schema dữ liệu video, chưa có trình phát tối ưu tốc độ tải (Facade player), chưa có `VideoObject` SEO và chưa có câu hỏi checkpoint sau khi xem video.
4. **Games tách rời khỏi ngữ cảnh lớp học ở `/kham-pha/`:** `GamesHub.tsx` đã hỗ trợ URL query `?lop=...` nhưng `/kham-pha/` chưa gắn kết các game tư duy, game học tập và mini-game chuyên đề vào từng lớp/chủ đề.
5. **Số lượng Lab tương tác còn mỏng:** Mới có 6 Lab cho cả 12 lớp; nhiều mảng trực quan quan trọng (phân số, số thập phân, hình khối 3D, hằng đẳng thức, định lí Thales, đường tròn, Conic, lượng giác, tích phân, hình học không gian $Oxyz$) chưa có Lab riêng.
6. **Chưa có Hộ chiếu Khám phá (Discovery Passport):** Học sinh xem mô phỏng xong chưa được ghi nhận tiến độ hay cộng ⭐ sao thưởng vào `toan1:kids-progress` (đang hiển thị ở `SiteHeader.astro`).

---

## 3. Kiến trúc Route, Schema Dữ liệu & Hạ tầng Hình minh họa / Video / Games

### 3.1. Sơ đồ URL chuẩn SEO (giữ nguyên toàn bộ route cũ)

| Đường dẫn                         | Vai trò                                                                                                       | Kiểu render & SEO                                      |
| :-------------------------------- | :------------------------------------------------------------------------------------------------------------ | :----------------------------------------------------- |
| `/kham-pha/`                      | Cổng khám phá tổng hợp: chọn nhanh Cấp → Lớp 1–12, lọc theo 4 định dạng, tìm kiếm không dấu, Khám phá nổi bật | Astro SSG + React Island                               |
| `/kham-pha/lop-[1..12]/`          | **12 trang khám phá chi tiết theo từng lớp học** (tổng hợp Hình minh họa, Video, Labs, Games của đúng lớp đó) | Astro SSG + React Island (`Course` / `CollectionPage`) |
| `/kham-pha/[slug]/`               | Trang Phòng thí nghiệm / Mô phỏng tương tác (`ve-hinh-hoc-2d`, `ve-do-thi-ham-so` và các Lab mới)             | `ExperienceShell.astro` (`LearningResource`)           |
| `/kham-pha/hinh-minh-hoa/[slug]/` | Trang xem & tương tác Hình minh họa / Infographic (hotspot giải thích, ẩn/hiện nhãn, tải PNG/SVG)             | Astro SSG (`ImageObject` + `LearningResource`)         |
| `/kham-pha/video/[slug]/`         | Trang xem Video khám phá ngắn (mốc thời gian, công thức KaTeX, 2–3 câu checkpoint nhận sao)                   | Astro SSG (`VideoObject` + `BreadcrumbList`)           |

> Toàn bộ link cũ `/explore/*` và `/create/*` giữ nguyên cơ chế redirect sang `/kham-pha/*` như hiện tại.

### 3.2. Thiết kế Schema Dữ liệu & Tách bundle theo lớp

Để không lặp lại tình trạng nạp toàn bộ dữ liệu vào bundle JS như hiện tượng ở `/hoc-toan/`, dữ liệu `/kham-pha/` được chia ngay từ đầu theo từng lớp:

- `apps/web/src/data/kham-pha/lop-1.json` ... `lop-12.json` — dữ liệu chi tiết từng lớp.
- `apps/web/src/lib/kham-pha/discovery-index.ts` — chỉ mục nhẹ chứa số lượng Hình minh họa, Video, Lab, Game của 12 lớp cho cổng `/kham-pha/`.
- `apps/web/src/lib/kham-pha/schema.ts` — định nghĩa kiểu dữ liệu thống nhất:

```ts
export type DiscoveryFormat = 'visual' | 'video' | 'lab' | 'game';

export interface VisualHotspot {
  id: string;
  xPct: number; // 0..100
  yPct: number; // 0..100
  label: string;
  detail: string; // Hỗ trợ KaTeX + markdown inline an toàn
}

export interface VisualIllustrationItem {
  id: string;
  slug: string;
  grade: number; // 1..12
  chapterTitle: string;
  title: string;
  summary: string;
  format: 'svg-interactive' | 'infographic' | 'diagram-card' | 'poster';
  assetUrl?: string; // URL ảnh WebP/SVG tĩnh (hoặc trên R2 media.toan1.com)
  svgPreset?: string; // Preset dựng SVG trực tiếp không tốn băng thông ảnh
  svgParams?: Record<string, unknown>;
  width: number;
  height: number;
  hotspots: VisualHotspot[];
  downloadable: boolean;
  alt: string;
  tags: string[];
  relatedLessonSlug?: string;
}

export interface VideoChapterMark {
  timeSec: number;
  label: string;
}

export interface VideoCheckpointQuestion {
  id: string;
  prompt: string;
  options: string[];
  correct: number;
  explanation: string;
}

export interface DiscoveryVideoItem {
  id: string;
  slug: string;
  grade: number; // 1..12
  chapterTitle: string;
  title: string;
  summary: string;
  durationSeconds: number;
  provider: 'youtube-nocookie' | 'r2-mp4' | 'cloudflare-stream';
  sourceId: string; // YouTube video ID hoặc path trên R2 (vd: videos/lop-1/tach-gop-10.mp4)
  posterUrl: string; // Ảnh bìa nhẹ (< 60KB WebP/SVG)
  captionsUrl?: string; // File phụ đề .vtt tiếng Việt
  chapters: VideoChapterMark[];
  keyTakeaways: string[]; // Công thức / ghi nhớ ngắn (KaTeX)
  checkpoints: VideoCheckpointQuestion[];
  tags: string[];
  relatedLessonSlug?: string;
  relatedLabSlug?: string;
}

export interface DiscoveryGameItem {
  id: string;
  grade: number; // 1..12
  chapterTitle: string;
  title: string;
  summary: string;
  kind: 'mini-lab-game' | 'edu-game' | 'play-experience' | 'board-game';
  href: string; // Ví dụ: /games/?tab=hoc-tap&lop=4 hoặc /play/thu-thach-hinh-hoc/ hoặc /kham-pha/...
  difficulty: 'Dễ' | 'Trung bình' | 'Thử thách';
  estimatedMinutes: number;
  thumbnail: string;
  skills: string[];
  rewardStars: number;
}

export interface GradeDiscoveryCatalog {
  version: number;
  grade: number; // 1..12
  levelId: 'tieu-hoc' | 'thcs' | 'thpt';
  headline: string;
  description: string;
  chapters: string[];
  visuals: VisualIllustrationItem[];
  videos: DiscoveryVideoItem[];
  labIds: string[]; // Tham chiếu tới ExperienceManifest trong experienceRegistry
  games: DiscoveryGameItem[];
}
```

**Mở rộng tương thích ngược `ExperienceManifest` (`packages/experience-sdk/src/schema.ts`):**

- Bổ sung các trường optional:
  - `grades?: readonly number[]` (ví dụ `[1, 2, 3]` hoặc `[8, 9]`)
  - `previewSvg?: string`
  - `relatedLessonSlugs?: readonly string[]`
  - `relatedVideoIds?: readonly string[]`
  - `relatedGameIds?: readonly string[]`

### 3.3. Chiến lược Hạ tầng Media (Nhanh trên Mobile · Chi phí gần 0đ)

1. **Hình minh họa & Infographic (`InteractiveHotspotImage.tsx`):**
   - **Ưu tiên 1:** Dựng bằng **SVG preset / inline SVG có cấu trúc** cho các hình học, biểu đồ, trục số, phân số (dung lượng chỉ 3–15 KB, sắc nét ở mọi độ phóng đại, đổi màu theo `grade-theme`).
   - **Ưu tiên 2:** Ảnh minh họa vẽ/infographic xuất **WebP** (`width`/`height` cố định chống giật bố cục CLS, dung lượng `< 80 KB/ảnh`), lưu tại `apps/web/public/media/kham-pha/` hoặc trên **Cloudflare R2 (`toan1-assets` → `media.toan1.com`)** theo cấu hình đã nêu trong `huong-dan.md`.
   - Hỗ trợ xuất PNG/SVG từ trình duyệt cho giáo viên/phụ huynh tải về in hoặc chiếu lớp.

2. **Video khám phá (`VideoFacadePlayer.tsx` — Hybrid 2 nguồn):**
   - **Nguồn A — YouTube Privacy-Enhanced (`youtube-nocookie.com`) qua Facade Pattern:**
     - Lúc trang mới mở, **không nhúng `<iframe>` YouTube** (tránh tải hàng trăm KB script và làm chậm LCP trên điện thoại). Chỉ hiển thị ảnh `posterUrl` kèm nút Play lớn và thời lượng.
     - Chỉ khi học sinh bấm Play mới khởi tạo `<iframe src="https://www.youtube-nocookie.com/embed/{id}?autoplay=1&rel=0&modestbranding=1">`.
     - Dùng cho video bài giảng trực quan 3–6 phút.
   - **Nguồn B — Video hoạt hình ngắn tự chủ trên Cloudflare R2 (`r2-mp4`):**
     - Video ngắn 20–90 giây (nén MP4 H.264 / WebM dung lượng `2–8 MB`) lưu trong R2 bucket `toan1-assets` (miễn phí egress của Cloudflare R2).
     - Phát trực tiếp qua `<video controls playsinline preload="none" poster="...">` kèm phụ đề tiếng Việt `.vtt`, không có quảng cáo hay gợi ý video ngoài.

3. **Quản trị mở rộng giai đoạn sau:**
   - Giai đoạn đầu quản lý tập trung qua JSON (`apps/web/src/data/kham-pha/lop-[1..12].json`) + script kiểm tra link/poster/checkpoint tự động (`scripts/audit-kham-pha.mjs`).
   - Giai đoạn mở rộng (Sprint K6): Có thể bổ sung bảng `discovery_media` trong D1 (`0005_discovery_media.sql`) để giáo viên/admin thêm mới hoặc gắn link video/infographic trực tiếp tại `/admin/` mà không cần sửa JSON.

---

## 4. Kế hoạch Khám phá Chi tiết Từng Lớp Học (Lớp 1 → Lớp 12)

### 4.1. Cấp Tiểu học (Lớp 1 – Lớp 5)

> Đồng bộ 100% với 12 học cụ tương tác và 65 chủ đề đã lập trong [KE_HOACH_HOC_TOAN_TIEU_HOC.md](./KE_HOACH_HOC_TOAN_TIEU_HOC.md). Trọng tâm lứa tuổi 6–11: màu sắc tươi sáng, thao tác chạm/kéo, video hoạt hình ngắn 2–3 phút có giọng đọc rõ ràng và mini-game vui nhộn.

#### Lớp 1 — Khởi đầu Tư duy Số & Hình khối (6–7 tuổi)

| Chủ đề trọng tâm                       | 🖼️ Hình minh họa & Infographic                                                                           | 🎬 Video khám phá (2–3 phút)                                       | 🧪 Mô phỏng / Labs                                                              | 🎮 Games khám phá                                                                      |
| :------------------------------------- | :------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------- | :------------------------------------------------------------------------------ | :------------------------------------------------------------------------------------- |
| Các số 0–10 & Tách gộp số              | Poster _Ngôi nhà tách gộp số 10_ (hotspot từng cặp số), thẻ đếm đồ vật 0–10                              | _Vì sao số 0 lại quan trọng?_ · _Bí mật cặp bạn thân cộng bằng 10_ | `CountingBoard` (khung 10 ô), `NumberLineLab` (0–10)                            | **Bắt táo vào giỏ** (đếm & tách gộp), `EduGamesSection` Lớp 1 (`matching`)             |
| Cộng trừ phạm vi 10 & 100              | Sơ đồ nhảy cóc trên tia số, bảng đặt tính thẳng cột không nhớ                                            | _Chú ếch nhảy trên tia số (+ / -)_                                 | `BaseTenBlocks` (bó 10 que tính), `VerticalArithmeticLab`                       | **Đoàn tàu phép tính** (nối toa có tổng bằng nhau), `speed60` Lớp 1                    |
| Hình phẳng, Hình khối & Đo độ dài, Giờ | Infographic _4 hình phẳng & 2 hình khối quanh em_, hướng dẫn đặt thước vạch `0 cm`, mặt đồng hồ giờ đúng | _Truy tìm hình khối trong phòng ngủ_ · _Cách đọc đồng hồ kim_      | `ve-hinh-hoc-2d`, `Solid3DNetLab`, `MeasurementScaleLab`, `ClockAndCalendarLab` | **Tangram Nhí** (ghép hình phẳng) · `thu-thach-hinh-hoc` (`/play/thu-thach-hinh-hoc/`) |

#### Lớp 2 — Cộng trừ qua 10 & Bước đầu Nhân Chia (7–8 tuổi)

| Chủ đề trọng tâm                                                    | 🖼️ Hình minh họa & Infographic                                                                | 🎬 Video khám phá (2–4 phút)                                 | 🧪 Mô phỏng / Labs                                                        | 🎮 Games khám phá                                               |
| :------------------------------------------------------------------ | :-------------------------------------------------------------------------------------------- | :----------------------------------------------------------- | :------------------------------------------------------------------------ | :-------------------------------------------------------------- |
| Cộng trừ có nhớ (≤ 20, ≤ 100, ≤ 1 000)                              | Sơ đồ _Chiến lược làm tròn 10_ (`8 + 5 = 8 + 2 + 3`), quy tắc nhớ `1`                         | _Mẹo cộng qua 10 siêu nhanh trong 3 giây_                    | `CountingBoard` (2 khung 10 ô), `BaseTenBlocks`, `VerticalArithmeticLab`  | **Đua xe Làm tròn 10**, `EduGamesSection` Lớp 2 (`quest10`)     |
| Phép nhân, Phép chia (bảng 2 & 5)                                   | Bảng minh họa lưới chấm tròn $a \times b$, sơ đồ _Thừa số – Tích / Số bị chia – Thương_       | _Phép nhân là phép cộng siêu tốc_ · _Chia đều bánh cho bạn_  | `MultiplicationArrayLab` (lưới hàng × cột)                                | **Xếp kẹo vào hộp** (tạo mảng $a \times b$), `matching` Lớp 2   |
| Đo lường (`kg`, `l`, `dm`, `m`, `km`), Tiền VN, Giờ phút & Thống kê | Poster quy đổi đơn vị, đồng hồ 12h ↔ 24h, biểu đồ tranh, thẻ _Chắc chắn / Có thể / Không thể_ | _1 ki-lô-gam và 1 lít lớn cỡ nào?_ · _Bí mật đồng hồ 24 giờ_ | `MeasurementScaleLab`, `ClockAndCalendarLab`, `phong-thi-nghiem-xac-suat` | **Siêu thị nhí tính tiền**, **Rút bóng may mắn**, `LogicPuzzle` |

#### Lớp 3 — Bảng Cửu chương, Chu vi Diện tích & Số đến 100 000 (8–9 tuổi)

| Chủ đề trọng tâm                                            | 🖼️ Hình minh họa & Infographic                                                                              | 🎬 Video khám phá (2–4 phút)                                       | 🧪 Mô phỏng / Labs                                                            | 🎮 Games khám phá                                                              |
| :---------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------- | :---------------------------------------------------------------------------- | :----------------------------------------------------------------------------- |
| Bảng nhân chia 3–9 & Chia có dư                             | Poster _Bảng cửu chương đối xứng 9×9_, sơ đồ _Số dư luôn bé hơn số chia_                                    | _Mẹo nhớ bảng nhân 9 bằng 10 ngón tay_ · _Tại sao chia lại có dư?_ | `MultiplicationArrayLab`, `VerticalArithmeticLab`                             | **Đấu trường Cửu chương** (`speed60` + `GroupBattleGame` Lớp 3)                |
| Chu vi, Diện tích HCN/HV & Hình học                         | Infographic phân biệt **Chu vi (viền)** vs **Diện tích (phủ ô)**, bộ phận hình tròn ($r, d$), số La Mã I–XX | _Thợ mộc rào vườn (Chu vi) và Lát gạch (Diện tích)_                | `GeometryAreaLab` (lưới $1\text{ cm}^2$), `AngleAndLinesLab`, `Solid3DNetLab` | **Kiến trúc sư Lát gạch** (vẽ hình có $S$ cho trước), `SudokuGame` (chế độ Dễ) |
| Đơn vị (`mm`, `g`, `ml`, `°C`), Đồng hồ từng phút, Xác suất | Thang đo `mm–cm–dm–m–km`, nhiệt kế, mặt đồng hồ giờ hơn/giờ kém                                             | _Một mi-li-mét nhỏ bằng đầu bút chì?_                              | `MeasurementScaleLab`, `ClockAndCalendarLab`, `MotionAndChartLab`             | **Thám tử Thời gian**, `Game2048` (tư duy bội số)                              |

#### Lớp 4 — Số lớn, Góc Song song & Thế giới Phân số (9–10 tuổi)

| Chủ đề trọng tâm                                                  | 🖼️ Hình minh họa & Infographic                                                          | 🎬 Video khám phá (3–4 phút)                                           | 🧪 Mô phỏng / Labs                                         | 🎮 Games khám phá                                                                               |
| :---------------------------------------------------------------- | :-------------------------------------------------------------------------------------- | :--------------------------------------------------------------------- | :--------------------------------------------------------- | :---------------------------------------------------------------------------------------------- |
| Số lớp triệu, Tính chất & Bài toán Tổng–Hiệu, TBC                 | Sơ đồ phân lớp 9 cột, sơ đồ đoạn thẳng _Tổng–Hiệu_ và mô hình san đều _Trung bình cộng_ | _1 triệu lớn đến mức nào?_ · _Bí kíp vẽ sơ đồ Tổng – Hiệu_             | `VerticalArithmeticLab`, `MotionAndChartLab` (biểu đồ cột) | **Giải mã Mật thư Tổng–Hiệu**, `EduGamesSection` Lớp 4                                          |
| Góc (`0°–180°`), Vuông góc, Song song, Hình bình hành & Hình thoi | Poster 4 loại góc (nhọn, vuông, tù, bẹt), cách đặt tâm thước đo độ & trượt ê-ke         | _Truy tìm đường song song ở đường ray & tòa nhà_                       | `AngleAndLinesLab`, `ve-hinh-hoc-2d`, `GeometryAreaLab`    | **Bắn cung Góc độ** (chỉnh góc $30^\circ, 90^\circ, 120^\circ$ trúng đích), `GeometryChallenge` |
| Phân số: Rút gọn, Quy đồng, 4 phép tính                           | Infographic _Vòng tròn & Băng giấy Phân số_, sơ đồ _Chia phân số = Nhân đảo ngược_      | _Tại sao $\frac{1}{2} = \frac{2}{4}$?_ · _Mẹo quy đồng & chia phân số_ | `FractionVisualizer` (bánh & băng phân số tương tác)       | **Đầu bếp Cắt bánh Phân số**, `LogicPuzzle`                                                     |

#### Lớp 5 — Số thập phân, Tỉ số %, Hình khối 3D & Chuyển động đều (10–11 tuổi)

| Chủ đề trọng tâm                                              | 🖼️ Hình minh họa & Infographic                                                                         | 🎬 Video khám phá (3–5 phút)                                                     | 🧪 Mô phỏng / Labs                                                                                       | 🎮 Games khám phá                                                       |
| :------------------------------------------------------------ | :----------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------- |
| Số thập phân & 4 phép tính thập phân                          | Sơ đồ hàng thập phân & quy tắc dịch chuyển dấu phẩy khi nhân/chia `10, 100, 0,1`                       | _Dấu phẩy quyền năng trong Số thập phân_                                         | `NumberLineLab` (zoom $0{,}1 \to 0{,}01$), `VerticalArithmeticLab`                                       | **Nhảy cầu Dấu phẩy**, `EduGamesSection` Lớp 5                          |
| Diện tích Tam giác, Hình thang, Hình tròn & Tỉ số %           | Poster _Cắt ghép Tam giác/Hình thang thành HCN_, trực quan số $\pi \approx 3{,}14$, lưới 100 ô $p\%$   | _Tại sao chu vi hình tròn chia đường kính luôn ra $\approx 3{,}14$?_             | `GeometryAreaLab` (hoạt ảnh cắt ghép), `FractionVisualizer` (lưới 100 ô %)                               | **Săn hàng Giảm giá %**, `CaroGame` (10×10 & 15×15)                     |
| Thể tích, Hình hộp/Lập phương 3D, Chuyển động đều & Quạt tròn | Sơ đồ khai triển 6 mặt hộp chữ nhật, sơ đồ 2 xe ngược/cùng chiều ($s = v \times t$), biểu đồ quạt tròn | _Mở tung chiếc hộp để tính diện tích toàn phần_ · _Hai xe gặp nhau lúc mấy giờ?_ | `Solid3DNetLab` (mở Net 3D + xếp khối $1\text{ cm}^3$), `MotionAndChartLab`, `phong-thi-nghiem-xac-suat` | **Kỹ sư Xếp hộp 3D**, **Đường đua Vận tốc**, `ChessGame` / `SudokuGame` |

---

### 4.2. Cấp Trung học cơ sở — THCS (Lớp 6 – Lớp 9)

> Bám sát các chương trong `apps/web/src/data/hoc-toan/thcs-links.json`. Trọng tâm lứa tuổi 11–15: chuyển từ trực quan số sang tư duy đại số, hình học chứng minh, hàm số và xác suất thực nghiệm. Bổ sung **4 Lab THCS mới** bên cạnh `ve-do-thi-ham-so`, `kham-pha-ham-so`, `ve-hinh-hoc-2d`, `phong-thi-nghiem-xac-suat`.

#### Lớp 6 — Số nguyên, Tính chia hết, Phân số mở rộng & Hình phẳng thực tiễn

| Chương trọng tâm (`thcs-links.json`)              | 🖼️ Hình minh họa & Infographic                                                      | 🎬 Video khám phá (3–4 phút)                                                     | 🧪 Mô phỏng / Labs                                | 🎮 Games khám phá                                                     |
| :------------------------------------------------ | :---------------------------------------------------------------------------------- | :------------------------------------------------------------------------------- | :------------------------------------------------ | :-------------------------------------------------------------------- |
| Tập hợp, Tính chia hết & Số nguyên                | Poster _Sàng Eratosthenes 1–100_, Trục số nguyên âm ↔ dương (nhiệt độ, độ sâu biển) | _Số nguyên tố — những viên gạch của Toán học_ · _Vì sao âm nhân âm thành dương?_ | **Lab mới:** _Sàng Eratosthenes & Trục số nguyên_ | **Săn Số nguyên tố**, `EduGamesSection` Lớp 6 (`speed60` / `quest10`) |
| Hình phẳng thực tiễn, Tính đối xứng & Hình cơ bản | Infographic _Trục đối xứng & Tâm đối xứng trong thiên nhiên_, góc và tia            | _Đối xứng quanh ta: từ bông tuyết đến kiến trúc_                                 | `ve-hinh-hoc-2d` (dựng trục/tâm đối xứng)         | **Vẽ Gương đối xứng**, `GeometryChallenge`                            |
| Phân số, Số thập phân & Xác suất thực nghiệm      | Sơ đồ so sánh phân số âm/dương, biểu đồ cột kép                                     | _Xác suất thực nghiệm qua 1 000 lần tung đồng xu_                                | `phong-thi-nghiem-xac-suat`                       | **Thống kê Xúc xắc**, `SudokuGame` & `LogicPuzzle`                    |

#### Lớp 7 — Số hữu tỉ, Tam giác bằng nhau, Biểu thức đại số & Hình khối

| Chương trọng tâm (`thcs-links.json`)            | 🖼️ Hình minh họa & Infographic                                                                                          | 🎬 Video khám phá (3–5 phút)                                      | 🧪 Mô phỏng / Labs                                                            | 🎮 Games khám phá                                                    |
| :---------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------- | :---------------------------------------------------------------------------- | :------------------------------------------------------------------- |
| Số hữu tỉ, Số thực ($\sqrt{a}$) & Tỉ lệ thức    | Sơ đồ tập số $\mathbb{N} \subset \mathbb{Z} \subset \mathbb{Q} \subset \mathbb{R}$, biểu diễn $\sqrt{2}$ trên trục số   | _Cú sốc số vô tỉ $\sqrt{2}$ của người Hy Lạp cổ_                  | `NumberLineLab` (số thực & căn bậc hai)                                       | `EduGamesSection` Lớp 7, `Game2048`                                  |
| Góc & Đường thẳng song song, Tam giác bằng nhau | Infographic _Cặp góc so le trong – đồng vị_, 3 trường hợp bằng nhau (`c-c-c`, `c-g-c`, `g-c-g`), bất đẳng thức tam giác | _Tiên đề Euclid và tại sao tổng 3 góc tam giác bằng $180^\circ$?_ | **Lab mới:** _Góc, Song song & Tam giác bằng nhau_ (`ve-hinh-hoc-2d` mở rộng) | **Khóa chặt Tam giác** (chọn đủ 3 yếu tố dựng tam giác), `ChessGame` |
| Đa thức 1 biến, Biến cố & Hình lăng trụ         | Sơ đồ khai triển hình hộp & hình lăng trụ đứng tam giác/tứ giác                                                         | _Từ cân thăng bằng đến Đa thức một biến_                          | `Solid3DNetLab` (lăng trụ đứng), `phong-thi-nghiem-xac-suat`                  | **Bậc thầy Đa thức**, `XiangqiPuzzles` (Cờ thế tư duy logic)         |

#### Lớp 8 — Hằng đẳng thức, Định lí Thales, Hàm số bậc nhất & Tam giác đồng dạng

| Chương trọng tâm (`thcs-links.json`)                | 🖼️ Hình minh họa & Infographic                                                                          | 🎬 Video khám phá (3–5 phút)                                | 🧪 Mô phỏng / Labs                                                                                 | 🎮 Games khám phá                                                   |
| :-------------------------------------------------- | :------------------------------------------------------------------------------------------------------ | :---------------------------------------------------------- | :------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------ |
| Đa thức & 7 Hằng đẳng thức đáng nhớ                 | **Infographic hình học chứng minh** $(a+b)^2 = a^2 + 2ab + b^2$ và $a^2 - b^2$ bằng cắt ghép hình vuông | _Nhìn thấy 7 Hằng đẳng thức bằng diện tích thay vì học vẹt_ | **Lab mới:** _Hằng đẳng thức bằng Diện tích & Định lí Thales_                                      | **Ghép hình Hằng đẳng thức**, `EduGamesSection` Lớp 8               |
| Tứ giác, Định lí Thales & Tam giác đồng dạng        | Cây phân loại Tứ giác (Hình thang → HBH → HCN/Thoi → Vuông), sơ đồ Thales đo chiều cao kim tự tháp      | _Cách Thales đo chiều cao Kim tự tháp chỉ bằng cái bóng_    | `ve-hinh-hoc-2d` + Lab _Thales & Đồng dạng_ (kéo đường thẳng song song xem tỉ số tự động cập nhật) | **Đo chiều cao Kim tự tháp**, `GeometryChallenge`                   |
| Hàm số bậc nhất $y = ax + b$, Phân thức & Hình chóp | Đồ thị hệ số góc $a$ và tung độ gốc $b$, khai triển hình chóp tam giác/tứ giác đều                      | _Hệ số góc $a$ điều khiển độ dốc đường thẳng như thế nào?_  | `kham-pha-ham-so`, `ve-do-thi-ham-so`                                                              | **Lái tàu qua Cổng tọa độ** ($y = ax + b$), `GroupBattleGame` Lớp 8 |

#### Lớp 9 — Hệ phương trình, Căn thức, Đường tròn & Parabol $y = ax^2$

| Chương trọng tâm (`thcs-links.json`)               | 🖼️ Hình minh họa & Infographic                                                                                              | 🎬 Video khám phá (3–5 phút)                                                         | 🧪 Mô phỏng / Labs                                         | 🎮 Games khám phá                                                                |
| :------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------- | :--------------------------------------------------------- | :------------------------------------------------------------------------------- |
| Hệ 2 phương trình bậc nhất 2 ẩn & Bất phương trình | Hình minh họa 3 vị trí hai đường thẳng (cắt nhau – song song – trùng nhau)                                                  | _Giải hệ phương trình là tìm giao điểm của hai con đường_                            | `ve-do-thi-ham-so` (nhập 2 đường thẳng tìm giao điểm)      | **Tìm Giao điểm Bí mật**, `EduGamesSection` Lớp 9                                |
| Hệ thức lượng trong tam giác vuông & Đường tròn    | Infographic $\sin, \cos, \tan, \cot$, bảng liên hệ **góc ở tâm – góc nội tiếp**, vị trí tương đối 2 đường tròn, nón–trụ–cầu | _Tại sao góc nội tiếp bằng nửa góc ở tâm?_ · _Công thức lượng giác trên chiếc thang_ | **Lab mới:** _Đường tròn, Góc nội tiếp & Parabol $y=ax^2$_ | **Kỹ sư Đo góc Đường tròn**, `XiangqiArena`                                      |
| Hàm số $y = ax^2$, Phương trình bậc hai & Xác suất | Poster đồ thị Parabol (nhánh bề lõm theo dấu $a$), sơ đồ $\Delta = b^2 - 4ac$ & hệ thức Vi-ét                               | _Quỹ đạo ném bóng Parabol và công thức nghiệm $\Delta$_                              | `kham-pha-ham-so` (chế độ Parabol $y=ax^2+bx+c$)           | **Bắn bóng Parabol trúng rổ** (chỉnh $a$ để Parabol đi qua rổ), `DailyChallenge` |

---

### 4.3. Cấp Trung học phổ thông — THPT (Lớp 10 – Lớp 12)

> Bám sát các chương trong `apps/web/src/data/hoc-toan/thpt-links.json`. Trọng tâm lứa tuổi 15–18: trực quan hóa các khái niệm trừu tượng (Vector, Conic, Lượng giác, Giới hạn, Đạo hàm, Tích phân, Không gian $Oxyz$, Xác suất có điều kiện & Tối ưu). Bổ sung **4 Lab THPT mới** bên cạnh `kham-pha-vector-2d`, `tiep-tuyen-va-dao-ham`, `ve-do-thi-ham-so`.

#### Lớp 10 — Mệnh đề, Bất PT 2 ẩn, Vectơ, Tổ hợp & Ba đường Conic

| Chương trọng tâm (`thpt-links.json`)                        | 🖼️ Hình minh họa & Infographic                                                              | 🎬 Video khám phá (3–6 phút)                              | 🧪 Mô phỏng / Labs                               | 🎮 Games khám phá                                                                     |
| :---------------------------------------------------------- | :------------------------------------------------------------------------------------------ | :-------------------------------------------------------- | :----------------------------------------------- | :------------------------------------------------------------------------------------ |
| Mệnh đề, Tập hợp & BPT bậc nhất 2 ẩn (Quy hoạch tuyến tính) | Biểu đồ Ven, hình minh họa **miền nghiệm nửa mặt phẳng** và đa giác tối ưu                  | _Bài toán tối ưu lợi nhuận bằng miền nghiệm lớp 10_       | `ve-do-thi-ham-so` (tô màu miền nghiệm BPT 2 ẩn) | **Nhà hoạch định Tối ưu**, `LogicPuzzle`                                              |
| Hệ thức lượng tam giác, Vectơ & Tọa độ Oxy                  | Sơ đồ quy tắc hình bình hành, hình chiếu tích vô hướng $\vec{u} \cdot \vec{v}$              | _Vectơ là ngôn ngữ của lực và chuyển động_                | `kham-pha-vector-2d`                             | **Chiến thuật Vector** (cộng vector đưa tàu vũ trụ về trạm), `EduGamesSection` Lớp 10 |
| Hàm số bậc hai, Đại số tổ hợp, Xác suất & Ba đường Conic    | Infographic **Elip – Hypebol – Parabol** cắt từ hình nón, Tam giác Pascal & Nhị thức Newton | _Ba đường Conic trong quỹ đạo hành tinh và gương phản xạ_ | **Lab mới:** _Ba đường Conic & Tiêu điểm_        | **Đoán Hàm bậc hai**, `DailyChallenge`                                                |

#### Lớp 11 — Lượng giác, Dãy số, Giới hạn, Đạo hàm & Hình học Không gian

| Chương trọng tâm (`thpt-links.json`)                             | 🖼️ Hình minh họa & Infographic                                                                     | 🎬 Video khám phá (3–6 phút)                                                | 🧪 Mô phỏng / Labs                                        | 🎮 Games khám phá                                      |
| :--------------------------------------------------------------- | :------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------- | :-------------------------------------------------------- | :----------------------------------------------------- |
| Hàm số lượng giác, Dãy số (CSC/CSN) & Giới hạn                   | **Poster Vòng tròn lượng giác** liên kết sóng $\sin x, \cos x$; minh họa nghịch lý Zeno cho $\lim$ | _Vòng tròn lượng giác biến chuyển động tròn thành đồ thị sóng như thế nào?_ | **Lab mới:** _Vòng tròn lượng giác & Sóng sin/cos_        | **Bắt nhịp Sóng Lượng giác**, `EduGamesSection` Lớp 11 |
| Hàm số mũ – Lôgarit & Đạo hàm                                    | Đồ thị đối xứng $y = a^x$ và $y = \log_a x$ qua đường $y = x$; cát tuyến tiến về tiếp tuyến        | _Vì sao tiếp tuyến lại tiết lộ tốc độ tức thời (đạo hàm)?_                  | `tiep-tuyen-va-dao-ham`, `ve-do-thi-ham-so`               | **Săn hệ số góc Tiếp tuyến**, `GroupBattleGame` Lớp 11 |
| Quan hệ song song, Vuông góc trong không gian & Lí thuyết đồ thị | Sơ đồ góc giữa đường thẳng và mặt phẳng, định lí ba đường vuông góc, mô hình đồ thị Euler/Hamilton | _Nhìn xuyên thấu hình chóp và góc nhị diện_                                 | `ve-hinh-hoc-2d` (hình chiếu) + xem trước khối không gian | **Giải mã Đường đi Đồ thị**, `ChessGame`               |

#### Lớp 12 — Ứng dụng Đạo hàm, Tích phân, Tọa độ $Oxyz$, Xác suất Bayes & Tài chính

| Chương trọng tâm (`thpt-links.json`)                                | 🖼️ Hình minh họa & Infographic                                                              | 🎬 Video khám phá (4–6 phút)                                            | 🧪 Mô phỏng / Labs                                                                       | 🎮 Games khám phá                                          |
| :------------------------------------------------------------------ | :------------------------------------------------------------------------------------------ | :---------------------------------------------------------------------- | :--------------------------------------------------------------------------------------- | :--------------------------------------------------------- |
| Ứng dụng Đạo hàm khảo sát hàm số & Tối ưu                           | Bảng biến thiên trực quan, **3 dáng đồ thị bậc 3, bậc 4/phân thức** & tiệm cận              | _Đọc tính đơn điệu và cực trị chỉ trong 10 giây_                        | `tiep-tuyen-va-dao-ham`, `ve-do-thi-ham-so`                                              | **Thử thách Đọc nhanh Đồ thị**, `EduGamesSection` Lớp 12   |
| Nguyên hàm & Tích phân (Diện tích, Thể tích tròn xoay)              | Sơ đồ tổng Riemann chia nhỏ hình chữ nhật tiến tới diện tích cong & khối tròn xoay          | _Chia nhỏ vô hạn — linh hồn của Tích phân_                              | **Lab mới:** _Tích phân Riemann & Thể tích tròn xoay_                                    | **Tính nhanh Diện tích Cong**, `DailyChallenge`            |
| Vectơ & Tọa độ không gian $Oxyz$, Xác suất có điều kiện & Tài chính | Sơ đồ mặt cầu, mặt phẳng, đường thẳng trong $Oxyz$; **Cây xác suất Bayes**; biểu đồ lãi kép | _Định lí Bayes giải mã bài toán xét nghiệm y khoa_ · _Sức mạnh lãi kép_ | **Lab mới:** _Không gian 3D $Oxyz$_ (lazy-load `Three.js`) + `phong-thi-nghiem-xac-suat` | **Thám hiểm Tọa độ $Oxyz$**, **Mô phỏng Lãi kép & Tối ưu** |

---

### 4.4. Bảng tổng hợp chỉ tiêu nội dung 12 lớp

| Cấp học       |    Lớp     | Hình minh họa / Infographic | Video ngắn (2–6p)  | Phòng thí nghiệm / Labs tương tác                                   | Games khám phá                                                |
| :------------ | :--------: | :-------------------------: | :----------------: | :------------------------------------------------------------------ | :------------------------------------------------------------ |
| **Tiểu học**  |  Lớp 1–5   |       ≥ 30 bộ (6/lớp)       | ≥ 25 video (5/lớp) | 12 học cụ Tiểu học + `ve-hinh-hoc-2d` + `phong-thi-nghiem-xac-suat` | ≥ 15 game/chế độ gắn từng lớp (liên kết `/games/` & `/play/`) |
| **THCS**      |  Lớp 6–9   |       ≥ 24 bộ (6/lớp)       | ≥ 20 video (5/lớp) | 4 Lab hiện có + 4 Lab THCS mới                                      | ≥ 12 game/thử thách lớp 6–9 + Cờ/Sudoku                       |
| **THPT**      | Lớp 10–12  |       ≥ 18 bộ (6/lớp)       | ≥ 15 video (5/lớp) | 3 Lab THPT hiện có + 4 Lab THPT mới                                 | ≥ 9 game/thử thách lớp 10–12 + Đấu nhóm                       |
| **Tổng cộng** | **12 lớp** |      **≥ 72 bộ hình**       |   **≥ 60 video**   | **6 Lab gốc + 12 học cụ + 8 Lab mới**                               | **≥ 36 trải nghiệm game gắn lớp**                             |

---

## 5. Thiết kế Trải nghiệm Giao diện (UI/UX Blueprint) & Hộ chiếu Khám phá

### 5.1. Cổng `/kham-pha/` (Discovery Hub mới)

- **Thanh chọn nhanh 3 tầng ở đầu trang:**
  - Tầng 1: Chọn Cấp (**Tiểu học 1–5** · **THCS 6–9** · **THPT 10–12**).
  - Tầng 2: Chọn Lớp (**Lớp 1** → **Lớp 12**), bấm vào dẫn tới `/kham-pha/lop-[n]/` hoặc lọc ngay danh sách bên dưới.
  - Tầng 3: Bộ lọc 4 định dạng (**Tất cả** · **🖼️ Hình minh họa** · **🎬 Video** · **🧪 Mô phỏng** · **🎮 Games**) + ô tìm kiếm tiếng Việt không dấu.
- **Khối _Tiếp tục khám phá_ & _Khám phá nổi bật hôm nay_:** Tái sử dụng `ContinueExploring.tsx` kết hợp danh sách 4 thẻ đại diện (1 Hình + 1 Video + 1 Lab + 1 Game).
- **Thẻ `DiscoveryRichCard` chuẩn hóa:** Có ảnh preview SVG/WebP phía trên (không còn là thẻ text trống), huy hiệu lớp, icon định dạng, thời lượng ước tính và tick xanh khi đã khám phá xong.

### 5.2. Trang Khám phá từng Lớp `/kham-pha/lop-[1..12]/`

- **Hero Lớp:** Hiển thị màu chủ đạo theo lớp (`data-grade`), tóm tắt chủ đề trọng tâm của lớp và 2 nút cầu nối:
  - _"📚 Học bài bản Lớp N"_ → `/hoc-toan/lop-[n]/` (với Tiểu học) hoặc `/hoc-toan/?lop=[n]` (với THCS/THPT).
  - _"🏆 Thi & Đấu trường Lớp N"_ → `/thi-toan/` hoặc `/games/?tab=hoc-tap&lop=[n]`.
- **4 Tab nội dung rõ ràng (hoặc bộ lọc tức thì):**
  1. **Theo chủ đề SGK:** Gom đủ _Hình + Video + Lab + Game_ dưới từng chương/chủ đề để học sinh tìm nhanh theo bài đang học trên lớp.
  2. **🖼️ Hình minh họa:** Lưới poster/infographic bấm mở lightbox hoặc trang chi tiết.
  3. **🎬 Video:** Danh sách video ngắn có ảnh bìa, thời lượng, trạng thái đã vượt checkpoint.
  4. **🧪 Mô phỏng & 🎮 Games:** Mở trực tiếp phòng thí nghiệm hoặc vào ngay chế độ chơi đúng lớp.

### 5.3. Trang xem Hình minh họa & Trang xem Video

- **Trang Hình minh họa (`/kham-pha/hinh-minh-hoa/[slug]/`):**
  - Khung ảnh SVG/WebP lớn ở giữa với các điểm **Hotspot đánh số (1, 2, 3...)**; chạm vào điểm nào mở thẻ giải thích KaTeX ngay bên cạnh/bên dưới.
  - Nút **"🙈 Ẩn nhãn để tự ôn"** giúp học sinh tự kiểm tra xem mình nhớ công thức/tên gọi trên hình chưa.
  - Nút **"⬇️ Tải PNG/SVG"** và liên kết _"Xem bài học liên quan"_ / _"Mở Lab thực hành"_.
- **Trang Video (`/kham-pha/video/[slug]/`):**
  - Trình phát **Facade Player** tải siêu nhẹ, bên dưới là thanh **Mốc thời gian (`chapters`)** bấm nhảy thẳng tới phần cần xem.
  - Khối **Tóm tắt cần nhớ (KaTeX)** + **Kiểm tra hiểu bài (2–3 câu trắc nghiệm nhanh)** để cộng ⭐ sao thưởng.
  - Khối **"Khám phá tiếp ngay"** trỏ thẳng sang Lab mô phỏng hoặc Game cùng chủ đề của video.

### 5.4. Hộ chiếu Khám phá (Discovery Passport & Gamification)

Lưu cục bộ tại `localStorage` (`toan1:kham-pha-progress:v1`, đồng bộ D1 sau khi có API người dùng) và liên thông cộng thưởng trực tiếp vào `toan1:kids-progress` + `toan1:games-rewards:v1`:

- Mở xem đủ các hotspot của 1 Hình minh họa: **+1 ⭐ sao · +5 xu**.
- Xem Video & trả lời đúng Checkpoint: **+3 ⭐ sao · +15 xu**.
- Hoàn thành nhiệm vụ trong Phòng thí nghiệm (Lab): **+3 ⭐ sao · +15 xu**.
- Hoàn thành 1 Game khám phá theo lớp: **+2 đến +5 ⭐ sao · +20 xu**.
- Khám phá đủ cả 4 định dạng trong cùng 1 lớp → mở khóa huy hiệu **Nhà Thám Hiểm Lớp N** trên thẻ `RewardsBar`.

---

## 6. Lộ trình Triển khai theo Sprint (Sprint K0 → Sprint K6)

### Sprint K0 — Nền tảng Route, Schema & Cổng `/kham-pha/` mới

- **Mục tiêu:** Thiết lập kiến trúc dữ liệu theo lớp (Lớp 1–12) và nâng cấp trang cổng `/kham-pha/` giữ nguyên tương thích với 6 Lab hiện có.
- **File tạo/sửa:**
  - Sửa `packages/experience-sdk/src/schema.ts` (bổ sung optional fields `grades`, `previewSvg`, `relatedLessonSlugs`, `relatedVideoIds`, `relatedGameIds`).
  - Tạo `apps/web/src/lib/kham-pha/schema.ts`, `discovery-index.ts`, và `apps/web/src/lib/kham-pha/passport.ts` (lưu tiến độ & cộng sao).
  - Tạo khung 12 file dữ liệu `apps/web/src/data/kham-pha/lop-1.json` ... `lop-12.json`.
  - Tạo route `apps/web/src/pages/kham-pha/lop-[grade].astro` (tạo tĩnh 12 trang `/kham-pha/lop-1/` → `/kham-pha/lop-12/`) và `GradeDiscoveryHub.tsx`.
  - Nâng cấp `apps/web/src/pages/kham-pha/index.astro` + tạo `KhamPhaPortal.tsx` (bộ chọn Cấp/Lớp/4 định dạng + tìm kiếm không dấu).
  - Tạo `scripts/audit-kham-pha.mjs` kiểm tra tính hợp lệ schema, slug duy nhất và liên kết chéo.
- **Tiêu chí nghiệm thu (DoD):** 12 trang `/kham-pha/lop-[1..12]/` build tĩnh thành công; 6 route cũ `/kham-pha/[slug]/` và redirect `/explore/*`, `/create/*` hoạt động bình thường; `audit-kham-pha.mjs` pass.

### Sprint K1 — Hệ thống Hình minh họa Tương tác & Lightbox Hotspot

- **Mục tiêu:** Xây dựng xong bộ trình diễn Hình minh họa SVG/WebP có hotspot chạm và tính năng tải về.
- **File tạo/sửa:**
  - Tạo `apps/web/src/components/kham-pha/InteractiveHotspotImage.tsx`, `VisualGallery.tsx`, `DiscoveryRichCard.tsx`.
  - Tạo route `apps/web/src/pages/kham-pha/hinh-minh-hoa/[slug].astro`.
  - Bổ sung JSON-LD `ImageObject` + `LearningResource` và nút xuất PNG/SVG an toàn.
- **Tiêu chí nghiệm thu:** Chạm hotspot hoạt động mượt ở viewport `375px` và `1280px`; chế độ ẩn/hiện nhãn hoạt động; tải ảnh PNG/SVG thành công; bấm xem đủ hotspot cộng sao đúng 1 lần/ngày/hình.

### Sprint K2 — Hệ thống Video Khám phá & Checkpoint Quiz

- **Mục tiêu:** Xây dựng Facade Video Player (YouTube nocookie + R2 MP4) và Quiz Checkpoint sau video.
- **File tạo/sửa:**
  - Tạo `apps/web/src/components/kham-pha/VideoFacadePlayer.tsx` và `VideoCheckpointQuiz.tsx`.
  - Tạo route `apps/web/src/pages/kham-pha/video/[slug].astro` (kèm `VideoObject` JSON-LD).
- **Tiêu chí nghiệm thu:** Khi tải trang video, `0` iframe YouTube được tạo trước khi bấm Play; nút chapter nhảy đúng giây trên cả YouTube và `<video>`; vượt checkpoint cộng sao/xu chính xác.

### Sprint K3 — Tích hợp Games theo Lớp & Bộ Mini-game Khám phá

- **Mục tiêu:** Đưa toàn bộ Games vào từng lớp của `/kham-pha/` và bổ sung các mini-game chuyên đề nhẹ.
- **File tạo/sửa:**
  - Tạo ánh xạ `apps/web/src/lib/kham-pha/grade-games.ts` liên kết `EduGamesSection` (Lớp 1–12), `GroupBattleGame`, `LogicPuzzle`, `GeometryChallenge`, `DailyChallenge`, `CaroGame`, `ChessGame`, `XiangqiArena`, `SudokuGame`, `Game2048` về từng lớp phù hợp.
  - Xây các mini-game chuyên đề tương tác nhẹ (SVG/React/Canvas) như _Ghép hình Tangram_, _Cắt bánh Phân số_, _Bắn cung Góc độ_, _Đường đua Vận tốc_, _Bắn bóng Parabol_, _Chiến thuật Vector_ — tái sử dụng `rewards.ts` để cộng thưởng thống nhất.
- **Tiêu chí nghiệm thu:** Mỗi lớp 1–12 đều có thẻ Game chơi ngay được; hoàn thành game trả thưởng về `RewardsBar` và `SiteHeader` ⭐ sao.

### Sprint K4 — Hoàn thiện Nội dung Khám phá Tiểu học (Lớp 1 – Lớp 5)

- **Mục tiêu:** Lấp đầy nội dung chất lượng cao cho 5 lớp Tiểu học, đồng bộ trực tiếp với 12 học cụ ở `/hoc-toan/`.
- **Đầu việc:**
  - Liên kết 12 học cụ Tiểu học (`CountingBoard` → `MotionAndChartLab`) thành các Lab hoặc chế độ khám phá mở nhanh trên `/kham-pha/lop-[1..5]/`.
  - Biên soạn & xuất bản **≥ 30 Hình minh họa SVG/Infographic**, **≥ 25 Video ngắn** (5/lớp) và thẻ Games đầy đủ cho `lop-1.json` → `lop-5.json`.
  - Gắn `relatedLessonSlugs` 2 chiều với `math1.json` → `math5.json`.
- **Tiêu chí nghiệm thu:** `audit-kham-pha.mjs --band tieu-hoc` đạt 0 lỗi; mỗi lớp 1–5 có đủ cả 4 định dạng (Hình, Video, Lab, Game).

### Sprint K5 — Hoàn thiện Nội dung Khám phá THCS (Lớp 6 – Lớp 9)

- **Mục tiêu:** Xây dựng các Lab trực quan cốt lõi cho bậc THCS và hoàn thiện nội dung Lớp 6–9.
- **Đầu việc:**
  - Xây dựng **4 Lab THCS mới** trong `apps/web/src/experiences/explore/` và đăng ký vào `registry.ts`:
    1. `sieve-integers-lab` (_Sàng Eratosthenes & Trục số nguyên_ — Lớp 6)
    2. `angles-triangles-lab` (_Góc song song & Tam giác bằng nhau_ — Lớp 7)
    3. `identities-thales-lab` (_Hằng đẳng thức bằng Diện tích & Định lí Thales_ — Lớp 8)
    4. `circle-parabola-lab` (_Đường tròn, Góc nội tiếp & Parabol_ — Lớp 9)
  - Biên soạn & xuất bản **≥ 24 Hình minh họa**, **≥ 20 Video ngắn** (5/lớp) và Games cho `lop-6.json` → `lop-9.json`.
- **Tiêu chí nghiệm thu:** 4 Lab THCS có unit test toán học và hiển thị tốt trên mobile; `audit-kham-pha.mjs --band thcs` đạt 0 lỗi.

### Sprint K6 — Hoàn thiện Nội dung Khám phá THPT (Lớp 10 – Lớp 12), Quản trị Media & SEO

- **Mục tiêu:** Hoàn thiện bậc THPT, hỗ trợ quản trị media và tối ưu SEO toàn phân hệ `/kham-pha/`.
- **Đầu việc:**
  - Xây dựng **4 Lab THPT mới** trong `apps/web/src/experiences/explore/`:
    1. `conic-sections-lab` (_Ba đường Conic & Tiêu điểm_ — Lớp 10)
    2. `trig-unit-circle-lab` (_Vòng tròn lượng giác & Sóng sin/cos_ — Lớp 11)
    3. `riemann-integral-lab` (_Tích phân Riemann & Diện tích cong_ — Lớp 12)
    4. `oxyz-space-lab` (_Không gian 3D $Oxyz$_ — Lớp 12, lazy-load `Three.js` chỉ ở route này)
  - Biên soạn & xuất bản **≥ 18 Hình minh họa**, **≥ 15 Video ngắn** (5/lớp) cho `lop-10.json` → `lop-12.json`.
  - Cập nhật `apps/web/src/lib/seo.ts` (`getSitemapEntries()`) để tự động đưa `/kham-pha/lop-[1..12]/`, các trang hình minh họa và trang video vào `sitemap.xml`.
  - _(Tùy chọn mở rộng)_ Thêm `apps/api/migrations/0005_discovery_media.sql` để `/admin/` quản lý bổ sung link video/infographic động trên D1/R2.
- **Tiêu chí nghiệm thu:** Toàn bộ 12 lớp đạt đủ chỉ tiêu 4 định dạng; `pnpm test` và `pnpm build` pass hoàn toàn.

---

## 7. Kiểm thử, Hiệu năng Media, An toàn Nội dung & Checklist Nghiệm thu

### 7.1. Ma trận Kiểm thử Tự động

- **Unit & Registry Tests (`pnpm --filter @toan1/web test`):**
  - Cập nhật `apps/web/src/experiences/registry.test.ts` kiểm tra cả trường mở rộng của `ExperienceManifest` và các Lab mới.
  - Tạo `apps/web/src/lib/kham-pha/kham-pha.test.ts` kiểm tra toàn bộ `lop-1.json` → `lop-12.json`: slug duy nhất, tọa độ hotspot hợp lệ (`0..100`), checkpoint có đáp án hợp lệ, mọi `labId` đều tồn tại trong `experienceRegistry`.
  - Unit test toán học cho 8 Lab mới (THCS & THPT) tương tự `explore-math.test.ts`.
- **Build & Link Audit (`pnpm build` + `node scripts/audit-kham-pha.mjs`):**
  - Kiểm tra toàn bộ route SSG: `/kham-pha/`, 12 trang lớp, tất cả trang hình minh họa, trang video và trang Lab không lỗi build.

### 7.2. Ngân sách Hiệu năng Media & Trải nghiệm Di động

- **Zero-eager Video Iframe:** Trang lớp và trang video **không được tải sẵn `<iframe>` YouTube**; 100% dùng Facade Player cho đến khi người dùng bấm Play.
- **Tối ưu ảnh & SVG:** Hình minh họa tĩnh phải khai báo rõ `width` và `height` (hoặc `aspect-ratio`) để CLS ≈ 0; dùng `loading="lazy"` ở danh sách dài; dung lượng mỗi ảnh WebP `< 80 KB`.
- **Cô lập bundle nặng:** `Three.js` (chỉ dùng cho `oxyz-space-lab`) và `Phaser` (nếu dùng ở game) phải dynamic import / lazy-load, tuyệt đối không lọt vào bundle chung của `/kham-pha/` hay `/kham-pha/lop-1/`.
- **Touch & Accessibility:** Nút chạm hotspot, tab lọc định dạng, điều khiển video tối thiểu `48×48px`; mọi SVG/ảnh đều có `alt` tiếng Việt; tôn trọng `prefers-reduced-motion`.

### 7.3. An toàn Nội dung & Bản quyền cho Học sinh

- Tất cả video YouTube nhúng phải dùng domain `https://www.youtube-nocookie.com`, tham số `rel=0` (chỉ gợi ý trong cùng kênh) và nằm trong danh sách kênh giáo dục đã kiểm duyệt hoặc video tự sản xuất lưu trên **Cloudflare R2 (`toan1-assets`)**.
- Không gắn quảng cáo bên thứ 3 hoặc liên kết ngoài gây xao nhãng trong vùng học tập của trẻ em.
- Kiểm tra chéo 100% công thức trong hình minh họa và câu hỏi checkpoint video bằng KaTeX/Math Engine trước khi publish.

### 7.4. SEO & Khả năng Khám phá

- Mỗi trang `/kham-pha/lop-[1..12]/` có title, meta description riêng theo cấp/lớp và JSON-LD `CollectionPage` + `BreadcrumbList`.
- Mỗi trang video `/kham-pha/video/[slug]/` có JSON-LD `VideoObject` (`name`, `description`, `thumbnailUrl`, `duration`, `embedUrl` / `contentUrl`).
- Mỗi trang hình minh họa `/kham-pha/hinh-minh-hoa/[slug]/` có JSON-LD `ImageObject` + `LearningResource`.
- Tất cả URL mới được tự động xuất trong `getSitemapEntries()` (`apps/web/src/lib/seo.ts`).

### 7.5. Checklist Nghiệm thu Tổng thể (Khi hoàn tất Sprint K0 → K6)

- [ ] Đủ **12 trang lớp độc lập** `/kham-pha/lop-1/` → `/kham-pha/lop-12/` với đầy đủ 4 tab/định dạng.
- [ ] **≥ 72 bộ Hình minh họa / Infographic** có hotspot tương tác hoạt động mượt trên mobile và tải về được PNG/SVG.
- [ ] **≥ 60 Video khám phá** chạy qua Facade Player (YouTube nocookie hoặc R2 MP4), có mốc thời gian và checkpoint Quiz.
- [ ] **6 Lab gốc + 12 học cụ Tiểu học + 8 Lab THCS/THPT mới** hoạt động ổn định, không rò rỉ bộ nhớ GPU/listener.
- [ ] **≥ 36 trải nghiệm Game** gắn đúng từng lớp, liên thông hai chiều với `/games/` và kho sao/xu `RewardsBar`.
- [ ] Hộ chiếu Khám phá lưu tiến độ mượt mà, không bắt buộc đăng nhập; giữ nguyên 100% tương thích các URL cũ.
- [ ] `pnpm test`, `pnpm build` và `node scripts/audit-kham-pha.mjs` pass 100%.
