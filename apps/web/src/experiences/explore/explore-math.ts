import {
  MathEngineError,
  addVectors,
  angleBetweenVectors,
  clamp,
  differentiate,
  dotProduct,
  evaluateExpression,
  formatAst,
  numericalDerivative,
  parseExpression,
  sampleFunction,
  subtractVectors,
  vectorMagnitude,
  type SamplePoint,
  type Vector2D,
} from '@toan1/math-engine';

export interface Viewport2D {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

export const DEFAULT_VIEWPORT: Viewport2D = {
  xMin: -6,
  xMax: 6,
  yMin: -4,
  yMax: 4,
};

export type FunctionViewResult =
  | {
      ok: true;
      normalized: string;
      segments: readonly (readonly SamplePoint[])[];
      probeY: number;
      domainGaps: number;
      validCount: number;
    }
  | {
      ok: false;
      error: string;
    };

export type TangentMonotonicity = 'increasing' | 'decreasing' | 'stationary' | 'undefined';

export type TangentViewResult =
  | {
      ok: true;
      normalized: string;
      curveSegments: readonly (readonly SamplePoint[])[];
      derivativeSegments: readonly (readonly SamplePoint[])[];
      derivativeFormula: string | null;
      isSymbolic: boolean;
      y0: number;
      slope: number;
      monotonicity: TangentMonotonicity;
      tangentP1: SamplePoint;
      tangentP2: SamplePoint;
    }
  | {
      ok: false;
      error: string;
    };

export interface VectorViewResult {
  u: Vector2D;
  v: Vector2D;
  sum: Vector2D;
  difference: Vector2D;
  magU: number;
  magV: number;
  magSum: number;
  dot: number;
  angleDeg: number | null;
  isOrthogonal: boolean;
}

function toUserErrorMessage(err: unknown): string {
  if (err instanceof MathEngineError) {
    return err.message;
  }
  return 'Biểu thức chưa hợp lệ. Hãy kiểm tra lại cú pháp toán học.';
}

export function computeFunctionView(
  expression: string,
  params: Readonly<Record<string, number>>,
  viewport: Viewport2D,
  probeX: number,
  samples = 280,
): FunctionViewResult {
  try {
    const parsed = parseExpression(expression);
    const sampled = sampleFunction(parsed, {
      variable: 'x',
      min: viewport.xMin,
      max: viewport.xMax,
      samples,
      params,
      maxAbsValue: 500,
    });

    const probeY = evaluateExpression(parsed, { ...params, x: probeX });

    return {
      ok: true,
      normalized: parsed.normalized,
      segments: sampled.segments,
      probeY,
      domainGaps: sampled.domainGaps,
      validCount: sampled.validCount,
    };
  } catch (err) {
    return {
      ok: false,
      error: toUserErrorMessage(err),
    };
  }
}

export function computeTangentView(
  expression: string,
  x0: number,
  viewport: Viewport2D,
  includeDerivativeCurve = true,
  samples = 260,
): TangentViewResult {
  try {
    const parsed = parseExpression(expression);
    const curve = sampleFunction(parsed, {
      variable: 'x',
      min: viewport.xMin,
      max: viewport.xMax,
      samples,
      maxAbsValue: 500,
    });

    const y0 = evaluateExpression(parsed, { x: x0 });

    let derivativeFormula: string | null = null;
    let isSymbolic = false;
    let slope = Number.NaN;
    let derivativeSegments: readonly (readonly SamplePoint[])[] = [];

    try {
      const deriv = differentiate(parsed, 'x');
      isSymbolic = true;
      derivativeFormula = formatAst(deriv.ast);
      slope = evaluateExpression(deriv, { x: x0 });
      if (includeDerivativeCurve) {
        derivativeSegments = sampleFunction(deriv, {
          variable: 'x',
          min: viewport.xMin,
          max: viewport.xMax,
          samples,
          maxAbsValue: 500,
        }).segments;
      }
    } catch {
      slope = numericalDerivative(parsed, x0);
      if (includeDerivativeCurve) {
        // Sample numerical derivative gently when symbolic derivative is unavailable (e.g. abs(x))
        const pts: SamplePoint[] = [];
        const steps = 120;
        const segs: SamplePoint[][] = [];
        let cur: SamplePoint[] = [];
        for (let i = 0; i <= steps; i += 1) {
          const x = viewport.xMin + ((viewport.xMax - viewport.xMin) * i) / steps;
          const dy = numericalDerivative(parsed, x);
          if (Number.isFinite(dy) && Math.abs(dy) <= 500) {
            const prev = cur[cur.length - 1];
            if (prev && Math.abs(dy - prev.y) > 20 && prev.y * dy < 0) {
              segs.push(cur);
              cur = [];
            }
            cur.push({ x, y: dy });
            pts.push({ x, y: dy });
          } else if (cur.length > 0) {
            segs.push(cur);
            cur = [];
          }
        }
        if (cur.length > 0) segs.push(cur);
        derivativeSegments = pts.length > 0 ? segs : [];
      }
    }

    let monotonicity: TangentMonotonicity = 'undefined';
    if (Number.isFinite(y0) && Number.isFinite(slope)) {
      if (Math.abs(slope) < 1e-4) {
        monotonicity = 'stationary';
      } else if (slope > 0) {
        monotonicity = 'increasing';
      } else {
        monotonicity = 'decreasing';
      }
    }

    const halfSpan = (viewport.xMax - viewport.xMin) * 0.28;
    const tangentP1: SamplePoint =
      Number.isFinite(slope) && Number.isFinite(y0)
        ? { x: x0 - halfSpan, y: y0 - slope * halfSpan }
        : { x: x0, y: 0 };
    const tangentP2: SamplePoint =
      Number.isFinite(slope) && Number.isFinite(y0)
        ? { x: x0 + halfSpan, y: y0 + slope * halfSpan }
        : { x: x0, y: 0 };

    return {
      ok: true,
      normalized: parsed.normalized,
      curveSegments: curve.segments,
      derivativeSegments,
      derivativeFormula,
      isSymbolic,
      y0,
      slope,
      monotonicity,
      tangentP1,
      tangentP2,
    };
  } catch (err) {
    return {
      ok: false,
      error: toUserErrorMessage(err),
    };
  }
}

export function computeVectorView(u: Vector2D, v: Vector2D): VectorViewResult {
  const sum = addVectors(u, v);
  const difference = subtractVectors(u, v);
  const magU = vectorMagnitude(u);
  const magV = vectorMagnitude(v);
  const magSum = vectorMagnitude(sum);
  const dot = dotProduct(u, v);

  let angleDeg: number | null = null;
  if (magU > 0 && magV > 0) {
    angleDeg = (angleBetweenVectors(u, v) * 180) / Math.PI;
  }

  const isOrthogonal = magU > 1e-6 && magV > 1e-6 && Math.abs(dot) < 1e-6;

  return {
    u,
    v,
    sum,
    difference,
    magU,
    magV,
    magSum,
    dot,
    angleDeg,
    isOrthogonal,
  };
}

export function readNumericParam(
  params: URLSearchParams,
  key: string,
  fallback: number,
  min: number,
  max: number,
): number {
  const raw = params.get(key);
  if (raw === null) return fallback;
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return clamp(num, min, max);
}

export function encodeShareParams(entries: Record<string, string | number>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(entries)) {
    search.set(key, String(value));
  }
  return search.toString();
}
