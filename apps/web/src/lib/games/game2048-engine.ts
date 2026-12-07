export type Game2048Dir = 'up' | 'down' | 'left' | 'right';

export interface Game2048State {
  board: number[][];
  score: number;
  won: boolean;
  gameOver: boolean;
}

function emptyBoard(): number[][] {
  return Array.from({ length: 4 }, () => [0, 0, 0, 0]);
}

export function clone2048Board(board: readonly (readonly number[])[]): number[][] {
  return board.map((row) => [...row]);
}

export function spawn2048Tile(board: number[][], rng: () => number = Math.random): boolean {
  const empties: Array<[number, number]> = [];
  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      if ((board[r]?.[c] ?? 0) === 0) {
        empties.push([r, c]);
      }
    }
  }
  if (empties.length === 0) return false;
  const pick = empties[Math.floor(rng() * empties.length)];
  if (!pick) return false;
  const [r, c] = pick;
  const row = board[r];
  if (row) {
    row[c] = rng() < 0.9 ? 2 : 4;
  }
  return true;
}

export function getMaxTile2048(board: readonly (readonly number[])[]): number {
  let max = 0;
  for (const row of board) {
    for (const val of row) {
      if (val > max) max = val;
    }
  }
  return max;
}

export function canMove2048(board: readonly (readonly number[])[]): boolean {
  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      const val = board[r]?.[c] ?? 0;
      if (val === 0) return true;
      if (c < 3 && val === (board[r]?.[c + 1] ?? 0)) return true;
      if (r < 3 && val === (board[r + 1]?.[c] ?? 0)) return true;
    }
  }
  return false;
}

export function create2048State(rng: () => number = Math.random): Game2048State {
  const board = emptyBoard();
  spawn2048Tile(board, rng);
  spawn2048Tile(board, rng);
  return {
    board,
    score: 0,
    won: false,
    gameOver: false,
  };
}

function slideLineLeft(line: readonly number[]): {
  next: number[];
  gained: number;
  changed: boolean;
} {
  const nonZero = line.filter((v) => v > 0);
  const merged: number[] = [];
  let gained = 0;

  let i = 0;
  while (i < nonZero.length) {
    const current = nonZero[i] ?? 0;
    const nextVal = nonZero[i + 1];
    if (nextVal !== undefined && current === nextVal) {
      const combined = current * 2;
      merged.push(combined);
      gained += combined;
      i += 2;
    } else {
      merged.push(current);
      i += 1;
    }
  }

  while (merged.length < 4) merged.push(0);

  let changed = false;
  for (let idx = 0; idx < 4; idx += 1) {
    if (merged[idx] !== line[idx]) {
      changed = true;
      break;
    }
  }

  return { next: merged, gained, changed };
}

export function slide2048(
  state: Game2048State,
  dir: Game2048Dir,
  rng: () => number = Math.random,
): { state: Game2048State; moved: boolean } {
  const board = clone2048Board(state.board);
  let moved = false;
  let totalGained = 0;

  if (dir === 'left' || dir === 'right') {
    for (let r = 0; r < 4; r += 1) {
      const raw = board[r] ?? [0, 0, 0, 0];
      const line = dir === 'right' ? [...raw].reverse() : raw;
      const res = slideLineLeft(line);
      if (res.changed) moved = true;
      totalGained += res.gained;
      board[r] = dir === 'right' ? [...res.next].reverse() : res.next;
    }
  } else {
    for (let c = 0; c < 4; c += 1) {
      const col = [board[0]?.[c] ?? 0, board[1]?.[c] ?? 0, board[2]?.[c] ?? 0, board[3]?.[c] ?? 0];
      const line = dir === 'down' ? [...col].reverse() : col;
      const res = slideLineLeft(line);
      if (res.changed) moved = true;
      totalGained += res.gained;
      const finalCol = dir === 'down' ? [...res.next].reverse() : res.next;
      for (let r = 0; r < 4; r += 1) {
        const row = board[r];
        if (row) row[c] = finalCol[r] ?? 0;
      }
    }
  }

  if (!moved) {
    return { state, moved: false };
  }

  spawn2048Tile(board, rng);
  const won = state.won || getMaxTile2048(board) >= 2048;
  const gameOver = !canMove2048(board);

  return {
    moved: true,
    state: {
      board,
      score: state.score + totalGained,
      won,
      gameOver,
    },
  };
}
