import { describe, expect, it } from 'vitest';
import {
  MathEngineError,
  differentiate,
  evaluateExpression,
  nearlyEqual,
  numericalDerivative,
  numericalIntegral,
} from './index.js';

describe('@toan1/math-engine calculus', () => {
  it('differentiates polynomials, products, quotients, powers, and transcendental functions accurately', () => {
    const cases = [
      { expr: 'x^3 - 3*x + 5', xs: [-2, 0, 1.5, 3] },
      { expr: 'x * sin(2*x)', xs: [-1.2, 0.3, 1.7] },
      { expr: '(x^2 + 1) / (x + 2)', xs: [-1, 0.5, 2.5] },
      { expr: 'exp(-x^2) + ln(x + 3)', xs: [-1.5, 0, 2] },
      { expr: 'sqrt(x^2 + 4) + tan(0.4*x)', xs: [-1, 0.2, 1.5] },
      { expr: '2^x', xs: [-1, 0, 2] },
    ];

    for (const testCase of cases) {
      const deriv = differentiate(testCase.expr, 'x');
      for (const x of testCase.xs) {
        const symbolicVal = evaluateExpression(deriv, { x });
        const numericVal = numericalDerivative(testCase.expr, x);
        expect(nearlyEqual(symbolicVal, numericVal, 1e-6, 1e-6)).toBe(true);
      }
    }
  });

  it('treats other parameters as constants when differentiating with respect to x', () => {
    const deriv = differentiate('a*x^2 + b', 'x');
    expect(evaluateExpression(deriv, { a: 3, x: 4 })).toBe(24);
  });

  it('rejects unsupported non-differentiable functions in symbolic differentiation', () => {
    expect(() => differentiate('abs(x)', 'x')).toThrow(MathEngineError);
  });

  it('computes Composite Simpson numerical integrals accurately', () => {
    const sinArea = numericalIntegral('sin(x)', 0, Math.PI, { intervals: 200 });
    expect(sinArea.domainErrors).toBe(0);
    expect(sinArea.value).toBeCloseTo(2, 8);

    const cubicArea = numericalIntegral('x^3', 0, 2, { intervals: 50 });
    expect(cubicArea.value).toBeCloseTo(4, 10);

    const domainBroken = numericalIntegral('sqrt(x)', -1, 1, { intervals: 20 });
    expect(domainBroken.domainErrors).toBeGreaterThan(0);
    expect(Number.isNaN(domainBroken.value)).toBe(true);
  });
});
