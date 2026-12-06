import {
  collectVariables,
  evaluateAst,
  formatAst,
  parseExpression,
  type AstNode,
  type ParsedExpression,
} from './expression.js';
import { MathEngineError, assertFiniteNumber, assertValidRange } from './validation.js';

function num(value: number): AstNode {
  return { type: 'number', value };
}

function dependsOn(node: AstNode, variable: string): boolean {
  switch (node.type) {
    case 'number':
    case 'constant':
      return false;
    case 'variable':
      return node.name === variable;
    case 'unary':
      return dependsOn(node.operand, variable);
    case 'binary':
      return dependsOn(node.left, variable) || dependsOn(node.right, variable);
    case 'call':
      return node.args.some((arg) => dependsOn(arg, variable));
  }
}

function isNum(node: AstNode, target: number): boolean {
  return node.type === 'number' && node.value === target;
}

export function simplifyAst(node: AstNode): AstNode {
  switch (node.type) {
    case 'number':
    case 'constant':
    case 'variable':
      return node;

    case 'unary': {
      const operand = simplifyAst(node.operand);
      if (node.op === '+') return operand;
      if (operand.type === 'number') {
        return num(operand.value === 0 ? 0 : -operand.value);
      }
      if (operand.type === 'unary' && operand.op === '-') {
        return operand.operand;
      }
      return { type: 'unary', op: '-', operand };
    }

    case 'binary': {
      const left = simplifyAst(node.left);
      const right = simplifyAst(node.right);

      if (left.type === 'number' && right.type === 'number') {
        let folded: number | undefined;
        if (node.op === '+') folded = left.value + right.value;
        if (node.op === '-') folded = left.value - right.value;
        if (node.op === '*') folded = left.value * right.value;
        if (node.op === '/' && right.value !== 0) folded = left.value / right.value;
        if (node.op === '^') folded = Math.pow(left.value, right.value);
        if (folded !== undefined && Number.isFinite(folded)) {
          return num(folded);
        }
      }

      switch (node.op) {
        case '+':
          if (isNum(left, 0)) return right;
          if (isNum(right, 0)) return left;
          return { type: 'binary', op: '+', left, right };
        case '-':
          if (isNum(right, 0)) return left;
          if (isNum(left, 0)) return simplifyAst({ type: 'unary', op: '-', operand: right });
          return { type: 'binary', op: '-', left, right };
        case '*':
          if (isNum(left, 0) || isNum(right, 0)) return num(0);
          if (isNum(left, 1)) return right;
          if (isNum(right, 1)) return left;
          if (isNum(left, -1)) return simplifyAst({ type: 'unary', op: '-', operand: right });
          if (isNum(right, -1)) return simplifyAst({ type: 'unary', op: '-', operand: left });
          return { type: 'binary', op: '*', left, right };
        case '/':
          if (isNum(left, 0)) return num(0);
          if (isNum(right, 1)) return left;
          return { type: 'binary', op: '/', left, right };
        case '^':
          if (isNum(right, 0)) return num(1);
          if (isNum(right, 1)) return left;
          if (isNum(left, 1)) return num(1);
          return { type: 'binary', op: '^', left, right };
      }
      break;
    }

    case 'call':
      return {
        type: 'call',
        name: node.name,
        args: node.args.map(simplifyAst),
      };
  }
}

function derivePower(base: AstNode, exponent: AstNode, variable: string): AstNode {
  const baseVaries = dependsOn(base, variable);
  const expVaries = dependsOn(exponent, variable);

  if (!baseVaries && !expVaries) {
    return num(0);
  }

  if (!expVaries) {
    const expMinusOne: AstNode = { type: 'binary', op: '-', left: exponent, right: num(1) };
    const powerPart: AstNode = { type: 'binary', op: '^', left: base, right: expMinusOne };
    const term1: AstNode = { type: 'binary', op: '*', left: exponent, right: powerPart };
    return { type: 'binary', op: '*', left: term1, right: deriveAst(base, variable) };
  }

  if (!baseVaries) {
    const powNode: AstNode = { type: 'binary', op: '^', left: base, right: exponent };
    const lnBase: AstNode = { type: 'call', name: 'ln', args: [base] };
    return {
      type: 'binary',
      op: '*',
      left: { type: 'binary', op: '*', left: powNode, right: lnBase },
      right: deriveAst(exponent, variable),
    };
  }

  const powNode: AstNode = { type: 'binary', op: '^', left: base, right: exponent };
  const lnBase: AstNode = { type: 'call', name: 'ln', args: [base] };
  const termA: AstNode = {
    type: 'binary',
    op: '*',
    left: deriveAst(exponent, variable),
    right: lnBase,
  };
  const termB: AstNode = {
    type: 'binary',
    op: '/',
    left: { type: 'binary', op: '*', left: exponent, right: deriveAst(base, variable) },
    right: base,
  };
  return {
    type: 'binary',
    op: '*',
    left: powNode,
    right: { type: 'binary', op: '+', left: termA, right: termB },
  };
}

function deriveAst(node: AstNode, variable: string): AstNode {
  switch (node.type) {
    case 'number':
    case 'constant':
      return num(0);

    case 'variable':
      return num(node.name === variable ? 1 : 0);

    case 'unary':
      return node.op === '+'
        ? deriveAst(node.operand, variable)
        : { type: 'unary', op: '-', operand: deriveAst(node.operand, variable) };

    case 'binary': {
      const u = node.left;
      const v = node.right;
      switch (node.op) {
        case '+':
        case '-':
          return {
            type: 'binary',
            op: node.op,
            left: deriveAst(u, variable),
            right: deriveAst(v, variable),
          };
        case '*':
          return {
            type: 'binary',
            op: '+',
            left: { type: 'binary', op: '*', left: deriveAst(u, variable), right: v },
            right: { type: 'binary', op: '*', left: u, right: deriveAst(v, variable) },
          };
        case '/':
          return {
            type: 'binary',
            op: '/',
            left: {
              type: 'binary',
              op: '-',
              left: { type: 'binary', op: '*', left: deriveAst(u, variable), right: v },
              right: { type: 'binary', op: '*', left: u, right: deriveAst(v, variable) },
            },
            right: { type: 'binary', op: '^', left: v, right: num(2) },
          };
        case '^':
          return derivePower(u, v, variable);
      }
      break;
    }

    case 'call': {
      if (node.name === 'pow' && node.args.length === 2) {
        return derivePower(node.args[0]!, node.args[1]!, variable);
      }
      if (node.args.length !== 1) {
        throw new MathEngineError(
          'UNSUPPORTED_OPERATION',
          `Symbolic differentiation does not support "${node.name}".`,
        );
      }
      const u = node.args[0]!;
      const du = deriveAst(u, variable);
      let outer: AstNode;

      switch (node.name) {
        case 'sin':
          outer = { type: 'call', name: 'cos', args: [u] };
          break;
        case 'cos':
          outer = { type: 'unary', op: '-', operand: { type: 'call', name: 'sin', args: [u] } };
          break;
        case 'tan':
          outer = {
            type: 'binary',
            op: '/',
            left: num(1),
            right: {
              type: 'binary',
              op: '^',
              left: { type: 'call', name: 'cos', args: [u] },
              right: num(2),
            },
          };
          break;
        case 'exp':
          outer = { type: 'call', name: 'exp', args: [u] };
          break;
        case 'ln':
        case 'log':
          outer = { type: 'binary', op: '/', left: num(1), right: u };
          break;
        case 'sqrt':
          outer = {
            type: 'binary',
            op: '/',
            left: num(1),
            right: {
              type: 'binary',
              op: '*',
              left: num(2),
              right: { type: 'call', name: 'sqrt', args: [u] },
            },
          };
          break;
        case 'cbrt':
          outer = {
            type: 'binary',
            op: '/',
            left: num(1),
            right: {
              type: 'binary',
              op: '*',
              left: num(3),
              right: {
                type: 'binary',
                op: '^',
                left: u,
                right: { type: 'binary', op: '/', left: num(2), right: num(3) },
              },
            },
          };
          break;
        case 'asin':
          outer = {
            type: 'binary',
            op: '/',
            left: num(1),
            right: {
              type: 'call',
              name: 'sqrt',
              args: [
                {
                  type: 'binary',
                  op: '-',
                  left: num(1),
                  right: { type: 'binary', op: '^', left: u, right: num(2) },
                },
              ],
            },
          };
          break;
        case 'acos':
          outer = {
            type: 'unary',
            op: '-',
            operand: {
              type: 'binary',
              op: '/',
              left: num(1),
              right: {
                type: 'call',
                name: 'sqrt',
                args: [
                  {
                    type: 'binary',
                    op: '-',
                    left: num(1),
                    right: { type: 'binary', op: '^', left: u, right: num(2) },
                  },
                ],
              },
            },
          };
          break;
        case 'atan':
          outer = {
            type: 'binary',
            op: '/',
            left: num(1),
            right: {
              type: 'binary',
              op: '+',
              left: num(1),
              right: { type: 'binary', op: '^', left: u, right: num(2) },
            },
          };
          break;
        case 'sinh':
          outer = { type: 'call', name: 'cosh', args: [u] };
          break;
        case 'cosh':
          outer = { type: 'call', name: 'sinh', args: [u] };
          break;
        case 'tanh':
          outer = {
            type: 'binary',
            op: '/',
            left: num(1),
            right: {
              type: 'binary',
              op: '^',
              left: { type: 'call', name: 'cosh', args: [u] },
              right: num(2),
            },
          };
          break;
        default:
          throw new MathEngineError(
            'UNSUPPORTED_OPERATION',
            `Symbolic differentiation does not support "${node.name}".`,
          );
      }

      return { type: 'binary', op: '*', left: outer, right: du };
    }
  }
}

/**
 * Computes an elementary symbolic derivative with algebraic simplification.
 */
export function differentiate(expr: ParsedExpression | string, variable = 'x'): ParsedExpression {
  if (!/^[a-zA-Z][a-zA-Z0-9]*$/.test(variable)) {
    throw new MathEngineError('INVALID_INPUT', `Invalid variable name "${variable}".`);
  }

  const parsed = typeof expr === 'string' ? parseExpression(expr) : expr;
  const simplified = simplifyAst(deriveAst(parsed.ast, variable));
  const formatted = formatAst(simplified);

  return {
    source: `d/d${variable}(${parsed.source})`,
    normalized: formatted,
    ast: simplified,
    variables: collectVariables(simplified),
  };
}

export interface NumericalDerivativeOptions {
  variable?: string;
  step?: number;
  params?: Readonly<Record<string, number>>;
}

/**
 * Computes the central-difference derivative approximation at x.
 */
export function numericalDerivative(
  expr: ParsedExpression | string,
  x: number,
  options: NumericalDerivativeOptions = {},
): number {
  const parsed = typeof expr === 'string' ? parseExpression(expr) : expr;
  const variable = options.variable ?? 'x';
  const h = options.step ?? 1e-6;
  assertFiniteNumber(x, 'x');
  assertFiniteNumber(h, 'step');
  if (h <= 0) {
    throw new MathEngineError('INVALID_INPUT', 'step must be positive.');
  }

  const baseScope = options.params ?? {};
  const fPlus = evaluateAst(parsed.ast, { ...baseScope, [variable]: x + h });
  const fMinus = evaluateAst(parsed.ast, { ...baseScope, [variable]: x - h });
  const slope = (fPlus - fMinus) / (2 * h);
  return Number.isFinite(slope) ? slope : Number.NaN;
}

export interface NumericalIntegralOptions {
  variable?: string;
  intervals?: number;
  params?: Readonly<Record<string, number>>;
}

export interface NumericalIntegralResult {
  value: number;
  intervals: number;
  domainErrors: number;
}

/**
 * Approximates the definite integral over [min, max] using Composite Simpson's rule.
 */
export function numericalIntegral(
  expr: ParsedExpression | string,
  min: number,
  max: number,
  options: NumericalIntegralOptions = {},
): NumericalIntegralResult {
  const parsed = typeof expr === 'string' ? parseExpression(expr) : expr;
  const variable = options.variable ?? 'x';
  let intervals = options.intervals ?? 200;

  assertValidRange(min, max, 'Integration');
  if (!Number.isInteger(intervals) || intervals < 2 || intervals > 10000) {
    throw new MathEngineError(
      'LIMIT_EXCEEDED',
      'intervals must be an integer between 2 and 10000.',
    );
  }
  if (intervals % 2 !== 0) {
    intervals += 1;
  }

  const h = (max - min) / intervals;
  const scope: Record<string, number> = { ...(options.params ?? {}) };
  let sum = 0;
  let domainErrors = 0;

  for (let i = 0; i <= intervals; i += 1) {
    const x = min + i * h;
    scope[variable] = x;
    const y = evaluateAst(parsed.ast, scope);
    if (!Number.isFinite(y)) {
      domainErrors += 1;
      continue;
    }
    const weight = i === 0 || i === intervals ? 1 : i % 2 === 1 ? 4 : 2;
    sum += weight * y;
  }

  return {
    value: domainErrors > 0 ? Number.NaN : (h / 3) * sum,
    intervals,
    domainErrors,
  };
}
