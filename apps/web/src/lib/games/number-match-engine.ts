/**
 * Number Match (Easybrain): bàn 9 cột, xóa các cặp số bằng nhau hoặc có tổng bằng 10.
 * Số bị xóa để lại ô trống (không xô dịch). Nối được theo hàng ngang, hàng dọc
 * (qua các ô đã trống), chéo liền kề, và vòng từ cuối hàng này sang đầu hàng sau.
 */

export const NUMBER_MATCH_COLS = 9;
export const NUMBER_MATCH_INITIAL_REPEATS = 3;
export const NUMBER_MATCH_MAX_ADDS = 4;
export const NUMBER_MATCH_MAX_HINTS = 5;

export const NUMBER_MATCH_PAIR_POINTS = 10;
export const NUMBER_MATCH_FAR_BONUS = 4;
export const NUMBER_MATCH_ROW_BONUS = 10;
export const NUMBER_MATCH_CLEAR_BONUS = 150;

export type NumberMatchStatus = 'playing' | 'won' | 'lost';
export type PairConnection = 'adjacent' | 'far';

export interface NumberMatchState {
  cells: (number | null)[];
  score: number;
  addsLeft: number;
  hintsLeft: number;
  status: NumberMatchStatus;
}

export interface NumberMatchMove {
  from: number;
  to: number;
  connection: PairConnection;
}

export interface RemovePairResult {
  state: NumberMatchState;
  removed: boolean;
  gained: number;
  connection: PairConnection | null;
  rowsCleared: number;
}

export interface AddRemainingResult {
  state: NumberMatchState;
  added: boolean;
  addedCount: number;
}

export interface UseHintResult {
  state: NumberMatchState;
  hint: NumberMatchMove | null;
}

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

export function createNumberMatchState(rng: () => number = Math.random): NumberMatchState {
  const dealt: number[] = [];
  for (let repeat = 0; repeat < NUMBER_MATCH_INITIAL_REPEATS; repeat += 1) {
    for (let digit = 1; digit <= NUMBER_MATCH_COLS; digit += 1) {
      dealt.push(digit);
    }
  }
  // Chia số ngẫu nhiên, không theo thứ tự 1-9 như trước. Xáo lại nếu bàn
  // đầu tình cờ không có cặp nào ghép được để ván mới luôn chơi được ngay.
  let cells = shuffleArray(dealt, rng);
  while (findMoves(cells).length === 0) {
    cells = shuffleArray(dealt, rng);
  }
  return {
    cells,
    score: 0,
    addsLeft: NUMBER_MATCH_MAX_ADDS,
    hintsLeft: NUMBER_MATCH_MAX_HINTS,
    status: 'playing',
  };
}

export function getCellPosition(index: number): { row: number; col: number } {
  return { row: Math.floor(index / NUMBER_MATCH_COLS), col: index % NUMBER_MATCH_COLS };
}

export function getRemainingNumbers(cells: readonly (number | null)[]): number[] {
  return cells.filter((value): value is number => value !== null);
}

export function countRemaining(cells: readonly (number | null)[]): number {
  return cells.reduce<number>((count, value) => (value === null ? count : count + 1), 0);
}

export function isPairValue(a: number, b: number): boolean {
  return a === b || a + b === 10;
}

function nextRemainingIndex(cells: readonly (number | null)[], from: number): number {
  for (let i = from + 1; i < cells.length; i += 1) {
    if (cells[i] !== null) return i;
  }
  return -1;
}

function hasOnlyEmptyBetween(
  cells: readonly (number | null)[],
  from: number,
  to: number,
  step: number,
): boolean {
  for (let i = from + step; i !== to; i += step) {
    if (cells[i] !== null) return false;
  }
  return true;
}

/**
 * Một cặp ô nối được hay không, và là 'adjacent' (liền kề hình học) hay 'far'
 * (cách nhau qua các ô đã trống, hoặc vòng từ cuối hàng sang đầu hàng sau).
 */
export function getPairConnection(
  cells: readonly (number | null)[],
  i: number,
  j: number,
): PairConnection | null {
  if (i === j) return null;
  const a = cells[i];
  const b = cells[j];
  if (a === null || a === undefined || b === null || b === undefined) return null;
  if (!isPairValue(a, b)) return null;

  const posA = getCellPosition(i);
  const posB = getCellPosition(j);
  const rowDiff = Math.abs(posA.row - posB.row);
  const colDiff = Math.abs(posA.col - posB.col);

  if (rowDiff <= 1 && colDiff <= 1) return 'adjacent';

  if (posA.row === posB.row) {
    const step = i < j ? 1 : -1;
    if (hasOnlyEmptyBetween(cells, i, j, step)) return 'far';
  }

  if (posA.col === posB.col) {
    const step = i < j ? NUMBER_MATCH_COLS : -NUMBER_MATCH_COLS;
    if (hasOnlyEmptyBetween(cells, i, j, step)) return 'far';
  }

  const [first, second] = i < j ? [i, j] : [j, i];
  if (nextRemainingIndex(cells, first) === second) return 'far';

  return null;
}

export function findMoves(cells: readonly (number | null)[]): NumberMatchMove[] {
  const moves: NumberMatchMove[] = [];
  for (let i = 0; i < cells.length; i += 1) {
    if (cells[i] === null) continue;
    for (let j = i + 1; j < cells.length; j += 1) {
      if (cells[j] === null) continue;
      const connection = getPairConnection(cells, i, j);
      if (connection) moves.push({ from: i, to: j, connection });
    }
  }
  return moves;
}

export function findPartners(cells: readonly (number | null)[], index: number): number[] {
  const partners: number[] = [];
  for (let j = 0; j < cells.length; j += 1) {
    if (j === index || cells[j] === null) continue;
    if (getPairConnection(cells, index, j)) partners.push(j);
  }
  return partners;
}

/** Gợi ý một cặp ghép được, ưu tiên cặp liền kề (dễ hiểu cho người mới chơi). */
export function findHint(cells: readonly (number | null)[]): NumberMatchMove | null {
  const moves = findMoves(cells);
  if (moves.length === 0) return null;
  return moves.find((move) => move.connection === 'adjacent') ?? moves[0] ?? null;
}

export function getNumberMatchStatus(
  cells: readonly (number | null)[],
  addsLeft: number,
): NumberMatchStatus {
  if (countRemaining(cells) === 0) return 'won';
  if (addsLeft <= 0 && findMoves(cells).length === 0) return 'lost';
  return 'playing';
}

function countCompletedRows(cells: readonly (number | null)[]): number {
  let completed = 0;
  for (
    let rowStart = 0;
    rowStart + NUMBER_MATCH_COLS <= cells.length;
    rowStart += NUMBER_MATCH_COLS
  ) {
    let full = true;
    for (let c = 0; c < NUMBER_MATCH_COLS; c += 1) {
      if (cells[rowStart + c] !== null) {
        full = false;
        break;
      }
    }
    if (full) completed += 1;
  }
  return completed;
}

export function removePair(state: NumberMatchState, i: number, j: number): RemovePairResult {
  const rejected: RemovePairResult = {
    state,
    removed: false,
    gained: 0,
    connection: null,
    rowsCleared: 0,
  };
  if (state.status !== 'playing') return rejected;
  const connection = getPairConnection(state.cells, i, j);
  if (!connection) return rejected;

  const rowsBefore = countCompletedRows(state.cells);
  const cells = [...state.cells];
  cells[i] = null;
  cells[j] = null;
  const rowsCleared = Math.max(0, countCompletedRows(cells) - rowsBefore);

  let gained =
    NUMBER_MATCH_PAIR_POINTS +
    (connection === 'far' ? NUMBER_MATCH_FAR_BONUS : 0) +
    rowsCleared * NUMBER_MATCH_ROW_BONUS;

  const statusBeforeBonus = getNumberMatchStatus(cells, state.addsLeft);
  if (statusBeforeBonus === 'won') gained += NUMBER_MATCH_CLEAR_BONUS;

  return {
    state: {
      cells,
      score: state.score + gained,
      addsLeft: state.addsLeft,
      hintsLeft: state.hintsLeft,
      status: statusBeforeBonus,
    },
    removed: true,
    gained,
    connection,
    rowsCleared,
  };
}

export function addRemainingNumbers(state: NumberMatchState): AddRemainingResult {
  const remaining = getRemainingNumbers(state.cells);
  if (state.status !== 'playing' || state.addsLeft <= 0 || remaining.length === 0) {
    return { state, added: false, addedCount: 0 };
  }
  const cells = [...state.cells, ...remaining];
  const addsLeft = state.addsLeft - 1;
  return {
    state: {
      cells,
      score: state.score,
      addsLeft,
      hintsLeft: state.hintsLeft,
      status: getNumberMatchStatus(cells, addsLeft),
    },
    added: true,
    addedCount: remaining.length,
  };
}

export function useHint(state: NumberMatchState): UseHintResult {
  const hint = state.status === 'playing' ? findHint(state.cells) : null;
  if (!hint || state.hintsLeft <= 0) return { state, hint: null };
  return {
    state: { ...state, hintsLeft: state.hintsLeft - 1 },
    hint,
  };
}
