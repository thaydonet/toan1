import { describe, expect, it } from 'vitest';
import type { XiangqiPieceType } from './xiangqi-engine.js';
import {
  UPSIDE_DOWN_POOL,
  countHiddenPieces,
  createUpsideDownLayout,
  playHiddenMove,
} from './xiangqi-upside-down.js';

function seededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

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
});
