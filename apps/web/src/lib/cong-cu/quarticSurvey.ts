import {
  ONE_F,
  ZERO_F,
  absF,
  addF,
  addQ,
  cmpF,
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
  quadToLatex,
  quadToNumeric,
  subF,
  tokenizePoly,
  toNumberF,
  type CubicViewport,
  type Frac,
  type QuadNum,
} from './cubicSurvey.js';

export interface QuarticCoefficients {
  readonly a: Frac;
  readonly b: Frac;
  readonly c: Frac;
}

export interface QuarticExtremum {
  readonly kind: 'CD' | 'CT';
  readonly x: QuadNum;
  readonly y: Frac;
  readonly xNumeric: number;
  readonly yNumeric: number;
  readonly xLatex: string;
  readonly yLatex: string;
}

export interface QuarticRootInfo {
  readonly xNumeric: number;
  readonly xLatex: string;
  readonly xShortLatex: string;
  readonly multiplicity: 1 | 2 | 4;
  readonly isApprox: boolean;
}

export interface QuarticTablePoint {
  readonly xNumeric: number;
  readonly yNumeric: number;
  readonly xLatex: string;
  readonly yLatex: string;
  readonly role: 'CĐ' | 'CT' | '';
}

export interface QuarticPreset {
  readonly id: string;
  readonly label: string;
  readonly hint: string;
  readonly expression: string;
  readonly coeffs: { a: string; b: string; c: string };
}

export interface QuarticSurveyResult {
  readonly coeffs: QuarticCoefficients;
  readonly formulaLatex: string;
  readonly derivativeLatex: string;
  readonly derivativeFactoredLatex: string;
  readonly signA: 'positive' | 'negative';
  readonly caseType: 'three_extrema' | 'one_extremum';
  /** Cực trị sắp xếp tăng dần theo x. */
  readonly extrema: readonly QuarticExtremum[];
  /** Nửa dương của nghiệm y' = 0 (chỉ khi 3 cực trị). */
  readonly sideXLatex: string | null;
  readonly increasingIntervals: readonly string[];
  readonly decreasingIntervals: readonly string[];
  readonly limitLatex: string;
  readonly yIntercept: { yLatex: string; yNumeric: number };
  readonly deltaLatex: string;
  readonly deltaSign: 'positive' | 'zero' | 'negative';
  readonly xIntercepts: readonly QuarticRootInfo[];
  readonly valueTable: readonly QuarticTablePoint[];
  readonly shapeDescription: string;
  readonly oxIntersectionDescription: string;
  readonly equationDiscussion: readonly string[];
  readonly triangleRemark: string | null;
  readonly rangeRemark: string;
  readonly defaultViewport: CubicViewport;
}

// ---------------------------------------------------------------------------
// Parser: đa thức bậc ≤ 4 trên Q (không dùng eval)
// ---------------------------------------------------------------------------

type QPoly = Frac[];

const DEGREE_ERROR = 'Biểu thức có bậc lớn hơn 4. Công cụ này chỉ khảo sát hàm số trùng phương.';

function qZero(): QPoly {
  return [ZERO_F, ZERO_F, ZERO_F, ZERO_F, ZERO_F];
}

function qConst(f: Frac): QPoly {
  const p = qZero();
  p[0] = f;
  return p;
}

function qX(): QPoly {
  const p = qZero();
  p[1] = ONE_F;
  return p;
}

function qDeg(p: QPoly): number {
  for (let i = 4; i >= 0; i -= 1) {
    if (!isZeroF(p[i]!)) return i;
  }
  return -1;
}

function qAdd(u: QPoly, v: QPoly): QPoly {
  return u.map((f, i) => addF(f, v[i]!));
}

function qSub(u: QPoly, v: QPoly): QPoly {
  return u.map((f, i) => subF(f, v[i]!));
}

function qNeg(u: QPoly): QPoly {
  return u.map((f) => negF(f));
}

function qMul(u: QPoly, v: QPoly): QPoly {
  const out = qZero();
  for (let i = 0; i <= 4; i += 1) {
    if (isZeroF(u[i]!)) continue;
    for (let j = 0; j <= 4; j += 1) {
      if (isZeroF(v[j]!)) continue;
      if (i + j > 4) throw new Error(DEGREE_ERROR);
      out[i + j] = addF(out[i + j]!, mulF(u[i]!, v[j]!));
    }
  }
  return out;
}

function qPow(base: QPoly, exp: number): QPoly {
  if (exp === 0) return qConst(ONE_F);
  const deg = qDeg(base);
  if (deg > 0 && deg * exp > 4) throw new Error(DEGREE_ERROR);
  let result = qConst(ONE_F);
  for (let i = 0; i < exp; i += 1) result = qMul(result, base);
  return result;
}

export type ParseQuarticResult =
  | { ok: true; coeffs: QuarticCoefficients }
  | { ok: false; error: string };

export function parseQuarticExpression(raw: string): ParseQuarticResult {
  try {
    const cleaned = preprocessCubicInput(raw);
    if (!cleaned) {
      return {
        ok: false,
        error: 'Vui lòng nhập hàm số trùng phương (ví dụ: x^4 - 2x^2 - 3).',
      };
    }
    const tokens = tokenizePoly(cleaned);
    let pos = 0;
    const peek = () => tokens[pos];
    const consume = () => tokens[pos++]!;
    const isOp = (v: string) => peek()?.kind === 'op' && peek()!.value === v;

    const parseAddSub = (): QPoly => {
      let left = parseMulDiv();
      while (isOp('+') || isOp('-')) {
        const op = consume().value;
        const right = parseMulDiv();
        left = op === '+' ? qAdd(left, right) : qSub(left, right);
      }
      return left;
    };

    const parseMulDiv = (): QPoly => {
      let left = parseUnary();
      while (isOp('*') || isOp('/')) {
        const op = consume().value;
        const right = parseUnary();
        if (op === '*') {
          left = qMul(left, right);
        } else {
          if (qDeg(right) > 0) {
            throw new Error('Không hỗ trợ chia cho biểu thức chứa x.');
          }
          if (isZeroF(right[0]!)) throw new Error('Phép chia cho 0 không hợp lệ.');
          left = qMul(left, qConst(divF(ONE_F, right[0]!)));
        }
      }
      return left;
    };

    const parseUnary = (): QPoly => {
      if (isOp('+')) {
        consume();
        return parseUnary();
      }
      if (isOp('-')) {
        consume();
        return qNeg(parseUnary());
      }
      return parsePower();
    };

    const parsePower = (): QPoly => {
      const base = parsePrimary();
      if (isOp('^')) {
        consume();
        const expPoly = parseUnary();
        if (qDeg(expPoly) > 0) throw new Error('Số mũ không được chứa biến x.');
        const e = expPoly[0]!;
        if (e.d !== 1n || e.n < 0n) {
          throw new Error('Số mũ phải là số nguyên không âm (0, 1, 2, 3, 4).');
        }
        if (e.n > 8n) throw new Error(DEGREE_ERROR);
        return qPow(base, Number(e.n));
      }
      return base;
    };

    const parsePrimary = (): QPoly => {
      const tok = peek();
      if (!tok) throw new Error('Biểu thức chưa hoàn chỉnh. Vui lòng kiểm tra lại.');
      if (tok.kind === 'num') {
        consume();
        const f = parseSingleNumberToken(tok.value);
        if (!f) throw new Error(`Số không hợp lệ: "${tok.value}".`);
        return qConst(f);
      }
      if (tok.kind === 'x') {
        consume();
        return qX();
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

    const poly = parseAddSub();
    if (pos < tokens.length) {
      throw new Error(`Dư ký tự "${tokens[pos]!.value}" ở cuối biểu thức.`);
    }

    if (isZeroF(poly[4]!)) {
      return { ok: false, error: 'Hệ số a của x⁴ phải khác 0 để là hàm số trùng phương.' };
    }
    if (!isZeroF(poly[3]!) || !isZeroF(poly[1]!)) {
      return {
        ok: false,
        error:
          'Đây không phải hàm trùng phương: hệ số của x³ và x phải bằng 0 (dạng y = ax⁴ + bx² + c).',
      };
    }
    return { ok: true, coeffs: { a: poly[4]!, b: poly[2]!, c: poly[0]! } };
  } catch (err: unknown) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Không thể phân tích biểu thức.',
    };
  }
}

export function quarticCoeffsToPlain(co: QuarticCoefficients): string {
  const parts: string[] = [];
  const list: ReadonlyArray<{ c: Frac; p: number }> = [
    { c: co.a, p: 4 },
    { c: co.b, p: 2 },
    { c: co.c, p: 0 },
  ];
  for (const { c, p } of list) {
    if (isZeroF(c)) continue;
    const neg = isNegF(c);
    const abs = absF(c);
    const isOne = abs.n === 1n && abs.d === 1n;
    const cs = abs.d === 1n ? abs.n.toString() : `${abs.n.toString()}/${abs.d.toString()}`;
    const term = p === 0 ? cs : isOne ? `x^${p}` : `${cs}x^${p}`;
    if (parts.length === 0) parts.push(neg ? `-${term}` : term);
    else parts.push(neg ? ` - ${term}` : ` + ${term}`);
  }
  return parts.length > 0 ? parts.join('') : '0';
}

export function formatQuarticLatex(co: QuarticCoefficients): string {
  return formatPolynomialLatex([
    { coeff: co.a, power: 4 },
    { coeff: co.b, power: 2 },
    { coeff: co.c, power: 0 },
  ]);
}

export function evalQuarticAtNumeric(co: QuarticCoefficients, x: number): number {
  const s = x * x;
  return (toNumberF(co.a) * s + toNumberF(co.b)) * s + toNumberF(co.c);
}

/** y theo s = x² (chính xác). */
function evalQuarticAtSquare(co: QuarticCoefficients, s: Frac): Frac {
  return addF(mulF(addF(mulF(co.a, s), co.b), s), co.c);
}

function wrapLatex(f: Frac): string {
  const s = fracToLatex(f);
  return isNegF(f) || f.d > 1n ? `\\left(${s}\\right)` : s;
}

const MINUS_ONE = frac(-1n);

function negQ(v: QuadNum): QuadNum {
  return mulQ(quadFromFrac(MINUS_ONE), v);
}

// ---------------------------------------------------------------------------
// Giao điểm với Ox: at² + bt + c = 0, t = x² ≥ 0
// ---------------------------------------------------------------------------

function solveOxRoots(co: QuarticCoefficients): QuarticRootInfo[] {
  const { a, b, c } = co;
  const disc = subF(mulF(b, b), mulF(frac(4n), mulF(a, c)));
  if (isNegF(disc)) return [];
  const twoA = mulF(frac(2n), a);
  const tList: Array<{ t: QuadNum; mult: 1 | 2 }> = [];
  const center = quadFromFrac(divF(negF(b), twoA));
  if (isZeroF(disc)) {
    tList.push({ t: center, mult: 2 });
  } else {
    const half = mulQ(quadFromSqrtOfFrac(disc), quadFromFrac(divF(ONE_F, twoA)));
    tList.push({ t: addQ(center, negQ(half)), mult: 1 });
    tList.push({ t: addQ(center, half), mult: 1 });
  }

  const raw: Array<{ num: number; exact: QuadNum | null; mult: 1 | 2 | 4 }> = [];
  for (const { t, mult } of tList) {
    const tNum = quadToNumeric(t);
    if (isZeroF(t.p) && isZeroF(t.q)) {
      raw.push({ num: 0, exact: quadFromFrac(ZERO_F), mult: mult === 2 ? 4 : 2 });
      continue;
    }
    if (tNum <= 1e-12) continue;
    if (isZeroF(t.q)) {
      const xq = quadFromSqrtOfFrac(t.p);
      raw.push({ num: quadToNumeric(negQ(xq)), exact: negQ(xq), mult });
      raw.push({ num: quadToNumeric(xq), exact: xq, mult });
    } else {
      const xn = Math.sqrt(tNum);
      raw.push({ num: -xn, exact: null, mult });
      raw.push({ num: xn, exact: null, mult });
    }
  }

  raw.sort((u, v) => u.num - v.num);
  return raw.map((r) => {
    const num = Math.abs(r.num) < 1e-12 ? 0 : r.num;
    if (r.exact) {
      return {
        xNumeric: num,
        xLatex: quadDisplayLatex(r.exact, true),
        xShortLatex: quadToLatex(r.exact),
        multiplicity: r.mult,
        isApprox: false,
      };
    }
    const tex = formatViDecimalLatex(num, 2);
    return {
      xNumeric: num,
      xLatex: `\\approx ${tex}`,
      xShortLatex: tex,
      multiplicity: r.mult,
      isApprox: true,
    };
  });
}

// ---------------------------------------------------------------------------
// Viewport & lấy mẫu
// ---------------------------------------------------------------------------

export function computeQuarticViewport(
  co: QuarticCoefficients,
  extrema: readonly QuarticExtremum[],
  roots: readonly QuarticRootInfo[],
): CubicViewport {
  const aPos = isPosF(co.a);
  const x0 = Math.max(0, ...extrema.map((e) => Math.abs(e.xNumeric)));
  const rootMax = Math.max(0, ...roots.map((r) => Math.abs(r.xNumeric)));
  const need = Math.max(1.6, 1.5 * x0, 1.3 * rootMax);
  const xHalf = Math.ceil(need * 2) / 2;

  const keys = [0, toNumberF(co.c), ...extrema.map((e) => e.yNumeric)];
  const keyMin = Math.min(...keys);
  const keyMax = Math.max(...keys);
  const span = Math.max(keyMax - keyMin, 2);
  let yMax = aPos ? keyMax + Math.max(3, span) : keyMax + Math.max(1.5, 0.25 * span);
  let yMin = aPos ? keyMin - Math.max(1.5, 0.25 * span) : keyMin - Math.max(3, span);
  if (yMax - yMin < 6) {
    const mid = 0.5 * (yMax + yMin);
    yMax = mid + 3;
    yMin = mid - 3;
  }
  yMax = Math.ceil(yMax * 2) / 2;
  yMin = Math.floor(yMin * 2) / 2;
  return { xMin: -xHalf, xMax: xHalf, yMin, yMax };
}

export function sampleQuarticCurve(
  co: QuarticCoefficients,
  vp: CubicViewport,
  samples = 400,
): Array<{ x: number; y: number }> {
  const out: Array<{ x: number; y: number }> = [];
  const step = (vp.xMax - vp.xMin) / samples;
  const lim = 5 * (vp.yMax - vp.yMin);
  for (let i = 0; i <= samples; i += 1) {
    const x = vp.xMin + i * step;
    const y = evalQuarticAtNumeric(co, x);
    if (Number.isFinite(y)) {
      out.push({ x, y: Math.min(Math.max(y, vp.yMin - lim), vp.yMax + lim) });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Phân tích chính
// ---------------------------------------------------------------------------

function makeExtremum(kind: 'CD' | 'CT', x: QuadNum, y: Frac): QuarticExtremum {
  const xn = quadToNumeric(x);
  return {
    kind,
    x,
    y,
    xNumeric: Math.abs(xn) < 1e-12 ? 0 : xn,
    yNumeric: toNumberF(y),
    xLatex: quadToLatex(x),
    yLatex: fracToLatex(y),
  };
}

export function analyzeQuarticFunction(co: QuarticCoefficients): QuarticSurveyResult {
  const { a, b, c } = co;
  if (isZeroF(a)) throw new Error('Hệ số a phải khác 0.');

  const signA: 'positive' | 'negative' = isPosF(a) ? 'positive' : 'negative';
  const aPos = signA === 'positive';
  const formulaLatex = formatQuarticLatex(co);

  const derivativeLatex = formatPolynomialLatex([
    { coeff: mulF(frac(4n), a), power: 3 },
    { coeff: mulF(frac(2n), b), power: 1 },
  ]);
  const derivativeFactoredLatex = isZeroF(b)
    ? derivativeLatex
    : `2x\\left(${formatPolynomialLatex([
        { coeff: mulF(frac(2n), a), power: 2 },
        { coeff: b, power: 0 },
      ])}\\right)`;

  const threeExt = isNegF(mulF(a, b));
  const twoA = mulF(frac(2n), a);
  const zeroQ = quadFromFrac(ZERO_F);

  let extrema: QuarticExtremum[];
  let sideXLatex: string | null = null;
  let x0sq: Frac | null = null;
  let x0: QuadNum | null = null;
  let yT: Frac | null = null;

  if (threeExt) {
    x0sq = divF(negF(b), twoA);
    x0 = quadFromSqrtOfFrac(x0sq);
    yT = subF(c, divF(mulF(b, b), mulF(frac(4n), a)));
    sideXLatex = quadToLatex(x0);
    extrema = aPos
      ? [
          makeExtremum('CT', negQ(x0), yT),
          makeExtremum('CD', zeroQ, c),
          makeExtremum('CT', x0, yT),
        ]
      : [
          makeExtremum('CD', negQ(x0), yT),
          makeExtremum('CT', zeroQ, c),
          makeExtremum('CD', x0, yT),
        ];
  } else {
    extrema = [makeExtremum(aPos ? 'CT' : 'CD', zeroQ, c)];
  }

  let increasingIntervals: string[];
  let decreasingIntervals: string[];
  if (threeExt) {
    const L = `-${sideXLatex}`;
    const R = sideXLatex!;
    const up = [`(${L}; 0)`, `(${R}; +\\infty)`];
    const down = [`(-\\infty; ${L})`, `(0; ${R})`];
    increasingIntervals = aPos ? up : down;
    decreasingIntervals = aPos ? down : up;
  } else {
    increasingIntervals = aPos ? ['(0; +\\infty)'] : ['(-\\infty; 0)'];
    decreasingIntervals = aPos ? ['(-\\infty; 0)'] : ['(0; +\\infty)'];
  }

  const limitLatex = aPos ? '+\\infty' : '-\\infty';

  // Ox
  const disc = subF(mulF(b, b), mulF(frac(4n), mulF(a, c)));
  const deltaSign: 'positive' | 'zero' | 'negative' = isPosF(disc)
    ? 'positive'
    : isZeroF(disc)
      ? 'zero'
      : 'negative';
  const deltaLatex = `${wrapLatex(b)}^2 - 4 \\cdot ${wrapLatex(a)} \\cdot ${wrapLatex(c)} = ${fracToLatex(disc)}`;
  const xIntercepts = solveOxRoots(co);

  // Bảng giá trị (đối xứng qua Oy)
  const valueTable: QuarticTablePoint[] = [];
  const multipliers = [-2, -1, 0, 1, 2];
  if (threeExt && x0 && x0sq) {
    for (const m of multipliers) {
      const xq = mulQ(quadFromFrac(frac(m)), x0);
      const y = evalQuarticAtSquare(co, mulF(frac(m * m), x0sq));
      const ext = Math.abs(m) <= 1 ? extrema.find((e) => Math.abs(e.xNumeric - quadToNumeric(xq)) < 1e-9) : undefined;
      valueTable.push({
        xNumeric: quadToNumeric(xq),
        yNumeric: toNumberF(y),
        xLatex: quadToLatex(xq),
        yLatex: fracToLatex(y),
        role: ext ? (ext.kind === 'CD' ? 'CĐ' : 'CT') : '',
      });
    }
  } else {
    const step = cmpF(absF(a), frac(4n)) >= 0 ? frac(1n, 2n) : ONE_F;
    for (const m of multipliers) {
      const xv = mulF(frac(m), step);
      const y = evalQuarticAtSquare(co, mulF(xv, xv));
      valueTable.push({
        xNumeric: toNumberF(xv),
        yNumeric: toNumberF(y),
        xLatex: fracToLatex(xv),
        yLatex: fracToLatex(y),
        role: m === 0 ? (extrema[0]!.kind === 'CD' ? 'CĐ' : 'CT') : '',
      });
    }
  }

  // Nhận xét
  let shapeDescription: string;
  if (threeExt) {
    shapeDescription = aPos
      ? 'Hệ số a > 0 và ab < 0 nên đồ thị có dạng chữ W: ba điểm cực trị (hai cực tiểu, một cực đại) và hai nhánh cùng đi lên.'
      : 'Hệ số a < 0 và ab < 0 nên đồ thị có dạng chữ M: ba điểm cực trị (hai cực đại, một cực tiểu) và hai nhánh cùng đi xuống.';
  } else {
    shapeDescription = aPos
      ? 'Hệ số a > 0 và ab ≥ 0 nên đồ thị có dạng chữ U: chỉ có một điểm cực tiểu và hai nhánh cùng đi lên.'
      : 'Hệ số a < 0 và ab ≥ 0 nên đồ thị có dạng chữ ∩: chỉ có một điểm cực đại và hai nhánh cùng đi xuống.';
  }

  const numRoots = xIntercepts.length;
  let oxIntersectionDescription: string;
  if (numRoots === 0) {
    oxIntersectionDescription = 'Đồ thị không cắt trục hoành Ox.';
  } else if (xIntercepts.some((r) => r.multiplicity >= 2)) {
    oxIntersectionDescription = `Đồ thị có ${numRoots} điểm chung với trục hoành Ox, trong đó có điểm tiếp xúc với Ox (nghiệm bội chẵn).`;
  } else {
    oxIntersectionDescription = `Đồ thị cắt trục hoành Ox tại ${numRoots} điểm phân biệt.`;
  }

  const yCtex = fracToLatex(c);
  let equationDiscussion: string[];
  if (threeExt && yT) {
    const yTex = fracToLatex(yT);
    const lo = aPos ? yTex : yCtex;
    const hi = aPos ? yCtex : yTex;
    equationDiscussion = aPos
      ? [
          `Với $m < ${lo}$: phương trình $f(x) = m$ vô nghiệm.`,
          `Với $m = ${lo}$: phương trình có 2 nghiệm.`,
          `Với $${lo} < m < ${hi}$: phương trình có 4 nghiệm phân biệt.`,
          `Với $m = ${hi}$: phương trình có 3 nghiệm phân biệt.`,
          `Với $m > ${hi}$: phương trình có 2 nghiệm.`,
        ]
      : [
          `Với $m > ${hi}$: phương trình $f(x) = m$ vô nghiệm.`,
          `Với $m = ${hi}$: phương trình có 2 nghiệm.`,
          `Với $${lo} < m < ${hi}$: phương trình có 4 nghiệm phân biệt.`,
          `Với $m = ${lo}$: phương trình có 3 nghiệm phân biệt.`,
          `Với $m < ${lo}$: phương trình có 2 nghiệm.`,
        ];
  } else {
    equationDiscussion = aPos
      ? [
          `Với $m < ${yCtex}$: phương trình $f(x) = m$ vô nghiệm.`,
          `Với $m = ${yCtex}$: phương trình có đúng 1 nghiệm $x = 0$.`,
          `Với $m > ${yCtex}$: phương trình có 2 nghiệm phân biệt.`,
        ]
      : [
          `Với $m > ${yCtex}$: phương trình $f(x) = m$ vô nghiệm.`,
          `Với $m = ${yCtex}$: phương trình có đúng 1 nghiệm $x = 0$.`,
          `Với $m < ${yCtex}$: phương trình có 2 nghiệm phân biệt.`,
        ];
  }

  const triangleRemark =
    threeExt && yT && sideXLatex
      ? `Ba điểm cực trị $A(0; ${yCtex})$, $B(-${sideXLatex}; ${fracToLatex(yT)})$, $C(${sideXLatex}; ${fracToLatex(yT)})$ tạo thành tam giác $ABC$ cân tại $A$ (đối xứng qua $Oy$).`
      : null;

  let rangeRemark: string;
  if (aPos) {
    const mn = threeExt && yT ? fracToLatex(yT) : yCtex;
    const at = threeExt && sideXLatex ? `x = \\pm ${sideXLatex}` : 'x = 0';
    rangeRemark = `Tập giá trị $T = [${mn}; +\\infty)$; hàm số có giá trị nhỏ nhất bằng $${mn}$ tại $${at}$, không có giá trị lớn nhất.`;
  } else {
    const mx = threeExt && yT ? fracToLatex(yT) : yCtex;
    const at = threeExt && sideXLatex ? `x = \\pm ${sideXLatex}` : 'x = 0';
    rangeRemark = `Tập giá trị $T = (-\\infty; ${mx}]$; hàm số có giá trị lớn nhất bằng $${mx}$ tại $${at}$, không có giá trị nhỏ nhất.`;
  }

  return {
    coeffs: co,
    formulaLatex,
    derivativeLatex,
    derivativeFactoredLatex,
    signA,
    caseType: threeExt ? 'three_extrema' : 'one_extremum',
    extrema,
    sideXLatex,
    increasingIntervals,
    decreasingIntervals,
    limitLatex,
    yIntercept: { yLatex: yCtex, yNumeric: toNumberF(c) },
    deltaLatex,
    deltaSign,
    xIntercepts,
    valueTable,
    shapeDescription,
    oxIntersectionDescription,
    equationDiscussion,
    triangleRemark,
    rangeRemark,
    defaultViewport: computeQuarticViewport(co, extrema, xIntercepts),
  };
}

export const QUARTIC_PRESETS: readonly QuarticPreset[] = [
  {
    id: 'tp-a-pos-3ct',
    label: 'a > 0, 3 cực trị',
    hint: 'y = x⁴ − 2x² − 3',
    expression: 'x^4 - 2x^2 - 3',
    coeffs: { a: '1', b: '-2', c: '-3' },
  },
  {
    id: 'tp-a-neg-3ct',
    label: 'a < 0, 3 cực trị',
    hint: 'y = −x⁴ + 2x² + 3',
    expression: '-x^4 + 2x^2 + 3',
    coeffs: { a: '-1', b: '2', c: '3' },
  },
  {
    id: 'tp-a-pos-1ct',
    label: 'a > 0, 1 cực trị',
    hint: 'y = x⁴ + 2x² − 3',
    expression: 'x^4 + 2x^2 - 3',
    coeffs: { a: '1', b: '2', c: '-3' },
  },
  {
    id: 'tp-a-neg-1ct',
    label: 'a < 0, 1 cực trị',
    hint: 'y = −x⁴ − 2x² + 3',
    expression: '-x^4 - 2x^2 + 3',
    coeffs: { a: '-1', b: '-2', c: '3' },
  },
  {
    id: 'tp-phan-so',
    label: 'Hệ số phân số',
    hint: 'y = 1/4 x⁴ − 2x² + 3',
    expression: '1/4 x^4 - 2x^2 + 3',
    coeffs: { a: '1/4', b: '-2', c: '3' },
  },
  {
    id: 'tp-c-zero',
    label: 'c = 0 (qua gốc O)',
    hint: 'y = x⁴ − 4x²',
    expression: 'x^4 - 4x^2',
    coeffs: { a: '1', b: '-4', c: '0' },
  },
];
