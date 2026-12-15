export type Game2048Dir = 'up' | 'down' | 'left' | 'right';

export interface Game2048State {
  board: number[][];
  score: number;
  won: boolean;
  gameOver: boolean;
}

/** One merge that happened during a slide: `from + from = to`. */
export interface Game2048Merge {
  from: number;
  to: number;
  /** Position of the merged tile in the slid line, 0 = the edge tiles move toward. */
  index: number;
}

export interface Game2048Cell {
  r: number;
  c: number;
  value: number;
}

export interface Game2048SlideResult {
  state: Game2048State;
  moved: boolean;
  gained: number;
  merges: Game2048Merge[];
  mergedCells: Game2048Cell[];
  spawned: Game2048Cell | null;
}

export interface Game2048BoardSlide {
  board: number[][];
  moved: boolean;
  gained: number;
  merges: Game2048Merge[];
  mergedCells: Game2048Cell[];
}

function emptyBoard(): number[][] {
  return Array.from({ length: 4 }, () => [0, 0, 0, 0]);
}

export function clone2048Board(board: readonly (readonly number[])[]): number[][] {
  return board.map((row) => [...row]);
}

/** Spawns a 2 (90%) or 4 (10%) tile on a random empty cell and reports where it landed. */
export function spawn2048TileAt(
  board: number[][],
  rng: () => number = Math.random,
): Game2048Cell | null {
  const empties: Array<[number, number]> = [];
  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      if ((board[r]?.[c] ?? 0) === 0) {
        empties.push([r, c]);
      }
    }
  }
  if (empties.length === 0) return null;
  const pick = empties[Math.floor(rng() * empties.length)];
  if (!pick) return null;
  const [r, c] = pick;
  const row = board[r];
  if (!row) return null;
  const value = rng() < 0.9 ? 2 : 4;
  row[c] = value;
  return { r, c, value };
}

export function spawn2048Tile(board: number[][], rng: () => number = Math.random): boolean {
  return spawn2048TileAt(board, rng) !== null;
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
  merges: Game2048Merge[];
} {
  const nonZero = line.filter((v) => v > 0);
  const merged: number[] = [];
  const merges: Game2048Merge[] = [];
  let gained = 0;

  let i = 0;
  while (i < nonZero.length) {
    const current = nonZero[i] ?? 0;
    const nextVal = nonZero[i + 1];
    if (nextVal !== undefined && current === nextVal) {
      const combined = current * 2;
      merges.push({ from: current, to: combined, index: merged.length });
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

  return { next: merged, gained, changed, merges };
}

/**
 * Slides the board in one direction without spawning a new tile.
 * Reports every merge (`from + from = to`) and the cells that received a merged tile,
 * so the UI can animate and explain what just happened.
 */
export function slide2048Board(
  board: readonly (readonly number[])[],
  dir: Game2048Dir,
): Game2048BoardSlide {
  const next = clone2048Board(board);
  let moved = false;
  let gained = 0;
  const merges: Game2048Merge[] = [];
  const mergedCells: Game2048Cell[] = [];

  if (dir === 'left' || dir === 'right') {
    for (let r = 0; r < 4; r += 1) {
      const raw = next[r] ?? [0, 0, 0, 0];
      const line = dir === 'right' ? [...raw].reverse() : raw;
      const res = slideLineLeft(line);
      if (res.changed) moved = true;
      gained += res.gained;
      merges.push(...res.merges);
      next[r] = dir === 'right' ? [...res.next].reverse() : res.next;
      for (const m of res.merges) {
        mergedCells.push({ r, c: dir === 'right' ? 3 - m.index : m.index, value: m.to });
      }
    }
  } else {
    for (let c = 0; c < 4; c += 1) {
      const col = [next[0]?.[c] ?? 0, next[1]?.[c] ?? 0, next[2]?.[c] ?? 0, next[3]?.[c] ?? 0];
      const line = dir === 'down' ? [...col].reverse() : col;
      const res = slideLineLeft(line);
      if (res.changed) moved = true;
      gained += res.gained;
      merges.push(...res.merges);
      const finalCol = dir === 'down' ? [...res.next].reverse() : res.next;
      for (let r = 0; r < 4; r += 1) {
        const row = next[r];
        if (row) row[c] = finalCol[r] ?? 0;
      }
      for (const m of res.merges) {
        mergedCells.push({ r: dir === 'down' ? 3 - m.index : m.index, c, value: m.to });
      }
    }
  }

  return { board: next, moved, gained, merges, mergedCells };
}

export function slide2048(
  state: Game2048State,
  dir: Game2048Dir,
  rng: () => number = Math.random,
): Game2048SlideResult {
  const slid = slide2048Board(state.board, dir);

  if (!slid.moved) {
    return {
      state,
      moved: false,
      gained: 0,
      merges: [],
      mergedCells: [],
      spawned: null,
    };
  }

  const board = slid.board;
  const spawned = spawn2048TileAt(board, rng);
  const won = state.won || getMaxTile2048(board) >= 2048;
  const gameOver = !canMove2048(board);

  return {
    moved: true,
    gained: slid.gained,
    merges: slid.merges,
    mergedCells: slid.mergedCells,
    spawned,
    state: {
      board,
      score: state.score + slid.gained,
      won,
      gameOver,
    },
  };
}

function evaluate2048Board(board: readonly (readonly number[])[], gained: number): number {
  let empties = 0;
  let smoothness = 0;
  let maxVal = 0;

  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      const val = board[r]?.[c] ?? 0;
      if (val === 0) {
        empties += 1;
        continue;
      }
      if (val > maxVal) maxVal = val;
      const logVal = Math.log2(val);
      const right = board[r]?.[c + 1] ?? 0;
      const down = board[r + 1]?.[c] ?? 0;
      if (right > 0) smoothness -= Math.abs(logVal - Math.log2(right));
      if (down > 0) smoothness -= Math.abs(logVal - Math.log2(down));
    }
  }

  const corners = [board[0]?.[0] ?? 0, board[0]?.[3] ?? 0, board[3]?.[0] ?? 0, board[3]?.[3] ?? 0];
  const cornerBonus = maxVal > 0 && Math.max(...corners) === maxVal ? 8 : 0;

  return empties * 12 + gained * 0.5 + smoothness * 3 + cornerBonus;
}

/**
 * Picks the friendliest next move: keeps the board open (many empty cells),
 * keeps neighbouring tiles close in value, and keeps the biggest tile in a corner.
 * Returns null when no move is possible.
 */
export function suggest2048Move(state: Game2048State): Game2048Dir | null {
  if (state.gameOver) return null;
  const dirs: Game2048Dir[] = ['left', 'up', 'right', 'down'];
  let best: { dir: Game2048Dir; score: number } | null = null;

  for (const dir of dirs) {
    const slid = slide2048Board(state.board, dir);
    if (!slid.moved) continue;
    const score = evaluate2048Board(slid.board, slid.gained);
    if (!best || score > best.score) {
      best = { dir, score };
    }
  }

  return best?.dir ?? null;
}
