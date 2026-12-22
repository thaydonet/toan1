import { describe, expect, it } from 'vitest';
import {
  buildGraphSvgMarkup,
  computeGraphLayout,
  type GraphRenderOptions,
} from './functionGrapher.js';
import {
  INEQUALITY_PRESETS,
  clipBoundaryLineToViewport,
  computeExcludedHalfPlanePolygon,
  computeFeasiblePolygon,
  computeFeasibleVertices,
  generateHatchSegments,
  parseAllInequalities,
  parseLinearInequality,
} from './linearInequality.js';

describe('parseLinearInequality', () => {
  it('parses standard, explicit y, vertical, horizontal, Unicode, and LaTeX inequalities', () => {
    const q1 = parseLinearInequality({
      id: '1',
      expression: '2x + y <= 4',
      color: '#1d4ed8',
      visible: true,
    });
    expect(q1.error).toBeUndefined();
    expect(q1.a).toBeCloseTo(2, 6);
    expect(q1.b).toBeCloseTo(1, 6);
    expect(q1.c).toBeCloseTo(4, 6);
    expect(q1.op).toBe('<=');
    expect(q1.strict).toBe(false);
    expect(q1.displayEquation).toBe('2x + y ≤ 4');

    const q2 = parseLinearInequality({
      id: '2',
      expression: 'y > -x + 3',
      color: '#dc2626',
      visible: true,
    });
    expect(q2.error).toBeUndefined();
    expect(q2.a).toBeCloseTo(1, 6);
    expect(q2.b).toBeCloseTo(1, 6);
    expect(q2.c).toBeCloseTo(3, 6);
    expect(q2.strict).toBe(true);

    const q3 = parseLinearInequality({
      id: '3',
      expression: 'x ≥ 0',
      color: '#059669',
      visible: true,
    });
    expect(q3.error).toBeUndefined();
    expect(q3.a).toBeCloseTo(1, 6);
    expect(q3.b).toBeCloseTo(0, 6);
    expect(q3.c).toBeCloseTo(0, 6);
    expect(q3.op).toBe('>=');

    const q4 = parseLinearInequality({
      id: '4',
      expression: String.raw`x - 2y \le 6`,
      color: '#7c3aed',
      visible: true,
    });
    expect(q4.error).toBeUndefined();
    expect(q4.a).toBeCloseTo(1, 6);
    expect(q4.b).toBeCloseTo(-2, 6);
    expect(q4.c).toBeCloseTo(6, 6);
  });

  it('rejects nonlinear, chained, missing-operator, and unknown-variable inputs', () => {
    expect(
      parseLinearInequality({ id: 'a', expression: 'x^2 + y <= 4', color: '#000', visible: true })
        .error,
    ).toContain('bậc nhất');

    expect(
      parseLinearInequality({ id: 'b', expression: '0 <= x <= 4', color: '#000', visible: true })
        .error,
    ).toContain('tách thành 2');

    expect(
      parseLinearInequality({ id: 'c', expression: '2x + y = 4', color: '#000', visible: true })
        .error,
    ).toContain('Thiếu dấu bất đẳng thức');

    expect(
      parseLinearInequality({ id: 'd', expression: 'x + z <= 1', color: '#000', visible: true })
        .error,
    ).toContain('2 ẩn x, y');
  });

  it('parses every INEQUALITY_PRESET cleanly without errors', () => {
    for (const preset of INEQUALITY_PRESETS) {
      const parsed = parseAllInequalities(
        preset.items.map((item, idx) => ({
          id: `${preset.id}-${idx}`,
          expression: item.expression,
          color: item.color,
          visible: true,
        })),
      );
      for (const q of parsed) {
        expect(q.error, `${preset.id}: ${q.expression}`).toBeUndefined();
      }
    }
  });
});

describe('feasible polygon, vertices, hatching, and SVG rendering', () => {
  it('computes exact feasible polygon and 4 textbook vertices for the Grade 10 optimization system', () => {
    const vp = { xMin: -2, xMax: 6, yMin: -2, yMax: 6 };
    const parsed = parseAllInequalities([
      { id: '1', expression: 'x >= 0', color: '#059669', visible: true },
      { id: '2', expression: 'y >= 0', color: '#0891b2', visible: true },
      { id: '3', expression: 'x + y <= 4', color: '#1d4ed8', visible: true },
      { id: '4', expression: '2x + y <= 6', color: '#dc2626', visible: true },
    ]);

    const poly = computeFeasiblePolygon(parsed, vp);
    expect(poly.length).toBe(4);

    const vertices = computeFeasibleVertices(parsed, vp);
    expect(vertices.map((v) => v.label)).toEqual(['(0; 0)', '(0; 4)', '(2; 2)', '(3; 0)']);
    expect(vertices.every((v) => v.closed)).toBe(true);
  });

  it('marks vertices on strict boundaries as open and detects infeasible systems', () => {
    const vp = { xMin: -2, xMax: 6, yMin: -2, yMax: 6 };
    const openSys = parseAllInequalities([
      { id: '1', expression: 'x >= 0', color: '#1d4ed8', visible: true },
      { id: '2', expression: 'y > 1', color: '#dc2626', visible: true },
    ]);
    const openVerts = computeFeasibleVertices(openSys, vp);
    expect(openVerts).toHaveLength(1);
    expect(openVerts[0]?.label).toBe('(0; 1)');
    expect(openVerts[0]?.closed).toBe(false);

    const emptySys = parseAllInequalities([
      { id: '1', expression: 'x <= 1', color: '#1d4ed8', visible: true },
      { id: '2', expression: 'x >= 3', color: '#dc2626', visible: true },
    ]);
    expect(computeFeasiblePolygon(emptySys, vp)).toHaveLength(0);
  });

  it('clips boundary lines and generates diagonal hatch segments for excluded half-planes', () => {
    const vp = { xMin: -3, xMax: 6, yMin: -3, yMax: 6 };
    const q = parseLinearInequality({
      id: '1',
      expression: '2x + y <= 4',
      color: '#1d4ed8',
      visible: true,
    });
    const seg = clipBoundaryLineToViewport(q, vp);
    expect(seg).not.toBeNull();
    expect(seg![0].x * 2 + seg![0].y).toBeCloseTo(4, 5);
    expect(seg![1].x * 2 + seg![1].y).toBeCloseTo(4, 5);

    const excluded = computeExcludedHalfPlanePolygon(q, vp);
    expect(excluded.length).toBeGreaterThanOrEqual(3);

    const hatch = generateHatchSegments(
      [
        { x: 0, y: 0 },
        { x: 100, y: 0 },
        { x: 100, y: 100 },
        { x: 0, y: 100 },
      ],
      45,
      10,
    );
    expect(hatch.length).toBeGreaterThan(5);
  });

  it('renders both SGK hatching mode and direct fill mode cleanly in SVG export', () => {
    const vp = { xMin: -2, xMax: 6, yMin: -2, yMax: 6 };
    const ineqs = parseAllInequalities([
      { id: '1', expression: 'x >= 0', color: '#059669', visible: true },
      { id: '2', expression: 'y >= 0', color: '#0891b2', visible: true },
      { id: '3', expression: 'x + y < 4', color: '#1d4ed8', visible: true },
    ]);

    const sgkOptions: GraphRenderOptions = {
      width: 800,
      height: 600,
      gridStyle: 'solid',
      showTicks: true,
      showLegend: true,
      showOrigin: true,
      inequalityScene: {
        inequalities: ineqs,
        shadingMode: 'sgk',
        showVertices: true,
      },
      xLabel: 'x',
      yLabel: 'y',
    };
    const layout = computeGraphLayout(vp, sgkOptions);
    const sgkSvg = buildGraphSvgMarkup([], layout, sgkOptions);
    expect(sgkSvg).toContain('opacity="0.34"'); // hatch paths
    expect(sgkSvg).toContain('stroke-dasharray="7 5"'); // strict `<` boundary
    expect(sgkSvg).toContain('(0; 4)');
    expect(sgkSvg).toContain('(4; 0)');
    expect(sgkSvg).toContain('x + y &lt; 4');

    const fillOptions: GraphRenderOptions = {
      ...sgkOptions,
      inequalityScene: {
        inequalities: ineqs,
        shadingMode: 'fill',
        showVertices: false,
      },
    };
    const fillSvg = buildGraphSvgMarkup([], layout, fillOptions);
    expect(fillSvg).toContain('rgba(13,148,136,0.20)');
    expect(fillSvg).not.toContain('opacity="0.34"');
    expect(fillSvg).not.toContain('(0; 4)');
  });
});
