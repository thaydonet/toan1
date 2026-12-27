import { describe, expect, it } from 'vitest';
import {
  analyzeQuadratic,
  checkTriangleCongruence,
  computeConicMetrics,
  computeIdentityAreas,
  computeInscribedAngle,
  computeIntegerOp,
  computeRevolutionVolume,
  computeRiemannSum,
  computeThalesRatios,
  computeTransversalAngles,
  computeUnitCircle,
  crossProduct3D,
  pointToPlaneDistance,
  projectPoint3D,
  projectPointToPlane,
  sampleSphereGreatCircle,
  sieveOfEratosthenes,
} from './kham-pha-labs-math.js';

describe('kham-pha labs math core', () => {
  it('computes 25 primes up to 100 and integer operations accurately', () => {
    const sieve = sieveOfEratosthenes(100);
    expect(sieve.primes).toHaveLength(25);
    expect(sieve.primes[0]).toBe(2);
    expect(sieve.primes[24]).toBe(97);

    expect(computeIntegerOp(-3, -4, '*').result).toBe(12);
    expect(computeIntegerOp(-5, 8, '+').result).toBe(3);
    expect(computeIntegerOp(2, -7, '-').result).toBe(9);
  });

  it('validates transversal angles and triangle congruence', () => {
    const angles = computeTransversalAngles(65);
    expect(angles.alternateInteriorDeg).toBe(65);
    expect(angles.supplementaryDeg).toBe(115);
    expect(angles.coInteriorSumDeg).toBe(180);

    const invalid = checkTriangleCongruence('ccc', [2, 3, 6]);
    expect(invalid.valid).toBe(false);

    const right345 = checkTriangleCongruence('ccc', [3, 4, 5]);
    expect(right345.valid).toBe(true);
    const sumAngles = right345.anglesDeg[0] + right345.anglesDeg[1] + right345.anglesDeg[2];
    expect(sumAngles).toBeCloseTo(180, 4);
  });

  it('verifies algebraic identities, Thales ratios, inscribed angles, and quadratics', () => {
    const sumSq = computeIdentityAreas('sum-sq', 5, 3);
    expect(sumSq.lhs).toBe(64);
    expect(sumSq.rhs).toBe(64);

    const thales = computeThalesRatios(0.4, 10, 15, 12);
    expect(thales.ad).toBeCloseTo(4, 6);
    expect(thales.de).toBeCloseTo(4.8, 6);

    const angle = computeInscribedAngle(110);
    expect(angle.inscribedDeg).toBe(55);

    const quad = analyzeQuadratic(1, -5, 6);
    expect(quad.delta).toBe(1);
    expect(quad.roots).toEqual([2, 3]);
    expect(quad.vietaSum).toBe(5);
    expect(quad.vietaProduct).toBe(6);
  });

  it('computes conics, unit circle, Riemann convergence, and Oxyz geometry', () => {
    const ellipse = computeConicMetrics('ellipse', 5, 3);
    expect(ellipse.c).toBeCloseTo(4, 6);
    expect(ellipse.eccentricity).toBeCloseTo(0.8, 6);

    const unit = computeUnitCircle(90);
    expect(unit.sin).toBeCloseTo(1, 6);
    expect(unit.cos).toBeCloseTo(0, 6);
    expect(unit.tan).toBeNull();

    const coarse = computeRiemannSum('x2', 0, 3, 4, 'mid');
    const fine = computeRiemannSum('x2', 0, 3, 60, 'mid');
    expect(fine.exact).toBeCloseTo(9, 6);
    expect(fine.error).toBeLessThan(coarse.error);

    // Volume of y = x^2 around Ox on [0, 1] is pi * integral(x^4) = pi / 5
    expect(computeRevolutionVolume('x2', 0, 1)).toBeCloseTo(Math.PI / 5, 5);

    const cross = crossProduct3D([1, 0, 0], [0, 1, 0]);
    expect(cross).toEqual([0, 0, 1]);
    expect(pointToPlaneDistance([1, 2, 2], [2, 1, -2, 5])).toBeCloseTo(5 / 3, 6);
    expect(projectPoint3D([0, 0, 0], 30, 20)).toEqual({ x: 0, y: 0, depth: 0 });

    const plane = [1, 1, 1, -3] as const;
    const m = [2, 2, 3] as const;
    const h = projectPointToPlane(m, plane);
    expect(h[0] + h[1] + h[2] - 3).toBeCloseTo(0, 6);
    const mh = Math.hypot(m[0] - h[0], m[1] - h[1], m[2] - h[2]);
    expect(mh).toBeCloseTo(pointToPlaneDistance(m, plane), 6);

    const center = [1, 1, 1] as const;
    const radius = 2.5;
    for (const axis of ['xy', 'yz', 'xz'] as const) {
      const pts = sampleSphereGreatCircle(center, radius, axis, 24);
      expect(pts).toHaveLength(25);
      expect(pts[0]![0]).toBeCloseTo(pts[24]![0], 6);
      expect(pts[0]![1]).toBeCloseTo(pts[24]![1], 6);
      expect(pts[0]![2]).toBeCloseTo(pts[24]![2], 6);
      for (const p of pts) {
        const dist = Math.hypot(p[0] - center[0], p[1] - center[1], p[2] - center[2]);
        expect(dist).toBeCloseTo(radius, 6);
      }
    }
  });
});
