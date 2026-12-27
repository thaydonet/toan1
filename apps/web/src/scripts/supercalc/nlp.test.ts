import { beforeAll, describe, expect, it } from 'vitest';
import { loadCore } from './libs';
import { normalizeUnicodeMath, normalizeVietnameseMath } from './nlp';
import type { ComputeResult } from './types';

let compute: (raw: string) => ComputeResult;

beforeAll(async () => {
  await loadCore();
  ({ compute } = await import('./engine'));
});

describe('nlp: chuẩn hóa Unicode toán học', () => {
  it.each([
    ['x² − 5x + 6 = 0', 'x^2 - 5x + 6 = 0'],
    ['2×3 + 8÷2', '2*3 + 8/2'],
    ['x² − 4 ≤ 0', 'x^2 - 4 <= 0'],
    ['2x + 1 ≥ 5', '2x + 1 >= 5'],
    ['2¹⁰', '2^10'],
    ['x⁻²', 'x^(-2)'],
    ['sin(x)/x khi x → 0', 'sin(x)/x khi x -> 0'],
  ])('%s → %s', (input, expected) => {
    expect(normalizeUnicodeMath(input)).toBe(expected);
  });
});

describe('nlp: chuyển đổi đề tiếng Việt sang lệnh chuẩn', () => {
  it.each([
    ['giải phương trình x^2 - 5x + 6 = 0', 'solve(x^2 - 5x + 6 = 0, x)'],
    ['giải pt 2x + 3 = 7?', 'solve(2x + 3 = 7, x)'],
    ['tìm nghiệm của phương trình bậc hai x² − 4 = 0', 'solve(x^2 - 4 = 0, x)'],
    ['hãy tìm t biết 3t - 9 = 0', 'solve(3t - 9 = 0, t)'],
    ['giải bất phương trình x² − 4 ≤ 0', 'solve(x^2 - 4 <= 0, x)'],
    ['giải bpt -2x + 6 >= 0', 'solve(-2x + 6 >= 0, x)'],
    ['giải hệ phương trình x+y=5 và x-y=1', 'hệ x+y=5, x-y=1'],
    ['hệ phương trình x+y=5; x-y=1', 'hệ x+y=5, x-y=1'],
    ['tính đạo hàm của hàm số y = x^3 - 3x', "derivative('x^3 - 3x', 'x')"],
    ['đạo hàm cấp 2 của x^4', 'đạo hàm cấp 2 x^4'],
    ['tính đạo hàm của x^2 + 3x tại x = 2', 'đạo hàm x^2 + 3x tại x=2'],
    ['tính nguyên hàm của x^2 + 2x dx', 'integrate(x^2 + 2x, x)'],
    ['tính tích phân của x^2 từ 0 đến 3', 'integrate(x^2, x, 0, 3)'],
    ['tích phân từ 1 đến e của 1/x dx', 'integrate(1/x, x, 1, e)'],
    ['tính giới hạn của (x^2-1)/(x-1) khi x tiến tới 1', 'lim (x^2-1)/(x-1) khi x->1'],
    ['lim (2x^2+1)/(x^2-3) khi x tiến tới dương vô cực', 'lim (2x^2+1)/(x^2-3) khi x->Infinity'],
    ['lim 1/x khi x tiến đến âm vô cùng', 'lim 1/x khi x->-Infinity'],
    ['phân tích đa thức x^2 - 5x + 6 thành nhân tử', 'phân tích x^2 - 5x + 6'],
    ['khai triển hằng đẳng thức (x+1)^2', 'khai triển (x+1)^2'],
    ['rút gọn biểu thức (x^2-4)/(x-2)', 'rút gọn (x^2-4)/(x-2)'],
    ['tính giá trị của x^2 + 1 tại x = 3', 'tính x^2 + 1 tại x=3'],
    ['x^2 - 5x + 6 = 0', 'solve(x^2 - 5x + 6 = 0, x)'],
    ['2t - 6 = 0', 'solve(2t - 6 = 0, t)'],
  ])('%s → %s', (input, expected) => {
    const res = normalizeVietnameseMath(input);
    expect(res.command).toBe(expected);
  });
});

describe('nlp: không phá lệnh cũ có sẵn', () => {
  it.each([
    'hệ x+y=5, x-y=1',
    'solve(x^2 - 5x + 6 = 0, x)',
    'cấp số cộng u1=3 d=5 k=10',
    'tổng x^2 từ x=1 đến 10',
    'a = (1;2)',
    'tính x^2+1 tại x=2',
    'vecto A(1,2), B(3,4)',
  ])('giữ nguyên %s', (cmd) => {
    const res = normalizeVietnameseMath(cmd);
    expect(res.command).toBe(cmd);
    expect(res.changed).toBe(false);
  });
});

describe('nlp: tích hợp end-to-end qua compute()', () => {
  it('giải đề Unicode x² − 5x + 6 = 0 ra nghiệm 2 và 3 kèm badge', () => {
    const r = compute('x² − 5x + 6 = 0');
    expect(r.error).toBeFalsy();
    expect(r.value).toContain('2');
    expect(r.value).toContain('3');
    expect(r.interpretedAs).toBe('solve(x^2 - 5x + 6 = 0, x)');
    expect(r.aiSource).toBe('rule');
  });

  it('giải hệ bằng lời tiếng Việt', () => {
    const r = compute('giải hệ phương trình x+y=5 và x-y=1');
    expect(r.error).toBeFalsy();
    expect(r.value).toContain('x = 3');
    expect(r.value).toContain('y = 2');
    expect(r.steps?.length).toBeGreaterThanOrEqual(3);
  });

  it('tính tích phân xác định viết bằng lời', () => {
    const r = compute('tính tích phân của x^2 từ 0 đến 3');
    expect(r.error).toBeFalsy();
    expect(r.value).toContain('9');
  });

  it('tính đạo hàm viết bằng lời kèm tiền tố y =', () => {
    const r = compute('tính đạo hàm của hàm số y = x^3 - 3x');
    expect(r.error).toBeFalsy();
    expect(r.value).toContain('3');
  });

  it('tính giới hạn viết bằng lời tiến tới dương vô cực', () => {
    const r = compute('tính giới hạn của (2x^2+1)/(x^2-3) khi x tiến tới dương vô cực');
    expect(r.error).toBeFalsy();
    expect(r.value).toBe('2');
  });

  it('tính số học dùng ký hiệu Unicode × và ÷', () => {
    const r = compute('2×3 + 8÷2');
    expect(r.error).toBeFalsy();
    expect(r.value).toBe('10');
  });
});
