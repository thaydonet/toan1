import { describe, expect, it } from 'vitest';
import type { XiangqiPieceType } from './xiangqi-engine.js';
import {
  UPSIDE_DOWN_MAX_CAPTURELESS_PLIES,
  UPSIDE_DOWN_POOL,
  chooseUpsideDownAiMove,
  countHiddenPieces,
  createUpsideDownLayout,
  getUpsideDownLegalMoves,
  getUpsideDownOutcome,
  isHiddenMoveForbidden,
  playHiddenMove,
  type UpsideDownLayout,
} from './xiangqi-upside-down.js';

function seededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

/** Bàn cờ trống với hai Tướng đặt an toàn, dùng cho các test luật. */
function emptyDuelLayout(): UpsideDownLayout {
  const layout = createUpsideDownLayout(seededRng(1));
  for (let r = 0; r < 10; r += 1) {
    for (let c = 0; c < 9; c += 1) {
      layout.state.board[r]![c] = null;
      layout.truth[r]![c] = null;
      layout.revealed[r]![c] = false;
    }
  }

  layout.state.board[0]![4] = { color: 'b', type: 'K' };
  layout.truth[0]![4] = 'K';
  layout.revealed[0]![4] = true;
  layout.state.board[9]![3] = { color: 'r', type: 'K' };
  layout.truth[9]![3] = 'K';
  layout.revealed[9]![3] = true;
  layout.state.turn = 'r';
  layout.state.moveCount = 1;
  layout.rules = {
    capturelessPlies: 0,
    checkStreak: { r: 0, b: 0 },
    captureStreak: { r: 0, b: 0 },
  };
  return layout;
}

/** Thêm một quân Xe đỏ đã lộ mặt ở (5,0). */
function withRedRook(layout: UpsideDownLayout): UpsideDownLayout {
  layout.state.board[5]![0] = { color: 'r', type: 'R' };
  layout.truth[5]![0] = 'R';
  layout.revealed[5]![0] = true;
  return layout;
}

const CHECKING_MOVE = { from: { r: 5, c: 0 }, to: { r: 0, c: 0 } } as const;
const QUIET_MOVE = { from: { r: 5, c: 0 }, to: { r: 5, c: 1 } } as const;

describe('xiangqi upside-down layout', () => {
  it('keeps kings face-up and hides 15 shuffled pieces per side', () => {
    const layout = createUpsideDownLayout(seededRng(7));

    expect(countHiddenPieces(layout)).toBe(30);

    for (const color of ['b', 'r'] as const) {
      const homeRow = color === 'b' ? 0 : 9;
      expect(layout.state.board[homeRow]![4]).toEqual({ color, type: 'K' });
      expect(layout.truth[homeRow]![4]).toBe('K');
      expect(layout.revealed[homeRow]![4]).toBe(true);

      const truths: XiangqiPieceType[] = [];
      for (let r = 0; r < 10; r += 1) {
        for (let c = 0; c < 9; c += 1) {
          const piece = layout.state.board[r]?.[c];
          if (!piece || piece.color !== color) continue;
          const truth = layout.truth[r]?.[c];
          expect(truth).not.toBeNull();
          truths.push(truth!);
        }
      }

      expect(truths).toHaveLength(16);
      expect([...truths].sort()).toEqual(['K', ...UPSIDE_DOWN_POOL].sort());
    }

    // Quân úp vẫn nằm ở ô xuất phát, nhưng loại hiệu dụng là loại của ô đó.
    expect(layout.state.board[7]![1]).toEqual({ color: 'r', type: 'C' });
    expect(layout.revealed[7]![1]).toBe(false);
    expect(layout.revealed[6]![0]).toBe(false);
  });

  it('reveals an upside-down piece after its first move and keeps its true type', () => {
    const layout = createUpsideDownLayout(seededRng(11));
    const from = { r: 6, c: 0 };
    const truthType = layout.truth[from.r]![from.c]!;

    const result = playHiddenMove(layout, { from, to: { r: 5, c: 0 } });

    expect(result.wasHidden).toBe(true);
    expect(result.revealedType).toBe(truthType);
    expect(result.layout.state.board[5]![0]!.type).toBe(truthType);
    expect(result.layout.revealed[5]![0]).toBe(true);
    expect(result.layout.truth[5]![0]).toBe(truthType);
    expect(result.layout.truth[6]![0]).toBeNull();
    expect(result.layout.state.turn).toBe('b');
  });

  it('shows the true identity of a captured hidden piece', () => {
    const layout = createUpsideDownLayout(seededRng(3));
    layout.state.board[5]![0] = { color: 'b', type: 'R' };
    layout.truth[5]![0] = 'H';
    layout.revealed[5]![0] = false;
    layout.state.board[5]![1] = { color: 'r', type: 'R' };
    layout.truth[5]![1] = 'R';
    layout.revealed[5]![1] = false;

    const result = playHiddenMove(layout, { from: { r: 5, c: 1 }, to: { r: 5, c: 0 } });

    expect(result.captured).toEqual({ color: 'b', type: 'H' });
    expect(result.layout.state.board[5]![1]).toBeNull();
    expect(result.layout.state.board[5]![0]).toEqual({ color: 'r', type: 'R' });
  });

  it('counts captureless plies and resets the counter after a capture', () => {
    const quiet = withRedRook(emptyDuelLayout());
    quiet.rules.capturelessPlies = 4;
    const quietResult = playHiddenMove(quiet, QUIET_MOVE);
    expect(quietResult.captured).toBeNull();
    expect(quietResult.layout.rules.capturelessPlies).toBe(5);

    const capturing = withRedRook(emptyDuelLayout());
    capturing.rules.capturelessPlies = 4;
    capturing.state.board[5]![1] = { color: 'b', type: 'P' };
    capturing.truth[5]![1] = 'P';
    capturing.revealed[5]![1] = true;
    const captureResult = playHiddenMove(capturing, QUIET_MOVE);
    expect(captureResult.captured).toEqual({ color: 'b', type: 'P' });
    expect(captureResult.layout.rules.capturelessPlies).toBe(0);
  });

  it('forbids the tenth consecutive check but allows the ninth', () => {
    const layout = withRedRook(emptyDuelLayout());
    layout.rules.checkStreak.r = 9;
    expect(isHiddenMoveForbidden(layout, QUIET_MOVE)).toBe(false);
    expect(isHiddenMoveForbidden(layout, CHECKING_MOVE)).toBe(true);

    const ninth = withRedRook(emptyDuelLayout());
    ninth.rules.checkStreak.r = 8;
    expect(isHiddenMoveForbidden(ninth, CHECKING_MOVE)).toBe(false);

    const checked = playHiddenMove(ninth, CHECKING_MOVE);
    expect(checked.gaveCheck).toBe(true);
    expect(checked.layout.rules.checkStreak.r).toBe(9);

    const quiet = playHiddenMove(layout, QUIET_MOVE);
    expect(quiet.gaveCheck).toBe(false);
    expect(quiet.layout.rules.checkStreak.r).toBe(0);
  });

  it('judges check from the revealed true type, not the nominal slot type', () => {
    // Quân úp ở ô Xe, đi như Xe sang (0,0), nhưng thật ra là Pháo: không có
    // quân chắn nên Pháo không chiếu Tướng.
    const cannon = withRedRook(emptyDuelLayout());
    cannon.revealed[5]![0] = false;
    cannon.truth[5]![0] = 'C';
    cannon.rules.checkStreak.r = 9;

    const result = playHiddenMove(cannon, CHECKING_MOVE);
    expect(result.revealedType).toBe('C');
    expect(result.gaveCheck).toBe(false);
    expect(isHiddenMoveForbidden(cannon, CHECKING_MOVE)).toBe(false);

    const rook = withRedRook(emptyDuelLayout());
    rook.rules.checkStreak.r = 9;
    expect(isHiddenMoveForbidden(rook, CHECKING_MOVE)).toBe(true);
  });

  it('declares a draw after 120 captureless plies', () => {
    const layout = withRedRook(emptyDuelLayout());
    layout.rules.capturelessPlies = UPSIDE_DOWN_MAX_CAPTURELESS_PLIES - 1;
    expect(getUpsideDownOutcome(layout)).toEqual({ kind: 'playing' });

    layout.rules.capturelessPlies = UPSIDE_DOWN_MAX_CAPTURELESS_PLIES;
    expect(getUpsideDownOutcome(layout)).toEqual({ kind: 'draw', reason: 'captureless' });
  });

  it('restricts a hidden advisor first move to the palace square above the general', () => {
    const layout = emptyDuelLayout();
    layout.state.board[9]![5] = { color: 'r', type: 'A' };
    layout.truth[9]![5] = 'R';
    layout.revealed[9]![5] = false;
    // Quân đối phương nằm ở ô chéo ra ngoài: Sĩ úp nước đầu không được bắt.
    layout.state.board[8]![6] = { color: 'b', type: 'P' };
    layout.truth[8]![6] = 'P';
    layout.revealed[8]![6] = true;

    const moves = getUpsideDownLegalMoves(layout, 9, 5);
    expect(moves).toEqual([{ from: { r: 9, c: 5 }, to: { r: 8, c: 4 } }]);

    const black = emptyDuelLayout();
    black.state.turn = 'b';
    black.state.board[0]![3] = { color: 'b', type: 'A' };
    black.truth[0]![3] = 'A';
    black.revealed[0]![3] = false;
    expect(getUpsideDownLegalMoves(black, 0, 3)).toEqual([
      { from: { r: 0, c: 3 }, to: { r: 1, c: 4 } },
    ]);

    // Sau khi lật mặt thành Sĩ thật, Sĩ chiến vẫn được đi 4 hướng như cũ.
    const revealed = emptyDuelLayout();
    revealed.state.board[5]![4] = { color: 'r', type: 'A' };
    revealed.truth[5]![4] = 'A';
    revealed.revealed[5]![4] = true;
    expect(getUpsideDownLegalMoves(revealed, 5, 4)).toHaveLength(4);
  });

  it('tracks consecutive captures per side and resets them after a quiet move', () => {
    const capturing = withRedRook(emptyDuelLayout());
    capturing.state.board[5]![1] = { color: 'b', type: 'P' };
    capturing.truth[5]![1] = 'P';
    capturing.revealed[5]![1] = true;
    capturing.rules.captureStreak.r = 2;
    const captured = playHiddenMove(capturing, QUIET_MOVE);
    expect(captured.captured).toEqual({ color: 'b', type: 'P' });
    expect(captured.layout.rules.captureStreak.r).toBe(3);
    expect(captured.layout.rules.captureStreak.b).toBe(0);

    const quiet = withRedRook(emptyDuelLayout());
    quiet.rules.captureStreak.r = 3;
    const quietResult = playHiddenMove(quiet, QUIET_MOVE);
    expect(quietResult.captured).toBeNull();
    expect(quietResult.layout.rules.captureStreak.r).toBe(0);
  });

  it('lets the AI choose a good non-checking move instead of a fourth consecutive check', () => {
    const layout = emptyDuelLayout();
    layout.state.turn = 'b';
    layout.state.board[5]![0] = { color: 'b', type: 'R' };
    layout.truth[5]![0] = 'R';
    layout.revealed[5]![0] = true;
    layout.rules.checkStreak.b = 3;

    const move = chooseUpsideDownAiMove(layout, 'medium', seededRng(5));
    expect(move).not.toBeNull();
    const result = playHiddenMove(layout, move!);
    expect(result.gaveCheck).toBe(false);
    expect(result.captured).toBeNull();
  });

  it('lets the AI choose a non-capturing move instead of a fourth consecutive capture', () => {
    const layout = emptyDuelLayout();
    layout.state.turn = 'b';
    layout.state.board[5]![0] = { color: 'b', type: 'R' };
    layout.truth[5]![0] = 'R';
    layout.revealed[5]![0] = true;
    layout.state.board[5]![2] = { color: 'r', type: 'P' };
    layout.truth[5]![2] = 'P';
    layout.revealed[5]![2] = true;
    layout.rules.captureStreak.b = 3;

    const move = chooseUpsideDownAiMove(layout, 'medium', seededRng(9));
    expect(move).not.toBeNull();
    expect(layout.state.board[move!.to.r]?.[move!.to.c] ?? null).toBeNull();
    expect(playHiddenMove(layout, move!).captured).toBeNull();
  });

  it('supports starting a new layout with the machine (black) to move first', () => {
    const layout = createUpsideDownLayout(seededRng(5), 'b');
    expect(layout.state.turn).toBe('b');
  });
});
