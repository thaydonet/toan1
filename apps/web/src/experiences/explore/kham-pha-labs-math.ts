export interface SieveResult {
  limit: number;
  primes: number[];
  compositesByPrime: Record<number, number[]>;
}

export function sieveOfEratosthenes(limit: number): SieveResult {
  const safeLimit = Math.max(2, Math.min(200, Math.floor(limit)));
  const isComposite = new Array<boolean>(safeLimit + 1).fill(false);
  const primes: number[] = [];
  const compositesByPrime: Record<number, number[]> = {};

  for (let p = 2; p <= safeLimit; p += 1) {
    if (!isComposite[p]) {
      primes.push(p);
      const crossed: number[] = [];
      for (let m = p * p; m <= safeLimit; m += p) {
        if (!isComposite[m]) {
          isComposite[m] = true;
          crossed.push(m);
        }
      }
      if (crossed.length > 0) {
        compositesByPrime[p] = crossed;
      }
    }
  }

  return { limit: safeLimit, primes, compositesByPrime };
}

export interface IntegerOpResult {
  a: number;
  b: number;
  op: '+' | '-' | '*';
  result: number;
  explanation: string;
}

export function computeIntegerOp(a: number, b: number, op: '+' | '-' | '*'): IntegerOpResult {
  if (op === '+') {
    const result = a + b;
    const dir = b >= 0 ? `tiến sang phải ${b} bước` : `lùi sang trái ${Math.abs(b)} bước`;
    return {
      a,
      b,
      op,
      result,
      explanation: `Bắt đầu từ ${a}, ${dir} ta dừng tại ${result}.`,
    };
  }
  if (op === '-') {
    const result = a - b;
    return {
      a,
      b,
      op,
      result,
      explanation: `Trừ ${b} tương đương cộng số đối (${-b}): ${a} + (${-b}) = ${result}.`,
    };
  }
  const result = a * b;
  const signNote =
    a < 0 && b < 0
      ? 'Hai số âm nhân nhau đổi chiều hai lần nên kết quả là số dương.'
      : a < 0 || b < 0
        ? 'Hai số trái dấu nhân nhau cho kết quả âm.'
        : 'Hai số dương nhân nhau cho kết quả dương.';
  return {
    a,
    b,
    op,
    result,
    explanation: `${a} × ${b} = ${result}. ${signNote}`,
  };
}

export interface TransversalAnglesResult {
  alphaDeg: number;
  supplementaryDeg: number;
  verticalDeg: number;
  alternateInteriorDeg: number;
  correspondingDeg: number;
  coInteriorSumDeg: number;
}

export function computeTransversalAngles(alphaDeg: number): TransversalAnglesResult {
  const clamped = Math.max(15, Math.min(165, alphaDeg));
  const supplementary = 180 - clamped;
  return {
    alphaDeg: clamped,
    supplementaryDeg: supplementary,
    verticalDeg: clamped,
    alternateInteriorDeg: clamped,
    correspondingDeg: clamped,
    coInteriorSumDeg: clamped + supplementary,
  };
}

export interface TriangleCongruenceResult {
  valid: boolean;
  reason?: string;
  sides: [number, number, number];
  anglesDeg: [number, number, number];
  vertices: [[number, number], [number, number], [number, number]];
}

export function checkTriangleCongruence(
  mode: 'ccc' | 'cgc' | 'gcg',
  values: [number, number, number],
): TriangleCongruenceResult {
  const [v1, v2, v3] = values;
  let a: number;
  let b: number;
  let c: number;

  if (mode === 'ccc') {
    [a, b, c] = [v1, v2, v3];
    if (a <= 0 || b <= 0 || c <= 0 || a + b <= c || a + c <= b || b + c <= a) {
      return {
        valid: false,
        reason: 'Vi phạm bất đẳng thức tam giác: tổng hai cạnh phải lớn hơn cạnh còn lại.',
        sides: [a, b, c],
        anglesDeg: [0, 0, 0],
        vertices: [
          [0, 0],
          [0, 0],
          [0, 0],
        ],
      };
    }
  } else if (mode === 'cgc') {
    // v1 = side AB, v2 = angle A (deg), v3 = side AC
    c = v1;
    b = v3;
    const angleA = v2;
    if (c <= 0 || b <= 0 || angleA <= 5 || angleA >= 175) {
      return {
        valid: false,
        reason: 'Góc xen giữa phải nằm trong khoảng (5°, 175°) và hai cạnh dương.',
        sides: [0, b, c],
        anglesDeg: [angleA, 0, 0],
        vertices: [
          [0, 0],
          [0, 0],
          [0, 0],
        ],
      };
    }
    const radA = (angleA * Math.PI) / 180;
    a = Math.sqrt(b * b + c * c - 2 * b * c * Math.cos(radA));
  } else {
    // gcg: v1 = angle B (deg), v2 = side BC (a), v3 = angle C (deg)
    const angleB = v1;
    a = v2;
    const angleC = v3;
    if (a <= 0 || angleB <= 5 || angleC <= 5 || angleB + angleC >= 175) {
      return {
        valid: false,
        reason: 'Tổng hai góc kề cạnh phải nhỏ hơn 180°.',
        sides: [a, 0, 0],
        anglesDeg: [0, angleB, angleC],
        vertices: [
          [0, 0],
          [0, 0],
          [0, 0],
        ],
      };
    }
    const angleA = 180 - angleB - angleC;
    const sinA = Math.sin((angleA * Math.PI) / 180);
    b = (a * Math.sin((angleB * Math.PI) / 180)) / sinA;
    c = (a * Math.sin((angleC * Math.PI) / 180)) / sinA;
  }

  // Place B at (0,0), C at (a, 0), A by law of cosines at B
  const cosB = Math.max(-1, Math.min(1, (a * a + c * c - b * b) / (2 * a * c)));
  const sinB = Math.sqrt(Math.max(0, 1 - cosB * cosB));
  const cosA = Math.max(-1, Math.min(1, (b * b + c * c - a * a) / (2 * b * c)));
  const cosC = Math.max(-1, Math.min(1, (a * a + b * b - c * c) / (2 * a * b)));

  const degA = (Math.acos(cosA) * 180) / Math.PI;
  const degB = (Math.acos(cosB) * 180) / Math.PI;
  const degC = (Math.acos(cosC) * 180) / Math.PI;

  return {
    valid: true,
    sides: [a, b, c],
    anglesDeg: [degA, degB, degC],
    vertices: [
      [c * cosB, c * sinB],
      [0, 0],
      [a, 0],
    ],
  };
}

export interface IdentityAreaPiece {
  label: string;
  area: number;
  color: string;
}

export interface IdentityAreasResult {
  mode: 'sum-sq' | 'diff-sq' | 'diff-two-sq';
  lhs: number;
  rhs: number;
  pieces: IdentityAreaPiece[];
  formula: string;
}

export function computeIdentityAreas(
  mode: 'sum-sq' | 'diff-sq' | 'diff-two-sq',
  a: number,
  b: number,
): IdentityAreasResult {
  if (mode === 'sum-sq') {
    const lhs = (a + b) ** 2;
    const rhs = a * a + 2 * a * b + b * b;
    return {
      mode,
      lhs,
      rhs,
      formula: `(a + b)² = a² + 2ab + b²`,
      pieces: [
        { label: 'a²', area: a * a, color: '#2563eb' },
        { label: 'ab', area: a * b, color: '#0ea5e9' },
        { label: 'ab', area: a * b, color: '#0ea5e9' },
        { label: 'b²', area: b * b, color: '#f59e0b' },
      ],
    };
  }
  if (mode === 'diff-sq') {
    const big = Math.max(a, b + 0.5);
    const small = Math.min(b, big - 0.5);
    const lhs = (big - small) ** 2;
    const rhs = big * big - 2 * big * small + small * small;
    return {
      mode,
      lhs,
      rhs,
      formula: `(a - b)² = a² - 2ab + b²`,
      pieces: [
        { label: '(a-b)²', area: lhs, color: '#10b981' },
        { label: 'b(a-b)', area: small * (big - small), color: '#6366f1' },
        { label: 'b²', area: small * small, color: '#f59e0b' },
      ],
    };
  }
  const big = Math.max(a, b + 0.5);
  const small = Math.min(b, big - 0.5);
  const lhs = big * big - small * small;
  const rhs = (big - small) * (big + small);
  return {
    mode,
    lhs,
    rhs,
    formula: `a² - b² = (a - b)(a + b)`,
    pieces: [
      { label: 'a(a-b)', area: big * (big - small), color: '#2563eb' },
      { label: 'b(a-b)', area: small * (big - small), color: '#10b981' },
    ],
  };
}

export interface ThalesRatiosResult {
  ratio: number;
  ad: number;
  db: number;
  ae: number;
  ec: number;
  de: number;
}

export function computeThalesRatios(
  t: number,
  ab: number,
  ac: number,
  bc: number,
): ThalesRatiosResult {
  const ratio = Math.max(0.1, Math.min(0.95, t));
  const ad = ratio * ab;
  const ae = ratio * ac;
  return {
    ratio,
    ad,
    db: ab - ad,
    ae,
    ec: ac - ae,
    de: ratio * bc,
  };
}

export interface InscribedAngleResult {
  centralDeg: number;
  inscribedDeg: number;
  aPos: [number, number];
  bPos: [number, number];
  cPos: [number, number];
}

export function computeInscribedAngle(
  centralDeg: number,
  cAngleDeg = 135,
  radius = 100,
): InscribedAngleResult {
  const safeCentral = Math.max(20, Math.min(160, centralDeg));
  const half = safeCentral / 2;
  const aRad = ((-90 - half) * Math.PI) / 180;
  const bRad = ((-90 + half) * Math.PI) / 180;
  const cRad = (cAngleDeg * Math.PI) / 180;
  return {
    centralDeg: safeCentral,
    inscribedDeg: safeCentral / 2,
    aPos: [Math.cos(aRad) * radius, Math.sin(aRad) * radius],
    bPos: [Math.cos(bRad) * radius, Math.sin(bRad) * radius],
    cPos: [Math.cos(cRad) * radius, Math.sin(cRad) * radius],
  };
}

export interface QuadraticAnalysis {
  delta: number;
  roots: number[];
  vertexX: number;
  vertexY: number;
  vietaSum: number | null;
  vietaProduct: number | null;
}

export function analyzeQuadratic(a: number, b: number, c: number): QuadraticAnalysis {
  if (Math.abs(a) < 1e-9) {
    const roots = Math.abs(b) > 1e-9 ? [-c / b] : [];
    return {
      delta: b * b,
      roots,
      vertexX: 0,
      vertexY: c,
      vietaSum: null,
      vietaProduct: null,
    };
  }
  const delta = b * b - 4 * a * c;
  const vertexX = -b / (2 * a);
  const vertexY = a * vertexX * vertexX + b * vertexX + c;
  let roots: number[] = [];
  if (delta > 1e-9) {
    const sqrtD = Math.sqrt(delta);
    roots = [(-b - sqrtD) / (2 * a), (-b + sqrtD) / (2 * a)].sort((x, y) => x - y);
  } else if (Math.abs(delta) <= 1e-9) {
    roots = [vertexX];
  }
  return {
    delta,
    roots,
    vertexX,
    vertexY,
    vietaSum: delta >= 0 ? -b / a : null,
    vietaProduct: delta >= 0 ? c / a : null,
  };
}

export interface ConicMetrics {
  kind: 'ellipse' | 'hyperbola' | 'parabola';
  a: number;
  b: number;
  c: number;
  eccentricity: number;
  foci: [[number, number], [number, number]?];
  directrixDesc: string;
}

export function computeConicMetrics(
  kind: 'ellipse' | 'hyperbola' | 'parabola',
  a: number,
  b: number,
): ConicMetrics {
  if (kind === 'ellipse') {
    const major = Math.max(a, b + 0.2);
    const minor = Math.min(b, major - 0.2);
    const c = Math.sqrt(Math.max(0, major * major - minor * minor));
    return {
      kind,
      a: major,
      b: minor,
      c,
      eccentricity: c / major,
      foci: [
        [-c, 0],
        [c, 0],
      ],
      directrixDesc: `x = ±${((major * major) / (c || 1)).toFixed(2)}`,
    };
  }
  if (kind === 'hyperbola') {
    const safeA = Math.max(0.5, a);
    const safeB = Math.max(0.5, b);
    const c = Math.sqrt(safeA * safeA + safeB * safeB);
    return {
      kind,
      a: safeA,
      b: safeB,
      c,
      eccentricity: c / safeA,
      foci: [
        [-c, 0],
        [c, 0],
      ],
      directrixDesc: `Tiệm cận y = ±(${(safeB / safeA).toFixed(2)})x`,
    };
  }
  const p = Math.max(0.5, a);
  return {
    kind: 'parabola',
    a: p,
    b: 0,
    c: p / 2,
    eccentricity: 1,
    foci: [[p / 2, 0]],
    directrixDesc: `Đường chuẩn Δ: x = ${(-p / 2).toFixed(2)}`,
  };
}

export interface UnitCircleMetrics {
  deg: number;
  rad: number;
  sin: number;
  cos: number;
  tan: number | null;
}

export function computeUnitCircle(angleDeg: number): UnitCircleMetrics {
  const rad = (angleDeg * Math.PI) / 180;
  const sin = Math.sin(rad);
  const cos = Math.cos(rad);
  return {
    deg: angleDeg,
    rad,
    sin,
    cos,
    tan: Math.abs(cos) < 1e-6 ? null : sin / cos,
  };
}

export type RiemannFnId = 'x2' | 'sin2' | 'parabola' | 'exp';

export function evalRiemannFn(fnId: RiemannFnId, x: number): number {
  switch (fnId) {
    case 'x2':
      return x * x;
    case 'sin2':
      return Math.sin(x) + 1.5;
    case 'parabola':
      return Math.max(0, 4 - x * x);
    case 'exp':
      return Math.exp(0.4 * x);
  }
}

export function exactDefiniteIntegral(fnId: RiemannFnId, a: number, b: number): number {
  switch (fnId) {
    case 'x2':
      return (b ** 3 - a ** 3) / 3;
    case 'sin2':
      return -Math.cos(b) + 1.5 * b - (-Math.cos(a) + 1.5 * a);
    case 'parabola': {
      // For y = max(0, 4 - x^2), integrate numerically with fine Simpson if crossing +-2
      const left = Math.max(a, -2);
      const right = Math.min(b, 2);
      if (right <= left) return 0;
      return 4 * right - right ** 3 / 3 - (4 * left - left ** 3 / 3);
    }
    case 'exp':
      return (Math.exp(0.4 * b) - Math.exp(0.4 * a)) / 0.4;
  }
}

export interface RiemannSumResult {
  approx: number;
  exact: number;
  error: number;
  rects: Array<{ x: number; width: number; height: number; yEnd?: number }>;
}

export function computeRiemannSum(
  fnId: RiemannFnId,
  a: number,
  b: number,
  n: number,
  method: 'left' | 'right' | 'mid' | 'trap',
): RiemannSumResult {
  const count = Math.max(1, Math.min(120, Math.round(n)));
  const dx = (b - a) / count;
  let approx = 0;
  const rects: RiemannSumResult['rects'] = [];

  for (let i = 0; i < count; i += 1) {
    const x0 = a + i * dx;
    const x1 = x0 + dx;
    if (method === 'trap') {
      const y0 = evalRiemannFn(fnId, x0);
      const y1 = evalRiemannFn(fnId, x1);
      approx += ((y0 + y1) / 2) * dx;
      rects.push({ x: x0, width: dx, height: y0, yEnd: y1 });
    } else {
      const sampleX = method === 'left' ? x0 : method === 'right' ? x1 : (x0 + x1) / 2;
      const h = evalRiemannFn(fnId, sampleX);
      approx += h * dx;
      rects.push({ x: x0, width: dx, height: h });
    }
  }

  const exact = exactDefiniteIntegral(fnId, a, b);
  return { approx, exact, error: Math.abs(approx - exact), rects };
}

export function computeRevolutionVolume(
  fnId: RiemannFnId,
  a: number,
  b: number,
  steps = 200,
): number {
  const n = steps % 2 === 0 ? steps : steps + 1;
  const h = (b - a) / n;
  let sum = 0;
  for (let i = 0; i <= n; i += 1) {
    const x = a + i * h;
    const y = evalRiemannFn(fnId, x);
    const weight = i === 0 || i === n ? 1 : i % 2 === 1 ? 4 : 2;
    sum += weight * y * y;
  }
  return Math.PI * (h / 3) * sum;
}

export function projectPoint3D(
  pt: readonly [number, number, number],
  yawDeg: number,
  pitchDeg: number,
  scale = 28,
): { x: number; y: number; depth: number } {
  const yaw = (yawDeg * Math.PI) / 180;
  const pitch = (pitchDeg * Math.PI) / 180;
  const [px, py, pz] = pt;
  // Rotate around Z (yaw), then tilt X (pitch) so Z is up in Oxyz
  const x1 = px * Math.cos(yaw) - py * Math.sin(yaw);
  const y1 = px * Math.sin(yaw) + py * Math.cos(yaw);
  const z1 = pz;

  const y2 = y1 * Math.cos(pitch) - z1 * Math.sin(pitch);
  const z2 = y1 * Math.sin(pitch) + z1 * Math.cos(pitch);

  return {
    x: x1 === 0 ? 0 : x1 * scale,
    y: z2 === 0 ? 0 : -z2 * scale,
    depth: y2 === 0 ? 0 : y2,
  };
}

export function crossProduct3D(
  u: readonly [number, number, number],
  v: readonly [number, number, number],
): [number, number, number] {
  return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
}

export function pointToPlaneDistance(
  p: readonly [number, number, number],
  plane: readonly [number, number, number, number],
): number {
  const [a, b, c, d] = plane;
  const norm = Math.sqrt(a * a + b * b + c * c);
  if (norm < 1e-9) return 0;
  return Math.abs(a * p[0] + b * p[1] + c * p[2] + d) / norm;
}

export function projectPointToPlane(
  p: readonly [number, number, number],
  plane: readonly [number, number, number, number],
): [number, number, number] {
  const [a, b, c, d] = plane;
  const denom = a * a + b * b + c * c;
  if (denom < 1e-9) return [p[0], p[1], p[2]];
  const t = (a * p[0] + b * p[1] + c * p[2] + d) / denom;
  return [p[0] - a * t, p[1] - b * t, p[2] - c * t];
}

export function sampleSphereGreatCircle(
  center: readonly [number, number, number],
  radius: number,
  axis: 'xy' | 'yz' | 'xz',
  steps = 48,
): Array<[number, number, number]> {
  const safeSteps = Math.max(8, Math.floor(steps));
  const safeRadius = Math.max(0, radius);
  const [cx, cy, cz] = center;
  const pts: Array<[number, number, number]> = [];
  for (let i = 0; i <= safeSteps; i += 1) {
    const theta = (2 * Math.PI * i) / safeSteps;
    const u = Math.cos(theta) * safeRadius;
    const v = Math.sin(theta) * safeRadius;
    if (axis === 'xy') {
      pts.push([cx + u, cy + v, cz]);
    } else if (axis === 'yz') {
      pts.push([cx, cy + u, cz + v]);
    } else {
      pts.push([cx + u, cy, cz + v]);
    }
  }
  return pts;
}
