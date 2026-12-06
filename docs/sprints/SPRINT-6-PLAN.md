# SPRINT 6 PLAN — Play MVP

**Dự án:** TOAN1.COM — Interactive Mathematics Universe  
**Sprint:** 6  
**Tham chiếu:** `docs/MASTER_SPEC.md` (Mục 2.3, 4.7, 11, 12, 13)  
**Trạng thái:** Đang thực hiện

---

## 1. Mục tiêu

Xây dựng `@toan1/game-engine` (vòng lặp phiên chơi, lưu điểm cục bộ không cần tài khoản, bootstrap Phaser 2D nạp lười) và 3 trải nghiệm Play MVP: **Logic Puzzle** (`/play/logic-puzzle/`), **Geometry Challenge 2D** (`/play/geometry-challenge/`, dùng Phaser 4 lazy-loaded), và **Daily Math Quest** (`/play/daily-challenge/`). Đảm bảo hướng dẫn nhanh 10–20 giây, hỗ trợ cả chạm (touch) lẫn bàn phím, phản hồi tức thì, không giới hạn thời gian ép buộc và tuyệt đối không đưa Phaser vào trang chủ hay route khác.

## 2. Phạm vi

- Package `packages/game-engine` (`@toan1/game-engine`):
  - `types.ts`: kiểu phiên chơi, điểm số, sự kiện game.
  - `session.ts`: máy trạng thái vòng chơi thuần túy (`createGameSession`, `startGameSession`, `recordRoundAnswer`, `advanceRound`, `resetGameSession`, `computeAccuracy`).
  - `progress.ts`: lưu điểm cao nhất / số lần hoàn thành vào `localStorage` an toàn (không cần tài khoản, fallback êm khi thiếu storage).
  - `phaser-bootstrap.ts`: `mountPhaserGame` nạp động `await import('phaser')` chỉ khi component game 2D được mount trên trình duyệt.
  - Unit tests trong `packages/game-engine/src/index.test.ts`.
- Trong `apps/web/src/experiences/play/`:
  - **Logic Puzzle**: 5 câu đố suy luận tăng dần độ khó (React + `@toan1/game-engine`, phím `1`-`4`, `H`, `Enter`, chạm trên mobile).
  - **Geometry Challenge 2D**: 5 thử thách tọa độ 2D trên canvas **Phaser 4** (trung điểm, đỉnh hình chữ nhật, đối xứng qua trục tung, góc vuông 90°, khoảng cách đường tròn 3-4-5), chọn điểm bằng chạm/click trực tiếp trên Phaser canvas, phím mũi tên + `Enter` hoặc D-pad cảm ứng trên điện thoại.
  - **Daily Math Quest**: thử thách 3 câu mỗi ngày theo lịch UTC, liên kết từ card Daily Challenge trên trang chủ.
- Cập nhật `registry.ts`, `catalog.ts`, `DailyChallengeCard.tsx`, và viết unit tests `play-games.test.ts`.

## 3. Ngoài phạm vi

- Không xây bảng xếp hạng toàn cầu hay backend tài khoản người dùng.
- Không thiết kế cơ chế gây nghiện / cá cược.
- Không thêm 3D game (thuộc giai đoạn sau MVP).

## 4. File / module dự kiến

- `docs/sprints/SPRINT-6-PLAN.md`, `docs/sprints/SPRINT-6-REPORT.md`
- `packages/game-engine/{package.json,tsconfig.json,src/{index.ts,types.ts,session.ts,progress.ts,phaser-bootstrap.ts,index.test.ts}}`
- `apps/web/package.json`, `apps/web/src/styles/components.css`, `apps/web/src/lib/catalog.ts`
- `apps/web/src/components/home/DailyChallengeCard.tsx`
- `apps/web/src/experiences/play/logic-puzzle/{manifest.ts,logic-puzzle-data.ts,LogicPuzzle.tsx}`
- `apps/web/src/experiences/play/geometry-challenge/{manifest.ts,geometry-challenge-data.ts,GeometryChallenge.tsx}`
- `apps/web/src/experiences/play/daily-challenge/{manifest.ts,daily-quest-data.ts,DailyChallengeGame.tsx}`
- `apps/web/src/experiences/play/play-games.test.ts`
- `apps/web/src/experiences/{registry.ts,registry.test.ts}`

## 5. Acceptance Criteria

- [ ] Phaser chỉ được nạp tại route `/play/geometry-challenge/`, tuyệt đối không xuất hiện trong HTML hay bundle của `/`, `/explore/*`, `/create/*`.
- [ ] Mỗi game có hướng dẫn ngắn 10–20 giây, hỗ trợ touch và keyboard, phản hồi tức thì, màn hình tổng kết và nút chơi lại.
- [ ] Điểm và tiến trình lưu cục bộ trong `localStorage`, không yêu cầu đăng nhập.
- [ ] `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`, `pnpm build` pass và các route `/play/*` trả `HTTP 200`.

## 6. Test Plan

- `@toan1/game-engine`: kiểm thử vòng đời phiên chơi, tính điểm (có gợi ý vs không gợi ý), độ chính xác, và `saveGameRun`/`readGameProgress`/`clearGameProgress` (kể cả khi `localStorage` bị chặn).
- `@toan1/web`: `play-games.test.ts` kiểm thử logic chấm điểm của cả 3 game (5 màn hình học tọa độ trúng/trượt, chọn câu hỏi Daily Quest ổn định theo ngày).
- Kiểm tra output `apps/web/dist/` để xác nhận tách chunk Phaser (`phaser-*.js`) khỏi `index.html`.

## 7. Rủi ro và phương án xử lý

| Rủi ro                                                  | Phương án xử lý                                                                                                                       |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Bundler kéo Phaser vào chung bundle chia sẻ             | Chỉ gọi `await import('phaser')` bên trong `mountPhaserGame` và chỉ gọi `mountPhaserGame` từ component lazy `GeometryChallenge.tsx`.  |
| Khởi tạo Phaser lỗi trên thiết bị hạn chế WebGL         | Cấu hình `type: Phaser.CANVAS` để chạy ổn định trên mọi canvas 2D mà không phụ thuộc WebGL, kèm error UI fallback nếu mount thất bại. |
| Phím mũi tên làm cuộn trang khi chơi Geometry Challenge | Chỉ gọi `preventDefault()` cho phím mũi tên khi game đang ở trạng thái `playing` và focus không nằm trong ô nhập liệu.                |
