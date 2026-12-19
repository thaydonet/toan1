import { describe, expect, it } from 'vitest';
import { createSeededRng } from './edu-games-engine.js';
import {
  checkMathMatchBoard,
  checkMathMatchCrossBoard,
  countMathMatchSolutions,
  evaluateMathMatch,
  generateMathMatchCrossPuzzle,
  generateMathMatchPuzzle,
  type MathMatchCrossPuzzle,
  type MathMatchOp,
  type MathMatchPuzzle,
} from './math-match-engine.js';

function verifyCrossPuzzle(puzzle: MathMatchCrossPuzzle) {
  expect(puzzle.size).toBe(7);
  expect(puzzle.cells).toHaveLength(7);
  expect(puzzle.blanks).toHaveLength(6);
  expect(puzzle.tiles).toHaveLength(6);
  expect([...puzzle.tiles].map((tile) => tile.value).sort((a, b) => a - b)).toEqual(
    [...puzzle.blanks].map((blank) => blank.value).sort((a, b) => a - b),
  );

  for (const blank of puzzle.blanks) {
    const cell = puzzle.cells[blank.row]?.[blank.col];
    expect(cell?.kind).toBe('blank');
    if (cell?.kind === 'blank') {
      expect(cell.blankId).toBe(blank.id);
      expect(cell.color).toBe(blank.color);
    }
    expect(
      puzzle.tiles.some((tile) => tile.value === blank.value && tile.color === blank.color),
    ).toBe(true);
  }

  const tokenAt = (r: number, c: number): string => {
    const cell = puzzle.cells[r]![c]!;
    if (cell.kind === 'fixed') return cell.text;
    if (cell.kind === 'blank') return String(puzzle.blanks[cell.blankId]!.value);
    return '';
  };

  const equations: Array<Array<{ r: number; c: number }>> = [];
  const scan = (coords: Array<{ r: number; c: number }>) => {
    let run: Array<{ r: number; c: number }> = [];
    const flush = () => {
      if (run.length > 0) {
        const tokens = run.map(({ r, c }) => tokenAt(r, c));
        const eqIndex = tokens.indexOf('=');
        if (eqIndex > 0 && eqIndex < tokens.length - 1) equations.push(run);
      }
      run = [];
    };
    for (const coord of coords) {
      if (puzzle.cells[coord.r]![coord.c]!.kind === 'empty') flush();
      else run.push(coord);
    }
    flush();
  };

  for (let r = 0; r < 7; r += 1) {
    scan(Array.from({ length: 7 }, (_, c) => ({ r, c })));
  }
  for (let c = 0; c < 7; c += 1) {
    scan(Array.from({ length: 7 }, (_, r) => ({ r, c })));
  }

  expect(equations).toHaveLength(6);
  for (const run of equations) {
    const tokens = run.map(({ r, c }) => tokenAt(r, c));
    const eqIndex = tokens.indexOf('=');
    expect(eqIndex).toBeGreaterThan(0);
    const left = tokens.slice(0, eqIndex);
    const right = tokens.slice(eqIndex + 1);
    expect(right).toHaveLength(1);
    const expected = Number(right[0]);
    let actual: number | null = null;
    if (left.length === 3) {
      actual = evaluateMathMatch(Number(left[0]), left[1] as MathMatchOp, Number(left[2]), '+', 0);
    } else if (left.length === 5) {
      actual = evaluateMathMatch(
        Number(left[0]),
        left[1] as MathMatchOp,
        Number(left[2]),
        left[3] as MathMatchOp,
        Number(left[4]),
      );
    }
    expect(actual).toBe(expected);
  }
}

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

  it('generates a solvable 7×7 cross-math board for every level', () => {
    for (const level of [1, 2, 3]) {
      for (let i = 0; i < 5; i += 1) {
        const puzzle = generateMathMatchCrossPuzzle(level, createSeededRng(`cross-${level}-${i}`));
        verifyCrossPuzzle(puzzle);
      }
    }
  });

  it('reshuffles numbers and row/column layout between new cross-math games', () => {
    const layouts = new Set<string>();
    const signatures = new Set<string>();

    for (let i = 0; i < 24; i += 1) {
      const puzzle = generateMathMatchCrossPuzzle(1, createSeededRng(`cross-layout-${i}`));
      verifyCrossPuzzle(puzzle);

      const verticalCols = puzzle.blanks
        .filter((blank) => blank.row === 6 && blank.col !== 6)
        .map((blank) => blank.col)
        .sort()
        .join(',');
      const shortRow = [0, 2, 4].find((r) => puzzle.cells[r]?.[1]?.kind === 'empty') ?? -1;
      layouts.add(`${verticalCols}:${shortRow}`);
      signatures.add(JSON.stringify(puzzle.cells));
    }

    expect(signatures.size).toBeGreaterThan(1);
    expect(layouts.size).toBeGreaterThan(1);
  });

  it('checks the six blank cells of a cross-math board', () => {
    const puzzle = generateMathMatchCrossPuzzle(2, createSeededRng('cross-check'));
    const emptyBoard = Array.from({ length: 7 }, () =>
      Array.from({ length: 7 }, () => null as number | null),
    );

    const emptyCheck = checkMathMatchCrossBoard(emptyBoard, puzzle);
    expect(emptyCheck.solved).toBe(false);
    expect(emptyCheck.empty).toHaveLength(6);
    expect(emptyCheck.correct).toHaveLength(0);

    const solvedBoard = emptyBoard.map((row) => [...row]);
    for (const blank of puzzle.blanks) {
      solvedBoard[blank.row]![blank.col] = blank.value;
    }
    const solvedCheck = checkMathMatchCrossBoard(solvedBoard, puzzle);
    expect(solvedCheck.solved).toBe(true);
    expect(solvedCheck.correct).toHaveLength(6);

    const brokenBoard = solvedBoard.map((row) => [...row]);
    const first = puzzle.blanks[0]!;
    brokenBoard[first.row]![first.col] = first.value + 1;
    const brokenCheck = checkMathMatchCrossBoard(brokenBoard, puzzle);
    expect(brokenCheck.solved).toBe(false);
    expect(brokenCheck.wrong).toEqual([[first.row, first.col]]);
  });
});
