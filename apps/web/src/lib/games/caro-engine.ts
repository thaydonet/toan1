export type CaroCell = 0 | 1 | 2;
export type CaroPlayer = 1 | 2;
export type CaroDifficulty = 'easy' | 'medium' | 'hard';

export interface CaroCoord {
  r: number;
  c: number;
}

export interface CaroWinResult {
  winner: CaroPlayer;
  line: CaroCoord[];
}

const DIRECTIONS: readonly [number, number][] = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

export function createCaroBoard(size = 15): CaroCell[][] {
  return Array.from({ length: size }, () => Array.from({ length: size }, () => 0 as CaroCell));
}

export function cloneCaroBoard(board: readonly (readonly CaroCell[])[]): CaroCell[][] {
  return board.map((row) => [...row]);
}

export function isCaroDraw(board: readonly (readonly CaroCell[])[]): boolean {
  for (const row of board) {
    for (const cell of row) {
      if (cell === 0) return false;
    }
  }
  return true;
}

export function checkCaroWinner(
  board: readonly (readonly CaroCell[])[],
  lastRow: number,
  lastCol: number,
  winLen = 5,
): CaroWinResult | null {
  const player = board[lastRow]?.[lastCol];
  if (player !== 1 && player !== 2) return null;
  const size = board.length;

  for (const [dr, dc] of DIRECTIONS) {
    const line: CaroCoord[] = [{ r: lastRow, c: lastCol }];

    for (let step = 1; step < size; step += 1) {
      const nr = lastRow + dr * step;
      const nc = lastCol + dc * step;
      if (nr < 0 || nr >= size || nc < 0 || nc >= size) break;
      if (board[nr]?.[nc] !== player) break;
      line.push({ r: nr, c: nc });
    }

    for (let step = 1; step < size; step += 1) {
      const nr = lastRow - dr * step;
      const nc = lastCol - dc * step;
      if (nr < 0 || nr >= size || nc < 0 || nc >= size) break;
      if (board[nr]?.[nc] !== player) break;
      line.unshift({ r: nr, c: nc });
    }

    if (line.length >= winLen) {
      return { winner: player, line };
    }
  }

  return null;
}

function getCandidateMoves(board: readonly (readonly CaroCell[])[]): CaroCoord[] {
  const size = board.length;
  let hasStone = false;
  const candidates: CaroCoord[] = [];
  const seen = new Set<number>();

  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (board[r]?.[c] !== 0) {
        hasStone = true;
        for (let dr = -2; dr <= 2; dr += 1) {
          for (let dc = -2; dc <= 2; dc += 1) {
            const nr = r + dr;
            const nc = c + dc;
            if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
            if (board[nr]?.[nc] !== 0) continue;
            const key = nr * size + nc;
            if (!seen.has(key)) {
              seen.add(key);
              candidates.push({ r: nr, c: nc });
            }
          }
        }
      }
    }
  }

  if (!hasStone) {
    const mid = Math.floor(size / 2);
    return [{ r: mid, c: mid }];
  }

  return candidates;
}

function scoreDirectionPattern(
  board: readonly (readonly CaroCell[])[],
  r: number,
  c: number,
  dr: number,
  dc: number,
  player: CaroPlayer,
): number {
  const size = board.length;
  let count = 1;
  let openEnds = 0;

  let step = 1;
  while (true) {
    const nr = r + dr * step;
    const nc = c + dc * step;
    if (nr < 0 || nr >= size || nc < 0 || nc >= size) break;
    const cell = board[nr]?.[nc];
    if (cell === player) {
      count += 1;
      step += 1;
    } else {
      if (cell === 0) openEnds += 1;
      break;
    }
  }

  step = 1;
  while (true) {
    const nr = r - dr * step;
    const nc = c - dc * step;
    if (nr < 0 || nr >= size || nc < 0 || nc >= size) break;
    const cell = board[nr]?.[nc];
    if (cell === player) {
      count += 1;
      step += 1;
    } else {
      if (cell === 0) openEnds += 1;
      break;
    }
  }

  if (count >= 5) return 1_000_000;
  if (count === 4 && openEnds === 2) return 120_000;
  if (count === 4 && openEnds === 1) return 22_000;
  if (count === 3 && openEnds === 2) return 10_000;
  if (count === 3 && openEnds === 1) return 1_400;
  if (count === 2 && openEnds === 2) return 550;
  if (count === 2 && openEnds === 1) return 120;
  if (openEnds === 2) return 25;
  return 6;
}

function evaluateSquareForPlayer(
  board: readonly (readonly CaroCell[])[],
  r: number,
  c: number,
  player: CaroPlayer,
): number {
  let total = 0;
  for (const [dr, dc] of DIRECTIONS) {
    total += scoreDirectionPattern(board, r, c, dr, dc, player);
  }
  return total;
}

export function getCaroAiMove(
  board: readonly (readonly CaroCell[])[],
  aiPlayer: CaroPlayer,
  difficulty: CaroDifficulty,
  rng: () => number = Math.random,
): CaroCoord | null {
  const candidates = getCandidateMoves(board);
  if (candidates.length === 0) return null;

  const opponent: CaroPlayer = aiPlayer === 1 ? 2 : 1;
  const size = board.length;
  const center = (size - 1) / 2;

  // Immediate win check (all difficulties)
  for (const cand of candidates) {
    const copy = cloneCaroBoard(board);
    const row = copy[cand.r];
    if (row) row[cand.c] = aiPlayer;
    if (checkCaroWinner(copy, cand.r, cand.c)) {
      return cand;
    }
  }

  // Immediate block opponent 5-in-a-row (medium & hard, 85% easy)
  if (difficulty !== 'easy' || rng() < 0.85) {
    for (const cand of candidates) {
      const copy = cloneCaroBoard(board);
      const row = copy[cand.r];
      if (row) row[cand.c] = opponent;
      if (checkCaroWinner(copy, cand.r, cand.c)) {
        return cand;
      }
    }
  }

  const scored = candidates.map((cand) => {
    const attack = evaluateSquareForPlayer(board, cand.r, cand.c, aiPlayer);
    const defense = evaluateSquareForPlayer(board, cand.r, cand.c, opponent);
    const dist = Math.abs(cand.r - center) + Math.abs(cand.c - center);
    const defenseWeight = difficulty === 'hard' ? 1.12 : difficulty === 'medium' ? 0.95 : 0.7;
    const noise = difficulty === 'easy' ? rng() * 350 : difficulty === 'medium' ? rng() * 60 : 0;
    return {
      cand,
      score: attack + defense * defenseWeight - dist * 2 + noise,
    };
  });

  scored.sort((a, b) => b.score - a.score);

  if (difficulty === 'easy' && scored.length > 1 && rng() < 0.28) {
    return scored[1]?.cand ?? scored[0]?.cand ?? null;
  }

  return scored[0]?.cand ?? null;
}
