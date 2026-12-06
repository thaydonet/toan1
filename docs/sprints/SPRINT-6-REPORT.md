# SPRINT 6 REPORT — Play MVP

**Dự án:** TOAN1.COM — Interactive Mathematics Universe  
**Sprint:** 6  
**Trạng thái:** **DONE** (toàn bộ acceptance criteria đạt)  
**Ngày hoàn thành:** 2026-12-04

---

## 1. Đã hoàn thành

- **Package `@toan1/game-engine` (`packages/game-engine/`):**
  - `src/types.ts` & `src/session.ts`: vòng đời phiên chơi (`createGameSession`, `startGameSession`, `recordRoundAnswer`, `advanceRound`, `resetGameSession`, `computeAccuracy`).
  - `src/progress.ts`: lưu tiến trình và điểm cao nhất vào `localStorage` (`readGameProgress`, `saveGameRun`, `clearGameProgress`), không cần tài khoản, tự fallback khi thiếu storage.
  - `src/phaser-bootstrap.ts`: `mountPhaserGame` nạp động `await import('phaser')` (Phaser `4.2.1`, chế độ `Phaser.CANVAS` kèm `Scale.FIT`) chỉ khi game 2D được khởi chạy trên trình duyệt, kèm `destroy()` khi unmount.
- **3 trò chơi Play MVP (`apps/web/src/experiences/play/`):**
  1. **Logic Puzzle** (`/play/logic-puzzle/`): 5 câu đố suy luận tăng dần độ khó (React + `@toan1/game-engine`, không tải Phaser), hướng dẫn 10 giây, hỗ trợ chạm & phím tắt (`1–4`, `H`, `Enter`), không giới hạn thời gian ép buộc, lưu điểm cục bộ.
  2. **Geometry Challenge 2D** (`/play/geometry-challenge/`): 5 màn hình học tọa độ 2D trên canvas **Phaser 4** (trung điểm, đỉnh hình chữ nhật, đối xứng trục tung, tam giác vuông cân, Pytago 3-4-5); hỗ trợ chạm trực tiếp trên lưới Phaser, phím mũi tên + `Enter`, và D-pad cảm ứng trên điện thoại.
  3. **Daily Math Quest** (`/play/daily-challenge/`): nhiệm vụ 3 câu hỏi chọn lọc theo ngày UTC, có gợi ý, giải thích tức thì và liên kết trực tiếp từ `DailyChallengeCard` trên trang chủ.
- **Kiểm chứng tách bundle Phaser:**
  - Trong `apps/web/dist/_astro/`, `phaser.esm.nziFCPpN.js` (~1.37 MB) chỉ được nạp động từ `src.*.js` (`mountPhaserGame`) khi người dùng khởi chạy màn chơi tại `/play/geometry-challenge/`.
  - Kiểm tra `index.html`, `/explore/function-explorer/`, `/create/graph-studio/` và `/play/logic-puzzle/` đều xác nhận không nạp `phaser.esm`.

## 2. File đã tạo / cập nhật

- Tài liệu: `docs/sprints/SPRINT-6-PLAN.md`, `docs/sprints/SPRINT-6-REPORT.md`
- Package `@toan1/game-engine`:
  - `packages/game-engine/{package.json,tsconfig.json}`
  - `packages/game-engine/src/{index.ts,types.ts,session.ts,progress.ts,phaser-bootstrap.ts,index.test.ts}`
- Play MVP & Web:
  - `apps/web/package.json`, `pnpm-lock.yaml`, `apps/web/src/styles/components.css`, `apps/web/src/lib/catalog.ts`
  - `apps/web/src/components/home/DailyChallengeCard.tsx`
  - `apps/web/src/experiences/play/logic-puzzle/{manifest.ts,logic-puzzle-data.ts,LogicPuzzle.tsx}`
  - `apps/web/src/experiences/play/geometry-challenge/{manifest.ts,geometry-challenge-data.ts,GeometryChallenge.tsx}`
  - `apps/web/src/experiences/play/daily-challenge/{manifest.ts,daily-quest-data.ts,DailyChallengeGame.tsx}`
  - `apps/web/src/experiences/play/play-games.test.ts`
  - `apps/web/src/experiences/{registry.ts,registry.test.ts}`

## 3. Lệnh kiểm tra đã chạy và kết quả

- `pnpm install`: cài đặt `phaser@4.2.1` vào `@toan1/game-engine` và liên kết vào `@toan1/web` (exit code 0).
- `pnpm lint`: pass (exit code 0).
- `pnpm format:check`: pass (exit code 0).
- `pnpm typecheck`: pass trên 7 workspace projects (`apps/web`: 62 files, 0 errors, 0 warnings, 0 hints).
- `pnpm test`: pass **51/51 tests** toàn workspace:
  - `@toan1/game-engine`: 2 passed.
  - `@toan1/visualization`: 5 passed.
  - `@toan1/math-engine`: 17 passed.
  - `@toan1/experience-sdk`: 5 passed.
  - `@toan1/shared`: 2 passed.
  - `@toan1/api`: 2 passed.
  - `@toan1/web`: 18 passed (gồm 3 test mới trong `play-games.test.ts`).
- `pnpm build`: pass — xuất 16 trang tĩnh tại `apps/web/dist/`; xác nhận tách riêng chunk `phaser.esm` và không preload trên trang chủ.
- HTTP smoke check: `/play/`, `/play/logic-puzzle/`, `/play/geometry-challenge/`, `/play/daily-challenge/` đều trả `HTTP 200`.

## 4. Rủi ro & lưu ý

- `pnpm install` ghi nhận cảnh báo `phaser` có dependency metadata (không chặn build/chạy); có thể chạy `pnpm approve-builds` nếu cần về sau.
- Kiểm tra tương tác trực quan trên trình duyệt thực qua Chrome DevTools chưa chạy tự động do Chrome remote debugging chưa bật trong môi trường.

## 5. Hướng dẫn chạy thử

```bash
pnpm dev
```

Mở trình duyệt:

- `http://localhost:4321/play/`
- `http://localhost:4321/play/logic-puzzle/`
- `http://localhost:4321/play/geometry-challenge/`
- `http://localhost:4321/play/daily-challenge/`

## 6. Đề xuất sprint tiếp theo

Sau khi chủ dự án duyệt Sprint 6, thực hiện **Sprint 7 — Cloudflare Worker API & D1 Migrations**:

- Thiết lập schema D1 migrations (`experiences`, `challenges`, `attempts`, `projects`, `feedback`) theo Mục 5.2 của Master Spec.
- Xây dựng Worker API modular monolith với validation, rate limiting, payload size limits và các endpoint `/api/v1/health`, `/api/v1/experiences`, `/api/v1/challenges/today`, `/api/v1/challenges/:id/attempts`, `/api/v1/feedback` (chưa tạo authentication).
