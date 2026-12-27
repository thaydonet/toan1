import { describe, expect, it } from 'vitest';
import { frac } from './cubicSurvey.js';
import {
  HOMOGRAPHIC_PRESETS,
  analyzeHomographicFunction,
  evalHomographicAtNumeric,
  homographicCoeffsToPlain,
  parseHomographicExpression,
  sampleHomographicBranches,
} from './homographicSurvey.js';

function analyze(expr: string) {
  const p = parseHomographicExpression(expr);
  if (!p.ok) throw new Error(p.error);
  return { co: p.coeffs, res: analyzeHomographicFunction(p.coeffs) };
}

describe('homographicSurvey — parser', () => {
  it('parses standard, LaTeX and rewritten forms', () => {
    const p1 = parseHomographicExpression('y = (2x - 1)/(x + 1)');
    expect(p1.ok && p1.coeffs).toEqual({ a: frac(2n), b: frac(-1n), c: frac(1n), d: frac(1n) });
    const p2 = parseHomographicExpression('\\frac{2x-1}{x+1}');
    expect(p2.ok && p2.coeffs).toEqual({ a: frac(2n), b: frac(-1n), c: frac(1n), d: frac(1n) });
    const p3 = parseHomographicExpression('2 + 3/(x - 1)');
    expect(p3.ok && p3.coeffs).toEqual({ a: frac(2n), b: frac(1n), c: frac(1n), d: frac(-1n) });
    const p4 = parseHomographicExpression('3/(x - 1)');
    expect(p4.ok && p4.coeffs).toEqual({ a: frac(0n), b: frac(3n), c: frac(1n), d: frac(-1n) });
    const p5 = parseHomographicExpression('(1/2 x - 1)/(x + 1/2)');
    expect(p5.ok && p5.coeffs).toEqual({ a: frac(1n), b: frac(-2n), c: frac(2n), d: frac(1n) });
    const p6 = parseHomographicExpression('1/x');
    expect(p6.ok && p6.coeffs).toEqual({ a: frac(0n), b: frac(1n), c: frac(1n), d: frac(0n) });
  });

  it('rejects non-homographic input', () => {
    expect(parseHomographicExpression('(2x + 2)/(x + 1)').ok).toBe(false);
    expect(parseHomographicExpression('x + 1').ok).toBe(false);
    expect(parseHomographicExpression('(x^2 - 1)/(x - 1)').ok).toBe(false);
    expect(parseHomographicExpression('(x^2 + 1)/(x + 1)').ok).toBe(false);
    expect(parseHomographicExpression('').ok).toBe(false);
    expect(parseHomographicExpression('0').ok).toBe(false);
  });

  it('round-trips plain expression', () => {
    const { co } = analyze('(3x + 1)/(-2x + 1)');
    expect(homographicCoeffsToPlain(co)).toBe('(3x + 1)/(-2x + 1)');
    expect(homographicCoeffsToPlain(analyze('3/(x - 1)').co)).toBe('3/(x - 1)');
  });
});

describe('homographicSurvey — analysis', () => {
  it('y = (2x-1)/(x+1): increasing, I(-1; 2)', () => {
    const { res } = analyze('(2x - 1)/(x + 1)');
    expect(res.detSign).toBe('positive');
    expect(res.det).toEqual(frac(3n));
    expect(res.x0Latex).toBe('-1');
    expect(res.y0Latex).toBe('2');
    expect(res.increasingIntervals).toHaveLength(2);
    expect(res.decreasingIntervals).toHaveLength(0);
    expect(res.limLeftLatex).toBe('+\\infty');
    expect(res.limRightLatex).toBe('-\\infty');
    expect(res.yIntercept?.yLatex).toBe('-1');
    expect(res.xIntercept?.xLatex).toBe('\\frac{1}{2}');
    expect(res.valueTable).toHaveLength(6);
    expect(res.valueTable[0]!.xNumeric).toBe(-4);
    expect(res.valueTable[0]!.yNumeric).toBe(3);
  });

  it('limits agree with numeric behaviour near the vertical asymptote', () => {
    for (const expr of ['(2x - 1)/(x + 1)', '(-x + 2)/(x - 1)', '(3x + 1)/(-2x + 1)']) {
      const { co, res } = analyze(expr);
      const left = evalHomographicAtNumeric(co, res.x0Numeric - 1e-6);
      const right = evalHomographicAtNumeric(co, res.x0Numeric + 1e-6);
      expect(left > 0).toBe(res.limLeftLatex === '+\\infty');
      expect(right > 0).toBe(res.limRightLatex === '+\\infty');
    }
  });

  it('handles a = 0, d = 0 and b = 0 intercepts', () => {
    const a0 = analyze('3/(x - 1)').res;
    expect(a0.xIntercept).toBeNull();
    expect(a0.detSign).toBe('negative');
    const d0 = analyze('(x + 1)/x').res;
    expect(d0.yIntercept).toBeNull();
    const b0 = analyze('(2x)/(x - 1)').res;
    expect(b0.xIntercept?.xNumeric).toBe(0);
    expect(b0.yIntercept?.yNumeric).toBe(0);
  });

  it('analyzes all presets: viewport valid, two branches sampled', () => {
    expect(HOMOGRAPHIC_PRESETS).toHaveLength(6);
    for (const preset of HOMOGRAPHIC_PRESETS) {
      const { co, res } = analyze(preset.expression);
      const vp = res.defaultViewport;
      expect(vp.xMin).toBeLessThan(res.x0Numeric);
      expect(vp.xMax).toBeGreaterThan(res.x0Numeric);
      expect(vp.yMin).toBeLessThan(res.y0Numeric);
      expect(vp.yMax).toBeGreaterThan(res.y0Numeric);
      expect(sampleHomographicBranches(co, vp)).toHaveLength(2);
    }
  });
});
