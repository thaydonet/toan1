export type ChessColor = 'w' | 'b';
export type ChessPieceType = 'K' | 'Q' | 'R' | 'B' | 'N' | 'P';
export type ChessDifficulty = 'easy' | 'medium' | 'hard';

export interface ChessPiece {
  color: ChessColor;
  type: ChessPieceType;
}

export type ChessBoard = (ChessPiece | null)[][];

export interface CastlingRights {
  wK: boolean;
  wQ: boolean;
  bK: boolean;
  bQ: boolean;
}

export interface ChessCoord {
  r: number;
  c: number;
}

export interface ChessMove {
  from: ChessCoord;
  to: ChessCoord;
  promotion?: 'Q' | 'R' | 'B' | 'N';
  isCastle?: 'K' | 'Q';
  isEnPassant?: boolean;
}

export interface ChessState {
  board: ChessBoard;
  turn: ChessColor;
  castling: CastlingRights;
  enPassant: ChessCoord | null;
  halfMoveClock: number;
  moveCount: number;
}

export type ChessGameStatus = 'playing' | 'check' | 'checkmate' | 'stalemate';

export const CHESS_UNICODE: Record<ChessColor, Record<ChessPieceType, string>> = {
  w: { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙' },
  b: { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' },
};

export const CHESS_PIECE_NAMES_VI: Record<ChessPieceType, string> = {
  K: 'Vua',
  Q: 'Hậu',
  R: 'Xe',
  B: 'Tượng',
  N: 'Mã',
  P: 'Tốt',
};

const PIECE_VALUES: Record<ChessPieceType, number> = {
  P: 100,
  N: 320,
  B: 330,
  R: 500,
  Q: 900,
  K: 20_000,
};

const PAWN_PST: readonly (readonly number[])[] = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [10, 10, 20, 30, 30, 20, 10, 10],
  [5, 5, 10, 25, 25, 10, 5, 5],
  [0, 0, 0, 20, 20, 0, 0, 0],
  [5, -5, -10, 0, 0, -10, -5, 5],
  [5, 10, 10, -20, -20, 10, 10, 5],
  [0, 0, 0, 0, 0, 0, 0, 0],
];

const KNIGHT_PST: readonly (readonly number[])[] = [
  [-50, -40, -30, -30, -30, -30, -40, -50],
  [-40, -20, 0, 0, 0, 0, -20, -40],
  [-30, 0, 10, 15, 15, 10, 0, -30],
  [-30, 5, 15, 20, 20, 15, 5, -30],
  [-30, 0, 15, 20, 20, 15, 0, -30],
  [-30, 5, 10, 15, 15, 10, 5, -30],
  [-40, -20, 0, 5, 5, 0, -20, -40],
  [-50, -40, -30, -30, -30, -30, -40, -50],
];

function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

export function cloneChessBoard(board: ChessBoard): ChessBoard {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

export function createInitialChessState(): ChessState {
  const backRank: readonly ChessPieceType[] = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
  const board: ChessBoard = Array.from({ length: 8 }, () => Array.from({ length: 8 }, () => null));

  for (let c = 0; c < 8; c += 1) {
    const pieceType = backRank[c]!;
    board[0]![c] = { color: 'b', type: pieceType };
    board[1]![c] = { color: 'b', type: 'P' };
    board[6]![c] = { color: 'w', type: 'P' };
    board[7]![c] = { color: 'w', type: pieceType };
  }

  return {
    board,
    turn: 'w',
    castling: { wK: true, wQ: true, bK: true, bQ: true },
    enPassant: null,
    halfMoveClock: 0,
    moveCount: 1,
  };
}

export function findKing(board: ChessBoard, color: ChessColor): ChessCoord | null {
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const p = board[r]?.[c];
      if (p && p.color === color && p.type === 'K') {
        return { r, c };
      }
    }
  }
  return null;
}

export function isSquareAttacked(
  board: ChessBoard,
  targetR: number,
  targetC: number,
  byColor: ChessColor,
): boolean {
  // Pawn attacks
  const pawnSourceRow = byColor === 'w' ? targetR + 1 : targetR - 1;
  if (inBounds(pawnSourceRow, targetC - 1)) {
    const p = board[pawnSourceRow]?.[targetC - 1];
    if (p && p.color === byColor && p.type === 'P') return true;
  }
  if (inBounds(pawnSourceRow, targetC + 1)) {
    const p = board[pawnSourceRow]?.[targetC + 1];
    if (p && p.color === byColor && p.type === 'P') return true;
  }

  // Knight attacks
  const knightDeltas: readonly [number, number][] = [
    [-2, -1],
    [-2, 1],
    [-1, -2],
    [-1, 2],
    [1, -2],
    [1, 2],
    [2, -1],
    [2, 1],
  ];
  for (const [dr, dc] of knightDeltas) {
    const nr = targetR + dr;
    const nc = targetC + dc;
    if (!inBounds(nr, nc)) continue;
    const p = board[nr]?.[nc];
    if (p && p.color === byColor && p.type === 'N') return true;
  }

  // King attacks
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const nr = targetR + dr;
      const nc = targetC + dc;
      if (!inBounds(nr, nc)) continue;
      const p = board[nr]?.[nc];
      if (p && p.color === byColor && p.type === 'K') return true;
    }
  }

  // Orthogonal rays (R / Q)
  const orthoDirs: readonly [number, number][] = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  for (const [dr, dc] of orthoDirs) {
    for (let step = 1; step < 8; step += 1) {
      const nr = targetR + dr * step;
      const nc = targetC + dc * step;
      if (!inBounds(nr, nc)) break;
      const p = board[nr]?.[nc];
      if (!p) continue;
      if (p.color === byColor && (p.type === 'R' || p.type === 'Q')) return true;
      break;
    }
  }

  // Diagonal rays (B / Q)
  const diagDirs: readonly [number, number][] = [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ];
  for (const [dr, dc] of diagDirs) {
    for (let step = 1; step < 8; step += 1) {
      const nr = targetR + dr * step;
      const nc = targetC + dc * step;
      if (!inBounds(nr, nc)) break;
      const p = board[nr]?.[nc];
      if (!p) continue;
      if (p.color === byColor && (p.type === 'B' || p.type === 'Q')) return true;
      break;
    }
  }

  return false;
}

export function isInCheck(board: ChessBoard, color: ChessColor): boolean {
  const king = findKing(board, color);
  if (!king) return false;
  const enemy: ChessColor = color === 'w' ? 'b' : 'w';
  return isSquareAttacked(board, king.r, king.c, enemy);
}

function getPseudoMovesForPiece(state: ChessState, r: number, c: number): ChessMove[] {
  const piece = state.board[r]?.[c];
  if (!piece) return [];

  const moves: ChessMove[] = [];
  const color = piece.color;
  const enemy: ChessColor = color === 'w' ? 'b' : 'w';

  if (piece.type === 'P') {
    const dir = color === 'w' ? -1 : 1;
    const startRow = color === 'w' ? 6 : 1;
    const promoRow = color === 'w' ? 0 : 7;

    const pushPawnMove = (toR: number, toC: number, isEnPassant = false) => {
      if (toR === promoRow) {
        moves.push({ from: { r, c }, to: { r: toR, c: toC }, promotion: 'Q' });
        moves.push({ from: { r, c }, to: { r: toR, c: toC }, promotion: 'R' });
        moves.push({ from: { r, c }, to: { r: toR, c: toC }, promotion: 'B' });
        moves.push({ from: { r, c }, to: { r: toR, c: toC }, promotion: 'N' });
      } else {
        moves.push({
          from: { r, c },
          to: { r: toR, c: toC },
          ...(isEnPassant ? { isEnPassant: true } : {}),
        });
      }
    };

    const oneAhead = r + dir;
    if (inBounds(oneAhead, c) && !state.board[oneAhead]?.[c]) {
      pushPawnMove(oneAhead, c);
      const twoAhead = r + dir * 2;
      if (r === startRow && inBounds(twoAhead, c) && !state.board[twoAhead]?.[c]) {
        moves.push({ from: { r, c }, to: { r: twoAhead, c } });
      }
    }

    for (const dc of [-1, 1]) {
      const capR = r + dir;
      const capC = c + dc;
      if (!inBounds(capR, capC)) continue;
      const target = state.board[capR]?.[capC];
      if (target && target.color === enemy) {
        pushPawnMove(capR, capC);
      } else if (state.enPassant && state.enPassant.r === capR && state.enPassant.c === capC) {
        pushPawnMove(capR, capC, true);
      }
    }
    return moves;
  }

  if (piece.type === 'N') {
    const jumps: readonly [number, number][] = [
      [-2, -1],
      [-2, 1],
      [-1, -2],
      [-1, 2],
      [1, -2],
      [1, 2],
      [2, -1],
      [2, 1],
    ];
    for (const [dr, dc] of jumps) {
      const nr = r + dr;
      const nc = c + dc;
      if (!inBounds(nr, nc)) continue;
      const target = state.board[nr]?.[nc];
      if (!target || target.color === enemy) {
        moves.push({ from: { r, c }, to: { r: nr, c: nc } });
      }
    }
    return moves;
  }

  if (piece.type === 'B' || piece.type === 'R' || piece.type === 'Q') {
    const dirs: Array<[number, number]> = [];
    if (piece.type === 'B' || piece.type === 'Q') {
      dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
    }
    if (piece.type === 'R' || piece.type === 'Q') {
      dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
    }
    for (const [dr, dc] of dirs) {
      for (let step = 1; step < 8; step += 1) {
        const nr = r + dr * step;
        const nc = c + dc * step;
        if (!inBounds(nr, nc)) break;
        const target = state.board[nr]?.[nc];
        if (!target) {
          moves.push({ from: { r, c }, to: { r: nr, c: nc } });
        } else {
          if (target.color === enemy) {
            moves.push({ from: { r, c }, to: { r: nr, c: nc } });
          }
          break;
        }
      }
    }
    return moves;
  }

  // King
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (!inBounds(nr, nc)) continue;
      const target = state.board[nr]?.[nc];
      if (!target || target.color === enemy) {
        moves.push({ from: { r, c }, to: { r: nr, c: nc } });
      }
    }
  }

  // Castling
  const homeRow = color === 'w' ? 7 : 0;
  if (r === homeRow && c === 4 && !isSquareAttacked(state.board, homeRow, 4, enemy)) {
    const canKingSide = color === 'w' ? state.castling.wK : state.castling.bK;
    const rookK = state.board[homeRow]?.[7];
    if (
      canKingSide &&
      rookK?.color === color &&
      rookK.type === 'R' &&
      !state.board[homeRow]?.[5] &&
      !state.board[homeRow]?.[6] &&
      !isSquareAttacked(state.board, homeRow, 5, enemy) &&
      !isSquareAttacked(state.board, homeRow, 6, enemy)
    ) {
      moves.push({ from: { r, c }, to: { r: homeRow, c: 6 }, isCastle: 'K' });
    }

    const canQueenSide = color === 'w' ? state.castling.wQ : state.castling.bQ;
    const rookQ = state.board[homeRow]?.[0];
    if (
      canQueenSide &&
      rookQ?.color === color &&
      rookQ.type === 'R' &&
      !state.board[homeRow]?.[1] &&
      !state.board[homeRow]?.[2] &&
      !state.board[homeRow]?.[3] &&
      !isSquareAttacked(state.board, homeRow, 3, enemy) &&
      !isSquareAttacked(state.board, homeRow, 2, enemy)
    ) {
      moves.push({ from: { r, c }, to: { r: homeRow, c: 2 }, isCastle: 'Q' });
    }
  }

  return moves;
}

export function applyChessMove(state: ChessState, move: ChessMove): ChessState {
  const board = cloneChessBoard(state.board);
  const moving = board[move.from.r]?.[move.from.c];
  if (!moving) return state;

  const target = board[move.to.r]?.[move.to.c];
  const isCapture = Boolean(target) || Boolean(move.isEnPassant);

  board[move.from.r]![move.from.c] = null;

  if (move.isEnPassant) {
    board[move.from.r]![move.to.c] = null;
  }

  if (move.isCastle === 'K') {
    const rook = board[move.from.r]?.[7] ?? null;
    board[move.from.r]![7] = null;
    board[move.from.r]![5] = rook;
  } else if (move.isCastle === 'Q') {
    const rook = board[move.from.r]?.[0] ?? null;
    board[move.from.r]![0] = null;
    board[move.from.r]![3] = rook;
  }

  board[move.to.r]![move.to.c] = move.promotion
    ? { color: moving.color, type: move.promotion }
    : moving;

  const castling: CastlingRights = { ...state.castling };
  if (moving.type === 'K') {
    if (moving.color === 'w') {
      castling.wK = false;
      castling.wQ = false;
    } else {
      castling.bK = false;
      castling.bQ = false;
    }
  }
  if (moving.type === 'R') {
    if (move.from.r === 7 && move.from.c === 0) castling.wQ = false;
    if (move.from.r === 7 && move.from.c === 7) castling.wK = false;
    if (move.from.r === 0 && move.from.c === 0) castling.bQ = false;
    if (move.from.r === 0 && move.from.c === 7) castling.bK = false;
  }
  if (target?.type === 'R') {
    if (move.to.r === 7 && move.to.c === 0) castling.wQ = false;
    if (move.to.r === 7 && move.to.c === 7) castling.wK = false;
    if (move.to.r === 0 && move.to.c === 0) castling.bQ = false;
    if (move.to.r === 0 && move.to.c === 7) castling.bK = false;
  }

  let enPassant: ChessCoord | null = null;
  if (moving.type === 'P' && Math.abs(move.to.r - move.from.r) === 2) {
    enPassant = { r: (move.from.r + move.to.r) / 2, c: move.from.c };
  }

  const nextTurn: ChessColor = state.turn === 'w' ? 'b' : 'w';
  return {
    board,
    turn: nextTurn,
    castling,
    enPassant,
    halfMoveClock: moving.type === 'P' || isCapture ? 0 : state.halfMoveClock + 1,
    moveCount: state.turn === 'b' ? state.moveCount + 1 : state.moveCount,
  };
}

export function getLegalChessMoves(state: ChessState, r: number, c: number): ChessMove[] {
  const piece = state.board[r]?.[c];
  if (!piece || piece.color !== state.turn) return [];
  const pseudo = getPseudoMovesForPiece(state, r, c);
  return pseudo.filter((move) => {
    const nextState = applyChessMove(state, move);
    return !isInCheck(nextState.board, piece.color);
  });
}

export function getAllLegalChessMoves(state: ChessState): ChessMove[] {
  const all: ChessMove[] = [];
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const p = state.board[r]?.[c];
      if (p && p.color === state.turn) {
        all.push(...getLegalChessMoves(state, r, c));
      }
    }
  }
  return all;
}

export function getChessStatus(state: ChessState): ChessGameStatus {
  const legal = getAllLegalChessMoves(state);
  const checked = isInCheck(state.board, state.turn);
  if (legal.length === 0) {
    return checked ? 'checkmate' : 'stalemate';
  }
  return checked ? 'check' : 'playing';
}

export function formatChessMove(move: ChessMove, pieceType: ChessPieceType): string {
  if (move.isCastle === 'K') return 'O-O';
  if (move.isCastle === 'Q') return 'O-O-O';
  const files = 'abcdefgh';
  const fromFile = files[move.from.c] ?? 'a';
  const fromRank = String(8 - move.from.r);
  const toFile = files[move.to.c] ?? 'a';
  const toRank = String(8 - move.to.r);
  const prefix = pieceType === 'P' ? '' : pieceType;
  const promo = move.promotion ? `=${move.promotion}` : '';
  return `${prefix}${fromFile}${fromRank}→${toFile}${toRank}${promo}`;
}

function evaluateBoard(board: ChessBoard, perspective: ChessColor): number {
  let score = 0;
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const piece = board[r]?.[c];
      if (!piece) continue;
      let val = PIECE_VALUES[piece.type];
      const pstRow = piece.color === 'w' ? r : 7 - r;
      if (piece.type === 'P') {
        val += PAWN_PST[pstRow]?.[c] ?? 0;
      } else if (piece.type === 'N') {
        val += KNIGHT_PST[pstRow]?.[c] ?? 0;
      } else if (piece.type === 'B' || piece.type === 'Q') {
        const centerBonus = 3.5 - Math.abs(3.5 - r) * 0.5 - Math.abs(3.5 - c) * 0.5;
        val += Math.round(centerBonus * 8);
      }
      score += piece.color === perspective ? val : -val;
    }
  }
  return score;
}

function orderMoves(state: ChessState, moves: ChessMove[]): ChessMove[] {
  return [...moves].sort((a, b) => {
    const capA = state.board[a.to.r]?.[a.to.c];
    const capB = state.board[b.to.r]?.[b.to.c];
    const scoreA = (capA ? PIECE_VALUES[capA.type] : 0) + (a.promotion ? 800 : 0);
    const scoreB = (capB ? PIECE_VALUES[capB.type] : 0) + (b.promotion ? 800 : 0);
    return scoreB - scoreA;
  });
}

function minimaxChess(
  state: ChessState,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  aiColor: ChessColor,
): number {
  const legal = getAllLegalChessMoves(state);
  if (legal.length === 0) {
    if (isInCheck(state.board, state.turn)) {
      return state.turn === aiColor ? -50_000 - depth : 50_000 + depth;
    }
    return 0;
  }
  if (depth === 0) {
    return evaluateBoard(state.board, aiColor);
  }

  const ordered = orderMoves(state, legal);
  if (maximizing) {
    let best = -Infinity;
    for (const move of ordered) {
      const next = applyChessMove(state, move);
      const val = minimaxChess(next, depth - 1, alpha, beta, false, aiColor);
      if (val > best) best = val;
      if (best > alpha) alpha = best;
      if (beta <= alpha) break;
    }
    return best;
  }

  let best = Infinity;
  for (const move of ordered) {
    const next = applyChessMove(state, move);
    const val = minimaxChess(next, depth - 1, alpha, beta, true, aiColor);
    if (val < best) best = val;
    if (best < beta) beta = best;
    if (beta <= alpha) break;
  }
  return best;
}

export function getChessAiMove(
  state: ChessState,
  difficulty: ChessDifficulty,
  rng: () => number = Math.random,
): ChessMove | null {
  const legal = orderMoves(state, getAllLegalChessMoves(state));
  if (legal.length === 0) return null;

  // Deduplicate promotion choices to Queen for faster AI search
  const filtered = legal.filter((m) => !m.promotion || m.promotion === 'Q');
  const pool = filtered.length > 0 ? filtered : legal;

  if (difficulty === 'easy') {
    const scored = pool.map((move) => {
      const next = applyChessMove(state, move);
      return { move, score: evaluateBoard(next.board, state.turn) + rng() * 140 };
    });
    scored.sort((a, b) => b.score - a.score);
    const topIndex = scored.length > 1 && rng() < 0.35 ? 1 : 0;
    return scored[topIndex]?.move ?? pool[0] ?? null;
  }

  const depth = difficulty === 'hard' ? 3 : 2;
  const aiColor = state.turn;
  let bestScore = -Infinity;
  let bestMoves: ChessMove[] = [];

  for (const move of pool) {
    const next = applyChessMove(state, move);
    const score = minimaxChess(next, depth - 1, -Infinity, Infinity, false, aiColor);
    if (score > bestScore) {
      bestScore = score;
      bestMoves = [move];
    } else if (score === bestScore) {
      bestMoves.push(move);
    }
  }

  return bestMoves[Math.floor(rng() * bestMoves.length)] ?? pool[0] ?? null;
}
