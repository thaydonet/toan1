import { describe, expect, it } from 'vitest';
import {
  DEFAULT_VIEWPORT,
  computeFunctionView,
  computeTangentView,
  computeVectorView,
  encodeShareParams,
  readNumericParam,
} from './explore-math.js';

describe('explore-math helpers', () => {
  it('computes function sampling, domain gaps, asymptote splits, and safe errors', () => {
    const sinRes = computeFunctionView(
      'a*sin(b*x) + c',
      { a: 2, b: 1, c: 0 },
      DEFAULT_VIEWPORT,
      Math.PI / 2,
    );
    expect(sinRes.ok).toBe(true);
    if (sinRes.ok) {
      expect(sinRes.probeY).toBeCloseTo(2, 10);
      expect(sinRes.segments).toHaveLength(1);
    }

    const sqrtRes = computeFunctionView('sqrt(x)', { a: 1, b: 1, c: 0 }, DEFAULT_VIEWPORT, -2);
    expect(sqrtRes.ok).toBe(true);
    if (sqrtRes.ok) {
      expect(sqrtRes.domainGaps).toBeGreaterThan(0);
      expect(Number.isNaN(sqrtRes.probeY)).toBe(true);
    }

    const invRes = computeFunctionView('1 / x', { a: 1, b: 1, c: 0 }, DEFAULT_VIEWPORT, 2);
    expect(invRes.ok).toBe(true);
    if (invRes.ok) {
      expect(invRes.segments.length).toBeGreaterThanOrEqual(2);
    }

    const badRes = computeFunctionView('alert(1)', { a: 1, b: 1, c: 0 }, DEFAULT_VIEWPORT, 0);
    expect(badRes.ok).toBe(false);
  });

  it('computes symbolic tangent, monotonicity, and numerical fallback for non-smooth functions', () => {
    const parabola = computeTangentView('0.5*x^2', 2, DEFAULT_VIEWPORT, true);
    expect(parabola.ok).toBe(true);
    if (parabola.ok) {
      expect(parabola.isSymbolic).toBe(true);
      expect(parabola.y0).toBeCloseTo(2, 10);
      expect(parabola.slope).toBeCloseTo(2, 10);
      expect(parabola.monotonicity).toBe('increasing');
      expect(parabola.derivativeSegments.length).toBeGreaterThanOrEqual(1);
    }

    const vertex = computeTangentView('x^2', 0, DEFAULT_VIEWPORT, false);
    expect(vertex.ok).toBe(true);
    if (vertex.ok) {
      expect(vertex.monotonicity).toBe('stationary');
    }

    const absFallback = computeTangentView('abs(x)', -2, DEFAULT_VIEWPORT, true);
    expect(absFallback.ok).toBe(true);
    if (absFallback.ok) {
      expect(absFallback.isSymbolic).toBe(false);
      expect(absFallback.slope).toBeCloseTo(-1, 5);
      expect(absFallback.monotonicity).toBe('decreasing');
    }
  });

  it('computes vector sum, difference, dot product, angle, orthogonality, and zero-vector safety', () => {
    const ortho = computeVectorView({ x: 3, y: 4 }, { x: -4, y: 3 });
    expect(ortho.sum).toEqual({ x: -1, y: 7 });
    expect(ortho.difference).toEqual({ x: 7, y: 1 });
    expect(ortho.dot).toBe(0);
    expect(ortho.angleDeg).toBeCloseTo(90, 8);
    expect(ortho.isOrthogonal).toBe(true);

    const zero = computeVectorView({ x: 0, y: 0 }, { x: 2, y: 1 });
    expect(zero.angleDeg).toBeNull();
    expect(zero.isOrthogonal).toBe(false);
  });

  it('clamps and encodes URL share parameters safely', () => {
    const query = encodeShareParams({ a: 1.5, x0: -2 });
    const params = new URLSearchParams(`${query}&bad=oops&huge=999`);
    expect(readNumericParam(params, 'a', 1, -3, 3)).toBe(1.5);
    expect(readNumericParam(params, 'bad', 1, -3, 3)).toBe(1);
    expect(readNumericParam(params, 'huge', 1, -3, 3)).toBe(3);
  });
});
