import {
  ONE_F,
  ZERO_F,
  absF,
  addF,
  addQ,
  divF,
  formatPolynomialLatex,
  formatViDecimalLatex,
  frac,
  fracToLatex,
  isNegF,
  isPosF,
  isZeroF,
  mulF,
  mulQ,
  negF,
  parseSingleNumberToken,
  preprocessCubicInput,
  quadDisplayLatex,
  quadFromFrac,
  quadFromSqrtOfFrac,
  quadIsIrrational,
  quadToLatex,
  quadToNumeric,
  subF,
  tokenizePoly,
  toNumberF,
  type CubicViewport,
  type Frac,
  type QuadNum,
} from './cubicSurvey.js';

export interface ObliqueRationalCoefficients {
  readonly a: Frac;
  readonly b: Frac;
  readonly c: Frac;
  readonly p: Frac;
  readonly q: Frac;
}

export interface ObliqueExtremum {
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

export interface ObliqueRootInfo {
  readonly xNumeric: number;
  readonly xExact: QuadNum;
  readonly xLatex: string;
  readonly xShortLatex: string;
  readonly multiplicity: 1 | 2;
}

export interface ObliqueTablePoint {
  readonly xNumeric: number;
  readonly yNumeric: number;
  readonly xLatex: string;
  readonly yLatex: string;
  readonly role: 'CĐ' | 'CT' | '';
}

export interface ObliquePreset {
  readonly id: string;
  readonly label: string;
  readonly hint: string;
  readonly expression: string;
  readonly coeffs: { a: string; b: string; c: string; p: string; q: string };
}

export interface ObliqueRationalSurveyResult {
  readonly coeffs: ObliqueRationalCoefficients;
  readonly formulaLatex: string;
  /** Dạng tách phần nguyên: mx + n + r/(px+q) */
  readonly separatedLatex: string;
  readonly m: Frac;
  readonly n: Frac;
  readonly r: Frac;
  readonly k: Frac; // k = r / p
  readonly obliqueAsymptoteLatex: string;
  readonly x0: Frac;
  readonly y0: Frac;
  readonly x0Latex: string;
  readonly y0Latex: string;
  readonly x0Numeric: number;
  readonly y0Numeric: number;
  readonly domainLatex: string;
  readonly signM: 'positive' | 'negative';
  readonly derivativeLatex: string;
  readonly derivativeNumLatex: string;
  readonly caseType: 'two_extrema' | 'no_extrema';
  /** Cực trị theo thứ tự x1 < x0 < x2 (chỉ khi có 2 cực trị) */
  readonly critical1: ObliqueExtremum | null;
  readonly critical2: ObliqueExtremum | null;
  readonly maxPoint: ObliqueExtremum | null;
  readonly minPoint: ObliqueExtremum | null;
  readonly increasingIntervals: readonly string[];
  readonly decreasingIntervals: readonly string[];
  readonly limNegInfLatex: string;
  readonly limPosInfLatex: string;
  readonly limLeftLatex: string;
  readonly limRightLatex: string;
  readonly yIntercept: { yLatex: string; yNumeric: number } | null;
  readonly xIntercepts: readonly ObliqueRootInfo[];
  readonly valueTable: readonly ObliqueTablePoint[];
  readonly extremaLineLatex: string | null;
  readonly shapeDescription: string;
  readonly oxIntersectionDescription: string;
  readonly equationDiscussion: readonly string[];
  readonly rangeRemark: string;
  readonly defaultViewport: CubicViewport;
}

// ---------------------------------------------------------------------------
// Đa thức & phân thức hữu tỉ trên Q (không dùng eval)
// ---------------------------------------------------------------------------

type P = Frac[];
interface R {
  n: P;
  d: P;
}

function trim(p: P): P {
  const out = [...p];
  while (out.length > 0 && isZeroF(out[out.length - 1]!)) out.pop();
  return out;
}

const pDeg = (p: P) => p.length - 1;

function pAdd(u: P, v: P): P {
  const out: P = [];
  for (let i = 0; i < Math.max(u.length, v.length); i += 1) {
    out.push(addF(u[i] ?? ZERO_F, v[i] ?? ZERO_F));
  }
  return trim(out);
}

function pNeg(u: P): P {
  return u.map((f) => negF(f));
}

function pMul(u: P, v: P): P {
  if (u.length === 0 || v.length === 0) return [];
  if (u.length + v.length - 2 > 8) {
    throw new Error('Biểu thức quá phức tạp. Công cụ chỉ khảo sát hàm phân thức bậc 2 / bậc 1.');
  }
  const out: P = Array.from({ length: u.length + v.length - 1 }, () => ZERO_F);
  for (let i = 0; i < u.length; i += 1) {
    for (let j = 0; j < v.length; j += 1) {
      out[i + j] = addF(out[i + j]!, mulF(u[i]!, v[j]!));
    }
  }
  return trim(out);
}

function pDivMod(u: P, v: P): { q: P; r: P } {
  let r = [...u];
  const q: P = Array.from({ length: Math.max(u.length - v.length + 1, 0) }, () => ZERO_F);
  const lead = v[v.length - 1]!;
  while (r.length >= v.length && r.length > 0) {
    const shift = r.length - v.length;
    const coef = divF(r[r.length - 1]!, lead);
    q[shift] = coef;
    const sub: P = Array.from({ length: shift }, () => ZERO_F).concat(v.map((f) => mulF(f, coef)));
    r = trim(pAdd(r, pNeg(sub)));
  }
  return { q: trim(q), r };
}

function pGcd(u: P, v: P): P {
  let a = u;
  let b = v;
  while (b.length > 0) {
    const { r } = pDivMod(a, b);
    a = b;
    b = r;
  }
  if (a.length === 0) return [ONE_F];
  const lead = a[a.length - 1]!;
  return a.map((f) => divF(f, lead));
}

function rNorm(r: R): R {
  const n = trim(r.n);
  const d = trim(r.d);
  if (d.length === 0) throw new Error('Mẫu số bằng 0.');
  if (n.length === 0) return { n: [], d: [ONE_F] };
  const g = pGcd(n, d);
  if (pDeg(g) >= 1) {
    return { n: pDivMod(n, g).q, d: pDivMod(d, g).q };
  }
  return { n, d };
}

const rConst = (f: Frac): R => ({ n: trim([f]), d: [ONE_F] });
const rX = (): R => ({ n: [ZERO_F, ONE_F], d: [ONE_F] });
const rAdd = (u: R, v: R): R =>
  rNorm({ n: pAdd(pMul(u.n, v.d), pMul(v.n, u.d)), d: pMul(u.d, v.d) });
const rNeg = (u: R): R => ({ n: pNeg(u.n), d: u.d });
const rMul = (u: R, v: R): R => rNorm({ n: pMul(u.n, v.n), d: pMul(u.d, v.d) });
function rInv(u: R): R {
  if (u.n.length === 0) throw new Error('Phép chia cho 0 không hợp lệ.');
  return rNorm({ n: u.d, d: u.n });
}

function rConstValue(u: R): Frac | null {
  if (pDeg(u.d) > 0 || pDeg(u.n) > 0) return null;
  return divF(u.n[0] ?? ZERO_F, u.d[0]!);
}

function gcdB(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    [x, y] = [y, x % y];
  }
  return x === 0n ? 1n : x;
}

function lcmB(a: bigint, b: bigint): bigint {
  return (a / gcdB(a, b)) * b;
}

function scaleToIntegers(co: ObliqueRationalCoefficients): ObliqueRationalCoefficients {
  const list = [co.a, co.b, co.c, co.p, co.q];
  const L = list.reduce((acc, f) => lcmB(acc, f.d), 1n);
  const ints = list.map((f) => f.n * (L / f.d));
  const g = ints.reduce((acc, v) => gcdB(acc, v), 0n) || 1n;
  // Normalize sign so denominator leading coeff p > 0 when p < 0? Keep p's sign if user typed it, or keep original sign
  const [a, b, c, p, q] = ints.map((v) => frac(v / g, 1n)) as [Frac, Frac, Frac, Frac, Frac];
  return { a, b, c, p, q };
}

export type ParseObliqueResult =
  | { ok: true; coeffs: ObliqueRationalCoefficients }
  | { ok: false; error: string };

export function parseObliqueExpression(raw: string): ParseObliqueResult {
  try {
    const cleaned = preprocessCubicInput(raw);
    if (!cleaned) {
      return {
        ok: false,
        error: 'Vui lòng nhập hàm phân thức bậc 2 / bậc 1 (ví dụ: (x^2 - 2x + 2)/(x - 1)).',
      };
    }
    const tokens = tokenizePoly(cleaned);
    let pos = 0;
    const peek = () => tokens[pos];
    const consume = () => tokens[pos++]!;
    const isOp = (v: string) => peek()?.kind === 'op' && peek()!.value === v;

    const parseAddSub = (): R => {
      let left = parseMulDiv();
      while (isOp('+') || isOp('-')) {
        const op = consume().value;
        const right = parseMulDiv();
        left = rAdd(left, op === '+' ? right : rNeg(right));
      }
      return left;
    };
    const parseMulDiv = (): R => {
      let left = parseUnary();
      while (isOp('*') || isOp('/')) {
        const op = consume().value;
        const right = parseUnary();
        left = op === '*' ? rMul(left, right) : rMul(left, rInv(right));
      }
      return left;
    };
    const parseUnary = (): R => {
      if (isOp('+')) {
        consume();
        return parseUnary();
      }
      if (isOp('-')) {
        consume();
        return rNeg(parseUnary());
      }
      return parsePower();
    };
    const parsePower = (): R => {
      const base = parsePrimary();
      if (isOp('^')) {
        consume();
        const e = rConstValue(parseUnary());
        if (!e || e.d !== 1n || e.n > 6n || e.n < -6n) {
          throw new Error('Số mũ phải là số nguyên nhỏ (không chứa biến x).');
        }
        const k = Number(e.n < 0n ? -e.n : e.n);
        let res = rConst(ONE_F);
        for (let i = 0; i < k; i += 1) res = rMul(res, base);
        return e.n < 0n ? rInv(res) : res;
      }
      return base;
    };
    const parsePrimary = (): R => {
      const tok = peek();
      if (!tok) throw new Error('Biểu thức chưa hoàn chỉnh. Vui lòng kiểm tra lại.');
      if (tok.kind === 'num') {
        consume();
        const f = parseSingleNumberToken(tok.value);
        if (!f) throw new Error(`Số không hợp lệ: "${tok.value}".`);
        return rConst(f);
      }
      if (tok.kind === 'x') {
        consume();
        return rX();
      }
      if (tok.kind === 'lparen') {
        consume();
        const inner = parseAddSub();
        if (peek()?.kind !== 'rparen') throw new Error('Thiếu dấu ngoặc đóng ")".');
        consume();
        return inner;
      }
      throw new Error(`Không thể hiểu token "${tok.value}".`);
    };

    const res = rNorm(parseAddSub());
    if (pos < tokens.length) {
      throw new Error(`Dư ký tự "${tokens[pos]!.value}" ở cuối biểu thức.`);
    }
    if (pDeg(res.d) === 0) {
      return {
        ok: false,
        error:
          'Tử số chia hết cho mẫu số (hoặc mẫu không chứa x) — đây là hàm đa thức, không phải phân thức bậc 2 / bậc 1.',
      };
    }
    if (pDeg(res.d) !== 1 || pDeg(res.n) !== 2) {
      return {
        ok: false,
        error:
          'Chỉ hỗ trợ hàm phân thức bậc 2 trên bậc 1 dạng y = (ax² + bx + c)/(px + q) với a ≠ 0, p ≠ 0 và tử không chia hết cho mẫu.',
      };
    }

    const co = scaleToIntegers({
      a: res.n[2]!,
      b: res.n[1] ?? ZERO_F,
      c: res.n[0] ?? ZERO_F,
      p: res.d[1]!,
      q: res.d[0] ?? ZERO_F,
    });
    return { ok: true, coeffs: co };
  } catch (err: unknown) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Không thể phân tích biểu thức.',
    };
  }
}

function polyPlain(terms: ReadonlyArray<{ c: Frac; deg: number }>): string {
  const parts: string[] = [];
  for (const { c, deg } of terms) {
    if (isZeroF(c)) continue;
    const neg = isNegF(c);
    const ab = absF(c);
    const one = ab.n === 1n && ab.d === 1n;
    const cs = ab.d === 1n ? ab.n.toString() : `${ab.n.toString()}/${ab.d.toString()}`;
    let term: string;
    if (deg === 0) term = cs;
    else if (deg === 1) term = one ? 'x' : `${cs}x`;
    else term = one ? `x^${deg}` : `${cs}x^${deg}`;
    parts.push(parts.length === 0 ? (neg ? `-${term}` : term) : neg ? ` - ${term}` : ` + ${term}`);
  }
  return parts.length > 0 ? parts.join('') : '0';
}

export function obliqueCoeffsToPlain(co: ObliqueRationalCoefficients): string {
  const num = polyPlain([
    { c: co.a, deg: 2 },
    { c: co.b, deg: 1 },
    { c: co.c, deg: 0 },
  ]);
  const den = polyPlain([
    { c: co.p, deg: 1 },
    { c: co.q, deg: 0 },
  ]);
  return `(${num})/(${den})`;
}

export function evalObliqueAtNumeric(co: ObliqueRationalCoefficients, x: number): number {
  const a = toNumberF(co.a);
  const b = toNumberF(co.b);
  const c = toNumberF(co.c);
  const p = toNumberF(co.p);
  const q = toNumberF(co.q);
  return ((a * x + b) * x + c) / (p * x + q);
}

export function computeRemainder(co: ObliqueRationalCoefficients): Frac {
  const x0 = divF(negF(co.q), co.p);
  return addF(mulF(addF(mulF(co.a, x0), co.b), x0), co.c);
}

// ---------------------------------------------------------------------------
// Viewport & lấy mẫu hai nhánh
// ---------------------------------------------------------------------------

export function computeObliqueViewport(
  x0: number,
  y0: number,
  m: number,
  crit1: ObliqueExtremum | null,
  crit2: ObliqueExtremum | null,
  xInts: readonly ObliqueRootInfo[],
  yInt: number | null,
): CubicViewport {
  const xs: number[] = [x0];
  const ys: number[] = [y0];

  if (crit1 && crit2) {
    const h = Math.abs(crit2.xNumeric - x0);
    xs.push(x0 - Math.max(2.6 * h, 3), x0 + Math.max(2.6 * h, 3));
    ys.push(crit1.yNumeric, crit2.yNumeric);
    const dy = Math.abs(crit2.yNumeric - crit1.yNumeric);
    ys.push(y0 - Math.max(1.4 * dy, 4), y0 + Math.max(1.4 * dy, 4));
  } else {
    xs.push(x0 - 4.5, x0 + 4.5);
    const halfY = Math.max(5, Math.min(12, Math.abs(m) * 4.5 + 3));
    ys.push(y0 - halfY, y0 + halfY);
  }

  for (const r of xInts) {
    if (Math.abs(r.xNumeric - x0) <= 8) xs.push(r.xNumeric);
  }
  if (yInt !== null && Math.abs(yInt - y0) <= 10) {
    xs.push(0);
    ys.push(yInt);
  }
  if (Math.abs(x0) <= 6) xs.push(0);
  if (Math.abs(y0) <= 8) ys.push(0);

  let xMin = Math.min(...xs);
  let xMax = Math.max(...xs);
  let yMin = Math.min(...ys);
  let yMax = Math.max(...ys);

  const xPad = Math.max(0.8, (xMax - xMin) * 0.08);
  const yPad = Math.max(1, (yMax - yMin) * 0.1);
  xMin -= xPad;
  xMax += xPad;
  yMin -= yPad;
  yMax += yPad;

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

  return {
    xMin: Math.floor(xMin * 2) / 2,
    xMax: Math.ceil(xMax * 2) / 2,
    yMin: Math.floor(yMin * 2) / 2,
    yMax: Math.ceil(yMax * 2) / 2,
  };
}

export function sampleObliqueBranches(
  co: ObliqueRationalCoefficients,
  vp: CubicViewport,
  samples = 340,
): Array<Array<{ x: number; y: number }>> {
  const x0 = toNumberF(divF(negF(co.q), co.p));
  const span = vp.yMax - vp.yMin;
  const lim = 20 * span;
  const mid = 0.5 * (vp.yMax + vp.yMin);
  const branches: Array<Array<{ x: number; y: number }>> = [];

  const build = (sign: 1 | -1, maxOffset: number) => {
    const pts: Array<{ x: number; y: number }> = [];
    for (let i = 1; i <= samples; i += 1) {
      const u = i / samples;
      const off = Math.max(maxOffset * u * u * u, 1e-6);
      const x = x0 + sign * off;
      const y = evalObliqueAtNumeric(co, x);
      if (Number.isFinite(y) && Math.abs(y - mid) <= lim) {
        pts.push({ x, y });
      }
    }
    if (pts.length > 1) branches.push(sign === -1 ? pts.reverse() : pts);
  };

  if (x0 > vp.xMin) build(-1, x0 - vp.xMin);
  if (x0 < vp.xMax) build(1, vp.xMax - x0);
  return branches;
}

// ---------------------------------------------------------------------------
// Phân tích chính
// ---------------------------------------------------------------------------

const MINUS_ONE = frac(-1n);
const negQ = (v: QuadNum): QuadNum => mulQ(quadFromFrac(MINUS_ONE), v);

function solveNumeratorRoots(a: Frac, b: Frac, c: Frac): ObliqueRootInfo[] {
  const disc = subF(mulF(b, b), mulF(frac(4n), mulF(a, c)));
  if (isNegF(disc)) return [];
  const twoA = mulF(frac(2n), a);
  const center = quadFromFrac(divF(negF(b), twoA));
  if (isZeroF(disc)) {
    const num = quadToNumeric(center);
    return [
      {
        xNumeric: Math.abs(num) < 1e-12 ? 0 : num,
        xExact: center,
        xLatex: quadDisplayLatex(center, true),
        xShortLatex: quadToLatex(center),
        multiplicity: 2,
      },
    ];
  }
  const half = mulQ(quadFromSqrtOfFrac(disc), quadFromFrac(divF(ONE_F, twoA)));
  const r1 = addQ(center, negQ(half));
  const r2 = addQ(center, half);
  const pair = [r1, r2].sort((u, v) => quadToNumeric(u) - quadToNumeric(v));
  return pair.map((r) => {
    const num = quadToNumeric(r);
    return {
      xNumeric: Math.abs(num) < 1e-12 ? 0 : num,
      xExact: r,
      xLatex: quadDisplayLatex(r, true),
      xShortLatex: quadToLatex(r),
      multiplicity: 1 as const,
    };
  });
}

function makeExtremum(kind: 'CD' | 'CT', x: QuadNum, y: QuadNum): ObliqueExtremum {
  const xn = quadToNumeric(x);
  const yn = quadToNumeric(y);
  return {
    kind,
    x,
    y,
    xNumeric: Math.abs(xn) < 1e-12 ? 0 : xn,
    yNumeric: Math.abs(yn) < 1e-12 ? 0 : yn,
    xLatex: quadDisplayLatex(x, true),
    yLatex: quadDisplayLatex(y, true),
    xShortLatex: quadToLatex(x),
    yShortLatex: quadToLatex(y),
  };
}

export function analyzeObliqueRationalFunction(
  co: ObliqueRationalCoefficients,
): ObliqueRationalSurveyResult {
  const { a, b, c, p, q } = co;
  if (isZeroF(a)) throw new Error('Hệ số a phải khác 0.');
  if (isZeroF(p)) throw new Error('Hệ số p phải khác 0.');

  const x0 = divF(negF(q), p);
  const m = divF(a, p);
  const n = divF(subF(mulF(b, p), mulF(a, q)), mulF(p, p));
  const r = subF(c, mulF(n, q));
  if (isZeroF(r)) {
    throw new Error('Tử số chia hết cho mẫu số — không phải hàm phân thức bậc 2 / bậc 1.');
  }

  const k = divF(r, p);
  const y0 = addF(mulF(m, x0), n);

  const numTex = formatPolynomialLatex([
    { coeff: a, power: 2 },
    { coeff: b, power: 1 },
    { coeff: c, power: 0 },
  ]);
  const denTex = formatPolynomialLatex([
    { coeff: p, power: 1 },
    { coeff: q, power: 0 },
  ]);
  const formulaLatex = `\\frac{${numTex}}{${denTex}}`;

  const obliqueAsymptoteLatex = formatPolynomialLatex([
    { coeff: m, power: 1 },
    { coeff: n, power: 0 },
  ]);
  const rSign = isNegF(r) ? ' - ' : ' + ';
  const separatedLatex = `${obliqueAsymptoteLatex}${rSign}\\frac{${fracToLatex(absF(r))}}{${denTex}}`;

  const x0Latex = fracToLatex(x0);
  const y0Latex = fracToLatex(y0);
  const x0Numeric = toNumberF(x0);
  const y0Numeric = toNumberF(y0);
  const domainLatex = `\\mathbb{R} \\setminus \\left\\{${x0Latex}\\right\\}`;

  const signM: 'positive' | 'negative' = isPosF(m) ? 'positive' : 'negative';
  const mPos = signM === 'positive';

  // y' = (a*p*x^2 + 2*a*q*x + (b*q - c*p)) / (p*x + q)^2
  const dA = mulF(a, p);
  const dB = mulF(frac(2n), mulF(a, q));
  const dC = subF(mulF(b, q), mulF(c, p));
  const derivativeNumLatex = formatPolynomialLatex([
    { coeff: dA, power: 2 },
    { coeff: dB, power: 1 },
    { coeff: dC, power: 0 },
  ]);
  const derivativeLatex = `\\frac{${derivativeNumLatex}}{\\left(${denTex}\\right)^2}`;

  const limNegInfLatex = mPos ? '-\\infty' : '+\\infty';
  const limPosInfLatex = mPos ? '+\\infty' : '-\\infty';
  const kPos = isPosF(k);
  const limLeftLatex = kPos ? '-\\infty' : '+\\infty';
  const limRightLatex = kPos ? '+\\infty' : '-\\infty';

  const ratio = divF(k, m);
  let caseType: 'two_extrema' | 'no_extrema';
  let critical1: ObliqueExtremum | null = null;
  let critical2: ObliqueExtremum | null = null;
  let maxPoint: ObliqueExtremum | null = null;
  let minPoint: ObliqueExtremum | null = null;
  let increasingIntervals: string[];
  let decreasingIntervals: string[];
  let extremaLineLatex: string | null = null;
  let hQuad: QuadNum | null = null;

  if (isPosF(ratio)) {
    caseType = 'two_extrema';
    hQuad = quadFromSqrtOfFrac(ratio);
    const x1 = addQ(quadFromFrac(x0), negQ(hQuad));
    const x2 = addQ(quadFromFrac(x0), hQuad);
    const twoMH = mulQ(quadFromFrac(mulF(frac(2n), m)), hQuad);
    const y1 = addQ(quadFromFrac(y0), negQ(twoMH));
    const y2 = addQ(quadFromFrac(y0), twoMH);

    if (mPos) {
      critical1 = makeExtremum('CD', x1, y1);
      critical2 = makeExtremum('CT', x2, y2);
      maxPoint = critical1;
      minPoint = critical2;
      increasingIntervals = [
        `(-\\infty; ${critical1.xShortLatex})`,
        `(${critical2.xShortLatex}; +\\infty)`,
      ];
      decreasingIntervals = [
        `(${critical1.xShortLatex}; ${x0Latex})`,
        `(${x0Latex}; ${critical2.xShortLatex})`,
      ];
    } else {
      critical1 = makeExtremum('CT', x1, y1);
      critical2 = makeExtremum('CD', x2, y2);
      minPoint = critical1;
      maxPoint = critical2;
      increasingIntervals = [
        `(${critical1.xShortLatex}; ${x0Latex})`,
        `(${x0Latex}; ${critical2.xShortLatex})`,
      ];
      decreasingIntervals = [
        `(-\\infty; ${critical1.xShortLatex})`,
        `(${critical2.xShortLatex}; +\\infty)`,
      ];
    }

    // Đường thẳng qua 2 cực trị: y = (2ax + b)/p
    extremaLineLatex = formatPolynomialLatex([
      { coeff: divF(mulF(frac(2n), a), p), power: 1 },
      { coeff: divF(b, p), power: 0 },
    ]);
  } else {
    caseType = 'no_extrema';
    const both = [`(-\\infty; ${x0Latex})`, `(${x0Latex}; +\\infty)`];
    increasingIntervals = mPos ? both : [];
    decreasingIntervals = mPos ? [] : both;
  }

  // Giao điểm trục tọa độ
  const yIntercept = isZeroF(q)
    ? null
    : (() => {
        const y = divF(c, q);
        return { yLatex: fracToLatex(y), yNumeric: toNumberF(y) };
      })();
  const xIntercepts = solveNumeratorRoots(a, b, c);

  // Bảng giá trị (6 điểm đối xứng qua I)
  const evalAtFrac = (x: Frac): Frac =>
    divF(addF(mulF(addF(mulF(a, x), b), x), c), addF(mulF(p, x), q));

  const valueTable: ObliqueTablePoint[] = [];
  if (caseType === 'two_extrema' && critical1 && critical2 && hQuad) {
    if (!quadIsIrrational(hQuad)) {
      const hF = hQuad.p;
      const offsets: Array<{ mult: Frac; role: 'CĐ' | 'CT' | '' }> = [
        { mult: frac(-2n), role: '' },
        { mult: frac(-1n), role: critical1.kind === 'CD' ? 'CĐ' : 'CT' },
        { mult: frac(-1n, 2n), role: '' },
        { mult: frac(1n, 2n), role: '' },
        { mult: frac(1n), role: critical2.kind === 'CD' ? 'CĐ' : 'CT' },
        { mult: frac(2n), role: '' },
      ];
      for (const item of offsets) {
        const xv = addF(x0, mulF(item.mult, hF));
        const yv = evalAtFrac(xv);
        valueTable.push({
          xNumeric: toNumberF(xv),
          yNumeric: toNumberF(yv),
          xLatex: fracToLatex(xv),
          yLatex: fracToLatex(yv),
          role: item.role,
        });
      }
    } else {
      const hNum = quadToNumeric(hQuad);
      const pts: ObliqueTablePoint[] = [
        {
          xNumeric: x0Numeric - 2 * hNum,
          yNumeric: evalObliqueAtNumeric(co, x0Numeric - 2 * hNum),
          xLatex: `\\approx ${formatViDecimalLatex(x0Numeric - 2 * hNum, 2)}`,
          yLatex: `\\approx ${formatViDecimalLatex(evalObliqueAtNumeric(co, x0Numeric - 2 * hNum), 2)}`,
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
          xNumeric: x0Numeric - 0.5 * hNum,
          yNumeric: evalObliqueAtNumeric(co, x0Numeric - 0.5 * hNum),
          xLatex: `\\approx ${formatViDecimalLatex(x0Numeric - 0.5 * hNum, 2)}`,
          yLatex: `\\approx ${formatViDecimalLatex(evalObliqueAtNumeric(co, x0Numeric - 0.5 * hNum), 2)}`,
          role: '',
        },
        {
          xNumeric: x0Numeric + 0.5 * hNum,
          yNumeric: evalObliqueAtNumeric(co, x0Numeric + 0.5 * hNum),
          xLatex: `\\approx ${formatViDecimalLatex(x0Numeric + 0.5 * hNum, 2)}`,
          yLatex: `\\approx ${formatViDecimalLatex(evalObliqueAtNumeric(co, x0Numeric + 0.5 * hNum), 2)}`,
          role: '',
        },
        {
          xNumeric: critical2.xNumeric,
          yNumeric: critical2.yNumeric,
          xLatex: critical2.xShortLatex,
          yLatex: critical2.yShortLatex,
          role: critical2.kind === 'CD' ? 'CĐ' : 'CT',
        },
        {
          xNumeric: x0Numeric + 2 * hNum,
          yNumeric: evalObliqueAtNumeric(co, x0Numeric + 2 * hNum),
          xLatex: `\\approx ${formatViDecimalLatex(x0Numeric + 2 * hNum, 2)}`,
          yLatex: `\\approx ${formatViDecimalLatex(evalObliqueAtNumeric(co, x0Numeric + 2 * hNum), 2)}`,
          role: '',
        },
      ];
      valueTable.push(...pts);
    }
  } else {
    for (const off of [-3, -2, -1, 1, 2, 3]) {
      const xv = addF(x0, frac(off));
      const yv = evalAtFrac(xv);
      valueTable.push({
        xNumeric: toNumberF(xv),
        yNumeric: toNumberF(yv),
        xLatex: fracToLatex(xv),
        yLatex: fracToLatex(yv),
        role: '',
      });
    }
  }

  // Nhận xét
  let shapeDescription: string;
  if (caseType === 'two_extrema') {
    shapeDescription = mPos
      ? 'Đồ thị gồm hai nhánh phân tách bởi tiệm cận đứng, có tiệm cận xiên đi lên (hệ số góc dương) và có 2 điểm cực trị (đáng chú ý: y_CĐ < y_CT).'
      : 'Đồ thị gồm hai nhánh phân tách bởi tiệm cận đứng, có tiệm cận xiên đi xuống (hệ số góc âm) và có 2 điểm cực trị (đáng chú ý: y_CĐ < y_CT).';
  } else {
    shapeDescription = mPos
      ? 'Đồ thị gồm hai nhánh đồng biến trên từng khoảng xác định, không có cực trị, có tiệm cận đứng và tiệm cận xiên đi lên.'
      : 'Đồ thị gồm hai nhánh nghịch biến trên từng khoảng xác định, không có cực trị, có tiệm cận đứng và tiệm cận xiên đi xuống.';
  }

  let oxIntersectionDescription: string;
  if (xIntercepts.length === 0) {
    oxIntersectionDescription = 'Đồ thị không cắt trục hoành Ox.';
  } else if (xIntercepts.length === 1) {
    oxIntersectionDescription =
      'Đồ thị tiếp xúc với trục hoành Ox tại đúng 1 điểm (tử số có nghiệm kép).';
  } else {
    oxIntersectionDescription = 'Đồ thị cắt trục hoành Ox tại 2 điểm phân biệt.';
  }

  let equationDiscussion: string[];
  let rangeRemark: string;
  if (maxPoint && minPoint) {
    // Lưu ý: luôn có y_CĐ < y_CT với hàm phân thức b2/b1 có 2 cực trị
    const yCD = maxPoint.yShortLatex;
    const yCT = minPoint.yShortLatex;
    equationDiscussion = [
      `Với $m < ${yCD}$ hoặc $m > ${yCT}$: phương trình $f(x) = m$ có 2 nghiệm phân biệt.`,
      `Với $m = ${yCD}$ hoặc $m = ${yCT}$: phương trình $f(x) = m$ có đúng 1 nghiệm (tiếp xúc tại điểm cực trị).`,
      `Với $${yCD} < m < ${yCT}$: phương trình $f(x) = m$ vô nghiệm.`,
    ];
    rangeRemark = `Tập giá trị $T = (-\\infty; ${yCD}] \\cup [${yCT}; +\\infty)$; hàm số không có giá trị lớn nhất và nhỏ nhất trên tập xác định.`;
  } else {
    equationDiscussion = [
      'Vì hàm số đơn điệu trên từng khoảng xác định và vét hết $\\mathbb{R}$ trên cả hai nhánh nên với mọi $m \\in \\mathbb{R}$, phương trình $f(x) = m$ luôn có 2 nghiệm phân biệt.',
    ];
    rangeRemark =
      'Tập giá trị $T = \\mathbb{R}$; hàm số không có cực trị, không có giá trị lớn nhất và nhỏ nhất.';
  }

  const defaultViewport = computeObliqueViewport(
    x0Numeric,
    y0Numeric,
    toNumberF(m),
    critical1,
    critical2,
    xIntercepts,
    yIntercept?.yNumeric ?? null,
  );

  return {
    coeffs: co,
    formulaLatex,
    separatedLatex,
    m,
    n,
    r,
    k,
    obliqueAsymptoteLatex,
    x0,
    y0,
    x0Latex,
    y0Latex,
    x0Numeric,
    y0Numeric,
    domainLatex,
    signM,
    derivativeLatex,
    derivativeNumLatex,
    caseType,
    critical1,
    critical2,
    maxPoint,
    minPoint,
    increasingIntervals,
    decreasingIntervals,
    limNegInfLatex,
    limPosInfLatex,
    limLeftLatex,
    limRightLatex,
    yIntercept,
    xIntercepts,
    valueTable,
    extremaLineLatex,
    shapeDescription,
    oxIntersectionDescription,
    equationDiscussion,
    rangeRemark,
    defaultViewport,
  };
}

export const OBLIQUE_PRESETS: readonly ObliquePreset[] = [
  {
    id: 'b2b1-2ct-pos',
    label: '2 cực trị (TCX lên)',
    hint: 'y = (x² − 2x + 2)/(x − 1)',
    expression: '(x^2 - 2x + 2)/(x - 1)',
    coeffs: { a: '1', b: '-2', c: '2', p: '1', q: '-1' },
  },
  {
    id: 'b2b1-2ct-neg',
    label: '2 cực trị (TCX xuống)',
    hint: 'y = (−x² + 2x − 2)/(x − 1)',
    expression: '(-x^2 + 2x - 2)/(x - 1)',
    coeffs: { a: '-1', b: '2', c: '-2', p: '1', q: '-1' },
  },
  {
    id: 'b2b1-noct-pos',
    label: 'Không cực trị (đồng biến)',
    hint: 'y = (x² + x − 1)/(x + 1)',
    expression: '(x^2 + x - 1)/(x + 1)',
    coeffs: { a: '1', b: '1', c: '-1', p: '1', q: '1' },
  },
  {
    id: 'b2b1-noct-neg',
    label: 'Không cực trị (nghịch biến)',
    hint: 'y = (−x² + x + 1)/(x − 1)',
    expression: '(-x^2 + x + 1)/(x - 1)',
    coeffs: { a: '-1', b: '1', c: '1', p: '1', q: '-1' },
  },
  {
    id: 'b2b1-co-nghiem-ox',
    label: 'Cắt Ox tại 2 điểm',
    hint: 'y = (x² − 3x + 2)/(x + 1)',
    expression: '(x^2 - 3x + 2)/(x + 1)',
    coeffs: { a: '1', b: '-3', c: '2', p: '1', q: '1' },
  },
  {
    id: 'b2b1-mau-2x',
    label: 'Mẫu 2x − 1',
    hint: 'y = (2x² − 3x + 2)/(2x − 1)',
    expression: '(2x^2 - 3x + 2)/(2x - 1)',
    coeffs: { a: '2', b: '-3', c: '2', p: '2', q: '-1' },
  },
];
