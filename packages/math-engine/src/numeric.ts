import { evaluateAst, parseExpression, type ParsedExpression } from './expression.js';
import { MathEngineError, assertFiniteNumber, assertValidRange } from './validation.js';

export function nearlyEqual(a: number, b: number, absTol = 1e-9, relTol = 1e-9): boolean {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
  const diff = Math.abs(a - b);
  return diff <= Math.max(absTol, relTol * Math.max(Math.abs(a), Math.abs(b)));
}

export function clamp(value: number, min: number, max: number): number {
  assertFiniteNumber(value, 'value');
  assertFiniteNumber(min, 'min');
  assertFiniteNumber(max, 'max');
  if (min > max) {
    throw new MathEngineError('INVALID_INPUT', 'clamp min cannot exceed max.');
  }
  return Math.min(max, Math.max(min, value));
}

export function roundTo(value: number, decimals = 6): number {
  assertFiniteNumber(value, 'value');
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 12) {
    throw new MathEngineError('INVALID_INPUT', 'decimals must be an integer between 0 and 12.');
  }
  const factor = Math.pow(10, decimals);
  const rounded = Math.round((value + Number.EPSILON) * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export interface BisectionOptions {
  variable?: string;
  tolerance?: number;
  maxIterations?: number;
  params?: Readonly<Record<string, number>>;
}

export interface RootResult {
  root: number;
  valueAtRoot: number;
  iterations: number;
  converged: boolean;
}

/**
 * Finds a real root in [min, max] using bisection when f(min) and f(max) bracket a sign change.
 */
export function findRootBisection(
  expr: ParsedExpression | string,
  min: number,
  max: number,
  options: BisectionOptions = {},
): RootResult | null {
  const parsed = typeof expr === 'string' ? parseExpression(expr) : expr;
  const variable = options.variable ?? 'x';
  const tolerance = options.tolerance ?? 1e-9;
  const maxIterations = options.maxIterations ?? 80;

  assertValidRange(min, max, 'Bisection');
  assertFiniteNumber(tolerance, 'tolerance');
  if (tolerance <= 0) {
    throw new MathEngineError('INVALID_INPUT', 'tolerance must be positive.');
  }

  const baseScope = options.params ?? {};
  const evalAt = (x: number): number => evaluateAst(parsed.ast, { ...baseScope, [variable]: x });

  let a = min;
  let b = max;
  let fa = evalAt(a);
  const fb = evalAt(b);

  if (!Number.isFinite(fa) || !Number.isFinite(fb)) {
    return null;
  }
  if (Math.abs(fa) <= tolerance) {
    return { root: a, valueAtRoot: fa, iterations: 0, converged: true };
  }
  if (Math.abs(fb) <= tolerance) {
    return { root: b, valueAtRoot: fb, iterations: 0, converged: true };
  }
  if (fa * fb > 0) {
    return null;
  }

  let iterations = 0;
  let mid = (a + b) / 2;
  let fMid = evalAt(mid);

  while (iterations < maxIterations && (b - a) / 2 > tolerance) {
    iterations += 1;
    mid = (a + b) / 2;
    fMid = evalAt(mid);
    if (!Number.isFinite(fMid)) {
      return null;
    }
    if (Math.abs(fMid) <= tolerance) {
      return { root: mid, valueAtRoot: fMid, iterations, converged: true };
    }
    if (fa * fMid < 0) {
      b = mid;
    } else {
      a = mid;
      fa = fMid;
    }
  }

  return {
    root: mid,
    valueAtRoot: fMid,
    iterations,
    converged: (b - a) / 2 <= tolerance || Math.abs(fMid) <= tolerance,
  };
}
