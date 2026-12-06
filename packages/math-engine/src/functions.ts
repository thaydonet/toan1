import { evaluateAst, parseExpression, type ParsedExpression } from './expression.js';
import {
  MAX_SAMPLES,
  MathEngineError,
  assertFiniteNumber,
  assertValidRange,
} from './validation.js';

export interface SamplePoint {
  x: number;
  y: number;
}

export interface SampleOptions {
  variable?: string;
  min: number;
  max: number;
  samples?: number;
  params?: Readonly<Record<string, number>>;
  maxAbsValue?: number;
}

export interface SampledFunctionResult {
  points: readonly (SamplePoint | null)[];
  segments: readonly (readonly SamplePoint[])[];
  validCount: number;
  domainGaps: number;
  minY: number | null;
  maxY: number | null;
}

/**
 * Samples a real-valued function across [min, max], splitting segments across domain gaps
 * and probable vertical asymptotes so graphing renderers do not connect discontinuities.
 */
export function sampleFunction(
  expr: ParsedExpression | string,
  options: SampleOptions,
): SampledFunctionResult {
  const parsed = typeof expr === 'string' ? parseExpression(expr) : expr;
  const variable = options.variable ?? 'x';
  const samples = options.samples ?? 240;
  const maxAbsValue = options.maxAbsValue ?? 1e4;

  assertValidRange(options.min, options.max, 'Sampling');
  assertFiniteNumber(maxAbsValue, 'maxAbsValue');

  if (!Number.isInteger(samples) || samples < 2 || samples > MAX_SAMPLES) {
    throw new MathEngineError(
      'LIMIT_EXCEEDED',
      `samples must be an integer between 2 and ${MAX_SAMPLES}.`,
    );
  }

  const points: (SamplePoint | null)[] = [];
  const segments: SamplePoint[][] = [];
  let currentSegment: SamplePoint[] = [];
  let validCount = 0;
  let domainGaps = 0;
  let minY: number | null = null;
  let maxY: number | null = null;

  const span = options.max - options.min;
  const baseScope: Record<string, number> = { ...(options.params ?? {}) };

  const flushSegment = () => {
    if (currentSegment.length > 0) {
      segments.push(currentSegment);
      currentSegment = [];
    }
  };

  for (let i = 0; i <= samples; i += 1) {
    const x = options.min + (span * i) / samples;
    baseScope[variable] = x;
    const y = evaluateAst(parsed.ast, baseScope);

    if (!Number.isFinite(y) || Math.abs(y) > maxAbsValue) {
      points.push(null);
      domainGaps += 1;
      flushSegment();
      continue;
    }

    const prev = currentSegment[currentSegment.length - 1];
    if (prev) {
      const jump = Math.abs(y - prev.y);
      const crossesZeroSignFlip = prev.y * y < 0 && jump > 20;
      if (crossesZeroSignFlip) {
        flushSegment();
      }
    }

    const pt: SamplePoint = { x, y };
    points.push(pt);
    currentSegment.push(pt);
    validCount += 1;
    minY = minY === null ? y : Math.min(minY, y);
    maxY = maxY === null ? y : Math.max(maxY, y);
  }

  flushSegment();

  return {
    points,
    segments,
    validCount,
    domainGaps,
    minY,
    maxY,
  };
}
