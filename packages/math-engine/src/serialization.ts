import { parseExpression } from './expression.js';
import { MathEngineError, assertValidRange, isFiniteNumber } from './validation.js';

export const MATH_CONFIG_SCHEMA_VERSION = 1 as const;

export interface GraphCurveConfig {
  id: string;
  expression: string;
  color?: string;
}

export interface GraphViewport {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

export interface SerializedGraphConfig {
  schemaVersion: typeof MATH_CONFIG_SCHEMA_VERSION;
  viewport: GraphViewport;
  curves: readonly GraphCurveConfig[];
  params?: Readonly<Record<string, number>>;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function validateGraphConfig(input: unknown): SerializedGraphConfig {
  if (!isPlainObject(input)) {
    throw new MathEngineError('INVALID_SCHEMA', 'Graph config must be an object.');
  }

  if (input.schemaVersion !== MATH_CONFIG_SCHEMA_VERSION) {
    throw new MathEngineError(
      'INVALID_SCHEMA',
      `Unsupported schemaVersion "${String(input.schemaVersion)}". Expected ${MATH_CONFIG_SCHEMA_VERSION}.`,
    );
  }

  if (!isPlainObject(input.viewport)) {
    throw new MathEngineError('INVALID_SCHEMA', 'Graph config requires a viewport object.');
  }

  const xMin = input.viewport.xMin as number;
  const xMax = input.viewport.xMax as number;
  const yMin = input.viewport.yMin as number;
  const yMax = input.viewport.yMax as number;
  assertValidRange(xMin, xMax, 'Viewport X');
  assertValidRange(yMin, yMax, 'Viewport Y');

  if (!Array.isArray(input.curves) || input.curves.length === 0 || input.curves.length > 16) {
    throw new MathEngineError(
      'INVALID_SCHEMA',
      'Graph config requires between 1 and 16 curve entries.',
    );
  }

  const curves: GraphCurveConfig[] = input.curves.map((item, index) => {
    if (!isPlainObject(item)) {
      throw new MathEngineError('INVALID_SCHEMA', `Curve at index ${index} must be an object.`);
    }
    if (typeof item.id !== 'string' || item.id.trim().length === 0) {
      throw new MathEngineError(
        'INVALID_SCHEMA',
        `Curve at index ${index} requires a non-empty id.`,
      );
    }
    if (typeof item.expression !== 'string') {
      throw new MathEngineError(
        'INVALID_SCHEMA',
        `Curve "${item.id}" requires an expression string.`,
      );
    }
    parseExpression(item.expression);
    if (item.color !== undefined && typeof item.color !== 'string') {
      throw new MathEngineError('INVALID_SCHEMA', `Curve "${item.id}" color must be a string.`);
    }
    return {
      id: item.id.trim(),
      expression: item.expression,
      ...(item.color ? { color: item.color } : {}),
    };
  });

  let params: Record<string, number> | undefined;
  if (input.params !== undefined) {
    if (!isPlainObject(input.params)) {
      throw new MathEngineError('INVALID_SCHEMA', 'Graph config params must be an object.');
    }
    params = {};
    for (const [key, val] of Object.entries(input.params)) {
      if (!/^[a-zA-Z][a-zA-Z0-9]*$/.test(key) || !isFiniteNumber(val)) {
        throw new MathEngineError('INVALID_SCHEMA', `Invalid parameter "${key}" in graph config.`);
      }
      params[key] = val;
    }
  }

  return {
    schemaVersion: MATH_CONFIG_SCHEMA_VERSION,
    viewport: { xMin, xMax, yMin, yMax },
    curves,
    ...(params ? { params } : {}),
  };
}

export function serializeGraphConfig(config: SerializedGraphConfig): string {
  const validated = validateGraphConfig(config);
  return JSON.stringify(validated);
}

export function deserializeGraphConfig(raw: string): SerializedGraphConfig {
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    throw new MathEngineError('INVALID_SCHEMA', 'Serialized config string cannot be empty.');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new MathEngineError('INVALID_SCHEMA', 'Serialized config is not valid JSON.');
  }

  return validateGraphConfig(parsed);
}
