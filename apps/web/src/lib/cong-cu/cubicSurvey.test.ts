import { describe, expect, it } from 'vitest';
import {
  CUBIC_PRESETS,
  analyzeCubicFunction,
  computeCubicViewport,
  evalCubicAtNumeric,
  frac,
  parseCubicExpression,
  parseFrac,
  quadToLatex,
  sampleCubicCurve,
  toNumberF,
} from './cubicSurvey.js';

describe('cubicSurvey — rational parser', () => {
  it('parses integers, decimals (dot & Vietnamese comma), and fractions', () => {
    expect(parseFrac('3')).toEqual(frac(3n, 1n));
    expect(parseFrac('-5')).toEqual(frac(-5n, 1n));
    expect(parseFrac('0,5')).toEqual(frac(1n, 2n));
    expect(parseFrac('-1.25')).toEqual(frac(-5n, 4n));
    expect(parseFrac('2/6')).toEqual(frac(1n, 3n));
    expect(parseFrac('-3/9')).toEqual(frac(-1n, 3n));
    expect(parseFrac('\\frac{2}{3}')).toEqual(frac(2n, 3n));
    expect(parseFrac('−1/2')).toEqual(frac(-1n, 2n));
  });

  it('rejects invalid fractions and division by zero', () => {
    expect(parseFrac('')).toBeNull();
    expect(parseFrac('1/0')).toBeNull();
    expect(parseFrac('abc')).toBeNull();
    expect(parseFrac('1/2/3')).toBeNull();
  });
});

describe('cubicSurvey — cubic expression parser', () => {
  it('parses standard, reordered, Unicode, LaTeX, and factored cubic forms', () => {
    const p1 = parseCubicExpression('y = x^3 - 3x^2 + 2');
    expect(p1.ok).toBe(true);
    if (p1.ok) {
      expect(p1.coeffs).toEqual({
        a: frac(1n),
        b: frac(-3n),
        c: frac(0n),
        d: frac(2n),
      });
    }

    const p2 = parseCubicExpression('f(x) = \\frac{1}{3}x^3 - x^2 - 3x + \\frac{5}{3}');
    expect(p2.ok).toBe(true);
    if (p2.ok) {
      expect(p2.coeffs).toEqual({
        a: frac(1n, 3n),
        b: frac(-1n),
        c: frac(-3n),
        d: frac(5n, 3n),
      });
    }

    const p3 = parseCubicExpression('2 - 3x² + x³');
    expect(p3.ok).toBe(true);
    if (p3.ok) {
      expect(p3.coeffs).toEqual({
        a: frac(1n),
        b: frac(-3n),
        c: frac(0n),
        d: frac(2n),
      });
    }

    const p4 = parseCubicExpression('(x - 1)^3');
    expect(p4.ok).toBe(true);
    if (p4.ok) {
      expect(p4.coeffs).toEqual({
        a: frac(1n),
        b: frac(-3n),
        c: frac(3n),
        d: frac(-1n),
      });
    }

    const p5 = parseCubicExpression('-(x+1)(x-1)(x-2)');
    expect(p5.ok).toBe(true);
    if (p5.ok) {
      // -(x^2 - 1)(x - 2) = -(x^3 - 2x^2 - x + 2) = -x^3 + 2x^2 + x - 2
      expect(p5.coeffs).toEqual({
        a: frac(-1n),
        b: frac(2n),
        c: frac(1n),
        d: frac(-2n),
      });
    }
  });

  it('rejects a = 0, higher degree, and x in denominator', () => {
    expect(parseCubicExpression('x^2 - 2x + 1').ok).toBe(false);
    expect(parseCubicExpression('x^4 - 1').ok).toBe(false);
    expect(parseCubicExpression('1/x + x^3').ok).toBe(false);
    expect(parseCubicExpression('').ok).toBe(false);
  });
});

describe('cubicSurvey — SGK Toán 12 analysis', () => {
  it('analyzes y = x^3 - 3x^2 + 2 (a > 0, two extrema, 3 exact Ox roots)', () => {
    const parsed = parseCubicExpression('x^3 - 3x^2 + 2');
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const res = analyzeCubicFunction(parsed.coeffs);
    expect(res.signA).toBe('positive');
    expect(res.caseType).toBe('two_extrema');
    expect(res.deltaPrime).toEqual(frac(9n));
    expect(res.critical1?.kind).toBe('CD');
    expect(res.critical1?.xNumeric).toBeCloseTo(0, 8);
    expect(res.critical1?.yNumeric).toBeCloseTo(2, 8);
    expect(res.critical2?.kind).toBe('CT');
    expect(res.critical2?.xNumeric).toBeCloseTo(2, 8);
    expect(res.critical2?.yNumeric).toBeCloseTo(-2, 8);
    expect(res.inflectionX).toEqual(frac(1n));
    expect(res.inflectionY).toEqual(frac(0n));
    expect(res.limNegInfLatex).toBe('-\\infty');
    expect(res.limPosInfLatex).toBe('+\\infty');

    // Line through (0; 2) and (2; -2) is y = -2x + 2
    expect(res.extremaLine?.m).toEqual(frac(-2n));
    expect(res.extremaLine?.n).toEqual(frac(2n));

    // Tangent at I(1; 0): y'(1) = -3 -> y = -3x + 3
    expect(res.inflectionTangent.m).toEqual(frac(-3n));
    expect(res.inflectionTangent.n).toEqual(frac(3n));

    // Ox roots: 1 - sqrt(3), 1, 1 + sqrt(3)
    expect(res.xIntercepts).toHaveLength(3);
    expect(res.xIntercepts[0]!.xNumeric).toBeCloseTo(1 - Math.sqrt(3), 6);
    expect(res.xIntercepts[1]!.xNumeric).toBeCloseTo(1, 6);
    expect(res.xIntercepts[2]!.xNumeric).toBeCloseTo(1 + Math.sqrt(3), 6);
    expect(res.xIntercepts[0]!.isApprox).toBe(false);
    expect(res.xIntercepts[0]!.xShortLatex).toBe('1 - \\sqrt{3}');
    expect(res.xIntercepts[2]!.xShortLatex).toBe('1 + \\sqrt{3}');
  });

  it('orders x1 < x2 correctly when a < 0 (y = -x^3 + 3x - 1)', () => {
    const parsed = parseCubicExpression('-x^3 + 3x - 1');
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const res = analyzeCubicFunction(parsed.coeffs);
    expect(res.signA).toBe('negative');
    expect(res.caseType).toBe('two_extrema');
    expect(res.critical1!.xNumeric).toBeLessThan(res.critical2!.xNumeric);
    expect(res.critical1!.kind).toBe('CT');
    expect(res.critical1!.xNumeric).toBeCloseTo(-1, 8);
    expect(res.critical1!.yNumeric).toBeCloseTo(-3, 8);
    expect(res.critical2!.kind).toBe('CD');
    expect(res.critical2!.xNumeric).toBeCloseTo(1, 8);
    expect(res.critical2!.yNumeric).toBeCloseTo(1, 8);
    expect(res.limNegInfLatex).toBe('+\\infty');
    expect(res.limPosInfLatex).toBe('-\\infty');
    // Extrema line passes through (-1; -3) and (1; 1) -> y = 2x - 1
    expect(res.extremaLine?.m).toEqual(frac(2n));
    expect(res.extremaLine?.n).toEqual(frac(-1n));
  });

  it('handles exact irrational extrema & verifies extrema line passes through both extrema', () => {
    // y = x^3 - 3x^2 + x + 1 -> y' = 3x^2 - 6x + 1 -> Delta' = 6 -> x = (3 +- sqrt(6))/3
    const parsed = parseCubicExpression('x^3 - 3x^2 + x + 1');
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const res = analyzeCubicFunction(parsed.coeffs);
    expect(res.caseType).toBe('two_extrema');
    expect(res.deltaPrime).toEqual(frac(6n));
    expect(quadToLatex(res.critical1!.x)).toBe('\\frac{3 - \\sqrt{6}}{3}');
    expect(quadToLatex(res.critical2!.x)).toBe('\\frac{3 + \\sqrt{6}}{3}');

    // Check y_ext matches direct evaluation and lies on extrema line AB
    const m = toNumberF(res.extremaLine!.m);
    const n = toNumberF(res.extremaLine!.n);
    for (const cp of [res.critical1!, res.critical2!]) {
      expect(cp.yNumeric).toBeCloseTo(evalCubicAtNumeric(parsed.coeffs, cp.xNumeric), 8);
      expect(cp.yNumeric).toBeCloseTo(m * cp.xNumeric + n, 8);
    }
  });

  it('handles triple root, double root, and numerical-only irrational root', () => {
    const triple = parseCubicExpression('(x - 1)^3');
    expect(triple.ok).toBe(true);
    if (triple.ok) {
      const r = analyzeCubicFunction(triple.coeffs);
      expect(r.caseType).toBe('double_root');
      expect(r.maxPoint).toBeNull();
      expect(r.minPoint).toBeNull();
      expect(r.xIntercepts).toHaveLength(1);
      expect(r.xIntercepts[0]!.multiplicity).toBe(3);
      expect(r.xIntercepts[0]!.xNumeric).toBeCloseTo(1, 8);
    }

    const dbl = parseCubicExpression('x^3 - 3x^2');
    expect(dbl.ok).toBe(true);
    if (dbl.ok) {
      const r = analyzeCubicFunction(dbl.coeffs);
      expect(r.xIntercepts).toHaveLength(2);
      expect(r.xIntercepts[0]!.xNumeric).toBeCloseTo(0, 8);
      expect(r.xIntercepts[0]!.multiplicity).toBe(2);
      expect(r.xIntercepts[1]!.xNumeric).toBeCloseTo(3, 8);
      expect(r.xIntercepts[1]!.multiplicity).toBe(1);
    }

    const irr = parseCubicExpression('x^3 + 3x - 2');
    expect(irr.ok).toBe(true);
    if (irr.ok) {
      const r = analyzeCubicFunction(irr.coeffs);
      expect(r.caseType).toBe('no_root');
      expect(r.xIntercepts).toHaveLength(1);
      const x0 = r.xIntercepts[0]!.xNumeric;
      expect(evalCubicAtNumeric(irr.coeffs, x0)).toBeCloseTo(0, 6);
    }
  });

  it('analyzes all 6 canonical SGK presets and builds valid viewports & samples', () => {
    expect(CUBIC_PRESETS).toHaveLength(6);
    for (const preset of CUBIC_PRESETS) {
      const parsed = parseCubicExpression(preset.expression);
      expect(parsed.ok, preset.id).toBe(true);
      if (!parsed.ok) continue;
      const res = analyzeCubicFunction(parsed.coeffs);
      const vp = computeCubicViewport(
        res.coeffs,
        res.inflectionXNumeric,
        res.inflectionYNumeric,
        res.critical1,
        res.critical2,
        res.valueTable,
      );
      expect(vp.xMin).toBeLessThan(vp.xMax);
      expect(vp.yMin).toBeLessThan(vp.yMax);
      expect(vp.xMin).toBeLessThanOrEqual(res.inflectionXNumeric);
      expect(vp.xMax).toBeGreaterThanOrEqual(res.inflectionXNumeric);
      if (res.critical1 && res.critical2) {
        expect(vp.xMin).toBeLessThanOrEqual(res.critical1.xNumeric);
        expect(vp.xMax).toBeGreaterThanOrEqual(res.critical2.xNumeric);
      }
      const samples = sampleCubicCurve(res.coeffs, vp, 100);
      expect(samples).toHaveLength(101);
    }
  });
});
