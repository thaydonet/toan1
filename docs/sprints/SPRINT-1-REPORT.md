# SPRINT 1 REPORT — Immersive Design System & Homepage

**Dự án:** TOAN1.COM — Interactive Mathematics Universe  
**Sprint:** 1  
**Trạng thái:** **PARTIAL (Chờ kiểm tra trực quan Chrome DevTools)** — Toàn bộ code, build, lint, format, typecheck, unit tests và HTTP smoke check cho 6 route đã pass; riêng kiểm tra tương tác trên trình duyệt thực qua Chrome DevTools chưa chạy được do Chrome chưa bật remote debugging (`DevToolsActivePort` không tồn tại).  
**Ngày báo cáo:** 2026-12-04

---

## 1. Đã hoàn thành

- **Design system (`docs/DESIGN_SYSTEM.md`, `apps/web/src/styles/`):**
  - Thiết lập design tokens chuẩn (`tokens.css`) đúng thông số ở Mục 7.2 của Master Spec (`--bg: #07111f`, `--surface: #101d30`, `--accent: #56c8ff`, `--accent-secondary: #8b7cff`, ...).
  - Thiết lập CSS nền, skip-link, `:focus-visible`, typography hỗ trợ tiếng Việt (`base.css`), cùng hệ thống layout/control mobile-first vùng chạm `>= 44px` (`components.css`) và quy tắc `prefers-reduced-motion`.
- **Responsive shell & 5 trang cổng (`BaseLayout.astro`, `SiteHeader.astro`, `SiteFooter.astro`):**
  - Thanh điều hướng tối giản dẫn tới 5 cổng `/explore/`, `/play/`, `/create/`, `/solve/`, `/learn/`, không có menu dài hoặc nút giả.
  - Tạo sẵn 5 trang landing cho từng cổng để mọi liên kết đều hoạt động thực sự (HTTP 200).
- **Trang chủ "cổng vào vũ trụ" (`apps/web/src/pages/index.astro`) & các React islands nhẹ:**
  - `HeroWaveExplorer.tsx` (`client:load`): mô hình SVG tương tác cho $f(x) = a\sin(bx + c)$ và tiếp tuyến tại $x_0$ với độ dốc $f'(x_0)$, thanh trượt biên độ/tần số/điểm tiếp xúc, nút Đặt lại, tùy chọn Chạy/Tạm dừng pha sóng tự động tắt theo `prefers-reduced-motion` và khi `document.hidden` là `true`.
  - `ContinueExploring.tsx` (`client:idle`): chỉ hiển thị khi có lịch sử cục bộ trong `localStorage`, kèm nút Xóa lịch sử.
  - `UniverseSearch.tsx` (`client:idle`): tìm kiếm tiếng Việt không dấu + topic chips (`Đạo hàm`, `Đồ thị`, `Vector`, `Xác suất`, `Câu đố`).
  - `DailyChallengeCard.tsx` (`client:visible`): thử thách theo ngày (UTC), nút Xem gợi ý, phản hồi tức thì, giải thích và lưu tiến trình cục bộ.
  - Khối 5 Portals và 6 Discoveries tuyển chọn.
- **Logic thuần túy & unit tests (`apps/web/src/lib/`):**
  - `catalog.ts`, `wave-math.ts`, `local-history.ts` và 3 bộ test `catalog.test.ts`, `wave-math.test.ts`, `local-history.test.ts`.
- **Bundle sạch:** Không cài đặt hoặc nạp Three.js, Phaser hay JSXGraph trên trang chủ hoặc trong `apps/web/dist/`.

## 2. File thay đổi

- Mới tạo:
  - `docs/DESIGN_SYSTEM.md`, `docs/sprints/SPRINT-1-PLAN.md`, `docs/sprints/SPRINT-1-REPORT.md`
  - `apps/web/src/styles/{tokens.css,base.css,components.css}`
  - `apps/web/src/lib/{catalog.ts,catalog.test.ts,wave-math.ts,wave-math.test.ts,local-history.ts,local-history.test.ts}`
  - `apps/web/src/layouts/BaseLayout.astro`
  - `apps/web/src/components/navigation/SiteHeader.astro`
  - `apps/web/src/components/shell/SiteFooter.astro`
  - `apps/web/src/components/home/{HeroWaveExplorer.tsx,DailyChallengeCard.tsx,UniverseSearch.tsx,ContinueExploring.tsx}`
  - `apps/web/src/pages/{explore,play,create,solve,learn}/index.astro`
- Cập nhật:
  - `apps/web/src/pages/index.astro`
- Đã xóa placeholder Sprint 0:
  - `apps/web/src/components/FoundationStatus.tsx`
  - `apps/web/src/components/foundation-status.test.ts`

## 3. Lệnh kiểm tra đã chạy và kết quả

- `pnpm lint`: pass (exit code 0).
- `pnpm format:check`: pass (exit code 0).
- `pnpm typecheck`: pass — `apps/web` (`astro check && tsc --noEmit`: 21 files, 0 errors, 0 warnings, 0 hints), `apps/api` và `packages/shared` pass.
- `pnpm test`: pass **12/12 tests** (`packages/shared`: 2 passed, `apps/api`: 2 passed, `apps/web`: 8 passed across 3 files).
- `pnpm build`: pass — build tĩnh 6 trang (`/index.html`, `/explore/index.html`, `/play/index.html`, `/create/index.html`, `/solve/index.html`, `/learn/index.html`) tại `apps/web/dist/`, không có chunk Three.js/Phaser.
- HTTP smoke check trên dev server `http://localhost:4321`: cả 6 route `/`, `/explore/`, `/play/`, `/create/`, `/solve/`, `/learn/` đều trả về `HTTP 200`.
- **Chưa hoàn tất:** Kiểm tra trực quan & tương tác bằng Chrome DevTools (`browser` subagent báo lỗi không kết nối được Chrome do thiếu `DevToolsActivePort`).

## 4. Việc chưa hoàn thành & rủi ro

- Cần chạy kiểm tra trực quan/tương tác trên Chrome ở desktop (`1280×800`) và mobile (`375×812`) sau khi bật remote debugging (`chrome://inspect/#remote-debugging`) hoặc kiểm tra thủ công trên trình duyệt để xác nhận không có lỗi layout/hydration/overflow thực tế.
- Các trải nghiệm sâu (JSXGraph Function Explorer, Tangent & Derivative, Vector Playground, Logic Puzzle, Phaser 2D, MDX) thuộc Sprint 2–8, chưa triển khai trong Sprint 1.

## 5. Hướng dẫn chạy thử

```bash
pnpm dev
```

Mở `http://localhost:4321/` trên máy tính và điện thoại (hoặc chế độ Responsive trong DevTools) để trải nghiệm:

1. Kéo 3 thanh trượt của `HeroWaveExplorer` và quan sát mục `Tiếp tục khám phá` xuất hiện.
2. Thử tìm kiếm `dao ham` hoặc bấm chip chủ đề.
3. Mở gợi ý và chọn đáp án trong `DailyChallengeCard`.
4. Chuyển qua 5 cổng `Explore`, `Play`, `Create`, `Solve`, `Learn`.

## 6. Đề xuất sprint tiếp theo

Sau khi chủ dự án kiểm tra/duyệt Sprint 1, thực hiện **Sprint 2 — Experience SDK & Manifest**:

- Thiết kế `ExperienceManifest` schema, validation, registry và dynamic route mapping.
- Xây dựng Experience Shell (loading/error/unsupported states, SEO metadata) và ít nhất 2 fixture experiences kèm unit tests.
