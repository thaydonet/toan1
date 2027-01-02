export interface Frac {
  readonly n: bigint;
  readonly d: bigint;
}

export interface QuadNum {
  readonly p: Frac;
  readonly q: Frac;
  readonly rad: bigint;
  readonly isApprox?: boolean;
  readonly approxValue?: number;
}

export interface CubicCoefficients {
  readonly a: Frac;
  readonly b: Frac;
  readonly c: Frac;
  readonly d: Frac;
}

export interface CubicExtremaPoint {
  readonly kind: 'CD' | 'CT';
  readonly x: QuadNum;
  readonly y: QuadNum;
  readonly xNumeric: number;
  readonly yNumeric: number;
  readonly xLatex: string;
  readonly yLatex: string;
  readonly xShortLatex: string;
  readonly yShortLatex: string;
}

export interface CubicRootInfo {
  readonly xNumeric: number;
  readonly xExact: QuadNum | null;
  readonly xLatex: string;
  readonly xShortLatex: string;
  readonly multiplicity: 1 | 2 | 3;
  readonly isApprox: boolean;
}

export interface CubicTablePoint {
  readonly xNumeric: number;
  readonly yNumeric: number;
  readonly xLatex: string;
  readonly yLatex: string;
  readonly role: 'CĐ' | 'CT' | 'Tâm ĐX I' | 'Giao Oy' | '';
}

export interface CubicPreset {
  readonly id: string;
  readonly label: string;
  readonly hint: string;
  readonly expression: string;
  readonly coeffs: { a: string; b: string; c: string; d: string };
}

export interface CubicViewport {
  readonly xMin: number;
  readonly xMax: number;
  readonly yMin: number;
  readonly yMax: number;
}

export interface CubicSurveyResult {
  readonly coeffs: CubicCoefficients;
  readonly formulaLatex: string;
  readonly derivativeLatex: string;
  readonly secondDerivativeLatex: string;
  readonly signA: 'positive' | 'negative';
  readonly deltaPrime: Frac;
  readonly deltaPrimeLatex: string;
  readonly deltaPrimeExprLatex: string;
  readonly caseType: 'two_extrema' | 'double_root' | 'no_root';
  /** Ordered critical points when deltaPrime > 0 (x1 < x2) */
  readonly critical1: CubicExtremaPoint | null;
  readonly critical2: CubicExtremaPoint | null;
  readonly maxPoint: CubicExtremaPoint | null;
  readonly minPoint: CubicExtremaPoint | null;
  /** Double root of y' = 0 when deltaPrime === 0 */
  readonly doubleRootX: Frac | null;
  readonly doubleRootY: Frac | null;
  readonly increasingIntervals: readonly string[];
  readonly decreasingIntervals: readonly string[];
  readonly limNegInfLatex: string;
  readonly limPosInfLatex: string;
  /** Inflection point / Center of symmetry I */
  readonly inflectionX: Frac;
  readonly inflectionY: Frac;
  readonly inflectionXLatex: string;
  readonly inflectionYLatex: string;
  readonly inflectionXNumeric: number;
  readonly inflectionYNumeric: number;
  /** Extrema line AB when deltaPrime > 0 */
  readonly extremaLine: { m: Frac; n: Frac; latex: string } | null;
  /** Tangent line at inflection point I */
  readonly inflectionTangent: { m: Frac; n: Frac; latex: string };
  /** Axis intersections */
  readonly yIntercept: { y: Frac; yLatex: string; yNumeric: number };
  readonly xIntercepts: readonly CubicRootInfo[];
  /** 5 special points symmetric around I */
  readonly valueTable: readonly CubicTablePoint[];
  /** Remarks summary data */
  readonly shapeDescription: string;
  readonly oxIntersectionDescription: string;
  readonly equationDiscussion: readonly string[];
  /** Default viewport framing key features */
  readonly defaultViewport: CubicViewport;
}

// ---------------------------------------------------------------------------
// BigInt & Rational Arithmetic Helpers
// ---------------------------------------------------------------------------

function absBig(n: bigint): bigint {
  return n < 0n ? -n : n;
}

function gcdBig(a: bigint, b: bigint): bigint {
  let x = absBig(a);
  let y = absBig(b);
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0n ? 1n : x;
}

function lcmBig(a: bigint, b: bigint): bigint {
  if (a === 0n || b === 0n) return 0n;
  return (absBig(a) / gcdBig(a, b)) * absBig(b);
}

export function frac(n: bigint | number, d: bigint | number = 1n): Frac {
  const num = typeof n === 'bigint' ? n : BigInt(Math.trunc(n));
  const den = typeof d === 'bigint' ? d : BigInt(Math.trunc(d));
  if (den === 0n) {
    throw new Error('Mẫu số không được bằng 0.');
  }
  if (num === 0n) return { n: 0n, d: 1n };
  const sign = den < 0n ? -1n : 1n;
  const g = gcdBig(num, den);
  return { n: (num * sign) / g, d: (den * sign) / g };
}

export const ZERO_F: Frac = { n: 0n, d: 1n };
export const ONE_F: Frac = { n: 1n, d: 1n };

export function addF(a: Frac, b: Frac): Frac {
  return frac(a.n * b.d + b.n * a.d, a.d * b.d);
}

export function subF(a: Frac, b: Frac): Frac {
  return frac(a.n * b.d - b.n * a.d, a.d * b.d);
}

export function mulF(a: Frac, b: Frac): Frac {
  return frac(a.n * b.n, a.d * b.d);
}

export function divF(a: Frac, b: Frac): Frac {
  if (b.n === 0n) throw new Error('Không thể chia cho 0.');
  return frac(a.n * b.d, a.d * b.n);
}

export function negF(a: Frac): Frac {
  return a.n === 0n ? ZERO_F : { n: -a.n, d: a.d };
}

export function absF(a: Frac): Frac {
  return a.n < 0n ? { n: -a.n, d: a.d } : a;
}

export function cmpF(a: Frac, b: Frac): number {
  const diff = a.n * b.d - b.n * a.d;
  return diff < 0n ? -1 : diff > 0n ? 1 : 0;
}

export function isZeroF(a: Frac): boolean {
  return a.n === 0n;
}

export function isPosF(a: Frac): boolean {
  return a.n > 0n;
}

export function isNegF(a: Frac): boolean {
  return a.n < 0n;
}

export function toNumberF(a: Frac): number {
  const num = Number(a.n);
  const den = Number(a.d);
  if (Number.isFinite(num) && Number.isFinite(den) && den !== 0) {
    return num / den;
  }
  // Fallback for very large bigints
  const scale = 1_000_000_000n;
  const scaled = (a.n * scale) / a.d;
  return Number(scaled) / 1_000_000_000;
}

export function parseSingleNumberToken(raw: string): Frac | null {
  const cleaned = raw.trim().replace(/,/g, '.');
  if (!cleaned) return null;
  if (/^[+-]?\d+$/.test(cleaned)) {
    return frac(BigInt(cleaned), 1n);
  }
  if (/^[+-]?\d*\.\d+$/.test(cleaned)) {
    const neg = cleaned.startsWith('-');
    const unsigned = cleaned.replace(/^[+-]/, '');
    const [intPart = '0', decPart = ''] = unsigned.split('.');
    const d = 10n ** BigInt(decPart.length);
    const n = BigInt((intPart || '0') + decPart);
    return frac(neg ? -n : n, d);
  }
  return null;
}

export function parseFrac(raw: string): Frac | null {
  let s = raw
    .trim()
    .replace(/[\u2212\u2013\u2014]/g, '-')
    .replace(/\\left|\\right/g, '')
    .replace(/\s+/g, '');
  if (!s) return null;

  // Handle LaTeX \frac{a}{b}
  const latexFracMatch = /^([+-]?)\\frac\{([^{}]+)\}\{([^{}]+)\}$/.exec(s);
  if (latexFracMatch) {
    const sign = latexFracMatch[1] === '-' ? -1n : 1n;
    const num = parseSingleNumberToken(latexFracMatch[2]!);
    const den = parseSingleNumberToken(latexFracMatch[3]!);
    if (!num || !den || isZeroF(den)) return null;
    const res = divF(num, den);
    return sign < 0n ? negF(res) : res;
  }

  // Strip single outer pair of parens
  if (s.startsWith('(') && s.endsWith(')')) {
    s = s.slice(1, -1);
  }

  if (s.includes('/')) {
    const parts = s.split('/');
    if (parts.length !== 2) return null;
    const num = parseSingleNumberToken(parts[0]!);
    const den = parseSingleNumberToken(parts[1]!);
    if (!num || !den || isZeroF(den)) return null;
    return divF(num, den);
  }

  return parseSingleNumberToken(s);
}

export function formatViDecimal(x: number, digits = 2): string {
  if (!Number.isFinite(x)) return '';
  const rounded = Number(x.toFixed(digits));
  const normalized = Object.is(rounded, -0) || Math.abs(rounded) < 1e-12 ? 0 : rounded;
  return normalized
    .toFixed(digits)
    .replace(/\.?0+$/, '')
    .replace('.', ',');
}

export function formatViDecimalLatex(x: number, digits = 2): string {
  return formatViDecimal(x, digits).replace(',', '{,}');
}

export function fracToLatex(f: Frac): string {
  if (f.d === 1n) return f.n.toString();
  if (f.d > 10000n) {
    return formatViDecimalLatex(toNumberF(f), 2);
  }
  if (f.n < 0n) {
    return `-\\frac{${(-f.n).toString()}}{${f.d.toString()}}`;
  }
  return `\\frac{${f.n.toString()}}{${f.d.toString()}}`;
}

export function fracToPlain(f: Frac): string {
  if (f.d === 1n) return f.n.toString();
  if (f.d > 10000n) {
    return formatViDecimal(toNumberF(f), 2);
  }
  return `${f.n.toString()}/${f.d.toString()}`;
}

export function fracToInputString(f: Frac): string {
  if (f.d === 1n) return f.n.toString();
  return `${f.n.toString()}/${f.d.toString()}`;
}

// ---------------------------------------------------------------------------
// Exact Quadratic Irrational (p + q * sqrt(rad))
// ---------------------------------------------------------------------------

function extractSquareFactor(m: bigint): { outside: bigint; inside: bigint; exact: boolean } {
  if (m <= 0n) return { outside: 0n, inside: 1n, exact: true };
  if (m === 1n) return { outside: 1n, inside: 1n, exact: true };
  if (m > 1_000_000_000_000n) {
    return { outside: 1n, inside: m, exact: false };
  }

  let outside = 1n;
  let inside = m;

  while (inside % 4n === 0n) {
    outside *= 2n;
    inside /= 4n;
  }

  let d = 3n;
  while (d * d <= inside && d <= 1_000_000n) {
    while (inside % (d * d) === 0n) {
      outside *= d;
      inside /= d * d;
    }
    d += 2n;
  }

  return { outside, inside, exact: true };
}

function normalizeQuad(p: Frac, q: Frac, rad: bigint, approxOverride?: number): QuadNum {
  if (isZeroF(q) || rad === 0n) {
    return { p, q: ZERO_F, rad: 1n };
  }
  if (rad === 1n) {
    return { p: addF(p, q), q: ZERO_F, rad: 1n };
  }
  const { outside, inside, exact } = extractSquareFactor(rad);
  if (!exact) {
    const val = approxOverride ?? toNumberF(p) + toNumberF(q) * Math.sqrt(Number(rad));
    return {
      p,
      q,
      rad,
      isApprox: true,
      approxValue: val,
    };
  }
  const newQ = mulF(q, frac(outside, 1n));
  if (inside === 1n) {
    return { p: addF(p, newQ), q: ZERO_F, rad: 1n };
  }
  return { p, q: newQ, rad: inside };
}

export function quadFromFrac(f: Frac): QuadNum {
  return { p: f, q: ZERO_F, rad: 1n };
}

export function quadFromSqrtOfFrac(f: Frac): QuadNum {
  // sqrt(n/d) = sqrt(n*d) / d (assumes f >= 0)
  if (isZeroF(f)) return quadFromFrac(ZERO_F);
  const prod = f.n * f.d;
  return normalizeQuad(ZERO_F, frac(1n, f.d), prod);
}

export function addQ(u: QuadNum, v: QuadNum): QuadNum {
  if (u.isApprox || v.isApprox) {
    const val = quadToNumeric(u) + quadToNumeric(v);
    return { p: ZERO_F, q: ZERO_F, rad: 1n, isApprox: true, approxValue: val };
  }
  if (isZeroF(u.q)) return normalizeQuad(addF(u.p, v.p), v.q, v.rad);
  if (isZeroF(v.q)) return normalizeQuad(addF(u.p, v.p), u.q, u.rad);
  if (u.rad === v.rad) {
    return normalizeQuad(addF(u.p, v.p), addF(u.q, v.q), u.rad);
  }
  const val = quadToNumeric(u) + quadToNumeric(v);
  return { p: ZERO_F, q: ZERO_F, rad: 1n, isApprox: true, approxValue: val };
}

export function mulQ(u: QuadNum, v: QuadNum): QuadNum {
  if (u.isApprox || v.isApprox) {
    const val = quadToNumeric(u) * quadToNumeric(v);
    return { p: ZERO_F, q: ZERO_F, rad: 1n, isApprox: true, approxValue: val };
  }
  if (isZeroF(u.q) && isZeroF(v.q)) {
    return quadFromFrac(mulF(u.p, v.p));
  }
  if (isZeroF(u.q)) {
    return normalizeQuad(mulF(u.p, v.p), mulF(u.p, v.q), v.rad);
  }
  if (isZeroF(v.q)) {
    return normalizeQuad(mulF(u.p, v.p), mulF(u.q, v.p), u.rad);
  }
  if (u.rad === v.rad) {
    const newP = addF(mulF(u.p, v.p), mulF(mulF(u.q, v.q), frac(u.rad, 1n)));
    const newQ = addF(mulF(u.p, v.q), mulF(u.q, v.p));
    return normalizeQuad(newP, newQ, u.rad);
  }
  const val = quadToNumeric(u) * quadToNumeric(v);
  return { p: ZERO_F, q: ZERO_F, rad: 1n, isApprox: true, approxValue: val };
}

export function evalCubicAtFrac(coeffs: CubicCoefficients, x: Frac): Frac {
  // Horner's method: ((a*x + b)*x + c)*x + d
  const s1 = addF(mulF(coeffs.a, x), coeffs.b);
  const s2 = addF(mulF(s1, x), coeffs.c);
  return addF(mulF(s2, x), coeffs.d);
}

export function evalCubicAtNumeric(coeffs: CubicCoefficients, x: number): number {
  const a = toNumberF(coeffs.a);
  const b = toNumberF(coeffs.b);
  const c = toNumberF(coeffs.c);
  const d = toNumberF(coeffs.d);
  return ((a * x + b) * x + c) * x + d;
}

export function evalCubicAtQuad(coeffs: CubicCoefficients, x: QuadNum): QuadNum {
  if (x.isApprox) {
    const val = evalCubicAtNumeric(coeffs, quadToNumeric(x));
    return { p: ZERO_F, q: ZERO_F, rad: 1n, isApprox: true, approxValue: val };
  }
  if (isZeroF(x.q)) {
    return quadFromFrac(evalCubicAtFrac(coeffs, x.p));
  }
  const qa = quadFromFrac(coeffs.a);
  const qb = quadFromFrac(coeffs.b);
  const qc = quadFromFrac(coeffs.c);
  const qd = quadFromFrac(coeffs.d);
  const s1 = addQ(mulQ(qa, x), qb);
  const s2 = addQ(mulQ(s1, x), qc);
  return addQ(mulQ(s2, x), qd);
}

export function quadIsIrrational(v: QuadNum): boolean {
  return Boolean(v.isApprox) || (!isZeroF(v.q) && v.rad > 1n);
}

export function quadToNumeric(v: QuadNum): number {
  if (v.isApprox && typeof v.approxValue === 'number') {
    return v.approxValue;
  }
  if (isZeroF(v.q) || v.rad <= 1n) {
    return toNumberF(v.p);
  }
  return toNumberF(v.p) + toNumberF(v.q) * Math.sqrt(Number(v.rad));
}

export function quadToLatex(v: QuadNum): string {
  if (v.isApprox) {
    return formatViDecimalLatex(quadToNumeric(v), 2);
  }
  if (isZeroF(v.q) || v.rad === 1n) {
    return fracToLatex(v.p);
  }

  // Fallback to decimal if denominators or radicand are unreasonably huge
  if (v.p.d > 10000n || v.q.d > 10000n || v.rad > 1_000_000n) {
    return formatViDecimalLatex(quadToNumeric(v), 2);
  }

  const radStr = `\\sqrt{${v.rad.toString()}}`;

  // Pure radical term: p == 0
  if (isZeroF(v.p)) {
    const absQNum = absBig(v.q.n);
    const sign = v.q.n < 0n ? '-' : '';
    const numCore = absQNum === 1n ? radStr : `${absQNum.toString()}${radStr}`;
    if (v.q.d === 1n) {
      return `${sign}${numCore}`;
    }
    return `${sign}\\frac{${numCore}}{${v.q.d.toString()}}`;
  }

  // General p + q*sqrt(rad), combine onto common denominator D
  const D = lcmBig(v.p.d, v.q.d);
  const P = v.p.n * (D / v.p.d);
  const Q = v.q.n * (D / v.q.d);
  const absQ = absBig(Q);
  const qPart = absQ === 1n ? radStr : `${absQ.toString()}${radStr}`;
  const op = Q < 0n ? ' - ' : ' + ';
  const numerator = `${P.toString()}${op}${qPart}`;

  if (D === 1n) {
    return numerator;
  }
  return `\\frac{${numerator}}{${D.toString()}}`;
}

export function quadDisplayLatex(v: QuadNum, includeApprox = true): string {
  const exact = quadToLatex(v);
  if (v.isApprox) return `\\approx ${exact}`;
  if (includeApprox && quadIsIrrational(v)) {
    return `${exact} \\approx ${formatViDecimalLatex(quadToNumeric(v), 2)}`;
  }
  return exact;
}

// ---------------------------------------------------------------------------
// Polynomial LaTeX Formatting
// ---------------------------------------------------------------------------

export function formatPolynomialLatex(
  terms: ReadonlyArray<{ coeff: Frac; power: number }>,
): string {
  const nonZero = terms.filter((t) => !isZeroF(t.coeff)).sort((u, v) => v.power - u.power);
  if (nonZero.length === 0) return '0';

  const pieces: string[] = [];
  nonZero.forEach((term, idx) => {
    const neg = isNegF(term.coeff);
    const absCoeff = absF(term.coeff);
    const isOne = absCoeff.n === 1n && absCoeff.d === 1n;

    let body: string;
    if (term.power === 0) {
      body = fracToLatex(absCoeff);
    } else if (term.power === 1) {
      body = isOne ? 'x' : `${fracToLatex(absCoeff)}x`;
    } else {
      body = isOne ? `x^{${term.power}}` : `${fracToLatex(absCoeff)}x^{${term.power}}`;
    }

    if (idx === 0) {
      pieces.push(neg ? `-${body}` : body);
    } else {
      pieces.push(neg ? ` - ${body}` : ` + ${body}`);
    }
  });

  return pieces.join('');
}

export function formatCubicLatex(coeffs: CubicCoefficients): string {
  return formatPolynomialLatex([
    { coeff: coeffs.a, power: 3 },
    { coeff: coeffs.b, power: 2 },
    { coeff: coeffs.c, power: 1 },
    { coeff: coeffs.d, power: 0 },
  ]);
}

function wrapNegativeFracLatex(f: Frac): string {
  const s = fracToLatex(f);
  if (isNegF(f) || f.d > 1n) {
    return `\\left(${s}\\right)`;
  }
  return s;
}

// ---------------------------------------------------------------------------
// Polynomial-over-Q Recursive Descent Parser (no eval / no Function)
// ---------------------------------------------------------------------------

type Poly = [Frac, Frac, Frac, Frac]; // [d, c, b, a] -> d + c*x + b*x^2 + a*x^3

function polyConst(f: Frac): Poly {
  return [f, ZERO_F, ZERO_F, ZERO_F];
}

function polyX(): Poly {
  return [ZERO_F, ONE_F, ZERO_F, ZERO_F];
}

function polyDegree(p: Poly): number {
  for (let i = 3; i >= 0; i -= 1) {
    if (!isZeroF(p[i]!)) return i;
  }
  return -1;
}

function polyAdd(u: Poly, v: Poly): Poly {
  return [addF(u[0], v[0]), addF(u[1], v[1]), addF(u[2], v[2]), addF(u[3], v[3])];
}

function polySub(u: Poly, v: Poly): Poly {
  return [subF(u[0], v[0]), subF(u[1], v[1]), subF(u[2], v[2]), subF(u[3], v[3])];
}

function polyNeg(u: Poly): Poly {
  return [negF(u[0]), negF(u[1]), negF(u[2]), negF(u[3])];
}

function polyMul(u: Poly, v: Poly): Poly {
  const out: [Frac, Frac, Frac, Frac] = [ZERO_F, ZERO_F, ZERO_F, ZERO_F];
  for (let i = 0; i <= 3; i += 1) {
    if (isZeroF(u[i]!)) continue;
    for (let j = 0; j <= 3; j += 1) {
      if (isZeroF(v[j]!)) continue;
      if (i + j > 3) {
        throw new Error('Biểu thức có bậc lớn hơn 3. Công cụ này chỉ khảo sát hàm số bậc ba.');
      }
      out[i + j] = addF(out[i + j]!, mulF(u[i]!, v[j]!));
    }
  }
  return out;
}

function polyPow(base: Poly, exp: number): Poly {
  if (!Number.isInteger(exp) || exp < 0) {
    throw new Error('Số mũ phải là số nguyên không âm.');
  }
  if (exp === 0) return polyConst(ONE_F);
  const deg = polyDegree(base);
  if (deg > 0 && deg * exp > 3) {
    throw new Error('Biểu thức có bậc lớn hơn 3. Công cụ này chỉ khảo sát hàm số bậc ba.');
  }
  let result = polyConst(ONE_F);
  for (let i = 0; i < exp; i += 1) {
    result = polyMul(result, base);
  }
  return result;
}

export interface PolyToken {
  kind: 'num' | 'x' | 'op' | 'lparen' | 'rparen';
  value: string;
}

function readBalancedBraces(
  input: string,
  startIdx: number,
): { content: string; endIdx: number } | null {
  if (input[startIdx] !== '{') return null;
  let depth = 0;
  for (let i = startIdx; i < input.length; i += 1) {
    if (input[i] === '{') depth += 1;
    else if (input[i] === '}') {
      depth -= 1;
      if (depth === 0) {
        return { content: input.slice(startIdx + 1, i), endIdx: i };
      }
    }
  }
  return null;
}

function convertLatexFracs(input: string): string {
  let out = '';
  let i = 0;
  while (i < input.length) {
    if (input.startsWith('\\frac', i)) {
      let c = i + 5;
      while (c < input.length && /\s/.test(input[c]!)) c += 1;
      const numG = readBalancedBraces(input, c);
      if (numG) {
        let dStart = numG.endIdx + 1;
        while (dStart < input.length && /\s/.test(input[dStart]!)) dStart += 1;
        const denG = readBalancedBraces(input, dStart);
        if (denG) {
          out += `((${convertLatexFracs(numG.content)})/(${convertLatexFracs(denG.content)}))`;
          i = denG.endIdx + 1;
          continue;
        }
      }
    }
    out += input[i];
    i += 1;
  }
  return out;
}

export function preprocessCubicInput(raw: string): string {
  let s = raw.trim();
  // Remove surrounding $ delimiters if pasted from LaTeX
  if (s.startsWith('$$') && s.endsWith('$$') && s.length > 4) {
    s = s.slice(2, -2).trim();
  } else if (s.startsWith('$') && s.endsWith('$') && s.length > 2) {
    s = s.slice(1, -1).trim();
  }

  // Strip optional "y =", "f(x) =", "g(x) =", "h(x) ="
  s = s.replace(/^\s*(?:y|[fgh]\s*\(\s*x\s*\))\s*=\s*/i, '');

  // Handle Vietnamese decimal comma inside LaTeX {,} and plain 1,5
  s = s.replace(/\{,\}/g, '.');
  s = s.replace(/(\d),(\d)/g, '$1.$2');

  // Normalize LaTeX & Unicode operators
  s = s
    .replace(/\\left|\\right/g, '')
    .replace(/\\cdot|\\times/g, '*')
    .replace(/[\u2212\u2013\u2014]/g, '-')
    .replace(/[\u00d7\u00b7\u22c5]/g, '*')
    .replace(/\u00b2/g, '^2')
    .replace(/\u00b3/g, '^3')
    .replace(/\u00b9/g, '^1')
    .replace(/\u2070/g, '^0')
    .replace(/[\u2074-\u2079]/g, (ch) => `^${ch.charCodeAt(0) - 0x2070}`);

  s = convertLatexFracs(s);

  // Convert remaining { } grouping from LaTeX exponents like x^{3}
  s = s.replace(/\{/g, '(').replace(/\}/g, ')');

  return s.trim();
}

export function tokenizePoly(expr: string): PolyToken[] {
  const raw: PolyToken[] = [];
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i]!;
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    if (/\d/.test(ch) || ch === '.') {
      let j = i;
      let dotCount = 0;
      while (j < expr.length && (/\d/.test(expr[j]!) || expr[j] === '.')) {
        if (expr[j] === '.') dotCount += 1;
        j += 1;
      }
      if (dotCount > 1) {
        throw new Error(`Số không hợp lệ: "${expr.slice(i, j)}".`);
      }
      raw.push({ kind: 'num', value: expr.slice(i, j) });
      i = j;
      continue;
    }

    if (ch === 'x' || ch === 'X') {
      raw.push({ kind: 'x', value: 'x' });
      i += 1;
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      raw.push({ kind: 'op', value: ch });
      i += 1;
      continue;
    }

    if (ch === '(') {
      raw.push({ kind: 'lparen', value: '(' });
      i += 1;
      continue;
    }

    if (ch === ')') {
      raw.push({ kind: 'rparen', value: ')' });
      i += 1;
      continue;
    }

    throw new Error(
      `Ký tự không hợp lệ: "${ch}". Vui lòng chỉ nhập biến x và các phép toán cơ bản.`,
    );
  }

  // Insert implicit multiplication tokens: e.g. 3x, 2(x-1), (x-1)(x+2), x(x-1), 1/3 x^3
  const tokens: PolyToken[] = [];
  for (let idx = 0; idx < raw.length; idx += 1) {
    const curr = raw[idx]!;
    if (idx > 0) {
      const prev = raw[idx - 1]!;
      const prevEndsAtom = prev.kind === 'num' || prev.kind === 'x' || prev.kind === 'rparen';
      const currStartsAtom = curr.kind === 'x' || curr.kind === 'lparen' || curr.kind === 'num';
      if (prevEndsAtom && currStartsAtom && !(prev.kind === 'num' && curr.kind === 'num')) {
        tokens.push({ kind: 'op', value: '*' });
      }
    }
    tokens.push(curr);
  }

  return tokens;
}

export type ParseCubicResult =
  { ok: true; coeffs: CubicCoefficients } | { ok: false; error: string };

export function parseCubicExpression(raw: string): ParseCubicResult {
  try {
    const cleaned = preprocessCubicInput(raw);
    if (!cleaned) {
      return { ok: false, error: 'Vui lòng nhập biểu thức hàm số bậc ba (ví dụ: x^3 - 3x^2 + 2).' };
    }

    const tokens = tokenizePoly(cleaned);
    let pos = 0;

    const peek = (): PolyToken | undefined => tokens[pos];
    const consume = (): PolyToken => tokens[pos++]!;

    const parseAddSub = (): Poly => {
      let left = parseMulDiv();
      while (peek()?.kind === 'op' && (peek()!.value === '+' || peek()!.value === '-')) {
        const op = consume().value;
        const right = parseMulDiv();
        left = op === '+' ? polyAdd(left, right) : polySub(left, right);
      }
      return left;
    };

    const parseMulDiv = (): Poly => {
      let left = parseUnary();
      while (peek()?.kind === 'op' && (peek()!.value === '*' || peek()!.value === '/')) {
        const op = consume().value;
        const right = parseUnary();
        if (op === '*') {
          left = polyMul(left, right);
        } else {
          if (polyDegree(right) > 0) {
            throw new Error(
              'Không hỗ trợ chia cho biểu thức chứa x. Vui lòng nhập hàm đa thức bậc ba.',
            );
          }
          if (isZeroF(right[0])) {
            throw new Error('Phép chia cho 0 không hợp lệ.');
          }
          const inv = divF(ONE_F, right[0]);
          left = polyMul(left, polyConst(inv));
        }
      }
      return left;
    };

    const parseUnary = (): Poly => {
      if (peek()?.kind === 'op' && peek()!.value === '+') {
        consume();
        return parseUnary();
      }
      if (peek()?.kind === 'op' && peek()!.value === '-') {
        consume();
        return polyNeg(parseUnary());
      }
      return parsePower();
    };

    const parsePower = (): Poly => {
      const base = parsePrimary();
      if (peek()?.kind === 'op' && peek()!.value === '^') {
        consume();
        const expPoly = parseUnary();
        if (polyDegree(expPoly) > 0) {
          throw new Error('Số mũ không được chứa biến x.');
        }
        const expFrac = expPoly[0];
        if (expFrac.d !== 1n || expFrac.n < 0n) {
          throw new Error('Số mũ của hàm bậc ba phải là số nguyên không âm (0, 1, 2, 3).');
        }
        return polyPow(base, Number(expFrac.n));
      }
      return base;
    };

    const parsePrimary = (): Poly => {
      const tok = peek();
      if (!tok) {
        throw new Error('Biểu thức chưa hoàn chỉnh. Vui lòng kiểm tra lại.');
      }
      if (tok.kind === 'num') {
        consume();
        const f = parseSingleNumberToken(tok.value);
        if (!f) throw new Error(`Số không hợp lệ: "${tok.value}".`);
        return polyConst(f);
      }
      if (tok.kind === 'x') {
        consume();
        return polyX();
      }
      if (tok.kind === 'lparen') {
        consume();
        const inner = parseAddSub();
        if (peek()?.kind !== 'rparen') {
          throw new Error('Thiếu dấu ngoặc đóng ")".');
        }
        consume();
        return inner;
      }
      throw new Error(`Không thể hiểu token "${tok.value}".`);
    };

    const poly = parseAddSub();
    if (pos < tokens.length) {
      throw new Error(`Dư ký tự "${tokens[pos]!.value}" ở cuối biểu thức.`);
    }

    const coeffs: CubicCoefficients = {
      d: poly[0],
      c: poly[1],
      b: poly[2],
      a: poly[3],
    };

    if (isZeroF(coeffs.a)) {
      return {
        ok: false,
        error: 'Hệ số a của x³ phải khác 0 để là hàm số bậc ba.',
      };
    }

    return { ok: true, coeffs };
  } catch (err: unknown) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Không thể phân tích biểu thức hàm bậc ba.',
    };
  }
}

export function coeffsToPlainExpression(coeffs: CubicCoefficients): string {
  const parts: string[] = [];
  const list: ReadonlyArray<{ c: Frac; p: number }> = [
    { c: coeffs.a, p: 3 },
    { c: coeffs.b, p: 2 },
    { c: coeffs.c, p: 1 },
    { c: coeffs.d, p: 0 },
  ];

  list.forEach(({ c, p }) => {
    if (isZeroF(c)) return;
    const neg = isNegF(c);
    const absC = absF(c);
    const isOne = absC.n === 1n && absC.d === 1n;
    const cStr = absC.d === 1n ? absC.n.toString() : `${absC.n.toString()}/${absC.d.toString()}`;
    let term: string;
    if (p === 0) term = cStr;
    else if (p === 1) term = isOne ? 'x' : `${cStr}x`;
    else term = isOne ? `x^${p}` : `${cStr}x^${p}`;

    if (parts.length === 0) {
      parts.push(neg ? `-${term}` : term);
    } else {
      parts.push(neg ? ` - ${term}` : ` + ${term}`);
    }
  });

  return parts.length > 0 ? parts.join('') : '0';
}

// ---------------------------------------------------------------------------
// Cubic Equation Root Finding (exact rational + quadratic, then numerical)
// ---------------------------------------------------------------------------

function getIntegerDivisors(n: bigint, limit = 120): bigint[] {
  const absN = absBig(n);
  if (absN === 0n) return [1n];
  const small: bigint[] = [];
  const large: bigint[] = [];
  let d = 1n;
  while (d * d <= absN && small.length + large.length < limit) {
    if (absN % d === 0n) {
      small.push(d);
      if (d * d !== absN) large.push(absN / d);
    }
    d += 1n;
  }
  return [...small, ...large.reverse()];
}

function toPrimitiveIntCubic(coeffs: CubicCoefficients): [bigint, bigint, bigint, bigint] | null {
  const d1 = lcmBig(coeffs.a.d, coeffs.b.d);
  const d2 = lcmBig(coeffs.c.d, coeffs.d.d);
  const L = lcmBig(d1, d2);
  let A = coeffs.a.n * (L / coeffs.a.d);
  let B = coeffs.b.n * (L / coeffs.b.d);
  let C = coeffs.c.n * (L / coeffs.c.d);
  let D = coeffs.d.n * (L / coeffs.d.d);
  const g = gcdBig(gcdBig(A, B), gcdBig(C, D));
  A /= g;
  B /= g;
  C /= g;
  D /= g;
  if (A < 0n) {
    A = -A;
    B = -B;
    C = -C;
    D = -D;
  }
  if (absBig(A) > 10000n || absBig(D) > 10000n) return null;
  return [A, B, C, D];
}

function evalIntCubicAtFrac(A: bigint, B: bigint, C: bigint, D: bigint, r: Frac): bigint {
  // Evaluate (A*n^3 + B*n^2*d + C*n*d^2 + D*d^3)
  const { n, d } = r;
  return A * n * n * n + B * n * n * d + C * n * d * d + D * d * d * d;
}

function findOneRationalRoot(A: bigint, B: bigint, C: bigint, D: bigint): Frac | null {
  if (D === 0n) return ZERO_F;
  const pList = getIntegerDivisors(D);
  const qList = getIntegerDivisors(A);

  for (const p of pList) {
    for (const q of qList) {
      if (gcdBig(p, q) !== 1n) continue;
      const pos = frac(p, q);
      if (evalIntCubicAtFrac(A, B, C, D, pos) === 0n) return pos;
      const neg = frac(-p, q);
      if (evalIntCubicAtFrac(A, B, C, D, neg) === 0n) return neg;
    }
  }
  return null;
}

function solveQuadEquationExact(a2: Frac, b2: Frac, c2: Frac): QuadNum[] {
  const disc = subF(mulF(b2, b2), mulF(frac(4n, 1n), mulF(a2, c2)));
  if (isNegF(disc)) return [];
  const twoA = mulF(frac(2n, 1n), a2);
  const center = divF(negF(b2), twoA);
  if (isZeroF(disc)) {
    return [quadFromFrac(center)];
  }
  const sqrtDisc = quadFromSqrtOfFrac(disc);
  const invTwoA = divF(ONE_F, twoA);
  const halfSpan = mulQ(sqrtDisc, quadFromFrac(invTwoA));
  const r1 = addQ(quadFromFrac(center), mulQ(quadFromFrac(frac(-1n, 1n)), halfSpan));
  const r2 = addQ(quadFromFrac(center), halfSpan);
  return [r1, r2];
}

function bisectRoot(f: (x: number) => number, leftInit: number, rightInit: number): number {
  let lo = leftInit;
  let hi = rightInit;
  let fLo = f(lo);
  if (Math.abs(fLo) < 1e-13) return lo;
  const fHi = f(hi);
  if (Math.abs(fHi) < 1e-13) return hi;

  for (let i = 0; i < 80; i += 1) {
    const mid = 0.5 * (lo + hi);
    const fMid = f(mid);
    if (Math.abs(fMid) < 1e-13 || Math.abs(hi - lo) < 1e-13) {
      return mid;
    }
    if ((fLo < 0 && fMid < 0) || (fLo > 0 && fMid > 0)) {
      lo = mid;
      fLo = fMid;
    } else {
      hi = mid;
    }
  }
  return 0.5 * (lo + hi);
}

function dedupeAndBuildRootInfos(
  rawRoots: ReadonlyArray<{ xNumeric: number; xExact: QuadNum | null; isApprox: boolean }>,
): CubicRootInfo[] {
  const sorted = [...rawRoots].sort((u, v) => u.xNumeric - v.xNumeric);
  const grouped: Array<{
    xNumeric: number;
    xExact: QuadNum | null;
    isApprox: boolean;
    count: number;
  }> = [];

  for (const r of sorted) {
    const last = grouped[grouped.length - 1];
    const sameExact =
      last &&
      last.xExact &&
      r.xExact &&
      !last.xExact.isApprox &&
      !r.xExact.isApprox &&
      Math.abs(last.xNumeric - r.xNumeric) < 1e-9;
    const sameNumeric = last && Math.abs(last.xNumeric - r.xNumeric) < 1e-7;

    if (last && (sameExact || sameNumeric)) {
      last.count += 1;
    } else {
      grouped.push({ ...r, count: 1 });
    }
  }

  return grouped.map((g) => {
    const multiplicity = Math.min(3, Math.max(1, g.count)) as 1 | 2 | 3;
    const cleanNum = Math.abs(g.xNumeric) < 1e-10 ? 0 : g.xNumeric;
    if (g.xExact && !g.xExact.isApprox) {
      const shortTex = quadToLatex(g.xExact);
      return {
        xNumeric: cleanNum,
        xExact: g.xExact,
        xLatex: quadDisplayLatex(g.xExact, true),
        xShortLatex: shortTex,
        multiplicity,
        isApprox: false,
      };
    }
    const approxTex = formatViDecimalLatex(cleanNum, 2);
    return {
      xNumeric: cleanNum,
      xExact: null,
      xLatex: `\\approx ${approxTex}`,
      xShortLatex: approxTex,
      multiplicity,
      isApprox: true,
    };
  });
}

function solveCubicRoots(
  coeffs: CubicCoefficients,
  crit1: CubicExtremaPoint | null,
  crit2: CubicExtremaPoint | null,
): CubicRootInfo[] {
  // 1. Try exact rational root factorization
  const intPoly = toPrimitiveIntCubic(coeffs);
  if (intPoly) {
    const [A, B, C, D] = intPoly;
    const r0 = findOneRationalRoot(A, B, C, D);
    if (r0) {
      // Synthetic division of A*x^3 + B*x^2 + C*x + D by (x - r0)
      const qA = frac(A, 1n);
      const qB = addF(frac(B, 1n), mulF(qA, r0));
      const qC = addF(frac(C, 1n), mulF(qB, r0));
      const rem = addF(frac(D, 1n), mulF(qC, r0));
      if (isZeroF(rem)) {
        const quadRoots = solveQuadEquationExact(qA, qB, qC);
        const disc = subF(mulF(qB, qB), mulF(frac(4n, 1n), mulF(qA, qC)));
        const list: Array<{ xNumeric: number; xExact: QuadNum | null; isApprox: boolean }> = [
          { xNumeric: toNumberF(r0), xExact: quadFromFrac(r0), isApprox: false },
        ];
        if (quadRoots.length === 1 && isZeroF(disc)) {
          // Double root from quadratic factor
          list.push({
            xNumeric: quadToNumeric(quadRoots[0]!),
            xExact: quadRoots[0]!,
            isApprox: false,
          });
          list.push({
            xNumeric: quadToNumeric(quadRoots[0]!),
            xExact: quadRoots[0]!,
            isApprox: false,
          });
        } else {
          for (const qr of quadRoots) {
            list.push({
              xNumeric: quadToNumeric(qr),
              xExact: qr,
              isApprox: Boolean(qr.isApprox),
            });
          }
        }
        return dedupeAndBuildRootInfos(list);
      }
    }
  }

  // 2. Numerical fallback using critical points and Cauchy's bound
  const f = (x: number) => evalCubicAtNumeric(coeffs, x);
  const a = toNumberF(coeffs.a);
  const b = toNumberF(coeffs.b);
  const c = toNumberF(coeffs.c);
  const d = toNumberF(coeffs.d);
  const cauchy = 1 + Math.max(Math.abs(b / a), Math.abs(c / a), Math.abs(d / a));
  const bound = Math.max(cauchy, 2);

  const breaks: number[] = [-bound];
  if (crit1 && crit2) {
    breaks.push(crit1.xNumeric, crit2.xNumeric);
  }
  breaks.push(bound);
  breaks.sort((u, v) => u - v);

  const found: Array<{ xNumeric: number; xExact: QuadNum | null; isApprox: boolean }> = [];
  const scaleTol = Math.max(1, Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d)) * 1e-10;

  // Check critical points for tangent double roots
  for (const cp of [crit1, crit2]) {
    if (cp && Math.abs(cp.yNumeric) <= scaleTol) {
      found.push({ xNumeric: cp.xNumeric, xExact: null, isApprox: true });
      found.push({ xNumeric: cp.xNumeric, xExact: null, isApprox: true });
    }
  }

  for (let i = 0; i < breaks.length - 1; i += 1) {
    const lo = breaks[i]!;
    const hi = breaks[i + 1]!;
    if (hi - lo < 1e-12) continue;
    const fLo = f(lo);
    const fHi = f(hi);
    if (fLo * fHi < 0) {
      const root = bisectRoot(f, lo, hi);
      found.push({ xNumeric: root, xExact: null, isApprox: true });
    }
  }

  return dedupeAndBuildRootInfos(found);
}

// ---------------------------------------------------------------------------
// Viewport & Sampling
// ---------------------------------------------------------------------------

export function computeCubicViewport(
  coeffs: CubicCoefficients,
  inflectionX: number,
  inflectionY: number,
  crit1: CubicExtremaPoint | null,
  crit2: CubicExtremaPoint | null,
  valueTable: readonly CubicTablePoint[],
): CubicViewport {
  const xs: number[] = [inflectionX];
  const ys: number[] = [inflectionY];

  if (crit1) {
    xs.push(crit1.xNumeric);
    ys.push(crit1.yNumeric);
  }
  if (crit2) {
    xs.push(crit2.xNumeric);
    ys.push(crit2.yNumeric);
  }
  for (const pt of valueTable) {
    if (Number.isFinite(pt.xNumeric) && Number.isFinite(pt.yNumeric)) {
      xs.push(pt.xNumeric);
      ys.push(pt.yNumeric);
    }
  }

  // Include origin if it isn't extremely far away from the key features
  const minKeyX = Math.min(...xs);
  const maxKeyX = Math.max(...xs);
  const minKeyY = Math.min(...ys);
  const maxKeyY = Math.max(...ys);
  if (minKeyX > -8 && maxKeyX < 8) xs.push(0);
  if (minKeyY > -10 && maxKeyY < 10) ys.push(0);

  let xMin = Math.min(...xs);
  let xMax = Math.max(...xs);
  let yMin = Math.min(...ys);
  let yMax = Math.max(...ys);

  const xSpanRaw = Math.max(xMax - xMin, 2);
  const ySpanRaw = Math.max(yMax - yMin, 2);

  // Add comfortable padding so asymptotic branches show clearly
  const xPad = Math.max(1.2, xSpanRaw * 0.22);
  const yPad = Math.max(1.5, ySpanRaw * 0.24);
  xMin -= xPad;
  xMax += xPad;
  yMin -= yPad;
  yMax += yPad;

  // Enforce minimum span of 6 units
  if (xMax - xMin < 6) {
    const cx = 0.5 * (xMin + xMax);
    xMin = cx - 3;
    xMax = cx + 3;
  }
  if (yMax - yMin < 6) {
    const cy = 0.5 * (yMin + yMax);
    yMin = cy - 3;
    yMax = cy + 3;
  }

  // Round nicely to 0.5 steps outward
  xMin = Math.floor(xMin * 2) / 2;
  xMax = Math.ceil(xMax * 2) / 2;
  yMin = Math.floor(yMin * 2) / 2;
  yMax = Math.ceil(yMax * 2) / 2;

  // Ensure the curve is actually visible inside the box
  const midX = 0.5 * (xMin + xMax);
  const midY = evalCubicAtNumeric(coeffs, midX);
  if (Number.isFinite(midY) && (midY < yMin || midY > yMax)) {
    yMin = Math.min(yMin, Math.floor(midY - 2));
    yMax = Math.max(yMax, Math.ceil(midY + 2));
  }

  return { xMin, xMax, yMin, yMax };
}

export function sampleCubicCurve(
  coeffs: CubicCoefficients,
  viewport: CubicViewport,
  samples = 400,
): Array<{ x: number; y: number }> {
  const pts: Array<{ x: number; y: number }> = [];
  const step = (viewport.xMax - viewport.xMin) / samples;
  for (let i = 0; i <= samples; i += 1) {
    const x = viewport.xMin + i * step;
    const y = evalCubicAtNumeric(coeffs, x);
    if (Number.isFinite(y)) {
      pts.push({ x, y });
    }
  }
  return pts;
}

// ---------------------------------------------------------------------------
// Main SGK Toán 12 Analysis Function
// ---------------------------------------------------------------------------

function makeExtremaPoint(
  kind: 'CD' | 'CT',
  x: QuadNum,
  coeffs: CubicCoefficients,
): CubicExtremaPoint {
  const y = evalCubicAtQuad(coeffs, x);
  const xNum = quadToNumeric(x);
  const yNum = quadToNumeric(y);
  return {
    kind,
    x,
    y,
    xNumeric: Math.abs(xNum) < 1e-12 ? 0 : xNum,
    yNumeric: Math.abs(yNum) < 1e-12 ? 0 : yNum,
    xLatex: quadDisplayLatex(x, true),
    yLatex: quadDisplayLatex(y, true),
    xShortLatex: quadToLatex(x),
    yShortLatex: quadToLatex(y),
  };
}

export function analyzeCubicFunction(coeffs: CubicCoefficients): CubicSurveyResult {
  const { a, b, c, d } = coeffs;
  if (isZeroF(a)) {
    throw new Error('Hệ số a phải khác 0.');
  }

  const signA: 'positive' | 'negative' = isPosF(a) ? 'positive' : 'negative';
  const formulaLatex = formatCubicLatex(coeffs);

  // Derivatives
  const dA = mulF(frac(3n, 1n), a);
  const dB = mulF(frac(2n, 1n), b);
  const derivativeLatex = formatPolynomialLatex([
    { coeff: dA, power: 2 },
    { coeff: dB, power: 1 },
    { coeff: c, power: 0 },
  ]);

  const ddA = mulF(frac(6n, 1n), a);
  const ddB = mulF(frac(2n, 1n), b);
  const secondDerivativeLatex = formatPolynomialLatex([
    { coeff: ddA, power: 1 },
    { coeff: ddB, power: 0 },
  ]);

  // Discriminant Delta' = b^2 - 3ac
  const bSq = mulF(b, b);
  const threeAC = mulF(frac(3n, 1n), mulF(a, c));
  const deltaPrime = subF(bSq, threeAC);
  const deltaPrimeLatex = fracToLatex(deltaPrime);
  const deltaPrimeExprLatex = `${wrapNegativeFracLatex(b)}^2 - 3 \\cdot ${wrapNegativeFracLatex(a)} \\cdot ${wrapNegativeFracLatex(c)} = ${deltaPrimeLatex}`;

  // Inflection point / Center of symmetry I
  const threeA = mulF(frac(3n, 1n), a);
  const inflectionX = divF(negF(b), threeA);
  const inflectionY = evalCubicAtFrac(coeffs, inflectionX);
  const inflectionXLatex = fracToLatex(inflectionX);
  const inflectionYLatex = fracToLatex(inflectionY);
  const inflectionXNumeric = toNumberF(inflectionX);
  const inflectionYNumeric = toNumberF(inflectionY);

  // Limits at infinity
  const limNegInfLatex = signA === 'positive' ? '-\\infty' : '+\\infty';
  const limPosInfLatex = signA === 'positive' ? '+\\infty' : '-\\infty';

  let caseType: 'two_extrema' | 'double_root' | 'no_root';
  let critical1: CubicExtremaPoint | null = null;
  let critical2: CubicExtremaPoint | null = null;
  let maxPoint: CubicExtremaPoint | null = null;
  let minPoint: CubicExtremaPoint | null = null;
  let doubleRootX: Frac | null = null;
  let doubleRootY: Frac | null = null;
  let increasingIntervals: string[];
  let decreasingIntervals: string[];
  let extremaLine: { m: Frac; n: Frac; latex: string } | null = null;

  if (isPosF(deltaPrime)) {
    caseType = 'two_extrema';
    const sqrtDp = quadFromSqrtOfFrac(deltaPrime);
    const invThreeA = divF(ONE_F, threeA);
    const rootMinus = addQ(quadFromFrac(inflectionX), mulQ(quadFromFrac(negF(invThreeA)), sqrtDp));
    const rootPlus = addQ(quadFromFrac(inflectionX), mulQ(quadFromFrac(invThreeA), sqrtDp));

    // CRITICAL: Always order x1 < x2 regardless of the sign of a!
    const x1 = quadToNumeric(rootMinus) <= quadToNumeric(rootPlus) ? rootMinus : rootPlus;
    const x2 = quadToNumeric(rootMinus) <= quadToNumeric(rootPlus) ? rootPlus : rootMinus;

    if (signA === 'positive') {
      critical1 = makeExtremaPoint('CD', x1, coeffs);
      critical2 = makeExtremaPoint('CT', x2, coeffs);
      maxPoint = critical1;
      minPoint = critical2;
      increasingIntervals = [
        `(-\\infty; ${critical1.xShortLatex})`,
        `(${critical2.xShortLatex}; +\\infty)`,
      ];
      decreasingIntervals = [`(${critical1.xShortLatex}; ${critical2.xShortLatex})`];
    } else {
      critical1 = makeExtremaPoint('CT', x1, coeffs);
      critical2 = makeExtremaPoint('CD', x2, coeffs);
      minPoint = critical1;
      maxPoint = critical2;
      increasingIntervals = [`(${critical1.xShortLatex}; ${critical2.xShortLatex})`];
      decreasingIntervals = [
        `(-\\infty; ${critical1.xShortLatex})`,
        `(${critical2.xShortLatex}; +\\infty)`,
      ];
    }

    // Extrema line AB: remainder of y / y' = (2c/3 - 2b^2/(9a))x + (d - bc/(9a))
    const nineA = mulF(frac(9n, 1n), a);
    const mAB = subF(
      divF(mulF(frac(2n, 1n), c), frac(3n, 1n)),
      divF(mulF(frac(2n, 1n), bSq), nineA),
    );
    const nAB = subF(d, divF(mulF(b, c), nineA));
    extremaLine = {
      m: mAB,
      n: nAB,
      latex: formatPolynomialLatex([
        { coeff: mAB, power: 1 },
        { coeff: nAB, power: 0 },
      ]),
    };
  } else if (isZeroF(deltaPrime)) {
    caseType = 'double_root';
    doubleRootX = inflectionX;
    doubleRootY = inflectionY;
    if (signA === 'positive') {
      increasingIntervals = ['(-\\infty; +\\infty)'];
      decreasingIntervals = [];
    } else {
      increasingIntervals = [];
      decreasingIntervals = ['(-\\infty; +\\infty)'];
    }
  } else {
    caseType = 'no_root';
    if (signA === 'positive') {
      increasingIntervals = ['(-\\infty; +\\infty)'];
      decreasingIntervals = [];
    } else {
      increasingIntervals = [];
      decreasingIntervals = ['(-\\infty; +\\infty)'];
    }
  }

  // Tangent line at inflection point I: y = y'(x_I)(x - x_I) + y_I
  const kI = subF(c, divF(bSq, threeA));
  const bI = subF(inflectionY, mulF(kI, inflectionX));
  const inflectionTangent = {
    m: kI,
    n: bI,
    latex: formatPolynomialLatex([
      { coeff: kI, power: 1 },
      { coeff: bI, power: 0 },
    ]),
  };

  // Axis intersections
  const yIntercept = {
    y: d,
    yLatex: fracToLatex(d),
    yNumeric: toNumberF(d),
  };
  const xIntercepts = solveCubicRoots(coeffs, critical1, critical2);

  // Build 5 special points table symmetric around I
  const valueTable: CubicTablePoint[] = [];
  if (critical1 && critical2) {
    const bothRational = !quadIsIrrational(critical1.x) && !quadIsIrrational(critical2.x);
    if (bothRational) {
      const h = subF(critical2.x.p, inflectionX);
      const xLeft = subF(inflectionX, mulF(frac(2n, 1n), h));
      const xRight = addF(inflectionX, mulF(frac(2n, 1n), h));
      const yLeft = evalCubicAtFrac(coeffs, xLeft);
      const yRight = evalCubicAtFrac(coeffs, xRight);

      valueTable.push(
        {
          xNumeric: toNumberF(xLeft),
          yNumeric: toNumberF(yLeft),
          xLatex: fracToLatex(xLeft),
          yLatex: fracToLatex(yLeft),
          role: isZeroF(xLeft) ? 'Giao Oy' : '',
        },
        {
          xNumeric: critical1.xNumeric,
          yNumeric: critical1.yNumeric,
          xLatex: critical1.xShortLatex,
          yLatex: critical1.yShortLatex,
          role: critical1.kind === 'CD' ? 'CĐ' : 'CT',
        },
        {
          xNumeric: inflectionXNumeric,
          yNumeric: inflectionYNumeric,
          xLatex: inflectionXLatex,
          yLatex: inflectionYLatex,
          role: 'Tâm ĐX I',
        },
        {
          xNumeric: critical2.xNumeric,
          yNumeric: critical2.yNumeric,
          xLatex: critical2.xShortLatex,
          yLatex: critical2.yShortLatex,
          role: critical2.kind === 'CD' ? 'CĐ' : 'CT',
        },
        {
          xNumeric: toNumberF(xRight),
          yNumeric: toNumberF(yRight),
          xLatex: fracToLatex(xRight),
          yLatex: fracToLatex(yRight),
          role: isZeroF(xRight) ? 'Giao Oy' : '',
        },
      );
    } else {
      const hNum = Math.max(0.5, critical2.xNumeric - inflectionXNumeric);
      const xLeftNum = inflectionXNumeric - 2 * hNum;
      const xRightNum = inflectionXNumeric + 2 * hNum;
      const yLeftNum = evalCubicAtNumeric(coeffs, xLeftNum);
      const yRightNum = evalCubicAtNumeric(coeffs, xRightNum);

      valueTable.push(
        {
          xNumeric: xLeftNum,
          yNumeric: yLeftNum,
          xLatex: `\\approx ${formatViDecimalLatex(xLeftNum, 2)}`,
          yLatex: `\\approx ${formatViDecimalLatex(yLeftNum, 2)}`,
          role: '',
        },
        {
          xNumeric: critical1.xNumeric,
          yNumeric: critical1.yNumeric,
          xLatex: critical1.xShortLatex,
          yLatex: critical1.yShortLatex,
          role: critical1.kind === 'CD' ? 'CĐ' : 'CT',
        },
        {
          xNumeric: inflectionXNumeric,
          yNumeric: inflectionYNumeric,
          xLatex: inflectionXLatex,
          yLatex: inflectionYLatex,
          role: 'Tâm ĐX I',
        },
        {
          xNumeric: critical2.xNumeric,
          yNumeric: critical2.yNumeric,
          xLatex: critical2.xShortLatex,
          yLatex: critical2.yShortLatex,
          role: critical2.kind === 'CD' ? 'CĐ' : 'CT',
        },
        {
          xNumeric: xRightNum,
          yNumeric: yRightNum,
          xLatex: `\\approx ${formatViDecimalLatex(xRightNum, 2)}`,
          yLatex: `\\approx ${formatViDecimalLatex(yRightNum, 2)}`,
          role: '',
        },
      );
    }
  } else {
    const step = cmpF(absF(a), frac(4n, 1n)) >= 0 ? frac(1n, 2n) : ONE_F;
    const multipliers = [-2n, -1n, 0n, 1n, 2n];
    for (const m of multipliers) {
      const xv = addF(inflectionX, mulF(frac(m, 1n), step));
      const yv = evalCubicAtFrac(coeffs, xv);
      let role: CubicTablePoint['role'] = '';
      if (m === 0n) role = 'Tâm ĐX I';
      else if (isZeroF(xv)) role = 'Giao Oy';
      valueTable.push({
        xNumeric: toNumberF(xv),
        yNumeric: toNumberF(yv),
        xLatex: fracToLatex(xv),
        yLatex: fracToLatex(yv),
        role,
      });
    }
  }

  // Remarks
  let shapeDescription: string;
  if (caseType === 'two_extrema') {
    shapeDescription =
      signA === 'positive'
        ? 'Hệ số a > 0 và Δ′ > 0 nên đồ thị có dạng chữ N (nét cuối đi lên), gồm hai điểm cực trị (một cực đại, một cực tiểu).'
        : 'Hệ số a < 0 và Δ′ > 0 nên đồ thị có dạng chữ N ngược (nét cuối đi xuống), gồm hai điểm cực trị (một cực tiểu, một cực đại).';
  } else if (caseType === 'double_root') {
    shapeDescription =
      signA === 'positive'
        ? 'Hệ số a > 0 và Δ′ = 0 nên hàm số luôn đồng biến trên ℝ, không có cực trị; đồ thị có tiếp tuyến nằm ngang tại điểm uốn I.'
        : 'Hệ số a < 0 và Δ′ = 0 nên hàm số luôn nghịch biến trên ℝ, không có cực trị; đồ thị có tiếp tuyến nằm ngang tại điểm uốn I.';
  } else {
    shapeDescription =
      signA === 'positive'
        ? 'Hệ số a > 0 và Δ′ < 0 nên hàm số luôn đồng biến trên ℝ, không có cực trị (nét cuối đi lên).'
        : 'Hệ số a < 0 và Δ′ < 0 nên hàm số luôn nghịch biến trên ℝ, không có cực trị (nét cuối đi xuống).';
  }

  const numOx = xIntercepts.length;
  const hasTangentOx = xIntercepts.some((r) => r.multiplicity >= 2);
  let oxIntersectionDescription: string;
  if (numOx === 1) {
    oxIntersectionDescription = hasTangentOx
      ? 'Đồ thị cắt/tiếp xúc với trục hoành Ox tại đúng 1 điểm (nghiệm bội 3).'
      : 'Đồ thị cắt trục hoành Ox tại đúng 1 điểm phân biệt.';
  } else if (numOx === 2) {
    oxIntersectionDescription =
      'Đồ thị cắt trục hoành Ox tại 1 điểm và tiếp xúc với trục hoành tại 1 điểm cực trị (tổng cộng 2 giao điểm).';
  } else {
    oxIntersectionDescription = 'Đồ thị cắt trục hoành Ox tại 3 điểm phân biệt.';
  }

  const equationDiscussion: string[] = [];
  if (minPoint && maxPoint) {
    const yMinTex = minPoint.yShortLatex;
    const yMaxTex = maxPoint.yShortLatex;
    equationDiscussion.push(
      `Với $m < ${yMinTex}$ hoặc $m > ${yMaxTex}$: phương trình $f(x) = m$ có 1 nghiệm thực.`,
      `Với $m = ${yMinTex}$ hoặc $m = ${yMaxTex}$: phương trình $f(x) = m$ có 2 nghiệm thực phân biệt (1 nghiệm kép tại cực trị).`,
      `Với $${yMinTex} < m < ${yMaxTex}$: phương trình $f(x) = m$ có 3 nghiệm thực phân biệt.`,
    );
  } else {
    equationDiscussion.push(
      'Vì hàm số đơn điệu trên toàn bộ $\\mathbb{R}$ nên với mọi $m \\in \\mathbb{R}$, phương trình $f(x) = m$ luôn có đúng 1 nghiệm thực duy nhất.',
    );
  }

  const defaultViewport = computeCubicViewport(
    coeffs,
    inflectionXNumeric,
    inflectionYNumeric,
    critical1,
    critical2,
    valueTable,
  );

  return {
    coeffs,
    formulaLatex,
    derivativeLatex,
    secondDerivativeLatex,
    signA,
    deltaPrime,
    deltaPrimeLatex,
    deltaPrimeExprLatex,
    caseType,
    critical1,
    critical2,
    maxPoint,
    minPoint,
    doubleRootX,
    doubleRootY,
    increasingIntervals,
    decreasingIntervals,
    limNegInfLatex,
    limPosInfLatex,
    inflectionX,
    inflectionY,
    inflectionXLatex,
    inflectionYLatex,
    inflectionXNumeric,
    inflectionYNumeric,
    extremaLine,
    inflectionTangent,
    yIntercept,
    xIntercepts,
    valueTable,
    shapeDescription,
    oxIntersectionDescription,
    equationDiscussion,
    defaultViewport,
  };
}

// ---------------------------------------------------------------------------
// Canonical SGK Toán 12 Presets
// ---------------------------------------------------------------------------

export const CUBIC_PRESETS: readonly CubicPreset[] = [
  {
    id: 'sgk-a-pos-2ct',
    label: 'a > 0, 2 cực trị',
    hint: 'y = x³ − 3x² + 2',
    expression: 'x^3 - 3x^2 + 2',
    coeffs: { a: '1', b: '-3', c: '0', d: '2' },
  },
  {
    id: 'sgk-a-neg-2ct',
    label: 'a < 0, 2 cực trị',
    hint: 'y = −x³ + 3x − 1',
    expression: '-x^3 + 3x - 1',
    coeffs: { a: '-1', b: '0', c: '3', d: '-1' },
  },
  {
    id: 'sgk-phan-so',
    label: 'Hệ số phân số',
    hint: 'y = 1/3 x³ − x² − 3x + 5/3',
    expression: '1/3 x^3 - x^2 - 3x + 5/3',
    coeffs: { a: '1/3', b: '-1', c: '-3', d: '5/3' },
  },
  {
    id: 'sgk-a-pos-kep',
    label: 'a > 0, Δ′ = 0',
    hint: 'y = x³ − 3x² + 3x − 1',
    expression: 'x^3 - 3x^2 + 3x - 1',
    coeffs: { a: '1', b: '-3', c: '3', d: '-1' },
  },
  {
    id: 'sgk-a-pos-vn',
    label: 'a > 0, Δ′ < 0',
    hint: 'y = x³ + 3x − 2',
    expression: 'x^3 + 3x - 2',
    coeffs: { a: '1', b: '0', c: '3', d: '-2' },
  },
  {
    id: 'sgk-a-neg-noct',
    label: 'a < 0, Δ′ = 0',
    hint: 'y = −x³ − 3x² − 3x + 1',
    expression: '-x^3 - 3x^2 - 3x + 1',
    coeffs: { a: '-1', b: '-3', c: '-3', d: '1' },
  },
];
