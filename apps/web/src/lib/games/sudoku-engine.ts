export type SudokuDifficulty = 'easy' | 'medium' | 'hard';

export interface SudokuPuzzleData {
  puzzle: number[][];
  solution: number[][];
  difficulty: SudokuDifficulty;
  cluesCount: number;
}

const BASE_SOLVED_GRID: readonly (readonly number[])[] = [
  [1, 2, 3, 4, 5, 6, 7, 8, 9],
  [4, 5, 6, 7, 8, 9, 1, 2, 3],
  [7, 8, 9, 1, 2, 3, 4, 5, 6],
  [2, 3, 4, 5, 6, 7, 8, 9, 1],
  [5, 6, 7, 8, 9, 1, 2, 3, 4],
  [8, 9, 1, 2, 3, 4, 5, 6, 7],
  [3, 4, 5, 6, 7, 8, 9, 1, 2],
  [6, 7, 8, 9, 1, 2, 3, 4, 5],
  [9, 1, 2, 3, 4, 5, 6, 7, 8],
];

const CLUES_BY_DIFFICULTY: Record<SudokuDifficulty, number> = {
  easy: 38,
  medium: 31,
  hard: 25,
};

function shuffleArray<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const a = arr[i];
    const b = arr[j];
    if (a !== undefined && b !== undefined) {
      arr[i] = b;
      arr[j] = a;
    }
  }
  return arr;
}

export function generateSudoku(
  difficulty: SudokuDifficulty,
  rng: () => number = Math.random,
): SudokuPuzzleData {
  const digits = shuffleArray([1, 2, 3, 4, 5, 6, 7, 8, 9], rng);
  const bandOrder = shuffleArray([0, 1, 2], rng);
  const stackOrder = shuffleArray([0, 1, 2], rng);

  const rowOrder: number[] = [];
  for (const band of bandOrder) {
    for (const offset of shuffleArray([0, 1, 2], rng)) {
      rowOrder.push(band * 3 + offset);
    }
  }

  const colOrder: number[] = [];
  for (const stack of stackOrder) {
    for (const offset of shuffleArray([0, 1, 2], rng)) {
      colOrder.push(stack * 3 + offset);
    }
  }

  const solution: number[][] = rowOrder.map((rIdx) =>
    colOrder.map((cIdx) => {
      const baseVal = BASE_SOLVED_GRID[rIdx]?.[cIdx] ?? 1;
      return digits[baseVal - 1] ?? baseVal;
    }),
  );

  const puzzle = solution.map((row) => [...row]);
  const allCells: number[] = [];
  for (let i = 0; i < 81; i += 1) allCells.push(i);
  const removeOrder = shuffleArray(allCells, rng);
  const targetClues = CLUES_BY_DIFFICULTY[difficulty];
  const cellsToRemove = 81 - targetClues;

  for (let i = 0; i < cellsToRemove; i += 1) {
    const cellIndex = removeOrder[i];
    if (cellIndex === undefined) break;
    const r = Math.floor(cellIndex / 9);
    const c = cellIndex % 9;
    const row = puzzle[r];
    if (row) row[c] = 0;
  }

  return {
    puzzle,
    solution,
    difficulty,
    cluesCount: targetClues,
  };
}

export function findSudokuConflicts(grid: readonly (readonly number[])[]): Set<string> {
  const conflicts = new Set<string>();

  // Rows
  for (let r = 0; r < 9; r += 1) {
    const seen = new Map<number, number[]>();
    for (let c = 0; c < 9; c += 1) {
      const val = grid[r]?.[c] ?? 0;
      if (val < 1 || val > 9) continue;
      const list = seen.get(val) ?? [];
      list.push(c);
      seen.set(val, list);
    }
    for (const cols of seen.values()) {
      if (cols.length > 1) {
        for (const c of cols) conflicts.add(`${r},${c}`);
      }
    }
  }

  // Columns
  for (let c = 0; c < 9; c += 1) {
    const seen = new Map<number, number[]>();
    for (let r = 0; r < 9; r += 1) {
      const val = grid[r]?.[c] ?? 0;
      if (val < 1 || val > 9) continue;
      const list = seen.get(val) ?? [];
      list.push(r);
      seen.set(val, list);
    }
    for (const rows of seen.values()) {
      if (rows.length > 1) {
        for (const r of rows) conflicts.add(`${r},${c}`);
      }
    }
  }

  // 3x3 Boxes
  for (let boxR = 0; boxR < 3; boxR += 1) {
    for (let boxC = 0; boxC < 3; boxC += 1) {
      const seen = new Map<number, string[]>();
      for (let dr = 0; dr < 3; dr += 1) {
        for (let dc = 0; dc < 3; dc += 1) {
          const r = boxR * 3 + dr;
          const c = boxC * 3 + dc;
          const val = grid[r]?.[c] ?? 0;
          if (val < 1 || val > 9) continue;
          const list = seen.get(val) ?? [];
          list.push(`${r},${c}`);
          seen.set(val, list);
        }
      }
      for (const keys of seen.values()) {
        if (keys.length > 1) {
          for (const key of keys) conflicts.add(key);
        }
      }
    }
  }

  return conflicts;
}

export function isSudokuSolved(grid: readonly (readonly number[])[]): boolean {
  if (grid.length !== 9) return false;
  for (let r = 0; r < 9; r += 1) {
    const row = grid[r];
    if (!row || row.length !== 9) return false;
    for (let c = 0; c < 9; c += 1) {
      const val = row[c] ?? 0;
      if (val < 1 || val > 9) return false;
    }
  }
  return findSudokuConflicts(grid).size === 0;
}

export function getSudokuHint(
  grid: readonly (readonly number[])[],
  solution: readonly (readonly number[])[],
): { r: number; c: number; value: number } | null {
  for (let r = 0; r < 9; r += 1) {
    for (let c = 0; c < 9; c += 1) {
      const current = grid[r]?.[c] ?? 0;
      const expected = solution[r]?.[c] ?? 0;
      if (current === 0 && expected >= 1 && expected <= 9) {
        return { r, c, value: expected };
      }
    }
  }
  for (let r = 0; r < 9; r += 1) {
    for (let c = 0; c < 9; c += 1) {
      const current = grid[r]?.[c] ?? 0;
      const expected = solution[r]?.[c] ?? 0;
      if (current !== expected && expected >= 1 && expected <= 9) {
        return { r, c, value: expected };
      }
    }
  }
  return null;
}
