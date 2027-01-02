import { MathEngineError, evaluateAst, parseExpression, type AstNode } from '@toan1/math-engine';
import {
  HATCH_ANGLES_DEG,
  clipBoundaryLineToViewport,
  computeExcludedHalfPlanePolygon,
  computeFeasiblePolygon,
  computeFeasibleVertices,
  generateHatchSegments,
  type InequalityRenderScene,
} from './linearInequality.js';

export type GridStyle = 'solid' | 'dashed' | 'none';
export type CurveLineStyle = 'solid' | 'dashed';
export type AsymptoteKind = 'vertical' | 'horizontal' | 'oblique';

export type GraphAsymptote =
  | { kind: 'vertical'; x: number; equation: string; label: string; color: string }
  | { kind: 'horizontal'; y: number; equation: string; label: string; color: string }
  | { kind: 'oblique'; m: number; n: number; equation: string; label: string; color: string };

export interface GraphViewport {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

export interface GraphFunctionItem {
  id: string;
  expression: string;
  color: string;
  visible: boolean;
  lineStyle: CurveLineStyle;
  strokeWidth: number;
}

export interface GraphRenderOptions {
  width: number;
  height: number;
  gridStyle: GridStyle;
  showTicks: boolean;
  showLegend: boolean;
  showOrigin: boolean;
  showAsymptotes?: boolean;
  inequalityScene?: InequalityRenderScene;
  xLabel: string;
  yLabel: string;
  title?: string;
  tickStepX?: number | 'auto';
  tickStepY?: number | 'auto';
}

export interface Point2D {
  x: number;
  y: number;
}

export interface SampledCurve {
  id: string;
  expression: string;
  normalizedExpression: string;
  color: string;
  lineStyle: CurveLineStyle;
  strokeWidth: number;
  visible: boolean;
  segments: Point2D[][];
  asymptotes: GraphAsymptote[];
  error?: string;
}

export interface GraphColorOption {
  value: string;
  label: string;
}

export const TIKZ_CURVE_COLORS: readonly GraphColorOption[] = [
  { value: '#1d4ed8', label: 'Xanh dương' },
  { value: '#dc2626', label: 'Đỏ' },
  { value: '#059669', label: 'Xanh lá' },
  { value: '#7c3aed', label: 'Tím' },
  { value: '#d97706', label: 'Cam' },
  { value: '#0891b2', label: 'Xanh ngọc' },
  { value: '#db2777', label: 'Hồng đậm' },
  { value: '#1e293b', label: 'Đen mực' },
];

export interface GraphPreset {
  id: string;
  label: string;
  viewport: GraphViewport;
  title?: string;
  functions: ReadonlyArray<{
    expression: string;
    color: string;
    lineStyle?: CurveLineStyle;
  }>;
}

export const GRAPH_PRESETS: readonly GraphPreset[] = [
  {
    id: 'ham-b1-b1',
    label: 'Bậc 1/1',
    viewport: { xMin: -4, xMax: 6, yMin: -3, yMax: 7 },
    functions: [{ expression: '(2x - 1)/(x - 1)', color: '#1d4ed8' }],
  },
  {
    id: 'ham-b2-b1',
    label: 'Bậc 2/1',
    viewport: { xMin: -4, xMax: 6, yMin: -5, yMax: 5 },
    functions: [{ expression: '(x^2 - 2x + 2)/(x - 1)', color: '#1d4ed8' }],
  },
  {
    id: 'bac-ba',
    label: 'Bậc 3',
    viewport: { xMin: -2.5, xMax: 4.5, yMin: -4, yMax: 3 },
    functions: [{ expression: 'x^3 - 3x^2 + 1', color: '#1d4ed8' }],
  },
  {
    id: 'bac-hai-duong-thang',
    label: 'Bậc 2 & Đ.thẳng',
    viewport: { xMin: -4, xMax: 6, yMin: -3, yMax: 4.5 },
    functions: [
      { expression: 'x^2 - 2x - 1', color: '#1d4ed8' },
      { expression: 'x - 1', color: '#dc2626' },
    ],
  },
  {
    id: 'luong-giac',
    label: 'sin & cos',
    viewport: { xMin: -6.5, xMax: 6.5, yMin: -2.5, yMax: 2.5 },
    functions: [
      { expression: 'sin(x)', color: '#1d4ed8' },
      { expression: 'cos(x)', color: '#dc2626' },
    ],
  },
  {
    id: 'mu-logarit',
    label: 'Mũ & Log',
    viewport: { xMin: -4, xMax: 6, yMin: -4, yMax: 6 },
    functions: [
      { expression: '2^x', color: '#1d4ed8' },
      { expression: 'log_2(x)', color: '#059669' },
      { expression: 'x', color: '#1e293b', lineStyle: 'dashed' },
    ],
  },
  {
    id: 'tri-tuyet-doi',
    label: 'Trị tuyệt đối',
    viewport: { xMin: -3, xMax: 5, yMin: -1.5, yMax: 6 },
    functions: [{ expression: '|x^2 - 2x - 3|', color: '#7c3aed' }],
  },
];

export interface GraphLayout {
  width: number;
  height: number;
  plotLeft: number;
  plotTop: number;
  plotRight: number;
  plotBottom: number;
  plotWidth: number;
  plotHeight: number;
  viewport: GraphViewport;
  xTicks: number[];
  yTicks: number[];
  xStep: number;
  yStep: number;
  originX: number;
  originY: number;
  xAxisY: number;
  yAxisX: number;
  xAxisVisible: boolean;
  yAxisVisible: boolean;
  mathToPixelX: (x: number) => number;
  mathToPixelY: (y: number) => number;
  pixelToMathX: (px: number) => number;
  pixelToMathY: (py: number) => number;
}

const KNOWN_FUNCS = new Set([
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan',
  'sinh',
  'cosh',
  'tanh',
  'sqrt',
  'cbrt',
  'abs',
  'ln',
  'log',
  'log10',
  'log2',
  'exp',
  'floor',
  'ceil',
  'round',
  'sign',
  'min',
  'max',
  'pow',
]);

/** Extracts the content of a `{...}` group starting at `startIdx`, supporting nested braces. */
function readBalancedGroup(
  input: string,
  startIdx: number,
  openChar: string,
  closeChar: string,
): { content: string; endIdx: number } | null {
  if (input[startIdx] !== openChar) return null;
  let depth = 0;
  for (let i = startIdx; i < input.length; i += 1) {
    if (input[i] === openChar) depth += 1;
    else if (input[i] === closeChar) {
      depth -= 1;
      if (depth === 0) {
        return {
          content: input.slice(startIdx + 1, i),
          endIdx: i,
        };
      }
    }
  }
  return null;
}

/** Replaces `\frac{a}{b}` recursively with `((a)/(b))`. */
function convertLatexFractions(input: string): string {
  let out = '';
  let i = 0;
  while (i < input.length) {
    if (input.startsWith('\\frac', i)) {
      let cursor = i + 5;
      while (cursor < input.length && /\s/.test(input[cursor]!)) cursor += 1;
      const numGroup = readBalancedGroup(input, cursor, '{', '}');
      if (numGroup) {
        let denStart = numGroup.endIdx + 1;
        while (denStart < input.length && /\s/.test(input[denStart]!)) denStart += 1;
        const denGroup = readBalancedGroup(input, denStart, '{', '}');
        if (denGroup) {
          const num = convertLatexFractions(numGroup.content);
          const den = convertLatexFractions(denGroup.content);
          out += `((${num})/(${den}))`;
          i = denGroup.endIdx + 1;
          continue;
        }
      }
    }
    out += input[i];
    i += 1;
  }
  return out;
}

/** Replaces `\sqrt{...}` and `^{...}` braces with standard parentheses. */
function convertLatexBracedCommands(input: string): string {
  let out = '';
  let i = 0;
  while (i < input.length) {
    if (input.startsWith('\\sqrt', i)) {
      let cursor = i + 5;
      while (cursor < input.length && /\s/.test(input[cursor]!)) cursor += 1;
      const group = readBalancedGroup(input, cursor, '{', '}');
      if (group) {
        out += `sqrt(${convertLatexBracedCommands(group.content)})`;
        i = group.endIdx + 1;
        continue;
      }
      out += 'sqrt';
      i += 5;
      continue;
    }
    if (input[i] === '^') {
      let cursor = i + 1;
      while (cursor < input.length && /\s/.test(input[cursor]!)) cursor += 1;
      const group = readBalancedGroup(input, cursor, '{', '}');
      if (group) {
        out += `^(${convertLatexBracedCommands(group.content)})`;
        i = group.endIdx + 1;
        continue;
      }
    }
    out += input[i];
    i += 1;
  }
  return out;
}

/** Rewrites `cot(...)` / `cotg(...)` to `(1/tan(...))` respecting nested parentheses. */
function rewriteCotCalls(input: string): string {
  let out = '';
  let i = 0;
  while (i < input.length) {
    const match = /^(cotg|cot)\s*\(/.exec(input.slice(i));
    const prev = i > 0 ? input[i - 1]! : '';
    const isWordBoundary = !/[a-zA-Z0-9_]/.test(prev);
    if (match && isWordBoundary) {
      const openIdx = i + match[0].length - 1;
      const group = readBalancedGroup(input, openIdx, '(', ')');
      if (group) {
        out += `(1/tan(${rewriteCotCalls(group.content)}))`;
        i = group.endIdx + 1;
        continue;
      }
    }
    out += input[i];
    i += 1;
  }
  return out;
}

/** Rewrites `log_{a}(expr)` / `log_a(expr)` to `(ln(expr)/ln(a))`, keeping `log_2` and `log_10`. */
function rewriteLogBaseCalls(input: string): string {
  let out = '';
  let i = 0;
  while (i < input.length) {
    const prev = i > 0 ? input[i - 1]! : '';
    const isWordBoundary = !/[a-zA-Z0-9_]/.test(prev);
    if (isWordBoundary && input.startsWith('log_', i)) {
      let cursor = i + 4;
      let base = '';
      if (input[cursor] === '{') {
        const baseGroup = readBalancedGroup(input, cursor, '{', '}');
        if (baseGroup) {
          base = baseGroup.content.trim();
          cursor = baseGroup.endIdx + 1;
        }
      } else {
        const baseMatch = /^([a-zA-Z0-9.]+)/.exec(input.slice(cursor));
        if (baseMatch) {
          base = baseMatch[1]!;
          cursor += baseMatch[0].length;
        }
      }
      while (cursor < input.length && /\s/.test(input[cursor]!)) cursor += 1;
      if (base && input[cursor] === '(') {
        const argGroup = readBalancedGroup(input, cursor, '(', ')');
        if (argGroup) {
          const arg = rewriteLogBaseCalls(argGroup.content);
          if (base === '2') {
            out += `log2(${arg})`;
          } else if (base === '10') {
            out += `log10(${arg})`;
          } else if (base === 'e') {
            out += `ln(${arg})`;
          } else {
            out += `(ln(${arg})/ln(${base}))`;
          }
          i = argGroup.endIdx + 1;
          continue;
        }
      }
    }
    out += input[i];
    i += 1;
  }
  return out;
}

/** Converts `|...|` absolute value bars into `abs(...)` using a context-aware stack scanner. */
function convertAbsoluteValueBars(input: string): string {
  let out = '';
  let openCount = 0;
  let lastKind: 'none' | 'operator' | 'open_bar' | 'close_bar' | 'value' = 'none';

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i]!;
    if (/\s/.test(ch)) {
      out += ch;
      continue;
    }

    if (ch === '|') {
      const shouldOpen = openCount === 0 || lastKind === 'operator' || lastKind === 'open_bar';

      if (shouldOpen) {
        if (lastKind === 'value') {
          const trailingIdent = /([a-zA-Z][a-zA-Z0-9]*)\s*$/.exec(out);
          if (trailingIdent && KNOWN_FUNCS.has(trailingIdent[1]!)) {
            out += '(abs(';
            openCount += 1;
            lastKind = 'open_bar';
            continue;
          }
          out += '*abs(';
        } else if (lastKind === 'close_bar') {
          out += '*abs(';
        } else {
          out += 'abs(';
        }
        openCount += 1;
        lastKind = 'open_bar';
      } else {
        out += ')';
        openCount -= 1;
        lastKind = 'close_bar';
      }
      continue;
    }

    out += ch;
    if (
      ch === '+' ||
      ch === '-' ||
      ch === '*' ||
      ch === '/' ||
      ch === '^' ||
      ch === '(' ||
      ch === ',' ||
      ch === '='
    ) {
      lastKind = 'operator';
    } else {
      lastKind = 'value';
    }
  }

  if (openCount !== 0) {
    throw new MathEngineError('SYNTAX_ERROR', 'Thiếu dấu đóng | trong giá trị tuyệt đối.');
  }

  // Wrap any `func(abs(...)` opened via shorthand `func|x|`? Wait: balance parens if we emitted `(abs(`.
  // Count unmatched '(' just in case a function name directly preceded `|`.
  let balance = 0;
  for (const ch of out) {
    if (ch === '(') balance += 1;
    else if (ch === ')') balance -= 1;
  }
  if (balance > 0) {
    // Only happens when `func|...|` emitted an extra `(`; re-scan cleanly with a close stack.
    return convertAbsoluteValueBarsWithFuncWrap(input);
  }

  return out;
}

function convertAbsoluteValueBarsWithFuncWrap(input: string): string {
  let out = '';
  const closeStack: string[] = [];
  let lastKind: 'none' | 'operator' | 'open_bar' | 'close_bar' | 'value' = 'none';

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i]!;
    if (/\s/.test(ch)) {
      out += ch;
      continue;
    }

    if (ch === '|') {
      const shouldOpen =
        closeStack.length === 0 || lastKind === 'operator' || lastKind === 'open_bar';

      if (shouldOpen) {
        if (lastKind === 'value') {
          const trailingIdent = /([a-zA-Z][a-zA-Z0-9]*)\s*$/.exec(out);
          if (trailingIdent && KNOWN_FUNCS.has(trailingIdent[1]!)) {
            out += '(abs(';
            closeStack.push('))');
            lastKind = 'open_bar';
            continue;
          }
          out += '*abs(';
        } else if (lastKind === 'close_bar') {
          out += '*abs(';
        } else {
          out += 'abs(';
        }
        closeStack.push(')');
        lastKind = 'open_bar';
      } else {
        out += closeStack.pop()!;
        lastKind = 'close_bar';
      }
      continue;
    }

    out += ch;
    if (
      ch === '+' ||
      ch === '-' ||
      ch === '*' ||
      ch === '/' ||
      ch === '^' ||
      ch === '(' ||
      ch === ',' ||
      ch === '='
    ) {
      lastKind = 'operator';
    } else {
      lastKind = 'value';
    }
  }

  if (closeStack.length !== 0) {
    throw new MathEngineError('SYNTAX_ERROR', 'Thiếu dấu đóng | trong giá trị tuyệt đối.');
  }

  return out;
}

/**
 * Strips leading `y =` / `f(x) =`, normalizes Unicode, LaTeX, Vietnamese aliases,
 * and absolute-value bars, then returns a safe math-engine expression string.
 */
export function preprocessGraphExpression(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new MathEngineError('INVALID_INPUT', 'Vui lòng nhập biểu thức hàm số.');
  }

  // Strip optional leading assignment like `y =`, `y1 =`, `f(x) =`, `g(x) =`
  let expr = trimmed.replace(/^\s*(?:y\d*|[a-zA-Z]\s*\(\s*x\s*\))\s*=\s*/, '');

  // Convert basic LaTeX tokens before general Unicode normalization
  expr = expr
    .replace(/\\left\s*\|/g, '|')
    .replace(/\\right\s*\|/g, '|')
    .replace(/\\left\s*\(/g, '(')
    .replace(/\\right\s*\)/g, ')')
    .replace(/\\left\s*\[/g, '(')
    .replace(/\\right\s*\]/g, ')')
    .replace(/\\cdot|\\times/g, '*')
    .replace(/\\div/g, '/')
    .replace(/\\pi\b/g, 'pi')
    .replace(/\\(sin|cos|tan|cot|asin|acos|atan|sinh|cosh|tanh|ln|log|exp)\b/g, '$1');

  expr = convertLatexFractions(expr);
  expr = convertLatexBracedCommands(expr);

  // Normalize Unicode math symbols
  expr = expr
    .replace(/[\u2212\u2013\u2014]/g, '-')
    .replace(/[\u00d7\u00b7]/g, '*')
    .replace(/\u00f7/g, '/')
    .replace(/π/g, 'pi')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/⁴/g, '^4')
    .replace(/⁵/g, '^5')
    .replace(/√\s*\(/g, 'sqrt(')
    .replace(/√\s*([a-zA-Z0-9.]+)/g, 'sqrt($1)');

  // Convert Vietnamese & common log/trig aliases
  expr = expr.replace(/\btg\s*\(/g, 'tan(');
  expr = rewriteLogBaseCalls(expr);
  expr = rewriteCotCalls(expr);

  // Convert shorthand calls without parentheses: e.g. `sin x`, `cos 2x`
  expr = expr.replace(/\b(sin|cos|tan|ln|sqrt|abs)\s+([a-zA-Z0-9.]+)/g, '$1($2)');

  // Convert absolute value bars `|...|` -> `abs(...)`
  expr = convertAbsoluteValueBars(expr);

  return expr.trim();
}

function compileGraphExpression(raw: string): { normalized: string; ast: AstNode } {
  const normalized = preprocessGraphExpression(raw);
  const parsed = parseExpression(normalized);
  const unknownVars = parsed.variables.filter((v) => v !== 'x');
  if (unknownVars.length > 0) {
    throw new MathEngineError(
      'INVALID_INPUT',
      `Biểu thức chỉ hỗ trợ biến x (phát hiện biến lạ: ${unknownVars.join(', ')}).`,
    );
  }
  return { normalized, ast: parsed.ast };
}

function safeEval(ast: AstNode, x: number): number {
  const y = evaluateAst(ast, { x });
  return Number.isFinite(y) ? y : Number.NaN;
}

/** Evaluates a graph expression at a specific `x` value, or returns `null` if undefined/invalid. */
export function evaluateFunctionAtX(raw: string, x: number): number | null {
  try {
    const { ast } = compileGraphExpression(raw);
    const y = safeEval(ast, x);
    return Number.isFinite(y) ? y : null;
  } catch {
    return null;
  }
}

function clipSegmentPairToYBand(
  p1: Point2D,
  p2: Point2D,
  yLo: number,
  yHi: number,
): [Point2D, Point2D] | null {
  const dy = p2.y - p1.y;
  let t0 = 0;
  let t1 = 1;

  if (dy === 0) {
    if (p1.y < yLo || p1.y > yHi) return null;
    return [p1, p2];
  }

  const tLo = (yLo - p1.y) / dy;
  const tHi = (yHi - p1.y) / dy;
  const tEnter = Math.min(tLo, tHi);
  const tExit = Math.max(tLo, tHi);

  t0 = Math.max(t0, tEnter);
  t1 = Math.min(t1, tExit);
  if (t0 > t1) return null;

  const dx = p2.x - p1.x;
  const c1: Point2D = t0 === 0 ? p1 : { x: p1.x + t0 * dx, y: p1.y + t0 * dy };
  const c2: Point2D = t1 === 1 ? p2 : { x: p1.x + t1 * dx, y: p1.y + t1 * dy };
  return [c1, c2];
}

function clipRawSegments(rawSegments: Point2D[][], yLo: number, yHi: number): Point2D[][] {
  const clipped: Point2D[][] = [];
  for (const seg of rawSegments) {
    if (seg.length === 0) continue;
    if (seg.length === 1) {
      const p = seg[0]!;
      if (p.y >= yLo && p.y <= yHi) clipped.push([p]);
      continue;
    }

    let current: Point2D[] = [];
    const flush = () => {
      if (current.length >= 2) clipped.push(current);
      current = [];
    };

    for (let i = 0; i < seg.length - 1; i += 1) {
      const p1 = seg[i]!;
      const p2 = seg[i + 1]!;
      const pair = clipSegmentPairToYBand(p1, p2, yLo, yHi);
      if (!pair) {
        flush();
        continue;
      }

      const [c1, c2] = pair;
      if (current.length === 0) {
        current.push(c1, c2);
      } else {
        const last = current[current.length - 1]!;
        if (Math.abs(last.x - c1.x) > 1e-12 || Math.abs(last.y - c1.y) > 1e-12) {
          flush();
          current.push(c1, c2);
        } else {
          current.push(c2);
        }
      }
    }
    flush();
  }
  return clipped;
}

/**
 * High-precision adaptive curve sampler with domain-boundary bisection,
 * vertical asymptote splitting, and exact viewport Y-clipping.
 */
export function sampleGraphFunction(
  expression: string,
  viewport: GraphViewport,
  baseSamples = 1000,
): { normalizedExpression: string; segments: Point2D[][] } {
  const { normalized, ast } = compileGraphExpression(expression);
  const { xMin, xMax, yMin, yMax } = viewport;
  const xSpan = xMax - xMin;
  const ySpan = yMax - yMin;

  if (!(xSpan > 0) || !(ySpan > 0) || !Number.isFinite(xSpan) || !Number.isFinite(ySpan)) {
    throw new MathEngineError('INVALID_INPUT', 'Khoảng trục tọa độ không hợp lệ.');
  }

  const N = Math.max(200, Math.min(2000, Math.floor(baseSamples)));
  const yBoundPad = ySpan * 0.25;
  const minDx = xSpan * 1e-7;
  const maxDepth = 7;

  const basePoints: (Point2D | null)[] = new Array(N + 1);
  for (let i = 0; i <= N; i += 1) {
    const x = xMin + (xSpan * i) / N;
    const y = safeEval(ast, x);
    basePoints[i] = Number.isFinite(y) ? { x, y } : null;
  }

  const bisectDomainEdge = (finiteX: number, finiteY: number, invalidX: number): Point2D => {
    let fx = finiteX;
    let fy = finiteY;
    let ix = invalidX;
    for (let step = 0; step < 14; step += 1) {
      const midX = (fx + ix) * 0.5;
      const midY = safeEval(ast, midX);
      if (Number.isFinite(midY)) {
        fx = midX;
        fy = midY;
      } else {
        ix = midX;
      }
    }
    return { x: fx, y: fy };
  };

  const rawSegments: Point2D[][] = [];
  let current: Point2D[] = [];

  const flush = () => {
    if (current.length > 0) {
      rawSegments.push(current);
      current = [];
    }
  };

  const nearOrStraddling = (y1: number, y2: number): boolean => {
    const lo = yMin - yBoundPad;
    const hi = yMax + yBoundPad;
    if (y1 >= lo && y1 <= hi) return true;
    if (y2 >= lo && y2 <= hi) return true;
    return (y1 < yMin && y2 > yMax) || (y1 > yMax && y2 < yMin);
  };

  const subdividePair = (p1: Point2D, p2: Point2D, depth: number): void => {
    const dy = Math.abs(p2.y - p1.y);
    const dx = Math.abs(p2.x - p1.x);

    if (!nearOrStraddling(p1.y, p2.y)) {
      current.push(p2);
      return;
    }

    if (dy <= ySpan * 0.025) {
      current.push(p2);
      return;
    }

    if (depth >= maxDepth || dx <= minDx) {
      const straddlesOpposite = (p1.y > yMax && p2.y < yMin) || (p1.y < yMin && p2.y > yMax);
      if (dy > ySpan * 0.6 || straddlesOpposite) {
        flush();
        current.push(p2);
      } else {
        current.push(p2);
      }
      return;
    }

    const midX = (p1.x + p2.x) * 0.5;
    const midY = safeEval(ast, midX);
    if (!Number.isFinite(midY)) {
      const leftEdge = bisectDomainEdge(p1.x, p1.y, midX);
      current.push(leftEdge);
      flush();
      const rightEdge = bisectDomainEdge(p2.x, p2.y, midX);
      current.push(rightEdge);
      subdividePair(rightEdge, p2, depth + 1);
      return;
    }

    const midPt: Point2D = { x: midX, y: midY };
    subdividePair(p1, midPt, depth + 1);
    subdividePair(midPt, p2, depth + 1);
  };

  for (let i = 0; i <= N; i += 1) {
    const pt = basePoints[i];
    if (i === 0) {
      if (pt) current.push(pt);
      continue;
    }
    const prev = basePoints[i - 1];
    if (prev && pt) {
      if (current.length === 0) current.push(prev);
      subdividePair(prev, pt, 0);
    } else if (prev && !pt) {
      const invalidX = xMin + (xSpan * i) / N;
      const edge = bisectDomainEdge(prev.x, prev.y, invalidX);
      if (current.length === 0) current.push(prev);
      if (edge.x !== prev.x || edge.y !== prev.y) current.push(edge);
      flush();
    } else if (!prev && pt) {
      const invalidX = xMin + (xSpan * (i - 1)) / N;
      const edge = bisectDomainEdge(pt.x, pt.y, invalidX);
      current.push(edge);
      if (edge.x !== pt.x || edge.y !== pt.y) {
        subdividePair(edge, pt, 0);
      }
    }
  }
  flush();

  const clipMargin = ySpan * 0.01;
  const segments = clipRawSegments(rawSegments, yMin - clipMargin, yMax + clipMargin);

  return { normalizedExpression: normalized, segments };
}

type Poly = number[];

interface RationalPoly {
  num: Poly;
  den: Poly;
}

const POLY_EPS = 1e-8;
const MAX_RATIONAL_DEGREE = 8;

function gcdInt(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

/** Formats exact integers, clean reduced fractions (d <= 16), or rounded decimals with typographic `−`. */
export function formatExactNumber(val: number): string {
  if (!Number.isFinite(val)) return '0';
  if (Math.abs(val) < 1e-9) return '0';

  const roundedInt = Math.round(val);
  if (Math.abs(val - roundedInt) < 1e-7) {
    return String(roundedInt).replace('-', '\u2212');
  }

  const sign = val < 0 ? '\u2212' : '';
  const absVal = Math.abs(val);
  for (let d = 2; d <= 16; d += 1) {
    const n = Math.round(absVal * d);
    if (Math.abs(absVal * d - n) < 1e-6) {
      const g = gcdInt(n, d);
      const rn = n / g;
      const rd = d / g;
      return rd === 1 ? `${sign}${rn}` : `${sign}${rn}/${rd}`;
    }
  }

  return String(Number(val.toFixed(3))).replace('-', '\u2212');
}

/** Formats a linear equation `y = mx + n` in standard Vietnamese textbook notation. */
export function formatLinearEquation(m: number, n: number): string {
  const parts: string[] = [];
  if (Math.abs(m) >= 1e-9) {
    if (Math.abs(m - 1) < 1e-7) {
      parts.push('x');
    } else if (Math.abs(m + 1) < 1e-7) {
      parts.push('\u2212x');
    } else {
      const mStr = formatExactNumber(m);
      parts.push(mStr.includes('/') ? `(${mStr})x` : `${mStr}x`);
    }
  }

  if (Math.abs(n) >= 1e-9) {
    if (parts.length === 0) {
      parts.push(formatExactNumber(n));
    } else if (n > 0) {
      parts.push(`+ ${formatExactNumber(n)}`);
    } else {
      parts.push(`\u2212 ${formatExactNumber(-n)}`);
    }
  }

  if (parts.length === 0) return 'y = 0';
  return `y = ${parts.join(' ')}`;
}

function trimPoly(p: Poly): Poly {
  const out = [...p];
  while (out.length > 0 && Math.abs(out[out.length - 1]!) < POLY_EPS) {
    out.pop();
  }
  return out;
}

function polyDegree(p: Poly): number {
  return trimPoly(p).length - 1;
}

function evalPoly(p: Poly, x: number): number {
  let acc = 0;
  for (let i = p.length - 1; i >= 0; i -= 1) {
    acc = acc * x + p[i]!;
  }
  return acc;
}

function polyAdd(a: Poly, b: Poly): Poly {
  const len = Math.max(a.length, b.length);
  const out: Poly = new Array(len).fill(0);
  for (let i = 0; i < len; i += 1) {
    out[i] = (a[i] ?? 0) + (b[i] ?? 0);
  }
  return trimPoly(out);
}

function polyNeg(a: Poly): Poly {
  return trimPoly(a.map((c) => -c));
}

function polySub(a: Poly, b: Poly): Poly {
  return polyAdd(a, polyNeg(b));
}

function polyMul(a: Poly, b: Poly): Poly {
  const ta = trimPoly(a);
  const tb = trimPoly(b);
  if (ta.length === 0 || tb.length === 0) return [];
  const out: Poly = new Array(ta.length + tb.length - 1).fill(0);
  for (let i = 0; i < ta.length; i += 1) {
    for (let j = 0; j < tb.length; j += 1) {
      out[i + j]! += ta[i]! * tb[j]!;
    }
  }
  return trimPoly(out);
}

function polyPow(base: Poly, exp: number): Poly | null {
  if (exp === 0) return [1];
  let result: Poly = [1];
  const cur = trimPoly(base);
  for (let i = 0; i < exp; i += 1) {
    result = polyMul(result, cur);
    if (polyDegree(result) > MAX_RATIONAL_DEGREE) return null;
  }
  return result;
}

/** Divides polynomial `p` by `(x - r)` using synthetic division. */
function polyDivByLinear(p: Poly, r: number): Poly {
  const tp = trimPoly(p);
  if (tp.length <= 1) return [];
  const q: Poly = new Array(tp.length - 1).fill(0);
  q[q.length - 1] = tp[tp.length - 1]!;
  for (let i = tp.length - 2; i >= 1; i -= 1) {
    q[i - 1] = tp[i]! + r * q[i]!;
  }
  return trimPoly(q);
}

const AST_CONSTANTS: Readonly<Record<string, number>> = {
  pi: Math.PI,
  e: Math.E,
  tau: Math.PI * 2,
};

function astToRationalPoly(node: AstNode): RationalPoly | null {
  switch (node.type) {
    case 'number':
      return { num: trimPoly([node.value]), den: [1] };
    case 'constant': {
      const val = AST_CONSTANTS[node.name];
      return val !== undefined ? { num: trimPoly([val]), den: [1] } : null;
    }
    case 'variable':
      return node.name === 'x' ? { num: [0, 1], den: [1] } : null;
    case 'unary': {
      const inner = astToRationalPoly(node.operand);
      if (!inner) return null;
      return node.op === '-' ? { num: polyNeg(inner.num), den: inner.den } : inner;
    }
    case 'binary': {
      if (node.op === '^') {
        const base = astToRationalPoly(node.left);
        const expRat = astToRationalPoly(node.right);
        if (!base || !expRat) return null;
        if (polyDegree(expRat.num) > 0 || polyDegree(expRat.den) > 0) return null;
        const expVal = (expRat.num[0] ?? 0) / (expRat.den[0] ?? 1);
        const intExp = Math.round(expVal);
        if (Math.abs(expVal - intExp) > 1e-9 || Math.abs(intExp) > 6) return null;
        if (intExp === 0) return { num: [1], den: [1] };
        const absExp = Math.abs(intExp);
        const np = polyPow(base.num, absExp);
        const dp = polyPow(base.den, absExp);
        if (!np || !dp) return null;
        if (intExp > 0) return { num: np, den: dp };
        if (np.length === 0) return null;
        return { num: dp, den: np };
      }

      const left = astToRationalPoly(node.left);
      const right = astToRationalPoly(node.right);
      if (!left || !right) return null;

      let res: RationalPoly;
      switch (node.op) {
        case '+':
          res = {
            num: polyAdd(polyMul(left.num, right.den), polyMul(right.num, left.den)),
            den: polyMul(left.den, right.den),
          };
          break;
        case '-':
          res = {
            num: polySub(polyMul(left.num, right.den), polyMul(right.num, left.den)),
            den: polyMul(left.den, right.den),
          };
          break;
        case '*':
          res = {
            num: polyMul(left.num, right.num),
            den: polyMul(left.den, right.den),
          };
          break;
        case '/':
          if (right.num.length === 0) return null;
          res = {
            num: polyMul(left.num, right.den),
            den: polyMul(left.den, right.num),
          };
          break;
      }

      if (polyDegree(res.num) > MAX_RATIONAL_DEGREE || polyDegree(res.den) > MAX_RATIONAL_DEGREE) {
        return null;
      }
      return res;
    }
    case 'call':
      return null;
  }
}

function solveRealRootsLowDegree(q: Poly): number[] {
  const tq = trimPoly(q);
  const deg = tq.length - 1;
  if (deg === 1) {
    return [-tq[0]! / tq[1]!];
  }
  if (deg === 2) {
    const c = tq[0]!;
    const b = tq[1]!;
    const a = tq[2]!;
    const delta = b * b - 4 * a * c;
    if (delta < -1e-9) return [];
    if (Math.abs(delta) <= 1e-9) return [-b / (2 * a)];
    const sqrtD = Math.sqrt(delta);
    const r1 = (-b - sqrtD) / (2 * a);
    const r2 = (-b + sqrtD) / (2 * a);
    return r1 < r2 ? [r1, r2] : [r2, r1];
  }
  return [];
}

function pickAsymptoteColor(curveColor?: string): string {
  const normalized = (curveColor ?? '').trim().toLowerCase();
  if (normalized === '#dc2626' || normalized === '#db2777') {
    return '#475569';
  }
  return '#dc2626';
}

/**
 * Symbolically detects vertical (TCĐ), horizontal (TCN), and oblique (TCX) asymptotes
 * for rational functions (including Grade 12 b1/b1, b2/b1, and split forms like `x - 1 + 1/(x - 1)`).
 */
export function detectRationalAsymptotes(
  expression: string,
  curveColor?: string,
): GraphAsymptote[] {
  try {
    const { ast } = compileGraphExpression(expression);
    const rat = astToRationalPoly(ast);
    if (!rat) return [];

    let num = trimPoly(rat.num);
    let den = trimPoly(rat.den);
    if (den.length === 0) return [];

    // Cancel common roots so removable holes like `(x^2 - 1)/(x - 1)` produce no asymptotes
    const initialDenDeg = polyDegree(den);
    if (initialDenDeg === 1 || initialDenDeg === 2) {
      for (let iter = 0; iter < 2; iter += 1) {
        const roots = solveRealRootsLowDegree(den);
        let canceled = false;
        for (const r of roots) {
          if (Math.abs(evalPoly(den, r)) < 1e-7 && Math.abs(evalPoly(num, r)) < 1e-7) {
            num = polyDivByLinear(num, r);
            den = polyDivByLinear(den, r);
            canceled = true;
            break;
          }
        }
        if (!canceled) break;
      }
    }

    const degP = polyDegree(num);
    const degQ = polyDegree(den);
    if (degQ < 1) return [];

    const color = pickAsymptoteColor(curveColor);
    const asymptotes: GraphAsymptote[] = [];

    // Vertical asymptotes (TCĐ) from distinct remaining real roots of Q
    const rawRoots = solveRealRootsLowDegree(den).sort((a, b) => a - b);
    const uniqueRoots: number[] = [];
    for (const r of rawRoots) {
      if (uniqueRoots.length === 0 || Math.abs(r - uniqueRoots[uniqueRoots.length - 1]!) > 1e-6) {
        uniqueRoots.push(Math.abs(r) < 1e-10 ? 0 : r);
      }
    }

    for (const x0 of uniqueRoots) {
      const eq = `x = ${formatExactNumber(x0)}`;
      asymptotes.push({
        kind: 'vertical',
        x: x0,
        equation: eq,
        label: `TCĐ: ${eq}`,
        color,
      });
    }

    // Horizontal (TCN) or Oblique (TCX) asymptote
    const leadQ = den[degQ]!;
    if (degP < degQ) {
      asymptotes.push({
        kind: 'horizontal',
        y: 0,
        equation: 'y = 0',
        label: 'TCN: y = 0',
        color,
      });
    } else if (degP === degQ) {
      const y0Raw = num[degP]! / leadQ;
      const y0 = Math.abs(y0Raw) < 1e-10 ? 0 : y0Raw;
      const eq = `y = ${formatExactNumber(y0)}`;
      asymptotes.push({
        kind: 'horizontal',
        y: y0,
        equation: eq,
        label: `TCN: ${eq}`,
        color,
      });
    } else if (degP === degQ + 1) {
      const mRaw = num[degP]! / leadQ;
      const qSub = degQ >= 1 ? den[degQ - 1]! : 0;
      const nRaw = (num[degP - 1]! - mRaw * qSub) / leadQ;
      const m = Math.abs(mRaw) < 1e-10 ? 0 : mRaw;
      const n = Math.abs(nRaw) < 1e-10 ? 0 : nRaw;
      const remainder = polySub(num, polyMul([n, m], den));
      if (polyDegree(remainder) >= 0) {
        const eq = formatLinearEquation(m, n);
        asymptotes.push({
          kind: 'oblique',
          m,
          n,
          equation: eq,
          label: `TCX: ${eq}`,
          color,
        });
      }
    }

    return asymptotes;
  } catch {
    return [];
  }
}

/** Clips an asymptote line segment strictly to the viewport bounds. */
export function clipAsymptoteToViewport(
  asymptote: GraphAsymptote,
  viewport: GraphViewport,
): [Point2D, Point2D] | null {
  const { xMin, xMax, yMin, yMax } = viewport;
  if (asymptote.kind === 'vertical') {
    if (asymptote.x < xMin || asymptote.x > xMax) return null;
    return [
      { x: asymptote.x, y: yMin },
      { x: asymptote.x, y: yMax },
    ];
  }
  if (asymptote.kind === 'horizontal') {
    if (asymptote.y < yMin || asymptote.y > yMax) return null;
    return [
      { x: xMin, y: asymptote.y },
      { x: xMax, y: asymptote.y },
    ];
  }
  const p1: Point2D = { x: xMin, y: asymptote.m * xMin + asymptote.n };
  const p2: Point2D = { x: xMax, y: asymptote.m * xMax + asymptote.n };
  return clipSegmentPairToYBand(p1, p2, yMin, yMax);
}

/** Collects and deduplicates asymptotes from all visible, valid curves. */
export function collectVisibleAsymptotes(curves: readonly SampledCurve[]): GraphAsymptote[] {
  const seen = new Set<string>();
  const out: GraphAsymptote[] = [];
  for (const curve of curves) {
    if (!curve.visible || curve.error) continue;
    for (const a of curve.asymptotes) {
      const key = `${a.kind}:${a.equation}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(a);
    }
  }
  return out;
}

export function sampleAllFunctions(
  items: readonly GraphFunctionItem[],
  viewport: GraphViewport,
): SampledCurve[] {
  return items.map((item) => {
    const trimmed = item.expression.trim();
    if (!trimmed) {
      return {
        id: item.id,
        expression: item.expression,
        normalizedExpression: '',
        color: item.color,
        lineStyle: item.lineStyle,
        strokeWidth: item.strokeWidth,
        visible: item.visible,
        segments: [],
        asymptotes: [],
      };
    }
    try {
      const { normalizedExpression, segments } = sampleGraphFunction(trimmed, viewport);
      const asymptotes = detectRationalAsymptotes(trimmed, item.color);
      return {
        id: item.id,
        expression: item.expression,
        normalizedExpression,
        color: item.color,
        lineStyle: item.lineStyle,
        strokeWidth: item.strokeWidth,
        visible: item.visible,
        segments,
        asymptotes,
      };
    } catch (err) {
      return {
        id: item.id,
        expression: item.expression,
        normalizedExpression: '',
        color: item.color,
        lineStyle: item.lineStyle,
        strokeWidth: item.strokeWidth,
        visible: item.visible,
        segments: [],
        asymptotes: [],
        error: err instanceof Error ? err.message : 'Biểu thức chưa hợp lệ, vui lòng kiểm tra lại.',
      };
    }
  });
}

/** Computes a clean `{1, 2, 5} × 10^k` tick step for the given span and target tick count. */
export function computeNiceTickStep(span: number, targetTicks = 10): number {
  const safeSpan = Math.max(Math.abs(span), 1e-6);
  const rawStep = safeSpan / Math.max(2, targetTicks);
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const normalized = rawStep / magnitude;
  if (normalized <= 1.5) return 1 * magnitude;
  if (normalized <= 3.5) return 2 * magnitude;
  if (normalized <= 7.5) return 5 * magnitude;
  return 10 * magnitude;
}

/** Formats a numeric tick label with typographic minus sign `−` and zero noise. */
export function formatTickNumber(value: number): string {
  if (Math.abs(value) < 1e-10) return '0';
  const rounded = Number(value.toPrecision(10));
  const fixed =
    Math.abs(rounded) >= 1e6 || (Math.abs(rounded) > 0 && Math.abs(rounded) < 1e-4)
      ? rounded.toExponential(2)
      : String(Number(rounded.toFixed(6)));
  return fixed.replace('-', '\u2212');
}

function generateTicks(min: number, max: number, step: number): number[] {
  if (!(step > 0) || !Number.isFinite(step)) return [];
  const startIdx = Math.ceil((min + step * 1e-9) / step);
  const endIdx = Math.floor((max - step * 1e-9) / step);
  const ticks: number[] = [];
  const count = Math.min(200, endIdx - startIdx + 1);
  for (let i = 0; i < count; i += 1) {
    const val = (startIdx + i) * step;
    ticks.push(Math.abs(val) < step * 1e-9 ? 0 : Number(val.toPrecision(12)));
  }
  return ticks;
}

export function enforceSquareAspect(
  viewport: GraphViewport,
  plotWidth: number,
  plotHeight: number,
): GraphViewport {
  const cx = (viewport.xMin + viewport.xMax) / 2;
  const cy = (viewport.yMin + viewport.yMax) / 2;
  const xSpan = viewport.xMax - viewport.xMin;
  const desiredYSpan = xSpan * (plotHeight / Math.max(1, plotWidth));
  return {
    xMin: Number((cx - xSpan / 2).toFixed(4)),
    xMax: Number((cx + xSpan / 2).toFixed(4)),
    yMin: Number((cy - desiredYSpan / 2).toFixed(4)),
    yMax: Number((cy + desiredYSpan / 2).toFixed(4)),
  };
}

export function computeGraphLayout(
  viewport: GraphViewport,
  options: GraphRenderOptions,
): GraphLayout {
  const padTop = options.title?.trim() ? 46 : 28;
  const padRight = 34;
  const padBottom = 26;
  const padLeft = 32;

  const plotLeft = padLeft;
  const plotTop = padTop;
  const plotWidth = Math.max(10, options.width - padLeft - padRight);
  const plotHeight = Math.max(10, options.height - padTop - padBottom);
  const plotRight = plotLeft + plotWidth;
  const plotBottom = plotTop + plotHeight;

  const xSpan = viewport.xMax - viewport.xMin;
  const ySpan = viewport.yMax - viewport.yMin;

  const xStep =
    typeof options.tickStepX === 'number' && options.tickStepX > 0
      ? options.tickStepX
      : computeNiceTickStep(xSpan, Math.max(6, Math.round(plotWidth / 64)));
  const yStep =
    typeof options.tickStepY === 'number' && options.tickStepY > 0
      ? options.tickStepY
      : computeNiceTickStep(ySpan, Math.max(5, Math.round(plotHeight / 58)));

  const xTicks = generateTicks(viewport.xMin, viewport.xMax, xStep);
  const yTicks = generateTicks(viewport.yMin, viewport.yMax, yStep);

  const mathToPixelX = (x: number) => plotLeft + ((x - viewport.xMin) / xSpan) * plotWidth;
  const mathToPixelY = (y: number) => plotBottom - ((y - viewport.yMin) / ySpan) * plotHeight;
  const pixelToMathX = (px: number) => viewport.xMin + ((px - plotLeft) / plotWidth) * xSpan;
  const pixelToMathY = (py: number) => viewport.yMin + ((plotBottom - py) / plotHeight) * ySpan;

  const originX = mathToPixelX(0);
  const originY = mathToPixelY(0);
  const xAxisVisible = viewport.yMin <= 0 && viewport.yMax >= 0;
  const yAxisVisible = viewport.xMin <= 0 && viewport.xMax >= 0;

  const xAxisY = xAxisVisible ? originY : viewport.yMin > 0 ? plotBottom : plotTop;
  const yAxisX = yAxisVisible ? originX : viewport.xMin > 0 ? plotLeft : plotRight;

  return {
    width: options.width,
    height: options.height,
    plotLeft,
    plotTop,
    plotRight,
    plotBottom,
    plotWidth,
    plotHeight,
    viewport,
    xTicks,
    yTicks,
    xStep,
    yStep,
    originX,
    originY,
    xAxisY,
    yAxisX,
    xAxisVisible,
    yAxisVisible,
    mathToPixelX,
    mathToPixelY,
    pixelToMathX,
    pixelToMathY,
  };
}

/** Formats an expression string nicely for textbook legend display. */
export function formatDisplayFormula(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const hasLeftSide = /^\s*(?:y\d*|[a-zA-Z]\s*\(\s*x\s*\))\s*=/.test(trimmed);
  const withEquals = hasLeftSide ? trimmed : `y = ${trimmed}`;
  return withEquals
    .replace(/\*/g, '·')
    .replace(/ - /g, ' \u2212 ')
    .replace(/(\d|\)|x)-(\d|\(|x)/g, '$1 \u2212 $2')
    .replace(/^-/, '\u2212')
    .replace(/\bpi\b/g, 'π');
}

function escapeXmlText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function stealthArrowRightPoints(tipX: number, tipY: number): string {
  return `${tipX.toFixed(2)},${tipY.toFixed(2)} ${(tipX - 10).toFixed(2)},${(tipY - 3.6).toFixed(2)} ${(tipX - 7.5).toFixed(2)},${tipY.toFixed(2)} ${(tipX - 10).toFixed(2)},${(tipY + 3.6).toFixed(2)}`;
}

function stealthArrowUpPoints(tipX: number, tipY: number): string {
  return `${tipX.toFixed(2)},${tipY.toFixed(2)} ${(tipX - 3.6).toFixed(2)},${(tipY + 10).toFixed(2)} ${tipX.toFixed(2)},${(tipY + 7.5).toFixed(2)} ${(tipX + 3.6).toFixed(2)},${(tipY + 10).toFixed(2)}`;
}

export function segmentsToSvgPath(
  segments: readonly (readonly Point2D[])[],
  layout: GraphLayout,
): string {
  const parts: string[] = [];
  for (const seg of segments) {
    if (seg.length < 2) continue;
    let d = '';
    for (let i = 0; i < seg.length; i += 1) {
      const pt = seg[i]!;
      const px = layout.mathToPixelX(pt.x).toFixed(2);
      const py = layout.mathToPixelY(pt.y).toFixed(2);
      d += i === 0 ? `M${px} ${py}` : ` L${px} ${py}`;
    }
    parts.push(d);
  }
  return parts.join(' ');
}

const FONT_MAIN = "KaTeX_Main, 'Times New Roman', Georgia, serif";
const FONT_MATH = "KaTeX_Math, 'Times New Roman', Georgia, serif";

/**
 * Generates publication-grade standalone TikZ/textbook SVG markup.
 */
export function buildGraphSvgMarkup(
  curves: readonly SampledCurve[],
  layout: GraphLayout,
  options: GraphRenderOptions,
): string {
  const { width, height, plotLeft, plotTop, plotRight, plotBottom, plotWidth, plotHeight } = layout;
  const parts: string[] = [];

  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
  );
  parts.push(
    `<defs><clipPath id="graph-plot-clip"><rect x="${plotLeft}" y="${plotTop}" width="${plotWidth}" height="${plotHeight}"/></clipPath></defs>`,
  );
  parts.push(`<rect width="${width}" height="${height}" fill="#ffffff"/>`);

  // Faint coordinate grid
  if (options.gridStyle !== 'none') {
    const stroke = options.gridStyle === 'dashed' ? '#cbd5e1' : '#e2e8f0';
    const strokeWidth = options.gridStyle === 'dashed' ? '0.85' : '0.8';
    const dashAttr = options.gridStyle === 'dashed' ? ' stroke-dasharray="4 3"' : '';
    parts.push(`<g stroke="${stroke}" stroke-width="${strokeWidth}"${dashAttr}>`);
    for (const x of layout.xTicks) {
      if (Math.abs(x) < 1e-10 && layout.yAxisVisible) continue;
      const px = layout.mathToPixelX(x).toFixed(2);
      parts.push(`<line x1="${px}" y1="${plotTop}" x2="${px}" y2="${plotBottom}"/>`);
    }
    for (const y of layout.yTicks) {
      if (Math.abs(y) < 1e-10 && layout.xAxisVisible) continue;
      const py = layout.mathToPixelY(y).toFixed(2);
      parts.push(`<line x1="${plotLeft}" y1="${py}" x2="${plotRight}" y2="${py}"/>`);
    }
    parts.push(`</g>`);
  }

  // Auto-detected asymptotes, linear inequality regions, & smooth curves clipped strictly to the plot frame
  const showAsymptotes = options.showAsymptotes !== false;
  const visibleAsymptotes = showAsymptotes ? collectVisibleAsymptotes(curves) : [];
  const ineqScene = options.inequalityScene;
  const activeIneqs = ineqScene
    ? ineqScene.inequalities.filter((q) => q.visible && !q.error && q.expression.trim().length > 0)
    : [];
  const feasiblePoly = ineqScene ? computeFeasiblePolygon(activeIneqs, layout.viewport) : [];
  const feasibleVertices =
    ineqScene && ineqScene.showVertices
      ? computeFeasibleVertices(activeIneqs, layout.viewport)
      : [];

  parts.push(`<g clip-path="url(#graph-plot-clip)">`);
  if (ineqScene && activeIneqs.length > 0) {
    if (ineqScene.shadingMode === 'sgk') {
      // Subtle highlight on the unhatched feasible solution region
      if (feasiblePoly.length >= 3) {
        const pts = feasiblePoly
          .map(
            (p) => `${layout.mathToPixelX(p.x).toFixed(2)},${layout.mathToPixelY(p.y).toFixed(2)}`,
          )
          .join(' ');
        parts.push(`<polygon points="${pts}" fill="rgba(16,185,129,0.08)" stroke="none"/>`);
      }
      // Diagonal hatching over each excluded half-plane (SGK Toán 10 standard)
      activeIneqs.forEach((ineq, idx) => {
        const excludedMath = computeExcludedHalfPlanePolygon(ineq, layout.viewport);
        if (excludedMath.length < 3) return;
        const excludedPx = excludedMath.map((p) => ({
          x: layout.mathToPixelX(p.x),
          y: layout.mathToPixelY(p.y),
        }));
        const angle = HATCH_ANGLES_DEG[idx % HATCH_ANGLES_DEG.length]!;
        const hatchSegs = generateHatchSegments(excludedPx, angle, 11);
        if (hatchSegs.length > 0) {
          const d = hatchSegs
            .map(
              ([a, b]) =>
                `M${a.x.toFixed(1)} ${a.y.toFixed(1)} L${b.x.toFixed(1)} ${b.y.toFixed(1)}`,
            )
            .join(' ');
          parts.push(
            `<path d="${d}" fill="none" stroke="${escapeXmlText(ineq.color)}" stroke-width="0.9" opacity="0.34"/>`,
          );
        }
      });
    } else if (feasiblePoly.length >= 3) {
      const pts = feasiblePoly
        .map((p) => `${layout.mathToPixelX(p.x).toFixed(2)},${layout.mathToPixelY(p.y).toFixed(2)}`)
        .join(' ');
      parts.push(`<polygon points="${pts}" fill="rgba(13,148,136,0.20)" stroke="none"/>`);
    }

    // Boundary lines (solid for ≤/≥, dashed for </>)
    for (const ineq of activeIneqs) {
      const seg = clipBoundaryLineToViewport(ineq, layout.viewport);
      if (!seg) continue;
      const x1 = layout.mathToPixelX(seg[0].x).toFixed(2);
      const y1 = layout.mathToPixelY(seg[0].y).toFixed(2);
      const x2 = layout.mathToPixelX(seg[1].x).toFixed(2);
      const y2 = layout.mathToPixelY(seg[1].y).toFixed(2);
      const dashAttr = ineq.strict ? ' stroke-dasharray="7 5"' : '';
      parts.push(
        `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${escapeXmlText(ineq.color)}" stroke-width="2.1" stroke-linecap="round"${dashAttr}/>`,
      );
    }
  }

  for (const a of visibleAsymptotes) {
    const seg = clipAsymptoteToViewport(a, layout.viewport);
    if (!seg) continue;
    const x1 = layout.mathToPixelX(seg[0].x).toFixed(2);
    const y1 = layout.mathToPixelY(seg[0].y).toFixed(2);
    const x2 = layout.mathToPixelX(seg[1].x).toFixed(2);
    const y2 = layout.mathToPixelY(seg[1].y).toFixed(2);
    parts.push(
      `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${escapeXmlText(a.color)}" stroke-width="1.4" stroke-dasharray="6 4" opacity="0.85"/>`,
    );
  }
  for (const curve of curves) {
    if (!curve.visible || curve.error || curve.segments.length === 0) continue;
    const d = segmentsToSvgPath(curve.segments, layout);
    if (!d) continue;
    const dashAttr = curve.lineStyle === 'dashed' ? ' stroke-dasharray="7 5"' : '';
    parts.push(
      `<path d="${d}" fill="none" stroke="${escapeXmlText(curve.color)}" stroke-width="${curve.strokeWidth}" stroke-linecap="round" stroke-linejoin="round"${dashAttr}/>`,
    );
  }
  parts.push(`</g>`);

  // Textbook coordinate axes with TikZ stealth arrowheads
  const oxEnd = plotRight + 14;
  const oyTop = plotTop - 14;
  const xAxisY = layout.xAxisY;
  const yAxisX = layout.yAxisX;

  parts.push(`<g>`);
  // X axis line & stealth arrowhead
  parts.push(
    `<line x1="${plotLeft.toFixed(2)}" y1="${xAxisY.toFixed(2)}" x2="${(oxEnd - 2).toFixed(2)}" y2="${xAxisY.toFixed(2)}" stroke="#111827" stroke-width="1.5"/>`,
  );
  parts.push(`<polygon points="${stealthArrowRightPoints(oxEnd, xAxisY)}" fill="#111827"/>`);
  // Y axis line & stealth arrowhead
  parts.push(
    `<line x1="${yAxisX.toFixed(2)}" y1="${plotBottom.toFixed(2)}" x2="${yAxisX.toFixed(2)}" y2="${(oyTop + 2).toFixed(2)}" stroke="#111827" stroke-width="1.5"/>`,
  );
  parts.push(`<polygon points="${stealthArrowUpPoints(yAxisX, oyTop)}" fill="#111827"/>`);

  // Tick marks & numbers
  const showO = options.showOrigin && layout.xAxisVisible && layout.yAxisVisible;
  for (const x of layout.xTicks) {
    if (Math.abs(x) < 1e-10) continue;
    const px = layout.mathToPixelX(x);
    if (px < plotLeft + 1 || px > plotRight - 1) continue;
    parts.push(
      `<line x1="${px.toFixed(2)}" y1="${(xAxisY - 2.5).toFixed(2)}" x2="${px.toFixed(2)}" y2="${(xAxisY + 2.5).toFixed(2)}" stroke="#111827" stroke-width="1.15"/>`,
    );
    if (options.showTicks) {
      const labelY = xAxisY + 17 > height - 4 ? xAxisY - 7 : xAxisY + 17;
      parts.push(
        `<text x="${px.toFixed(2)}" y="${labelY.toFixed(2)}" text-anchor="middle" font-family="${FONT_MAIN}" font-size="13" fill="#111827" stroke="#ffffff" stroke-width="3.5" paint-order="stroke">${escapeXmlText(formatTickNumber(x))}</text>`,
      );
    }
  }

  for (const y of layout.yTicks) {
    if (Math.abs(y) < 1e-10) continue;
    const py = layout.mathToPixelY(y);
    if (py < plotTop + 1 || py > plotBottom - 1) continue;
    parts.push(
      `<line x1="${(yAxisX - 2.5).toFixed(2)}" y1="${py.toFixed(2)}" x2="${(yAxisX + 2.5).toFixed(2)}" y2="${py.toFixed(2)}" stroke="#111827" stroke-width="1.15"/>`,
    );
    if (options.showTicks) {
      const onLeft = yAxisX - 8 >= 24;
      const labelX = onLeft ? yAxisX - 8 : yAxisX + 8;
      const anchor = onLeft ? 'end' : 'start';
      parts.push(
        `<text x="${labelX.toFixed(2)}" y="${(py + 4.5).toFixed(2)}" text-anchor="${anchor}" font-family="${FONT_MAIN}" font-size="13" fill="#111827" stroke="#ffffff" stroke-width="3.5" paint-order="stroke">${escapeXmlText(formatTickNumber(y))}</text>`,
      );
    }
  }

  // Origin O
  if (showO) {
    parts.push(
      `<text x="${(layout.originX - 7).toFixed(2)}" y="${(layout.originY + 17).toFixed(2)}" text-anchor="end" font-family="${FONT_MATH}" font-style="italic" font-size="16" fill="#111827" stroke="#ffffff" stroke-width="3.5" paint-order="stroke">O</text>`,
    );
  }

  // Axis labels x and y
  const xLabelY = xAxisY + 18 > height - 4 ? xAxisY - 8 : xAxisY + 18;
  parts.push(
    `<text x="${(oxEnd + 3).toFixed(2)}" y="${xLabelY.toFixed(2)}" text-anchor="start" font-family="${FONT_MATH}" font-style="italic" font-size="18" fill="#111827" stroke="#ffffff" stroke-width="3.5" paint-order="stroke">${escapeXmlText(options.xLabel || 'x')}</text>`,
  );
  const yLabelX = yAxisX - 9 >= 14 ? yAxisX - 9 : yAxisX + 10;
  const yLabelAnchor = yAxisX - 9 >= 14 ? 'end' : 'start';
  parts.push(
    `<text x="${yLabelX.toFixed(2)}" y="${(oyTop + 6).toFixed(2)}" text-anchor="${yLabelAnchor}" font-family="${FONT_MATH}" font-style="italic" font-size="18" fill="#111827" stroke="#ffffff" stroke-width="3.5" paint-order="stroke">${escapeXmlText(options.yLabel || 'y')}</text>`,
  );
  parts.push(`</g>`);

  // Feasible vertices dots & coordinate labels (drawn above axes so always legible)
  if (feasibleVertices.length > 0) {
    parts.push(`<g>`);
    for (const v of feasibleVertices) {
      const vx = layout.mathToPixelX(v.x);
      const vy = layout.mathToPixelY(v.y);
      const fill = v.closed ? '#0f766e' : '#ffffff';
      parts.push(
        `<circle cx="${vx.toFixed(2)}" cy="${vy.toFixed(2)}" r="4.2" fill="${fill}" stroke="#0f766e" stroke-width="1.8"/>`,
      );
      const labelX = vx + 8 > plotRight - 48 ? vx - 8 : vx + 8;
      const anchor = vx + 8 > plotRight - 48 ? 'end' : 'start';
      const labelY = vy - 8 < plotTop + 14 ? vy + 16 : vy - 8;
      parts.push(
        `<text x="${labelX.toFixed(2)}" y="${labelY.toFixed(2)}" text-anchor="${anchor}" font-family="${FONT_MAIN}" font-size="12" font-weight="600" fill="#0f766e" stroke="#ffffff" stroke-width="3.5" paint-order="stroke">${escapeXmlText(v.label)}</text>`,
      );
    }
    parts.push(`</g>`);
  }

  // Optional title
  const trimmedTitle = options.title?.trim();
  if (trimmedTitle) {
    parts.push(
      `<text x="${(width / 2).toFixed(2)}" y="24" text-anchor="middle" font-family="${FONT_MAIN}" font-weight="600" font-size="17" fill="#0f172a">${escapeXmlText(trimmedTitle)}</text>`,
    );
  }

  // Optional TikZ legend box (top-right inside plot area)
  const visibleCurves = curves.filter(
    (c) => c.visible && !c.error && c.expression.trim().length > 0,
  );
  const legendRows: Array<{
    label: string;
    color: string;
    dashed: boolean;
    strokeWidth: number;
    isAsymptote: boolean;
  }> = ineqScene
    ? activeIneqs.map((q) => ({
        label: q.displayEquation,
        color: q.color,
        dashed: q.strict,
        strokeWidth: 2.1,
        isAsymptote: false,
      }))
    : [
        ...visibleCurves.map((c) => ({
          label: formatDisplayFormula(c.expression),
          color: c.color,
          dashed: c.lineStyle === 'dashed',
          strokeWidth: Math.max(2, c.strokeWidth),
          isAsymptote: false,
        })),
        ...visibleAsymptotes.map((a) => ({
          label: a.label,
          color: a.color,
          dashed: true,
          strokeWidth: 1.5,
          isAsymptote: true,
        })),
      ];

  if (options.showLegend && legendRows.length > 0) {
    const maxLen = Math.max(...legendRows.map((r) => r.label.length));
    const boxW = Math.min(plotWidth - 20, Math.max(124, maxLen * 7.8 + 48));
    const rowH = 22;
    const boxH = legendRows.length * rowH + 12;
    const boxX = plotRight - boxW - 10;
    const boxY = plotTop + 10;

    parts.push(`<g>`);
    parts.push(
      `<rect x="${boxX.toFixed(2)}" y="${boxY.toFixed(2)}" width="${boxW.toFixed(2)}" height="${boxH.toFixed(2)}" rx="6" ry="6" fill="rgba(255,255,255,0.92)" stroke="#cbd5e1" stroke-width="1"/>`,
    );
    legendRows.forEach((row, idx) => {
      const cy = boxY + 17 + idx * rowH;
      const dashAttr = row.dashed ? ' stroke-dasharray="5 3"' : '';
      const opacityAttr = row.isAsymptote ? ' opacity="0.88"' : '';
      parts.push(
        `<line x1="${(boxX + 10).toFixed(2)}" y1="${cy.toFixed(2)}" x2="${(boxX + 32).toFixed(2)}" y2="${cy.toFixed(2)}" stroke="${escapeXmlText(row.color)}" stroke-width="${row.strokeWidth}" stroke-linecap="round"${dashAttr}${opacityAttr}/>`,
      );
      parts.push(
        `<text x="${(boxX + 40).toFixed(2)}" y="${(cy + 4.5).toFixed(2)}" font-family="${FONT_MAIN}" font-size="13" fill="${row.isAsymptote ? '#334155' : '#0f172a'}">${escapeXmlText(row.label)}</text>`,
      );
    });
    parts.push(`</g>`);
  }

  parts.push(`</svg>`);
  return parts.join('');
}

/** Draws the exact textbook graph onto a Canvas at `scale` DPI (e.g. 2x, 3x, 4x). */
export function renderGraphToCanvas(
  canvas: HTMLCanvasElement,
  curves: readonly SampledCurve[],
  layout: GraphLayout,
  options: GraphRenderOptions,
  scale = 3,
): void {
  const { width, height, plotLeft, plotTop, plotRight, plotBottom, plotWidth, plotHeight } = layout;
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Không thể khởi tạo Canvas 2D để xuất ảnh PNG.');
  }

  ctx.save();
  ctx.scale(scale, scale);

  // White paper background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  // Faint coordinate grid
  if (options.gridStyle !== 'none') {
    ctx.save();
    ctx.strokeStyle = options.gridStyle === 'dashed' ? '#cbd5e1' : '#e2e8f0';
    ctx.lineWidth = options.gridStyle === 'dashed' ? 0.85 : 0.8;
    if (options.gridStyle === 'dashed') {
      ctx.setLineDash([4, 3]);
    }
    ctx.beginPath();
    for (const x of layout.xTicks) {
      if (Math.abs(x) < 1e-10 && layout.yAxisVisible) continue;
      const px = layout.mathToPixelX(x);
      ctx.moveTo(px, plotTop);
      ctx.lineTo(px, plotBottom);
    }
    for (const y of layout.yTicks) {
      if (Math.abs(y) < 1e-10 && layout.xAxisVisible) continue;
      const py = layout.mathToPixelY(y);
      ctx.moveTo(plotLeft, py);
      ctx.lineTo(plotRight, py);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Auto-detected asymptotes, linear inequality regions, & smooth curves clipped strictly to plot area
  const showAsymptotes = options.showAsymptotes !== false;
  const visibleAsymptotes = showAsymptotes ? collectVisibleAsymptotes(curves) : [];
  const ineqScene = options.inequalityScene;
  const activeIneqs = ineqScene
    ? ineqScene.inequalities.filter((q) => q.visible && !q.error && q.expression.trim().length > 0)
    : [];
  const feasiblePoly = ineqScene ? computeFeasiblePolygon(activeIneqs, layout.viewport) : [];
  const feasibleVertices =
    ineqScene && ineqScene.showVertices
      ? computeFeasibleVertices(activeIneqs, layout.viewport)
      : [];

  ctx.save();
  ctx.beginPath();
  ctx.rect(plotLeft, plotTop, plotWidth, plotHeight);
  ctx.clip();

  if (ineqScene && activeIneqs.length > 0) {
    if (ineqScene.shadingMode === 'sgk') {
      if (feasiblePoly.length >= 3) {
        ctx.save();
        ctx.fillStyle = 'rgba(16, 185, 129, 0.08)';
        ctx.beginPath();
        feasiblePoly.forEach((p, idx) => {
          const px = layout.mathToPixelX(p.x);
          const py = layout.mathToPixelY(p.y);
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      activeIneqs.forEach((ineq, idx) => {
        const excludedMath = computeExcludedHalfPlanePolygon(ineq, layout.viewport);
        if (excludedMath.length < 3) return;
        const excludedPx = excludedMath.map((p) => ({
          x: layout.mathToPixelX(p.x),
          y: layout.mathToPixelY(p.y),
        }));
        const angle = HATCH_ANGLES_DEG[idx % HATCH_ANGLES_DEG.length]!;
        const hatchSegs = generateHatchSegments(excludedPx, angle, 11);
        if (hatchSegs.length > 0) {
          ctx.save();
          ctx.strokeStyle = ineq.color;
          ctx.lineWidth = 0.9;
          ctx.globalAlpha = 0.34;
          ctx.beginPath();
          for (const [a, b] of hatchSegs) {
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
          }
          ctx.stroke();
          ctx.restore();
        }
      });
    } else if (feasiblePoly.length >= 3) {
      ctx.save();
      ctx.fillStyle = 'rgba(13, 148, 136, 0.20)';
      ctx.beginPath();
      feasiblePoly.forEach((p, idx) => {
        const px = layout.mathToPixelX(p.x);
        const py = layout.mathToPixelY(p.y);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    for (const ineq of activeIneqs) {
      const seg = clipBoundaryLineToViewport(ineq, layout.viewport);
      if (!seg) continue;
      ctx.save();
      ctx.strokeStyle = ineq.color;
      ctx.lineWidth = 2.1;
      ctx.lineCap = 'round';
      ctx.setLineDash(ineq.strict ? [7, 5] : []);
      ctx.beginPath();
      ctx.moveTo(layout.mathToPixelX(seg[0].x), layout.mathToPixelY(seg[0].y));
      ctx.lineTo(layout.mathToPixelX(seg[1].x), layout.mathToPixelY(seg[1].y));
      ctx.stroke();
      ctx.restore();
    }
  }

  for (const a of visibleAsymptotes) {
    const seg = clipAsymptoteToViewport(a, layout.viewport);
    if (!seg) continue;
    ctx.save();
    ctx.strokeStyle = a.color;
    ctx.lineWidth = 1.4;
    ctx.globalAlpha = 0.85;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(layout.mathToPixelX(seg[0].x), layout.mathToPixelY(seg[0].y));
    ctx.lineTo(layout.mathToPixelX(seg[1].x), layout.mathToPixelY(seg[1].y));
    ctx.stroke();
    ctx.restore();
  }

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const curve of curves) {
    if (!curve.visible || curve.error || curve.segments.length === 0) continue;
    ctx.strokeStyle = curve.color;
    ctx.lineWidth = curve.strokeWidth;
    ctx.setLineDash(curve.lineStyle === 'dashed' ? [7, 5] : []);
    ctx.beginPath();
    for (const seg of curve.segments) {
      if (seg.length < 2) continue;
      for (let i = 0; i < seg.length; i += 1) {
        const pt = seg[i]!;
        const px = layout.mathToPixelX(pt.x);
        const py = layout.mathToPixelY(pt.y);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
    }
    ctx.stroke();
  }
  ctx.restore();

  // Textbook axes & TikZ stealth arrowheads
  const oxEnd = plotRight + 14;
  const oyTop = plotTop - 14;
  const xAxisY = layout.xAxisY;
  const yAxisX = layout.yAxisX;

  ctx.save();
  ctx.strokeStyle = '#111827';
  ctx.fillStyle = '#111827';
  ctx.lineWidth = 1.5;

  // X axis line
  ctx.beginPath();
  ctx.moveTo(plotLeft, xAxisY);
  ctx.lineTo(oxEnd - 2, xAxisY);
  ctx.stroke();
  // X stealth arrowhead
  ctx.beginPath();
  ctx.moveTo(oxEnd, xAxisY);
  ctx.lineTo(oxEnd - 10, xAxisY - 3.6);
  ctx.lineTo(oxEnd - 7.5, xAxisY);
  ctx.lineTo(oxEnd - 10, xAxisY + 3.6);
  ctx.closePath();
  ctx.fill();

  // Y axis line
  ctx.beginPath();
  ctx.moveTo(yAxisX, plotBottom);
  ctx.lineTo(yAxisX, oyTop + 2);
  ctx.stroke();
  // Y stealth arrowhead
  ctx.beginPath();
  ctx.moveTo(yAxisX, oyTop);
  ctx.lineTo(yAxisX - 3.6, oyTop + 10);
  ctx.lineTo(yAxisX, oyTop + 7.5);
  ctx.lineTo(yAxisX + 3.6, oyTop + 10);
  ctx.closePath();
  ctx.fill();

  // Helper to draw haloed crisp text
  const drawHaloText = (
    text: string,
    x: number,
    y: number,
    align: CanvasTextAlign,
    font: string,
    fill = '#111827',
  ) => {
    ctx.font = font;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3.5;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = fill;
    ctx.fillText(text, x, y);
  };

  // Ticks
  ctx.lineWidth = 1.15;
  ctx.strokeStyle = '#111827';
  const showO = options.showOrigin && layout.xAxisVisible && layout.yAxisVisible;

  for (const x of layout.xTicks) {
    if (Math.abs(x) < 1e-10) continue;
    const px = layout.mathToPixelX(x);
    if (px < plotLeft + 1 || px > plotRight - 1) continue;
    ctx.beginPath();
    ctx.moveTo(px, xAxisY - 2.5);
    ctx.lineTo(px, xAxisY + 2.5);
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 1.15;
    ctx.stroke();
    if (options.showTicks) {
      const labelY = xAxisY + 17 > height - 4 ? xAxisY - 7 : xAxisY + 17;
      drawHaloText(formatTickNumber(x), px, labelY, 'center', `400 13px ${FONT_MAIN}`);
    }
  }

  for (const y of layout.yTicks) {
    if (Math.abs(y) < 1e-10) continue;
    const py = layout.mathToPixelY(y);
    if (py < plotTop + 1 || py > plotBottom - 1) continue;
    ctx.beginPath();
    ctx.moveTo(yAxisX - 2.5, py);
    ctx.lineTo(yAxisX + 2.5, py);
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 1.15;
    ctx.stroke();
    if (options.showTicks) {
      const onLeft = yAxisX - 8 >= 24;
      const labelX = onLeft ? yAxisX - 8 : yAxisX + 8;
      drawHaloText(
        formatTickNumber(y),
        labelX,
        py + 4.5,
        onLeft ? 'right' : 'left',
        `400 13px ${FONT_MAIN}`,
      );
    }
  }

  // Origin O
  if (showO) {
    drawHaloText('O', layout.originX - 7, layout.originY + 17, 'right', `italic 16px ${FONT_MATH}`);
  }

  // Axis labels x and y
  const xLabelY = xAxisY + 18 > height - 4 ? xAxisY - 8 : xAxisY + 18;
  drawHaloText(options.xLabel || 'x', oxEnd + 3, xLabelY, 'left', `italic 18px ${FONT_MATH}`);
  const yLabelX = yAxisX - 9 >= 14 ? yAxisX - 9 : yAxisX + 10;
  drawHaloText(
    options.yLabel || 'y',
    yLabelX,
    oyTop + 6,
    yAxisX - 9 >= 14 ? 'right' : 'left',
    `italic 18px ${FONT_MATH}`,
  );
  ctx.restore();

  // Feasible vertices dots & labels
  if (feasibleVertices.length > 0) {
    ctx.save();
    for (const v of feasibleVertices) {
      const vx = layout.mathToPixelX(v.x);
      const vy = layout.mathToPixelY(v.y);
      ctx.beginPath();
      ctx.arc(vx, vy, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = v.closed ? '#0f766e' : '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#0f766e';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      const labelX = vx + 8 > plotRight - 48 ? vx - 8 : vx + 8;
      const align: CanvasTextAlign = vx + 8 > plotRight - 48 ? 'right' : 'left';
      const labelY = vy - 8 < plotTop + 14 ? vy + 16 : vy - 8;
      ctx.font = `600 12px ${FONT_MAIN}`;
      ctx.textAlign = align;
      ctx.textBaseline = 'alphabetic';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.5;
      ctx.strokeText(v.label, labelX, labelY);
      ctx.fillStyle = '#0f766e';
      ctx.fillText(v.label, labelX, labelY);
    }
    ctx.restore();
  }

  // Optional title
  const trimmedTitle = options.title?.trim();
  if (trimmedTitle) {
    ctx.font = `600 17px ${FONT_MAIN}`;
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(trimmedTitle, width / 2, 24);
  }

  // Optional TikZ legend box
  const visibleCurves = curves.filter(
    (c) => c.visible && !c.error && c.expression.trim().length > 0,
  );
  const legendRows: Array<{
    label: string;
    color: string;
    dashed: boolean;
    strokeWidth: number;
    isAsymptote: boolean;
  }> = ineqScene
    ? activeIneqs.map((q) => ({
        label: q.displayEquation,
        color: q.color,
        dashed: q.strict,
        strokeWidth: 2.1,
        isAsymptote: false,
      }))
    : [
        ...visibleCurves.map((c) => ({
          label: formatDisplayFormula(c.expression),
          color: c.color,
          dashed: c.lineStyle === 'dashed',
          strokeWidth: Math.max(2, c.strokeWidth),
          isAsymptote: false,
        })),
        ...visibleAsymptotes.map((a) => ({
          label: a.label,
          color: a.color,
          dashed: true,
          strokeWidth: 1.5,
          isAsymptote: true,
        })),
      ];

  if (options.showLegend && legendRows.length > 0) {
    ctx.font = `400 13px ${FONT_MAIN}`;
    const maxTextWidth = Math.max(...legendRows.map((r) => ctx.measureText(r.label).width));
    const boxW = Math.min(plotWidth - 20, Math.max(124, maxTextWidth + 54));
    const rowH = 22;
    const boxH = legendRows.length * rowH + 12;
    const boxX = plotRight - boxW - 10;
    const boxY = plotTop + 10;

    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 6);
    ctx.fill();
    ctx.stroke();

    legendRows.forEach((row, idx) => {
      const cy = boxY + 17 + idx * rowH;
      ctx.save();
      ctx.strokeStyle = row.color;
      ctx.lineWidth = row.strokeWidth;
      ctx.lineCap = 'round';
      if (row.isAsymptote) ctx.globalAlpha = 0.88;
      ctx.setLineDash(row.dashed ? [5, 3] : []);
      ctx.beginPath();
      ctx.moveTo(boxX + 10, cy);
      ctx.lineTo(boxX + 32, cy);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = row.isAsymptote ? '#334155' : '#0f172a';
      ctx.font = `400 13px ${FONT_MAIN}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(row.label, boxX + 40, cy + 4.5);
    });
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Ensures KaTeX Computer Modern fonts are loaded before rendering, then exports a high-DPI PNG Blob.
 */
export async function exportGraphPngBlob(
  curves: readonly SampledCurve[],
  layout: GraphLayout,
  options: GraphRenderOptions,
  scale = 3,
): Promise<Blob> {
  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await Promise.allSettled([
        document.fonts.load('400 16px KaTeX_Main'),
        document.fonts.load('italic 18px KaTeX_Math'),
      ]);
      await document.fonts.ready;
    } catch {
      // Fallback to serif fonts if FontFaceSet fails.
    }
  }

  const canvas = document.createElement('canvas');
  renderGraphToCanvas(canvas, curves, layout, options, scale);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Không thể xuất ảnh PNG từ trình duyệt.'));
    }, 'image/png');
  });
}
