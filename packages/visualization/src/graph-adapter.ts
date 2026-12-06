import {
  MathEngineError,
  sampleFunction,
  type SamplePoint,
  type SerializedGraphConfig,
} from '@toan1/math-engine';

export interface GraphSeriesRenderData {
  id: string;
  expression: string;
  color: string;
  segments: readonly (readonly SamplePoint[])[];
  error?: string;
}

export const DEFAULT_SERIES_COLORS: readonly string[] = [
  '#56c8ff',
  '#8b7cff',
  '#54d6a0',
  '#ffc46b',
  '#ff7185',
  '#a5f3fc',
];

/**
 * Samples every curve in a graph configuration independently so one invalid expression
 * reports an isolated error without breaking other curves.
 */
export function buildGraphScene(
  config: Pick<SerializedGraphConfig, 'viewport' | 'curves' | 'params'>,
  samples = 240,
): GraphSeriesRenderData[] {
  return config.curves.map((curve, idx) => {
    const color = curve.color ?? DEFAULT_SERIES_COLORS[idx % DEFAULT_SERIES_COLORS.length]!;
    try {
      const sampled = sampleFunction(curve.expression, {
        variable: 'x',
        min: config.viewport.xMin,
        max: config.viewport.xMax,
        samples,
        params: config.params,
        maxAbsValue: 500,
      });

      return {
        id: curve.id,
        expression: curve.expression,
        color,
        segments: sampled.segments,
      };
    } catch (err) {
      return {
        id: curve.id,
        expression: curve.expression,
        color,
        segments: [],
        error: err instanceof MathEngineError ? err.message : 'Không thể lấy mẫu biểu thức này.',
      };
    }
  });
}
