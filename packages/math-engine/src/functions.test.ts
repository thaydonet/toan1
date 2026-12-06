import { describe, expect, it } from 'vitest';
import { MAX_SAMPLES, MathEngineError, sampleFunction } from './index.js';

describe('@toan1/math-engine sampleFunction', () => {
  it('samples polynomials cleanly into one continuous segment', () => {
    const result = sampleFunction('x^2 - 4', { min: -2, max: 2, samples: 4 });
    expect(result.domainGaps).toBe(0);
    expect(result.validCount).toBe(5);
    expect(result.segments).toHaveLength(1);
    expect(result.minY).toBe(-4);
    expect(result.maxY).toBe(0);
  });

  it('records domain gaps for sqrt(x) and ln(x) across negative domain', () => {
    const sqrtRes = sampleFunction('sqrt(x)', { min: -4, max: 4, samples: 8 });
    expect(sqrtRes.domainGaps).toBe(4);
    expect(sqrtRes.validCount).toBe(5);
    expect(sqrtRes.segments).toHaveLength(1);
    expect(sqrtRes.points[0]).toBeNull();

    const lnRes = sampleFunction('ln(x)', { min: -2, max: 2, samples: 4 });
    expect(lnRes.domainGaps).toBe(3); // x = -2, -1, 0
    expect(lnRes.validCount).toBe(2);
  });

  it('splits segments across vertical asymptote in 1/x', () => {
    const invRes = sampleFunction('1 / x', { min: -2, max: 2, samples: 41 });
    expect(invRes.segments.length).toBeGreaterThanOrEqual(2);
    expect(invRes.segments[0]!.every((p) => p.x < 0 && p.y < 0)).toBe(true);
    expect(invRes.segments[invRes.segments.length - 1]!.every((p) => p.x > 0 && p.y > 0)).toBe(
      true,
    );
  });

  it('validates range and sample limits', () => {
    expect(() => sampleFunction('x', { min: 2, max: 2, samples: 10 })).toThrow(MathEngineError);
    expect(() => sampleFunction('x', { min: 0, max: 1, samples: 1 })).toThrow(MathEngineError);
    expect(() => sampleFunction('x', { min: 0, max: 1, samples: MAX_SAMPLES + 1 })).toThrow(
      MathEngineError,
    );
  });
});
