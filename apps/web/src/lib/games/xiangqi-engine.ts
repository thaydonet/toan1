export type XiangqiColor = 'r' | 'b';
export type XiangqiPieceType = 'K' | 'A' | 'E' | 'R' | 'H' | 'C' | 'P';
export type XiangqiDifficulty = 'easy' | 'medium' | 'hard' | 'master';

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

export interface XiangqiAnalysis {
  move: XiangqiMove | null;
  /** Evaluation from the point of view of the side that is moving. */
  score: number;
  depth: number;
  nodes: number;
  timeMs: number;
  legalMoves: number;
}

/**
 * Biến thể luật. Cờ úp cho phép Sĩ và Tượng qua sông để tham chiến
 * ("Sĩ chiến", "Tượng chiến"); cờ tướng chuẩn giữ nguyên luật cũ.
 */
export interface XiangqiVariant {
  /** Sĩ đi chéo 1 ô và được phép qua sông. */
  advisorCrossesRiver?: boolean;
  /** Tượng đi chéo 2 ô và được phép qua sông. */
  elephantCrossesRiver?: boolean;
  /**
   * Các ô (chỉ số hàng * 9 + cột) mà quân Sĩ đang đứng chỉ được đi trong cung
   * ở nước kế tiếp. Dùng cho quân Sĩ úp ở nước đầu tiên: chỉ được đi lên ô
   * giữa cung phía trên Tướng, không đi chéo ra ngoài.
   */
  advisorPalaceOnlyFrom?: readonly number[];
}

export const XIANGQI_STANDARD_VARIANT: XiangqiVariant = {};
export const XIANGQI_UPSIDE_DOWN_VARIANT: XiangqiVariant = {
  advisorCrossesRiver: true,
  elephantCrossesRiver: true,
};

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

export const XIANGQI_PIECE_VALUES: Record<XiangqiPieceType, number> = {
  K: 100_000,
  R: 900,
  C: 450,
  H: 420,
  E: 200,
  A: 200,
  P: 100,
};

const ROWS = 10;
const COLS = 9;
const BOARD_SIZE = ROWS * COLS;

type Side = 1 | -1;

const KING = 1;
const ADVISOR = 2;
const ELEPHANT = 3;
const ROOK = 4;
const HORSE = 5;
const CANNON = 6;
const PAWN = 7;

const PIECE_CODE: Record<XiangqiPieceType, number> = {
  K: KING,
  A: ADVISOR,
  E: ELEPHANT,
  R: ROOK,
  H: HORSE,
  C: CANNON,
  P: PAWN,
};

/** Material + positional value used by the search, indexed by internal piece code. */
const PIECE_VALUE: Record<number, number> = {
  [KING]: 1_000_000,
  [ADVISOR]: 200,
  [ELEPHANT]: 200,
  [ROOK]: 900,
  [HORSE]: 420,
  [CANNON]: 450,
  [PAWN]: 100,
};

const KING_DIRS: readonly (readonly [number, number])[] = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

const DIAGONAL_DIRS: readonly (readonly [number, number])[] = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
];

const ELEPHANT_DIRS: readonly (readonly [number, number])[] = [
  [-2, -2],
  [-2, 2],
  [2, -2],
  [2, 2],
];

const ORTHOGONAL_DIRS: readonly (readonly [number, number])[] = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

const HORSE_STEPS: readonly {
  dr: number;
  dc: number;
  legR: number;
  legC: number;
}[] = [
  { dr: -2, dc: -1, legR: -1, legC: 0 },
  { dr: -2, dc: 1, legR: -1, legC: 0 },
  { dr: 2, dc: -1, legR: 1, legC: 0 },
  { dr: 2, dc: 1, legR: 1, legC: 0 },
  { dr: -1, dc: -2, legR: 0, legC: -1 },
  { dr: 1, dc: -2, legR: 0, legC: -1 },
  { dr: -1, dc: 2, legR: 0, legC: 1 },
  { dr: 1, dc: 2, legR: 0, legC: 1 },
];

function rowOf(index: number): number {
  return (index / COLS) | 0;
}

function colOf(index: number): number {
  return index % COLS;
}

function indexOf(r: number, c: number): number {
  return r * COLS + c;
}

function inBoard(r: number, c: number): boolean {
  return r >= 0 && r < ROWS && c >= 0 && c < COLS;
}

function inPalace(r: number, c: number, side: Side): boolean {
  if (c < 3 || c > 5) return false;
  return side === 1 ? r >= 7 && r <= 9 : r >= 0 && r <= 2;
}

function sideOf(color: XiangqiColor): Side {
  return color === 'r' ? 1 : -1;
}

function sideSign(code: number): Side {
  return code > 0 ? 1 : -1;
}

function boardToFlat(board: XiangqiBoard): Int8Array {
  const flat = new Int8Array(BOARD_SIZE);
  for (let r = 0; r < ROWS; r += 1) {
    const row = board[r];
    if (!row) continue;
    for (let c = 0; c < COLS; c += 1) {
      const piece = row[c];
      if (!piece) continue;
      const code = PIECE_CODE[piece.type];
      flat[indexOf(r, c)] = piece.color === 'r' ? code : -code;
    }
  }
  return flat;
}

function decodeMove(move: number): XiangqiMove {
  const from = move & 0x7f;
  const to = move >>> 7;
  return {
    from: { r: rowOf(from), c: colOf(from) },
    to: { r: rowOf(to), c: colOf(to) },
  };
}

/** Cheap encoding: 7 bits for the origin square + remaining bits for the destination. */
function encodeMove(from: number, to: number): number {
  return (from & 0x7f) | (to << 7);
}

export function cloneXiangqiBoard(board: XiangqiBoard): XiangqiBoard {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

export function createInitialXiangqiState(): XiangqiState {
  const board: XiangqiBoard = Array.from({ length: ROWS }, () =>
    Array.from({ length: COLS }, () => null),
  );

  const placeBack = (row: number, color: XiangqiColor) => {
    const order: readonly XiangqiPieceType[] = ['R', 'H', 'E', 'A', 'K', 'A', 'E', 'H', 'R'];
    for (let c = 0; c < COLS; c += 1) {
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
      const piece = board[r]?.[c];
      if (piece && piece.color === color && piece.type === 'K') {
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

function pushPseudoMove(
  flat: Int8Array,
  from: number,
  to: number,
  side: Side,
  out: number[],
): void {
  const target = flat[to]!;
  if (target === 0 || sideSign(target) !== side) {
    out.push(encodeMove(from, to));
  }
}

function generatePieceMoves(
  flat: Int8Array,
  from: number,
  side: Side,
  out: number[],
  variant: XiangqiVariant = XIANGQI_STANDARD_VARIANT,
): void {
  const code = flat[from]!;
  if (code === 0 || sideSign(code) !== side) return;

  const type = Math.abs(code);
  const r = rowOf(from);
  const c = colOf(from);

  if (type === KING) {
    for (const [dr, dc] of KING_DIRS) {
      const nr = r + dr;
      const nc = c + dc;
      if (!inPalace(nr, nc, side)) continue;
      pushPseudoMove(flat, from, indexOf(nr, nc), side, out);
    }
    return;
  }

  if (type === ADVISOR) {
    const palaceOnly =
      !variant.advisorCrossesRiver || variant.advisorPalaceOnlyFrom?.includes(from) === true;
    for (const [dr, dc] of DIAGONAL_DIRS) {
      const nr = r + dr;
      const nc = c + dc;
      if (!inBoard(nr, nc)) continue;
      if (palaceOnly && !inPalace(nr, nc, side)) continue;
      pushPseudoMove(flat, from, indexOf(nr, nc), side, out);
    }
    return;
  }

  if (type === ELEPHANT) {
    for (const [dr, dc] of ELEPHANT_DIRS) {
      const nr = r + dr;
      const nc = c + dc;
      if (!inBoard(nr, nc)) continue;
      // Trong cờ tướng chuẩn, Tượng không được qua sông.
      if (!variant.elephantCrossesRiver) {
        if (side === 1 ? nr < 5 : nr > 4) continue;
      }
      const eye = indexOf(r + dr / 2, c + dc / 2);
      if (flat[eye] !== 0) continue;
      pushPseudoMove(flat, from, indexOf(nr, nc), side, out);
    }
    return;
  }

  if (type === HORSE) {
    for (const step of HORSE_STEPS) {
      const nr = r + step.dr;
      const nc = c + step.dc;
      if (!inBoard(nr, nc)) continue;
      if (flat[indexOf(r + step.legR, c + step.legC)] !== 0) continue;
      pushPseudoMove(flat, from, indexOf(nr, nc), side, out);
    }
    return;
  }

  if (type === ROOK) {
    for (const [dr, dc] of ORTHOGONAL_DIRS) {
      let nr = r + dr;
      let nc = c + dc;
      while (inBoard(nr, nc)) {
        const to = indexOf(nr, nc);
        const target = flat[to]!;
        if (target === 0) {
          out.push(encodeMove(from, to));
        } else {
          if (sideSign(target) !== side) out.push(encodeMove(from, to));
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
    return;
  }

  if (type === CANNON) {
    for (const [dr, dc] of ORTHOGONAL_DIRS) {
      let nr = r + dr;
      let nc = c + dc;
      let screenFound = false;
      while (inBoard(nr, nc)) {
        const to = indexOf(nr, nc);
        const target = flat[to]!;
        if (!screenFound) {
          if (target === 0) {
            out.push(encodeMove(from, to));
          } else {
            screenFound = true;
          }
        } else if (target !== 0) {
          if (sideSign(target) !== side) out.push(encodeMove(from, to));
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
    return;
  }

  // Pawn
  const forwardDr = -side;
  const forwardR = r + forwardDr;
  if (inBoard(forwardR, c)) {
    pushPseudoMove(flat, from, indexOf(forwardR, c), side, out);
  }
  const crossedRiver = side === 1 ? r <= 4 : r >= 5;
  if (crossedRiver) {
    if (c > 0) pushPseudoMove(flat, from, indexOf(r, c - 1), side, out);
    if (c < COLS - 1) pushPseudoMove(flat, from, indexOf(r, c + 1), side, out);
  }
}

function generatePseudoMoves(
  flat: Int8Array,
  side: Side,
  out: number[],
  variant: XiangqiVariant = XIANGQI_STANDARD_VARIANT,
): void {
  for (let i = 0; i < BOARD_SIZE; i += 1) {
    const code = flat[i]!;
    if (code === 0 || sideSign(code) !== side) continue;
    generatePieceMoves(flat, i, side, out, variant);
  }
}

function doMove(flat: Int8Array, move: number): number {
  const from = move & 0x7f;
  const to = move >>> 7;
  const captured = flat[to]!;
  flat[to] = flat[from]!;
  flat[from] = 0;
  return captured;
}

function undoMove(flat: Int8Array, move: number, captured: number): void {
  const from = move & 0x7f;
  const to = move >>> 7;
  flat[from] = flat[to]!;
  flat[to] = captured;
}

function findKingIndex(flat: Int8Array, side: Side): number {
  const rStart = side === 1 ? 7 : 0;
  const rEnd = side === 1 ? 9 : 2;
  for (let r = rStart; r <= rEnd; r += 1) {
    for (let c = 3; c <= 5; c += 1) {
      const index = indexOf(r, c);
      if (flat[index] === side * KING) return index;
    }
  }
  return -1;
}

function isSquareAttacked(
  flat: Int8Array,
  target: number,
  bySide: Side,
  variant: XiangqiVariant = XIANGQI_STANDARD_VARIANT,
): boolean {
  const r = rowOf(target);
  const c = colOf(target);

  // Pawn attacking straight forward.
  const pawn = bySide * PAWN;
  const forwardR = r + bySide;
  if (forwardR >= 0 && forwardR < ROWS && flat[indexOf(forwardR, c)] === pawn) {
    return true;
  }

  // Pawn attacking sideways (only after crossing the river).
  const crossedRiver = bySide === 1 ? r <= 4 : r >= 5;
  if (crossedRiver) {
    if (c > 0 && flat[indexOf(r, c - 1)] === pawn) return true;
    if (c < COLS - 1 && flat[indexOf(r, c + 1)] === pawn) return true;
  }

  // Sĩ chiến: Sĩ qua sông có thể chiếu Tướng bằng một bước chéo.
  if (variant.advisorCrossesRiver) {
    const advisor = bySide * ADVISOR;
    for (const [dr, dc] of DIAGONAL_DIRS) {
      const ar = r + dr;
      const ac = c + dc;
      if (inBoard(ar, ac) && flat[indexOf(ar, ac)] === advisor) return true;
    }
  }

  // Tượng chiến: Tượng qua sông chiếu Tướng chéo 2 ô, mắt Tượng phải trống.
  if (variant.elephantCrossesRiver) {
    const elephant = bySide * ELEPHANT;
    for (const [dr, dc] of ELEPHANT_DIRS) {
      const er = r + dr;
      const ec = c + dc;
      if (!inBoard(er, ec) || flat[indexOf(er, ec)] !== elephant) continue;
      if (flat[indexOf(r + dr / 2, c + dc / 2)] === 0) return true;
    }
  }

  // Horse attacks, including the blocking leg.
  const horse = bySide * HORSE;
  const horseCandidates: readonly (readonly [number, number])[] = [
    [-2, -1],
    [-2, 1],
    [2, -1],
    [2, 1],
    [-1, -2],
    [1, -2],
    [-1, 2],
    [1, 2],
  ];
  for (const [horseDr, horseDc] of horseCandidates) {
    const hr = r + horseDr;
    const hc = c + horseDc;
    if (!inBoard(hr, hc)) continue;
    if (flat[indexOf(hr, hc)] !== horse) continue;
    let legR: number;
    let legC: number;
    if (Math.abs(horseDr) === 2) {
      legR = hr - horseDr / 2;
      legC = hc;
    } else {
      legR = hr;
      legC = hc - horseDc / 2;
    }
    if (flat[indexOf(legR, legC)] === 0) return true;
  }

  // Rook / flying general / cannon rays.
  for (const [dr, dc] of ORTHOGONAL_DIRS) {
    let nr = r + dr;
    let nc = c + dc;
    let firstPiece = 0;
    while (inBoard(nr, nc)) {
      const code = flat[indexOf(nr, nc)]!;
      if (code !== 0) {
        firstPiece = code;
        break;
      }
      nr += dr;
      nc += dc;
    }
    if (firstPiece === 0) continue;

    if (firstPiece === bySide * ROOK) return true;
    // Generals may never face each other on an open file.
    if (dr !== 0 && firstPiece === bySide * KING) return true;

    // A cannon needs exactly one screen piece before the captured target.
    nr += dr;
    nc += dc;
    while (inBoard(nr, nc)) {
      const code = flat[indexOf(nr, nc)]!;
      if (code !== 0) {
        if (code === bySide * CANNON) return true;
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  return false;
}

function isInCheck(
  flat: Int8Array,
  side: Side,
  variant: XiangqiVariant = XIANGQI_STANDARD_VARIANT,
): boolean {
  const king = findKingIndex(flat, side);
  if (king < 0) return true;
  return isSquareAttacked(flat, king, -side as Side, variant);
}

function generateLegalMoves(
  flat: Int8Array,
  side: Side,
  capturesOnly = false,
  variant: XiangqiVariant = XIANGQI_STANDARD_VARIANT,
): number[] {
  const pseudo: number[] = [];
  generatePseudoMoves(flat, side, pseudo, variant);
  const legal: number[] = [];
  for (const move of pseudo) {
    const to = move >>> 7;
    if (capturesOnly && flat[to] === 0) continue;
    const captured = doMove(flat, move);
    if (!isInCheck(flat, side, variant)) legal.push(move);
    undoMove(flat, move, captured);
  }
  return legal;
}

export function isXiangqiInCheck(
  board: XiangqiBoard,
  color: XiangqiColor,
  variant: XiangqiVariant = XIANGQI_STANDARD_VARIANT,
): boolean {
  return isInCheck(boardToFlat(board), sideOf(color), variant);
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

export function getLegalXiangqiMoves(
  state: XiangqiState,
  r: number,
  c: number,
  variant: XiangqiVariant = XIANGQI_STANDARD_VARIANT,
): XiangqiMove[] {
  const piece = state.board[r]?.[c];
  if (!piece || piece.color !== state.turn) return [];
  const side = sideOf(piece.color);
  const flat = boardToFlat(state.board);
  const from = indexOf(r, c);
  const pseudo: number[] = [];
  generatePieceMoves(flat, from, side, pseudo, variant);
  const legal: number[] = [];
  for (const move of pseudo) {
    const captured = doMove(flat, move);
    if (!isInCheck(flat, side, variant)) legal.push(move);
    undoMove(flat, move, captured);
  }
  return legal.map(decodeMove);
}

export function getAllLegalXiangqiMoves(
  state: XiangqiState,
  variant: XiangqiVariant = XIANGQI_STANDARD_VARIANT,
): XiangqiMove[] {
  return generateLegalMoves(boardToFlat(state.board), sideOf(state.turn), false, variant).map(
    decodeMove,
  );
}

export function getXiangqiStatus(
  state: XiangqiState,
  variant: XiangqiVariant = XIANGQI_STANDARD_VARIANT,
): XiangqiStatus {
  const flat = boardToFlat(state.board);
  const side = sideOf(state.turn);
  const legal = generateLegalMoves(flat, side, false, variant);
  const checked = isInCheck(flat, side, variant);
  if (legal.length === 0) {
    return checked ? 'checkmate' : 'stalemate';
  }
  return checked ? 'check' : 'playing';
}

export function formatXiangqiMove(move: XiangqiMove, piece: XiangqiPiece): string {
  const label = XIANGQI_PIECE_LABELS[piece.color][piece.type].vi;
  return `${label} (${move.from.c + 1},${move.from.r + 1}) → (${move.to.c + 1},${move.to.r + 1})`;
}

// ---------------------------------------------------------------------------
// Search engine: Zobrist hashing + iterative deepening alpha-beta + quiescence.
// ---------------------------------------------------------------------------

const MATE = 1_000_000;
const MATE_THRESHOLD = MATE - 1_000;
const INF = MATE * 2;
const QUIESCENCE_DEPTH = 4;

const TT_BITS = 18;
const TT_SIZE = 1 << TT_BITS;
const TT_MASK = TT_SIZE - 1;
const TT_EXACT = 0;
const TT_LOWER = 1;
const TT_UPPER = 2;

const TT_GEN = new Uint16Array(TT_SIZE);
const TT_KEY = new Int32Array(TT_SIZE);
const TT_DEPTH = new Int8Array(TT_SIZE);
const TT_SCORE = new Int32Array(TT_SIZE);
const TT_MOVE = new Int32Array(TT_SIZE);
const TT_FLAG = new Uint8Array(TT_SIZE);
let ttGeneration = 0;

function nextGeneration(): number {
  ttGeneration = (ttGeneration + 1) & 0xffff;
  if (ttGeneration === 0) ttGeneration = 1;
  return ttGeneration;
}

function createZobrist(): Int32Array {
  const table = new Int32Array(15 * BOARD_SIZE);
  let state = 0x1a2b3c4d;
  for (let i = 0; i < table.length; i += 1) {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state |= 0;
    table[i] = state;
  }
  return table;
}

const ZOBRIST = createZobrist();
const ZOBRIST_SIDE = (() => {
  let state = 0x51ed270b;
  state ^= state << 13;
  state ^= state >>> 17;
  state ^= state << 5;
  return state | 0;
})();

function zobristIndex(code: number, square: number): number {
  return (code + 7) * BOARD_SIZE + square;
}

function hashBoard(flat: Int8Array, side: Side): number {
  let hash = side === 1 ? ZOBRIST_SIDE : 0;
  for (let i = 0; i < BOARD_SIZE; i += 1) {
    const code = flat[i]!;
    if (code !== 0) hash ^= ZOBRIST[zobristIndex(code, i)]!;
  }
  return hash | 0;
}

function xorMoveHash(
  hash: number,
  from: number,
  to: number,
  moving: number,
  captured: number,
): number {
  let next = hash;
  next ^= ZOBRIST[zobristIndex(moving, from)]!;
  next ^= ZOBRIST[zobristIndex(moving, to)]!;
  if (captured !== 0) next ^= ZOBRIST[zobristIndex(captured, to)]!;
  next ^= ZOBRIST_SIDE;
  return next | 0;
}

interface SearchContext {
  flat: Int8Array;
  hash: number;
  nodes: number;
  stop: boolean;
  deadline: number;
  maxNodes: number;
  generation: number;
  killers: Int32Array;
  history: Int32Array;
  variant: XiangqiVariant;
}

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

function checkStop(ctx: SearchContext): boolean {
  if (ctx.stop) return true;
  if (ctx.nodes >= ctx.maxNodes || nowMs() >= ctx.deadline) {
    ctx.stop = true;
    return true;
  }
  return false;
}

function scoreToTable(score: number, ply: number): number {
  if (score > MATE_THRESHOLD) return score + ply;
  if (score < -MATE_THRESHOLD) return score - ply;
  return score;
}

function scoreFromTable(score: number, ply: number): number {
  if (score > MATE_THRESHOLD) return score - ply;
  if (score < -MATE_THRESHOLD) return score + ply;
  return score;
}

function storeTransposition(
  ctx: SearchContext,
  depth: number,
  score: number,
  move: number,
  flag: number,
  ply: number,
): void {
  const index = ctx.hash & TT_MASK;
  const samePosition = TT_GEN[index] === ctx.generation && TT_KEY[index] === ctx.hash;
  if (samePosition && TT_DEPTH[index]! > depth) return;

  TT_GEN[index] = ctx.generation;
  TT_KEY[index] = ctx.hash;
  TT_DEPTH[index] = depth;
  TT_SCORE[index] = scoreToTable(score, ply);
  TT_MOVE[index] = move;
  TT_FLAG[index] = flag;
}

function moveOrderScore(ctx: SearchContext, move: number, ttMove: number, ply: number): number {
  if (move === ttMove) return 1_000_000_000;

  const from = move & 0x7f;
  const to = move >>> 7;
  const captured = ctx.flat[to]!;
  if (captured !== 0) {
    const victim = PIECE_VALUE[Math.abs(captured)]!;
    const attacker = PIECE_VALUE[Math.abs(ctx.flat[from]!)]!;
    return 1_000_000 + victim * 10 - attacker;
  }

  const safePly = ply < 64 ? ply : 63;
  if (ctx.killers[safePly * 2] === move) return 900_000;
  if (ctx.killers[safePly * 2 + 1] === move) return 800_000;
  return ctx.history[from * BOARD_SIZE + to]!;
}

function orderMoves(ctx: SearchContext, moves: number[], ttMove: number, ply: number): void {
  const scored = moves.map((move) => ({
    move,
    score: moveOrderScore(ctx, move, ttMove, ply),
  }));
  scored.sort((a, b) => b.score - a.score);
  for (let i = 0; i < scored.length; i += 1) {
    moves[i] = scored[i]!.move;
  }
}

function positionBonus(type: number, r: number, c: number, isRed: boolean): number {
  // Normalise to red's perspective: row 0 = enemy back rank, row 9 = own back rank.
  const rr = isRed ? r : ROWS - 1 - r;
  const center = 4 - Math.abs(4 - c);

  if (type === PAWN) {
    let bonus = (6 - rr) * 9 + center * 4;
    if (rr <= 4) bonus += 30;
    if (rr === 0) bonus += 12;
    return bonus;
  }
  if (type === HORSE) {
    return center * 7 + Math.max(0, 6 - rr) * 5;
  }
  if (type === CANNON) {
    return center * 5 + Math.max(0, 6 - rr) * 2;
  }
  if (type === ROOK) {
    return center * 2 + (rr <= 4 ? 10 : 0);
  }
  if (type === ADVISOR || type === ELEPHANT) {
    return 8;
  }
  return 0;
}

function evaluate(flat: Int8Array, side: Side): number {
  let redScore = 0;
  for (let i = 0; i < BOARD_SIZE; i += 1) {
    const code = flat[i]!;
    if (code === 0) continue;
    const type = Math.abs(code);
    const value = PIECE_VALUE[type]! + positionBonus(type, rowOf(i), colOf(i), code > 0);
    redScore += code > 0 ? value : -value;
  }
  return side === 1 ? redScore : -redScore;
}

function quiescence(
  ctx: SearchContext,
  side: Side,
  alpha: number,
  beta: number,
  ply: number,
  qdepth: number,
): number {
  if (ctx.stop) return 0;
  ctx.nodes += 1;
  if ((ctx.nodes & 1023) === 0 && checkStop(ctx)) return 0;

  const inCheck = isInCheck(ctx.flat, side, ctx.variant);
  let bestScore = inCheck ? -MATE + ply : evaluate(ctx.flat, side);

  if (!inCheck) {
    if (bestScore >= beta) return bestScore;
    if (bestScore > alpha) alpha = bestScore;
  }

  if (qdepth <= 0) return bestScore;

  const moves = generateLegalMoves(ctx.flat, side, !inCheck, ctx.variant);
  if (moves.length === 0) {
    return inCheck ? -MATE + ply : bestScore;
  }

  orderMoves(ctx, moves, 0, ply);

  for (const move of moves) {
    const from = move & 0x7f;
    const to = move >>> 7;
    const moving = ctx.flat[from]!;
    const captured = doMove(ctx.flat, move);
    ctx.hash = xorMoveHash(ctx.hash, from, to, moving, captured);
    const score = -quiescence(ctx, -side as Side, -beta, -alpha, ply + 1, qdepth - 1);
    ctx.hash = xorMoveHash(ctx.hash, from, to, moving, captured);
    undoMove(ctx.flat, move, captured);

    if (ctx.stop) return 0;
    if (score > bestScore) bestScore = score;
    if (score > alpha) alpha = score;
    if (alpha >= beta) break;
  }

  return bestScore;
}

function search(
  ctx: SearchContext,
  side: Side,
  depth: number,
  ply: number,
  alpha: number,
  beta: number,
): number {
  if (ctx.stop) return 0;
  ctx.nodes += 1;
  if ((ctx.nodes & 1023) === 0 && checkStop(ctx)) return 0;

  if (depth <= 0) {
    return quiescence(ctx, side, alpha, beta, ply, QUIESCENCE_DEPTH);
  }

  const inCheck = isInCheck(ctx.flat, side, ctx.variant);
  // Extend forcing lines so the engine sees the reply to a check.
  if (inCheck && depth < 12) depth += 1;

  let ttMove = 0;
  {
    const index = ctx.hash & TT_MASK;
    if (TT_GEN[index] === ctx.generation && TT_KEY[index] === ctx.hash) {
      ttMove = TT_MOVE[index]!;
      const storedDepth = TT_DEPTH[index]!;
      if (storedDepth >= depth) {
        const storedScore = scoreFromTable(TT_SCORE[index]!, ply);
        const flag = TT_FLAG[index]!;
        if (flag === TT_EXACT) return storedScore;
        if (flag === TT_LOWER && storedScore >= beta) return storedScore;
        if (flag === TT_UPPER && storedScore <= alpha) return storedScore;
      }
    }
  }

  const moves = generateLegalMoves(ctx.flat, side, false, ctx.variant);
  if (moves.length === 0) {
    return -MATE + ply;
  }

  orderMoves(ctx, moves, ttMove, ply);

  const originalAlpha = alpha;
  let bestScore = -INF;
  let bestMove = 0;

  for (const move of moves) {
    const from = move & 0x7f;
    const to = move >>> 7;
    const moving = ctx.flat[from]!;
    const captured = doMove(ctx.flat, move);
    ctx.hash = xorMoveHash(ctx.hash, from, to, moving, captured);
    const score = -search(ctx, -side as Side, depth - 1, ply + 1, -beta, -alpha);
    ctx.hash = xorMoveHash(ctx.hash, from, to, moving, captured);
    undoMove(ctx.flat, move, captured);

    if (ctx.stop) return 0;
    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
    if (score > alpha) alpha = score;

    if (alpha >= beta) {
      if (captured === 0) {
        const safePly = ply < 64 ? ply : 63;
        ctx.killers[safePly * 2 + 1] = ctx.killers[safePly * 2]!;
        ctx.killers[safePly * 2] = move;
        const historyIndex = from * BOARD_SIZE + to;
        ctx.history[historyIndex] = Math.min(1_000_000, ctx.history[historyIndex]! + depth * depth);
      }
      break;
    }
  }

  if (!ctx.stop) {
    const flag = bestScore <= originalAlpha ? TT_UPPER : bestScore >= beta ? TT_LOWER : TT_EXACT;
    storeTransposition(ctx, depth, bestScore, bestMove, flag, ply);
  }

  return bestScore;
}

interface DifficultyConfig {
  maxDepth: number;
  timeMs: number;
  maxNodes: number;
  randomness: number;
}

const DIFFICULTY_CONFIG: Record<XiangqiDifficulty, DifficultyConfig> = {
  easy: { maxDepth: 2, timeMs: 120, maxNodes: 40_000, randomness: 150 },
  medium: { maxDepth: 5, timeMs: 550, maxNodes: 500_000, randomness: 0 },
  hard: { maxDepth: 6, timeMs: 1_200, maxNodes: 1_200_000, randomness: 0 },
  master: { maxDepth: 8, timeMs: 2_200, maxNodes: 2_000_000, randomness: 0 },
};

export interface XiangqiAnalysisOptions {
  /**
   * Lọc các nước đi gốc được phép xét (ví dụ giới hạn AI không bắt quân hoặc
   * không chiếu Tướng liên tục quá số lần cho phép). Không làm thay đổi luật
   * sinh nước đi bên trong tìm kiếm.
   */
  rootMoveFilter?: (move: XiangqiMove) => boolean;
}

export function analyzeXiangqiMove(
  state: XiangqiState,
  difficulty: XiangqiDifficulty,
  rng: () => number = Math.random,
  variant: XiangqiVariant = XIANGQI_STANDARD_VARIANT,
  options?: XiangqiAnalysisOptions,
): XiangqiAnalysis {
  const startedAt = nowMs();
  const side = sideOf(state.turn);
  const flat = boardToFlat(state.board);
  const legal = generateLegalMoves(flat, side, false, variant);
  if (options?.rootMoveFilter) {
    const filter = options.rootMoveFilter;
    for (let i = legal.length - 1; i >= 0; i -= 1) {
      if (!filter(decodeMove(legal[i]!))) legal.splice(i, 1);
    }
  }

  if (legal.length === 0) {
    return {
      move: null,
      score: isInCheck(flat, side, variant) ? -MATE : 0,
      depth: 0,
      nodes: 0,
      timeMs: 0,
      legalMoves: 0,
    };
  }

  const config = DIFFICULTY_CONFIG[difficulty] ?? DIFFICULTY_CONFIG.medium;
  const ctx: SearchContext = {
    flat,
    hash: hashBoard(flat, side),
    nodes: 0,
    stop: false,
    deadline: startedAt + config.timeMs,
    maxNodes: config.maxNodes,
    generation: nextGeneration(),
    killers: new Int32Array(128),
    history: new Int32Array(BOARD_SIZE * BOARD_SIZE),
    variant,
  };

  let bestMove = legal[0]!;
  let bestScore = 0;
  let completedDepth = 0;
  let previousBest = 0;
  let lastScores: { move: number; score: number }[] = [];

  for (let depth = 1; depth <= config.maxDepth; depth += 1) {
    let alpha = -INF;
    const beta = INF;
    let iterationBest = 0;
    let iterationScore = -INF;
    const iterationScores: { move: number; score: number }[] = [];

    orderMoves(ctx, legal, previousBest, 0);

    for (const move of legal) {
      const from = move & 0x7f;
      const to = move >>> 7;
      const moving = flat[from]!;
      const captured = doMove(flat, move);
      ctx.hash = xorMoveHash(ctx.hash, from, to, moving, captured);
      const score = -search(ctx, -side as Side, depth - 1, 1, -beta, -alpha);
      ctx.hash = xorMoveHash(ctx.hash, from, to, moving, captured);
      undoMove(flat, move, captured);

      if (ctx.stop) break;

      iterationScores.push({ move, score });
      if (score > iterationScore) {
        iterationScore = score;
        iterationBest = move;
      }
      if (score > alpha) alpha = score;
    }

    if (ctx.stop) break;
    if (iterationBest === 0) break;

    bestMove = iterationBest;
    bestScore = iterationScore;
    completedDepth = depth;
    previousBest = iterationBest;
    lastScores = iterationScores;

    if (Math.abs(bestScore) > MATE_THRESHOLD || legal.length === 1) break;
  }

  // If the clock expired on the very first iteration, fall back to a static search.
  if (completedDepth === 0) {
    let fallbackScore = -INF;
    for (const move of legal) {
      const captured = doMove(flat, move);
      const score = evaluate(flat, side);
      undoMove(flat, move, captured);
      if (score > fallbackScore) {
        fallbackScore = score;
        bestMove = move;
      }
    }
    bestScore = fallbackScore;
  }

  // Easy level deliberately picks among near-best moves so beginners see variety.
  if (config.randomness > 0 && lastScores.length > 1 && rng() < 0.4) {
    let top = lastScores[0]!;
    for (const entry of lastScores) {
      if (entry.score > top.score) top = entry;
    }
    const pool = lastScores.filter((entry) => entry.score >= top.score - config.randomness);
    const picked = pool[Math.floor(rng() * pool.length)] ?? top;
    bestMove = picked.move;
    bestScore = picked.score;
  }

  return {
    move: decodeMove(bestMove),
    score: bestScore,
    depth: completedDepth,
    nodes: ctx.nodes,
    timeMs: Math.max(0, Math.round(nowMs() - startedAt)),
    legalMoves: legal.length,
  };
}

export function getXiangqiAiMove(
  state: XiangqiState,
  difficulty: XiangqiDifficulty,
  rng: () => number = Math.random,
  variant: XiangqiVariant = XIANGQI_STANDARD_VARIANT,
): XiangqiMove | null {
  return analyzeXiangqiMove(state, difficulty, rng, variant).move;
}
