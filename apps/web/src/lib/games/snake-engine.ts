/**
 * Snake (Rắn Săn Mồi) engine — pure logic, no DOM.
 *
 * The board is a square grid. The snake is a list of cells, head first.
 * Each tick it moves one cell in the current direction; eating food grows it
 * by one cell and scores points. Hitting a wall or its own body ends the run.
 */

export type SnakeDir = 'up' | 'down' | 'left' | 'right';

export interface SnakeCell {
  r: number;
  c: number;
}

export type SnakeDifficulty = 'easy' | 'normal' | 'hard';

export interface SnakeDifficultyConfig {
  label: string;
  /** Milliseconds per tick. */
  tickMs: number;
  /** Points per food. */
  points: number;
  /** Starting length. */
  startLength: number;
}

export const SNAKE_DIFFICULTY: Record<SnakeDifficulty, SnakeDifficultyConfig> = {
  easy: { label: 'Chậm', tickMs: 190, points: 5, startLength: 3 },
  normal: { label: 'Vừa', tickMs: 130, points: 10, startLength: 3 },
  hard: { label: 'Nhanh', tickMs: 85, points: 15, startLength: 4 },
};

export interface SnakeState {
  difficulty: SnakeDifficulty;
  cols: number;
  rows: number;
  /** Head first, tail last. */
  snake: SnakeCell[];
  dir: SnakeDir;
  /** Direction queued for the next tick (prevents 180° turns within one tick). */
  nextDir: SnakeDir;
  food: SnakeCell | null;
  score: number;
  /** Food eaten in this run. */
  eaten: number;
  alive: boolean;
  /** True when the snake filled the whole board. */
  won: boolean;
}

const OPPOSITE: Record<SnakeDir, SnakeDir> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
};

const DELTA: Record<SnakeDir, SnakeCell> = {
  up: { r: -1, c: 0 },
  down: { r: 1, c: 0 },
  left: { r: 0, c: -1 },
  right: { r: 0, c: 1 },
};

function sameCell(a: SnakeCell, b: SnakeCell): boolean {
  return a.r === b.r && a.c === b.c;
}

/** Picks a random empty cell for the next food, or null when the board is full. */
export function spawnSnakeFood(
  snake: readonly SnakeCell[],
  cols: number,
  rows: number,
  rng: () => number = Math.random,
  avoid?: SnakeCell | null,
): SnakeCell | null {
  const occupied = new Set(snake.map((cell) => `${cell.r},${cell.c}`));
  if (avoid) occupied.add(`${avoid.r},${avoid.c}`);
  const free: SnakeCell[] = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (!occupied.has(`${r},${c}`)) free.push({ r, c });
    }
  }
  if (free.length === 0) return null;
  const pick = free[Math.floor(rng() * free.length)] ?? free[0]!;
  return { r: pick.r, c: pick.c };
}

export function createSnakeState(
  difficulty: SnakeDifficulty = 'normal',
  cols = 20,
  rows = 20,
  rng: () => number = Math.random,
): SnakeState {
  const cfg = SNAKE_DIFFICULTY[difficulty];
  const startRow = Math.floor(rows / 2);
  const startCol = Math.floor(cols / 3);
  const snake: SnakeCell[] = [];
  for (let i = 0; i < cfg.startLength; i += 1) {
    snake.push({ r: startRow, c: startCol - i });
  }
  const food = spawnSnakeFood(snake, cols, rows, rng);
  return {
    difficulty,
    cols,
    rows,
    snake,
    dir: 'right',
    nextDir: 'right',
    food,
    score: 0,
    eaten: 0,
    alive: true,
    won: false,
  };
}

/**
 * Queues a direction change. Reversing straight into the neck is ignored,
 * and a second change inside the same tick is ignored so quick double-taps
 * cannot fold the snake onto itself.
 */
export function queueSnakeDirection(state: SnakeState, dir: SnakeDir): SnakeState {
  if (!state.alive) return state;
  if (dir === state.dir || dir === state.nextDir) return state;
  if (dir === OPPOSITE[state.dir]) return state;
  // Only one pending turn at a time: keep the queued one if it already differs.
  if (state.nextDir !== state.dir) return state;
  return { ...state, nextDir: dir };
}

export interface SnakeStepResult {
  state: SnakeState;
  /** True when the snake ate food on this tick. */
  ate: boolean;
  /** True when the run ended on this tick. */
  died: boolean;
}

/** Advances the snake by one cell. */
export function stepSnake(
  state: SnakeState,
  rng: () => number = Math.random,
): SnakeStepResult {
  if (!state.alive) return { state, ate: false, died: false };

  const dir = state.nextDir;
  const delta = DELTA[dir];
  const head = state.snake[0]!;
  const nextHead: SnakeCell = { r: head.r + delta.r, c: head.c + delta.c };

  // Wall collision.
  if (
    nextHead.r < 0 ||
    nextHead.r >= state.rows ||
    nextHead.c < 0 ||
    nextHead.c >= state.cols
  ) {
    return {
      state: { ...state, dir, nextDir: dir, alive: false },
      ate: false,
      died: true,
    };
  }

  const willEat = state.food !== null && sameCell(nextHead, state.food);

  // Self collision: the tail cell frees up this tick unless the snake grows.
  const body = willEat ? state.snake : state.snake.slice(0, -1);
  if (body.some((cell) => sameCell(cell, nextHead))) {
    return {
      state: { ...state, dir, nextDir: dir, alive: false },
      ate: false,
      died: true,
    };
  }

  const snake = [nextHead, ...body];
  const cfg = SNAKE_DIFFICULTY[state.difficulty];

  if (willEat) {
    const eaten = state.eaten + 1;
    const food = spawnSnakeFood(snake, state.cols, state.rows, rng, state.food);
    const won = food === null;
    return {
      state: {
        ...state,
        snake,
        dir,
        nextDir: dir,
        food,
        eaten,
        score: state.score + cfg.points,
        alive: true,
        won,
      },
      ate: true,
      died: false,
    };
  }

  return {
    state: { ...state, snake, dir, nextDir: dir },
    ate: false,
    died: false,
  };
}

/** Score for one food at the given difficulty. */
export function snakeFoodPoints(difficulty: SnakeDifficulty): number {
  return SNAKE_DIFFICULTY[difficulty].points;
}

/** Current length of the snake. */
export function snakeLength(state: SnakeState): number {
  return state.snake.length;
}
