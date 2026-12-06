import { describe, expect, it } from 'vitest';
import {
  computeTangentSegment,
  evaluateWave,
  evaluateWaveDerivative,
  sampleWavePoints,
} from './wave-math.js';

describe('wave-math', () => {
  it('evaluates f(x) = a * sin(b * x + c) accurately', () => {
    expect(evaluateWave(0, 2, 3, 0)).toBeCloseTo(0, 10);
    expect(evaluateWave(Math.PI / 2, 1.5, 1, 0)).toBeCloseTo(1.5, 10);
    expect(evaluateWave(0, 2, 1, Math.PI / 2)).toBeCloseTo(2, 10);
  });

  it('matches finite-difference derivative across sample points', () => {
    const a = 1.8;
    const b = 2.1;
    const c = 0.45;
    const eps = 1e-6;

    for (const x of [-2.3, -0.7, 0, 1.1, 2.4]) {
      const analytic = evaluateWaveDerivative(x, a, b, c);
      const numeric = (evaluateWave(x + eps, a, b, c) - evaluateWave(x - eps, a, b, c)) / (2 * eps);
      expect(analytic).toBeCloseTo(numeric, 6);
    }
  });

  it('samples requested number of points and builds tangent segment passing through (x0, y0)', () => {
    const samples = sampleWavePoints(1.2, 1.5, 0, -4, 4, 50);
    expect(samples).toHaveLength(51);
    expect(samples[0]?.x).toBe(-4);
    expect(samples[50]?.x).toBe(4);

    const seg = computeTangentSegment(0.5, 1.4, 1.2, 0, 1);
    const midpointY = (seg.p1.y + seg.p2.y) / 2;
    expect(midpointY).toBeCloseTo(seg.y0, 10);
    expect((seg.p2.y - seg.p1.y) / (seg.p2.x - seg.p1.x)).toBeCloseTo(seg.slope, 10);
  });
});
