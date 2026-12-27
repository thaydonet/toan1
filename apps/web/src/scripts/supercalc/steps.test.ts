import { beforeAll, describe, expect, it } from 'vitest';
import type { ComputeResult, SolutionStep } from './types';
import { loadCore } from './libs';

let compute: (raw: string) => ComputeResult;

beforeAll(async () => {
  await loadCore();
  ({ compute } = await import('./engine'));
});

function stepsText(steps?: SolutionStep[]): string {
  if (!steps) return '';
  return steps.map((s) => [s.title, s.explanation, s.latex].filter(Boolean).join(' ')).join('\n');
}

describe('steps: phương trình bậc 1 & bậc 2', () => {
  it('phương trình bậc 1 có nghiệm duy nhất kèm 3 bước', () => {
    const r = compute('solve(2x + 3 = 7, x)');
    expect(r.error).toBeFalsy();
    expect(r.value).toBe('x = 2');
    expect(r.steps?.length).toBe(3);
    expect(stepsText(r.steps)).toContain('bậc nhất');
  });

  it('phương trình bậc 1 hằng đúng (vô số nghiệm)', () => {
    const r = compute('solve(2x + 1 = 2x + 1, x)');
    expect(r.error).toBeFalsy();
    expect(r.latex).toContain('\\mathbb{R}');
    expect(r.steps?.length).toBeGreaterThanOrEqual(2);
  });

  it('phương trình bậc 1 vô nghiệm', () => {
    const r = compute('solve(x + 1 = x + 5, x)');
    expect(r.error).toBeFalsy();
    expect(r.latex).toContain('\\emptyset');
    expect(r.steps?.length).toBeGreaterThanOrEqual(2);
  });

  it('phương trình bậc 2 có Δ > 0', () => {
    const r = compute('solve(x^2 - 5x + 6 = 0, x)');
    expect(r.error).toBeFalsy();
    expect(r.value).toContain('2');
    expect(r.value).toContain('3');
    expect(r.steps?.length).toBe(3);
    expect(stepsText(r.steps)).toContain('\\Delta');
  });

  it('phương trình bậc 2 có nghiệm kép không rơi lưới 0.5 (9x^2 - 6x + 1 = 0)', () => {
    const r = compute('solve(9x^2 - 6x + 1 = 0, x)');
    expect(r.error).toBeFalsy();
    expect(r.latex).toContain('\\frac{1}{3}');
    expect(stepsText(r.steps)).toContain('nghiệm kép');
  });

  it('phương trình bậc 2 vô nghiệm thực (Δ < 0)', () => {
    const r = compute('solve(x^2 + 1 = 0, x)');
    expect(r.error).toBeFalsy();
    expect(r.latex).toContain('\\emptyset');
    expect(stepsText(r.steps)).toContain('vô nghiệm');
  });

  it('phương trình bậc 2 hệ số a < 0', () => {
    const r = compute('solve(-x^2 + 4 = 0, x)');
    expect(r.error).toBeFalsy();
    expect(r.value).toContain('-2');
    expect(r.value).toContain('2');
    expect(r.steps?.length).toBe(3);
  });

  it('phân thức 1/x - 2 = 0 không bị nhận nhầm là đa thức', () => {
    const r = compute('solve(1/x - 2 = 0, x)');
    expect(r.error).toBeFalsy();
    expect(r.value).toContain('0.5');
    expect(stepsText(r.steps)).not.toContain('bậc nhất');
    expect(stepsText(r.steps)).toContain('Brent');
  });
});

describe('steps: bất phương trình bậc 1 & bậc 2', () => {
  it('BPT bậc 1 với a > 0 giữ nguyên chiều', () => {
    const r = compute('solve(2x - 4 > 0, x)');
    expect(r.error).toBeFalsy();
    expect(r.value).toBe('x > 2');
    expect(stepsText(r.steps)).toContain('giữ nguyên chiều');
  });

  it('BPT bậc 1 với a < 0 đổi chiều bất đẳng thức', () => {
    const r = compute('solve(-2x + 6 >= 0, x)');
    expect(r.error).toBeFalsy();
    expect(r.value).toBe('x <= 3');
    expect(stepsText(r.steps)).toContain('đổi chiều');
  });

  it('BPT bậc 2 Δ > 0, trong khoảng (x^2 - 4 <= 0)', () => {
    const r = compute('solve(x^2 - 4 <= 0, x)');
    expect(r.error).toBeFalsy();
    expect(r.value).toBe('-2 <= x <= 2');
    expect(r.steps?.length).toBe(4);
    expect(stepsText(r.steps)).toContain('trong trái, ngoài cùng');
  });

  it('BPT bậc 2 Δ > 0, ngoài khoảng (x^2 - 4 > 0)', () => {
    const r = compute('solve(x^2 - 4 > 0, x)');
    expect(r.error).toBeFalsy();
    expect(r.value).toBe('x < -2 hoặc x > 2');
  });

  it('BPT bậc 2 hệ số a < 0 (-x^2 + 1 >= 0)', () => {
    const r = compute('solve(-x^2 + 1 >= 0, x)');
    expect(r.error).toBeFalsy();
    expect(r.value).toBe('-1 <= x <= 1');
  });

  it('BPT bậc 2 Δ = 0 đủ 4 biên', () => {
    expect(compute('solve(x^2 - 2x + 1 >= 0, x)').latex).toContain('\\mathbb{R}');
    expect(compute('solve(x^2 - 2x + 1 > 0, x)').latex).toContain('\\neq 1');
    expect(compute('solve(x^2 - 2x + 1 <= 0, x)').latex).toContain('x = 1');
    expect(compute('solve(x^2 - 2x + 1 < 0, x)').latex).toContain('\\emptyset');
  });

  it('BPT bậc 2 Δ < 0 (x^2 + 1 > 0 và x^2 + 1 < 0)', () => {
    expect(compute('solve(x^2 + 1 > 0, x)').latex).toContain('\\mathbb{R}');
    expect(compute('solve(x^2 + 1 < 0, x)').latex).toContain('\\emptyset');
  });
});

describe('steps: hệ phương trình tuyến tính', () => {
  it('hệ 2 ẩn có nghiệm duy nhất kèm bước Cramer', () => {
    const r = compute('hệ x+y=5, x-y=1');
    expect(r.error).toBeFalsy();
    expect(r.value).toContain('x = 3');
    expect(r.value).toContain('y = 2');
    expect(r.steps?.length).toBe(4);
    expect(stepsText(r.steps)).toContain('Cramer');
  });

  it('hệ 2 ẩn vô nghiệm (D = 0, Dx ≠ 0)', () => {
    const r = compute('hệ x+y=1, 2x+2y=5');
    expect(r.error).toBeFalsy();
    expect(r.value).toContain('vô nghiệm');
    expect(stepsText(r.steps)).toContain('vô nghiệm');
  });

  it('hệ 2 ẩn vô số nghiệm (D = Dx = Dy = 0)', () => {
    const r = compute('hệ x+y=2, 2x+2y=4');
    expect(r.error).toBeFalsy();
    expect(r.value).toContain('vô số nghiệm');
    expect(stepsText(r.steps)).toContain('vô số nghiệm');
  });

  it('hệ 3 ẩn dùng khử Gauss', () => {
    const r = compute('hệ x+y+z=6, 2x-y+z=3, x+2y-z=2');
    expect(r.error).toBeFalsy();
    expect(r.value).toContain('x = 1');
    expect(r.value).toContain('y = 2');
    expect(r.value).toContain('z = 3');
    expect(stepsText(r.steps)).toContain('Gauss');
  });
});

describe('steps: đạo hàm', () => {
  it('tổng/hiệu đa thức tách từng hạng tử', () => {
    const r = compute("derivative('x^3 + 2x^2 - 5x + 1', 'x')");
    expect(r.error).toBeFalsy();
    expect(r.steps?.length).toBeGreaterThanOrEqual(3);
    expect(stepsText(r.steps)).toContain('tổng / hiệu');
  });

  it('quy tắc tích (x * sin(x))', () => {
    const r = compute("derivative('x * sin(x)', 'x')");
    expect(r.error).toBeFalsy();
    expect(stepsText(r.steps)).toContain('quy tắc tích');
  });

  it('quy tắc thương ((x + 1) / (x - 1))', () => {
    const r = compute("derivative('(x + 1) / (x - 1)', 'x')");
    expect(r.error).toBeFalsy();
    expect(stepsText(r.steps)).toContain('quy tắc thương');
  });

  it('đạo hàm cấp 2 có bước cấp 2', () => {
    const r = compute('đạo hàm cấp 2 x^3');
    expect(r.error).toBeFalsy();
    expect(stepsText(r.steps)).toContain('cấp 2');
    expect(r.value).toContain('6');
  });

  it('đạo hàm tại một điểm có bước thay giá trị', () => {
    const r = compute('đạo hàm x^2 + 3x tại x=2');
    expect(r.error).toBeFalsy();
    expect(r.value).toBe('7');
    expect(stepsText(r.steps)).toContain('Thay x = 2');
  });
});

describe('steps: nguyên hàm và tích phân xác định', () => {
  it('nguyên hàm đa thức tách tổng và có + C', () => {
    const r = compute('nguyên hàm x^2 + 2x');
    expect(r.error).toBeFalsy();
    expect(r.value).toContain('+ C');
    expect(stepsText(r.steps)).toContain('Tách tổng / hiệu');
    expect(stepsText(r.steps)).toContain('hằng số tích phân');
  });

  it('tích phân xác định x^2 từ 0 đến 3 dùng Newton–Leibniz', () => {
    const r = compute('integrate(x^2, x, 0, 3)');
    expect(r.error).toBeFalsy();
    expect(r.value).toContain('9');
    expect(stepsText(r.steps)).toContain('Newton–Leibniz');
  });

  it('tích phân xác định 1/x từ 1 đến e dùng Newton–Leibniz = 1', () => {
    const r = compute('integrate(1/x, x, 1, e)');
    expect(r.error).toBeFalsy();
    expect(r.value).toContain('1');
    expect(stepsText(r.steps)).toContain('Newton–Leibniz');
  });

  it('tích phân exp(-x^2) từ 0 đến 1 fallback sang Simpson, không lộ erf', () => {
    const r = compute('integrate(exp(-x^2), x, 0, 1)');
    expect(r.error).toBeFalsy();
    const txt = stepsText(r.steps);
    expect(txt).toContain('Simpson');
    expect(txt.toLowerCase()).not.toContain('erf');
  });
});

describe('steps: giới hạn', () => {
  it('thay trực tiếp khi hàm liên tục', () => {
    const r = compute('lim (x^2 + 1) khi x->2');
    expect(r.error).toBeFalsy();
    expect(r.value).toBe('5');
    expect(stepsText(r.steps)).toContain('Thay trực tiếp');
  });

  it('nhận diện dạng 0/0 và L’Hôpital với (x^2-1)/(x-1)', () => {
    const r = compute('lim (x^2-1)/(x-1) khi x->1');
    expect(r.error).toBeFalsy();
    expect(r.value).toBe('2');
    expect(stepsText(r.steps)).toContain('0/0');
    expect(stepsText(r.steps)).toContain("L'Hôpital");
  });

  it('nhận diện dạng 0/0 với sin(x)/x khi x->0', () => {
    const r = compute('lim sin(x)/x khi x->0');
    expect(r.error).toBeFalsy();
    expect(r.value).toBe('1');
    expect(stepsText(r.steps)).toContain('0/0');
  });

  it('nhận diện dạng vô định ∞/∞ khi x -> Infinity', () => {
    const r = compute('lim (2x^2+1)/(x^2-3) khi x->inf');
    expect(r.error).toBeFalsy();
    expect(r.value).toBe('2');
    expect(stepsText(r.steps)).toContain('∞/∞');
  });
});
