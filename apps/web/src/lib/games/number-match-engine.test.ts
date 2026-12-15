import { describe, expect, it } from 'vitest';
import {
  NUMBER_MATCH_CLEAR_BONUS,
  NUMBER_MATCH_COLS,
  addRemainingNumbers,
  countRemaining,
  createNumberMatchState,
  findHint,
  findMoves,
  findPartners,
  getNumberMatchStatus,
  getPairConnection,
  isPairValue,
  removePair,
  useHint,
  type NumberMatchState,
} from './number-match-engine.js';

// RNG có hạt giống để test ngẫu nhiên vẫn xác định (không phụ thuộc may rủi).
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function stateWith(
  cells: (number | null)[],
  overrides: Partial<NumberMatchState> = {},
): NumberMatchState {
  return {
    cells,
    score: 0,
    addsLeft: 4,
    hintsLeft: 5,
    status: 'playing',
    ...overrides,
  };
}

describe('number match engine', () => {
  it('chia số khởi đầu ngẫu nhiên không theo thứ tự, mỗi số 1-9 xuất hiện 3 lần, còn đủ lượt thêm số/gợi ý', () => {
    const state = createNumberMatchState(mulberry32(42));
    expect(state.cells).toHaveLength(27);
    expect(countRemaining(state.cells)).toBe(27);
    for (let digit = 1; digit <= 9; digit += 1) {
      expect(state.cells.filter((value) => value === digit)).toHaveLength(3);
    }
    // Không còn thứ tự 1-9 lặp lại như bản cũ.
    expect(state.cells.slice(0, 9)).not.toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(state.addsLeft).toBe(4);
    expect(state.hintsLeft).toBe(5);
    expect(state.score).toBe(0);
    expect(state.status).toBe('playing');
    expect(findMoves(state.cells).length).toBeGreaterThan(0);
  });

  it('mỗi lần chơi mới tạo bàn khác nhau; cùng hạt giống thì cho bàn giống nhau', () => {
    const first = createNumberMatchState(mulberry32(42)).cells;
    const sameSeed = createNumberMatchState(mulberry32(42)).cells;
    const otherSeed = createNumberMatchState(mulberry32(7)).cells;
    expect(sameSeed).toEqual(first);
    expect(otherSeed).not.toEqual(first);

    // Mặc định dùng Math.random: hai ván liên tiếp thực tế không trùng thứ tự cũ.
    const a = createNumberMatchState().cells;
    const b = createNumberMatchState().cells;
    expect(a.slice(0, 9)).not.toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(b).not.toEqual(a);
  });

  it('cặp hợp lệ là hai số bằng nhau hoặc tổng bằng 10', () => {
    expect(isPairValue(5, 5)).toBe(true);
    expect(isPairValue(1, 9)).toBe(true);
    expect(isPairValue(3, 7)).toBe(true);
    expect(isPairValue(3, 6)).toBe(false);
    expect(isPairValue(9, 9)).toBe(true);
  });

  it('nối liền kề theo hàng, cột, chéo và vòng cuối hàng sang đầu hàng sau', () => {
    // rng ~1 -> Fisher-Yates giữ nguyên thứ tự 1-9 lặp 3 lần để kiểm tra vị trí.
    const cells = createNumberMatchState(() => 0.999999).cells;
    // Hàng ngang liền kề: 9 (ô 8) không bằng 1 (ô 9)? ô 8 và 9 khác hàng -> vòng hàng.
    expect(getPairConnection(cells, 8, 9)).toBe('far'); // 9 + 1 = 10, vòng hàng
    // Cột dọc: ô 0 (1) và ô 9 (1) bằng nhau
    expect(getPairConnection(cells, 0, 9)).toBe('adjacent');
    // Chéo liền kề: ô 0 (1) và ô 10 (2) -> tổng 3 không hợp lệ
    expect(getPairConnection(cells, 0, 10)).toBeNull();
    // Chéo liền kề hợp lệ: ô 4 (5) và ô 14 (6)? 5+6=11 không hợp lệ.
    // Hàng ngang liền kề tổng 10: ô 3 (4) và ô... dùng bàn tự tạo:
    const custom: (number | null)[] = Array(18).fill(null);
    custom[4] = 5;
    custom[14] = 5; // chéo liền kề (hàng 0 cột 4) -> (hàng 1 cột 5)
    expect(getPairConnection(custom, 4, 14)).toBe('adjacent');
    custom[5] = 5;
    expect(getPairConnection(custom, 4, 5)).toBe('adjacent');
  });

  it('nối xa qua các ô đã trống theo hàng/cột; bị chặn bởi số chưa xóa thì không nối được', () => {
    const rowCells: (number | null)[] = [5, null, null, 5, 1, null];
    expect(getPairConnection(rowCells, 0, 3)).toBe('far');

    const blockedRow: (number | null)[] = [5, 1, 5];
    expect(getPairConnection(blockedRow, 0, 2)).toBeNull();

    const colCells: (number | null)[] = Array(27).fill(null);
    colCells[2] = 8;
    colCells[2 + NUMBER_MATCH_COLS * 2] = 2; // cùng cột, cách 1 ô trống, 8 + 2 = 10
    expect(getPairConnection(colCells, 2, 2 + NUMBER_MATCH_COLS * 2)).toBe('far');
  });

  it('không nối được cặp không liền kề, không cùng hàng/cột, bị chặn ở thứ tự đọc', () => {
    const cells: (number | null)[] = Array(27).fill(null);
    cells[0] = 5;
    cells[5] = 1; // chặn thứ tự đọc liên tiếp
    cells[11] = 5; // hàng 1, cột 2: không chéo liền kề với ô 0 (cột 0)
    expect(getPairConnection(cells, 0, 11)).toBeNull();
    expect(findPartners(cells, 0)).toEqual([]);
  });

  it('xoá cặp liền kề cộng điểm cơ bản, nối xa cộng thêm bonus', () => {
    const adjacent = stateWith([6, 4, 1, 2]);
    const resA = removePair(adjacent, 0, 1);
    expect(resA.removed).toBe(true);
    expect(resA.connection).toBe('adjacent');
    expect(resA.gained).toBe(10);
    expect(resA.state.cells).toEqual([null, null, 1, 2]);
    expect(resA.state.score).toBe(10);

    const far = stateWith([9, 3, 1]);
    const resF = removePair(far, 0, 2); // 9 + 1 = 10 qua ô 3 đã... ô 1 còn số 3 chặn hàng -> không nối được
    expect(resF.removed).toBe(false);
    expect(resF.state).toBe(far);

    const wrap = stateWith([...Array(8).fill(null), 9, 1]);
    const resW = removePair(wrap, 8, 9);
    expect(resW.removed).toBe(true);
    expect(resW.connection).toBe('far');
    // 10 điểm cặp + 4 nối xa + 10 xoá trọn hàng đầu + 150 xoá sạch bàn
    expect(resW.gained).toBe(10 + 4 + 10 + NUMBER_MATCH_CLEAR_BONUS);
    expect(resW.state.status).toBe('won');
  });

  it('xoá trọn một hàng được cộng thêm điểm hàng', () => {
    const fullRow: (number | null)[] = [2, 8, null, null, null, null, null, null, null, 5];
    const res = removePair(stateWith(fullRow), 0, 1);
    expect(res.removed).toBe(true);
    expect(res.rowsCleared).toBe(1);
    expect(res.gained).toBe(10 + 10);
  });

  it('thêm số còn lại vào cuối bàn và trừ lượt; hết lượt thì không thêm được', () => {
    const state = stateWith([1, null, 2, null, 3], { addsLeft: 2 });
    const res = addRemainingNumbers(state);
    expect(res.added).toBe(true);
    expect(res.addedCount).toBe(3);
    expect(res.state.cells).toEqual([1, null, 2, null, 3, 1, 2, 3]);
    expect(res.state.addsLeft).toBe(1);

    const exhausted = addRemainingNumbers(stateWith([1, 2], { addsLeft: 0 }));
    expect(exhausted.added).toBe(false);
    expect(exhausted.state.cells).toEqual([1, 2]);
  });

  it('gợi ý ưu tiên cặp liền kề, dùng gợi ý trừ lượt', () => {
    const cells: (number | null)[] = [9, null, 1, 6, 4];
    const hint = findHint(cells);
    expect(hint).toEqual({ from: 3, to: 4, connection: 'adjacent' });

    const used = useHint(stateWith(cells, { hintsLeft: 2 }));
    expect(used.hint).toEqual(hint);
    expect(used.state.hintsLeft).toBe(1);

    const none = useHint(stateWith([1, 2, 4, 8], { hintsLeft: 0 }));
    expect(none.hint).toBeNull();
    expect(none.state.hintsLeft).toBe(0);
  });

  it('trạng thái thắng/thua: sạch bàn là thắng; hết lượt thêm và không còn nước là thua', () => {
    expect(getNumberMatchStatus([null, null], 0)).toBe('won');
    expect(getNumberMatchStatus([1, 2, 4], 0)).toBe('lost');
    expect(getNumberMatchStatus([1, 2, 4], 1)).toBe('playing');
    expect(getNumberMatchStatus([5, 5], 0)).toBe('playing');

    const lastPair = removePair(stateWith([5, 5], { addsLeft: 0 }), 0, 1);
    expect(lastPair.state.status).toBe('won');
    expect(lastPair.gained).toBe(10 + NUMBER_MATCH_CLEAR_BONUS);
  });
});
