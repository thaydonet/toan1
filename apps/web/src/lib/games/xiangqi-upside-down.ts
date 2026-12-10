import {
  XIANGQI_UPSIDE_DOWN_VARIANT,
  applyXiangqiMove,
  getAllLegalXiangqiMoves,
  getXiangqiStatus,
  type XiangqiBoard,
  type XiangqiColor,
  type XiangqiMove,
  type XiangqiPiece,
  type XiangqiPieceType,
  type XiangqiState,
} from './xiangqi-engine';

const ROWS = 10;
const COLS = 9;

/** Sau 120 nước liên tiếp không ăn quân, ván cờ hòa. */
export const UPSIDE_DOWN_MAX_CAPTURELESS_PLIES = 120;

/** Cấm chiếu Tướng liên tục 10 lần: nước chiếu thứ 10 là nước không hợp lệ. */
export const UPSIDE_DOWN_MAX_CONSECUTIVE_CHECKS = 10;

/** Danh sách quân ở hàng cuối theo đúng thứ tự cột 0 → 8. */
const BACK_RANK_ORDER: readonly XiangqiPieceType[] = ['R', 'H', 'E', 'A', 'K', 'A', 'E', 'H', 'R'];

/** Danh sách 15 quân úp của mỗi bên (mọi quân trừ Tướng). */
export const UPSIDE_DOWN_POOL: readonly XiangqiPieceType[] = [
  'R',
  'R',
  'H',
  'H',
  'C',
  'C',
  'P',
  'P',
  'P',
  'P',
  'P',
  'E',
  'E',
  'A',
  'A',
];

export type HiddenTruthBoard = (XiangqiPieceType | null)[][];

/** Bộ đếm luật cờ úp: hòa sau 120 nước không ăn quân và cấm chiếu 10 lần liên tiếp. */
export interface UpsideDownRules {
  /** Số nước liên tiếp chưa có quân nào bị ăn (tính chung cả 2 bên). */
  capturelessPlies: number;
  /** Số nước liên tiếp mỗi bên đang chiếu Tướng đối phương. */
  checkStreak: Record<XiangqiColor, number>;
}

export interface UpsideDownLayout {
  state: XiangqiState;
  /** Danh tính thật của từng quân (kể cả quân đã lật). */
  truth: HiddenTruthBoard;
  /** Ô nào đã lật mặt. Tướng luôn là true. */
  revealed: boolean[][];
  /** Bộ đếm phục vụ luật hòa và luật cấm chiếu liên tiếp. */
  rules: UpsideDownRules;
}

export interface HiddenMoveResult {
  layout: UpsideDownLayout;
  /** Quân thật sau khi lật, null nếu quân đã lộ mặt từ trước. */
  revealedType: XiangqiPieceType | null;
  /** Quân bị ăn với danh tính thật. */
  captured: XiangqiPiece | null;
  wasHidden: boolean;
  /** Nước vừa đi có chiếu Tướng đối phương hay không (tính cả chiếu hết). */
  gaveCheck: boolean;
}

export type UpsideDownOutcome =
  | { kind: 'playing' }
  | { kind: 'win'; winner: XiangqiColor; reason: 'checkmate' | 'stalemate' | 'no-legal-moves' }
  | { kind: 'draw'; reason: 'captureless' };

interface Slot {
  r: number;
  c: number;
  /** Loại quân chi phối nước đi đầu tiên khi quân còn úp. */
  nominal: XiangqiPieceType;
}

function emptyBoard(): XiangqiBoard {
  return Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => null));
}

function emptyTruth(): HiddenTruthBoard {
  return Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => null));
}

function emptyRevealed(): boolean[][] {
  return Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => false));
}

function sideSlots(color: XiangqiColor): Slot[] {
  const homeRow = color === 'b' ? 0 : 9;
  const cannonRow = color === 'b' ? 2 : 7;
  const pawnRow = color === 'b' ? 3 : 6;

  const slots: Slot[] = BACK_RANK_ORDER.map((nominal, c) => ({ r: homeRow, c, nominal }));
  slots.push({ r: cannonRow, c: 1, nominal: 'C' });
  slots.push({ r: cannonRow, c: 7, nominal: 'C' });
  for (const c of [0, 2, 4, 6, 8]) slots.push({ r: pawnRow, c, nominal: 'P' });
  return slots;
}

function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

/**
 * Bày cờ úp đúng luật:
 * - Hai Tướng ngửa mặt và nằm đúng vị trí.
 * - 15 quân còn lại của mỗi bên nằm ở đúng ô xuất phát nhưng danh tính
 *   được xáo ngẫu nhiên và úp kín.
 * - Bàn cờ hiệu dụng lưu loại quân theo ô xuất phát (quân úp đi như quân
 *   đứng ở ô đó trong nước đầu); danh tính thật nằm trong `truth`.
 */
export function createUpsideDownLayout(rng: () => number = Math.random): UpsideDownLayout {
  const board = emptyBoard();
  const truth = emptyTruth();
  const revealed = emptyRevealed();

  for (const color of ['b', 'r'] as const) {
    const slots = sideSlots(color);
    const pool = shuffle(UPSIDE_DOWN_POOL, rng);

    let poolIndex = 0;
    for (const slot of slots) {
      if (slot.nominal === 'K') {
        board[slot.r]![slot.c] = { color, type: 'K' };
        truth[slot.r]![slot.c] = 'K';
        revealed[slot.r]![slot.c] = true;
        continue;
      }

      const trueType = pool[poolIndex] ?? slot.nominal;
      poolIndex += 1;
      board[slot.r]![slot.c] = { color, type: slot.nominal };
      truth[slot.r]![slot.c] = trueType;
      revealed[slot.r]![slot.c] = false;
    }
  }

  return {
    state: { board, turn: 'r', moveCount: 1 },
    truth,
    revealed,
    rules: {
      capturelessPlies: 0,
      checkStreak: { r: 0, b: 0 },
    },
  };
}

/**
 * Áp dụng nước đi cho cờ úp: quân úp đi theo loại quân của ô xuất phát,
 * sau đó lật mặt và "hóa kiếp" thành danh tính thật.
 */
export function playHiddenMove(layout: UpsideDownLayout, move: XiangqiMove): HiddenMoveResult {
  const moving = layout.state.board[move.from.r]?.[move.from.c] ?? null;
  if (!moving) {
    return { layout, revealedType: null, captured: null, wasHidden: false, gaveCheck: false };
  }

  const target = layout.state.board[move.to.r]?.[move.to.c] ?? null;
  const capturedTruth = target ? (layout.truth[move.to.r]?.[move.to.c] ?? target.type) : null;
  const captured = target ? { color: target.color, type: capturedTruth ?? target.type } : null;

  const wasHidden = !layout.revealed[move.from.r]?.[move.from.c];
  const movingTruth = layout.truth[move.from.r]?.[move.from.c] ?? moving.type;
  const revealedType = wasHidden ? movingTruth : null;

  const nextState = applyXiangqiMove(layout.state, move);
  const nextTruth = layout.truth.map((row) => [...row]);
  const nextRevealed = layout.revealed.map((row) => [...row]);

  const nextPiece = nextState.board[move.to.r]?.[move.to.c] ?? null;
  if (nextPiece && wasHidden) nextPiece.type = movingTruth;

  nextTruth[move.to.r]![move.to.c] = movingTruth;
  nextTruth[move.from.r]![move.from.c] = null;
  nextRevealed[move.from.r]![move.from.c] = false;
  nextRevealed[move.to.r]![move.to.c] = true;

  // Chiếu Tướng được xét trên danh tính thật của quân vừa lật mặt.
  const nextStatus = getXiangqiStatus(nextState, XIANGQI_UPSIDE_DOWN_VARIANT);
  const gaveCheck = nextStatus === 'check' || nextStatus === 'checkmate';

  const mover = moving.color;
  const nextRules: UpsideDownRules = {
    capturelessPlies: captured ? 0 : layout.rules.capturelessPlies + 1,
    checkStreak: {
      ...layout.rules.checkStreak,
      [mover]: gaveCheck ? layout.rules.checkStreak[mover] + 1 : 0,
    },
  };

  return {
    layout: { state: nextState, truth: nextTruth, revealed: nextRevealed, rules: nextRules },
    revealedType,
    captured,
    wasHidden,
    gaveCheck,
  };
}

/**
 * Nước đi có bị cấm vì là nước chiếu thứ 10 liên tiếp của bên đi hay không.
 * Trọng tài luôn nhìn được danh tính thật để xét chiếu chính xác.
 */
export function isHiddenMoveForbidden(layout: UpsideDownLayout, move: XiangqiMove): boolean {
  const moving = layout.state.board[move.from.r]?.[move.from.c] ?? null;
  if (!moving) return false;
  if (layout.rules.checkStreak[moving.color] < UPSIDE_DOWN_MAX_CONSECUTIVE_CHECKS - 1) return false;
  return playHiddenMove(layout, move).gaveCheck;
}

function opponentOf(color: XiangqiColor): XiangqiColor {
  return color === 'r' ? 'b' : 'r';
}

/** Kết cục ván cờ úp theo luật: chiếu hết / hết nước đi / hòa 120 nước không ăn quân. */
export function getUpsideDownOutcome(layout: UpsideDownLayout): UpsideDownOutcome {
  const status = getXiangqiStatus(layout.state, XIANGQI_UPSIDE_DOWN_VARIANT);
  if (status === 'checkmate') {
    return { kind: 'win', winner: opponentOf(layout.state.turn), reason: 'checkmate' };
  }
  if (status === 'stalemate') {
    return { kind: 'win', winner: opponentOf(layout.state.turn), reason: 'stalemate' };
  }
  if (layout.rules.capturelessPlies >= UPSIDE_DOWN_MAX_CAPTURELESS_PLIES) {
    return { kind: 'draw', reason: 'captureless' };
  }

  // Nếu mọi nước hợp lệ đều là nước chiếu thứ 10 bị cấm thì bên đi coi như hết nước đi và thua.
  const legal = getAllLegalXiangqiMoves(layout.state, XIANGQI_UPSIDE_DOWN_VARIANT);
  if (legal.length > 0 && legal.every((move) => isHiddenMoveForbidden(layout, move))) {
    return { kind: 'win', winner: opponentOf(layout.state.turn), reason: 'no-legal-moves' };
  }

  return { kind: 'playing' };
}

/** Đếm số quân còn úp của cả hai bên. */
export function countHiddenPieces(layout: UpsideDownLayout): number {
  let count = 0;
  for (let r = 0; r < ROWS; r += 1) {
    for (let c = 0; c < COLS; c += 1) {
      if (layout.state.board[r]?.[c] && !layout.revealed[r]?.[c]) count += 1;
    }
  }
  return count;
}
