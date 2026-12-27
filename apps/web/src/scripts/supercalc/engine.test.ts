import { beforeAll, describe, expect, it } from 'vitest';
import { loadCore } from './libs';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let compute: (raw: string) => any;

beforeAll(async () => {
  await loadCore();
  ({ compute } = await import('./engine'));
});

/** Gom value + latex + detail thành một chuỗi để so khớp. */
function out(raw: string): string {
  const r = compute(raw);
  return [r.value, r.latex, r.detail].filter(Boolean).join(' | ');
}

describe('supercalc: số học', () => {
  const cases: [string, string][] = [
    ['1+2', '3'],
    ['2*3+4', '10'],
    ['10/4', '2.5'],
    ['sqrt(16)', '4'],
    ['2^10', '1024'],
    ['abs(-5)', '5'],
  ];
  it.each(cases)('%s → %s', (input, expected) => {
    const r = compute(input);
    expect(r.error).toBeFalsy();
    expect(String(r.value)).toContain(expected);
  });
});

describe('supercalc: lệnh chính không báo lỗi', () => {
  const inputs = [
    'solve(x^2 - 5x + 6 = 0, x)',
    'khai triển (x-2)^2',
    'hệ x+y=5, x-y=1',
    "derivative('x^3 + 2x^2 - 5x + 1', 'x')",
    'integrate(x^2, x, 0, 3)',
    'vecto A(1,2), B(3,4)',
  ];
  it.each(inputs)('%s', (input) => {
    const r = compute(input);
    expect(r.error, out(input)).toBeFalsy();
    expect(r.value).toBeTruthy();
  });
});

describe('supercalc: kết quả đúng', () => {
  it('phương trình bậc 2 có nghiệm 2 và 3', () => {
    const s = out('solve(x^2 - 5x + 6 = 0, x)');
    expect(s).toMatch(/2/);
    expect(s).toMatch(/3/);
  });
  it('tích phân x^2 từ 0 đến 3 = 9', () => {
    expect(String(compute('integrate(x^2, x, 0, 3)').value)).toContain('9');
  });
  it('hệ x+y=5, x-y=1 cho x=3, y=2', () => {
    const s = out('hệ x+y=5, x-y=1');
    expect(s).toMatch(/3/);
    expect(s).toMatch(/2/);
  });
});

describe('supercalc: lỗi', () => {
  it('cú pháp sai trả về error, không ném ngoại lệ', () => {
    const r = compute('2+*');
    expect(r.error).toBe(true);
    expect(String(r.value)).toContain('⚠️');
  });
  it('gợi ý tên hàm gần đúng', () => {
    const r = compute('sqroot(16)');
    expect(r.error).toBe(true);
    expect(String(r.value)).toContain('Ý bạn là "sqrt"');
  });
  it('báo thiếu ngoặc', () => {
    const r = compute('2*(3+4');
    expect(r.error).toBe(true);
    expect(String(r.value)).toContain('Thiếu 1');
  });
});
