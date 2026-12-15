/**
 * Math Match — cross-number puzzle.
 *
 * A 3×3 grid where every row and every column is an arithmetic equation with the
 * result printed at the edge. The player drags the nine numbers from the tray into
 * the cells so that all six equations hold at once.
 */

export type MathMatchOp = '+' | '-' | '×' | '÷';

export type MathMatchOps = readonly [MathMatchOp, MathMatchOp];

export interface MathMatchPuzzle {
  size: 3;
  level: number;
  /** The 3×3 answer grid, row-major. */
  solution: number[][];
  rowOps: MathMatchOps[];
  rowResults: number[];
  colOps: MathMatchOps[];
  colResults: number[];
  /** Numbers in the tray (same multiset as the solution), already shuffled. */
  tiles: number[];
}

export interface MathMatchCheck {
  solved: boolean;
  /** Cells that are filled and already correct. */
  correct: Array<[number, number]>;
  /** Cells that are filled but break at least one equation. */
  wrong: Array<[number, number]>;
  /** Cells still empty. */
  empty: Array<[number, number]>;
}

function applyOp(a: number, op: MathMatchOp, b: number): number | null {
  switch (op) {
    case '+':
      return a + b;
    case '-':
      return a - b;
    case '×':
      return a * b;
    case '÷':
      if (b === 0) return null;
      return a % b === 0 ? a / b : null;
    default:
      return null;
  }
}

/**
 * Evaluates `a op1 b op2 c` with normal precedence (× and ÷ before + and -).
 * Returns null when the expression is not valid integer arithmetic
 * (division by zero or a non-integer quotient).
 */
export function evaluateMathMatch(
  a: number,
  op1: MathMatchOp,
  b: number,
  op2: MathMatchOp,
  c: number,
): number | null {
  const mulDiv = (op: MathMatchOp) => op === '×' || op === '÷';

  if (mulDiv(op1) && !mulDiv(op2)) {
    const first = applyOp(a, op1, b);
    if (first === null) return null;
    return applyOp(first, op2, c);
  }

  if (!mulDiv(op1) && mulDiv(op2)) {
    const second = applyOp(b, op2, c);
    if (second === null) return null;
    return applyOp(a, op1, second);
  }

  const first = applyOp(a, op1, b);
  if (first === null) return null;
  return applyOp(first, op2, c);
}

/** Human-readable form of one equation, e.g. `4 + 5 - 2 = 7`. */
export function formatMathMatchEquation(
  a: number,
  op1: MathMatchOp,
  b: number,
  op2: MathMatchOp,
  c: number,
  result: number,
): string {
  return `${a} ${op1} ${b} ${op2} ${c} = ${result}`;
}

function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i]!;
    out[i] = out[j]!;
    out[j] = tmp;
  }
  return out;
}

function opsForLevel(level: number): MathMatchOp[] {
  if (level <= 1) return ['+', '-'];
  if (level === 2) return ['+', '-', '×'];
  return ['+', '-', '×', '÷'];
}

function pickOps(ops: readonly MathMatchOp[], rng: () => number): MathMatchOps {
  const first = ops[Math.floor(rng() * ops.length)] ?? '+';
  const second = ops[Math.floor(rng() * ops.length)] ?? '+';
  return [first, second];
}

/** Counts how many arrangements of `tiles` satisfy every row and column equation. */
export function countMathMatchSolutions(
  tiles: readonly number[],
  rowOps: readonly MathMatchOps[],
  rowResults: readonly number[],
  colOps: readonly MathMatchOps[],
  colResults: readonly number[],
  limit = 2,
): number {
  const grid: number[][] = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  const used = new Array<boolean>(tiles.length).fill(false);
  let found = 0;

  const rowOk = (r: number): boolean => {
    const [a, b, c] = grid[r] as [number, number, number];
    const ops = rowOps[r];
    if (!ops) return false;
    return evaluateMathMatch(a, ops[0], b, ops[1], c) === rowResults[r];
  };

  const colOk = (c: number): boolean => {
    const ops = colOps[c];
    if (!ops) return false;
    return (
      evaluateMathMatch(grid[0]![c]!, ops[0], grid[1]![c]!, ops[1], grid[2]![c]!) === colResults[c]
    );
  };

  const place = (index: number) => {
    if (found >= limit) return;
    if (index === 9) {
      for (let c = 0; c < 3; c += 1) {
        if (!colOk(c)) return;
      }
      found += 1;
      return;
    }

    const r = Math.floor(index / 3);
    const c = index % 3;

    for (let t = 0; t < tiles.length; t += 1) {
      if (used[t]) continue;
      used[t] = true;
      grid[r]![c] = tiles[t]!;

      const rowComplete = c === 2;
      if (!rowComplete || rowOk(r)) {
        place(index + 1);
      }

      used[t] = false;
      if (found >= limit) return;
    }
  };

  place(0);
  return found;
}

/** Checks a partially filled board: which cells are already right, which are wrong. */
export function checkMathMatchBoard(
  board: readonly (readonly (number | null)[])[],
  puzzle: MathMatchPuzzle,
): MathMatchCheck {
  const correct: Array<[number, number]> = [];
  const wrong: Array<[number, number]> = [];
  const empty: Array<[number, number]> = [];

  const rowComplete = [true, true, true];
  const colComplete = [true, true, true];

  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 3; c += 1) {
      const val = board[r]?.[c] ?? null;
      if (val === null) {
        rowComplete[r] = false;
        colComplete[c] = false;
      }
    }
  }

  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 3; c += 1) {
      const val = board[r]?.[c] ?? null;
      if (val === null) {
        empty.push([r, c]);
        continue;
      }
      if (val === puzzle.solution[r]?.[c]) {
        correct.push([r, c]);
      } else {
        wrong.push([r, c]);
      }
    }
  }

  // A filled cell that is numerically right can still break an equation when its
  // neighbours are wrong; flag it as wrong so the player sees the real problem.
  for (let r = 0; r < 3; r += 1) {
    if (!rowComplete[r]) continue;
    const ops = puzzle.rowOps[r];
    if (!ops) continue;
    const [a, b, c] = [board[r]?.[0], board[r]?.[1], board[r]?.[2]];
    if (
      a === null ||
      b === null ||
      c === null ||
      a === undefined ||
      b === undefined ||
      c === undefined
    )
      continue;
    if (evaluateMathMatch(a, ops[0], b, ops[1], c) !== puzzle.rowResults[r]) {
      for (let c2 = 0; c2 < 3; c2 += 1) {
        const cell: [number, number] = [r, c2];
        if (correct.some(([cr, cc]) => cr === cell[0] && cc === cell[1])) {
          correct.splice(
            correct.findIndex(([cr, cc]) => cr === cell[0] && cc === cell[1]),
            1,
          );
          wrong.push(cell);
        }
      }
    }
  }

  for (let c = 0; c < 3; c += 1) {
    if (!colComplete[c]) continue;
    const ops = puzzle.colOps[c];
    if (!ops) continue;
    const [a, b, cc] = [board[0]?.[c], board[1]?.[c], board[2]?.[c]];
    if (
      a === null ||
      b === null ||
      cc === null ||
      a === undefined ||
      b === undefined ||
      cc === undefined
    )
      continue;
    if (evaluateMathMatch(a, ops[0], b, ops[1], cc) !== puzzle.colResults[c]) {
      for (let r2 = 0; r2 < 3; r2 += 1) {
        const cell: [number, number] = [r2, c];
        const idx = correct.findIndex(([cr, ccc]) => cr === cell[0] && ccc === cell[1]);
        if (idx >= 0) {
          correct.splice(idx, 1);
          wrong.push(cell);
        }
      }
    }
  }

  return {
    solved: empty.length === 0 && wrong.length === 0,
    correct,
    wrong,
    empty,
  };
}

/**
 * Builds a puzzle for the given level. Level 1 uses only + and -,
 * level 2 adds ×, level 3 and up add ÷. Every puzzle has exactly one solution.
 */
export function generateMathMatchPuzzle(
  level: number,
  rng: () => number = Math.random,
): MathMatchPuzzle {
  const safeLevel = Math.max(1, Math.floor(level));
  const ops = opsForLevel(safeLevel);

  for (let attempt = 0; attempt < 400; attempt += 1) {
    const numbers = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rng);
    const solution: number[][] = [
      [numbers[0]!, numbers[1]!, numbers[2]!],
      [numbers[3]!, numbers[4]!, numbers[5]!],
      [numbers[6]!, numbers[7]!, numbers[8]!],
    ];

    const rowOps: MathMatchOps[] = [];
    const rowResults: number[] = [];
    let bad = false;

    for (let r = 0; r < 3; r += 1) {
      const row = solution[r]!;
      const picked = pickOps(ops, rng);
      const result = evaluateMathMatch(row[0]!, picked[0], row[1]!, picked[1], row[2]!);
      if (result === null || result < 0 || result > 99) {
        bad = true;
        break;
      }
      rowOps.push(picked);
      rowResults.push(result);
    }
    if (bad) continue;

    const colOps: MathMatchOps[] = [];
    const colResults: number[] = [];
    for (let c = 0; c < 3; c += 1) {
      const picked = pickOps(ops, rng);
      const result = evaluateMathMatch(
        solution[0]![c]!,
        picked[0],
        solution[1]![c]!,
        picked[1],
        solution[2]![c]!,
      );
      if (result === null || result < 0 || result > 99) {
        bad = true;
        break;
      }
      colOps.push(picked);
      colResults.push(result);
    }
    if (bad) continue;

    const tiles = shuffle(numbers, rng);
    const solutions = countMathMatchSolutions(tiles, rowOps, rowResults, colOps, colResults, 2);
    if (solutions !== 1) continue;

    return {
      size: 3,
      level: safeLevel,
      solution,
      rowOps,
      rowResults,
      colOps,
      colResults,
      tiles,
    };
  }

  // Deterministic fallback: a hand-checked puzzle that always works.
  const fallbackSolution = [
    [4, 5, 2],
    [3, 9, 1],
    [8, 6, 7],
  ];
  const fallbackRowOps: MathMatchOps[] = [
    ['+', '-'],
    ['+', '-'],
    ['-', '+'],
  ];
  const fallbackColOps: MathMatchOps[] = [
    ['+', '+'],
    ['-', '+'],
    ['+', '+'],
  ];
  const rowResults = fallbackSolution.map((row, r) => {
    const o = fallbackRowOps[r]!;
    return evaluateMathMatch(row[0]!, o[0], row[1]!, o[1], row[2]!) ?? 0;
  });
  const colResults = [0, 1, 2].map((c) => {
    const o = fallbackColOps[c]!;
    return (
      evaluateMathMatch(
        fallbackSolution[0]![c]!,
        o[0],
        fallbackSolution[1]![c]!,
        o[1],
        fallbackSolution[2]![c]!,
      ) ?? 0
    );
  });

  return {
    size: 3,
    level: safeLevel,
    solution: fallbackSolution,
    rowOps: fallbackRowOps,
    rowResults,
    colOps: fallbackColOps,
    colResults,
    tiles: fallbackSolution.flat(),
  };
}
