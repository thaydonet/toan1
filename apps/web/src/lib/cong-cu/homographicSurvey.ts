import {
  ONE_F,
  ZERO_F,
  absF,
  addF,
  divF,
  formatPolynomialLatex,
  frac,
  fracToLatex,
  isNegF,
  isPosF,
  isZeroF,
  mulF,
  negF,
  parseSingleNumberToken,
  preprocessCubicInput,
  subF,
  tokenizePoly,
  toNumberF,
  type CubicViewport,
  type Frac,
} from './cubicSurvey.js';

export interface HomographicCoefficients {
  readonly a: Frac;
  readonly b: Frac;
  readonly c: Frac;
  readonly d: Frac;
}

export interface HomographicTablePoint {
  readonly xNumeric: number;
  readonly yNumeric: number;
  readonly xLatex: string;
  readonly yLatex: string;
}

export interface HomographicPreset {
  readonly id: string;
  readonly label: string;
  readonly hint: string;
  readonly expression: string;
  readonly coeffs: { a: string; b: string; c: string; d: string };
}

export interface HomographicSurveyResult {
  readonly coeffs: HomographicCoefficients;
  readonly formulaLatex: string;
  readonly det: Frac;
  readonly detSign: 'positive' | 'negative';
  readonly detLatex: string;
  readonly derivativeLatex: string;
  readonly x0: Frac;
  readonly y0: Frac;
  readonly x0Latex: string;
  readonly y0Latex: string;
  readonly x0Numeric: number;
  readonly y0Numeric: number;
  readonly domainLatex: string;
  readonly increasingIntervals: readonly string[];
  readonly decreasingIntervals: readonly string[];
  /** lim x→x0⁻ và x→x0⁺ */
  readonly limLeftLatex: string;
  readonly limRightLatex: string;
  readonly yIntercept: { yLatex: string; yNumeric: number } | null;
  readonly xIntercept: { xLatex: string; xNumeric: number } | null;
  readonly valueTable: readonly HomographicTablePoint[];
  readonly shapeDescription: string;
  readonly quadrantDescription: string;
  readonly equationDiscussion: readonly string[];
  readonly rangeRemark: string;
  readonly axesRemark: string;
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
  if (u.length + v.length - 2 > 6) {
    throw new Error('Biểu thức quá phức tạp. Công cụ chỉ khảo sát hàm nhất biến (ax+b)/(cx+d).');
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

export type ParseHomographicResult =
  | { ok: true; coeffs: HomographicCoefficients }
  | { ok: false; error: string };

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

function scaleToIntegers(co: HomographicCoefficients): HomographicCoefficients {
  const list = [co.a, co.b, co.c, co.d];
  const L = list.reduce((acc, f) => lcmB(acc, f.d), 1n);
  const ints = list.map((f) => f.n * (L / f.d));
  const g = ints.reduce((acc, v) => gcdB(acc, v), 0n) || 1n;
  const [a, b, c, d] = ints.map((v) => frac(v / g, 1n)) as [Frac, Frac, Frac, Frac];
  return { a, b, c, d };
}

export function parseHomographicExpression(raw: string): ParseHomographicResult {
  try {
    const cleaned = preprocessCubicInput(raw);
    if (!cleaned) {
      return { ok: false, error: 'Vui lòng nhập hàm nhất biến (ví dụ: (2x - 1)/(x + 1)).' };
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
    if (res.n.length === 0) {
      return { ok: false, error: 'Hàm số bằng 0 — không phải hàm nhất biến.' };
    }
    if (pDeg(res.d) === 0) {
      return {
        ok: false,
        error:
          'Mẫu số không chứa x (sau khi rút gọn), đây không phải hàm nhất biến. Cần ad − bc ≠ 0 và c ≠ 0. Nhớ đặt tử và mẫu trong ngoặc: (2x - 1)/(x + 1).',
      };
    }
    if (pDeg(res.d) > 1 || pDeg(res.n) > 1) {
      return {
        ok: false,
        error:
          'Chỉ hỗ trợ hàm nhất biến: tử và mẫu đều là nhị thức bậc nhất (sau khi rút gọn). Nhớ đặt ngoặc: (ax + b)/(cx + d).',
      };
    }
    const co = scaleToIntegers({
      a: res.n[1] ?? ZERO_F,
      b: res.n[0] ?? ZERO_F,
      c: res.d[1]!,
      d: res.d[0] ?? ZERO_F,
    });
    return { ok: true, coeffs: co };
  } catch (err: unknown) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Không thể phân tích biểu thức.',
    };
  }
}

function linPlain(p: Frac, q: Frac): string {
  const parts: string[] = [];
  const push = (c: Frac, v: string) => {
    if (isZeroF(c)) return;
    const neg = isNegF(c);
    const ab = absF(c);
    const one = ab.n === 1n && ab.d === 1n;
    const cs = ab.d === 1n ? ab.n.toString() : `${ab.n.toString()}/${ab.d.toString()}`;
    const term = v === '' ? cs : one ? v : `${cs}${v}`;
    parts.push(parts.length === 0 ? (neg ? `-${term}` : term) : neg ? ` - ${term}` : ` + ${term}`);
  };
  push(p, 'x');
  push(q, '');
  return parts.length > 0 ? parts.join('') : '0';
}

export function homographicCoeffsToPlain(co: HomographicCoefficients): string {
  const num = linPlain(co.a, co.b);
  return isZeroF(co.a) ? `${num}/(${linPlain(co.c, co.d)})` : `(${num})/(${linPlain(co.c, co.d)})`;
}

export function evalHomographicAtNumeric(co: HomographicCoefficients, x: number): number {
  return (toNumberF(co.a) * x + toNumberF(co.b)) / (toNumberF(co.c) * x + toNumberF(co.d));
}

function wrapLatex(f: Frac): string {
  const s = fracToLatex(f);
  return isNegF(f) || f.d > 1n ? `\\left(${s}\\right)` : s;
}

// ---------------------------------------------------------------------------
// Viewport & lấy mẫu hai nhánh
// ---------------------------------------------------------------------------

export function computeHomographicViewport(
  x0: number,
  y0: number,
  k: number,
  xInt: number | null,
  yInt: number | null,
): CubicViewport {
  const w = Math.min(Math.max(3.5, 2.2 * Math.sqrt(Math.abs(k))), 40);
  const xs = [x0 - w, x0 + w];
  const ys = [y0 - w, y0 + w];
  if (xInt !== null && Math.abs(xInt - x0) <= 2.5 * w) xs.push(xInt);
  if (yInt !== null && Math.abs(yInt - y0) <= 2.5 * w) ys.push(yInt);
  if (Math.abs(x0) <= 2.5 * w) xs.push(0);
  if (Math.abs(y0) <= 2.5 * w) ys.push(0);
  const pad = (v: number) => Math.max(0.5, v * 0.06);
  let xMin = Math.min(...xs);
  let xMax = Math.max(...xs);
  let yMin = Math.min(...ys);
  let yMax = Math.max(...ys);
  xMin -= pad(xMax - xMin);
  xMax += pad(xMax - xMin);
  yMin -= pad(yMax - yMin);
  yMax += pad(yMax - yMin);
  return {
    xMin: Math.floor(xMin * 2) / 2,
    xMax: Math.ceil(xMax * 2) / 2,
    yMin: Math.floor(yMin * 2) / 2,
    yMax: Math.ceil(yMax * 2) / 2,
  };
}

export function sampleHomographicBranches(
  co: HomographicCoefficients,
  vp: CubicViewport,
  samples = 320,
): Array<Array<{ x: number; y: number }>> {
  const x0 = toNumberF(divF(negF(co.d), co.c));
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
      const y = evalHomographicAtNumeric(co, x);
      if (Number.isFinite(y) && Math.abs(y - mid) <= lim) pts.push({ x, y });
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

export function analyzeHomographicFunction(co: HomographicCoefficients): HomographicSurveyResult {
  const { a, b, c, d } = co;
  if (isZeroF(c)) throw new Error('Hệ số c phải khác 0.');
  const det = subF(mulF(a, d), mulF(b, c));
  if (isZeroF(det)) throw new Error('Cần ad − bc ≠ 0.');

  const detPos = isPosF(det);
  const num = formatPolynomialLatex([
    { coeff: a, power: 1 },
    { coeff: b, power: 0 },
  ]);
  const den = formatPolynomialLatex([
    { coeff: c, power: 1 },
    { coeff: d, power: 0 },
  ]);
  const formulaLatex = `\\frac{${num}}{${den}}`;
  const detLatex = `ad - bc = ${wrapLatex(a)} \\cdot ${wrapLatex(d)} - ${wrapLatex(b)} \\cdot ${wrapLatex(c)} = ${fracToLatex(det)}`;
  const derivativeLatex = `\\frac{${fracToLatex(det)}}{\\left(${den}\\right)^2}`;

  const x0 = divF(negF(d), c);
  const y0 = divF(a, c);
  const x0Latex = fracToLatex(x0);
  const y0Latex = fracToLatex(y0);
  const x0Numeric = toNumberF(x0);
  const y0Numeric = toNumberF(y0);

  const inc = [`(-\\infty; ${x0Latex})`, `(${x0Latex}; +\\infty)`];
  const increasingIntervals = detPos ? inc : [];
  const decreasingIntervals = detPos ? [] : inc;
  const limLeftLatex = detPos ? '+\\infty' : '-\\infty';
  const limRightLatex = detPos ? '-\\infty' : '+\\infty';

  const yIntercept = isZeroF(d)
    ? null
    : (() => {
        const y = divF(b, d);
        return { yLatex: fracToLatex(y), yNumeric: toNumberF(y) };
      })();
  const xIntercept = isZeroF(a)
    ? null
    : (() => {
        const x = divF(negF(b), a);
        return { xLatex: fracToLatex(x), xNumeric: toNumberF(x) };
      })();

  const evalAt = (x: Frac): Frac => divF(addF(mulF(a, x), b), addF(mulF(c, x), d));
  const valueTable: HomographicTablePoint[] = [-3, -2, -1, 1, 2, 3].map((m) => {
    const x = addF(x0, frac(m));
    const y = evalAt(x);
    return {
      xNumeric: toNumberF(x),
      yNumeric: toNumberF(y),
      xLatex: fracToLatex(x),
      yLatex: fracToLatex(y),
    };
  });

  const shapeDescription = detPos
    ? 'Vì ad − bc > 0 nên hàm số đồng biến trên từng khoảng xác định; đồ thị là đường hypebol gồm hai nhánh.'
    : 'Vì ad − bc < 0 nên hàm số nghịch biến trên từng khoảng xác định; đồ thị là đường hypebol gồm hai nhánh.';
  const quadrantDescription = detPos
    ? 'Nếu xem giao điểm I của hai tiệm cận là gốc tọa độ mới thì hai nhánh của hypebol nằm ở góc phần tư thứ II và thứ IV.'
    : 'Nếu xem giao điểm I của hai tiệm cận là gốc tọa độ mới thì hai nhánh của hypebol nằm ở góc phần tư thứ I và thứ III.';

  const mRoot = `\\frac{${formatPolynomialLatex([
    { coeff: negF(d), power: 1 },
    { coeff: b, power: 0 },
  ]).replace(/x/g, 'm')}}{${formatPolynomialLatex([
    { coeff: c, power: 1 },
    { coeff: negF(a), power: 0 },
  ]).replace(/x/g, 'm')}}`;
  const equationDiscussion = [
    `Với $m = ${y0Latex}$: phương trình $f(x) = m$ vô nghiệm (đường thẳng $y = m$ trùng tiệm cận ngang).`,
    `Với $m \\neq ${y0Latex}$: phương trình $f(x) = m$ có đúng 1 nghiệm $x = ${mRoot}$.`,
  ];
  const rangeRemark = `Tập giá trị $T = \\mathbb{R} \\setminus \\left\\{${y0Latex}\\right\\}$; hàm số không có cực trị, không có giá trị lớn nhất và nhỏ nhất.`;

  const line1 = formatPolynomialLatex([
    { coeff: ONE_F, power: 1 },
    { coeff: subF(y0, x0), power: 0 },
  ]);
  const line2 = formatPolynomialLatex([
    { coeff: frac(-1n), power: 1 },
    { coeff: addF(x0, y0), power: 0 },
  ]);
  const axesRemark = `Đồ thị nhận hai đường phân giác của các góc tạo bởi hai tiệm cận làm trục đối xứng: $y = ${line1}$ và $y = ${line2}$.`;

  const k = -toNumberF(det) / (toNumberF(c) * toNumberF(c));
  return {
    coeffs: co,
    formulaLatex,
    det,
    detSign: detPos ? 'positive' : 'negative',
    detLatex,
    derivativeLatex,
    x0,
    y0,
    x0Latex,
    y0Latex,
    x0Numeric,
    y0Numeric,
    domainLatex: `\\mathbb{R} \\setminus \\left\\{${x0Latex}\\right\\}`,
    increasingIntervals,
    decreasingIntervals,
    limLeftLatex,
    limRightLatex,
    yIntercept,
    xIntercept,
    valueTable,
    shapeDescription,
    quadrantDescription,
    equationDiscussion,
    rangeRemark,
    axesRemark,
    defaultViewport: computeHomographicViewport(
      x0Numeric,
      y0Numeric,
      k,
      xIntercept?.xNumeric ?? null,
      yIntercept?.yNumeric ?? null,
    ),
  };
}

export const HOMOGRAPHIC_PRESETS: readonly HomographicPreset[] = [
  {
    id: 'nb-dong-bien',
    label: 'ad − bc > 0',
    hint: 'y = (2x − 1)/(x + 1)',
    expression: '(2x - 1)/(x + 1)',
    coeffs: { a: '2', b: '-1', c: '1', d: '1' },
  },
  {
    id: 'nb-nghich-bien',
    label: 'ad − bc < 0',
    hint: 'y = (−x + 2)/(x − 1)',
    expression: '(-x + 2)/(x - 1)',
    coeffs: { a: '-1', b: '2', c: '1', d: '-1' },
  },
  {
    id: 'nb-dao-mau',
    label: 'Mẫu đảo thứ tự',
    hint: 'y = (3x + 1)/(−2x + 1)',
    expression: '(3x + 1)/(-2x + 1)',
    coeffs: { a: '3', b: '1', c: '-2', d: '1' },
  },
  {
    id: 'nb-qua-goc',
    label: 'Qua gốc O (b = 0)',
    hint: 'y = 2x/(x − 1)',
    expression: '(2x)/(x - 1)',
    coeffs: { a: '2', b: '0', c: '1', d: '-1' },
  },
  {
    id: 'nb-phan-so',
    label: 'Hệ số phân số',
    hint: 'y = (x/2 − 1)/(x + 1/2)',
    expression: '(1/2 x - 1)/(x + 1/2)',
    coeffs: { a: '1/2', b: '-1', c: '1', d: '1/2' },
  },
  {
    id: 'nb-a-zero',
    label: 'a = 0 (không cắt Ox)',
    hint: 'y = 3/(x − 1)',
    expression: '3/(x - 1)',
    coeffs: { a: '0', b: '3', c: '1', d: '-1' },
  },
];
