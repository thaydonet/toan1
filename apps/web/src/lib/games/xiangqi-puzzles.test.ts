import { describe, expect, it } from 'vitest';
import {
  applyXiangqiMove,
  getAllLegalXiangqiMoves,
  getXiangqiStatus,
  type XiangqiBoard,
  type XiangqiPieceType,
} from './xiangqi-engine.js';
import { XIANGQI_PUZZLES, XIANGQI_PUZZLE_TIERS } from './xiangqi-puzzles.js';

const FEN_PIECE: Record<XiangqiPieceType, string> = {
  K: 'k',
  A: 'a',
  E: 'b',
  H: 'n',
  R: 'r',
  C: 'c',
  P: 'p',
};

function boardToFenRows(board: XiangqiBoard): string {
  return board
    .map((row) => {
      let out = '';
      let empty = 0;
      for (const cell of row) {
        if (!cell) {
          empty += 1;
          continue;
        }
        if (empty > 0) {
          out += String(empty);
          empty = 0;
        }
        const letter = FEN_PIECE[cell.type];
        out += cell.color === 'r' ? letter.toUpperCase() : letter;
      }
      if (empty > 0) out += String(empty);
      return out;
    })
    .join('/');
}

function hasFacingRooks(board: XiangqiBoard): boolean {
  const rooks: { r: number; c: number; color: string }[] = [];
  for (let r = 0; r < board.length; r += 1) {
    for (let c = 0; c < 9; c += 1) {
      const piece = board[r]?.[c];
      if (piece?.type === 'R') rooks.push({ r, c, color: piece.color });
    }
  }

  for (let i = 0; i < rooks.length; i += 1) {
    for (let j = i + 1; j < rooks.length; j += 1) {
      const a = rooks[i]!;
      const b = rooks[j]!;
      if (a.color === b.color) continue;

      if (a.r === b.r) {
        const from = Math.min(a.c, b.c) + 1;
        const to = Math.max(a.c, b.c);
        let clear = true;
        for (let c = from; c < to; c += 1) {
          if (board[a.r]?.[c]) clear = false;
        }
        if (clear) return true;
      }

      if (a.c === b.c) {
        const from = Math.min(a.r, b.r) + 1;
        const to = Math.max(a.r, b.r);
        let clear = true;
        for (let r = from; r < to; r += 1) {
          if (board[r]?.[a.c]) clear = false;
        }
        if (clear) return true;
      }
    }
  }
  return false;
}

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

    expect(
      XIANGQI_PUZZLES.slice(0, 3).every((puzzle) => puzzle.mateIn >= 1 && puzzle.mateIn <= 3),
    ).toBe(true);
    expect(XIANGQI_PUZZLES.slice(3, 6).every((puzzle) => puzzle.mateIn === 10)).toBe(true);
    expect(XIANGQI_PUZZLES.slice(6).every((puzzle) => puzzle.mateIn >= 20)).toBe(true);
  });

  it('never places opposing rooks facing each other on an open line', () => {
    for (const puzzle of XIANGQI_PUZZLES) {
      expect(hasFacingRooks(puzzle.board), puzzle.id).toBe(false);
    }
  });

  it('reproduces the four classic Jianghu endgames with the correct pieces', () => {
    const expected: Record<string, string> = {
      'that-tinh-tu-hoi': '4rk3/3P5/4bP3/9/9/9/8P/1p2p2C1/3p1p3/4K1RR1',
      'da-ma-thao-dien': '2bak4/4a4/4b4/9/6NRR/2B6/1rP1P4/3pB4/4p4/3K5',
      'khau-dan-hang-long': '3ak4/4a4/4b4/9/2p6/5R2P/9/9/4p1p2/5K2R',
      'thien-ly-doc-hanh': '4k4/9/3aP3b/p8/9/6n2/2P3p2/4R4/3p1p3/4K4',
    };

    for (const [id, fen] of Object.entries(expected)) {
      const puzzle = XIANGQI_PUZZLES.find((entry) => entry.id === id);
      expect(puzzle, id).toBeDefined();
      expect(puzzle?.tier).toBe('rat-kho');
      expect(puzzle?.objective).toBe('draw');
      expect(puzzle ? boardToFenRows(puzzle.board) : null).toBe(fen);
    }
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
