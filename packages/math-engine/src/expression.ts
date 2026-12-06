import {
  MAX_AST_DEPTH,
  MAX_EXPRESSION_LENGTH,
  MathEngineError,
  isFiniteNumber,
} from './validation.js';

export type BinaryOperator = '+' | '-' | '*' | '/' | '^';
export type UnaryOperator = '+' | '-';

export type AstNode =
  | { type: 'number'; value: number }
  | { type: 'constant'; name: MathConstantName }
  | { type: 'variable'; name: string }
  | { type: 'unary'; op: UnaryOperator; operand: AstNode }
  | { type: 'binary'; op: BinaryOperator; left: AstNode; right: AstNode }
  | { type: 'call'; name: MathFunctionName; args: readonly AstNode[] };

export interface ParsedExpression {
  source: string;
  normalized: string;
  ast: AstNode;
  variables: readonly string[];
}

export type MathConstantName = 'pi' | 'e' | 'tau';

export type MathFunctionName =
  | 'sin'
  | 'cos'
  | 'tan'
  | 'asin'
  | 'acos'
  | 'atan'
  | 'sinh'
  | 'cosh'
  | 'tanh'
  | 'sqrt'
  | 'cbrt'
  | 'abs'
  | 'ln'
  | 'log'
  | 'log10'
  | 'log2'
  | 'exp'
  | 'floor'
  | 'ceil'
  | 'round'
  | 'sign'
  | 'min'
  | 'max'
  | 'pow';

const CONSTANTS: Record<MathConstantName, number> = {
  pi: Math.PI,
  e: Math.E,
  tau: Math.PI * 2,
};

interface FunctionSpec {
  minArgs: number;
  maxArgs: number;
  fn: (...args: number[]) => number;
}

const FUNCTIONS: Record<MathFunctionName, FunctionSpec> = {
  sin: { minArgs: 1, maxArgs: 1, fn: (x) => Math.sin(x) },
  cos: { minArgs: 1, maxArgs: 1, fn: (x) => Math.cos(x) },
  tan: { minArgs: 1, maxArgs: 1, fn: (x) => Math.tan(x) },
  asin: { minArgs: 1, maxArgs: 1, fn: (x) => Math.asin(x) },
  acos: { minArgs: 1, maxArgs: 1, fn: (x) => Math.acos(x) },
  atan: { minArgs: 1, maxArgs: 1, fn: (x) => Math.atan(x) },
  sinh: { minArgs: 1, maxArgs: 1, fn: (x) => Math.sinh(x) },
  cosh: { minArgs: 1, maxArgs: 1, fn: (x) => Math.cosh(x) },
  tanh: { minArgs: 1, maxArgs: 1, fn: (x) => Math.tanh(x) },
  sqrt: { minArgs: 1, maxArgs: 1, fn: (x) => Math.sqrt(x) },
  cbrt: { minArgs: 1, maxArgs: 1, fn: (x) => Math.cbrt(x) },
  abs: { minArgs: 1, maxArgs: 1, fn: (x) => Math.abs(x) },
  ln: { minArgs: 1, maxArgs: 1, fn: (x) => Math.log(x) },
  log: { minArgs: 1, maxArgs: 1, fn: (x) => Math.log(x) },
  log10: { minArgs: 1, maxArgs: 1, fn: (x) => Math.log10(x) },
  log2: { minArgs: 1, maxArgs: 1, fn: (x) => Math.log2(x) },
  exp: { minArgs: 1, maxArgs: 1, fn: (x) => Math.exp(x) },
  floor: { minArgs: 1, maxArgs: 1, fn: (x) => Math.floor(x) },
  ceil: { minArgs: 1, maxArgs: 1, fn: (x) => Math.ceil(x) },
  round: { minArgs: 1, maxArgs: 1, fn: (x) => Math.round(x) },
  sign: { minArgs: 1, maxArgs: 1, fn: (x) => Math.sign(x) },
  min: { minArgs: 1, maxArgs: 16, fn: (...xs) => Math.min(...xs) },
  max: { minArgs: 1, maxArgs: 16, fn: (...xs) => Math.max(...xs) },
  pow: { minArgs: 2, maxArgs: 2, fn: (a, b) => Math.pow(a, b) },
};

type Token =
  | { kind: 'number'; value: number; pos: number }
  | { kind: 'ident'; value: string; pos: number }
  | { kind: 'op'; value: BinaryOperator; pos: number }
  | { kind: 'lparen'; pos: number }
  | { kind: 'rparen'; pos: number }
  | { kind: 'comma'; pos: number };

function isConstantName(name: string): name is MathConstantName {
  return Object.prototype.hasOwnProperty.call(CONSTANTS, name);
}

function isFunctionName(name: string): name is MathFunctionName {
  return Object.prototype.hasOwnProperty.call(FUNCTIONS, name);
}

function normalizeSource(source: string): string {
  return source
    .replace(/\u2212/g, '-')
    .replace(/[\u00b7\u00d7]/g, '*')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(normalized: string): Token[] {
  const raw: Token[] = [];
  let i = 0;

  while (i < normalized.length) {
    const ch = normalized[i]!;

    if (ch === ' ') {
      i += 1;
      continue;
    }

    if ((ch >= '0' && ch <= '9') || ch === '.') {
      const start = i;
      let hasDigits = false;

      while (i < normalized.length && normalized[i]! >= '0' && normalized[i]! <= '9') {
        hasDigits = true;
        i += 1;
      }

      if (i < normalized.length && normalized[i] === '.') {
        i += 1;
        while (i < normalized.length && normalized[i]! >= '0' && normalized[i]! <= '9') {
          hasDigits = true;
          i += 1;
        }
      }

      if (!hasDigits) {
        throw new MathEngineError('SYNTAX_ERROR', `Unexpected "." at position ${start}.`);
      }

      if (i < normalized.length && (normalized[i] === 'e' || normalized[i] === 'E')) {
        const expLookahead = normalized.slice(i);
        const expMatch = /^[eE][+-]?\d+/.exec(expLookahead);
        if (expMatch) {
          i += expMatch[0].length;
        }
      }

      if (i < normalized.length && normalized[i] === '.') {
        throw new MathEngineError('SYNTAX_ERROR', `Malformed number near position ${start}.`);
      }

      const value = Number(normalized.slice(start, i));
      if (!Number.isFinite(value)) {
        throw new MathEngineError('INVALID_INPUT', `Number overflow near position ${start}.`);
      }

      raw.push({ kind: 'number', value, pos: start });
      continue;
    }

    if ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z')) {
      const start = i;
      while (
        i < normalized.length &&
        ((normalized[i]! >= 'a' && normalized[i]! <= 'z') ||
          (normalized[i]! >= 'A' && normalized[i]! <= 'Z') ||
          (normalized[i]! >= '0' && normalized[i]! <= '9'))
      ) {
        i += 1;
      }
      raw.push({ kind: 'ident', value: normalized.slice(start, i), pos: start });
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      raw.push({ kind: 'op', value: ch, pos: i });
      i += 1;
      continue;
    }

    if (ch === '(') {
      raw.push({ kind: 'lparen', pos: i });
      i += 1;
      continue;
    }

    if (ch === ')') {
      raw.push({ kind: 'rparen', pos: i });
      i += 1;
      continue;
    }

    if (ch === ',') {
      raw.push({ kind: 'comma', pos: i });
      i += 1;
      continue;
    }

    throw new MathEngineError('SYNTAX_ERROR', `Unsupported character "${ch}" at position ${i}.`);
  }

  const tokens: Token[] = [];
  for (let idx = 0; idx < raw.length; idx += 1) {
    const current = raw[idx]!;
    tokens.push(current);

    const next = raw[idx + 1];
    if (!next) continue;

    const currentEndsValue =
      current.kind === 'number' || current.kind === 'rparen' || current.kind === 'ident';
    const nextStartsValue =
      next.kind === 'number' || next.kind === 'lparen' || next.kind === 'ident';

    if (currentEndsValue && nextStartsValue) {
      // Never insert implicit multiplication between an identifier and "(" so
      // function calls like sin(x) or unknownFn(x) are always validated as calls.
      if (!(current.kind === 'ident' && next.kind === 'lparen')) {
        tokens.push({ kind: 'op', value: '*', pos: next.pos });
      }
    }
  }

  return tokens;
}

class Parser {
  private readonly tokens: readonly Token[];
  private cursor = 0;

  constructor(tokens: readonly Token[]) {
    this.tokens = tokens;
  }

  private peek(): Token | undefined {
    return this.tokens[this.cursor];
  }

  private consume(): Token | undefined {
    const tok = this.tokens[this.cursor];
    this.cursor += 1;
    return tok;
  }

  private assertDepth(depth: number): void {
    if (depth > MAX_AST_DEPTH) {
      throw new MathEngineError(
        'LIMIT_EXCEEDED',
        `Expression exceeds maximum AST depth of ${MAX_AST_DEPTH}.`,
      );
    }
  }

  parse(): AstNode {
    const node = this.parseAddSub(1);
    const trailing = this.peek();
    if (trailing) {
      throw new MathEngineError('SYNTAX_ERROR', `Unexpected token near position ${trailing.pos}.`);
    }
    return node;
  }

  private parseAddSub(depth: number): AstNode {
    this.assertDepth(depth);
    let node = this.parseMulDiv(depth + 1);

    while (true) {
      const tok = this.peek();
      if (tok?.kind === 'op' && (tok.value === '+' || tok.value === '-')) {
        this.consume();
        const right = this.parseMulDiv(depth + 1);
        node = { type: 'binary', op: tok.value, left: node, right };
      } else {
        break;
      }
    }

    return node;
  }

  private parseMulDiv(depth: number): AstNode {
    this.assertDepth(depth);
    let node = this.parseUnary(depth + 1);

    while (true) {
      const tok = this.peek();
      if (tok?.kind === 'op' && (tok.value === '*' || tok.value === '/')) {
        this.consume();
        const right = this.parseUnary(depth + 1);
        node = { type: 'binary', op: tok.value, left: node, right };
      } else {
        break;
      }
    }

    return node;
  }

  private parseUnary(depth: number): AstNode {
    this.assertDepth(depth);
    const tok = this.peek();
    if (tok?.kind === 'op' && (tok.value === '+' || tok.value === '-')) {
      this.consume();
      const operand = this.parseUnary(depth + 1);
      return tok.value === '+' ? operand : { type: 'unary', op: '-', operand };
    }
    return this.parsePower(depth + 1);
  }

  private parsePower(depth: number): AstNode {
    this.assertDepth(depth);
    const left = this.parsePrimary(depth + 1);
    const tok = this.peek();
    if (tok?.kind === 'op' && tok.value === '^') {
      this.consume();
      const right = this.parseUnary(depth + 1);
      return { type: 'binary', op: '^', left, right };
    }
    return left;
  }

  private parsePrimary(depth: number): AstNode {
    this.assertDepth(depth);
    const tok = this.consume();
    if (!tok) {
      throw new MathEngineError('SYNTAX_ERROR', 'Unexpected end of expression.');
    }

    if (tok.kind === 'number') {
      return { type: 'number', value: tok.value };
    }

    if (tok.kind === 'ident') {
      const next = this.peek();
      if (next?.kind === 'lparen') {
        if (!isFunctionName(tok.value)) {
          throw new MathEngineError(
            'UNSUPPORTED_OPERATION',
            `Function "${tok.value}" is not supported.`,
          );
        }
        this.consume();
        const args: AstNode[] = [];
        if (this.peek()?.kind !== 'rparen') {
          while (true) {
            args.push(this.parseAddSub(depth + 1));
            const sep = this.peek();
            if (sep?.kind === 'comma') {
              this.consume();
              continue;
            }
            break;
          }
        }
        const close = this.consume();
        if (close?.kind !== 'rparen') {
          throw new MathEngineError(
            'SYNTAX_ERROR',
            `Expected closing ")" for "${tok.value}(" started at position ${tok.pos}.`,
          );
        }

        const spec = FUNCTIONS[tok.value];
        if (args.length < spec.minArgs || args.length > spec.maxArgs) {
          throw new MathEngineError(
            'SYNTAX_ERROR',
            `Function "${tok.value}" expects ${spec.minArgs === spec.maxArgs ? spec.minArgs : `${spec.minArgs}-${spec.maxArgs}`} argument(s), got ${args.length}.`,
          );
        }

        return { type: 'call', name: tok.value, args };
      }

      if (isFunctionName(tok.value)) {
        throw new MathEngineError(
          'SYNTAX_ERROR',
          `Function "${tok.value}" requires parentheses at position ${tok.pos}.`,
        );
      }

      if (isConstantName(tok.value)) {
        return { type: 'constant', name: tok.value };
      }

      return { type: 'variable', name: tok.value };
    }

    if (tok.kind === 'lparen') {
      const inner = this.parseAddSub(depth + 1);
      const close = this.consume();
      if (close?.kind !== 'rparen') {
        throw new MathEngineError('SYNTAX_ERROR', `Unclosed "(" opened at position ${tok.pos}.`);
      }
      return inner;
    }

    throw new MathEngineError('SYNTAX_ERROR', `Unexpected token at position ${tok.pos}.`);
  }
}

export function collectVariables(node: AstNode): string[] {
  const vars = new Set<string>();

  const walk = (cur: AstNode): void => {
    switch (cur.type) {
      case 'variable':
        vars.add(cur.name);
        break;
      case 'unary':
        walk(cur.operand);
        break;
      case 'binary':
        walk(cur.left);
        walk(cur.right);
        break;
      case 'call':
        for (const arg of cur.args) walk(arg);
        break;
      case 'number':
      case 'constant':
        break;
    }
  };

  walk(node);
  return Array.from(vars).sort();
}

/**
 * Safely parses a mathematical expression into a typed AST without eval/new Function.
 */
export function parseExpression(source: string): ParsedExpression {
  if (typeof source !== 'string') {
    throw new MathEngineError('INVALID_INPUT', 'Expression source must be a string.');
  }

  if (source.length > MAX_EXPRESSION_LENGTH) {
    throw new MathEngineError(
      'LIMIT_EXCEEDED',
      `Expression length (${source.length}) exceeds limit of ${MAX_EXPRESSION_LENGTH} characters.`,
    );
  }

  const normalized = normalizeSource(source);
  if (normalized.length === 0) {
    throw new MathEngineError('INVALID_INPUT', 'Expression cannot be empty.');
  }

  const tokens = tokenize(normalized);
  const parser = new Parser(tokens);
  const ast = parser.parse();
  const variables = collectVariables(ast);

  return {
    source,
    normalized,
    ast,
    variables,
  };
}

export function evaluateAst(node: AstNode, scope: Readonly<Record<string, number>> = {}): number {
  let result: number;

  switch (node.type) {
    case 'number':
      result = node.value;
      break;
    case 'constant':
      result = CONSTANTS[node.name];
      break;
    case 'variable': {
      if (!Object.prototype.hasOwnProperty.call(scope, node.name)) {
        throw new MathEngineError(
          'INVALID_INPUT',
          `Missing variable "${node.name}" in evaluation scope.`,
        );
      }
      const value = scope[node.name];
      if (!isFiniteNumber(value)) {
        return Number.NaN;
      }
      result = value;
      break;
    }
    case 'unary': {
      const val = evaluateAst(node.operand, scope);
      result = node.op === '-' ? -val : val;
      break;
    }
    case 'binary': {
      const left = evaluateAst(node.left, scope);
      const right = evaluateAst(node.right, scope);
      switch (node.op) {
        case '+':
          result = left + right;
          break;
        case '-':
          result = left - right;
          break;
        case '*':
          result = left * right;
          break;
        case '/':
          result = right === 0 ? Number.NaN : left / right;
          break;
        case '^':
          result = Math.pow(left, right);
          break;
      }
      break;
    }
    case 'call': {
      const evaluatedArgs = node.args.map((arg) => evaluateAst(arg, scope));
      result = FUNCTIONS[node.name].fn(...evaluatedArgs);
      break;
    }
  }

  return Number.isFinite(result) ? result : Number.NaN;
}

/**
 * Evaluates a parsed expression or raw expression string safely against a numeric scope.
 */
export function evaluateExpression(
  expr: ParsedExpression | string,
  scope: Readonly<Record<string, number>> = {},
): number {
  const parsed = typeof expr === 'string' ? parseExpression(expr) : expr;
  return evaluateAst(parsed.ast, scope);
}

function precedence(node: AstNode): number {
  switch (node.type) {
    case 'number':
    case 'constant':
    case 'variable':
    case 'call':
      return 4;
    case 'binary':
      if (node.op === '^') return 3;
      if (node.op === '*' || node.op === '/') return 2;
      return 1;
    case 'unary':
      return 2.5;
  }
}

export function formatAst(node: AstNode): string {
  switch (node.type) {
    case 'number':
      return Number.isInteger(node.value)
        ? String(node.value)
        : String(Number(node.value.toFixed(12)));
    case 'constant':
    case 'variable':
      return node.name;
    case 'unary': {
      const inner = formatAst(node.operand);
      const needsParens = precedence(node.operand) < precedence(node);
      return node.op === '-' ? `-${needsParens ? `(${inner})` : inner}` : inner;
    }
    case 'binary': {
      const leftStr = formatAst(node.left);
      const rightStr = formatAst(node.right);
      const pSelf = precedence(node);
      const wrapLeft =
        precedence(node.left) < pSelf ||
        (node.op === '^' && node.left.type === 'binary' && node.left.op === '^') ||
        (node.op === '^' && node.left.type === 'unary');
      const wrapRight =
        precedence(node.right) < pSelf ||
        ((node.op === '-' || node.op === '/') && precedence(node.right) === pSelf);

      const l = wrapLeft ? `(${leftStr})` : leftStr;
      const r = wrapRight ? `(${rightStr})` : rightStr;
      return node.op === '^' ? `${l}^${r}` : `${l} ${node.op} ${r}`;
    }
    case 'call':
      return `${node.name}(${node.args.map(formatAst).join(', ')})`;
  }
}
