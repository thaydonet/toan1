import { describe, expect, it } from 'vitest';
import { createSeededRng } from './edu-games-engine.js';
import {
  checkMathMatchBoard,
  countMathMatchSolutions,
  evaluateMathMatch,
  generateMathMatchPuzzle,
  type MathMatchPuzzle,
} from './math-match-engine.js';

describe('math match engine', () => {
  it('evaluates with normal precedence and rejects invalid division', () => {
    expect(evaluateMathMatch(2, '+', 3, '×', 4)).toBe(14);
    expect(evaluateMathMatch(4, '+', 5, '-', 2)).toBe(7);
    expect(evaluateMathMatch(8, '÷', 2, '+', 1)).toBe(5);
    expect(evaluateMathMatch(9, '-', 3, '÷', 0)).toBeNull();
    expect(evaluateMathMatch(7, '÷', 2, '+', 1)).toBeNull();
  });

  it('generates a puzzle whose solution satisfies every row and column, with a unique answer', () => {
    for (const level of [1, 2, 3]) {
      const puzzle = generateMathMatchPuzzle(level, createSeededRng(`mm-${level}`));

      expect(puzzle.tiles).toHaveLength(9);
      expect([...puzzle.tiles].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);

      for (let r = 0; r < 3; r += 1) {
        const ops = puzzle.rowOps[r]!;
        const [a, b, c] = puzzle.solution[r]!;
        expect(evaluateMathMatch(a!, ops[0], b!, ops[1], c!)).toBe(puzzle.rowResults[r]);
      }
      for (let c = 0; c < 3; c += 1) {
        const ops = puzzle.colOps[c]!;
        expect(
          evaluateMathMatch(
            puzzle.solution[0]![c]!,
            ops[0],
            puzzle.solution[1]![c]!,
            ops[1],
            puzzle.solution[2]![c]!,
          ),
        ).toBe(puzzle.colResults[c]);
      }

      expect(
        countMathMatchSolutions(
          puzzle.tiles,
          puzzle.rowOps,
          puzzle.rowResults,
          puzzle.colOps,
          puzzle.colResults,
          2,
        ),
      ).toBe(1);
    }
  });

  it('marks a full correct board as solved and flags wrong or empty cells', () => {
    const puzzle: MathMatchPuzzle = {
      size: 3,
      level: 1,
      solution: [
        [4, 5, 2],
        [3, 9, 1],
        [8, 6, 7],
      ],
      rowOps: [
        ['+', '-'],
        ['+', '-'],
        ['-', '+'],
      ],
      rowResults: [7, 11, 9],
      colOps: [
        ['+', '+'],
        ['-', '+'],
        ['+', '+'],
      ],
      colResults: [15, 2, 10],
      tiles: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    };

    const solved = checkMathMatchBoard(puzzle.solution, puzzle);
    expect(solved.solved).toBe(true);
    expect(solved.correct).toHaveLength(9);
    expect(solved.wrong).toHaveLength(0);

    const partial = [
      [4, 5, 2],
      [3, 9, 1],
      [8, null, null],
    ];
    const res = checkMathMatchBoard(partial, puzzle);
    expect(res.solved).toBe(false);
    expect(res.empty).toEqual([
      [2, 1],
      [2, 2],
    ]);

    const broken = [
      [4, 5, 2],
      [3, 9, 1],
      [8, 7, 6],
    ];
    const brokenRes = checkMathMatchBoard(broken, puzzle);
    expect(brokenRes.solved).toBe(false);
    expect(brokenRes.wrong.length).toBeGreaterThan(0);
  });
});
