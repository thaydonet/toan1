import { describe, expect, it } from 'vitest';
import {
  MAX_EXPRESSION_LENGTH,
  MathEngineError,
  evaluateExpression,
  formatAst,
  parseExpression,
} from './index.js';

describe('@toan1/math-engine expression parser & evaluator', () => {
  it('respects standard precedence including unary minus vs power and right-associative exponents', () => {
    expect(evaluateExpression('-x^2', { x: 2 })).toBe(-4);
    expect(evaluateExpression('(-x)^2', { x: 2 })).toBe(4);
    expect(evaluateExpression('2^3^2')).toBe(512);
    expect(evaluateExpression('2^-3')).toBeCloseTo(0.125, 12);
    expect(evaluateExpression('1 + 2 * 3 - 4 / 2')).toBe(5);
  });

  it('supports implicit multiplication, scientific notation, constants, and unicode operators', () => {
    expect(evaluateExpression('2x + 3(x + 1)', { x: 4 })).toBe(23);
    expect(evaluateExpression('(x + 1)(x - 1)', { x: 5 })).toBe(24);
    expect(evaluateExpression('2sin(pi / 2) + e^0')).toBeCloseTo(3, 12);
    expect(evaluateExpression('2e', {})).toBeCloseTo(2 * Math.E, 12);
    expect(evaluateExpression('1e-3 + 2·3 − 4×1')).toBeCloseTo(2.001, 12);
  });

  it('extracts sorted variable names and formats AST cleanly', () => {
    const parsed = parseExpression('a*sin(b*x + c)');
    expect(parsed.variables).toEqual(['a', 'b', 'c', 'x']);
    expect(formatAst(parsed.ast)).toContain('sin');
  });

  it('returns NaN for real-domain violations without throwing', () => {
    expect(Number.isNaN(evaluateExpression('sqrt(-1)'))).toBe(true);
    expect(Number.isNaN(evaluateExpression('ln(0)'))).toBe(true);
    expect(Number.isNaN(evaluateExpression('1 / x', { x: 0 }))).toBe(true);
    expect(Number.isNaN(evaluateExpression('asin(2)'))).toBe(true);
  });

  it('rejects empty, malformed, oversized, deeply nested, and code-injection-like inputs', () => {
    const badInputs = [
      '',
      '   ',
      'x = 1',
      'window.alert(1)',
      'process.exit()',
      'eval("1+1")',
      'unknownFn(x)',
      'sin',
      'sin()',
      'sin(1, 2)',
      '(x + 1',
      'x + )',
      '1..2',
      'x + "hello"',
    ];

    for (const bad of badInputs) {
      expect(() => parseExpression(bad)).toThrow(MathEngineError);
    }

    const tooLong = 'x+'.repeat(MAX_EXPRESSION_LENGTH);
    expect(() => parseExpression(tooLong)).toThrow(MathEngineError);

    const tooDeep = '('.repeat(40) + 'x' + ')'.repeat(40);
    expect(() => parseExpression(tooDeep)).toThrow(MathEngineError);
  });

  it('throws when required scope variable is missing', () => {
    expect(() => evaluateExpression('x + y', { x: 1 })).toThrow(MathEngineError);
  });
});
