import { beforeAll, describe, expect, it } from 'vitest';
import { analyzeFunctionForGraph } from './graph';
import { loadCore } from './libs';
import type { ComputeResult } from './types';

let compute: (raw: string) => ComputeResult;

beforeAll(async () => {
  await loadCore();
  ({ compute } = await import('./engine'));
});

describe('graph: analyzeFunctionForGraph', () => {
  it('x^3 - 3x có CĐ(-1; 2), CT(1; -2), 3 giao Ox và bảng biến thiên up/down/up', () => {
    const spec = analyzeFunctionForGraph('x^3 - 3*x', 'x', { includeVariationTable: true });
    expect(spec).not.toBeNull();
    expect(spec!.extrema).toHaveLength(2);
    expect(spec!.extrema!.find((e) => e.kind === 'max')?.x).toBeCloseTo(-1, 2);
    expect(spec!.extrema!.find((e) => e.kind === 'max')?.y).toBeCloseTo(2, 2);
    expect(spec!.extrema!.find((e) => e.kind === 'min')?.x).toBeCloseTo(1, 2);
    expect(spec!.extrema!.find((e) => e.kind === 'min')?.y).toBeCloseTo(-2, 2);
    expect(spec!.xIntercepts?.length).toBe(3);
    expect(spec!.variationTable?.intervals.map((iv) => iv.trend)).toEqual(['up', 'down', 'up']);
  });

  it('(2x + 1)/(x - 1) có TCĐ x = 1, TCN y = 2 và điểm gián đoạn trong bảng biến thiên', () => {
    const spec = analyzeFunctionForGraph('(2*x + 1)/(x - 1)', 'x', { includeVariationTable: true });
    expect(spec).not.toBeNull();
    expect(spec!.asymptotes?.vertical).toContain(1);
    expect(spec!.asymptotes?.horizontal).toBeCloseTo(2, 2);
    expect(
      spec!.variationTable?.points.some((p) => p.isDiscontinuity && Math.abs(p.x - 1) < 1e-2),
    ).toBe(true);
  });

  it('x^2 - 4 có CT(0; -4) và nghiệm -2, 2', () => {
    const spec = analyzeFunctionForGraph('x^2 - 4', 'x', { includeVariationTable: true });
    expect(spec).not.toBeNull();
    expect(spec!.extrema).toHaveLength(1);
    expect(spec!.extrema![0]?.kind).toBe('min');
    expect(spec!.extrema![0]?.x).toBeCloseTo(0, 2);
    expect(spec!.extrema![0]?.y).toBeCloseTo(-4, 2);
    expect(spec!.xIntercepts).toEqual([-2, 2]);
  });
});

describe('visual: tích hợp end-to-end qua compute()', () => {
  it('khảo sát x^3 - 3x trả về đồ thị kèm bảng biến thiên', () => {
    const r = compute('khảo sát x^3 - 3x');
    expect(r.error).toBeFalsy();
    expect(r.visual?.kind).toBe('function');
    if (r.visual?.kind === 'function') {
      expect(r.visual.variationTable).toBeDefined();
      expect(r.visual.extrema?.length).toBe(2);
    }
  });

  it('đồ thị sin(x) trả về spec function hợp lệ', () => {
    const r = compute('đồ thị sin(x)');
    expect(r.error).toBeFalsy();
    expect(r.visual?.kind).toBe('function');
  });

  it('vecto A(1,2), B(3,4) trả về geometry 2D có điểm và vectơ', () => {
    const r = compute('vecto A(1,2), B(3,4)');
    expect(r.error).toBeFalsy();
    expect(r.visual?.kind).toBe('geometry');
    if (r.visual?.kind === 'geometry') {
      expect(r.visual.dim).toBe(2);
      expect(r.visual.points).toHaveLength(2);
      expect(r.visual.vectors).toHaveLength(1);
    }
  });

  it('trọng tâm A(1,2,3), B(4,5,6), C(7,8,9) trả về geometry 3D có tam giác và đường trung tuyến', () => {
    const r = compute('trọng tâm A(1,2,3), B(4,5,6), C(7,8,9)');
    expect(r.error).toBeFalsy();
    expect(r.visual?.kind).toBe('geometry');
    if (r.visual?.kind === 'geometry') {
      expect(r.visual.dim).toBe(3);
      expect(r.visual.points).toHaveLength(4);
      expect(r.visual.segments?.length).toBe(6);
    }
  });
});
