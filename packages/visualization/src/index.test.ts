import { describe, expect, it } from 'vitest';
import { MATH_CONFIG_SCHEMA_VERSION, MathEngineError } from '@toan1/math-engine';
import {
  GEOMETRY_CONFIG_SCHEMA_VERSION,
  MAX_URL_STATE_LENGTH,
  buildGraphScene,
  decodeGeometryConfigFromUrlParam,
  decodeGraphConfigFromUrlParam,
  deserializeGeometryConfig,
  distanceBetween,
  encodeGeometryConfigToUrlParam,
  encodeGraphConfigToUrlParam,
  midpointOf,
  prepareExportableSvg,
  rotatePoint,
  serializeGeometryConfig,
  translatePoint,
} from './index.js';

describe('@toan1/visualization', () => {
  it('builds graph scenes and isolates invalid expressions per curve', () => {
    const series = buildGraphScene(
      {
        viewport: { xMin: -4, xMax: 4, yMin: -3, yMax: 3 },
        curves: [
          { id: 'c1', expression: 'a*sin(x)' },
          { id: 'c2', expression: 'alert(1)' },
        ],
        params: { a: 2 },
      },
      40,
    );

    expect(series).toHaveLength(2);
    expect(series[0]!.error).toBeUndefined();
    expect(series[0]!.segments.length).toBeGreaterThanOrEqual(1);
    expect(series[1]!.segments).toHaveLength(0);
    expect(series[1]!.error).toBeTruthy();
  });

  it('serializes, deserializes, and validates geometry configs', () => {
    const raw = serializeGeometryConfig({
      schemaVersion: GEOMETRY_CONFIG_SCHEMA_VERSION,
      points: [
        { id: 'p1', label: 'A', x: 0, y: 0 },
        { id: 'p2', label: 'B', x: 3, y: 4 },
      ],
      shapes: [
        { id: 's1', kind: 'segment', fromId: 'p1', toId: 'p2' },
        { id: 's2', kind: 'circle', centerId: 'p1', radiusPointId: 'p2' },
      ],
    });

    const restored = deserializeGeometryConfig(raw);
    expect(restored.points).toHaveLength(2);
    expect(restored.shapes).toHaveLength(2);

    expect(() =>
      deserializeGeometryConfig(
        JSON.stringify({
          schemaVersion: 1,
          points: [{ id: 'p1', label: 'A', x: 0, y: 0 }],
          shapes: [{ id: 's1', kind: 'segment', fromId: 'p1', toId: 'missing' }],
        }),
      ),
    ).toThrow(MathEngineError);

    expect(() => deserializeGeometryConfig('{"schemaVersion":99}')).toThrow(MathEngineError);
  });

  it('computes pure geometry transforms and measurements accurately', () => {
    const a = { id: 'a', label: 'A', x: 0, y: 0 };
    const b = { id: 'b', label: 'B', x: 3, y: 4 };

    expect(distanceBetween(a, b)).toBe(5);
    expect(midpointOf(a, b)).toEqual({ x: 1.5, y: 2 });
    expect(translatePoint(a, 2, -1)).toMatchObject({ x: 2, y: -1 });

    const rotated = rotatePoint({ x: 1, y: 0 }, 90);
    expect(rotated.x).toBeCloseTo(0, 4);
    expect(rotated.y).toBeCloseTo(1, 4);
  });

  it('roundtrips UTF-8 Graph & Geometry configs via URL params and rejects oversized/bad payloads', () => {
    const graphParam = encodeGraphConfigToUrlParam({
      schemaVersion: MATH_CONFIG_SCHEMA_VERSION,
      viewport: { xMin: -6, xMax: 6, yMin: -4, yMax: 4 },
      curves: [{ id: 'c1', expression: 'a*sin(b*x) + c', color: '#56c8ff' }],
      params: { a: 1.5, b: 1, c: 0 },
    });
    const decodedGraph = decodeGraphConfigFromUrlParam(graphParam);
    expect(decodedGraph.curves[0]?.expression).toBe('a*sin(b*x) + c');

    const geoParam = encodeGeometryConfigToUrlParam({
      schemaVersion: GEOMETRY_CONFIG_SCHEMA_VERSION,
      points: [{ id: 'p1', label: 'Điểm A', x: 1, y: 2 }],
      shapes: [],
    });
    const decodedGeo = decodeGeometryConfigFromUrlParam(geoParam);
    expect(decodedGeo.points[0]?.label).toBe('Điểm A');

    expect(() => decodeGraphConfigFromUrlParam('x'.repeat(MAX_URL_STATE_LENGTH + 1))).toThrow(
      MathEngineError,
    );
    expect(() => decodeGeometryConfigFromUrlParam('not-valid-base64!!!')).toThrow(MathEngineError);
  });

  it('sanitizes SVG export markup by removing script tags and adding background/xmlns', () => {
    const output = prepareExportableSvg(
      '<svg viewBox="0 0 100 100"><script>alert(1)</script><circle cx="50" cy="50" r="10"/></svg>',
    );
    expect(output).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(output).toContain('data-toan1-bg="true"');
    expect(output).not.toContain('<script');
  });
});
