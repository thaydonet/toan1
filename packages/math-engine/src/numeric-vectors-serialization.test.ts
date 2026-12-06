import { describe, expect, it } from 'vitest';
import {
  MATH_CONFIG_SCHEMA_VERSION,
  MathEngineError,
  addVectors,
  angleBetweenVectors,
  clamp,
  deserializeGraphConfig,
  dotProduct,
  findRootBisection,
  nearlyEqual,
  normalizeVector,
  roundTo,
  scaleVector,
  serializeGraphConfig,
  subtractVectors,
  vectorMagnitude,
} from './index.js';

describe('@toan1/math-engine numeric, vectors, serialization', () => {
  it('handles numeric helpers and bisection root finding', () => {
    expect(nearlyEqual(0.1 + 0.2, 0.3)).toBe(true);
    expect(nearlyEqual(Number.NaN, 1)).toBe(false);
    expect(clamp(15, 0, 10)).toBe(10);
    expect(roundTo(3.14159265, 4)).toBe(3.1416);

    const sqrt2 = findRootBisection('x^2 - 2', 1, 2);
    expect(sqrt2?.converged).toBe(true);
    expect(sqrt2?.root).toBeCloseTo(Math.SQRT2, 8);

    expect(findRootBisection('x^2 + 1', -2, 2)).toBeNull();
  });

  it('computes 2D vector operations and guards zero-vector edge cases', () => {
    const u = { x: 3, y: 4 };
    const v = { x: -4, y: 3 };

    expect(addVectors(u, v)).toEqual({ x: -1, y: 7 });
    expect(subtractVectors(u, v)).toEqual({ x: 7, y: 1 });
    expect(scaleVector(u, 2)).toEqual({ x: 6, y: 8 });
    expect(dotProduct(u, v)).toBe(0);
    expect(vectorMagnitude(u)).toBe(5);
    expect(normalizeVector(u)).toEqual({ x: 0.6, y: 0.8 });
    expect(angleBetweenVectors(u, v)).toBeCloseTo(Math.PI / 2, 10);

    expect(() => normalizeVector({ x: 0, y: 0 })).toThrow(MathEngineError);
    expect(() => angleBetweenVectors(u, { x: 0, y: 0 })).toThrow(MathEngineError);
  });

  it('serializes and deserializes versioned graph configs safely', () => {
    const raw = serializeGraphConfig({
      schemaVersion: MATH_CONFIG_SCHEMA_VERSION,
      viewport: { xMin: -5, xMax: 5, yMin: -4, yMax: 4 },
      curves: [
        { id: 'f1', expression: 'a*sin(x)', color: '#56c8ff' },
        { id: 'f2', expression: 'x^2 - 1' },
      ],
      params: { a: 1.5 },
    });

    const restored = deserializeGraphConfig(raw);
    expect(restored.schemaVersion).toBe(1);
    expect(restored.curves).toHaveLength(2);
    expect(restored.params?.a).toBe(1.5);

    expect(() => deserializeGraphConfig('{"schemaVersion":99}')).toThrow(MathEngineError);
    expect(() =>
      deserializeGraphConfig(
        JSON.stringify({
          schemaVersion: 1,
          viewport: { xMin: -5, xMax: 5, yMin: -4, yMax: 4 },
          curves: [{ id: 'bad', expression: 'alert(1)' }],
        }),
      ),
    ).toThrow(MathEngineError);
  });
});
