export interface Point2D {
  x: number;
  y: number;
}

export interface TangentSegment {
  p1: Point2D;
  p2: Point2D;
  y0: number;
  slope: number;
}

/**
 * Evaluates f(x) = a * sin(b * x + c).
 */
export function evaluateWave(
  x: number,
  amplitude: number,
  frequency: number,
  phase: number,
): number {
  return amplitude * Math.sin(frequency * x + phase);
}

/**
 * Evaluates the exact derivative f'(x) = a * b * cos(b * x + c).
 */
export function evaluateWaveDerivative(
  x: number,
  amplitude: number,
  frequency: number,
  phase: number,
): number {
  return amplitude * frequency * Math.cos(frequency * x + phase);
}

/**
 * Samples points evenly across [minX, maxX] for rendering an SVG polyline.
 */
export function sampleWavePoints(
  amplitude: number,
  frequency: number,
  phase: number,
  minX: number,
  maxX: number,
  steps = 120,
): Point2D[] {
  const safeSteps = Math.max(2, Math.floor(steps));
  const points: Point2D[] = [];
  const span = maxX - minX;

  for (let i = 0; i <= safeSteps; i += 1) {
    const x = minX + (span * i) / safeSteps;
    points.push({
      x,
      y: evaluateWave(x, amplitude, frequency, phase),
    });
  }

  return points;
}

/**
 * Computes the tangent line segment centered at x0 with horizontal half-span.
 */
export function computeTangentSegment(
  x0: number,
  amplitude: number,
  frequency: number,
  phase: number,
  halfSpan = 1.35,
): TangentSegment {
  const y0 = evaluateWave(x0, amplitude, frequency, phase);
  const slope = evaluateWaveDerivative(x0, amplitude, frequency, phase);

  const x1 = x0 - halfSpan;
  const x2 = x0 + halfSpan;

  return {
    p1: { x: x1, y: y0 + slope * (x1 - x0) },
    p2: { x: x2, y: y0 + slope * (x2 - x0) },
    y0,
    slope,
  };
}
