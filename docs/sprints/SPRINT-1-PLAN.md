# SPRINT 1 PLAN — Immersive Design System & Homepage

**Dự án:** TOAN1.COM — Interactive Mathematics Universe  
**Sprint:** 1  
**Tham chiếu:** `docs/MASTER_SPEC.md` (Mục 2.1, 7, 11, 12, 13)  
**Trạng thái:** Đang thực hiện

---

## 1. Mục tiêu

Xây dựng hệ thống thiết kế Immersive Futuristic (design tokens, typography tiếng Việt, responsive shell, navigation tối giản, reduced-motion) và trang chủ "cổng vào vũ trụ" TOAN1.COM có trải nghiệm tương tác tức thì (không cần đăng nhập), năm portal (`Explore`, `Play`, `Create`, `Solve`, `Learn`), Daily Challenge, tìm kiếm nhanh và thẻ khám phá nổi bật.

## 2. Phạm vi

- Tài liệu thiết kế `docs/DESIGN_SYSTEM.md` và kế hoạch `docs/sprints/SPRINT-1-PLAN.md`.
- Design system CSS (`apps/web/src/styles/tokens.css`, `base.css`, `components.css`) bám sát token gốc ở Mục 7.2 của Master Spec.
- Responsive shell & navigation tối giản (`BaseLayout.astro`, `SiteHeader.astro`, `SiteFooter.astro`) và 5 trang đích cho các portal (`/explore/`, `/play/`, `/create/`, `/solve/`, `/learn/`) để không có liên kết chết hay nút giả.
- Dữ liệu catalog, hàm toán thuần túy cho đồ thị sóng + tiếp tuyến (`wave-math.ts`, không dùng `eval`/`new Function`), và helper lịch sử cục bộ an toàn (`local-history.ts`).
- Các React island nhẹ trên trang chủ:
  - `HeroWaveExplorer.tsx`: trực quan hóa $f(x) = a\sin(bx + c)$ và tiếp tuyến tại $x_0$ bằng SVG, điều khiển cảm ứng thân thiện, hỗ trợ `prefers-reduced-motion` và tạm dừng khi tab ẩn.
  - `DailyChallengeCard.tsx`: thử thách toán mỗi ngày có gợi ý, kiểm tra tức thì, giải thích và lưu tiến trình cục bộ.
  - `UniverseSearch.tsx`: tìm kiếm theo chủ đề/từ khóa (hỗ trợ không dấu tiếng Việt) + topic chips.
  - `ContinueExploring.tsx`: chỉ hiển thị khi có lịch sử cục bộ.
- Unit tests (Vitest) cho `catalog`, `wave-math`, `local-history` + kiểm thử build/lint/typecheck/browser ở desktop & mobile.

## 3. Ngoài phạm vi

- Không xây dựng Experience SDK & manifest registry đầy đủ (Sprint 2).
- Không xây dựng `@toan1/math-engine` độc lập (Sprint 3).
- Không cài đặt hay nạp Three.js, Phaser, JSXGraph trên trang chủ.
- Không xây backend D1/Worker API mới hay tài khoản người dùng.

## 4. File / module dự kiến

- `docs/DESIGN_SYSTEM.md`, `docs/sprints/SPRINT-1-PLAN.md`, `docs/sprints/SPRINT-1-REPORT.md`
- `apps/web/src/styles/{tokens.css,base.css,components.css}`
- `apps/web/src/lib/{catalog.ts,wave-math.ts,local-history.ts}`
- `apps/web/src/lib/{catalog.test.ts,wave-math.test.ts,local-history.test.ts}`
- `apps/web/src/layouts/BaseLayout.astro`
- `apps/web/src/components/navigation/SiteHeader.astro`
- `apps/web/src/components/shell/SiteFooter.astro`
- `apps/web/src/components/home/{HeroWaveExplorer.tsx,DailyChallengeCard.tsx,UniverseSearch.tsx,ContinueExploring.tsx}`
- `apps/web/src/pages/{index.astro,explore/index.astro,play/index.astro,create/index.astro,solve/index.astro,learn/index.astro}`
- Xóa placeholder Sprint 0: `apps/web/src/components/FoundationStatus.tsx`, `foundation-status.test.ts`

## 5. Acceptance Criteria

- [ ] Mobile (`375px`) và desktop (`1280px`) hiển thị rõ ràng, không tràn ngang (`overflow-x`).
- [ ] Trang chủ có CTA chính rõ ràng ("Khám phá ngay"), 5 portals, Daily Challenge, Search, Discoveries và Continue Exploring (chỉ hiện khi có lịch sử cục bộ).
- [ ] Navigation tối giản, không có menu dài hoặc danh sách khóa học dày đặc.
- [ ] Không tải Phaser hoặc Three.js trên homepage hay trong bundle build.
- [ ] Hỗ trợ `prefers-reduced-motion` và vẫn đọc/dùng hữu ích khi tắt animation.
- [ ] Không có nút giả hoặc liên kết 404.
- [ ] `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`, `pnpm build` đều pass và kiểm tra giao diện browser đạt chuẩn.

## 6. Test Plan

- Vitest: kiểm thử `catalog.ts` (khớp `PILLAR_IDS`, tìm kiếm tiếng Việt không dấu, `getDailyChallenge`), `wave-math.ts` (giá trị chính xác và đối chiếu đạo hàm số), `local-history.ts` (lưu/đọc/xóa và fallback khi thiếu storage).
- Chạy `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`, `pnpm build`.
- Kiểm tra `apps/web/dist/` có đủ 6 route tĩnh và không có chunk Phaser/Three.js.
- Kiểm tra bằng trình duyệt thực (desktop `1280×800` & mobile `375×812`): không lỗi console, không tràn ngang, kéo slider cập nhật đồ thị & độ dốc, trả lời Daily Challenge, tìm kiếm và điều hướng portal.

## 7. Rủi ro và phương án xử lý

| Rủi ro                                                    | Phương án xử lý                                                                                                                                               |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tương phản chữ muted hoặc accent trên nền tối chưa đủ đọc | Kiểm tra tỷ lệ tương phản cho `--text` (`#f4f7fb`) và `--text-muted` (`#a8b8cc`) trên `--bg`/`--surface`; dùng accent cho viền/nhãn nổi bật kèm text sáng rõ. |
| Animation liên tục gây khó chịu hoặc tốn pin trên mobile  | Tôn trọng `prefers-reduced-motion: reduce` (mặc định tạm dừng), dùng SVG nhẹ, tự động dừng vòng lặp khi `document.hidden` là `true`.                          |
| Thanh trượt khó kéo trên màn hình cảm ứng nhỏ             | Thiết kế vùng chạm tối thiểu `44px`, padding rộng rãi và `touch-action: pan-y` hợp lý để không khóa cuộn trang.                                               |
