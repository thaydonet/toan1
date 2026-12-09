import { describe, expect, it } from 'vitest';
import { applyXiangqiMove, getAllLegalXiangqiMoves, getXiangqiStatus } from './xiangqi-engine.js';
import { XIANGQI_PUZZLES, XIANGQI_PUZZLE_TIERS } from './xiangqi-puzzles.js';

describe('xiangqi puzzle bank', () => {
  it('ships ten puzzles in three difficulty tiers', () => {
    expect(XIANGQI_PUZZLES).toHaveLength(10);

    const easy = XIANGQI_PUZZLES.filter((puzzle) => puzzle.tier === 'de');
    const hard = XIANGQI_PUZZLES.filter((puzzle) => puzzle.tier === 'kho');
    const veryHard = XIANGQI_PUZZLES.filter((puzzle) => puzzle.tier === 'rat-kho');

    expect(easy).toHaveLength(3);
    expect(hard).toHaveLength(3);
    expect(veryHard).toHaveLength(4);
    expect(XIANGQI_PUZZLE_TIERS.map((tier) => tier.id)).toEqual(['de', 'kho', 'rat-kho']);
  });

  it('orders stars from easy to hard and uses the requested move limits', () => {
    const stars = XIANGQI_PUZZLES.map((puzzle) => puzzle.stars);
    expect(stars).toEqual([...stars].sort((a, b) => a - b));

    expect(XIANGQI_PUZZLES.slice(0, 3).every((puzzle) => puzzle.mateIn === 1)).toBe(true);
    expect(XIANGQI_PUZZLES.slice(3, 6).every((puzzle) => puzzle.mateIn === 10)).toBe(true);
    expect(XIANGQI_PUZZLES.slice(6).every((puzzle) => puzzle.mateIn >= 20)).toBe(true);
  });

  for (const puzzle of XIANGQI_PUZZLES) {
    it(`${puzzle.id} is a legal start with legal moves`, () => {
      const state = { board: puzzle.board, turn: puzzle.side, moveCount: 1 };
      const start = getXiangqiStatus(state);
      expect(start === 'playing' || start === 'check').toBe(true);
      expect(getAllLegalXiangqiMoves(state).length).toBeGreaterThan(0);
    });
  }

  for (const puzzle of XIANGQI_PUZZLES.filter((entry) => entry.tier === 'de')) {
    it(`${puzzle.id} has a mate-in-one`, () => {
      const state = { board: puzzle.board, turn: puzzle.side, moveCount: 1 };
      const mates = getAllLegalXiangqiMoves(state).filter((move) => {
        const status = getXiangqiStatus(applyXiangqiMove(state, move));
        return status === 'checkmate' || status === 'stalemate';
      });
      expect(mates.length).toBeGreaterThan(0);
    });
  }
});
