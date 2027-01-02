/**
 * Zero-dependency Dynamic Question Engine for Toan1.
 * Evaluates variable ranges (`!a:1:10!`), choice lists (`!d(2,3,4)!`),
 * exclusions (`!b#!a!!`), hidden assignments (`!m={tinh: !a!+!b!}!`),
 * math expressions (`{tinh: ...}`), and conditionals (`iff(...)`).
 */

export interface DynamicVariable {
  name: string;
  min: number;
  max: number;
  type: 'integer' | 'decimal';
  decimals?: number;
  excludeZero?: boolean;
  excludeValues?: number[];
  excludeVars?: string[];
  choices?: (string | number)[];
}

export interface DynamicQuestionTemplate {
  question?: string;
  question_text?: string;
  option_a?: string;
  option_b?: string;
  option_c?: string;
  option_d?: string;
  correct_option?: string;
  explanation?: string;
  isDynamic?: boolean;
  is_dynamic?: boolean | 0 | 1 | '0' | '1' | 'false' | 'true' | null;
}

export interface ProcessedDynamicQuestion {
  question: string;
  option_a?: string;
  option_b?: string;
  option_c?: string;
  option_d?: string;
  correct_option: string;
  explanation: string;
  variables: Record<string, string | number>;
}

export interface DynamicProcessOptions {
  seed?: number;
  rng?: () => number;
}

const EXPLICIT_VAR_DEF_REGEX =
  /!([a-zA-Z_][a-zA-Z0-9_]*)((?::-?\d+:-?\d+)?(?:#(?:-?\d+|![a-zA-Z_][a-zA-Z0-9_]*!))+|:-?\d+:-?\d+|\([^)]+\))!/g;

const DYNAMIC_DETECT_REGEX =
  /!([a-zA-Z_][a-zA-Z0-9_]*)(?:(?::-?\d+:-?\d+)?(?:#(?:-?\d+|![a-zA-Z_][a-zA-Z0-9_]*!))+|:-?\d+:-?\d+|\([^)]+\))?!|\{tinh:\s*[^}]+\}|(?<!\\)\biff\s*\([^)]+\)/i;

const ASSIGNMENT_REGEX = /!([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*\{tinh:\s*([^}]+)\}!/gi;

type EvalValue = number | string | boolean | EvalValue[];

export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface WebCryptoLike {
  getRandomValues(array: Uint32Array): Uint32Array;
}

function getWebCrypto(): WebCryptoLike | null {
  const g = globalThis as { crypto?: Partial<WebCryptoLike> };
  if (g.crypto && typeof g.crypto.getRandomValues === 'function') {
    return g.crypto as WebCryptoLike;
  }
  return null;
}

export function createCryptoRng(): () => number {
  const webCrypto = getWebCrypto();
  if (webCrypto) {
    return () => {
      const buf = new Uint32Array(1);
      webCrypto.getRandomValues(buf);
      return (buf[0] ?? 0) / 4294967296;
    };
  }
  return () => Math.random();
}

export function generateDynamicSeed(): number {
  const webCrypto = getWebCrypto();
  if (webCrypto) {
    const buf = new Uint32Array(1);
    webCrypto.getRandomValues(buf);
    return ((buf[0] ?? 0) % 0x7fffffff) + 1;
  }
  return Math.floor(Math.random() * 0x7ffffffe) + 1;
}

export function normalizeMsqCorrectOption(raw: string): string {
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned) return '';

  const letters = new Set<string>();
  if (cleaned.includes(',')) {
    for (const part of cleaned.split(',')) {
      const ch = part.trim().charAt(0);
      if (ch === 'a' || ch === 'b' || ch === 'c' || ch === 'd') {
        letters.add(ch);
      }
    }
  } else {
    for (const ch of cleaned) {
      if (ch === 'a' || ch === 'b' || ch === 'c' || ch === 'd') {
        letters.add(ch);
      }
    }
  }

  return ['a', 'b', 'c', 'd'].filter((l) => letters.has(l)).join(',');
}

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function reduceFraction(numerator: number, denominator: number): { n: number; d: number } | null {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator === 0) {
    return null;
  }
  if (numerator === 0) {
    return { n: 0, d: 1 };
  }
  // Handle decimals by scaling both numerator and denominator
  let num = numerator;
  let den = denominator;
  let scale = 0;
  while (
    (!Number.isInteger(num) || !Number.isInteger(den)) &&
    scale < 8 &&
    Math.abs(num) < 1e9 &&
    Math.abs(den) < 1e9
  ) {
    num *= 10;
    den *= 10;
    scale += 1;
  }
  num = Math.round(num);
  den = Math.round(den);
  if (den === 0) return null;

  const sign = num < 0 !== den < 0 ? -1 : 1;
  const absN = Math.abs(num);
  const absD = Math.abs(den);
  const div = gcd(absN, absD);
  return { n: sign * (absN / div), d: absD / div };
}

export function formatDynamicNumber(value: number): string {
  if (!Number.isFinite(value)) return String(value);
  const rounded = Number(value.toFixed(10));
  const clean = Object.is(rounded, -0) ? 0 : rounded;
  return String(clean);
}

function formatEvalValue(value: EvalValue): string {
  if (typeof value === 'number') return formatDynamicNumber(value);
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (Array.isArray(value)) return `[${value.map(formatEvalValue).join(', ')}]`;
  return String(value);
}

class SafeMathEvaluator {
  private tokens: string[] = [];
  private position = 0;
  private readonly scope: Record<string, EvalValue>;
  private readonly simplifyFracFn: (n: number, d: number) => string;
  private readonly toLatexFn: (n: number, d: number) => string;
  private readonly rng: () => number;

  constructor(
    scope: Record<string, EvalValue>,
    simplifyFracFn: (n: number, d: number) => string,
    toLatexFn: (n: number, d: number) => string,
    rng: () => number,
  ) {
    this.scope = scope;
    this.simplifyFracFn = simplifyFracFn;
    this.toLatexFn = toLatexFn;
    this.rng = rng;
  }

  evaluate(expression: string): EvalValue {
    const trimmed = expression.trim();
    if (!trimmed) throw new Error('Empty expression');
    if (trimmed.length > 10_000) throw new Error('Expression too long');

    this.tokens = this.tokenize(trimmed);
    this.position = 0;

    if (this.tokens.length > 512) {
      throw new Error('Expression too complex');
    }

    const result = this.logicalOr();
    if (this.position !== this.tokens.length) {
      throw new Error(`Unexpected token: ${this.tokens[this.position] ?? ''}`);
    }
    if (typeof result === 'number' && !Number.isFinite(result)) {
      throw new Error('Non-finite result');
    }
    return result;
  }

  private tokenize(expr: string): string[] {
    const tokens: string[] = [];
    let i = 0;
    const tokenRegex =
      /\s*(\d+(?:\.\d*)?(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?|===|!==|==|!=|<=|>=|&&|\|\||\*\*|[a-zA-Z_][a-zA-Z0-9_]*|'[^']*'|"[^"]*"|[+\-*/^%(),[\]<>!=])/y;

    while (i < expr.length) {
      if (/\s/.test(expr[i] ?? '')) {
        i += 1;
        continue;
      }
      tokenRegex.lastIndex = i;
      const match = tokenRegex.exec(expr);
      if (!match || !match[1]) {
        throw new Error(`Invalid character in expression near: ${expr.slice(i, i + 16)}`);
      }
      tokens.push(match[1]);
      i = tokenRegex.lastIndex;
    }
    return tokens;
  }

  private peek(): string | undefined {
    return this.tokens[this.position];
  }

  private take(token: string): boolean {
    if (this.peek() === token) {
      this.position += 1;
      return true;
    }
    return false;
  }

  private asNumber(val: EvalValue): number {
    if (typeof val === 'number') {
      if (!Number.isFinite(val)) throw new Error('Expected finite number');
      return val;
    }
    if (typeof val === 'boolean') return val ? 1 : 0;
    if (typeof val === 'string' && val.trim() !== '') {
      const parsed = Number(val);
      if (Number.isFinite(parsed)) return parsed;
    }
    throw new Error('Expected numeric value');
  }

  private asBoolean(val: EvalValue): boolean {
    if (typeof val === 'boolean') return val;
    if (typeof val === 'number') return val !== 0;
    if (typeof val === 'string')
      return val.length > 0 && val !== '0' && val.toLowerCase() !== 'false';
    return val.length > 0;
  }

  private logicalOr(): EvalValue {
    let left = this.logicalAnd();
    while (this.take('||')) {
      const right = this.logicalAnd();
      left = this.asBoolean(left) || this.asBoolean(right);
    }
    return left;
  }

  private logicalAnd(): EvalValue {
    let left = this.equality();
    while (this.take('&&')) {
      const right = this.equality();
      left = this.asBoolean(left) && this.asBoolean(right);
    }
    return left;
  }

  private equality(): EvalValue {
    let left = this.comparison();
    while (true) {
      const op = this.peek();
      if (op === '===' || op === '==' || op === '=' || op === '!==' || op === '!=') {
        this.position += 1;
        const right = this.comparison();
        const isEqual =
          typeof left === 'number' || typeof right === 'number'
            ? Number(left) === Number(right)
            : String(left) === String(right);
        left = op === '!==' || op === '!=' ? !isEqual : isEqual;
      } else {
        break;
      }
    }
    return left;
  }

  private comparison(): EvalValue {
    let left = this.sum();
    while (true) {
      const op = this.peek();
      if (op === '<' || op === '<=' || op === '>' || op === '>=') {
        this.position += 1;
        const right = this.sum();
        const lNum = this.asNumber(left);
        const rNum = this.asNumber(right);
        if (op === '<') left = lNum < rNum;
        else if (op === '<=') left = lNum <= rNum;
        else if (op === '>') left = lNum > rNum;
        else left = lNum >= rNum;
      } else {
        break;
      }
    }
    return left;
  }

  private sum(): EvalValue {
    let value = this.product();
    while (this.peek() === '+' || this.peek() === '-') {
      const op = this.tokens[this.position++]!;
      const right = this.product();
      if (op === '+') {
        if (typeof value === 'string' || typeof right === 'string') {
          value = `${formatEvalValue(value)}${formatEvalValue(right)}`;
        } else {
          value = this.asNumber(value) + this.asNumber(right);
        }
      } else {
        value = this.asNumber(value) - this.asNumber(right);
      }
    }
    return value;
  }

  private product(): EvalValue {
    let value = this.unary();
    while (
      this.peek() === '*' ||
      this.peek() === '/' ||
      this.peek() === '%' ||
      this.peek() === 'mod'
    ) {
      const op = this.tokens[this.position++]!;
      const right = this.asNumber(this.unary());
      const left = this.asNumber(value);
      if (op !== '*' && right === 0) {
        throw new Error('Division by zero');
      }
      if (op === '*') value = left * right;
      else if (op === '/') value = left / right;
      else value = left - right * Math.floor(left / right);
    }
    return value;
  }

  private unary(): EvalValue {
    if (this.take('+')) return this.asNumber(this.unary());
    if (this.take('-')) return -this.asNumber(this.unary());
    if (this.take('!')) return !this.asBoolean(this.unary());
    let value = this.primary();
    if (this.take('^') || this.take('**')) {
      const exponent = this.asNumber(this.unary());
      value = this.asNumber(value) ** exponent;
    }
    return value;
  }

  private primary(): EvalValue {
    let value: EvalValue;

    if (this.take('[')) {
      const arr: EvalValue[] = [];
      if (!this.take(']')) {
        do {
          arr.push(this.logicalOr());
        } while (this.take(','));
        if (!this.take(']')) throw new Error('Missing closing bracket');
      }
      value = arr;
    } else if (this.take('(')) {
      value = this.logicalOr();
      if (!this.take(')')) throw new Error('Missing closing parenthesis');
    } else {
      const token = this.peek();
      if (token === undefined) throw new Error('Unexpected end of expression');
      this.position += 1;

      if (/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(token)) {
        value = Number(token);
      } else if (
        (token.startsWith("'") && token.endsWith("'")) ||
        (token.startsWith('"') && token.endsWith('"'))
      ) {
        value = token.slice(1, -1);
      } else if (token === 'true') {
        value = true;
      } else if (token === 'false') {
        value = false;
      } else if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(token)) {
        throw new Error(`Invalid operand: ${token}`);
      } else if (!this.take('(')) {
        if (Object.prototype.hasOwnProperty.call(this.scope, token)) {
          value = this.scope[token]!;
        } else if (token === 'pi' || token === 'PI') {
          value = Math.PI;
        } else if (token === 'e' || token === 'E') {
          value = Math.E;
        } else {
          throw new Error(`Unknown variable: ${token}`);
        }
      } else {
        const args: EvalValue[] = [];
        if (!this.take(')')) {
          do {
            args.push(this.logicalOr());
          } while (this.take(','));
          if (!this.take(')')) throw new Error('Missing closing parenthesis in call');
        }
        value = this.callFunction(token, args);
      }
    }

    while (this.take('[')) {
      const idx = this.asNumber(this.sum());
      if (!this.take(']')) throw new Error('Missing closing bracket');
      if (!Array.isArray(value) || !Number.isInteger(idx)) {
        throw new Error('Invalid array indexing');
      }
      if (idx < 0 || idx >= value.length) {
        throw new Error('Array index out of range');
      }
      value = value[idx]!;
    }

    return value;
  }

  private callFunction(name: string, args: EvalValue[]): EvalValue {
    const numArgs = () => args.map((a) => this.asNumber(a));

    switch (name) {
      case 'frac':
      case 'fraction': {
        const [n, d] = numArgs();
        if (n === undefined || d === undefined || args.length !== 2) {
          throw new Error(`${name}() requires 2 numeric arguments`);
        }
        return this.simplifyFracFn(n, d);
      }
      case 'latex': {
        const [n, d] = numArgs();
        if (n === undefined || d === undefined || args.length !== 2) {
          throw new Error('latex() requires 2 numeric arguments');
        }
        return this.toLatexFn(n, d);
      }
      case 'round': {
        const nums = numArgs();
        if (nums.length === 1) return Math.round(nums[0]!);
        if (nums.length === 2) {
          const factor = 10 ** Math.trunc(nums[1]!);
          return Math.round(nums[0]! * factor) / factor;
        }
        throw new Error('round() requires 1 or 2 arguments');
      }
      case 'pow': {
        const [a, b] = numArgs();
        if (args.length !== 2) throw new Error('pow() requires 2 arguments');
        return a! ** b!;
      }
      case 'sqrt': {
        const [a] = numArgs();
        if (args.length !== 1) throw new Error('sqrt() requires 1 argument');
        return Math.sqrt(a!);
      }
      case 'abs': {
        const [a] = numArgs();
        if (args.length !== 1) throw new Error('abs() requires 1 argument');
        return Math.abs(a!);
      }
      case 'floor': {
        const [a] = numArgs();
        if (args.length !== 1) throw new Error('floor() requires 1 argument');
        return Math.floor(a!);
      }
      case 'ceil': {
        const [a] = numArgs();
        if (args.length !== 1) throw new Error('ceil() requires 1 argument');
        return Math.ceil(a!);
      }
      case 'sin': {
        const [a] = numArgs();
        if (args.length !== 1) throw new Error('sin() requires 1 argument');
        return Math.sin(a!);
      }
      case 'cos': {
        const [a] = numArgs();
        if (args.length !== 1) throw new Error('cos() requires 1 argument');
        return Math.cos(a!);
      }
      case 'tan': {
        const [a] = numArgs();
        if (args.length !== 1) throw new Error('tan() requires 1 argument');
        return Math.tan(a!);
      }
      case 'asin': {
        const [a] = numArgs();
        if (args.length !== 1) throw new Error('asin() requires 1 argument');
        return Math.asin(a!);
      }
      case 'acos': {
        const [a] = numArgs();
        if (args.length !== 1) throw new Error('acos() requires 1 argument');
        return Math.acos(a!);
      }
      case 'atan': {
        const [a] = numArgs();
        if (args.length !== 1) throw new Error('atan() requires 1 argument');
        return Math.atan(a!);
      }
      case 'log': {
        const nums = numArgs();
        if (nums.length === 1) return Math.log(nums[0]!);
        if (nums.length === 2) return Math.log(nums[0]!) / Math.log(nums[1]!);
        throw new Error('log() requires 1 or 2 arguments');
      }
      case 'log10': {
        const [a] = numArgs();
        if (args.length !== 1) throw new Error('log10() requires 1 argument');
        return Math.log10(a!);
      }
      case 'log2': {
        const [a] = numArgs();
        if (args.length !== 1) throw new Error('log2() requires 1 argument');
        return Math.log2(a!);
      }
      case 'exp': {
        const [a] = numArgs();
        if (args.length !== 1) throw new Error('exp() requires 1 argument');
        return Math.exp(a!);
      }
      case 'min': {
        const nums = numArgs();
        if (nums.length < 1) throw new Error('min() requires at least 1 argument');
        return Math.min(...nums);
      }
      case 'max': {
        const nums = numArgs();
        if (nums.length < 1) throw new Error('max() requires at least 1 argument');
        return Math.max(...nums);
      }
      case 'mod': {
        const [a, b] = numArgs();
        if (args.length !== 2 || b === 0) throw new Error('Invalid mod() arguments');
        return a! - b! * Math.floor(a! / b!);
      }
      case 'randomInt': {
        const [min, max] = numArgs();
        if (args.length !== 2 || min === undefined || max === undefined || min >= max) {
          throw new Error('Invalid randomInt() arguments');
        }
        const lo = Math.trunc(min);
        const hi = Math.trunc(max);
        return Math.floor(this.rng() * (hi - lo)) + lo;
      }
      default:
        throw new Error(`Unsupported function: ${name}`);
    }
  }
}

export class DynamicQuestionEngine {
  private resolveRng(options?: DynamicProcessOptions): () => number {
    if (options?.rng) return options.rng;
    if (typeof options?.seed === 'number' && Number.isFinite(options.seed)) {
      return mulberry32(Math.trunc(options.seed));
    }
    return createCryptoRng();
  }

  private generateRandomNumber(
    min: number,
    max: number,
    type: 'integer' | 'decimal',
    decimals = 2,
    excludeZero = false,
    rng: () => number = createCryptoRng(),
  ): number {
    let random: number;
    const low = Math.min(min, max);
    const high = Math.max(min, max);
    let guard = 0;
    do {
      if (type === 'integer') {
        random = Math.floor(rng() * (high - low + 1)) + low;
      } else {
        const raw = rng() * (high - low) + low;
        const scale = 10 ** decimals;
        random = Math.round(raw * scale) / scale;
      }
      guard += 1;
      if ((low === 0 && high === 0 && excludeZero) || guard > 200) break;
    } while (excludeZero && random === 0);

    return random;
  }

  private selectRandomChoice(
    choices: (string | number)[],
    rng: () => number = createCryptoRng(),
  ): string | number {
    if (choices.length === 0) return 0;
    const randomIndex = Math.floor(rng() * choices.length);
    return choices[randomIndex] ?? choices[0] ?? 0;
  }

  private simplifyFraction(numerator: number, denominator: number): string {
    const reduced = reduceFraction(numerator, denominator);
    if (!reduced) return 'undefined';
    if (reduced.n === 0) return '0';
    if (reduced.d === 1) return String(reduced.n);
    return `${reduced.n}/${reduced.d}`;
  }

  private toLatex(numerator: number, denominator: number): string {
    const reduced = reduceFraction(numerator, denominator);
    if (!reduced) return '\\text{undefined}';
    if (reduced.n === 0) return '0';
    if (reduced.d === 1) return String(reduced.n);
    const sign = reduced.n < 0 ? '-' : '';
    return `${sign}\\frac{${Math.abs(reduced.n)}}{${reduced.d}}`;
  }

  private evalExpr(
    expression: string,
    scope: Record<string, EvalValue>,
    rng: () => number,
  ): EvalValue {
    const evaluator = new SafeMathEvaluator(
      scope,
      (n, d) => this.simplifyFraction(n, d),
      (n, d) => this.toLatex(n, d),
      rng,
    );
    return evaluator.evaluate(expression);
  }

  private parseVariableDefinitions(text: string): DynamicVariable[] {
    const variableMap = new Map<string, DynamicVariable>();

    const explicitRegex = new RegExp(EXPLICIT_VAR_DEF_REGEX.source, 'g');
    let match: RegExpExecArray | null;
    while ((match = explicitRegex.exec(text)) !== null) {
      const name = match[1];
      const definition = match[2];
      if (!name || !definition || variableMap.has(name)) continue;

      if (definition.startsWith('(')) {
        const choicesStr = definition.slice(1, -1);
        const choices = choicesStr.split(',').map((raw) => {
          const trimmed = raw.trim();
          const num = Number(trimmed);
          return trimmed !== '' && Number.isFinite(num) ? num : trimmed;
        });
        variableMap.set(name, {
          name,
          min: 0,
          max: 0,
          type: 'integer',
          choices,
        });
      } else {
        let min = -10;
        let max = 10;
        const rangeMatch = /^:(-?\d+):(-?\d+)/.exec(definition);
        if (rangeMatch?.[1] && rangeMatch[2]) {
          min = Number.parseInt(rangeMatch[1], 10);
          max = Number.parseInt(rangeMatch[2], 10);
        }

        const excludeVars = Array.from(
          definition.matchAll(/#!([a-zA-Z_][a-zA-Z0-9_]*)!/g),
          (m) => m[1]!,
        ).filter(Boolean);

        const excludeValues = Array.from(definition.matchAll(/#(-?\d+)/g), (m) =>
          Number.parseInt(m[1]!, 10),
        ).filter((n) => Number.isFinite(n));

        variableMap.set(name, {
          name,
          min,
          max,
          type: 'integer',
          excludeZero: excludeValues.includes(0),
          ...(excludeValues.length > 0 ? { excludeValues } : {}),
          ...(excludeVars.length > 0 ? { excludeVars } : {}),
        });
      }
    }

    const simpleRegex = /!([a-zA-Z_][a-zA-Z0-9_]*)!/g;
    while ((match = simpleRegex.exec(text)) !== null) {
      const name = match[1];
      if (!name || variableMap.has(name)) continue;

      const iffPattern = new RegExp(
        `iff\\s*\\(\\s*!${name}!\\s*(?:===?|==?|=)\\s*([^,\\s)]+)`,
        'gi',
      );
      const iffMatches = Array.from(text.matchAll(iffPattern));
      if (iffMatches.length >= 2) {
        const choices = Array.from(
          new Set(
            iffMatches.map((m) => {
              const raw = (m[1] ?? '').trim().replace(/^['"]|['"]$/g, '');
              const num = Number(raw);
              return raw !== '' && Number.isFinite(num) ? num : raw;
            }),
          ),
        );
        variableMap.set(name, {
          name,
          min: 0,
          max: 0,
          type: 'integer',
          choices,
        });
      } else {
        variableMap.set(name, {
          name,
          min: -10,
          max: 10,
          type: 'integer',
        });
      }
    }

    return Array.from(variableMap.values());
  }

  private generateVariableValues(
    variables: DynamicVariable[],
    rng: () => number,
  ): Record<string, string | number> {
    const values: Record<string, string | number> = {};
    const pending = [...variables];

    const resolveVariable = (variable: DynamicVariable) => {
      if (variable.choices && variable.choices.length > 0) {
        values[variable.name] = this.selectRandomChoice(variable.choices, rng);
        return;
      }

      const excludedValues: (string | number)[] = [...(variable.excludeValues || [])];
      if (variable.excludeVars && variable.excludeVars.length > 0) {
        for (const depName of variable.excludeVars) {
          const depVal = values[depName];
          if (depVal !== undefined) {
            excludedValues.push(depVal);
          }
        }
      }

      let attempts = 0;
      let randomValue = 0;
      const maxAttempts = 100;
      do {
        randomValue = this.generateRandomNumber(
          variable.min,
          variable.max,
          variable.type,
          variable.decimals || 0,
          variable.excludeZero || false,
          rng,
        );
        attempts += 1;
      } while (
        excludedValues.some((v) => v === randomValue || String(v) === String(randomValue)) &&
        attempts < maxAttempts
      );

      values[variable.name] = randomValue;
    };

    for (let pass = 0; pending.length > 0 && pass < 100; pass += 1) {
      let progressed = false;
      for (let i = 0; i < pending.length;) {
        const variable = pending[i]!;
        const deps = variable.excludeVars || [];
        const hasUnresolvedDep = deps.some(
          (dep) =>
            dep !== variable.name &&
            values[dep] === undefined &&
            pending.some((p) => p.name === dep),
        );
        if (hasUnresolvedDep) {
          i += 1;
          continue;
        }
        resolveVariable(variable);
        pending.splice(i, 1);
        progressed = true;
      }
      if (!progressed) break;
    }

    for (const variable of pending) {
      resolveVariable(variable);
    }

    return values;
  }

  private applyMathRules(text: string): string {
    let result = text;
    result = result.replace(/([a-zA-Z])\^1\b/g, '$1');
    result = result.replace(/([a-zA-Z])\^0\b/g, '1');
    result = result.replace(/([+-])\s*0([a-zA-Z])(\^\d+)?/g, '');
    result = result.replace(/^\s*0([a-zA-Z])(\^\d+)?\s*([+-])/g, '');
    result = result.replace(/^\s*0([a-zA-Z])(\^\d+)?\s*$/g, '0');
    result = result.replace(/(^|[+\-={}([<>$|\s])1(?=[a-zA-Z])/g, '$1');
    result = result.replace(/\s*[+-]\s*0\s*$/g, '');
    result = result.replace(/\s*[+-]\s*0\s*([+-])/g, ' $1');
    result = result.replace(/^\s*\+\s*/, '');
    result = result.replace(/=\s*0\s*\+\s*/g, '= ');
    result = result.replace(/=\s*0\s*-\s*/g, '= -');
    result = result.replace(/=\s*[+-]\s*$/g, '= 0');

    if (result.trim() === '' || result.trim() === '=' || /^[+\-\s]*$/.test(result)) {
      return '0';
    }
    return result;
  }

  private normalizeMathSigns(text: string): string {
    let result = text;
    result = result.replace(/\+\s*-/g, '- ');
    result = result.replace(/-\s*-/g, '+ ');
    result = result.replace(/\s*(\*\*|[+\-*/])\s*/g, ' $1 ');
    result = result.replace(/([^!<>=])\s*=\s*([^=])/g, '$1 = $2');
    result = result.replace(/\^\s+/g, '^');
    result = result.replace(/\s+\^/g, '^');
    result = result.replace(/(^|[+\-*/(\s])-\s*/g, '$1-');
    result = result.replace(/^\s*-\s*/g, '-');
    return result;
  }

  private substituteVariables(text: string, values: Record<string, string | number>): string {
    let result = text.replace(new RegExp(EXPLICIT_VAR_DEF_REGEX.source, 'g'), '!$1!');
    for (const [name, value] of Object.entries(values)) {
      const regex = new RegExp(`!${name}!`, 'g');
      result = result.replace(regex, String(value));
    }
    return this.normalizeMathSigns(result);
  }

  private parseIffFunction(
    text: string,
    startIndex: number,
  ): {
    fullMatch: string;
    condition: string;
    trueValue: string;
    falseValue: string;
    endIndex: number;
  } | null {
    const iffMatch = /iff\s*\(/i.exec(text.substring(startIndex));
    if (!iffMatch || iffMatch.index === undefined) return null;

    const iffStart = startIndex + iffMatch.index;
    const argsStart = iffStart + iffMatch[0].length;
    let depth = 1;
    let currentArg = '';
    const args: string[] = [];
    let i = argsStart;
    let inQuote: "'" | '"' | null = null;

    while (i < text.length && depth > 0) {
      const ch = text[i]!;
      if (inQuote) {
        currentArg += ch;
        if (ch === '\\' && i + 1 < text.length) {
          i += 1;
          currentArg += text[i]!;
        } else if (ch === inQuote) {
          inQuote = null;
        }
        i += 1;
        continue;
      }
      if (ch === "'" || ch === '"') {
        inQuote = ch;
        currentArg += ch;
      } else if (ch === '(') {
        depth += 1;
        currentArg += ch;
      } else if (ch === ')') {
        depth -= 1;
        if (depth === 0) {
          args.push(currentArg.trim());
          break;
        }
        currentArg += ch;
      } else if (ch === ',' && depth === 1) {
        args.push(currentArg.trim());
        currentArg = '';
      } else {
        currentArg += ch;
      }
      i += 1;
    }

    if (args.length === 2) args.push('');
    if (args.length !== 3) return null;

    return {
      fullMatch: text.substring(iffStart, i + 1),
      condition: args[0] ?? '',
      trueValue: args[1] ?? '',
      falseValue: args[2] ?? '',
      endIndex: i + 1,
    };
  }

  private evaluateConditionals(
    text: string,
    values: Record<string, string | number>,
    rng: () => number,
  ): string {
    let result = text;
    for (let iteration = 0; iteration < 100; iteration += 1) {
      const lower = result.toLowerCase();
      let searchIndex = 0;
      let lastIffIndex = -1;

      while (true) {
        const foundIndex = lower.indexOf('iff', searchIndex);
        if (foundIndex === -1) break;
        const prevChar = foundIndex === 0 ? '' : result[foundIndex - 1]!;
        const isAfterPlaceholder =
          prevChar === '_' && /__HTML_TAG_\d+__$/.test(result.substring(0, foundIndex));
        const isStandaloneIff =
          foundIndex === 0 || isAfterPlaceholder || !/[a-zA-Z0-9_\\]/.test(prevChar);
        if (isStandaloneIff && /^iff\s*\(/i.test(result.substring(foundIndex))) {
          lastIffIndex = foundIndex;
        }
        searchIndex = foundIndex + 1;
      }

      if (lastIffIndex === -1) break;

      const parsed = this.parseIffFunction(result, lastIffIndex);
      if (!parsed) break;

      try {
        let evalCondition = parsed.condition.trim();
        for (const [name, value] of Object.entries(values)) {
          evalCondition = evalCondition.replace(new RegExp(`!${name}!`, 'g'), String(value));
        }

        let conditionResult = false;
        const compareMatch =
          /^['"]?([^'"!=<>]+)['"]?\s*(===|!==|==|!=|<=|>=|<|>|=)\s*['"]?([^'"!=<>]+)['"]?$/.exec(
            evalCondition,
          );

        if (compareMatch) {
          const leftVal = (compareMatch[1] ?? '').trim().replace(/^['"]|['"]$/g, '');
          const operator = compareMatch[2] ?? '';
          const rightVal = (compareMatch[3] ?? '').trim().replace(/^['"]|['"]$/g, '');
          const leftNum = Number(leftVal);
          const rightNum = Number(rightVal);
          const isNumeric =
            leftVal !== '' &&
            rightVal !== '' &&
            Number.isFinite(leftNum) &&
            Number.isFinite(rightNum);

          switch (operator) {
            case '=':
            case '===':
            case '==':
              conditionResult = isNumeric ? leftNum === rightNum : leftVal === rightVal;
              break;
            case '!==':
            case '!=':
              conditionResult = isNumeric ? leftNum !== rightNum : leftVal !== rightVal;
              break;
            case '<=':
              conditionResult = isNumeric ? leftNum <= rightNum : leftVal <= rightVal;
              break;
            case '>=':
              conditionResult = isNumeric ? leftNum >= rightNum : leftVal >= rightVal;
              break;
            case '<':
              conditionResult = isNumeric ? leftNum < rightNum : leftVal < rightVal;
              break;
            case '>':
              conditionResult = isNumeric ? leftNum > rightNum : leftVal > rightVal;
              break;
            default:
              conditionResult = false;
          }
        } else {
          try {
            const evaluated = this.evalExpr(evalCondition, values, rng);
            conditionResult = Boolean(evaluated);
          } catch {
            conditionResult = false;
          }
        }

        let selectedValue = conditionResult ? parsed.trueValue.trim() : parsed.falseValue.trim();
        for (const [name, value] of Object.entries(values)) {
          selectedValue = selectedValue.replace(new RegExp(`!${name}!`, 'g'), String(value));
        }
        selectedValue = selectedValue.replace(/^['"]|['"]$/g, '');
        result =
          result.substring(0, lastIffIndex) + selectedValue + result.substring(parsed.endIndex);
      } catch {
        result = result.substring(0, lastIffIndex) + '[ERROR]' + result.substring(parsed.endIndex);
        break;
      }
    }

    return result;
  }

  private evaluateExpressions(
    text: string,
    values: Record<string, string | number>,
    rng: () => number,
  ): string {
    let result = this.evaluateConditionals(text, values, rng);

    const assignmentRegex = new RegExp(ASSIGNMENT_REGEX.source, 'g');
    const assignmentMatches = Array.from(result.matchAll(assignmentRegex));
    for (const match of assignmentMatches) {
      const fullMatch = match[0];
      const varName = match[1];
      const expression = match[2];
      if (!varName || !expression) continue;

      try {
        let evalExpression = expression.trim();
        for (const [name, value] of Object.entries(values)) {
          evalExpression = evalExpression.replace(new RegExp(`!${name}!`, 'g'), String(value));
        }
        const evaluated = this.evalExpr(evalExpression, values, rng);
        values[varName] =
          typeof evaluated === 'number' || typeof evaluated === 'string'
            ? evaluated
            : formatEvalValue(evaluated);
      } catch {
        /* ignore invalid inline assignment */
      }
      result = result.replace(fullMatch, '');
    }

    const expressionRegex =
      /\{[tT][iI][nN][hH]:\s*([^}]+)\}|[tT][iI][nN][hH]:\s*([^\s]+(?:\([^)]*\))?(?:[+\-*/]\s*[^\s]+(?:\([^)]*\))?)*)/g;
    const matches = Array.from(result.matchAll(expressionRegex));

    for (let i = matches.length - 1; i >= 0; i -= 1) {
      const match = matches[i]!;
      const fullMatch = match[0];
      const expression = (match[1] ?? match[2] ?? '').trim();
      const matchIndex = match.index ?? 0;

      try {
        let evalExpression = expression;
        for (const [name, value] of Object.entries(values)) {
          evalExpression = evalExpression.replace(new RegExp(`!${name}!`, 'g'), String(value));
        }
        const evaluated = this.evalExpr(evalExpression, values, rng);
        const formatted = formatEvalValue(evaluated);
        result =
          result.substring(0, matchIndex) +
          formatted +
          result.substring(matchIndex + fullMatch.length);
      } catch {
        result =
          result.substring(0, matchIndex) +
          '[ERROR]' +
          result.substring(matchIndex + fullMatch.length);
      }
    }

    return result;
  }

  private protectHtmlTags(text: string): { text: string; tags: Map<string, string> } {
    const tags = new Map<string, string>();
    let counter = 0;
    const protectedText = text.replace(/<[^>]+>/g, (match) => {
      const placeholder = `__HTML_TAG_${counter}__`;
      tags.set(placeholder, match);
      counter += 1;
      return placeholder;
    });
    return { text: protectedText, tags };
  }

  private restoreHtmlTags(
    text: string,
    tags: Map<string, string>,
    values: Record<string, string | number>,
    rng: () => number,
  ): string {
    let result = text;
    for (const [placeholder, tag] of tags.entries()) {
      let processedTag = tag.replace(new RegExp(EXPLICIT_VAR_DEF_REGEX.source, 'g'), '!$1!');
      processedTag = this.evaluateConditionals(processedTag, values, rng);
      for (const [name, value] of Object.entries(values)) {
        processedTag = processedTag.replace(new RegExp(`!${name}!`, 'g'), String(value));
      }
      processedTag = processedTag.replace(
        /\{[tT][iI][nN][hH]:\s*([^}]+)\}/g,
        (full, expr: string) => {
          try {
            let evalExpr = expr.trim();
            for (const [name, value] of Object.entries(values)) {
              evalExpr = evalExpr.replace(new RegExp(`!${name}!`, 'g'), String(value));
            }
            return formatEvalValue(this.evalExpr(evalExpr, values, rng));
          } catch {
            return full;
          }
        },
      );
      result = result.replace(placeholder, () => processedTag);
    }
    return result;
  }

  public hasDynamicTokens(template: DynamicQuestionTemplate): boolean {
    const allText = [
      template.question ?? template.question_text ?? '',
      template.option_a ?? '',
      template.option_b ?? '',
      template.option_c ?? '',
      template.option_d ?? '',
      template.correct_option ?? '',
      template.explanation ?? '',
    ].join(' ');

    return DYNAMIC_DETECT_REGEX.test(allText);
  }

  public isDynamicQuestion(template: DynamicQuestionTemplate): boolean {
    if (
      template.isDynamic === true ||
      template.is_dynamic === true ||
      template.is_dynamic === 1 ||
      template.is_dynamic === '1' ||
      template.is_dynamic === 'true'
    ) {
      return true;
    }

    return this.hasDynamicTokens(template);
  }

  public processQuestion(
    template: DynamicQuestionTemplate,
    options?: DynamicProcessOptions,
  ): ProcessedDynamicQuestion {
    const rng = this.resolveRng(options);
    const qText = template.question ?? template.question_text ?? '';
    const allFields = [
      qText,
      template.option_a ?? '',
      template.option_b ?? '',
      template.option_c ?? '',
      template.option_d ?? '',
      template.correct_option ?? '',
      template.explanation ?? '',
    ];
    const allText = allFields.join(' ');

    const variables = this.parseVariableDefinitions(allText);
    const values = this.generateVariableValues(variables, rng);

    // Step 1: resolve hidden assignments (!name={tinh: ...}!) across fields
    const assignmentRegex = new RegExp(ASSIGNMENT_REGEX.source, 'g');
    const pendingAssignments = allFields.flatMap((field) =>
      Array.from(field.matchAll(assignmentRegex)),
    );
    for (const match of pendingAssignments) {
      if (match[1]) delete values[match[1]];
    }

    while (pendingAssignments.length > 0) {
      let progressed = false;
      for (let i = pendingAssignments.length - 1; i >= 0; i -= 1) {
        const match = pendingAssignments[i]!;
        const name = match[1];
        const expression = match[2];
        if (!name || !expression) {
          pendingAssignments.splice(i, 1);
          continue;
        }
        const resolved = this.substituteVariables(expression, values);
        if (/![a-zA-Z_]\w*!/.test(resolved)) continue;
        try {
          const val = this.evalExpr(resolved, values, rng);
          if (typeof val === 'number' && Number.isFinite(val)) {
            values[name] = Number(formatDynamicNumber(val));
          } else if (typeof val === 'string') {
            values[name] = val;
          }
        } catch {
          values[name] = 0;
        }
        pendingAssignments.splice(i, 1);
        progressed = true;
      }
      if (!progressed) break;
    }

    // Step 2: evaluate every field
    const processField = (raw: string, isAnswerField = false): string => {
      if (!raw) return '';
      const { text: protectedText, tags: htmlTags } = this.protectHtmlTags(raw);

      let processed = this.substituteVariables(
        protectedText.replace(new RegExp(ASSIGNMENT_REGEX.source, 'g'), ''),
        values,
      );
      processed = this.evaluateExpressions(processed, values, rng);

      const trimmed = processed.trim();
      const isChoiceLetterAnswer =
        isAnswerField &&
        (/^[A-Da-d]$/.test(trimmed) || /^[A-Da-d](?:,[A-Da-d]){1,3}$/.test(trimmed));

      if (!isChoiceLetterAnswer) {
        processed = this.applyMathRules(processed);
        processed = this.normalizeMathSigns(processed);
        processed = this.applyMathRules(processed);
      }

      processed = this.restoreHtmlTags(processed, htmlTags, values, rng);
      return isAnswerField ? processed.trim() : processed;
    };

    return {
      question: processField(qText),
      ...(template.option_a !== undefined ? { option_a: processField(template.option_a) } : {}),
      ...(template.option_b !== undefined ? { option_b: processField(template.option_b) } : {}),
      ...(template.option_c !== undefined ? { option_c: processField(template.option_c) } : {}),
      ...(template.option_d !== undefined ? { option_d: processField(template.option_d) } : {}),
      correct_option: processField(template.correct_option ?? '', true),
      explanation: processField(template.explanation ?? ''),
      variables: values,
    };
  }
}

export const dynamicQuestionEngine = new DynamicQuestionEngine();

export function hasDynamicTemplateTokens(template: DynamicQuestionTemplate): boolean {
  return dynamicQuestionEngine.hasDynamicTokens(template);
}

export function isDynamicQuestionTemplate(template: DynamicQuestionTemplate): boolean {
  return dynamicQuestionEngine.isDynamicQuestion(template);
}

export function processDynamicQuestion(
  template: DynamicQuestionTemplate,
  options?: DynamicProcessOptions,
): ProcessedDynamicQuestion {
  return dynamicQuestionEngine.processQuestion(template, options);
}
