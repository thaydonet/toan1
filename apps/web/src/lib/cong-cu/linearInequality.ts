import { evaluateAst, parseExpression } from '@toan1/math-engine';

export type InequalityOperator = '<=' | '>=' | '<' | '>';
export type ShadingMode = 'sgk' | 'fill';

export interface IneqPoint2D {
  x: number;
  y: number;
}

export interface IneqViewport {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

export interface InequalityItem {
  id: string;
  expression: string;
  color: string;
  visible: boolean;
}

export interface ParsedInequality {
  id: string;
  expression: string;
  displayEquation: string;
  boundaryEquation: string;
  /** Canonical form `a*x + b*y [op] c` */
  a: number;
  b: number;
  c: number;
  op: InequalityOperator;
  strict: boolean;
  color: string;
  visible: boolean;
  error?: string;
}

export interface FeasibleVertex {
  x: number;
  y: number;
  label: string;
  closed: boolean;
}

export interface InequalityRenderScene {
  inequalities: readonly ParsedInequality[];
  shadingMode: ShadingMode;
  showVertices: boolean;
}

export interface InequalityPreset {
  id: string;
  label: string;
  viewport: IneqViewport;
  items: ReadonlyArray<{
    expression: string;
    color: string;
  }>;
}

export const HATCH_ANGLES_DEG: readonly number[] = [45, -45, 25, -25, 65, -65];

export const INEQUALITY_PRESETS: readonly InequalityPreset[] = [
  {
    id: 'bpt-don',
    label: '1 BPT (2x+y ≤ 4)',
    viewport: { xMin: -3, xMax: 6, yMin: -3, yMax: 6 },
    items: [{ expression: '2x + y <= 4', color: '#1d4ed8' }],
  },
  {
    id: 'he-toi-uu',
    label: 'Hệ 4 BPT (SGK)',
    viewport: { xMin: -2, xMax: 6, yMin: -2, yMax: 6 },
    items: [
      { expression: 'x >= 0', color: '#059669' },
      { expression: 'y >= 0', color: '#0891b2' },
      { expression: 'x + y <= 4', color: '#1d4ed8' },
      { expression: '2x + y <= 6', color: '#dc2626' },
    ],
  },
  {
    id: 'tam-giac',
    label: 'Miền tam giác',
    viewport: { xMin: -3, xMax: 6, yMin: -2, yMax: 5 },
    items: [
      { expression: 'x + y >= 2', color: '#1d4ed8' },
      { expression: 'x - y <= 2', color: '#dc2626' },
      { expression: 'y <= 3', color: '#059669' },
    ],
  },
  {
    id: 'bo-net-dut',
    label: 'Bờ nét đứt (<, >)',
    viewport: { xMin: -3, xMax: 6, yMin: -2, yMax: 5 },
    items: [
      { expression: 'x - 2y > -2', color: '#7c3aed' },
      { expression: 'x + y < 4', color: '#d97706' },
    ],
  },
];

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

function formatCoordValue(val: number): string {
  if (!Number.isFinite(val) || Math.abs(val) < 1e-9) return '0';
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
  return String(Number(val.toFixed(2))).replace('-', '\u2212');
}

function normalizeLinearSide(side: string): string {
  return side
    .replace(/[\u2212\u2013\u2014]/g, '-')
    .replace(/[\u00d7\u00b7]|\\cdot|\\times/g, '*')
    .replace(/\u00f7|\\div/g, '/')
    .replace(/\\left\s*\(/g, '(')
    .replace(/\\right\s*\)/g, ')')
    .trim();
}

function formatDisplayInequality(raw: string): string {
  return raw
    .trim()
    .replace(/\\leq|\\le|<=/g, '≤')
    .replace(/\\geq|\\ge|>=/g, '≥')
    .replace(/\s*(≤|≥|<|>)\s*/g, ' $1 ')
    .replace(/\*/g, '·')
    .replace(/ - /g, ' \u2212 ')
    .replace(/(\d|\)|x|y)-(\d|\(|x|y)/g, '$1 \u2212 $2')
    .replace(/^-/, '\u2212');
}

/**
 * Parses a linear inequality in `x` and `y` (`ax + by <= c`, `>=`, `<`, `>`)
 * safely using `@toan1/math-engine`.
 */
export function parseLinearInequality(item: InequalityItem): ParsedInequality {
  const trimmed = item.expression.trim();
  const baseFail = (error: string): ParsedInequality => ({
    id: item.id,
    expression: item.expression,
    displayEquation: trimmed,
    boundaryEquation: '',
    a: 0,
    b: 0,
    c: 0,
    op: '<=',
    strict: false,
    color: item.color,
    visible: item.visible,
    error,
  });

  if (!trimmed) {
    return baseFail('');
  }

  const normalizedOps = trimmed
    .replace(/\\leq\b|\\le\b|≤/g, '<=')
    .replace(/\\geq\b|\\ge\b|≥/g, '>=');

  const matches = Array.from(normalizedOps.matchAll(/<=|>=|<|>/g));
  if (matches.length === 0) {
    return baseFail('Thiếu dấu bất đẳng thức (≤, ≥, <, >). Ví dụ: 2x + y <= 4');
  }
  if (matches.length > 1) {
    return baseFail('Hãy tách thành 2 bất phương trình riêng (ví dụ: x >= 0 và x <= 4).');
  }

  const match = matches[0]!;
  const op = match[0] as InequalityOperator;
  const opIdx = match.index ?? 0;
  const lhsRaw = normalizeLinearSide(normalizedOps.slice(0, opIdx));
  const rhsRaw = normalizeLinearSide(normalizedOps.slice(opIdx + op.length));

  if (!lhsRaw || !rhsRaw) {
    return baseFail('Thiếu vế trái hoặc vế phải của bất phương trình.');
  }

  try {
    const parsed = parseExpression(`(${lhsRaw}) - (${rhsRaw})`);
    const unknownVars = parsed.variables.filter((v) => v !== 'x' && v !== 'y');
    if (unknownVars.length > 0) {
      return baseFail(`Chỉ hỗ trợ 2 ẩn x, y (phát hiện biến lạ: ${unknownVars.join(', ')}).`);
    }

    const evalAt = (x: number, y: number) => evaluateAst(parsed.ast, { x, y });
    const f00 = evalAt(0, 0);
    const f10 = evalAt(1, 0);
    const f01 = evalAt(0, 1);

    if (!Number.isFinite(f00) || !Number.isFinite(f10) || !Number.isFinite(f01)) {
      return baseFail('Biểu thức không xác định tại một số giá trị.');
    }

    const a = f10 - f00;
    const b = f01 - f00;
    const c = -f00;

    // Verify linearity on two independent test points
    const checkPoints: ReadonlyArray<[number, number]> = [
      [2, 3],
      [-1.5, 2.5],
      [3.25, -2.75],
    ];
    for (const [tx, ty] of checkPoints) {
      const actual = evalAt(tx, ty);
      const expected = a * tx + b * ty - c;
      if (!Number.isFinite(actual) || Math.abs(actual - expected) > 1e-6) {
        return baseFail('Chỉ hỗ trợ bất phương trình bậc nhất hai ẩn dạng ax + by ≤ c.');
      }
    }

    if (Math.hypot(a, b) < 1e-9) {
      return baseFail('Hệ số của x và y không được đồng thời bằng 0.');
    }

    const cleanA = Math.abs(a) < 1e-10 ? 0 : a;
    const cleanB = Math.abs(b) < 1e-10 ? 0 : b;
    const cleanC = Math.abs(c) < 1e-10 ? 0 : c;
    const displayEquation = formatDisplayInequality(trimmed);
    const boundaryEquation = displayEquation.replace(/≤|≥|<|>/, '=');

    return {
      id: item.id,
      expression: item.expression,
      displayEquation,
      boundaryEquation,
      a: cleanA,
      b: cleanB,
      c: cleanC,
      op,
      strict: op === '<' || op === '>',
      color: item.color,
      visible: item.visible,
    };
  } catch (err) {
    return baseFail(
      err instanceof Error ? err.message : 'Bất phương trình chưa đúng cú pháp.',
    );
  }
}

export function parseAllInequalities(items: readonly InequalityItem[]): ParsedInequality[] {
  return items.map(parseLinearInequality);
}

/** Returns canonical half-plane `(na, nb, nc)` such that feasible region satisfies `na*x + nb*y <= nc`. */
function toFeasibleLessOrEqual(ineq: ParsedInequality): { a: number; b: number; c: number } {
  if (ineq.op === '<=' || ineq.op === '<') {
    return { a: ineq.a, b: ineq.b, c: ineq.c };
  }
  return { a: -ineq.a, b: -ineq.b, c: -ineq.c };
}

/** Sutherland-Hodgman polygon clipping against half-plane `a*x + b*y <= c`. */
export function clipPolygonByHalfPlane(
  poly: readonly IneqPoint2D[],
  a: number,
  b: number,
  c: number,
): IneqPoint2D[] {
  if (poly.length === 0) return [];
  const out: IneqPoint2D[] = [];
  const eps = 1e-9;

  for (let i = 0; i < poly.length; i += 1) {
    const s = poly[i]!;
    const e = poly[(i + 1) % poly.length]!;
    const dS = a * s.x + b * s.y - c;
    const dE = a * e.x + b * e.y - c;
    const inS = dS <= eps;
    const inE = dE <= eps;

    if (inS && inE) {
      out.push(e);
    } else if (inS && !inE) {
      const denom = dS - dE;
      if (Math.abs(denom) > 1e-12) {
        const t = dS / denom;
        out.push({ x: s.x + t * (e.x - s.x), y: s.y + t * (e.y - s.y) });
      }
    } else if (!inS && inE) {
      const denom = dS - dE;
      if (Math.abs(denom) > 1e-12) {
        const t = dS / denom;
        out.push({ x: s.x + t * (e.x - s.x), y: s.y + t * (e.y - s.y) });
      }
      out.push(e);
    }
  }

  return out;
}

function viewportRectPolygon(vp: IneqViewport): IneqPoint2D[] {
  return [
    { x: vp.xMin, y: vp.yMin },
    { x: vp.xMax, y: vp.yMin },
    { x: vp.xMax, y: vp.yMax },
    { x: vp.xMin, y: vp.yMax },
  ];
}

/** Computes the exact convex feasible polygon of all visible valid inequalities inside the viewport. */
export function computeFeasiblePolygon(
  ineqs: readonly ParsedInequality[],
  viewport: IneqViewport,
): IneqPoint2D[] {
  const active = ineqs.filter((q) => q.visible && !q.error && q.expression.trim().length > 0);
  if (active.length === 0) return [];
  let poly = viewportRectPolygon(viewport);
  for (const ineq of active) {
    const { a, b, c } = toFeasibleLessOrEqual(ineq);
    poly = clipPolygonByHalfPlane(poly, a, b, c);
    if (poly.length < 3) return [];
  }
  return poly;
}

/** Computes the excluded (non-solution) half-plane polygon for textbook hatching. */
export function computeExcludedHalfPlanePolygon(
  ineq: ParsedInequality,
  viewport: IneqViewport,
): IneqPoint2D[] {
  const { a, b, c } = toFeasibleLessOrEqual(ineq);
  // Excluded half-plane is the opposite: `-a*x - b*y <= -c`
  return clipPolygonByHalfPlane(viewportRectPolygon(viewport), -a, -b, -c);
}

/** Clips boundary line `a*x + b*y = c` strictly to `[xMin, xMax] × [yMin, yMax]`. */
export function clipBoundaryLineToViewport(
  ineq: ParsedInequality,
  viewport: IneqViewport,
): [IneqPoint2D, IneqPoint2D] | null {
  const { a, b, c } = ineq;
  const { xMin, xMax, yMin, yMax } = viewport;
  const eps = 1e-8;
  const candidates: IneqPoint2D[] = [];

  if (Math.abs(b) > 1e-10) {
    const yAtLeft = (c - a * xMin) / b;
    if (yAtLeft >= yMin - eps && yAtLeft <= yMax + eps) {
      candidates.push({ x: xMin, y: Math.max(yMin, Math.min(yMax, yAtLeft)) });
    }
    const yAtRight = (c - a * xMax) / b;
    if (yAtRight >= yMin - eps && yAtRight <= yMax + eps) {
      candidates.push({ x: xMax, y: Math.max(yMin, Math.min(yMax, yAtRight)) });
    }
  }

  if (Math.abs(a) > 1e-10) {
    const xAtBottom = (c - b * yMin) / a;
    if (xAtBottom >= xMin - eps && xAtBottom <= xMax + eps) {
      candidates.push({ x: Math.max(xMin, Math.min(xMax, xAtBottom)), y: yMin });
    }
    const xAtTop = (c - b * yMax) / a;
    if (xAtTop >= xMin - eps && xAtTop <= xMax + eps) {
      candidates.push({ x: Math.max(xMin, Math.min(xMax, xAtTop)), y: yMax });
    }
  }

  // Deduplicate corner intersections
  const unique: IneqPoint2D[] = [];
  for (const pt of candidates) {
    if (!unique.some((u) => Math.hypot(u.x - pt.x, u.y - pt.y) < 1e-6)) {
      unique.push(pt);
    }
  }

  if (unique.length < 2) return null;
  return [unique[0]!, unique[1]!];
}

/**
 * Generates exact clipped parallel diagonal hatch segments inside a convex polygon (pixel space).
 * Used identically across React SVG, exported SVG, and Canvas PNG rendering.
 */
export function generateHatchSegments(
  polyPixel: readonly IneqPoint2D[],
  angleDeg: number,
  spacingPx = 11,
): Array<[IneqPoint2D, IneqPoint2D]> {
  if (polyPixel.length < 3 || spacingPx <= 0) return [];
  const rad = (angleDeg * Math.PI) / 180;
  // Normal unit vector perpendicular to hatch lines
  const nx = -Math.sin(rad);
  const ny = Math.cos(rad);
  // Direction unit vector along hatch lines
  const dx = Math.cos(rad);
  const dy = Math.sin(rad);

  let minProj = Infinity;
  let maxProj = -Infinity;
  for (const p of polyPixel) {
    const proj = p.x * nx + p.y * ny;
    if (proj < minProj) minProj = proj;
    if (proj > maxProj) maxProj = proj;
  }

  const start = Math.ceil(minProj / spacingPx) * spacingPx;
  const segments: Array<[IneqPoint2D, IneqPoint2D]> = [];

  for (let d = start; d <= maxProj; d += spacingPx) {
    const hits: IneqPoint2D[] = [];
    for (let i = 0; i < polyPixel.length; i += 1) {
      const p1 = polyPixel[i]!;
      const p2 = polyPixel[(i + 1) % polyPixel.length]!;
      const v1 = p1.x * nx + p1.y * ny - d;
      const v2 = p2.x * nx + p2.y * ny - d;

      if (Math.abs(v1) < 1e-7) {
        hits.push(p1);
      } else if ((v1 < 0 && v2 > 0) || (v1 > 0 && v2 < 0)) {
        const t = v1 / (v1 - v2);
        hits.push({ x: p1.x + t * (p2.x - p1.x), y: p1.y + t * (p2.y - p1.y) });
      }
    }

    if (hits.length >= 2) {
      // Sort along hatch direction and take outermost endpoints
      hits.sort((a, b) => a.x * dx + a.y * dy - (b.x * dx + b.y * dy));
      const first = hits[0]!;
      const last = hits[hits.length - 1]!;
      if (Math.hypot(last.x - first.x, last.y - first.y) > 1.5) {
        segments.push([first, last]);
      }
    }
  }

  return segments;
}

/**
 * Computes exact vertices of the feasible region (pairwise boundary intersections
 * inside the viewport that satisfy all active inequalities).
 */
export function computeFeasibleVertices(
  ineqs: readonly ParsedInequality[],
  viewport: IneqViewport,
): FeasibleVertex[] {
  const active = ineqs.filter((q) => q.visible && !q.error && q.expression.trim().length > 0);
  if (active.length < 2) return [];

  const canonical = active.map((q) => ({ ineq: q, ...toFeasibleLessOrEqual(q) }));
  const rawVertices: FeasibleVertex[] = [];
  const eps = 1e-6;

  for (let i = 0; i < canonical.length; i += 1) {
    for (let j = i + 1; j < canonical.length; j += 1) {
      const p = canonical[i]!;
      const q = canonical[j]!;
      const det = p.a * q.b - q.a * p.b;
      if (Math.abs(det) < 1e-9) continue;

      const xRaw = (p.c * q.b - q.c * p.b) / det;
      const yRaw = (p.a * q.c - q.a * p.c) / det;
      const x = Math.abs(xRaw) < 1e-10 ? 0 : xRaw;
      const y = Math.abs(yRaw) < 1e-10 ? 0 : yRaw;

      if (
        x < viewport.xMin - eps ||
        x > viewport.xMax + eps ||
        y < viewport.yMin - eps ||
        y > viewport.yMax + eps
      ) {
        continue;
      }

      // Must satisfy all active inequalities (within boundary tolerance)
      let feasible = true;
      let closed = true;
      for (const item of canonical) {
        const val = item.a * x + item.b * y - item.c;
        if (val > eps) {
          feasible = false;
          break;
        }
        if (Math.abs(val) <= eps && item.ineq.strict) {
          closed = false;
        }
      }
      if (!feasible) continue;

      if (!rawVertices.some((v) => Math.hypot(v.x - x, v.y - y) < 1e-5)) {
        rawVertices.push({
          x,
          y,
          label: `(${formatCoordValue(x)}; ${formatCoordValue(y)})`,
          closed,
        });
      }
    }
  }

  // Sort vertices cleanly (left-to-right, then bottom-to-top)
  rawVertices.sort((u, v) => (Math.abs(u.x - v.x) > 1e-6 ? u.x - v.x : u.y - v.y));
  return rawVertices;
}
