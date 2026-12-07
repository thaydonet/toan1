export type XiangqiColor = 'r' | 'b';
export type XiangqiPieceType = 'K' | 'A' | 'E' | 'R' | 'H' | 'C' | 'P';
export type XiangqiDifficulty = 'easy' | 'medium' | 'hard';

export interface XiangqiPiece {
  color: XiangqiColor;
  type: XiangqiPieceType;
}

export type XiangqiBoard = (XiangqiPiece | null)[][];

export interface XiangqiCoord {
  r: number;
  c: number;
}

export interface XiangqiMove {
  from: XiangqiCoord;
  to: XiangqiCoord;
}

export interface XiangqiState {
  board: XiangqiBoard;
  turn: XiangqiColor;
  moveCount: number;
}

export type XiangqiStatus = 'playing' | 'check' | 'checkmate' | 'stalemate';

export const XIANGQI_PIECE_LABELS: Record<
  XiangqiColor,
  Record<XiangqiPieceType, { han: string; vi: string }>
> = {
  r: {
    K: { han: '帥', vi: 'Tướng' },
    A: { han: '仕', vi: 'Sĩ' },
    E: { han: '相', vi: 'Tượng' },
    R: { han: '俥', vi: 'Xe' },
    H: { han: '傌', vi: 'Mã' },
    C: { han: '炮', vi: 'Pháo' },
    P: { han: '兵', vi: 'Tốt' },
  },
  b: {
    K: { han: '將', vi: 'Tướng' },
    A: { han: '士', vi: 'Sĩ' },
    E: { han: '象', vi: 'Tượng' },
    R: { han: '車', vi: 'Xe' },
    H: { han: '馬', vi: 'Mã' },
    C: { han: '砲', vi: 'Pháo' },
    P: { han: '卒', vi: 'Tốt' },
  },
};

const XIANGQI_VALUES: Record<XiangqiPieceType, number> = {
  K: 10_000,
  R: 900,
  C: 450,
  H: 400,
  E: 200,
  A: 200,
  P: 100,
};

function inBoard(r: number, c: number): boolean {
  return r >= 0 && r < 10 && c >= 0 && c < 9;
}

function inPalace(r: number, c: number, color: XiangqiColor): boolean {
  if (c < 3 || c > 5) return false;
  return color === 'r' ? r >= 7 && r <= 9 : r >= 0 && r <= 2;
}

export function cloneXiangqiBoard(board: XiangqiBoard): XiangqiBoard {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

export function createInitialXiangqiState(): XiangqiState {
  const board: XiangqiBoard = Array.from({ length: 10 }, () =>
    Array.from({ length: 9 }, () => null),
  );

  const placeBack = (row: number, color: XiangqiColor) => {
    const order: readonly XiangqiPieceType[] = ['R', 'H', 'E', 'A', 'K', 'A', 'E', 'H', 'R'];
    for (let c = 0; c < 9; c += 1) {
      board[row]![c] = { color, type: order[c]! };
    }
  };

  placeBack(0, 'b');
  board[2]![1] = { color: 'b', type: 'C' };
  board[2]![7] = { color: 'b', type: 'C' };
  for (const c of [0, 2, 4, 6, 8]) {
    board[3]![c] = { color: 'b', type: 'P' };
  }

  placeBack(9, 'r');
  board[7]![1] = { color: 'r', type: 'C' };
  board[7]![7] = { color: 'r', type: 'C' };
  for (const c of [0, 2, 4, 6, 8]) {
    board[6]![c] = { color: 'r', type: 'P' };
  }

  return { board, turn: 'r', moveCount: 1 };
}

export function findXiangqiGeneral(board: XiangqiBoard, color: XiangqiColor): XiangqiCoord | null {
  const rStart = color === 'r' ? 7 : 0;
  const rEnd = color === 'r' ? 9 : 2;
  for (let r = rStart; r <= rEnd; r += 1) {
    for (let c = 3; c <= 5; c += 1) {
      const p = board[r]?.[c];
      if (p && p.color === color && p.type === 'K') {
        return { r, c };
      }
    }
  }
  return null;
}

export function areGeneralsFacing(board: XiangqiBoard): boolean {
  const redGen = findXiangqiGeneral(board, 'r');
  const blackGen = findXiangqiGeneral(board, 'b');
  if (!redGen || !blackGen || redGen.c !== blackGen.c) return false;

  const col = redGen.c;
  for (let r = blackGen.r + 1; r < redGen.r; r += 1) {
    if (board[r]?.[col]) return false;
  }
  return true;
}

function getPseudoXiangqiMoves(board: XiangqiBoard, r: number, c: number): XiangqiMove[] {
  const piece = board[r]?.[c];
  if (!piece) return [];

  const moves: XiangqiMove[] = [];
  const { color, type } = piece;
  const canLand = (nr: number, nc: number): boolean => {
    const target = board[nr]?.[nc];
    return !target || target.color !== color;
  };

  if (type === 'K') {
    const dirs: readonly [number, number][] = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ];
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (inPalace(nr, nc, color) && canLand(nr, nc)) {
        moves.push({ from: { r, c }, to: { r: nr, c: nc } });
      }
    }
    return moves;
  }

  if (type === 'A') {
    const dirs: readonly [number, number][] = [
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ];
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (inPalace(nr, nc, color) && canLand(nr, nc)) {
        moves.push({ from: { r, c }, to: { r: nr, c: nc } });
      }
    }
    return moves;
  }

  if (type === 'E') {
    const dirs: readonly [number, number][] = [
      [-2, -2],
      [-2, 2],
      [2, -2],
      [2, 2],
    ];
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (!inBoard(nr, nc)) continue;
      // Cannot cross the river
      if (color === 'r' && nr < 5) continue;
      if (color === 'b' && nr > 4) continue;
      // Elephant eye check
      const eyeR = r + dr / 2;
      const eyeC = c + dc / 2;
      if (board[eyeR]?.[eyeC]) continue;
      if (canLand(nr, nc)) {
        moves.push({ from: { r, c }, to: { r: nr, c: nc } });
      }
    }
    return moves;
  }

  if (type === 'H') {
    const horseSteps: readonly { dr: number; dc: number; legR: number; legC: number }[] = [
      { dr: -2, dc: -1, legR: -1, legC: 0 },
      { dr: -2, dc: 1, legR: -1, legC: 0 },
      { dr: 2, dc: -1, legR: 1, legC: 0 },
      { dr: 2, dc: 1, legR: 1, legC: 0 },
      { dr: -1, dc: -2, legR: 0, legC: -1 },
      { dr: 1, dc: -2, legR: 0, legC: -1 },
      { dr: -1, dc: 2, legR: 0, legC: 1 },
      { dr: 1, dc: 2, legR: 0, legC: 1 },
    ];
    for (const step of horseSteps) {
      const nr = r + step.dr;
      const nc = c + step.dc;
      if (!inBoard(nr, nc)) continue;
      // Horse leg check
      if (board[r + step.legR]?.[c + step.legC]) continue;
      if (canLand(nr, nc)) {
        moves.push({ from: { r, c }, to: { r: nr, c: nc } });
      }
    }
    return moves;
  }

  if (type === 'R') {
    const dirs: readonly [number, number][] = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ];
    for (const [dr, dc] of dirs) {
      for (let step = 1; step < 10; step += 1) {
        const nr = r + dr * step;
        const nc = c + dc * step;
        if (!inBoard(nr, nc)) break;
        const target = board[nr]?.[nc];
        if (!target) {
          moves.push({ from: { r, c }, to: { r: nr, c: nc } });
        } else {
          if (target.color !== color) {
            moves.push({ from: { r, c }, to: { r: nr, c: nc } });
          }
          break;
        }
      }
    }
    return moves;
  }

  if (type === 'C') {
    const dirs: readonly [number, number][] = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ];
    for (const [dr, dc] of dirs) {
      let jumped = false;
      for (let step = 1; step < 10; step += 1) {
        const nr = r + dr * step;
        const nc = c + dc * step;
        if (!inBoard(nr, nc)) break;
        const target = board[nr]?.[nc];
        if (!jumped) {
          if (!target) {
            moves.push({ from: { r, c }, to: { r: nr, c: nc } });
          } else {
            jumped = true;
          }
        } else if (target) {
          if (target.color !== color) {
            moves.push({ from: { r, c }, to: { r: nr, c: nc } });
          }
          break;
        }
      }
    }
    return moves;
  }

  // Pawn (P)
  const forwardDr = color === 'r' ? -1 : 1;
  const crossedRiver = color === 'r' ? r <= 4 : r >= 5;
  if (inBoard(r + forwardDr, c) && canLand(r + forwardDr, c)) {
    moves.push({ from: { r, c }, to: { r: r + forwardDr, c } });
  }
  if (crossedRiver) {
    for (const dc of [-1, 1]) {
      const nc = c + dc;
      if (inBoard(r, nc) && canLand(r, nc)) {
        moves.push({ from: { r, c }, to: { r, c: nc } });
      }
    }
  }

  return moves;
}

export function isXiangqiInCheck(board: XiangqiBoard, color: XiangqiColor): boolean {
  const gen = findXiangqiGeneral(board, color);
  if (!gen) return true;
  if (areGeneralsFacing(board)) return true;

  const enemy: XiangqiColor = color === 'r' ? 'b' : 'r';
  for (let r = 0; r < 10; r += 1) {
    for (let c = 0; c < 9; c += 1) {
      const p = board[r]?.[c];
      if (!p || p.color !== enemy) continue;
      const attacks = getPseudoXiangqiMoves(board, r, c);
      if (attacks.some((m) => m.to.r === gen.r && m.to.c === gen.c)) {
        return true;
      }
    }
  }
  return false;
}

export function applyXiangqiMove(state: XiangqiState, move: XiangqiMove): XiangqiState {
  const board = cloneXiangqiBoard(state.board);
  const moving = board[move.from.r]?.[move.from.c] ?? null;
  board[move.from.r]![move.from.c] = null;
  board[move.to.r]![move.to.c] = moving;
  return {
    board,
    turn: state.turn === 'r' ? 'b' : 'r',
    moveCount: state.turn === 'b' ? state.moveCount + 1 : state.moveCount,
  };
}

export function getLegalXiangqiMoves(state: XiangqiState, r: number, c: number): XiangqiMove[] {
  const piece = state.board[r]?.[c];
  if (!piece || piece.color !== state.turn) return [];
  const pseudo = getPseudoXiangqiMoves(state.board, r, c);
  return pseudo.filter((move) => {
    const next = applyXiangqiMove(state, move);
    return !areGeneralsFacing(next.board) && !isXiangqiInCheck(next.board, piece.color);
  });
}

export function getAllLegalXiangqiMoves(state: XiangqiState): XiangqiMove[] {
  const moves: XiangqiMove[] = [];
  for (let r = 0; r < 10; r += 1) {
    for (let c = 0; c < 9; c += 1) {
      const p = state.board[r]?.[c];
      if (p && p.color === state.turn) {
        moves.push(...getLegalXiangqiMoves(state, r, c));
      }
    }
  }
  return moves;
}

export function getXiangqiStatus(state: XiangqiState): XiangqiStatus {
  const legal = getAllLegalXiangqiMoves(state);
  const checked = isXiangqiInCheck(state.board, state.turn);
  if (legal.length === 0) {
    return checked ? 'checkmate' : 'stalemate';
  }
  return checked ? 'check' : 'playing';
}

function evaluateXiangqiBoard(board: XiangqiBoard, perspective: XiangqiColor): number {
  let score = 0;
  for (let r = 0; r < 10; r += 1) {
    for (let c = 0; c < 9; c += 1) {
      const p = board[r]?.[c];
      if (!p) continue;
      let val = XIANGQI_VALUES[p.type];
      if (p.type === 'P') {
        const crossed = p.color === 'r' ? r <= 4 : r >= 5;
        if (crossed) val += 75;
        const centerBonus = 4 - Math.abs(4 - c);
        val += centerBonus * 8;
      } else if (p.type === 'C' || p.type === 'H') {
        val += (4 - Math.abs(4 - c)) * 6;
      }
      score += p.color === perspective ? val : -val;
    }
  }
  return score;
}

function orderXiangqiMoves(state: XiangqiState, moves: XiangqiMove[]): XiangqiMove[] {
  return [...moves].sort((a, b) => {
    const capA = state.board[a.to.r]?.[a.to.c];
    const capB = state.board[b.to.r]?.[b.to.c];
    const scoreA = capA ? XIANGQI_VALUES[capA.type] : 0;
    const scoreB = capB ? XIANGQI_VALUES[capB.type] : 0;
    return scoreB - scoreA;
  });
}

function minimaxXiangqi(
  state: XiangqiState,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  aiColor: XiangqiColor,
): number {
  const legal = getAllLegalXiangqiMoves(state);
  if (legal.length === 0) {
    return state.turn === aiColor ? -50_000 - depth : 50_000 + depth;
  }
  if (depth === 0) {
    return evaluateXiangqiBoard(state.board, aiColor);
  }

  const ordered = orderXiangqiMoves(state, legal);
  if (maximizing) {
    let best = -Infinity;
    for (const move of ordered) {
      const next = applyXiangqiMove(state, move);
      const val = minimaxXiangqi(next, depth - 1, alpha, beta, false, aiColor);
      if (val > best) best = val;
      if (best > alpha) alpha = best;
      if (beta <= alpha) break;
    }
    return best;
  }

  let best = Infinity;
  for (const move of ordered) {
    const next = applyXiangqiMove(state, move);
    const val = minimaxXiangqi(next, depth - 1, alpha, beta, true, aiColor);
    if (val < best) best = val;
    if (best < beta) beta = best;
    if (beta <= alpha) break;
  }
  return best;
}

export function getXiangqiAiMove(
  state: XiangqiState,
  difficulty: XiangqiDifficulty,
  rng: () => number = Math.random,
): XiangqiMove | null {
  const legal = orderXiangqiMoves(state, getAllLegalXiangqiMoves(state));
  if (legal.length === 0) return null;

  if (difficulty === 'easy') {
    const scored = legal.map((move) => {
      const next = applyXiangqiMove(state, move);
      return { move, score: evaluateXiangqiBoard(next.board, state.turn) + rng() * 160 };
    });
    scored.sort((a, b) => b.score - a.score);
    const idx = scored.length > 1 && rng() < 0.35 ? 1 : 0;
    return scored[idx]?.move ?? legal[0] ?? null;
  }

  const depth = difficulty === 'hard' ? 2 : 1;
  const aiColor = state.turn;
  let bestScore = -Infinity;
  let bestMoves: XiangqiMove[] = [];
  const searchPool = difficulty === 'hard' ? legal.slice(0, 28) : legal;

  for (const move of searchPool) {
    const next = applyXiangqiMove(state, move);
    const score =
      depth <= 1
        ? evaluateXiangqiBoard(next.board, aiColor)
        : minimaxXiangqi(next, depth - 1, -Infinity, Infinity, false, aiColor);
    if (score > bestScore) {
      bestScore = score;
      bestMoves = [move];
    } else if (score === bestScore) {
      bestMoves.push(move);
    }
  }

  return bestMoves[Math.floor(rng() * bestMoves.length)] ?? legal[0] ?? null;
}
