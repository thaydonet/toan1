import { describe, expect, it } from 'vitest';
import {
  DEMO_BUTTONS,
  SOLID_PRESETS,
  TOAN11_DEMO_SCENARIOS,
  angleAtVertex,
  angleBetweenLines,
  angleBetweenPlanes,
  angleLinePlane,
  buildDemoScenarioForPreset,
  buildGeometry3DSvgMarkup,
  buildSolid,
  computeCameraBasis,
  computeSolidCrossSection,
  computeSolidMetrics,
  distancePointLine,
  distancePointPlane,
  distancePointPoint,
  distanceSkewLines,
  generateGeometry3DTikz,
  projectPoint3D,
  resolveAuxPoints,
  resolveGeometry3DScene,
  unprojectScreenToZPlane,
  vecDot,
  vecNorm,
  vecSub,
  type SolidParams,
} from './geometry3d.js';

function centroidOf(pts: readonly (readonly [number, number, number])[]): [number, number, number] {
  const n = pts.length || 1;
  return [
    pts.reduce((s, p) => s + p[0], 0) / n,
    pts.reduce((s, p) => s + p[1], 0) / n,
    pts.reduce((s, p) => s + p[2], 0) / n,
  ];
}

describe('buildSolid & computeSolidMetrics', () => {
  it('builds all 6 presets cleanly with outward-pointing face normals', () => {
    for (const preset of SOLID_PRESETS) {
      const solid = buildSolid(preset.id, preset.defaultParams);
      expect(solid.vertices.length).toBeGreaterThanOrEqual(4);
      expect(solid.faces.length).toBeGreaterThanOrEqual(4);
      expect(solid.edges.length).toBeGreaterThanOrEqual(6);

      const g = centroidOf(solid.vertices.map((v) => v.pos));
      for (const face of solid.faces) {
        expect(vecNorm(face.normal)).toBeCloseTo(1, 6);
        expect(vecDot(face.normal, vecSub(face.center, g))).toBeGreaterThan(0);
      }
    }
  });

  it('computes exact closed-form volume and base area for every solid type', () => {
    const base: SolidParams = {
      a: 4,
      b: 3,
      h: 6,
      slantX: 0,
      slantY: 0,
      topRatio: 0.5,
      baseShape: 'rect',
      pyramidType: 'sa-perp',
      showBaseDiagonals: false,
      showAltitude: false,
    };

    // Pyramid S.ABCD with SA⊥base (rect 4x3, h=6): V = (1/3)*12*6 = 24
    const p1 = computeSolidMetrics(buildSolid('chop-tu-giac-sa', base));
    expect(p1.baseArea).toBeCloseTo(12, 6);
    expect(p1.volume).toBeCloseTo(24, 6);

    // Regular square pyramid (a=4, h=6): V = (1/3)*16*6 = 32
    const p2 = computeSolidMetrics(buildSolid('chop-tu-giac-deu', base));
    expect(p2.baseArea).toBeCloseTo(16, 6);
    expect(p2.volume).toBeCloseTo(32, 6);

    // Cube (a=b=h=4): V = 64, S_tp = 96
    const cube = computeSolidMetrics(buildSolid('hinh-hop', { ...base, a: 4, b: 4, h: 4 }));
    expect(cube.baseArea).toBeCloseTo(16, 6);
    expect(cube.volume).toBeCloseTo(64, 6);
    expect(cube.surfaceArea).toBeCloseTo(96, 6);

    // Frustum (a=4, top=2, h=6): S1=16, S2=4, V = (1/3)*6*(16+4+8) = 56
    const fr = computeSolidMetrics(
      buildSolid('chop-cut-deu', { ...base, a: 4, topRatio: 0.5, h: 6 }),
    );
    expect(fr.baseArea).toBeCloseTo(16, 6);
    expect(fr.topArea).toBeCloseTo(4, 6);
    expect(fr.volume).toBeCloseTo(56, 6);

    // Triangular prism (right-ish base a=4, b=3, h=6): S_base = 6, V = 36
    const pr = computeSolidMetrics(buildSolid('lang-tru-tam-giac', base));
    expect(pr.baseArea).toBeCloseTo(6, 6);
    expect(pr.volume).toBeCloseTo(36, 6);

    // Regular tetrahedron (a=4, h=4*sqrt(2/3))
    const tetH = 4 * Math.sqrt(2 / 3);
    const tet = computeSolidMetrics(
      buildSolid('tu-dien', { ...base, a: 4, h: tetH, pyramidType: 'regular' }),
    );
    const expectedTetV = (Math.pow(4, 3) * Math.sqrt(2)) / 12;
    expect(tet.volume).toBeCloseTo(expectedTetV, 4);
  });
});

describe('camera basis & hidden-line occlusion', () => {
  it('maintains an orthonormal camera basis across multiple yaw/pitch angles', () => {
    const angles: Array<[number, number]> = [
      [-108, 22],
      [0, 0],
      [45, 35],
      [-150, 60],
      [135, -20],
    ];
    for (const [yaw, pitch] of angles) {
      const { vCam, right, up } = computeCameraBasis(yaw, pitch);
      expect(vecNorm(vCam)).toBeCloseTo(1, 7);
      expect(vecNorm(right)).toBeCloseTo(1, 7);
      expect(vecNorm(up)).toBeCloseTo(1, 7);
      expect(vecDot(vCam, right)).toBeCloseTo(0, 7);
      expect(vecDot(vCam, up)).toBeCloseTo(0, 7);
      expect(vecDot(right, up)).toBeCloseTo(0, 7);
    }
  });

  it('marks AD and interior diagonal AC dashed for default S.ABCD at yaw=-108, pitch=22', () => {
    const preset = SOLID_PRESETS[0]!;
    const resolved = resolveGeometry3DScene({
      presetId: preset.id,
      params: { ...preset.defaultParams, showBaseDiagonals: true },
      camera: { ...preset.defaultCamera, projection: 'orthographic' },
      autoHiddenLines: true,
      showFaces: true,
      showRightAngles: true,
      showLabels: true,
      showTriad: false,
      title: '',
      auxPoints: [],
      segments: [],
      rightAngles: [],
      crossSections: [],
      shadedPlanes: [],
      labelOffsets: {},
    });

    const edgeByPair = (u: string, v: string) =>
      resolved.edges.find((e) => (e.from === u && e.to === v) || (e.from === v && e.to === u));

    expect(edgeByPair('A', 'D')?.dashed).toBe(true);
    expect(edgeByPair('A', 'C')?.dashed).toBe(true);
    expect(edgeByPair('B', 'D')?.dashed).toBe(true);

    for (const [u, v] of [
      ['S', 'A'],
      ['S', 'B'],
      ['S', 'C'],
      ['S', 'D'],
      ['A', 'B'],
      ['B', 'C'],
      ['C', 'D'],
    ] as const) {
      expect(edgeByPair(u, v)?.dashed).toBe(false);
    }
  });
});

describe('parametric auxiliary points', () => {
  it('resolves midpoint, ratio, centroid, foot-line, foot-plane, and line-intersection', () => {
    const solid = buildSolid('chop-tu-giac-sa', SOLID_PRESETS[0]!.defaultParams);
    const { points, errors } = resolveAuxPoints(solid.vertexMap, [
      { id: 'M', label: 'M', mode: 'midpoint', a: 'S', b: 'A' },
      { id: 'N', label: 'N', mode: 'ratio', a: 'S', b: 'B', t: 0.25 },
      { id: 'G', label: 'G', mode: 'centroid', a: 'S', b: 'B', c: 'C' },
      { id: 'O', label: 'O', mode: 'line-intersection', a: 'A', b: 'C', c: 'B', d: 'D' },
      { id: 'H', label: 'H', mode: 'foot-line', p: 'A', a: 'S', b: 'O' },
      { id: 'K', label: 'K', mode: 'foot-plane', p: 'A', a: 'S', b: 'B', c: 'D' },
    ]);

    expect(Object.keys(errors)).toHaveLength(0);
    expect(points.M).toEqual([0, 0, 1.9]);
    expect(points.N?.[2]).toBeCloseTo(2.85, 6);
    expect(points.G?.[0]).toBeCloseTo(4 / 3, 6);
    expect(points.O?.[0]).toBeCloseTo(2, 6);
    expect(points.O?.[1]).toBeCloseTo(-1.6, 6);
    expect(points.O?.[2]).toBeCloseTo(0, 6);

    // H is perpendicular projection of A onto SO -> AH ⊥ SO
    const dSO = vecSub(points.O!, points.S!);
    const dAH = vecSub(points.H!, points.A!);
    expect(vecDot(dSO, dAH)).toBeCloseTo(0, 6);

    // K is perpendicular projection of A onto (SBD) -> AK ⊥ (SBD)
    expect(distancePointPoint(points.A!, points.K!)).toBeCloseTo(
      distancePointPlane(points.A!, points.S!, points.B!, points.D!),
      6,
    );
  });

  it('reports clear Vietnamese errors for parallel and skew lines', () => {
    const solid = buildSolid('hinh-hop', SOLID_PRESETS[4]!.defaultParams);
    const { errors } = resolveAuxPoints(solid.vertexMap, [
      { id: 'P1', label: 'P1', mode: 'line-intersection', a: 'A', b: 'B', c: 'C', d: 'D' },
      { id: 'P2', label: 'P2', mode: 'line-intersection', a: 'A', b: 'B', c: "C'", d: "D'" },
    ]);
    // AB and CD are parallel
    expect(errors.P1).toMatch(/song song/i);
    // AB and C'D' are parallel too; test truly skew: AB and CC'
    const skew = resolveAuxPoints(solid.vertexMap, [
      { id: 'P3', label: 'P3', mode: 'line-intersection', a: 'A', b: 'B', c: 'C', d: "C'" },
    ]);
    expect(skew.errors.P3).toMatch(/chéo nhau/i);
  });
});

describe('cross-section solver', () => {
  it('computes exact square cross-section at z = h/2 of a regular square pyramid', () => {
    const solid = buildSolid('chop-tu-giac-deu', {
      ...SOLID_PRESETS[1]!.defaultParams,
      a: 4,
      h: 6,
    });
    const cs = computeSolidCrossSection(solid, [0, 0, 3], [1, 0, 3], [0, 1, 3], {
      id: 'mid',
      label: 'Mid',
      color: '#dc2626',
      opacity: 0.25,
    });
    expect(cs.error).toBeUndefined();
    expect(cs.vertices).toHaveLength(4);
    expect(cs.area).toBeCloseTo(4, 5); // (4/2)^2
    expect(cs.perimeter).toBeCloseTo(8, 5);
  });

  it('computes exact diagonal rectangle cross-section of a cube', () => {
    const solid = buildSolid('hinh-hop', {
      ...SOLID_PRESETS[4]!.defaultParams,
      a: 3,
      b: 3,
      h: 3,
    });
    const cs = computeSolidCrossSection(
      solid,
      solid.vertexMap.A!,
      solid.vertexMap.C!,
      solid.vertexMap["A'"]!,
      { id: 'diag', label: "ACC'A'", color: '#1d4ed8', opacity: 0.25 },
    );
    expect(cs.error).toBeUndefined();
    expect(cs.vertices).toHaveLength(4);
    expect(cs.area).toBeCloseTo(9 * Math.SQRT2, 5);
  });
});

describe('3D measurements', () => {
  it('computes distances and angles accurately on a unit-scaled cube', () => {
    const solid = buildSolid('hinh-hop', {
      ...SOLID_PRESETS[4]!.defaultParams,
      a: 4,
      b: 4,
      h: 4,
    });
    const v = solid.vertexMap;
    expect(distancePointPoint(v.A!, v.C!)).toBeCloseTo(4 * Math.SQRT2, 6);
    expect(distancePointLine(v.C!, v.A!, v.B!)).toBeCloseTo(4, 6);
    expect(distancePointPlane(v["A'"]!, v.A!, v.B!, v.C!)).toBeCloseTo(4, 6);
    // Skew edges AB and CC' are at distance 4
    expect(distanceSkewLines(v.A!, v.B!, v.C!, v["C'"]!)).toBeCloseTo(4, 6);
    // Parallel edges AB and CD are at distance 4
    expect(distanceSkewLines(v.A!, v.B!, v.C!, v.D!)).toBeCloseTo(4, 6);

    expect(angleAtVertex(v.B!, v.A!, v.D!)).toBeCloseTo(90, 5);
    expect(angleBetweenLines(v.A!, v.B!, v.B!, v.C!)).toBeCloseTo(90, 5);
    expect(angleLinePlane(v.A!, v["C'"]!, v.A!, v.B!, v.C!)).toBeCloseTo(
      Math.atan(1 / Math.SQRT2) * (180 / Math.PI),
      4,
    );
    expect(angleBetweenPlanes(v.A!, v.B!, v.C!, v.A!, v.B!, v["A'"]!)).toBeCloseTo(90, 5);
  });
});

describe('SVG & TikZ exports', () => {
  it('exports valid SVG and TikZ markup with sanitized primed vertex names', () => {
    const prismPreset = SOLID_PRESETS.find((p) => p.id === 'lang-tru-tam-giac')!;
    const resolved = resolveGeometry3DScene({
      presetId: prismPreset.id,
      params: prismPreset.defaultParams,
      camera: { ...prismPreset.defaultCamera, projection: 'orthographic' },
      autoHiddenLines: true,
      showFaces: true,
      showRightAngles: true,
      showLabels: true,
      showTriad: true,
      title: "Lăng trụ tam giác ABC.A'B'C'",
      auxPoints: [],
      segments: [],
      rightAngles: [],
      crossSections: [],
      shadedPlanes: [],
      labelOffsets: {},
    });

    const svg = buildGeometry3DSvgMarkup(resolved);
    expect(svg).toContain('<svg ');
    expect(svg).toContain('stroke-dasharray');
    expect(svg).toContain('</svg>');

    const tikz = generateGeometry3DTikz(resolved);
    expect(tikz).toContain(String.raw`\begin{tikzpicture}`);
    expect(tikz).toContain(String.raw`\coordinate (Ap)`);
    expect(tikz).toContain("{$A'$}");
    expect(tikz).toContain(String.raw`\draw[dashed]`);
    expect(tikz).toContain(String.raw`\end{tikzpicture}`);
  });

  it('resolves all 3 Toán 11 demo scenarios without errors', () => {
    for (const demo of TOAN11_DEMO_SCENARIOS) {
      const resolved = resolveGeometry3DScene({
        presetId: demo.presetId,
        params: demo.params,
        camera: demo.camera,
        autoHiddenLines: true,
        showFaces: true,
        showRightAngles: true,
        showLabels: true,
        showTriad: false,
        title: demo.title,
        auxPoints: demo.auxPoints,
        segments: demo.segments,
        rightAngles: demo.rightAngles,
        crossSections: demo.crossSections,
        shadedPlanes: demo.shadedPlanes,
        labelOffsets: {},
      });
      expect(Object.keys(resolved.auxErrors)).toHaveLength(0);
      for (const cs of resolved.crossSectionResults) {
        expect(cs.error).toBeUndefined();
        expect(cs.vertices.length).toBeGreaterThanOrEqual(3);
      }
    }
  });
});

describe('square base, free-drawing mode, dynamic demos, annotations & grid', () => {
  it('supports square base for chop-tu-giac-sa and hinh-hop regardless of b', () => {
    const base: SolidParams = {
      a: 5,
      b: 2,
      h: 6,
      slantX: 0,
      slantY: 0,
      topRatio: 0.5,
      baseShape: 'square',
      pyramidType: 'sa-perp',
      showBaseDiagonals: false,
      showAltitude: false,
    };
    const pyr = computeSolidMetrics(buildSolid('chop-tu-giac-sa', base));
    expect(pyr.baseArea).toBeCloseTo(25, 6);
    expect(pyr.volume).toBeCloseTo((25 * 6) / 3, 6);

    const box = computeSolidMetrics(buildSolid('hinh-hop', base));
    expect(box.baseArea).toBeCloseTo(25, 6);
    expect(box.volume).toBeCloseTo(150, 6);
  });

  it('supports blank free-drawing mode (tu-do) and round-trips unprojectScreenToZPlane', () => {
    const resolved = resolveGeometry3DScene({
      presetId: 'tu-do',
      params: SOLID_PRESETS[0]!.defaultParams,
      camera: { yaw: -110, pitch: 25, zoom: 1, projection: 'orthographic' },
      autoHiddenLines: true,
      showGrid: true,
      showFaces: true,
      showRightAngles: true,
      showLabels: true,
      showTriad: true,
      title: '',
      auxPoints: [
        { id: 'A', label: 'A', mode: 'free', coords: [1.5, -1, 0] },
        { id: 'B', label: 'B', mode: 'free', coords: [-2, 1.5, 2] },
      ],
      segments: [{ id: 's1', from: 'A', to: 'B', style: 'solid', color: '#0284c7' }],
      rightAngles: [],
      crossSections: [],
      shadedPlanes: [],
      labelOffsets: {},
    });

    expect(resolved.solid.vertices).toHaveLength(0);
    expect(resolved.vertices).toHaveLength(2);
    expect(Number.isFinite(resolved.scale)).toBe(true);
    expect(resolved.edges).toHaveLength(1);

    // Round-trip orthographic unprojection
    const target: [number, number, number] = [2.5, -1.5, 2];
    const proj = projectPoint3D(
      target,
      resolved.sceneCenter,
      resolved.basis,
      resolved.scale,
      resolved.cx,
      resolved.cy,
      'orthographic',
    );
    const back = unprojectScreenToZPlane(
      proj.screen[0],
      proj.screen[1],
      2,
      resolved.sceneCenter,
      resolved.basis,
      resolved.scale,
      resolved.cx,
      resolved.cy,
      'orthographic',
      0,
    );
    expect(back).not.toBeNull();
    expect(back![0]).toBeCloseTo(2.5, 2);
    expect(back![1]).toBeCloseTo(-1.5, 2);
    expect(back![2]).toBeCloseTo(2, 2);
  });

  it('builds valid dynamic demos for all 6 presets x 3 demo kinds (18 combinations)', () => {
    for (const preset of SOLID_PRESETS) {
      for (const btn of DEMO_BUTTONS) {
        const demo = buildDemoScenarioForPreset(preset.id, btn.id, preset.defaultParams);
        expect(demo.presetId).toBe(preset.id);
        const resolved = resolveGeometry3DScene({
          presetId: demo.presetId,
          params: demo.params,
          camera: demo.camera,
          autoHiddenLines: true,
          showGrid: true,
          showFaces: true,
          showRightAngles: true,
          showLabels: true,
          showTriad: false,
          title: demo.title,
          auxPoints: demo.auxPoints,
          segments: demo.segments,
          rightAngles: demo.rightAngles,
          crossSections: demo.crossSections,
          shadedPlanes: demo.shadedPlanes,
          distanceAnnotations: demo.distanceAnnotations,
          angleAnnotations: demo.angleAnnotations,
          labelOffsets: {},
        });
        expect(Object.keys(resolved.auxErrors)).toHaveLength(0);
        for (const cs of resolved.crossSectionResults) {
          expect(cs.error).toBeUndefined();
          expect(cs.vertices.length).toBeGreaterThanOrEqual(3);
        }
        for (const d of resolved.distances) {
          expect(d.error).toBeUndefined();
          expect(Number.isFinite(d.value)).toBe(true);
          expect(d.value).toBeGreaterThan(0);
        }
        for (const a of resolved.angles) {
          expect(a.error).toBeUndefined();
          expect(Number.isFinite(a.valueDeg)).toBe(true);
          expect(a.valueDeg).toBeGreaterThan(0);
        }
      }
    }
  });

  it('resolves and exports distance annotations, angle arcs, and optional faint grid', () => {
    const preset = SOLID_PRESETS[4]!; // hinh-hop
    const baseInput = {
      presetId: preset.id,
      params: { ...preset.defaultParams, a: 4, b: 4, h: 4, baseShape: 'square' as const },
      camera: { ...preset.defaultCamera, projection: 'orthographic' as const },
      autoHiddenLines: true,
      showFaces: true,
      showRightAngles: true,
      showLabels: true,
      showTriad: false,
      title: 'Cube annotations',
      auxPoints: [],
      segments: [],
      rightAngles: [],
      crossSections: [],
      shadedPlanes: [],
      distanceAnnotations: [
        {
          id: 'd-skew',
          label: "d(AB,CC')",
          kind: 'skew-lines' as const,
          points: ['A', 'B', 'C', "C'"],
          color: '#dc2626',
          showValue: true,
        },
      ],
      angleAnnotations: [
        {
          id: 'a-lp',
          label: 'φ',
          kind: 'line-plane' as const,
          points: ["A'", 'C', 'A', 'B', 'D'],
          color: '#0f766e',
          showValue: true,
        },
      ],
      labelOffsets: {},
    };

    const withGrid = resolveGeometry3DScene({ ...baseInput, showGrid: true });
    expect(withGrid.distances[0]?.value).toBeCloseTo(4, 5);
    expect(withGrid.angles[0]?.arcPoints.length).toBeGreaterThan(3);

    const svgGrid = buildGeometry3DSvgMarkup(withGrid);
    expect(svgGrid).toContain('#e2e8f0');
    expect(svgGrid).toContain('#dbeafe');
    expect(svgGrid).toContain('d(AB,CC&apos;) ≈ 4');
    expect(svgGrid).toContain('φ ≈');

    const tikz = generateGeometry3DTikz(withGrid);
    expect(tikz).toContain("d(AB,CC') ≈ 4");
    expect(tikz).toContain('φ ≈');

    const noGrid = resolveGeometry3DScene({ ...baseInput, showGrid: false });
    const svgNoGrid = buildGeometry3DSvgMarkup(noGrid);
    expect(svgNoGrid).not.toContain('stroke="#e2e8f0"');
  });

  it('keeps distance demo foot H locked to true orthogonal projection across camera rotations and base shapes', () => {
    const cases: Array<{
      presetId: (typeof SOLID_PRESETS)[number]['id'];
      patch: Partial<SolidParams>;
    }> = [
      { presetId: 'chop-tu-giac-sa', patch: { baseShape: 'square', a: 4, b: 4, h: 4 } },
      { presetId: 'chop-tu-giac-sa', patch: { baseShape: 'rect', a: 5, b: 2.5, h: 3.8 } },
      { presetId: 'chop-tu-giac-sa', patch: { baseShape: 'parallelogram', a: 4.5, b: 3, h: 4 } },
      { presetId: 'chop-tu-giac-sa', patch: { baseShape: 'trapezoid', a: 4.6, b: 2.8, h: 3.6 } },
      { presetId: 'chop-tu-giac-deu', patch: { a: 4, h: 4.2 } },
      { presetId: 'tu-dien', patch: { pyramidType: 'sa-perp', a: 4.4, b: 2.8, h: 3.8 } },
      { presetId: 'tu-dien', patch: { pyramidType: 'regular', a: 4, h: 3.5 } },
      { presetId: 'tu-dien', patch: { pyramidType: 'general', a: 4.2, b: 3.0, h: 3.6 } },
      { presetId: 'lang-tru-tam-giac', patch: { a: 4.2, b: 2.8, h: 3.6 } },
      {
        presetId: 'hinh-hop',
        patch: { baseShape: 'rect', a: 5, b: 2.5, h: 3.5, slantX: 0, slantY: 0 },
      },
      {
        presetId: 'hinh-hop',
        patch: { baseShape: 'parallelogram', a: 4.2, b: 2.8, h: 3.6, slantX: 1.2, slantY: 0.4 },
      },
      { presetId: 'chop-cut-deu', patch: { a: 4.4, topRatio: 0.5, h: 3.4 } },
    ];

    const rotations: Array<[number, number]> = [
      [-108, 22],
      [-40, 15],
      [25, 45],
      [140, 15],
    ];

    for (const { presetId, patch } of cases) {
      const preset = SOLID_PRESETS.find((p) => p.id === presetId)!;
      const demo = buildDemoScenarioForPreset(presetId, 'distance', {
        ...preset.defaultParams,
        ...patch,
      });
      for (const [yaw, pitch] of rotations) {
        const resolved = resolveGeometry3DScene({
          presetId: demo.presetId,
          params: demo.params,
          camera: { yaw, pitch, zoom: 1, projection: 'orthographic' },
          autoHiddenLines: true,
          showGrid: true,
          showFaces: true,
          showRightAngles: true,
          showLabels: true,
          showTriad: false,
          title: demo.title,
          auxPoints: demo.auxPoints,
          segments: demo.segments,
          rightAngles: demo.rightAngles,
          crossSections: demo.crossSections,
          shadedPlanes: demo.shadedPlanes,
          distanceAnnotations: demo.distanceAnnotations,
          angleAnnotations: demo.angleAnnotations,
          labelOffsets: {},
        });
        expect(Object.keys(resolved.auxErrors)).toHaveLength(0);
        const hVert = resolved.vertices.find((v) => v.id === 'H');
        const dist = resolved.distances[0];
        expect(hVert).toBeDefined();
        expect(dist).toBeDefined();
        expect(dist?.error).toBeUndefined();
        const pxErr = Math.hypot(hVert!.screen[0] - dist!.p2[0], hVert!.screen[1] - dist!.p2[1]);
        expect(pxErr).toBeLessThan(0.05);
      }
    }
  });

  it('pans the entire 3D figure rigidly when camera panX/panY change', () => {
    const preset = SOLID_PRESETS[0]!;
    const baseInput = {
      presetId: preset.id,
      params: preset.defaultParams,
      autoHiddenLines: true,
      showGrid: true,
      showFaces: true,
      showRightAngles: true,
      showLabels: true,
      showTriad: false,
      title: '',
      auxPoints: [],
      segments: [],
      rightAngles: [],
      crossSections: [],
      shadedPlanes: [],
      labelOffsets: {},
    };
    const r0 = resolveGeometry3DScene({
      ...baseInput,
      camera: { ...preset.defaultCamera, projection: 'orthographic', panX: 0, panY: 0 },
    });
    const r1 = resolveGeometry3DScene({
      ...baseInput,
      camera: { ...preset.defaultCamera, projection: 'orthographic', panX: 65, panY: -40 },
    });

    expect(r1.cx).toBeCloseTo(r0.cx + 65, 6);
    expect(r1.cy).toBeCloseTo(r0.cy - 40, 6);
    for (let i = 0; i < r0.vertices.length; i += 1) {
      expect(r1.vertices[i]!.screen[0]).toBeCloseTo(r0.vertices[i]!.screen[0] + 65, 6);
      expect(r1.vertices[i]!.screen[1]).toBeCloseTo(r0.vertices[i]!.screen[1] - 40, 6);
    }
    expect(r1.edges.map((e) => e.dashed)).toEqual(r0.edges.map((e) => e.dashed));
  });
});
