import { MathEngineError, isFiniteNumber } from '@toan1/math-engine';

export const GEOMETRY_CONFIG_SCHEMA_VERSION = 1 as const;
export const MAX_GEOMETRY_POINTS = 32;
export const MAX_GEOMETRY_SHAPES = 48;

export interface GeoPoint {
  id: string;
  label: string;
  x: number;
  y: number;
}

export type GeoShape =
  | { id: string; kind: 'segment'; fromId: string; toId: string; color?: string }
  | { id: string; kind: 'line'; fromId: string; toId: string; color?: string }
  | { id: string; kind: 'vector'; fromId: string; toId: string; color?: string }
  | { id: string; kind: 'circle'; centerId: string; radiusPointId: string; color?: string };

export interface SerializedGeometryConfig {
  schemaVersion: typeof GEOMETRY_CONFIG_SCHEMA_VERSION;
  points: readonly GeoPoint[];
  shapes: readonly GeoShape[];
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function distanceBetween(
  a: Pick<GeoPoint, 'x' | 'y'>,
  b: Pick<GeoPoint, 'x' | 'y'>,
): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function midpointOf(
  a: Pick<GeoPoint, 'x' | 'y'>,
  b: Pick<GeoPoint, 'x' | 'y'>,
): { x: number; y: number } {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

export function translatePoint<T extends { x: number; y: number }>(
  point: T,
  dx: number,
  dy: number,
): T {
  return {
    ...point,
    x: Number((point.x + dx).toFixed(4)),
    y: Number((point.y + dy).toFixed(4)),
  };
}

export function rotatePoint<T extends { x: number; y: number }>(
  point: T,
  angleDeg: number,
  center: { x: number; y: number } = { x: 0, y: 0 },
): T {
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const relX = point.x - center.x;
  const relY = point.y - center.y;
  return {
    ...point,
    x: Number((center.x + relX * cos - relY * sin).toFixed(4)),
    y: Number((center.y + relX * sin + relY * cos).toFixed(4)),
  };
}

export function validateGeometryConfig(input: unknown): SerializedGeometryConfig {
  if (!isPlainObject(input)) {
    throw new MathEngineError('INVALID_SCHEMA', 'Geometry config must be an object.');
  }

  if (input.schemaVersion !== GEOMETRY_CONFIG_SCHEMA_VERSION) {
    throw new MathEngineError(
      'INVALID_SCHEMA',
      `Unsupported geometry schemaVersion "${String(input.schemaVersion)}".`,
    );
  }

  if (!Array.isArray(input.points) || input.points.length > MAX_GEOMETRY_POINTS) {
    throw new MathEngineError(
      'INVALID_SCHEMA',
      `Geometry config points must be an array of at most ${MAX_GEOMETRY_POINTS} points.`,
    );
  }

  const pointIds = new Set<string>();
  const points: GeoPoint[] = input.points.map((raw, idx) => {
    if (!isPlainObject(raw)) {
      throw new MathEngineError('INVALID_SCHEMA', `Point at index ${idx} must be an object.`);
    }
    if (typeof raw.id !== 'string' || raw.id.trim().length === 0) {
      throw new MathEngineError('INVALID_SCHEMA', `Point at index ${idx} requires a non-empty id.`);
    }
    if (pointIds.has(raw.id)) {
      throw new MathEngineError('INVALID_SCHEMA', `Duplicate point id "${raw.id}".`);
    }
    if (typeof raw.label !== 'string' || raw.label.trim().length === 0) {
      throw new MathEngineError('INVALID_SCHEMA', `Point "${raw.id}" requires a label.`);
    }
    if (!isFiniteNumber(raw.x) || !isFiniteNumber(raw.y)) {
      throw new MathEngineError(
        'INVALID_SCHEMA',
        `Point "${raw.id}" coordinates must be finite numbers.`,
      );
    }
    pointIds.add(raw.id);
    return {
      id: raw.id,
      label: raw.label.trim(),
      x: raw.x,
      y: raw.y,
    };
  });

  if (!Array.isArray(input.shapes) || input.shapes.length > MAX_GEOMETRY_SHAPES) {
    throw new MathEngineError(
      'INVALID_SCHEMA',
      `Geometry config shapes must be an array of at most ${MAX_GEOMETRY_SHAPES} shapes.`,
    );
  }

  const shapes: GeoShape[] = input.shapes.map((raw, idx) => {
    if (!isPlainObject(raw)) {
      throw new MathEngineError('INVALID_SCHEMA', `Shape at index ${idx} must be an object.`);
    }
    if (typeof raw.id !== 'string' || raw.id.trim().length === 0) {
      throw new MathEngineError('INVALID_SCHEMA', `Shape at index ${idx} requires an id.`);
    }
    const color = typeof raw.color === 'string' && raw.color.trim() ? raw.color : undefined;

    if (raw.kind === 'segment' || raw.kind === 'line' || raw.kind === 'vector') {
      if (
        typeof raw.fromId !== 'string' ||
        typeof raw.toId !== 'string' ||
        !pointIds.has(raw.fromId) ||
        !pointIds.has(raw.toId)
      ) {
        throw new MathEngineError(
          'INVALID_SCHEMA',
          `Shape "${raw.id}" references missing point IDs.`,
        );
      }
      return {
        id: raw.id,
        kind: raw.kind,
        fromId: raw.fromId,
        toId: raw.toId,
        ...(color ? { color } : {}),
      };
    }

    if (raw.kind === 'circle') {
      if (
        typeof raw.centerId !== 'string' ||
        typeof raw.radiusPointId !== 'string' ||
        !pointIds.has(raw.centerId) ||
        !pointIds.has(raw.radiusPointId)
      ) {
        throw new MathEngineError(
          'INVALID_SCHEMA',
          `Circle "${raw.id}" references missing point IDs.`,
        );
      }
      return {
        id: raw.id,
        kind: 'circle',
        centerId: raw.centerId,
        radiusPointId: raw.radiusPointId,
        ...(color ? { color } : {}),
      };
    }

    throw new MathEngineError(
      'INVALID_SCHEMA',
      `Unsupported geometry shape kind "${String(raw.kind)}".`,
    );
  });

  return {
    schemaVersion: GEOMETRY_CONFIG_SCHEMA_VERSION,
    points,
    shapes,
  };
}

export function serializeGeometryConfig(config: SerializedGeometryConfig): string {
  return JSON.stringify(validateGeometryConfig(config));
}

export function deserializeGeometryConfig(raw: string): SerializedGeometryConfig {
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    throw new MathEngineError('INVALID_SCHEMA', 'Geometry config string cannot be empty.');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new MathEngineError('INVALID_SCHEMA', 'Geometry config is not valid JSON.');
  }

  return validateGeometryConfig(parsed);
}
