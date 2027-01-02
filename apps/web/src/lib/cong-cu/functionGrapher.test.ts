import { describe, expect, it } from 'vitest';
import {
  GRAPH_PRESETS,
  TIKZ_CURVE_COLORS,
  buildGraphSvgMarkup,
  clipAsymptoteToViewport,
  computeGraphLayout,
  computeNiceTickStep,
  detectRationalAsymptotes,
  evaluateFunctionAtX,
  formatExactNumber,
  formatLinearEquation,
  formatTickNumber,
  preprocessGraphExpression,
  sampleAllFunctions,
  sampleGraphFunction,
  type GraphRenderOptions,
} from './functionGrapher.js';

describe('preprocessGraphExpression', () => {
  it('strips leading y = / f(x) = and normalizes Unicode math symbols', () => {
    expect(preprocessGraphExpression('y = x² − 2x + 1')).toBe('x^2 - 2x + 1');
    expect(preprocessGraphExpression('f(x) = 2×x³ · π')).toBe('2*x^3 * pi');
    expect(preprocessGraphExpression('y1 = √x + √(x+1)')).toBe('sqrt(x) + sqrt(x+1)');
  });

  it('converts absolute value bars cleanly including adjacent and nested bars', () => {
    expect(preprocessGraphExpression('|x - 1|')).toBe('abs(x - 1)');
    expect(preprocessGraphExpression('|x - 1| + |x + 2|')).toBe('abs(x - 1) + abs(x + 2)');
    expect(preprocessGraphExpression('|x - |x - 1||')).toBe('abs(x - abs(x - 1))');
    expect(preprocessGraphExpression('2|x|')).toBe('2*abs(x)');
    expect(preprocessGraphExpression('|x-1||x+2|')).toBe('abs(x-1)*abs(x+2)');
    expect(preprocessGraphExpression('sin|x|')).toBe('sin(abs(x))');
  });

  it('converts Vietnamese trig/log aliases and basic LaTeX', () => {
    expect(preprocessGraphExpression('tg(x)')).toBe('tan(x)');
    expect(preprocessGraphExpression('cot(x)')).toBe('(1/tan(x))');
    expect(preprocessGraphExpression('log_2(x)')).toBe('log2(x)');
    expect(preprocessGraphExpression('log_10(x)')).toBe('log10(x)');
    expect(preprocessGraphExpression('log_{3}(x+1)')).toBe('(ln(x+1)/ln(3))');
    expect(preprocessGraphExpression(String.raw`\frac{2x-1}{x-1}`)).toBe('((2x-1)/(x-1))');
    expect(preprocessGraphExpression(String.raw`\sqrt{x+1}`)).toBe('sqrt(x+1)');
    expect(preprocessGraphExpression(String.raw`\left|x-2\right| + \pi`)).toBe('abs(x-2) + pi');
  });

  it('throws clear Vietnamese errors on empty input, unbalanced |, or unknown variables', () => {
    expect(() => preprocessGraphExpression('   ')).toThrow();
    expect(() => preprocessGraphExpression('|x - 1')).toThrow(/Thiếu dấu đóng \|/);
    expect(() => sampleGraphFunction('a*x + 1', { xMin: -5, xMax: 5, yMin: -5, yMax: 5 })).toThrow(
      /chỉ hỗ trợ biến x/,
    );
  });
});

describe('sampleGraphFunction & asymptote/domain handling', () => {
  it('evaluates polynomials and sharp corners accurately', () => {
    expect(evaluateFunctionAtX('x^3 - 3x^2 + 1', 0)).toBeCloseTo(1, 6);
    expect(evaluateFunctionAtX('x^3 - 3x^2 + 1', 2)).toBeCloseTo(-3, 6);
    expect(evaluateFunctionAtX('|x - 1|', 1)).toBeCloseTo(0, 6);
    expect(evaluateFunctionAtX('|x - 1|', -1)).toBeCloseTo(2, 6);

    const absResult = sampleGraphFunction('|x - 1|', { xMin: -3, xMax: 5, yMin: -1, yMax: 5 });
    expect(absResult.segments).toHaveLength(1);
    expect(absResult.segments[0]!.length).toBeGreaterThan(200);
  });

  it('splits vertical asymptotes into separate segments for 1/(x-1) and tan(x)', () => {
    const rational = sampleGraphFunction('1/(x - 1)', { xMin: -4, xMax: 6, yMin: -5, yMax: 5 });
    expect(rational.segments.length).toBeGreaterThanOrEqual(2);
    // Ensure no segment crosses x = 1
    for (const seg of rational.segments) {
      const hasLeft = seg.some((p) => p.x < 1);
      const hasRight = seg.some((p) => p.x > 1);
      expect(hasLeft && hasRight).toBe(false);
    }

    const trig = sampleGraphFunction('tan(x)', { xMin: -4, xMax: 4, yMin: -5, yMax: 5 });
    expect(trig.segments.length).toBeGreaterThanOrEqual(3);
  });

  it('snaps domain boundaries for sqrt(x) and sqrt(4 - x^2)', () => {
    const sqrtX = sampleGraphFunction('sqrt(x)', { xMin: -2, xMax: 4, yMin: -1, yMax: 3 });
    expect(sqrtX.segments).toHaveLength(1);
    const first = sqrtX.segments[0]![0]!;
    expect(first.x).toBeGreaterThanOrEqual(0);
    expect(first.x).toBeLessThan(0.01);
    expect(first.y).toBeCloseTo(Math.sqrt(first.x), 5);

    const semi = sampleGraphFunction('sqrt(4 - x^2)', { xMin: -4, xMax: 4, yMin: -1, yMax: 3 });
    expect(semi.segments).toHaveLength(1);
    const start = semi.segments[0]![0]!;
    const end = semi.segments[0]![semi.segments[0]!.length - 1]!;
    expect(start.x).toBeCloseTo(-2, 2);
    expect(end.x).toBeCloseTo(2, 2);
  });

  it('isolates invalid expressions so valid curves still sample cleanly', () => {
    const res = sampleAllFunctions(
      [
        {
          id: 'bad',
          expression: '1/(x +',
          color: '#dc2626',
          visible: true,
          lineStyle: 'solid',
          strokeWidth: 2.4,
        },
        {
          id: 'good',
          expression: 'x^2',
          color: '#1d4ed8',
          visible: true,
          lineStyle: 'solid',
          strokeWidth: 2.4,
        },
      ],
      { xMin: -4, xMax: 4, yMin: -2, yMax: 6 },
    );
    expect(res[0]?.error).toBeTruthy();
    expect(res[0]?.segments).toHaveLength(0);
    expect(res[1]?.error).toBeUndefined();
    expect(res[1]?.segments.length).toBeGreaterThan(0);
  });

  it('parses and samples every GRAPH_PRESET without errors', () => {
    for (const preset of GRAPH_PRESETS) {
      const items = preset.functions.map((f, idx) => ({
        id: `${preset.id}-${idx}`,
        expression: f.expression,
        color: f.color,
        visible: true,
        lineStyle: f.lineStyle ?? 'solid',
        strokeWidth: 2.4,
      }));
      const sampled = sampleAllFunctions(items, preset.viewport);
      for (const s of sampled) {
        expect(s.error, `${preset.id}: ${s.expression}`).toBeUndefined();
        expect(s.segments.length, `${preset.id}: ${s.expression}`).toBeGreaterThan(0);
      }
    }
  });
});

describe('layout helpers & SVG export', () => {
  it('computes clean tick steps and formats numbers with typographic minus', () => {
    expect(computeNiceTickStep(10, 10)).toBe(1);
    expect(computeNiceTickStep(20, 10)).toBe(2);
    expect(computeNiceTickStep(50, 10)).toBe(5);
    expect(formatTickNumber(-0)).toBe('0');
    expect(formatTickNumber(-2)).toBe('−2');
    expect(formatTickNumber(1.50000000001)).toBe('1.5');
  });

  it('builds textbook SVG with white background, grid control, axes, O/x/y, legend, and distinct colors', () => {
    const vp = { xMin: -4, xMax: 4, yMin: -3, yMax: 5 };
    const options: GraphRenderOptions = {
      width: 800,
      height: 600,
      gridStyle: 'solid',
      showTicks: true,
      showLegend: true,
      showOrigin: true,
      xLabel: 'x',
      yLabel: 'y',
      title: 'Đồ thị <test> & mẫu',
    };
    const layout = computeGraphLayout(vp, options);
    const curves = sampleAllFunctions(
      [
        {
          id: 'c1',
          expression: 'x^2',
          color: TIKZ_CURVE_COLORS[0]!.value,
          visible: true,
          lineStyle: 'solid',
          strokeWidth: 2.4,
        },
        {
          id: 'c2',
          expression: 'x + 1',
          color: TIKZ_CURVE_COLORS[1]!.value,
          visible: true,
          lineStyle: 'dashed',
          strokeWidth: 2.4,
        },
      ],
      vp,
    );

    const svg = buildGraphSvgMarkup(curves, layout, options);
    expect(svg).toContain('fill="#ffffff"');
    expect(svg).toContain('stroke="#e2e8f0"'); // faint grid
    expect(svg).toContain('<polygon points='); // TikZ stealth arrowheads
    expect(svg).toContain('>O</text>');
    expect(svg).toContain('>x</text>');
    expect(svg).toContain('>y</text>');
    expect(svg).toContain(TIKZ_CURVE_COLORS[0]!.value);
    expect(svg).toContain(TIKZ_CURVE_COLORS[1]!.value);
    expect(svg).toContain('stroke-dasharray="7 5"');
    expect(svg).toContain('Đồ thị &lt;test&gt; &amp; mẫu');
    expect(svg).toContain('y = x^2');
    expect(svg).toContain('y = x + 1');

    const noGridSvg = buildGraphSvgMarkup(curves, layout, { ...options, gridStyle: 'none' });
    expect(noGridSvg).not.toContain('stroke="#e2e8f0"');
    expect(noGridSvg).not.toContain('stroke="#cbd5e1" stroke-width="0.85"');
  });
});

describe('symbolic rational asymptotes (Grade 12 b1/b1 & b2/b1)', () => {
  it('formats exact numbers, fractions, and linear equations cleanly', () => {
    expect(formatExactNumber(0)).toBe('0');
    expect(formatExactNumber(-1)).toBe('−1');
    expect(formatExactNumber(0.5)).toBe('1/2');
    expect(formatExactNumber(-1.5)).toBe('−3/2');
    expect(formatLinearEquation(1, -1)).toBe('y = x − 1');
    expect(formatLinearEquation(-1, 3)).toBe('y = −x + 3');
    expect(formatLinearEquation(2, -1)).toBe('y = 2x − 1');
    expect(formatLinearEquation(0.5, -1.5)).toBe('y = (1/2)x − 3/2');
  });

  it('detects vertical and horizontal asymptotes for b1/b1 functions', () => {
    const a1 = detectRationalAsymptotes('(2x - 1)/(x - 1)', '#1d4ed8');
    expect(a1.map((a) => a.label)).toEqual(['TCĐ: x = 1', 'TCN: y = 2']);
    expect(a1[0]?.color).toBe('#dc2626');

    const a2 = detectRationalAsymptotes('(x + 3)/(2x - 1)', '#1d4ed8');
    expect(a2.map((a) => a.label)).toEqual(['TCĐ: x = 1/2', 'TCN: y = 1/2']);

    // When curve itself is red, asymptotes switch to contrasting dark slate
    const aRed = detectRationalAsymptotes('(2x - 1)/(x - 1)', '#dc2626');
    expect(aRed[0]?.color).toBe('#475569');
  });

  it('detects vertical and oblique asymptotes for b2/b1 functions (fraction & split forms)', () => {
    const a1 = detectRationalAsymptotes('(x^2 - 2x + 2)/(x - 1)');
    expect(a1.map((a) => a.label)).toEqual(['TCĐ: x = 1', 'TCX: y = x − 1']);

    const a2 = detectRationalAsymptotes('(2x^2 - 3x + 2)/(x - 1)');
    expect(a2.map((a) => a.label)).toEqual(['TCĐ: x = 1', 'TCX: y = 2x − 1']);

    const a3 = detectRationalAsymptotes('(-x^2 + 2x - 3)/(x + 1)');
    expect(a3.map((a) => a.label)).toEqual(['TCĐ: x = −1', 'TCX: y = −x + 3']);

    // Split form
    const aSplit = detectRationalAsymptotes('x - 1 + 1/(x - 1)');
    expect(aSplit.map((a) => a.label)).toEqual(['TCĐ: x = 1', 'TCX: y = x − 1']);
  });

  it('cancels removable holes and returns no asymptotes for polynomials', () => {
    expect(detectRationalAsymptotes('(x^2 - 1)/(x - 1)')).toEqual([]);
    expect(detectRationalAsymptotes('x^3 - 3x^2 + 1')).toEqual([]);
    expect(detectRationalAsymptotes('sin(x)')).toEqual([]);
  });

  it('clips vertical, horizontal, and oblique asymptotes to viewport bounds', () => {
    const vp = { xMin: -4, xMax: 6, yMin: -5, yMax: 5 };
    expect(
      clipAsymptoteToViewport(
        { kind: 'vertical', x: 1, equation: 'x = 1', label: 'TCĐ: x = 1', color: '#dc2626' },
        vp,
      ),
    ).toEqual([
      { x: 1, y: -5 },
      { x: 1, y: 5 },
    ]);
    expect(
      clipAsymptoteToViewport(
        { kind: 'vertical', x: 10, equation: 'x = 10', label: 'TCĐ: x = 10', color: '#dc2626' },
        vp,
      ),
    ).toBeNull();
    expect(
      clipAsymptoteToViewport(
        { kind: 'horizontal', y: 2, equation: 'y = 2', label: 'TCN: y = 2', color: '#dc2626' },
        vp,
      ),
    ).toEqual([
      { x: -4, y: 2 },
      { x: 6, y: 2 },
    ]);
    const obliqueSeg = clipAsymptoteToViewport(
      {
        kind: 'oblique',
        m: 1,
        n: -1,
        equation: 'y = x − 1',
        label: 'TCX: y = x − 1',
        color: '#dc2626',
      },
      vp,
    );
    expect(obliqueSeg).not.toBeNull();
    expect(obliqueSeg![0].x).toBeCloseTo(-4, 6);
    expect(obliqueSeg![0].y).toBeCloseTo(-5, 6);
    expect(obliqueSeg![1].x).toBeCloseTo(6, 6);
    expect(obliqueSeg![1].y).toBeCloseTo(5, 6);
  });

  it('puts b1/b1 and b2/b1 presets first and renders their asymptotes in SVG', () => {
    expect(GRAPH_PRESETS[0]?.id).toBe('ham-b1-b1');
    expect(GRAPH_PRESETS[1]?.id).toBe('ham-b2-b1');

    const p1 = GRAPH_PRESETS[0]!;
    const p2 = GRAPH_PRESETS[1]!;
    const options: GraphRenderOptions = {
      width: 800,
      height: 600,
      gridStyle: 'solid',
      showTicks: true,
      showLegend: true,
      showOrigin: true,
      showAsymptotes: true,
      xLabel: 'x',
      yLabel: 'y',
    };

    const curves1 = sampleAllFunctions(
      p1.functions.map((f, i) => ({
        id: `p1-${i}`,
        expression: f.expression,
        color: f.color,
        visible: true,
        lineStyle: 'solid',
        strokeWidth: 2.4,
      })),
      p1.viewport,
    );
    expect(curves1[0]?.asymptotes.map((a) => a.label)).toEqual(['TCĐ: x = 1', 'TCN: y = 2']);
    const svg1 = buildGraphSvgMarkup(curves1, computeGraphLayout(p1.viewport, options), options);
    expect(svg1).toContain('stroke-dasharray="6 4"');
    expect(svg1).toContain('TCĐ: x = 1');
    expect(svg1).toContain('TCN: y = 2');

    const svg1Hidden = buildGraphSvgMarkup(curves1, computeGraphLayout(p1.viewport, options), {
      ...options,
      showAsymptotes: false,
    });
    expect(svg1Hidden).not.toContain('stroke-dasharray="6 4"');
    expect(svg1Hidden).not.toContain('TCĐ: x = 1');

    const curves2 = sampleAllFunctions(
      p2.functions.map((f, i) => ({
        id: `p2-${i}`,
        expression: f.expression,
        color: f.color,
        visible: true,
        lineStyle: 'solid',
        strokeWidth: 2.4,
      })),
      p2.viewport,
    );
    expect(curves2[0]?.asymptotes.map((a) => a.label)).toEqual(['TCĐ: x = 1', 'TCX: y = x − 1']);
    const svg2 = buildGraphSvgMarkup(curves2, computeGraphLayout(p2.viewport, options), options);
    expect(svg2).toContain('TCĐ: x = 1');
    expect(svg2).toContain('TCX: y = x − 1');
  });
});
