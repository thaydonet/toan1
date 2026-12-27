import { describe, expect, it } from 'vitest';
import { frac } from './cubicSurvey.js';
import {
  OBLIQUE_PRESETS,
  analyzeObliqueRationalFunction,
  evalObliqueAtNumeric,
  obliqueCoeffsToPlain,
  parseObliqueExpression,
  sampleObliqueBranches,
} from './obliqueRationalSurvey.js';

function analyze(expr: string) {
  const p = parseObliqueExpression(expr);
  if (!p.ok) throw new Error(p.error);
  return { co: p.coeffs, res: analyzeObliqueRationalFunction(p.coeffs) };
}

describe('obliqueRationalSurvey — parser', () => {
  it('parses standard, LaTeX, and separated forms', () => {
    const p1 = parseObliqueExpression('y = (x^2 - 2x + 2)/(x - 1)');
    expect(p1.ok && p1.coeffs).toEqual({
      a: frac(1n),
      b: frac(-2n),
      c: frac(2n),
      p: frac(1n),
      q: frac(-1n),
    });

    const p2 = parseObliqueExpression('x - 1 + 1/(x - 1)');
    expect(p2.ok && p2.coeffs).toEqual({
      a: frac(1n),
      b: frac(-2n),
      c: frac(2n),
      p: frac(1n),
      q: frac(-1n),
    });

    const p3 = parseObliqueExpression('\\frac{2x^2 - 3x + 2}{2x - 1}');
    expect(p3.ok && p3.coeffs).toEqual({
      a: frac(2n),
      b: frac(-3n),
      c: frac(2n),
      p: frac(2n),
      q: frac(-1n),
    });
  });

  it('rejects divisible numerator, homographic, cubic, and invalid expressions', () => {
    // (x^2 - 1)/(x - 1) = x + 1 -> divisible!
    expect(parseObliqueExpression('(x^2 - 1)/(x - 1)').ok).toBe(false);
    // Homographic (degree 1/1)
    expect(parseObliqueExpression('(2x - 1)/(x + 1)').ok).toBe(false);
    // Polynomial
    expect(parseObliqueExpression('x^2 + 1').ok).toBe(false);
    // Degree 3/1
    expect(parseObliqueExpression('(x^3 + 1)/(x - 1)').ok).toBe(false);
    expect(parseObliqueExpression('').ok).toBe(false);
  });

  it('round-trips plain expression', () => {
    const { co } = analyze('(x^2 - 2x + 2)/(x - 1)');
    expect(obliqueCoeffsToPlain(co)).toBe('(x^2 - 2x + 2)/(x - 1)');
  });
});

describe('obliqueRationalSurvey — SGK Toán 12 analysis', () => {
  it('analyzes y = (x^2 - 2x + 2)/(x - 1): 2 extrema, TCĐ x=1, TCX y=x-1, I(1;0)', () => {
    const { res } = analyze('(x^2 - 2x + 2)/(x - 1)');
    expect(res.caseType).toBe('two_extrema');
    expect(res.signM).toBe('positive');
    expect(res.x0).toEqual(frac(1n));
    expect(res.y0).toEqual(frac(0n));
    expect(res.obliqueAsymptoteLatex).toBe('x - 1');
    expect(res.critical1?.kind).toBe('CD');
    expect(res.critical1?.xNumeric).toBeCloseTo(0, 8);
    expect(res.critical1?.yNumeric).toBeCloseTo(-2, 8);
    expect(res.critical2?.kind).toBe('CT');
    expect(res.critical2?.xNumeric).toBeCloseTo(2, 8);
    expect(res.critical2?.yNumeric).toBeCloseTo(2, 8);
    expect(res.maxPoint!.yNumeric).toBeLessThan(res.minPoint!.yNumeric);
    expect(res.extremaLineLatex).toBe('2x - 2');
    expect(res.xIntercepts).toHaveLength(0);
    expect(res.yIntercept?.yNumeric).toBe(-2);
    expect(res.limLeftLatex).toBe('-\\infty');
    expect(res.limRightLatex).toBe('+\\infty');
  });

  it('analyzes y = (-x^2 + 2x - 2)/(x - 1): m < 0, 2 extrema, CT at x=0 (y=2), CĐ at x=2 (y=-2)', () => {
    const { res } = analyze('(-x^2 + 2x - 2)/(x - 1)');
    expect(res.caseType).toBe('two_extrema');
    expect(res.signM).toBe('negative');
    expect(res.critical1?.kind).toBe('CT');
    expect(res.critical1?.xNumeric).toBeCloseTo(0, 8);
    expect(res.critical1?.yNumeric).toBeCloseTo(2, 8);
    expect(res.critical2?.kind).toBe('CD');
    expect(res.critical2?.xNumeric).toBeCloseTo(2, 8);
    expect(res.critical2?.yNumeric).toBeCloseTo(-2, 8);
    expect(res.maxPoint!.yNumeric).toBeLessThan(res.minPoint!.yNumeric);
    expect(res.limLeftLatex).toBe('+\\infty');
    expect(res.limRightLatex).toBe('-\\infty');
  });

  it('analyzes no-extrema monotone cases (m*k < 0)', () => {
    // y = (x^2 + x + 1)/(x + 1) = x + 1/(x + 1)? Wait: x(x+1) = x^2+x, so r = +1, m = 1 -> mk > 0!
    // Let's test actual no-extrema: y = (x^2 + x - 1)/(x + 1) = x - 1/(x + 1) -> m=1, k=-1 -> mk < 0!
    const up = analyze('(x^2 + x - 1)/(x + 1)').res;
    expect(up.caseType).toBe('no_extrema');
    expect(up.signM).toBe('positive');
    expect(up.increasingIntervals).toHaveLength(2);
    expect(up.decreasingIntervals).toHaveLength(0);
    expect(up.limLeftLatex).toBe('+\\infty');
    expect(up.limRightLatex).toBe('-\\infty');

    // m = -1, k = 1 -> (-x^2 + x + 1)/(x - 1) = -x + 1/(x - 1) -> mk < 0
    const down = analyze('(-x^2 + x + 1)/(x - 1)').res;
    expect(down.caseType).toBe('no_extrema');
    expect(down.signM).toBe('negative');
    expect(down.decreasingIntervals).toHaveLength(2);
    expect(down.increasingIntervals).toHaveLength(0);
  });

  it('limits near vertical asymptote agree with numeric evaluation', () => {
    for (const preset of OBLIQUE_PRESETS) {
      const { co, res } = analyze(preset.expression);
      const left = evalObliqueAtNumeric(co, res.x0Numeric - 1e-5);
      const right = evalObliqueAtNumeric(co, res.x0Numeric + 1e-5);
      expect(left > 0).toBe(res.limLeftLatex === '+\\infty');
      expect(right > 0).toBe(res.limRightLatex === '+\\infty');
    }
  });

  it('analyzes all 6 presets with valid viewports and 2 sampled branches', () => {
    expect(OBLIQUE_PRESETS).toHaveLength(6);
    for (const preset of OBLIQUE_PRESETS) {
      const { co, res } = analyze(preset.expression);
      const vp = res.defaultViewport;
      expect(vp.xMin).toBeLessThan(res.x0Numeric);
      expect(vp.xMax).toBeGreaterThan(res.x0Numeric);
      expect(vp.yMin).toBeLessThan(res.y0Numeric);
      expect(vp.yMax).toBeGreaterThan(res.y0Numeric);
      expect(sampleObliqueBranches(co, vp)).toHaveLength(2);
    }
  });
});
