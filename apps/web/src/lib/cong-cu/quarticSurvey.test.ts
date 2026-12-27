import { describe, expect, it } from 'vitest';
import { frac } from './cubicSurvey.js';
import {
  QUARTIC_PRESETS,
  analyzeQuarticFunction,
  evalQuarticAtNumeric,
  parseQuarticExpression,
  sampleQuarticCurve,
} from './quarticSurvey.js';

function analyze(expr: string) {
  const p = parseQuarticExpression(expr);
  if (!p.ok) throw new Error(p.error);
  return { co: p.coeffs, res: analyzeQuarticFunction(p.coeffs) };
}

describe('quarticSurvey — parser', () => {
  it('parses biquadratic forms', () => {
    const p1 = parseQuarticExpression('y = x^4 - 2x^2 - 3');
    expect(p1.ok && p1.coeffs).toEqual({ a: frac(1n), b: frac(-2n), c: frac(-3n) });
    const p2 = parseQuarticExpression('1/4 x^4 - 2x² + 3');
    expect(p2.ok && p2.coeffs).toEqual({ a: frac(1n, 4n), b: frac(-2n), c: frac(3n) });
    const p3 = parseQuarticExpression('(x^2 - 1)^2');
    expect(p3.ok && p3.coeffs).toEqual({ a: frac(1n), b: frac(-2n), c: frac(1n) });
    const p4 = parseQuarticExpression('-x⁴ + 2x² + 3');
    expect(p4.ok && p4.coeffs).toEqual({ a: frac(-1n), b: frac(2n), c: frac(3n) });
  });

  it('rejects non-biquadratic input', () => {
    expect(parseQuarticExpression('x^4 + x^3').ok).toBe(false);
    expect(parseQuarticExpression('x^4 + x').ok).toBe(false);
    expect(parseQuarticExpression('x^2 + 1').ok).toBe(false);
    expect(parseQuarticExpression('x^5').ok).toBe(false);
    expect(parseQuarticExpression('1/x + x^4').ok).toBe(false);
    expect(parseQuarticExpression('').ok).toBe(false);
  });
});

describe('quarticSurvey — analysis', () => {
  it('y = x^4 - 2x^2 - 3: three extrema, exact roots ±√3', () => {
    const { res } = analyze('x^4 - 2x^2 - 3');
    expect(res.caseType).toBe('three_extrema');
    expect(res.extrema.map((e) => e.kind)).toEqual(['CT', 'CD', 'CT']);
    expect(res.extrema.map((e) => e.xNumeric)).toEqual([-1, 0, 1]);
    expect(res.extrema.map((e) => e.yNumeric)).toEqual([-4, -3, -4]);
    expect(res.limitLatex).toBe('+\\infty');
    expect(res.xIntercepts.map((r) => r.xShortLatex)).toEqual(['-\\sqrt{3}', '\\sqrt{3}']);
    expect(res.valueTable).toHaveLength(5);
    expect(res.valueTable[0]!.xNumeric).toBe(-2);
    expect(res.valueTable[0]!.yNumeric).toBe(5);
  });

  it('a < 0 flips extremum kinds and ordering stays ascending', () => {
    const { res } = analyze('-x^4 + 2x^2 + 3');
    expect(res.extrema.map((e) => e.kind)).toEqual(['CD', 'CT', 'CD']);
    expect(res.extrema[0]!.xNumeric).toBeLessThan(res.extrema[1]!.xNumeric);
    expect(res.limitLatex).toBe('-\\infty');
    expect(res.extrema[0]!.yNumeric).toBe(4);
  });

  it('one-extremum cases (ab >= 0)', () => {
    const up = analyze('x^4 + 2x^2 - 3').res;
    expect(up.caseType).toBe('one_extremum');
    expect(up.extrema).toHaveLength(1);
    expect(up.extrema[0]!.kind).toBe('CT');
    expect(up.xIntercepts.map((r) => r.xNumeric)).toEqual([-1, 1]);

    const down = analyze('-x^4 - 2x^2 + 3').res;
    expect(down.extrema[0]!.kind).toBe('CD');

    const pure = analyze('x^4').res;
    expect(pure.caseType).toBe('one_extremum');
    expect(pure.xIntercepts).toHaveLength(1);
    expect(pure.xIntercepts[0]!.multiplicity).toBe(4);
  });

  it('handles tangent roots, c = 0 and irrational extrema', () => {
    const sq = analyze('(x^2 - 1)^2').res;
    expect(sq.xIntercepts.map((r) => [r.xNumeric, r.multiplicity])).toEqual([
      [-1, 2],
      [1, 2],
    ]);

    const z = analyze('x^4 - 4x^2').res;
    expect(z.xIntercepts.map((r) => r.xNumeric)).toEqual([-2, 0, 2]);
    expect(z.xIntercepts[1]!.multiplicity).toBe(2);
    expect(z.extrema[0]!.xLatex).toBe('-\\sqrt{2}');
    expect(z.extrema[0]!.yNumeric).toBe(-4);

    const frac4 = analyze('1/4 x^4 - 2x^2 + 3').res;
    expect(frac4.xIntercepts.map((r) => r.xShortLatex)).toEqual([
      '-\\sqrt{6}',
      '-\\sqrt{2}',
      '\\sqrt{2}',
      '\\sqrt{6}',
    ]);
  });

  it('uses numeric roots for nested radicals', () => {
    const { co, res } = analyze('x^4 - 3x^2 + 1');
    expect(res.xIntercepts).toHaveLength(4);
    for (const r of res.xIntercepts) {
      expect(evalQuarticAtNumeric(co, r.xNumeric)).toBeCloseTo(0, 8);
    }
  });

  it('analyzes all presets with valid viewports', () => {
    expect(QUARTIC_PRESETS).toHaveLength(6);
    for (const preset of QUARTIC_PRESETS) {
      const { co, res } = analyze(preset.expression);
      const vp = res.defaultViewport;
      expect(vp.xMin).toBeLessThan(vp.xMax);
      expect(vp.yMin).toBeLessThan(vp.yMax);
      for (const e of res.extrema) {
        expect(e.yNumeric).toBeGreaterThanOrEqual(vp.yMin);
        expect(e.yNumeric).toBeLessThanOrEqual(vp.yMax);
      }
      expect(sampleQuarticCurve(co, vp, 50)).toHaveLength(51);
    }
  });
});
