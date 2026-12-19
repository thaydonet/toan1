import {
  XIANGQI_UPSIDE_DOWN_VARIANT,
  analyzeXiangqiMove,
  applyXiangqiMove,
  getAllLegalXiangqiMoves,
  getLegalXiangqiMoves,
  getXiangqiStatus,
  type XiangqiBoard,
  type XiangqiColor,
  type XiangqiDifficulty,
  type XiangqiMove,
  type XiangqiPiece,
  type XiangqiPieceType,
  type XiangqiState,
  type XiangqiVariant,
} from './xiangqi-engine';

const ROWS = 10;
const COLS = 9;

/** Sau 120 nước liên tiếp không ăn quân, ván cờ hòa. */
export const UPSIDE_DOWN_MAX_CAPTURELESS_PLIES = 120;

/** Cấm chiếu Tướng liên tục 10 lần: nước chiếu thứ 10 là nước không hợp lệ. */
export const UPSIDE_DOWN_MAX_CONSECUTIVE_CHECKS = 10;

/** Giới hạn của máy: không chiếu Tướng liên tục quá 3 lần, lần 4 phải chọn nước khác. */
export const UPSIDE_DOWN_AI_MAX_CONSECUTIVE_CHECKS = 3;

/** Giới hạn của máy: không bắt quân liên tục quá 3 lần, lần 4 phải chọn nước khác. */
export const UPSIDE_DOWN_AI_MAX_CONSECUTIVE_CAPTURES = 3;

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
  /** Số nước liên tiếp mỗi bên đã bắt quân (dùng cho giới hạn của máy). */
  captureStreak: Record<XiangqiColor, number>;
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
export function createUpsideDownLayout(
  rng: () => number = Math.random,
  startingTurn: XiangqiColor = 'r',
): UpsideDownLayout {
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
    state: { board, turn: startingTurn, moveCount: 1 },
    truth,
    revealed,
    rules: {
      capturelessPlies: 0,
      checkStreak: { r: 0, b: 0 },
      captureStreak: { r: 0, b: 0 },
    },
  };
}

/**
 * Biến thể luật cho một thế cờ úp cụ thể: quân Sĩ còn úp ở ô xuất phát
 * chỉ được đi trong cung ở nước đầu tiên (lên ô giữa cung trên Tướng),
 * không được đi chéo ra ngoài bắt quân.
 */
export function getUpsideDownVariant(layout: UpsideDownLayout): XiangqiVariant {
  const advisorPalaceOnlyFrom: number[] = [];
  for (let r = 0; r < ROWS; r += 1) {
    for (let c = 0; c < COLS; c += 1) {
      const piece = layout.state.board[r]?.[c];
      if (!piece || piece.type !== 'A' || layout.revealed[r]?.[c]) continue;
      advisorPalaceOnlyFrom.push(r * COLS + c);
    }
  }
  if (advisorPalaceOnlyFrom.length === 0) return XIANGQI_UPSIDE_DOWN_VARIANT;
  return { ...XIANGQI_UPSIDE_DOWN_VARIANT, advisorPalaceOnlyFrom };
}

export function getUpsideDownLegalMoves(
  layout: UpsideDownLayout,
  r: number,
  c: number,
): XiangqiMove[] {
  return getLegalXiangqiMoves(layout.state, r, c, getUpsideDownVariant(layout));
}

export function getAllUpsideDownLegalMoves(layout: UpsideDownLayout): XiangqiMove[] {
  return getAllLegalXiangqiMoves(layout.state, getUpsideDownVariant(layout));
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
  const nextStatus = getXiangqiStatus(
    nextState,
    getUpsideDownVariant({
      state: nextState,
      truth: nextTruth,
      revealed: nextRevealed,
      rules: layout.rules,
    }),
  );
  const gaveCheck = nextStatus === 'check' || nextStatus === 'checkmate';

  const mover = moving.color;
  const nextRules: UpsideDownRules = {
    capturelessPlies: captured ? 0 : layout.rules.capturelessPlies + 1,
    checkStreak: {
      ...layout.rules.checkStreak,
      [mover]: gaveCheck ? layout.rules.checkStreak[mover] + 1 : 0,
    },
    captureStreak: {
      ...layout.rules.captureStreak,
      [mover]: captured ? (layout.rules.captureStreak?.[mover] ?? 0) + 1 : 0,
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
  const variant = getUpsideDownVariant(layout);
  const status = getXiangqiStatus(layout.state, variant);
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
  const legal = getAllLegalXiangqiMoves(layout.state, variant);
  if (legal.length > 0 && legal.every((move) => isHiddenMoveForbidden(layout, move))) {
    return { kind: 'win', winner: opponentOf(layout.state.turn), reason: 'no-legal-moves' };
  }

  return { kind: 'playing' };
}

function moveKey(move: XiangqiMove): number {
  const from = move.from.r * COLS + move.from.c;
  const to = move.to.r * COLS + move.to.c;
  return from * ROWS * COLS + to;
}

/**
 * Chọn nước đi cho máy trong cờ úp:
 * - Tôn trọng luật cấm chiếu 10 lần và luật Sĩ úp nước đầu.
 * - Không bắt quân liên tục quá 3 lần; lần thứ 4 phải tìm nước không bắt quân.
 * - Không chiếu Tướng liên tục quá 3 lần; lần thứ 4 phải tìm nước không chiếu.
 * - Nước thay thế được chọn bằng tìm kiếm đầy đủ (không bốc ngẫu nhiên).
 */
export function chooseUpsideDownAiMove(
  layout: UpsideDownLayout,
  difficulty: XiangqiDifficulty,
  rng: () => number = Math.random,
): XiangqiMove | null {
  const variant = getUpsideDownVariant(layout);
  const legal = getAllLegalXiangqiMoves(layout.state, variant).filter(
    (move) => !isHiddenMoveForbidden(layout, move),
  );
  if (legal.length === 0) return null;

  const color = layout.state.turn;
  const checkCapReached = layout.rules.checkStreak[color] >= UPSIDE_DOWN_AI_MAX_CONSECUTIVE_CHECKS;
  const captureCapReached =
    (layout.rules.captureStreak?.[color] ?? 0) >= UPSIDE_DOWN_AI_MAX_CONSECUTIVE_CAPTURES;

  let allowed = legal;
  if (checkCapReached || captureCapReached) {
    const isCapture = (move: XiangqiMove): boolean =>
      Boolean(layout.state.board[move.to.r]?.[move.to.c]);
    const givesCheck = (move: XiangqiMove): boolean => playHiddenMove(layout, move).gaveCheck;

    const nonCapture = legal.filter((move) => !isCapture(move));
    const nonCheck = legal.filter((move) => !givesCheck(move));

    if (checkCapReached && captureCapReached) {
      const both = nonCapture.filter((move) => !givesCheck(move));
      if (both.length > 0) allowed = both;
      else if (nonCheck.length > 0) allowed = nonCheck;
      else if (nonCapture.length > 0) allowed = nonCapture;
    } else if (captureCapReached) {
      if (nonCapture.length > 0) allowed = nonCapture;
    } else if (nonCheck.length > 0) {
      allowed = nonCheck;
    }
  }

  if (allowed.length === legal.length) {
    return analyzeXiangqiMove(layout.state, difficulty, rng, variant).move ?? legal[0]!;
  }

  const allowedKeys = new Set(allowed.map(moveKey));
  const analysis = analyzeXiangqiMove(layout.state, difficulty, rng, variant, {
    rootMoveFilter: (move) => allowedKeys.has(moveKey(move)),
  });
  return analysis.move ?? allowed[0] ?? legal[0]!;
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
