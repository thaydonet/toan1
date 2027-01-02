/**
 * Pure TypeScript 3D Solid Geometry Engine for Vietnamese Grade 11 (Toán 11).
 * Safe for SSR and Vitest — zero React or DOM imports required for math/SVG/TikZ.
 */

export type Vec3 = readonly [number, number, number];
export type Vec2 = readonly [number, number];

export interface ColorOption {
  readonly label: string;
  readonly value: string;
}

export const GEOMETRY3D_COLORS: readonly ColorOption[] = [
  { label: 'Đen (TikZ)', value: '#111827' },
  { label: 'Xanh lam', value: '#1d4ed8' },
  { label: 'Đỏ', value: '#dc2626' },
  { label: 'Xanh cổ vịt', value: '#0f766e' },
  { label: 'Xanh lá', value: '#15803d' },
  { label: 'Tím', value: '#7c3aed' },
  { label: 'Cam', value: '#ea580c' },
  { label: 'Hồng', value: '#db2777' },
];

export type SolidPresetId =
  | 'chop-tu-giac-sa'
  | 'chop-tu-giac-deu'
  | 'tu-dien'
  | 'lang-tru-tam-giac'
  | 'hinh-hop'
  | 'chop-cut-deu'
  | 'tu-do';

export type BaseShapeType = 'square' | 'rect' | 'parallelogram' | 'trapezoid';
export type PyramidType = 'sa-perp' | 'regular' | 'general';
export type ProjectionMode = 'orthographic' | 'perspective';
export type LineVisibilityStyle = 'auto' | 'solid' | 'dashed';

export interface SolidParams {
  a: number;
  b: number;
  h: number;
  slantX: number;
  slantY: number;
  topRatio: number;
  baseShape: BaseShapeType;
  pyramidType: PyramidType;
  showBaseDiagonals: boolean;
  showAltitude: boolean;
}

export interface SolidPresetDef {
  readonly id: SolidPresetId;
  readonly label: string;
  readonly shortLabel: string;
  readonly description: string;
  readonly defaultCamera: { readonly yaw: number; readonly pitch: number; readonly zoom: number };
  readonly defaultParams: SolidParams;
}

export const SOLID_PRESETS: readonly SolidPresetDef[] = [
  {
    id: 'chop-tu-giac-sa',
    label: 'Chóp S.ABCD (SA⊥đáy)',
    shortLabel: 'Chóp S.ABCD (SA⊥đáy)',
    description: 'Hình chóp tứ giác có cạnh bên SA vuông góc mặt đáy.',
    defaultCamera: { yaw: -108, pitch: 22, zoom: 1 },
    defaultParams: {
      a: 4.0,
      b: 3.2,
      h: 3.8,
      slantX: 0,
      slantY: 0,
      topRatio: 0.5,
      baseShape: 'rect',
      pyramidType: 'sa-perp',
      showBaseDiagonals: false,
      showAltitude: false,
    },
  },
  {
    id: 'chop-tu-giac-deu',
    label: 'Chóp đều S.ABCD',
    shortLabel: 'Chóp đều S.ABCD',
    description: 'Hình chóp tứ giác đều có tâm đáy O và đường cao SO.',
    defaultCamera: { yaw: -112, pitch: 22, zoom: 1 },
    defaultParams: {
      a: 3.6,
      b: 3.6,
      h: 3.8,
      slantX: 0,
      slantY: 0,
      topRatio: 0.5,
      baseShape: 'rect',
      pyramidType: 'regular',
      showBaseDiagonals: true,
      showAltitude: true,
    },
  },
  {
    id: 'tu-dien',
    label: 'Tứ diện S.ABC',
    shortLabel: 'Tứ diện S.ABC',
    description: 'Hình chóp tam giác / tứ diện (SA⊥đáy, đều hoặc thường).',
    defaultCamera: { yaw: -108, pitch: 20, zoom: 1 },
    defaultParams: {
      a: 4.2,
      b: 3.2,
      h: 3.8,
      slantX: 0,
      slantY: 0,
      topRatio: 0.5,
      baseShape: 'rect',
      pyramidType: 'sa-perp',
      showBaseDiagonals: false,
      showAltitude: false,
    },
  },
  {
    id: 'lang-tru-tam-giac',
    label: "Lăng trụ ABC.A'B'C'",
    shortLabel: "Lăng trụ ABC.A'B'C'",
    description: 'Hình lăng trụ tam giác đứng hoặc xiên.',
    defaultCamera: { yaw: -108, pitch: 20, zoom: 1 },
    defaultParams: {
      a: 4.0,
      b: 3.0,
      h: 3.8,
      slantX: 0,
      slantY: 0,
      topRatio: 0.5,
      baseShape: 'rect',
      pyramidType: 'sa-perp',
      showBaseDiagonals: false,
      showAltitude: false,
    },
  },
  {
    id: 'hinh-hop',
    label: 'Hình hộp / Lập phương',
    shortLabel: 'Hình hộp / Lập phương',
    description: "Hình lập phương, hình hộp chữ nhật hoặc hình hộp xiên ABCD.A'B'C'D'.",
    defaultCamera: { yaw: -115, pitch: 22, zoom: 1 },
    defaultParams: {
      a: 3.6,
      b: 3.6,
      h: 3.6,
      slantX: 0,
      slantY: 0,
      topRatio: 0.5,
      baseShape: 'square',
      pyramidType: 'sa-perp',
      showBaseDiagonals: false,
      showAltitude: false,
    },
  },
  {
    id: 'chop-cut-deu',
    label: 'Chóp cụt đều',
    shortLabel: 'Chóp cụt đều',
    description: "Hình chóp cụt tứ giác đều ABCD.A'B'C'D'.",
    defaultCamera: { yaw: -112, pitch: 22, zoom: 1 },
    defaultParams: {
      a: 4.2,
      b: 4.2,
      h: 3.2,
      slantX: 0,
      slantY: 0,
      topRatio: 0.5,
      baseShape: 'rect',
      pyramidType: 'regular',
      showBaseDiagonals: true,
      showAltitude: true,
    },
  },
];

export interface CameraState {
  yaw: number;
  pitch: number;
  zoom: number;
  projection: ProjectionMode;
  panX?: number;
  panY?: number;
}

export interface CameraBasis {
  readonly vCam: Vec3;
  readonly right: Vec3;
  readonly up: Vec3;
}

export interface SolidVertex {
  readonly id: string;
  readonly label: string;
  readonly pos: Vec3;
  readonly isAux?: boolean;
}

export interface SolidFace {
  readonly id: string;
  readonly vertices: readonly string[];
  readonly normal: Vec3;
  readonly center: Vec3;
  readonly isBase?: boolean;
  readonly isTop?: boolean;
}

export interface SolidEdge {
  readonly from: string;
  readonly to: string;
  readonly faces: readonly number[];
}

export interface RightAngleSpec {
  readonly id: string;
  readonly a: string;
  readonly vertex: string;
  readonly b: string;
  readonly color?: string;
}

export interface SegmentSpec {
  readonly id: string;
  readonly from: string;
  readonly to: string;
  readonly style: LineVisibilityStyle;
  readonly color: string;
  readonly strokeWidth?: number;
  readonly builtIn?: boolean;
}

export type AuxPointMode =
  'midpoint' | 'ratio' | 'centroid' | 'foot-line' | 'foot-plane' | 'line-intersection' | 'free';

export interface AuxPointSpec {
  readonly id: string;
  readonly label: string;
  readonly mode: AuxPointMode;
  readonly color?: string;
  // Parameters depending on mode:
  readonly a?: string;
  readonly b?: string;
  readonly c?: string;
  readonly d?: string;
  readonly p?: string;
  readonly t?: number;
  readonly coords?: Vec3;
}

export interface CrossSectionSpec {
  readonly id: string;
  readonly label: string;
  readonly points: readonly [string, string, string];
  readonly color: string;
  readonly opacity: number;
}

export interface ShadedPlaneSpec {
  readonly id: string;
  readonly label: string;
  readonly vertices: readonly string[];
  readonly color: string;
  readonly opacity: number;
}

export type DistanceAnnotationKind = 'point-point' | 'point-line' | 'point-plane' | 'skew-lines';

export interface DistanceAnnotationSpec {
  readonly id: string;
  readonly label: string;
  readonly kind: DistanceAnnotationKind;
  readonly points: readonly string[];
  readonly color: string;
  readonly showValue: boolean;
}

export type AngleAnnotationKind = 'vertex' | 'line-line' | 'line-plane' | 'plane-plane';

export interface AngleAnnotationSpec {
  readonly id: string;
  readonly label: string;
  readonly kind: AngleAnnotationKind;
  readonly points: readonly string[];
  readonly color: string;
  readonly showValue: boolean;
}

export interface ResolvedDistanceAnnotation {
  readonly id: string;
  readonly label: string;
  readonly displayText: string;
  readonly kind: DistanceAnnotationKind;
  readonly value: number;
  readonly p1: Vec2;
  readonly p2: Vec2;
  readonly labelPos: Vec2;
  readonly color: string;
  readonly dashed: boolean;
  readonly showFootDot1: boolean;
  readonly showFootDot2: boolean;
  readonly error?: string;
}

export interface ResolvedAngleAnnotation {
  readonly id: string;
  readonly label: string;
  readonly displayText: string;
  readonly kind: AngleAnnotationKind;
  readonly valueDeg: number;
  readonly vertexScreen: Vec2 | null;
  readonly arcPoints: readonly Vec2[];
  readonly labelPos: Vec2;
  readonly color: string;
  readonly error?: string;
}

export type DemoKind = 'section' | 'distance' | 'angle';

export const DEMO_BUTTONS: readonly { readonly id: DemoKind; readonly label: string }[] = [
  { id: 'section', label: 'Thiết diện' },
  { id: 'distance', label: 'Khoảng cách' },
  { id: 'angle', label: 'Góc' },
];

export interface BuiltSolid {
  readonly presetId: SolidPresetId;
  readonly vertices: SolidVertex[];
  readonly vertexMap: Record<string, Vec3>;
  readonly faces: SolidFace[];
  readonly edges: SolidEdge[];
  readonly center: Vec3;
  readonly baseIds: readonly string[];
  readonly topIds: readonly string[];
  readonly builtInAuxPoints: SolidVertex[];
  readonly builtInSegments: SegmentSpec[];
  readonly builtInRightAngles: RightAngleSpec[];
  readonly height: number;
}

export interface SolidMetrics {
  readonly baseArea: number;
  readonly topArea: number;
  readonly height: number;
  readonly surfaceArea: number;
  readonly volume: number;
}

export interface CrossSectionVertex {
  readonly coords: Vec3;
  readonly edgeLabel: string;
  readonly ratio: number;
  readonly vertexId?: string;
}

export interface CrossSectionResult {
  readonly specId: string;
  readonly label: string;
  readonly color: string;
  readonly opacity: number;
  readonly vertices: CrossSectionVertex[];
  readonly area: number;
  readonly perimeter: number;
  readonly error?: string;
}

export interface Geometry3DSceneInput {
  readonly presetId: SolidPresetId;
  readonly params: SolidParams;
  readonly camera: CameraState;
  readonly autoHiddenLines: boolean;
  readonly showGrid?: boolean;
  readonly showFaces: boolean;
  readonly showRightAngles: boolean;
  readonly showLabels: boolean;
  readonly showTriad: boolean;
  readonly title: string;
  readonly auxPoints: readonly AuxPointSpec[];
  readonly segments: readonly SegmentSpec[];
  readonly rightAngles: readonly RightAngleSpec[];
  readonly crossSections: readonly CrossSectionSpec[];
  readonly shadedPlanes: readonly ShadedPlaneSpec[];
  readonly distanceAnnotations?: readonly DistanceAnnotationSpec[];
  readonly angleAnnotations?: readonly AngleAnnotationSpec[];
  readonly labelOffsets: Record<string, Vec2>;
}

export interface ProjectedFace {
  readonly id: string;
  readonly points: readonly Vec2[];
  readonly depth: number;
  readonly frontFacing: boolean;
  readonly fillOpacity: number;
  readonly isBase: boolean;
}

export interface ProjectedEdge {
  readonly id: string;
  readonly from: string;
  readonly to: string;
  readonly p1: Vec2;
  readonly p2: Vec2;
  readonly dashed: boolean;
  readonly color: string;
  readonly strokeWidth: number;
  readonly isSolidEdge: boolean;
}

export interface ProjectedPolygonOverlay {
  readonly id: string;
  readonly label: string;
  readonly points: readonly Vec2[];
  readonly color: string;
  readonly opacity: number;
  readonly depth: number;
  readonly isCrossSection: boolean;
}

export interface ProjectedRightAngle {
  readonly id: string;
  readonly points: readonly [Vec2, Vec2, Vec2];
  readonly color: string;
  readonly dashed: boolean;
}

export interface ProjectedVertex {
  readonly id: string;
  readonly label: string;
  readonly pos3D: Vec3;
  readonly screen: Vec2;
  readonly labelPos: Vec2;
  readonly depth: number;
  readonly isAux: boolean;
  readonly color: string;
  readonly anchorHint:
    | 'above'
    | 'below'
    | 'left'
    | 'right'
    | 'above left'
    | 'above right'
    | 'below left'
    | 'below right';
}

export interface ResolvedTriad {
  readonly origin: Vec2;
  readonly xEnd: Vec2;
  readonly yEnd: Vec2;
  readonly zEnd: Vec2;
}

export interface ResolvedGeometry3DScene {
  readonly width: number;
  readonly height: number;
  readonly scale: number;
  readonly sceneCenter: Vec3;
  readonly cx: number;
  readonly cy: number;
  readonly projection: ProjectionMode;
  readonly solid: BuiltSolid;
  readonly metrics: SolidMetrics;
  readonly basis: CameraBasis;
  readonly allPoints: Record<string, Vec3>;
  readonly auxErrors: Record<string, string>;
  readonly faces: ProjectedFace[];
  readonly overlays: ProjectedPolygonOverlay[];
  readonly crossSectionResults: CrossSectionResult[];
  readonly edges: ProjectedEdge[];
  readonly rightAngles: ProjectedRightAngle[];
  readonly distances: ResolvedDistanceAnnotation[];
  readonly angles: ResolvedAngleAnnotation[];
  readonly vertices: ProjectedVertex[];
  readonly triad: ResolvedTriad | null;
  readonly title: string;
  readonly showGrid: boolean;
  readonly showFaces: boolean;
  readonly showRightAngles: boolean;
  readonly showLabels: boolean;
  readonly showTriad: boolean;
}

export interface DemoScenario {
  readonly id: string;
  readonly kind: DemoKind;
  readonly label: string;
  readonly description: string;
  readonly presetId: SolidPresetId;
  readonly params: SolidParams;
  readonly camera: CameraState;
  readonly auxPoints: readonly AuxPointSpec[];
  readonly segments: readonly SegmentSpec[];
  readonly rightAngles: readonly RightAngleSpec[];
  readonly crossSections: readonly CrossSectionSpec[];
  readonly shadedPlanes: readonly ShadedPlaneSpec[];
  readonly distanceAnnotations: readonly DistanceAnnotationSpec[];
  readonly angleAnnotations: readonly AngleAnnotationSpec[];
  readonly title: string;
}

// -----------------------------------------------------------------------------
// 3D Vector Math
// -----------------------------------------------------------------------------

const EPS = 1e-9;

export function vecAdd(a: Vec3, b: Vec3): Vec3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

export function vecSub(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

export function vecScale(a: Vec3, s: number): Vec3 {
  return [a[0] * s, a[1] * s, a[2] * s];
}

export function vecDot(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function vecCross(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

export function vecNorm(a: Vec3): number {
  return Math.hypot(a[0], a[1], a[2]);
}

export function vecNormalize(a: Vec3): Vec3 {
  const n = vecNorm(a);
  if (n < EPS) return [0, 0, 0];
  return [a[0] / n, a[1] / n, a[2] / n];
}

export function vecLerp(a: Vec3, b: Vec3, t: number): Vec3 {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

export function vecDist(a: Vec3, b: Vec3): number {
  return vecNorm(vecSub(a, b));
}

function polygonCentroid3D(pts: readonly Vec3[]): Vec3 {
  if (pts.length === 0) return [0, 0, 0];
  let x = 0;
  let y = 0;
  let z = 0;
  for (const p of pts) {
    x += p[0];
    y += p[1];
    z += p[2];
  }
  const n = pts.length;
  return [x / n, y / n, z / n];
}

function polygonArea3D(pts: readonly Vec3[]): number {
  if (pts.length < 3) return 0;
  const p0 = pts[0]!;
  let area = 0;
  for (let i = 1; i < pts.length - 1; i += 1) {
    const e1 = vecSub(pts[i]!, p0);
    const e2 = vecSub(pts[i + 1]!, p0);
    area += 0.5 * vecNorm(vecCross(e1, e2));
  }
  return area;
}

// -----------------------------------------------------------------------------
// Outward Normal Guarantee & Solid Builder
// -----------------------------------------------------------------------------

interface RawFaceDef {
  id: string;
  vertices: readonly string[];
  isBase?: boolean;
  isTop?: boolean;
}

function finalizeSolid(
  presetId: SolidPresetId,
  vertices: SolidVertex[],
  rawFaces: RawFaceDef[],
  baseIds: readonly string[],
  topIds: readonly string[],
  height: number,
  builtInAuxPoints: SolidVertex[] = [],
  builtInSegments: SegmentSpec[] = [],
  builtInRightAngles: RightAngleSpec[] = [],
): BuiltSolid {
  const vertexMap: Record<string, Vec3> = {};
  for (const v of vertices) {
    vertexMap[v.id] = v.pos;
  }

  const centroid = polygonCentroid3D(vertices.map((v) => v.pos));

  const faces: SolidFace[] = rawFaces.map((rf) => {
    let verts = [...rf.vertices];
    const pts: Vec3[] = verts.map((id) => vertexMap[id] ?? ([0, 0, 0] as Vec3));
    const faceCenter = polygonCentroid3D(pts);
    let normal: Vec3 = [0, 0, 1];
    if (pts.length >= 3) {
      const nRaw = vecCross(vecSub(pts[1]!, pts[0]!), vecSub(pts[2]!, pts[0]!));
      if (vecDot(nRaw, vecSub(faceCenter, centroid)) < 0) {
        verts = verts.reverse();
        normal = vecNormalize(vecScale(nRaw, -1));
      } else {
        normal = vecNormalize(nRaw);
      }
    }
    return {
      id: rf.id,
      vertices: verts,
      normal,
      center: faceCenter,
      isBase: rf.isBase,
      isTop: rf.isTop,
    };
  });

  // Deduplicate solid edges and track adjacent face indices
  const edgeMap = new Map<string, { from: string; to: string; faces: number[] }>();
  faces.forEach((face, fi) => {
    const n = face.vertices.length;
    for (let i = 0; i < n; i += 1) {
      const u = face.vertices[i]!;
      const v = face.vertices[(i + 1) % n]!;
      const key = u < v ? `${u}||${v}` : `${v}||${u}`;
      const existing = edgeMap.get(key);
      if (existing) {
        if (!existing.faces.includes(fi)) existing.faces.push(fi);
      } else {
        edgeMap.set(key, { from: u, to: v, faces: [fi] });
      }
    }
  });

  const edges: SolidEdge[] = Array.from(edgeMap.values());

  // Compute bounding center for clean visual framing
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const v of vertices) {
    if (v.pos[0] < minX) minX = v.pos[0];
    if (v.pos[0] > maxX) maxX = v.pos[0];
    if (v.pos[1] < minY) minY = v.pos[1];
    if (v.pos[1] > maxY) maxY = v.pos[1];
    if (v.pos[2] < minZ) minZ = v.pos[2];
    if (v.pos[2] > maxZ) maxZ = v.pos[2];
  }
  const center: Vec3 = [(minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2];

  return {
    presetId,
    vertices,
    vertexMap,
    faces,
    edges,
    center,
    baseIds,
    topIds,
    builtInAuxPoints,
    builtInSegments,
    builtInRightAngles,
    height,
  };
}

export function buildSolid(presetId: SolidPresetId, params: SolidParams): BuiltSolid {
  const a = Math.max(0.8, Number(params.a) || 3.6);
  const b = Math.max(0.8, Number(params.b) || 3.2);
  const h = Math.max(0.8, Number(params.h) || 3.8);
  const slantX = Number(params.slantX) || 0;
  const slantY = Number(params.slantY) || 0;
  const topRatio = Math.max(0.25, Math.min(0.85, Number(params.topRatio) || 0.5));

  switch (presetId) {
    case 'chop-tu-giac-sa': {
      // At yaw = -108°, pitch = 22°, A(0,0,0) is back-left, B front-left, C front-right, D back-right,
      // S directly above A. Only AD is hidden (dashed); SA, SB, SC, SD, AB, BC, CD are solid.
      const bw = params.baseShape === 'square' ? a : b;
      const vA: Vec3 = [0, 0, 0];
      let vB: Vec3 = [0, -bw, 0];
      let vC: Vec3 = [a, -bw, 0];
      const vD: Vec3 = [a, 0, 0];
      if (params.baseShape === 'parallelogram') {
        const skew = -0.22 * a;
        vB = [skew, -bw, 0];
        vC = [a + skew, -bw, 0];
      } else if (params.baseShape === 'trapezoid') {
        // Right trapezoid at A and B: AD = a, BC = 0.55a
        vC = [0.55 * a, -bw, 0];
      }
      const vS: Vec3 = [vA[0], vA[1], h];
      const vertices: SolidVertex[] = [
        { id: 'A', label: 'A', pos: vA },
        { id: 'B', label: 'B', pos: vB },
        { id: 'C', label: 'C', pos: vC },
        { id: 'D', label: 'D', pos: vD },
        { id: 'S', label: 'S', pos: vS },
      ];
      const faces: RawFaceDef[] = [
        { id: 'base', vertices: ['A', 'B', 'C', 'D'], isBase: true },
        { id: 'SAB', vertices: ['S', 'A', 'B'] },
        { id: 'SBC', vertices: ['S', 'B', 'C'] },
        { id: 'SCD', vertices: ['S', 'C', 'D'] },
        { id: 'SAD', vertices: ['S', 'A', 'D'] },
      ];
      const aux: SolidVertex[] = [];
      const segs: SegmentSpec[] = [];
      if (params.showBaseDiagonals) {
        const oPos = computeLineIntersection2DXY(vA, vC, vB, vD);
        aux.push({ id: 'O', label: 'O', pos: oPos, isAux: true });
        segs.push(
          {
            id: 'builtin-AC',
            from: 'A',
            to: 'C',
            style: 'auto',
            color: '#475569',
            strokeWidth: 1.4,
            builtIn: true,
          },
          {
            id: 'builtin-BD',
            from: 'B',
            to: 'D',
            style: 'auto',
            color: '#475569',
            strokeWidth: 1.4,
            builtIn: true,
          },
        );
      }
      const ra: RightAngleSpec[] = [
        { id: 'builtin-ra-SAB', a: 'S', vertex: 'A', b: 'B' },
        { id: 'builtin-ra-SAD', a: 'S', vertex: 'A', b: 'D' },
      ];
      if (params.baseShape !== 'parallelogram') {
        ra.push({ id: 'builtin-ra-BAD', a: 'B', vertex: 'A', b: 'D' });
      }
      return finalizeSolid(
        presetId,
        vertices,
        faces,
        ['A', 'B', 'C', 'D'],
        ['S'],
        h,
        aux,
        segs,
        ra,
      );
    }

    case 'chop-tu-giac-deu': {
      const ha = a / 2;
      const vA: Vec3 = [-ha, ha, 0];
      const vB: Vec3 = [-ha, -ha, 0];
      const vC: Vec3 = [ha, -ha, 0];
      const vD: Vec3 = [ha, ha, 0];
      const vS: Vec3 = [0, 0, h];
      const vertices: SolidVertex[] = [
        { id: 'A', label: 'A', pos: vA },
        { id: 'B', label: 'B', pos: vB },
        { id: 'C', label: 'C', pos: vC },
        { id: 'D', label: 'D', pos: vD },
        { id: 'S', label: 'S', pos: vS },
      ];
      const faces: RawFaceDef[] = [
        { id: 'base', vertices: ['A', 'B', 'C', 'D'], isBase: true },
        { id: 'SAB', vertices: ['S', 'A', 'B'] },
        { id: 'SBC', vertices: ['S', 'B', 'C'] },
        { id: 'SCD', vertices: ['S', 'C', 'D'] },
        { id: 'SAD', vertices: ['S', 'A', 'D'] },
      ];
      const aux: SolidVertex[] = [];
      const segs: SegmentSpec[] = [];
      const ra: RightAngleSpec[] = [];
      if (params.showBaseDiagonals || params.showAltitude) {
        aux.push({ id: 'O', label: 'O', pos: [0, 0, 0], isAux: true });
      }
      if (params.showBaseDiagonals) {
        segs.push(
          {
            id: 'builtin-AC',
            from: 'A',
            to: 'C',
            style: 'auto',
            color: '#475569',
            strokeWidth: 1.4,
            builtIn: true,
          },
          {
            id: 'builtin-BD',
            from: 'B',
            to: 'D',
            style: 'auto',
            color: '#475569',
            strokeWidth: 1.4,
            builtIn: true,
          },
        );
      }
      if (params.showAltitude) {
        segs.push({
          id: 'builtin-SO',
          from: 'S',
          to: 'O',
          style: 'auto',
          color: '#dc2626',
          strokeWidth: 1.6,
          builtIn: true,
        });
        ra.push({ id: 'builtin-ra-SOC', a: 'S', vertex: 'O', b: 'C' });
      }
      return finalizeSolid(
        presetId,
        vertices,
        faces,
        ['A', 'B', 'C', 'D'],
        ['S'],
        h,
        aux,
        segs,
        ra,
      );
    }

    case 'tu-dien': {
      let vA: Vec3;
      let vB: Vec3;
      let vC: Vec3;
      let vS: Vec3;
      const aux: SolidVertex[] = [];
      const segs: SegmentSpec[] = [];
      const ra: RightAngleSpec[] = [];

      if (params.pyramidType === 'regular') {
        const R = a / Math.sqrt(3);
        const hTri = (a * Math.sqrt(3)) / 2;
        vA = [-a / 2, hTri / 3, 0];
        vB = [0, -R, 0];
        vC = [a / 2, hTri / 3, 0];
        vS = [0, 0, h];
        if (params.showAltitude) {
          aux.push({ id: 'O', label: 'O', pos: [0, 0, 0], isAux: true });
          segs.push({
            id: 'builtin-SO',
            from: 'S',
            to: 'O',
            style: 'auto',
            color: '#dc2626',
            strokeWidth: 1.6,
            builtIn: true,
          });
          ra.push({ id: 'builtin-ra-SOC', a: 'S', vertex: 'O', b: 'C' });
        }
      } else if (params.pyramidType === 'general') {
        vA = [0, 0, 0];
        vB = [0.32 * a, -b, 0];
        vC = [a, 0, 0];
        const footH: Vec3 = [0.42 * a, -0.34 * b, 0];
        vS = [footH[0], footH[1], h];
        if (params.showAltitude) {
          aux.push({ id: 'H', label: 'H', pos: footH, isAux: true });
          segs.push({
            id: 'builtin-SH',
            from: 'S',
            to: 'H',
            style: 'auto',
            color: '#dc2626',
            strokeWidth: 1.6,
            builtIn: true,
          });
          ra.push({ id: 'builtin-ra-SHC', a: 'S', vertex: 'H', b: 'C' });
        }
      } else {
        // sa-perp
        vA = [0, 0, 0];
        vB = [0.22 * a, -b, 0];
        vC = [a, 0, 0];
        vS = [0, 0, h];
        ra.push(
          { id: 'builtin-ra-SAB', a: 'S', vertex: 'A', b: 'B' },
          { id: 'builtin-ra-SAC', a: 'S', vertex: 'A', b: 'C' },
        );
      }

      const vertices: SolidVertex[] = [
        { id: 'A', label: 'A', pos: vA },
        { id: 'B', label: 'B', pos: vB },
        { id: 'C', label: 'C', pos: vC },
        { id: 'S', label: 'S', pos: vS },
      ];
      const faces: RawFaceDef[] = [
        { id: 'base', vertices: ['A', 'B', 'C'], isBase: true },
        { id: 'SAB', vertices: ['S', 'A', 'B'] },
        { id: 'SBC', vertices: ['S', 'B', 'C'] },
        { id: 'SAC', vertices: ['S', 'A', 'C'] },
      ];
      return finalizeSolid(presetId, vertices, faces, ['A', 'B', 'C'], ['S'], h, aux, segs, ra);
    }

    case 'lang-tru-tam-giac': {
      const vA: Vec3 = [0, 0, 0];
      const vB: Vec3 = [0.25 * a, -b, 0];
      const vC: Vec3 = [a, 0, 0];
      const shift: Vec3 = [slantX, slantY, h];
      const vAp = vecAdd(vA, shift);
      const vBp = vecAdd(vB, shift);
      const vCp = vecAdd(vC, shift);
      const vertices: SolidVertex[] = [
        { id: 'A', label: 'A', pos: vA },
        { id: 'B', label: 'B', pos: vB },
        { id: 'C', label: 'C', pos: vC },
        { id: "A'", label: "A'", pos: vAp },
        { id: "B'", label: "B'", pos: vBp },
        { id: "C'", label: "C'", pos: vCp },
      ];
      const faces: RawFaceDef[] = [
        { id: 'base', vertices: ['A', 'B', 'C'], isBase: true },
        { id: 'top', vertices: ["A'", "B'", "C'"], isTop: true },
        { id: 'ABBpAp', vertices: ['A', 'B', "B'", "A'"] },
        { id: 'BCCpBp', vertices: ['B', 'C', "C'", "B'"] },
        { id: 'ACCpAp', vertices: ['A', 'C', "C'", "A'"] },
      ];
      const ra: RightAngleSpec[] = [];
      if (Math.abs(slantX) < 1e-6 && Math.abs(slantY) < 1e-6) {
        ra.push(
          { id: 'builtin-ra-ApAB', a: "A'", vertex: 'A', b: 'B' },
          { id: 'builtin-ra-ApAC', a: "A'", vertex: 'A', b: 'C' },
        );
      }
      return finalizeSolid(
        presetId,
        vertices,
        faces,
        ['A', 'B', 'C'],
        ["A'", "B'", "C'"],
        h,
        [],
        [],
        ra,
      );
    }

    case 'hinh-hop': {
      const bw = params.baseShape === 'square' ? a : b;
      const vA: Vec3 = [0, 0, 0];
      let vB: Vec3 = [0, -bw, 0];
      let vC: Vec3 = [a, -bw, 0];
      const vD: Vec3 = [a, 0, 0];
      if (params.baseShape === 'parallelogram') {
        const skew = -0.22 * a;
        vB = [skew, -bw, 0];
        vC = [a + skew, -bw, 0];
      }
      const shift: Vec3 = [slantX, slantY, h];
      const vAp = vecAdd(vA, shift);
      const vBp = vecAdd(vB, shift);
      const vCp = vecAdd(vC, shift);
      const vDp = vecAdd(vD, shift);
      const vertices: SolidVertex[] = [
        { id: 'A', label: 'A', pos: vA },
        { id: 'B', label: 'B', pos: vB },
        { id: 'C', label: 'C', pos: vC },
        { id: 'D', label: 'D', pos: vD },
        { id: "A'", label: "A'", pos: vAp },
        { id: "B'", label: "B'", pos: vBp },
        { id: "C'", label: "C'", pos: vCp },
        { id: "D'", label: "D'", pos: vDp },
      ];
      const faces: RawFaceDef[] = [
        { id: 'base', vertices: ['A', 'B', 'C', 'D'], isBase: true },
        { id: 'top', vertices: ["A'", "B'", "C'", "D'"], isTop: true },
        { id: 'ABBpAp', vertices: ['A', 'B', "B'", "A'"] },
        { id: 'BCCpBp', vertices: ['B', 'C', "C'", "B'"] },
        { id: 'CDDpCp', vertices: ['C', 'D', "D'", "C'"] },
        { id: 'ADDpAp', vertices: ['A', 'D', "D'", "A'"] },
      ];
      const aux: SolidVertex[] = [];
      const segs: SegmentSpec[] = [];
      const ra: RightAngleSpec[] = [];
      if (params.showBaseDiagonals) {
        const oPos = computeLineIntersection2DXY(vA, vC, vB, vD);
        aux.push({ id: 'O', label: 'O', pos: oPos, isAux: true });
        segs.push(
          {
            id: 'builtin-AC',
            from: 'A',
            to: 'C',
            style: 'auto',
            color: '#475569',
            strokeWidth: 1.4,
            builtIn: true,
          },
          {
            id: 'builtin-BD',
            from: 'B',
            to: 'D',
            style: 'auto',
            color: '#475569',
            strokeWidth: 1.4,
            builtIn: true,
          },
        );
      }
      if (params.baseShape === 'square' || params.baseShape === 'rect') {
        ra.push({ id: 'builtin-ra-BAD', a: 'B', vertex: 'A', b: 'D' });
        if (Math.abs(slantX) < 1e-6 && Math.abs(slantY) < 1e-6) {
          ra.push(
            { id: 'builtin-ra-ApAB', a: "A'", vertex: 'A', b: 'B' },
            { id: 'builtin-ra-ApAD', a: "A'", vertex: 'A', b: 'D' },
          );
        }
      }
      return finalizeSolid(
        presetId,
        vertices,
        faces,
        ['A', 'B', 'C', 'D'],
        ["A'", "B'", "C'", "D'"],
        h,
        aux,
        segs,
        ra,
      );
    }

    case 'tu-do': {
      return {
        presetId: 'tu-do',
        vertices: [],
        vertexMap: {},
        faces: [],
        edges: [],
        center: [0, 0, 1.5],
        baseIds: [],
        topIds: [],
        builtInAuxPoints: [],
        builtInSegments: [],
        builtInRightAngles: [],
        height: 0,
      };
    }

    case 'chop-cut-deu': {
      const ha = a / 2;
      const ht = (a * topRatio) / 2;
      const vA: Vec3 = [-ha, ha, 0];
      const vB: Vec3 = [-ha, -ha, 0];
      const vC: Vec3 = [ha, -ha, 0];
      const vD: Vec3 = [ha, ha, 0];
      const vAp: Vec3 = [-ht, ht, h];
      const vBp: Vec3 = [-ht, -ht, h];
      const vCp: Vec3 = [ht, -ht, h];
      const vDp: Vec3 = [ht, ht, h];
      const vertices: SolidVertex[] = [
        { id: 'A', label: 'A', pos: vA },
        { id: 'B', label: 'B', pos: vB },
        { id: 'C', label: 'C', pos: vC },
        { id: 'D', label: 'D', pos: vD },
        { id: "A'", label: "A'", pos: vAp },
        { id: "B'", label: "B'", pos: vBp },
        { id: "C'", label: "C'", pos: vCp },
        { id: "D'", label: "D'", pos: vDp },
      ];
      const faces: RawFaceDef[] = [
        { id: 'base', vertices: ['A', 'B', 'C', 'D'], isBase: true },
        { id: 'top', vertices: ["A'", "B'", "C'", "D'"], isTop: true },
        { id: 'ABBpAp', vertices: ['A', 'B', "B'", "A'"] },
        { id: 'BCCpBp', vertices: ['B', 'C', "C'", "B'"] },
        { id: 'CDDpCp', vertices: ['C', 'D', "D'", "C'"] },
        { id: 'ADDpAp', vertices: ['A', 'D', "D'", "A'"] },
      ];
      const aux: SolidVertex[] = [];
      const segs: SegmentSpec[] = [];
      const ra: RightAngleSpec[] = [];
      if (params.showBaseDiagonals || params.showAltitude) {
        aux.push({ id: 'O', label: 'O', pos: [0, 0, 0], isAux: true });
      }
      if (params.showAltitude) {
        aux.push({ id: "O'", label: "O'", pos: [0, 0, h], isAux: true });
      }
      if (params.showBaseDiagonals) {
        segs.push(
          {
            id: 'builtin-AC',
            from: 'A',
            to: 'C',
            style: 'auto',
            color: '#475569',
            strokeWidth: 1.4,
            builtIn: true,
          },
          {
            id: 'builtin-BD',
            from: 'B',
            to: 'D',
            style: 'auto',
            color: '#475569',
            strokeWidth: 1.4,
            builtIn: true,
          },
        );
      }
      if (params.showAltitude) {
        segs.push({
          id: 'builtin-OOp',
          from: "O'",
          to: 'O',
          style: 'auto',
          color: '#dc2626',
          strokeWidth: 1.6,
          builtIn: true,
        });
        ra.push({ id: 'builtin-ra-OpOC', a: "O'", vertex: 'O', b: 'C' });
      }
      return finalizeSolid(
        presetId,
        vertices,
        faces,
        ['A', 'B', 'C', 'D'],
        ["A'", "B'", "C'", "D'"],
        h,
        aux,
        segs,
        ra,
      );
    }
  }
}

function computeLineIntersection2DXY(a: Vec3, c: Vec3, b: Vec3, d: Vec3): Vec3 {
  const rX = c[0] - a[0];
  const rY = c[1] - a[1];
  const sX = d[0] - b[0];
  const sY = d[1] - b[1];
  const denom = rX * sY - rY * sX;
  if (Math.abs(denom) < EPS) {
    return [(a[0] + b[0] + c[0] + d[0]) / 4, (a[1] + b[1] + c[1] + d[1]) / 4, 0];
  }
  const t = ((b[0] - a[0]) * sY - (b[1] - a[1]) * sX) / denom;
  return [a[0] + t * rX, a[1] + t * rY, 0];
}

export function computeSolidMetrics(solid: BuiltSolid): SolidMetrics {
  let baseArea = 0;
  let topArea = 0;
  let surfaceArea = 0;
  let signedVol6 = 0;

  for (const face of solid.faces) {
    const pts: Vec3[] = face.vertices.map((id) => solid.vertexMap[id] ?? ([0, 0, 0] as Vec3));
    const fArea = polygonArea3D(pts);
    surfaceArea += fArea;
    if (face.isBase) baseArea = fArea;
    if (face.isTop) topArea = fArea;

    if (pts.length >= 3) {
      const v0 = pts[0]!;
      for (let i = 1; i < pts.length - 1; i += 1) {
        signedVol6 += vecDot(v0, vecCross(pts[i]!, pts[i + 1]!));
      }
    }
  }

  return {
    baseArea,
    topArea,
    height: solid.height,
    surfaceArea,
    volume: Math.abs(signedVol6) / 6,
  };
}

// -----------------------------------------------------------------------------
// Camera Basis, Projection & Cyrus-Beck Occlusion
// -----------------------------------------------------------------------------

export function computeCameraBasis(yawDeg: number, pitchDeg: number): CameraBasis {
  const yaw = (yawDeg * Math.PI) / 180;
  const pitch = (pitchDeg * Math.PI) / 180;
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);

  const vCam: Vec3 = [cp * cy, cp * sy, sp];
  const right: Vec3 = [-sy, cy, 0];
  const up: Vec3 = [-sp * cy, -sp * sy, cp];
  return { vCam, right, up };
}

export function projectPoint3D(
  p: Vec3,
  center: Vec3,
  basis: CameraBasis,
  scale: number,
  cx: number,
  cy: number,
  projection: ProjectionMode,
): { screen: Vec2; depth: number } {
  const rel = vecSub(p, center);
  const camX = vecDot(rel, basis.right);
  const camY = vecDot(rel, basis.up);
  const depth = vecDot(rel, basis.vCam);

  if (projection === 'perspective') {
    const factor = 18 / Math.max(2, 18 - depth);
    return {
      screen: [cx + camX * scale * factor, cy - camY * scale * factor],
      depth,
    };
  }
  return {
    screen: [cx + camX * scale, cy - camY * scale],
    depth,
  };
}

/**
 * Unprojects a 2D SVG coordinate `(sx, sy)` onto the horizontal plane `z = z0`.
 * Returns `null` if the camera view is nearly edge-on to the plane.
 */
export function unprojectScreenToZPlane(
  sx: number,
  sy: number,
  z0: number,
  center: Vec3,
  basis: CameraBasis,
  scale: number,
  cx: number,
  cy: number,
  projection: ProjectionMode,
  snapStep = 0.5,
): Vec3 | null {
  const safeScale = Math.max(1e-3, scale);
  const camX = (sx - cx) / safeScale;
  const camY = (cy - sy) / safeScale;
  const dz = z0 - center[2];

  let x: number;
  let y: number;
  if (projection === 'perspective') {
    const D = 18;
    const eye = vecAdd(center, vecScale(basis.vCam, D));
    const focalPt = vecAdd(center, vecAdd(vecScale(basis.right, camX), vecScale(basis.up, camY)));
    const dir = vecSub(focalPt, eye);
    if (Math.abs(dir[2]) < 0.04) return null;
    const t = (z0 - eye[2]) / dir[2];
    if (!Number.isFinite(t) || t <= 0.1 || t > 10) return null;
    x = eye[0] + t * dir[0];
    y = eye[1] + t * dir[1];
  } else {
    const det = basis.right[0] * basis.up[1] - basis.right[1] * basis.up[0];
    if (Math.abs(det) < 0.04) return null;
    const rhsX = camX - basis.right[2] * dz;
    const rhsY = camY - basis.up[2] * dz;
    const dx = (rhsX * basis.up[1] - rhsY * basis.right[1]) / det;
    const dy = (basis.right[0] * rhsY - basis.up[0] * rhsX) / det;
    x = center[0] + dx;
    y = center[1] + dy;
  }

  if (snapStep > 0) {
    x = Math.round(x / snapStep) * snapStep;
    y = Math.round(y / snapStep) * snapStep;
  }
  const clean = (v: number) => (Math.abs(v) < 1e-9 ? 0 : Number(v.toFixed(3)));
  return [clean(x), clean(y), clean(z0)];
}

/**
 * Cyrus-Beck ray vs convex polyhedron test.
 * Returns true if the ray `point + t * vCam` (for t > 1e-4) passes through the interior of `solid`.
 */
export function isPointOccludedBySolid(point: Vec3, solid: BuiltSolid, vCam: Vec3): boolean {
  let tMin = 1e-4;
  let tMax = Infinity;

  for (const face of solid.faces) {
    const n = face.normal;
    const denom = vecDot(n, vCam);
    const num = vecDot(n, vecSub(face.center, point));

    if (Math.abs(denom) < 1e-9) {
      // Ray parallel to face plane; if point is strictly outside this half-space, ray never hits solid
      if (num < -1e-4) return false;
      continue;
    }

    const t = num / denom;
    if (denom < 0) {
      // Entering face
      if (t > tMin) tMin = t;
    } else {
      // Exiting face
      if (t < tMax) tMax = t;
    }

    if (tMin > tMax - 1e-4) return false;
  }

  return tMax - tMin > 1e-3;
}

// -----------------------------------------------------------------------------
// Parametric Auxiliary Point Constructions
// -----------------------------------------------------------------------------

export interface ResolveAuxResult {
  points: Record<string, Vec3>;
  errors: Record<string, string>;
}

export function resolveAuxPoints(
  basePoints: Record<string, Vec3>,
  auxSpecs: readonly AuxPointSpec[],
): ResolveAuxResult {
  const points: Record<string, Vec3> = { ...basePoints };
  const errors: Record<string, string> = {};

  const get = (id?: string): Vec3 | undefined => (id ? points[id] : undefined);

  for (const spec of auxSpecs) {
    const name = spec.label.trim() || spec.id;
    switch (spec.mode) {
      case 'midpoint': {
        const A = get(spec.a);
        const B = get(spec.b);
        if (!A || !B) {
          errors[spec.id] = `Điểm ${name}: thiếu điểm đầu/cuối.`;
          continue;
        }
        points[spec.id] = vecLerp(A, B, 0.5);
        break;
      }
      case 'ratio': {
        const A = get(spec.a);
        const B = get(spec.b);
        const t = typeof spec.t === 'number' && Number.isFinite(spec.t) ? spec.t : 0.5;
        if (!A || !B) {
          errors[spec.id] = `Điểm ${name}: thiếu điểm đầu/cuối.`;
          continue;
        }
        points[spec.id] = vecLerp(A, B, t);
        break;
      }
      case 'centroid': {
        const A = get(spec.a);
        const B = get(spec.b);
        const C = get(spec.c);
        if (!A || !B || !C) {
          errors[spec.id] = `Điểm ${name}: cần chọn đủ 3 điểm.`;
          continue;
        }
        points[spec.id] = [
          (A[0] + B[0] + C[0]) / 3,
          (A[1] + B[1] + C[1]) / 3,
          (A[2] + B[2] + C[2]) / 3,
        ];
        break;
      }
      case 'foot-line': {
        const P = get(spec.p);
        const A = get(spec.a);
        const B = get(spec.b);
        if (!P || !A || !B) {
          errors[spec.id] = `Điểm ${name}: cần chọn điểm P và đường thẳng AB.`;
          continue;
        }
        const ab = vecSub(B, A);
        const len2 = vecDot(ab, ab);
        if (len2 < EPS) {
          errors[spec.id] = `Điểm ${name}: hai điểm A, B trùng nhau.`;
          continue;
        }
        const t = vecDot(vecSub(P, A), ab) / len2;
        points[spec.id] = vecAdd(A, vecScale(ab, t));
        break;
      }
      case 'foot-plane': {
        const P = get(spec.p);
        const A = get(spec.a);
        const B = get(spec.b);
        const C = get(spec.c);
        if (!P || !A || !B || !C) {
          errors[spec.id] = `Điểm ${name}: cần chọn điểm P và 3 điểm của mặt phẳng.`;
          continue;
        }
        const n = vecCross(vecSub(B, A), vecSub(C, A));
        const n2 = vecDot(n, n);
        if (n2 < EPS) {
          errors[spec.id] = `Điểm ${name}: 3 điểm mặt phẳng thẳng hàng.`;
          continue;
        }
        const distSigned = vecDot(vecSub(P, A), n) / n2;
        points[spec.id] = vecSub(P, vecScale(n, distSigned));
        break;
      }
      case 'line-intersection': {
        const A = get(spec.a);
        const B = get(spec.b);
        const C = get(spec.c);
        const D = get(spec.d);
        if (!A || !B || !C || !D) {
          errors[spec.id] = `Điểm ${name}: cần chọn đủ 4 điểm cho hai đường thẳng AB và CD.`;
          continue;
        }
        const u = vecSub(B, A);
        const v = vecSub(D, C);
        const crossUV = vecCross(u, v);
        const denom = vecDot(crossUV, crossUV);
        if (denom < 1e-8) {
          errors[spec.id] = `Điểm ${name}: hai đường thẳng song song hoặc trùng nhau.`;
          continue;
        }
        const w = vecSub(C, A);
        const skewDist = Math.abs(vecDot(w, crossUV)) / Math.sqrt(denom);
        if (skewDist > 0.05) {
          errors[spec.id] =
            `Điểm ${name}: hai đường thẳng chéo nhau (khoảng cách ≈ ${skewDist.toFixed(2)}).`;
          continue;
        }
        const s = vecDot(vecCross(w, v), crossUV) / denom;
        points[spec.id] = vecAdd(A, vecScale(u, s));
        break;
      }
      case 'free': {
        if (!spec.coords) {
          errors[spec.id] = `Điểm ${name}: thiếu tọa độ (x, y, z).`;
          continue;
        }
        points[spec.id] = [spec.coords[0], spec.coords[1], spec.coords[2]];
        break;
      }
    }
  }

  return { points, errors };
}

// -----------------------------------------------------------------------------
// Automatic Convex Cross-Section Solver
// -----------------------------------------------------------------------------

export function computeSolidCrossSection(
  solid: BuiltSolid,
  p: Vec3,
  q: Vec3,
  r: Vec3,
  meta: { id: string; label: string; color: string; opacity: number },
): CrossSectionResult {
  const nRaw = vecCross(vecSub(q, p), vecSub(r, p));
  if (vecNorm(nRaw) < 1e-7) {
    return {
      specId: meta.id,
      label: meta.label,
      color: meta.color,
      opacity: meta.opacity,
      vertices: [],
      area: 0,
      perimeter: 0,
      error: 'Ba điểm xác định mặt phẳng cắt thẳng hàng.',
    };
  }
  const n = vecNormalize(nRaw);
  const d0 = vecDot(n, p);
  const signedDist = (v: Vec3) => vecDot(n, v) - d0;

  const hits: CrossSectionVertex[] = [];
  const addHit = (coords: Vec3, edgeLabel: string, ratio: number, vertexId?: string) => {
    for (const h of hits) {
      if (vecDist(h.coords, coords) < 1e-4) return;
    }
    hits.push({ coords, edgeLabel, ratio, vertexId });
  };

  for (const edge of solid.edges) {
    const A = solid.vertexMap[edge.from];
    const B = solid.vertexMap[edge.to];
    if (!A || !B) continue;
    const dA = signedDist(A);
    const dB = signedDist(B);

    if (Math.abs(dA) < 1e-5 && Math.abs(dB) < 1e-5) {
      addHit(A, edge.from, 0, edge.from);
      addHit(B, edge.to, 1, edge.to);
    } else if (Math.abs(dA) < 1e-5) {
      addHit(A, edge.from, 0, edge.from);
    } else if (Math.abs(dB) < 1e-5) {
      addHit(B, edge.to, 1, edge.to);
    } else if ((dA > 0 && dB < 0) || (dA < 0 && dB > 0)) {
      const t = dA / (dA - dB);
      if (t > -1e-5 && t < 1 + 1e-5) {
        const clampedT = Math.max(0, Math.min(1, t));
        addHit(vecLerp(A, B, clampedT), `${edge.from}${edge.to}`, clampedT);
      }
    }
  }

  if (hits.length < 3) {
    return {
      specId: meta.id,
      label: meta.label,
      color: meta.color,
      opacity: meta.opacity,
      vertices: [],
      area: 0,
      perimeter: 0,
      error: 'Mặt phẳng không cắt tạo thành đa giác thiết diện (ít hơn 3 giao điểm).',
    };
  }

  // Sort hits cyclically around plane normal
  const center = polygonCentroid3D(hits.map((h) => h.coords));
  const refVec = Math.abs(n[0]) < 0.9 ? ([1, 0, 0] as Vec3) : ([0, 1, 0] as Vec3);
  const e1 = vecNormalize(vecCross(n, refVec));
  const e2 = vecNormalize(vecCross(n, e1));

  hits.sort((u, v) => {
    const du = vecSub(u.coords, center);
    const dv = vecSub(v.coords, center);
    return Math.atan2(vecDot(du, e2), vecDot(du, e1)) - Math.atan2(vecDot(dv, e2), vecDot(dv, e1));
  });

  const coordsList = hits.map((h) => h.coords);
  const area = polygonArea3D(coordsList);
  let perimeter = 0;
  for (let i = 0; i < coordsList.length; i += 1) {
    perimeter += vecDist(coordsList[i]!, coordsList[(i + 1) % coordsList.length]!);
  }

  return {
    specId: meta.id,
    label: meta.label,
    color: meta.color,
    opacity: meta.opacity,
    vertices: hits,
    area,
    perimeter,
  };
}

// -----------------------------------------------------------------------------
// Toán 11 3D Measurements
// -----------------------------------------------------------------------------

const RAD_TO_DEG = 180 / Math.PI;

export function distancePointPoint(A: Vec3, B: Vec3): number {
  return vecDist(A, B);
}

export function distancePointLine(P: Vec3, A: Vec3, B: Vec3): number {
  const ab = vecSub(B, A);
  const abNorm = vecNorm(ab);
  if (abNorm < EPS) return vecDist(P, A);
  return vecNorm(vecCross(vecSub(P, A), ab)) / abNorm;
}

export function distancePointPlane(P: Vec3, A: Vec3, B: Vec3, C: Vec3): number {
  const n = vecCross(vecSub(B, A), vecSub(C, A));
  const nNorm = vecNorm(n);
  if (nNorm < EPS) return NaN;
  return Math.abs(vecDot(vecSub(P, A), n)) / nNorm;
}

export function distanceSkewLines(A: Vec3, B: Vec3, C: Vec3, D: Vec3): number {
  const u = vecSub(B, A);
  const v = vecSub(D, C);
  const crossUV = vecCross(u, v);
  const crossNorm = vecNorm(crossUV);
  if (crossNorm < 1e-8) {
    // Parallel (or coincident) lines
    return distancePointLine(C, A, B);
  }
  return Math.abs(vecDot(vecSub(C, A), crossUV)) / crossNorm;
}

export function angleAtVertex(A: Vec3, B: Vec3, C: Vec3): number {
  const ba = vecSub(A, B);
  const bc = vecSub(C, B);
  const denom = vecNorm(ba) * vecNorm(bc);
  if (denom < EPS) return NaN;
  const cosVal = Math.max(-1, Math.min(1, vecDot(ba, bc) / denom));
  return Math.acos(cosVal) * RAD_TO_DEG;
}

export function angleBetweenLines(A: Vec3, B: Vec3, C: Vec3, D: Vec3): number {
  const u = vecSub(B, A);
  const v = vecSub(D, C);
  const denom = vecNorm(u) * vecNorm(v);
  if (denom < EPS) return NaN;
  const cosVal = Math.max(0, Math.min(1, Math.abs(vecDot(u, v)) / denom));
  return Math.acos(cosVal) * RAD_TO_DEG;
}

export function angleLinePlane(A: Vec3, B: Vec3, P: Vec3, Q: Vec3, R: Vec3): number {
  const u = vecSub(B, A);
  const n = vecCross(vecSub(Q, P), vecSub(R, P));
  const denom = vecNorm(u) * vecNorm(n);
  if (denom < EPS) return NaN;
  const sinVal = Math.max(0, Math.min(1, Math.abs(vecDot(u, n)) / denom));
  return Math.asin(sinVal) * RAD_TO_DEG;
}

export function angleBetweenPlanes(
  A1: Vec3,
  B1: Vec3,
  C1: Vec3,
  A2: Vec3,
  B2: Vec3,
  C2: Vec3,
): number {
  const n1 = vecCross(vecSub(B1, A1), vecSub(C1, A1));
  const n2 = vecCross(vecSub(B2, A2), vecSub(C2, A2));
  const denom = vecNorm(n1) * vecNorm(n2);
  if (denom < EPS) return NaN;
  const cosVal = Math.max(0, Math.min(1, Math.abs(vecDot(n1, n2)) / denom));
  return Math.acos(cosVal) * RAD_TO_DEG;
}

// -----------------------------------------------------------------------------
// Dynamic Toán 11 Demo Scenarios (works for ALL 6 solid presets)
// -----------------------------------------------------------------------------

export function buildDemoScenarioForPreset(
  presetId: SolidPresetId,
  kind: DemoKind,
  currentParams: SolidParams,
): DemoScenario {
  const effectivePreset: SolidPresetId = presetId === 'tu-do' ? 'chop-tu-giac-sa' : presetId;
  const presetDef = SOLID_PRESETS.find((p) => p.id === effectivePreset) ?? SOLID_PRESETS[0]!;
  const baseParams: SolidParams =
    presetId === 'tu-do' ? { ...presetDef.defaultParams } : { ...currentParams };
  const camera: CameraState = {
    ...presetDef.defaultCamera,
    projection: 'orthographic',
  };

  if (effectivePreset === 'chop-tu-giac-sa') {
    if (kind === 'section') {
      return {
        id: 'chop-tu-giac-sa-section',
        kind,
        label: 'Thiết diện (MNP)',
        description: 'Chóp S.ABCD (SA⊥đáy) với thiết diện tự động đi qua M ∈ SA, N ∈ SB, P ∈ CD.',
        presetId: effectivePreset,
        params: baseParams,
        camera,
        auxPoints: [
          { id: 'M', label: 'M', mode: 'midpoint', a: 'S', b: 'A', color: '#dc2626' },
          { id: 'N', label: 'N', mode: 'ratio', a: 'S', b: 'B', t: 0.65, color: '#dc2626' },
          { id: 'P', label: 'P', mode: 'midpoint', a: 'C', b: 'D', color: '#dc2626' },
        ],
        segments: [],
        rightAngles: [],
        crossSections: [
          {
            id: 'cs-mnp',
            label: 'Thiết diện (MNP)',
            points: ['M', 'N', 'P'],
            color: '#0284c7',
            opacity: 0.22,
          },
        ],
        shadedPlanes: [],
        distanceAnnotations: [],
        angleAnnotations: [],
        title: 'Thiết diện (MNP) của hình chóp S.ABCD',
      };
    }
    if (kind === 'distance') {
      return {
        id: 'chop-tu-giac-sa-distance',
        kind,
        label: 'Khoảng cách d(A,(SBD))',
        description:
          'Kẻ AK ⊥ BD (K ∈ BD) và hạ AH ⊥ SK minh họa chính xác khoảng cách d(A, (SBD)).',
        presetId: effectivePreset,
        params: { ...baseParams, showBaseDiagonals: true },
        camera,
        auxPoints: [
          { id: 'K', label: 'K', mode: 'foot-line', p: 'A', a: 'B', b: 'D', color: '#0369a1' },
          { id: 'H', label: 'H', mode: 'foot-line', p: 'A', a: 'S', b: 'K', color: '#dc2626' },
        ],
        segments: [
          { id: 'demo-BD', from: 'B', to: 'D', style: 'auto', color: '#475569', strokeWidth: 1.5 },
          { id: 'demo-AK', from: 'A', to: 'K', style: 'auto', color: '#0369a1', strokeWidth: 1.6 },
          { id: 'demo-SK', from: 'S', to: 'K', style: 'auto', color: '#0369a1', strokeWidth: 1.8 },
        ],
        rightAngles: [
          { id: 'demo-ra-AKD', a: 'A', vertex: 'K', b: 'D', color: '#0369a1' },
          { id: 'demo-ra-AHK', a: 'A', vertex: 'H', b: 'K', color: '#dc2626' },
        ],
        crossSections: [],
        shadedPlanes: [
          {
            id: 'plane-sbd',
            label: '(SBD)',
            vertices: ['S', 'B', 'D'],
            color: '#0284c7',
            opacity: 0.14,
          },
        ],
        distanceAnnotations: [
          {
            id: 'dist-demo-1',
            label: 'd(A,(SBD))',
            kind: 'point-plane',
            points: ['A', 'S', 'B', 'D'],
            color: '#dc2626',
            showValue: true,
          },
        ],
        angleAnnotations: [],
        title: 'Khoảng cách d(A, (SBD)) = AH',
      };
    }
    return {
      id: 'chop-tu-giac-sa-angle',
      kind,
      label: 'Góc (SC,(ABCD))',
      description: 'Tô mặt phẳng (SAC) và đánh dấu góc vuông SAC minh họa góc (SC, (ABCD)) = ∠SCA.',
      presetId: effectivePreset,
      params: baseParams,
      camera,
      auxPoints: [],
      segments: [
        { id: 'demo-AC', from: 'A', to: 'C', style: 'auto', color: '#0f766e', strokeWidth: 1.9 },
      ],
      rightAngles: [{ id: 'demo-ra-SAC', a: 'S', vertex: 'A', b: 'C', color: '#0f766e' }],
      crossSections: [],
      shadedPlanes: [
        {
          id: 'plane-sac',
          label: '(SAC)',
          vertices: ['S', 'A', 'C'],
          color: '#0284c7',
          opacity: 0.16,
        },
      ],
      distanceAnnotations: [],
      angleAnnotations: [
        {
          id: 'ang-demo-1',
          label: 'φ',
          kind: 'line-plane',
          points: ['S', 'C', 'A', 'B', 'D'],
          color: '#0f766e',
          showValue: true,
        },
      ],
      title: 'Góc (SC, (ABCD)) = ∠SCA',
    };
  }

  if (effectivePreset === 'chop-tu-giac-deu') {
    if (kind === 'section') {
      return {
        id: 'chop-tu-giac-deu-section',
        kind,
        label: 'Thiết diện (MNP)',
        description: 'Chóp đều S.ABCD cắt bởi (MNP) với M ∈ SA, N ∈ SB, P ∈ CD.',
        presetId: effectivePreset,
        params: { ...baseParams, showBaseDiagonals: true, showAltitude: true },
        camera,
        auxPoints: [
          { id: 'M', label: 'M', mode: 'midpoint', a: 'S', b: 'A', color: '#dc2626' },
          { id: 'N', label: 'N', mode: 'midpoint', a: 'S', b: 'B', color: '#dc2626' },
          { id: 'P', label: 'P', mode: 'midpoint', a: 'C', b: 'D', color: '#dc2626' },
        ],
        segments: [],
        rightAngles: [],
        crossSections: [
          {
            id: 'cs-mnp',
            label: 'Thiết diện (MNP)',
            points: ['M', 'N', 'P'],
            color: '#0284c7',
            opacity: 0.22,
          },
        ],
        shadedPlanes: [],
        distanceAnnotations: [],
        angleAnnotations: [],
        title: 'Thiết diện (MNP) của chóp đều S.ABCD',
      };
    }
    if (kind === 'distance') {
      return {
        id: 'chop-tu-giac-deu-distance',
        kind,
        label: 'Khoảng cách d(O,(SBC))',
        description: 'Gọi I là trung điểm BC, kẻ OH ⊥ SI để xác định d(O, (SBC)).',
        presetId: effectivePreset,
        params: { ...baseParams, showBaseDiagonals: true, showAltitude: true },
        camera,
        auxPoints: [
          { id: 'I', label: 'I', mode: 'midpoint', a: 'B', b: 'C', color: '#0369a1' },
          { id: 'H', label: 'H', mode: 'foot-line', p: 'O', a: 'S', b: 'I', color: '#dc2626' },
        ],
        segments: [
          { id: 'demo-OI', from: 'O', to: 'I', style: 'auto', color: '#0369a1', strokeWidth: 1.6 },
          { id: 'demo-SI', from: 'S', to: 'I', style: 'auto', color: '#0369a1', strokeWidth: 1.7 },
        ],
        rightAngles: [{ id: 'demo-ra-OHI', a: 'O', vertex: 'H', b: 'I', color: '#dc2626' }],
        crossSections: [],
        shadedPlanes: [
          {
            id: 'plane-sbc',
            label: '(SBC)',
            vertices: ['S', 'B', 'C'],
            color: '#0284c7',
            opacity: 0.14,
          },
        ],
        distanceAnnotations: [
          {
            id: 'dist-demo-1',
            label: 'd(O,(SBC))',
            kind: 'point-plane',
            points: ['O', 'S', 'B', 'C'],
            color: '#dc2626',
            showValue: true,
          },
        ],
        angleAnnotations: [],
        title: 'Khoảng cách d(O, (SBC)) = OH',
      };
    }
    return {
      id: 'chop-tu-giac-deu-angle',
      kind,
      label: 'Góc ((SBC),(ABCD))',
      description: 'Góc nhị diện giữa mặt bên (SBC) và đáy (ABCD) bằng ∠SIO.',
      presetId: effectivePreset,
      params: { ...baseParams, showBaseDiagonals: true, showAltitude: true },
      camera,
      auxPoints: [{ id: 'I', label: 'I', mode: 'midpoint', a: 'B', b: 'C', color: '#0f766e' }],
      segments: [
        { id: 'demo-OI', from: 'O', to: 'I', style: 'auto', color: '#0f766e', strokeWidth: 1.8 },
        { id: 'demo-SI', from: 'S', to: 'I', style: 'auto', color: '#0f766e', strokeWidth: 1.8 },
      ],
      rightAngles: [],
      crossSections: [],
      shadedPlanes: [
        {
          id: 'plane-soi',
          label: '(SOI)',
          vertices: ['S', 'O', 'I'],
          color: '#0284c7',
          opacity: 0.16,
        },
      ],
      distanceAnnotations: [],
      angleAnnotations: [
        {
          id: 'ang-demo-1',
          label: 'α',
          kind: 'plane-plane',
          points: ['S', 'B', 'C', 'A', 'B', 'C'],
          color: '#0f766e',
          showValue: true,
        },
      ],
      title: 'Góc ((SBC), (ABCD)) = ∠SIO',
    };
  }

  if (effectivePreset === 'tu-dien') {
    if (kind === 'section') {
      return {
        id: 'tu-dien-section',
        kind,
        label: 'Thiết diện (MNP)',
        description: 'Tứ diện S.ABC cắt bởi mặt phẳng (MNP) với M ∈ SA, N ∈ SB, P ∈ BC.',
        presetId: effectivePreset,
        params: baseParams,
        camera,
        auxPoints: [
          { id: 'M', label: 'M', mode: 'midpoint', a: 'S', b: 'A', color: '#dc2626' },
          { id: 'N', label: 'N', mode: 'ratio', a: 'S', b: 'B', t: 0.6, color: '#dc2626' },
          { id: 'P', label: 'P', mode: 'midpoint', a: 'B', b: 'C', color: '#dc2626' },
        ],
        segments: [],
        rightAngles: [],
        crossSections: [
          {
            id: 'cs-mnp',
            label: 'Thiết diện (MNP)',
            points: ['M', 'N', 'P'],
            color: '#0284c7',
            opacity: 0.22,
          },
        ],
        shadedPlanes: [],
        distanceAnnotations: [],
        angleAnnotations: [],
        title: 'Thiết diện (MNP) của tứ diện S.ABC',
      };
    }
    if (kind === 'distance') {
      if (baseParams.pyramidType === 'sa-perp') {
        return {
          id: 'tu-dien-distance',
          kind,
          label: 'Khoảng cách d(A,(SBC))',
          description: 'Kẻ AK ⊥ BC và hạ AH ⊥ SK xác định chính xác khoảng cách d(A, (SBC)).',
          presetId: effectivePreset,
          params: baseParams,
          camera,
          auxPoints: [
            { id: 'K', label: 'K', mode: 'foot-line', p: 'A', a: 'B', b: 'C', color: '#0369a1' },
            { id: 'H', label: 'H', mode: 'foot-line', p: 'A', a: 'S', b: 'K', color: '#dc2626' },
          ],
          segments: [
            {
              id: 'demo-AK',
              from: 'A',
              to: 'K',
              style: 'auto',
              color: '#0369a1',
              strokeWidth: 1.6,
            },
            {
              id: 'demo-SK',
              from: 'S',
              to: 'K',
              style: 'auto',
              color: '#0369a1',
              strokeWidth: 1.7,
            },
          ],
          rightAngles: [
            { id: 'demo-ra-AKC', a: 'A', vertex: 'K', b: 'C', color: '#0369a1' },
            { id: 'demo-ra-AHK', a: 'A', vertex: 'H', b: 'K', color: '#dc2626' },
          ],
          crossSections: [],
          shadedPlanes: [
            {
              id: 'plane-sbc',
              label: '(SBC)',
              vertices: ['S', 'B', 'C'],
              color: '#0284c7',
              opacity: 0.14,
            },
          ],
          distanceAnnotations: [
            {
              id: 'dist-demo-1',
              label: 'd(A,(SBC))',
              kind: 'point-plane',
              points: ['A', 'S', 'B', 'C'],
              color: '#dc2626',
              showValue: true,
            },
          ],
          angleAnnotations: [],
          title: 'Khoảng cách d(A, (SBC)) = AH',
        };
      }
      const isRegular = baseParams.pyramidType === 'regular';
      return {
        id: 'tu-dien-distance',
        kind,
        label: 'Khoảng cách d(A,(SBC))',
        description: 'Khoảng cách từ đỉnh A đến mặt phẳng (SBC) trong tứ diện S.ABC.',
        presetId: effectivePreset,
        params: baseParams,
        camera,
        auxPoints: isRegular
          ? [
              { id: 'M', label: 'M', mode: 'midpoint', a: 'B', b: 'C', color: '#0369a1' },
              {
                id: 'H',
                label: 'H',
                mode: 'foot-plane',
                p: 'A',
                a: 'S',
                b: 'B',
                c: 'C',
                color: '#dc2626',
              },
            ]
          : [
              {
                id: 'H',
                label: 'H',
                mode: 'foot-plane',
                p: 'A',
                a: 'S',
                b: 'B',
                c: 'C',
                color: '#dc2626',
              },
            ],
        segments: isRegular
          ? [
              {
                id: 'demo-AM',
                from: 'A',
                to: 'M',
                style: 'auto',
                color: '#0369a1',
                strokeWidth: 1.6,
              },
              {
                id: 'demo-SM',
                from: 'S',
                to: 'M',
                style: 'auto',
                color: '#0369a1',
                strokeWidth: 1.6,
              },
            ]
          : [],
        rightAngles: [{ id: 'demo-ra-AHC', a: 'A', vertex: 'H', b: 'C', color: '#dc2626' }],
        crossSections: [],
        shadedPlanes: [
          {
            id: 'plane-sbc',
            label: '(SBC)',
            vertices: ['S', 'B', 'C'],
            color: '#0284c7',
            opacity: 0.14,
          },
        ],
        distanceAnnotations: [
          {
            id: 'dist-demo-1',
            label: 'd(A,(SBC))',
            kind: 'point-plane',
            points: ['A', 'S', 'B', 'C'],
            color: '#dc2626',
            showValue: true,
          },
        ],
        angleAnnotations: [],
        title: 'Khoảng cách d(A, (SBC)) = AH',
      };
    }
    return {
      id: 'tu-dien-angle',
      kind,
      label: 'Góc (SC,(ABC))',
      description: 'Góc giữa cạnh bên SC và mặt đáy (ABC).',
      presetId: effectivePreset,
      params: baseParams,
      camera,
      auxPoints: [],
      segments: [],
      rightAngles: [],
      crossSections: [],
      shadedPlanes:
        baseParams.pyramidType === 'sa-perp'
          ? [
              {
                id: 'plane-sac',
                label: '(SAC)',
                vertices: ['S', 'A', 'C'],
                color: '#0284c7',
                opacity: 0.16,
              },
            ]
          : [],
      distanceAnnotations: [],
      angleAnnotations: [
        {
          id: 'ang-demo-1',
          label: 'φ',
          kind: 'line-plane',
          points: ['S', 'C', 'A', 'B', 'C'],
          color: '#0f766e',
          showValue: true,
        },
      ],
      title: 'Góc (SC, (ABC))',
    };
  }

  if (effectivePreset === 'lang-tru-tam-giac') {
    if (kind === 'section') {
      return {
        id: 'lang-tru-section',
        kind,
        label: 'Thiết diện (MNP)',
        description: "Lăng trụ ABC.A'B'C' cắt bởi (MNP) với M ∈ AA', N ∈ BB', P ∈ B'C'.",
        presetId: effectivePreset,
        params: baseParams,
        camera,
        auxPoints: [
          { id: 'M', label: 'M', mode: 'midpoint', a: 'A', b: "A'", color: '#dc2626' },
          { id: 'N', label: 'N', mode: 'ratio', a: 'B', b: "B'", t: 0.35, color: '#dc2626' },
          { id: 'P', label: 'P', mode: 'midpoint', a: "B'", b: "C'", color: '#dc2626' },
        ],
        segments: [],
        rightAngles: [],
        crossSections: [
          {
            id: 'cs-mnp',
            label: 'Thiết diện (MNP)',
            points: ['M', 'N', 'P'],
            color: '#0284c7',
            opacity: 0.22,
          },
        ],
        shadedPlanes: [],
        distanceAnnotations: [],
        angleAnnotations: [],
        title: "Thiết diện (MNP) của lăng trụ ABC.A'B'C'",
      };
    }
    if (kind === 'distance') {
      return {
        id: 'lang-tru-distance',
        kind,
        label: "Khoảng cách d(A,(BCC'B'))",
        description: "Hạ hình chiếu H của A lên mặt bên (BCC'B').",
        presetId: effectivePreset,
        params: baseParams,
        camera,
        auxPoints: [
          {
            id: 'H',
            label: 'H',
            mode: 'foot-plane',
            p: 'A',
            a: 'B',
            b: 'C',
            c: "C'",
            color: '#dc2626',
          },
        ],
        segments: [],
        rightAngles: [{ id: 'demo-ra-AHC', a: 'A', vertex: 'H', b: 'C', color: '#dc2626' }],
        crossSections: [],
        shadedPlanes: [
          {
            id: 'plane-bccb',
            label: "(BCC'B')",
            vertices: ['B', 'C', "C'", "B'"],
            color: '#0284c7',
            opacity: 0.14,
          },
        ],
        distanceAnnotations: [
          {
            id: 'dist-demo-1',
            label: "d(A,(BCC'B'))",
            kind: 'point-plane',
            points: ['A', 'B', 'C', "C'"],
            color: '#dc2626',
            showValue: true,
          },
        ],
        angleAnnotations: [],
        title: "Khoảng cách d(A, (BCC'B')) = AH",
      };
    }
    return {
      id: 'lang-tru-angle',
      kind,
      label: "Góc (A'B,(ABC))",
      description: "Góc giữa đường thẳng A'B và mặt đáy (ABC).",
      presetId: effectivePreset,
      params: baseParams,
      camera,
      auxPoints: [],
      segments: [
        { id: 'demo-ApB', from: "A'", to: 'B', style: 'auto', color: '#0f766e', strokeWidth: 1.9 },
      ],
      rightAngles: [],
      crossSections: [],
      shadedPlanes: [
        {
          id: 'plane-aab',
          label: "(A'AB)",
          vertices: ["A'", 'A', 'B'],
          color: '#0284c7',
          opacity: 0.15,
        },
      ],
      distanceAnnotations: [],
      angleAnnotations: [
        {
          id: 'ang-demo-1',
          label: 'φ',
          kind: 'line-plane',
          points: ["A'", 'B', 'A', 'B', 'C'],
          color: '#0f766e',
          showValue: true,
        },
      ],
      title: "Góc (A'B, (ABC))",
    };
  }

  if (effectivePreset === 'hinh-hop') {
    if (kind === 'section') {
      return {
        id: 'hinh-hop-section',
        kind,
        label: 'Thiết diện (MNP)',
        description: "Hình hộp cắt bởi (MNP) với M ∈ AA', N ∈ B'C', P ∈ CD.",
        presetId: effectivePreset,
        params: baseParams,
        camera,
        auxPoints: [
          { id: 'M', label: 'M', mode: 'midpoint', a: 'A', b: "A'", color: '#dc2626' },
          { id: 'N', label: 'N', mode: 'midpoint', a: "B'", b: "C'", color: '#dc2626' },
          { id: 'P', label: 'P', mode: 'midpoint', a: 'C', b: 'D', color: '#dc2626' },
        ],
        segments: [],
        rightAngles: [],
        crossSections: [
          {
            id: 'cs-mnp',
            label: 'Thiết diện (MNP)',
            points: ['M', 'N', 'P'],
            color: '#0284c7',
            opacity: 0.22,
          },
        ],
        shadedPlanes: [],
        distanceAnnotations: [],
        angleAnnotations: [],
        title: "Thiết diện (MNP) của hình hộp ABCD.A'B'C'D'",
      };
    }
    if (kind === 'distance') {
      const isUpright = Math.abs(baseParams.slantX) < 1e-6 && Math.abs(baseParams.slantY) < 1e-6;
      return {
        id: 'hinh-hop-distance',
        kind,
        label: "Khoảng cách d(A,(A'BD))",
        description: isUpright
          ? "Kẻ AK ⊥ BD và hạ AH ⊥ A'K xác định chính xác d(A, (A'BD))."
          : "Hạ hình chiếu H của A lên mặt phẳng chéo (A'BD).",
        presetId: effectivePreset,
        params: { ...baseParams, showBaseDiagonals: true },
        camera,
        auxPoints: isUpright
          ? [
              { id: 'K', label: 'K', mode: 'foot-line', p: 'A', a: 'B', b: 'D', color: '#0369a1' },
              { id: 'H', label: 'H', mode: 'foot-line', p: 'A', a: "A'", b: 'K', color: '#dc2626' },
            ]
          : [
              {
                id: 'H',
                label: 'H',
                mode: 'foot-plane',
                p: 'A',
                a: "A'",
                b: 'B',
                c: 'D',
                color: '#dc2626',
              },
            ],
        segments: isUpright
          ? [
              {
                id: 'demo-BD',
                from: 'B',
                to: 'D',
                style: 'auto',
                color: '#475569',
                strokeWidth: 1.5,
              },
              {
                id: 'demo-AK',
                from: 'A',
                to: 'K',
                style: 'auto',
                color: '#0369a1',
                strokeWidth: 1.6,
              },
              {
                id: 'demo-ApK',
                from: "A'",
                to: 'K',
                style: 'auto',
                color: '#0369a1',
                strokeWidth: 1.7,
              },
            ]
          : [],
        rightAngles: isUpright
          ? [
              { id: 'demo-ra-AKD', a: 'A', vertex: 'K', b: 'D', color: '#0369a1' },
              { id: 'demo-ra-AHK', a: 'A', vertex: 'H', b: 'K', color: '#dc2626' },
            ]
          : [{ id: 'demo-ra-AHB', a: 'A', vertex: 'H', b: 'B', color: '#dc2626' }],
        crossSections: [],
        shadedPlanes: [
          {
            id: 'plane-apbd',
            label: "(A'BD)",
            vertices: ["A'", 'B', 'D'],
            color: '#0284c7',
            opacity: 0.14,
          },
        ],
        distanceAnnotations: [
          {
            id: 'dist-demo-1',
            label: "d(A,(A'BD))",
            kind: 'point-plane',
            points: ['A', "A'", 'B', 'D'],
            color: '#dc2626',
            showValue: true,
          },
        ],
        angleAnnotations: [],
        title: "Khoảng cách d(A, (A'BD)) = AH",
      };
    }
    return {
      id: 'hinh-hop-angle',
      kind,
      label: "Góc (A'C,(ABCD))",
      description: "Góc giữa đường chéo A'C và mặt đáy (ABCD).",
      presetId: effectivePreset,
      params: baseParams,
      camera,
      auxPoints: [],
      segments: [
        { id: 'demo-AC', from: 'A', to: 'C', style: 'auto', color: '#0f766e', strokeWidth: 1.7 },
        { id: 'demo-ApC', from: "A'", to: 'C', style: 'auto', color: '#0f766e', strokeWidth: 2.0 },
      ],
      rightAngles: [],
      crossSections: [],
      shadedPlanes: [
        {
          id: 'plane-apac',
          label: "(A'AC)",
          vertices: ["A'", 'A', 'C'],
          color: '#0284c7',
          opacity: 0.15,
        },
      ],
      distanceAnnotations: [],
      angleAnnotations: [
        {
          id: 'ang-demo-1',
          label: 'φ',
          kind: 'line-plane',
          points: ["A'", 'C', 'A', 'B', 'D'],
          color: '#0f766e',
          showValue: true,
        },
      ],
      title: "Góc (A'C, (ABCD))",
    };
  }

  // chop-cut-deu
  if (kind === 'section') {
    return {
      id: 'chop-cut-section',
      kind,
      label: 'Thiết diện (MNP)',
      description: "Chóp cụt đều cắt bởi (MNP) với M ∈ AA', N ∈ BB', P ∈ CD.",
      presetId: effectivePreset,
      params: { ...baseParams, showBaseDiagonals: true, showAltitude: true },
      camera,
      auxPoints: [
        { id: 'M', label: 'M', mode: 'midpoint', a: 'A', b: "A'", color: '#dc2626' },
        { id: 'N', label: 'N', mode: 'midpoint', a: 'B', b: "B'", color: '#dc2626' },
        { id: 'P', label: 'P', mode: 'midpoint', a: 'C', b: 'D', color: '#dc2626' },
      ],
      segments: [],
      rightAngles: [],
      crossSections: [
        {
          id: 'cs-mnp',
          label: 'Thiết diện (MNP)',
          points: ['M', 'N', 'P'],
          color: '#0284c7',
          opacity: 0.22,
        },
      ],
      shadedPlanes: [],
      distanceAnnotations: [],
      angleAnnotations: [],
      title: "Thiết diện (MNP) của chóp cụt đều ABCD.A'B'C'D'",
    };
  }
  if (kind === 'distance') {
    return {
      id: 'chop-cut-distance',
      kind,
      label: "Khoảng cách d(O,(BCC'B'))",
      description:
        "Gọi I, I' lần lượt là trung điểm BC, B'C', hạ OH ⊥ II' xác định chính xác d(O, (BCC'B')).",
      presetId: effectivePreset,
      params: { ...baseParams, showBaseDiagonals: true, showAltitude: true },
      camera,
      auxPoints: [
        { id: 'I', label: 'I', mode: 'midpoint', a: 'B', b: 'C', color: '#0369a1' },
        { id: "I'", label: "I'", mode: 'midpoint', a: "B'", b: "C'", color: '#0369a1' },
        { id: 'H', label: 'H', mode: 'foot-line', p: 'O', a: 'I', b: "I'", color: '#dc2626' },
      ],
      segments: [
        { id: 'demo-OI', from: 'O', to: 'I', style: 'auto', color: '#0369a1', strokeWidth: 1.6 },
        { id: 'demo-IIp', from: 'I', to: "I'", style: 'auto', color: '#0369a1', strokeWidth: 1.7 },
      ],
      rightAngles: [{ id: 'demo-ra-OHIp', a: 'O', vertex: 'H', b: "I'", color: '#dc2626' }],
      crossSections: [],
      shadedPlanes: [
        {
          id: 'plane-bccb',
          label: "(BCC'B')",
          vertices: ['B', 'C', "C'", "B'"],
          color: '#0284c7',
          opacity: 0.14,
        },
      ],
      distanceAnnotations: [
        {
          id: 'dist-demo-1',
          label: "d(O,(BCC'B'))",
          kind: 'point-plane',
          points: ['O', 'B', 'C', "C'"],
          color: '#dc2626',
          showValue: true,
        },
      ],
      angleAnnotations: [],
      title: "Khoảng cách d(O, (BCC'B')) = OH",
    };
  }
  return {
    id: 'chop-cut-angle',
    kind,
    label: "Góc (CC',(ABCD))",
    description: "Góc giữa cạnh bên CC' và mặt đáy lớn (ABCD).",
    presetId: effectivePreset,
    params: { ...baseParams, showBaseDiagonals: true, showAltitude: true },
    camera,
    auxPoints: [],
    segments: [],
    rightAngles: [],
    crossSections: [],
    shadedPlanes: [],
    distanceAnnotations: [],
    angleAnnotations: [
      {
        id: 'ang-demo-1',
        label: 'φ',
        kind: 'line-plane',
        points: ['C', "C'", 'A', 'B', 'D'],
        color: '#0f766e',
        showValue: true,
      },
    ],
    title: "Góc (CC', (ABCD))",
  };
}

export const TOAN11_DEMO_SCENARIOS: readonly DemoScenario[] = [
  buildDemoScenarioForPreset('chop-tu-giac-sa', 'section', SOLID_PRESETS[0]!.defaultParams),
  buildDemoScenarioForPreset('chop-tu-giac-sa', 'distance', SOLID_PRESETS[0]!.defaultParams),
  buildDemoScenarioForPreset('chop-tu-giac-sa', 'angle', SOLID_PRESETS[0]!.defaultParams),
];

// -----------------------------------------------------------------------------
// Scene Resolution
// -----------------------------------------------------------------------------

function pickAnchorHint(dx: number, dy: number): ProjectedVertex['anchorHint'] {
  if (Math.abs(dx) < 5) return dy <= 0 ? 'above' : 'below';
  if (Math.abs(dy) < 5) return dx >= 0 ? 'right' : 'left';
  if (dy < 0) return dx >= 0 ? 'above right' : 'above left';
  return dx >= 0 ? 'below right' : 'below left';
}

export function resolveGeometry3DScene(
  input: Geometry3DSceneInput,
  width = 800,
  height = 600,
): ResolvedGeometry3DScene {
  const solid = buildSolid(input.presetId, input.params);
  const metrics = computeSolidMetrics(solid);
  const basis = computeCameraBasis(input.camera.yaw, input.camera.pitch);

  // Gather built-in + user auxiliary points
  const basePoints: Record<string, Vec3> = { ...solid.vertexMap };
  const labelMap: Record<string, string> = {};
  const isAuxMap: Record<string, boolean> = {};
  const colorMap: Record<string, string> = {};

  for (const v of solid.vertices) {
    labelMap[v.id] = v.label;
    isAuxMap[v.id] = false;
    colorMap[v.id] = '#111827';
  }
  for (const ap of solid.builtInAuxPoints) {
    basePoints[ap.id] = ap.pos;
    labelMap[ap.id] = ap.label;
    isAuxMap[ap.id] = true;
    colorMap[ap.id] = '#475569';
  }

  const auxResult = resolveAuxPoints(basePoints, input.auxPoints);
  const allPoints = auxResult.points;
  for (const spec of input.auxPoints) {
    if (allPoints[spec.id]) {
      labelMap[spec.id] = spec.label.trim() || spec.id;
      isAuxMap[spec.id] = true;
      colorMap[spec.id] = spec.color || '#dc2626';
    }
  }

  // Compute auto-scale so the solid (or free points) fit neatly inside the canvas
  const titleMarginTop = input.title.trim() ? 48 : 26;
  const padX = 88;
  const padY = 64;
  const usableW = Math.max(200, width - padX * 2);
  const usableH = Math.max(200, height - titleMarginTop - padY);
  const cx = width / 2 + (input.camera.panX ?? 0);
  const cy = titleMarginTop + usableH / 2 + 6 + (input.camera.panY ?? 0);
  const sceneCenter: Vec3 = solid.vertices.length > 0 ? solid.center : [0, 0, 1.5];

  let maxExtX = solid.vertices.length > 0 ? 1e-3 : 4.0;
  let maxExtY = solid.vertices.length > 0 ? 1e-3 : 3.0;
  const extentSources =
    solid.vertices.length > 0 ? solid.vertices.map((v) => v.pos) : Object.values(allPoints);
  for (const pos of extentSources) {
    const rel = vecSub(pos, sceneCenter);
    maxExtX = Math.max(maxExtX, Math.abs(vecDot(rel, basis.right)));
    maxExtY = Math.max(maxExtY, Math.abs(vecDot(rel, basis.up)));
  }
  const baseScale = Math.min(usableW / (2 * maxExtX), usableH / (2 * maxExtY)) * 0.92;
  const scale = Math.max(24, Math.min(180, baseScale * (input.camera.zoom || 1)));

  const proj = (p: Vec3) =>
    projectPoint3D(p, sceneCenter, basis, scale, cx, cy, input.camera.projection);

  // Project solid faces (soft light-blue palette)
  const faceFrontMap: boolean[] = solid.faces.map((f) => vecDot(f.normal, basis.vCam) > 1e-6);
  const faces: ProjectedFace[] = solid.faces.map((face, idx) => {
    const projPts = face.vertices.map((id) => proj(solid.vertexMap[id] ?? [0, 0, 0]));
    const depth = projPts.reduce((s, p) => s + p.depth, 0) / Math.max(1, projPts.length);
    return {
      id: face.id,
      points: projPts.map((p) => p.screen),
      depth,
      frontFacing: faceFrontMap[idx] ?? false,
      fillOpacity: face.isBase ? 0.22 : face.isTop ? 0.14 : faceFrontMap[idx] ? 0.13 : 0.06,
      isBase: Boolean(face.isBase),
    };
  });
  faces.sort((a, b) => a.depth - b.depth);

  // Project cross-sections & shaded planes
  const overlays: ProjectedPolygonOverlay[] = [];
  const crossSectionResults: CrossSectionResult[] = [];
  const extraCrossEdges: ProjectedEdge[] = [];

  for (const cs of input.crossSections) {
    const p1 = allPoints[cs.points[0]];
    const p2 = allPoints[cs.points[1]];
    const p3 = allPoints[cs.points[2]];
    if (!p1 || !p2 || !p3) {
      crossSectionResults.push({
        specId: cs.id,
        label: cs.label,
        color: cs.color,
        opacity: cs.opacity,
        vertices: [],
        area: 0,
        perimeter: 0,
        error: 'Thiếu điểm xác định mặt phẳng cắt.',
      });
      continue;
    }
    const res = computeSolidCrossSection(solid, p1, p2, p3, cs);
    crossSectionResults.push(res);
    if (!res.error && res.vertices.length >= 3) {
      const projVerts = res.vertices.map((v) => proj(v.coords));
      const depth = projVerts.reduce((s, vp) => s + vp.depth, 0) / projVerts.length;
      overlays.push({
        id: cs.id,
        label: cs.label,
        points: projVerts.map((vp) => vp.screen),
        color: cs.color,
        opacity: cs.opacity,
        depth,
        isCrossSection: true,
      });

      for (let i = 0; i < res.vertices.length; i += 1) {
        const va = res.vertices[i]!;
        const vb = res.vertices[(i + 1) % res.vertices.length]!;
        const mid = vecLerp(va.coords, vb.coords, 0.5);
        // Slightly test visibility against solid; a boundary edge lying on a front face is solid
        const onFrontFace = solid.faces.some(
          (f, fi) => faceFrontMap[fi] && Math.abs(vecDot(f.normal, vecSub(mid, f.center))) < 1e-3,
        );
        const dashed = input.autoHiddenLines
          ? !onFrontFace && isPointOccludedBySolid(mid, solid, basis.vCam)
          : false;
        extraCrossEdges.push({
          id: `${cs.id}-edge-${i}`,
          from: va.edgeLabel,
          to: vb.edgeLabel,
          p1: projVerts[i]!.screen,
          p2: projVerts[(i + 1) % res.vertices.length]!.screen,
          dashed,
          color: cs.color,
          strokeWidth: 2.3,
          isSolidEdge: false,
        });
      }
    }
  }

  for (const sp of input.shadedPlanes) {
    const pts3D = sp.vertices.map((id) => allPoints[id]).filter((p): p is Vec3 => Boolean(p));
    if (pts3D.length < 3) continue;
    const projVerts = pts3D.map((p) => proj(p));
    const depth = projVerts.reduce((s, vp) => s + vp.depth, 0) / projVerts.length;
    overlays.push({
      id: sp.id,
      label: sp.label,
      points: projVerts.map((vp) => vp.screen),
      color: sp.color,
      opacity: sp.opacity,
      depth,
      isCrossSection: false,
    });
  }
  overlays.sort((a, b) => a.depth - b.depth);

  // Project solid edges
  const edges: ProjectedEdge[] = solid.edges.map((edge) => {
    const pA = solid.vertexMap[edge.from] ?? [0, 0, 0];
    const pB = solid.vertexMap[edge.to] ?? [0, 0, 0];
    const isVisible = edge.faces.some((fi) => faceFrontMap[fi]);
    const dashed = input.autoHiddenLines ? !isVisible : false;
    return {
      id: `edge-${edge.from}-${edge.to}`,
      from: edge.from,
      to: edge.to,
      p1: proj(pA).screen,
      p2: proj(pB).screen,
      dashed,
      color: '#111827',
      strokeWidth: dashed ? 1.55 : 2.15,
      isSolidEdge: true,
    };
  });

  // Built-in & user segments
  const allSegSpecs = [...solid.builtInSegments, ...input.segments];
  for (const seg of allSegSpecs) {
    const pA = allPoints[seg.from];
    const pB = allPoints[seg.to];
    if (!pA || !pB) continue;
    const mid = vecLerp(pA, pB, 0.5);
    let dashed = false;
    if (seg.style === 'dashed') {
      dashed = true;
    } else if (seg.style === 'solid') {
      dashed = false;
    } else if (input.autoHiddenLines) {
      dashed = isPointOccludedBySolid(mid, solid, basis.vCam);
    }
    edges.push({
      id: seg.id,
      from: seg.from,
      to: seg.to,
      p1: proj(pA).screen,
      p2: proj(pB).screen,
      dashed,
      color: seg.color,
      strokeWidth: seg.strokeWidth ?? (dashed ? 1.6 : 2.0),
      isSolidEdge: false,
    });
  }

  edges.push(...extraCrossEdges);

  // Right-angle markers (0.30 world-unit parallelogram legs)
  const rightAngles: ProjectedRightAngle[] = [];
  if (input.showRightAngles) {
    const allRa = [...solid.builtInRightAngles, ...input.rightAngles];
    const leg = Math.max(
      0.2,
      Math.min(0.42, 0.08 * Math.min(input.params.a, input.params.h) + 0.06),
    );
    for (const ra of allRa) {
      const pA = allPoints[ra.a];
      const pV = allPoints[ra.vertex];
      const pB = allPoints[ra.b];
      if (!pA || !pV || !pB) continue;
      const d1 = vecSub(pA, pV);
      const d2 = vecSub(pB, pV);
      const n1 = vecNorm(d1);
      const n2 = vecNorm(d2);
      if (n1 < 1e-5 || n2 < 1e-5) continue;
      const u1 = vecScale(d1, 1 / n1);
      const u2 = vecScale(d2, 1 / n2);
      // Skip degenerate/nearly collinear triples
      if (Math.abs(vecDot(u1, u2)) > 0.96) continue;
      const legLen = Math.min(leg, n1 * 0.35, n2 * 0.35);
      const q1 = vecAdd(pV, vecScale(u1, legLen));
      const q2 = vecAdd(vecAdd(pV, vecScale(u1, legLen)), vecScale(u2, legLen));
      const q3 = vecAdd(pV, vecScale(u2, legLen));
      const mid = vecLerp(pV, q2, 0.5);
      const dashed = input.autoHiddenLines ? isPointOccludedBySolid(mid, solid, basis.vCam) : false;
      rightAngles.push({
        id: ra.id,
        points: [proj(q1).screen, proj(q2).screen, proj(q3).screen],
        color: ra.color ?? '#334155',
        dashed,
      });
    }
  }

  // Resolve editable distance annotations
  const distances: ResolvedDistanceAnnotation[] = [];
  for (const dSpec of input.distanceAnnotations ?? []) {
    const pts = dSpec.points.map((id) => allPoints[id]);
    const cleanLabel = dSpec.label.trim();
    const fail = (err: string) =>
      distances.push({
        id: dSpec.id,
        label: cleanLabel,
        displayText: cleanLabel || '—',
        kind: dSpec.kind,
        value: NaN,
        p1: [0, 0],
        p2: [0, 0],
        labelPos: [0, 0],
        color: dSpec.color,
        dashed: false,
        showFootDot1: false,
        showFootDot2: false,
        error: err,
      });

    let endA: Vec3 | null;
    let endB: Vec3 | null;
    let dot1 = false;
    let dot2 = false;
    let val: number;

    if (dSpec.kind === 'point-point') {
      if (!pts[0] || !pts[1]) {
        fail('Thiếu điểm A hoặc B.');
        continue;
      }
      endA = pts[0];
      endB = pts[1];
      val = distancePointPoint(endA, endB);
    } else if (dSpec.kind === 'point-line') {
      const [P, A, B] = pts;
      if (!P || !A || !B) {
        fail('Thiếu điểm P, A hoặc B.');
        continue;
      }
      const ab = vecSub(B, A);
      const ab2 = vecDot(ab, ab);
      if (ab2 < EPS) {
        fail('Hai điểm A, B trùng nhau.');
        continue;
      }
      const t = vecDot(vecSub(P, A), ab) / ab2;
      endA = P;
      endB = vecAdd(A, vecScale(ab, t));
      dot2 = true;
      val = vecDist(endA, endB);
    } else if (dSpec.kind === 'point-plane') {
      const [P, A, B, C] = pts;
      if (!P || !A || !B || !C) {
        fail('Thiếu điểm P hoặc 3 điểm của mặt phẳng.');
        continue;
      }
      const n = vecCross(vecSub(B, A), vecSub(C, A));
      const n2 = vecDot(n, n);
      if (n2 < EPS) {
        fail('Ba điểm mặt phẳng thẳng hàng.');
        continue;
      }
      const distSigned = vecDot(vecSub(P, A), n) / n2;
      endA = P;
      endB = vecSub(P, vecScale(n, distSigned));
      dot2 = true;
      val = vecDist(endA, endB);
    } else {
      // skew-lines
      const [A, B, C, D] = pts;
      if (!A || !B || !C || !D) {
        fail('Thiếu điểm của 2 đường thẳng AB và CD.');
        continue;
      }
      const u = vecSub(B, A);
      const v = vecSub(D, C);
      const w = vecSub(A, C);
      const aa = vecDot(u, u);
      const bb = vecDot(u, v);
      const cc = vecDot(v, v);
      const dd = vecDot(u, w);
      const ee = vecDot(v, w);
      const denom = aa * cc - bb * bb;
      if (aa < EPS || cc < EPS) {
        fail('Đường thẳng bị suy biến.');
        continue;
      }
      if (Math.abs(denom) < 1e-8) {
        const t = vecDot(vecSub(C, A), u) / aa;
        endA = vecAdd(A, vecScale(u, t));
        endB = C;
      } else {
        const s = (bb * ee - cc * dd) / denom;
        const t = (aa * ee - bb * dd) / denom;
        endA = vecAdd(A, vecScale(u, s));
        endB = vecAdd(C, vecScale(v, t));
      }
      dot1 = true;
      dot2 = true;
      val = vecDist(endA, endB);
    }

    if (!endA || !endB || !Number.isFinite(val)) continue;
    const p1 = proj(endA).screen;
    const p2 = proj(endB).screen;
    const mid3D = vecLerp(endA, endB, 0.5);
    const dashed =
      input.autoHiddenLines && solid.faces.length > 0
        ? isPointOccludedBySolid(mid3D, solid, basis.vCam)
        : false;
    const dx = p2[0] - p1[0];
    const dy = p2[1] - p1[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const valStr = Number(val.toFixed(2)).toString();
    const displayText = dSpec.showValue
      ? cleanLabel
        ? `${cleanLabel} ≈ ${valStr}`
        : `d ≈ ${valStr}`
      : cleanLabel || `d ≈ ${valStr}`;
    distances.push({
      id: dSpec.id,
      label: cleanLabel,
      displayText,
      kind: dSpec.kind,
      value: val,
      p1,
      p2,
      labelPos: [(p1[0] + p2[0]) / 2 + nx * 13, (p1[1] + p2[1]) / 2 + ny * 13],
      color: dSpec.color,
      dashed,
      showFootDot1: dot1,
      showFootDot2: dot2,
    });
  }

  // Resolve editable angle annotations with 3D-projected arcs
  const buildArc = (
    vertex3D: Vec3,
    dir1: Vec3,
    dir2: Vec3,
    radius: number,
  ): { arcPoints: Vec2[]; labelPos: Vec2 } => {
    const u1 = vecNormalize(dir1);
    const u2 = vecNormalize(dir2);
    if (vecNorm(u1) < EPS || vecNorm(u2) < EPS) {
      const vs = proj(vertex3D).screen;
      return { arcPoints: [], labelPos: [vs[0], vs[1] - 16] };
    }
    const dotVal = Math.max(-1, Math.min(1, vecDot(u1, u2)));
    const theta = Math.acos(dotVal);
    if (theta < 0.02 || !Number.isFinite(theta)) {
      const vs = proj(vertex3D).screen;
      return { arcPoints: [], labelPos: [vs[0], vs[1] - 16] };
    }
    const perpRaw = vecSub(u2, vecScale(u1, dotVal));
    const perp = vecNorm(perpRaw) > EPS ? vecNormalize(perpRaw) : ([0, 0, 1] as Vec3);
    const steps = 14;
    const pts: Vec2[] = [];
    for (let i = 0; i <= steps; i += 1) {
      const ang = (theta * i) / steps;
      const p3 = vecAdd(
        vertex3D,
        vecScale(vecAdd(vecScale(u1, Math.cos(ang)), vecScale(perp, Math.sin(ang))), radius),
      );
      pts.push(proj(p3).screen);
    }
    const midAng = theta / 2;
    const lbl3 = vecAdd(
      vertex3D,
      vecScale(
        vecAdd(vecScale(u1, Math.cos(midAng)), vecScale(perp, Math.sin(midAng))),
        radius + 0.34,
      ),
    );
    return { arcPoints: pts, labelPos: proj(lbl3).screen };
  };

  const angles: ResolvedAngleAnnotation[] = [];
  const baseArcRadius = Math.max(
    0.45,
    Math.min(0.95, 0.2 * Math.min(input.params.a || 3.6, input.params.h || 3.6)),
  );
  for (const aSpec of input.angleAnnotations ?? []) {
    const pts = aSpec.points.map((id) => allPoints[id]);
    const cleanLabel = aSpec.label.trim();
    const fail = (err: string) =>
      angles.push({
        id: aSpec.id,
        label: cleanLabel,
        displayText: cleanLabel || '—',
        kind: aSpec.kind,
        valueDeg: NaN,
        vertexScreen: null,
        arcPoints: [],
        labelPos: [0, 0],
        color: aSpec.color,
        error: err,
      });

    let valDeg: number;
    let vertex3D: Vec3 | null = null;
    let arcPoints: Vec2[] = [];
    let labelPos: Vec2 = [width / 2, height / 2];

    if (aSpec.kind === 'vertex') {
      const [A, B, C] = pts;
      if (!A || !B || !C) {
        fail('Thiếu điểm A, B hoặc C.');
        continue;
      }
      valDeg = angleAtVertex(A, B, C);
      vertex3D = B;
      const r = Math.min(baseArcRadius, vecDist(A, B) * 0.4, vecDist(C, B) * 0.4);
      const built = buildArc(B, vecSub(A, B), vecSub(C, B), Math.max(0.28, r));
      arcPoints = built.arcPoints;
      labelPos = built.labelPos;
    } else if (aSpec.kind === 'line-line') {
      const [A, B, C, D] = pts;
      if (!A || !B || !C || !D) {
        fail('Thiếu điểm của hai đường thẳng AB và CD.');
        continue;
      }
      valDeg = angleBetweenLines(A, B, C, D);
      const ids = aSpec.points;
      const shared =
        ids[0] === ids[2] || ids[0] === ids[3]
          ? A
          : ids[1] === ids[2] || ids[1] === ids[3]
            ? B
            : null;
      if (shared) {
        vertex3D = shared;
        const other1 = vecDist(shared, A) > EPS ? A : B;
        const other2 = vecDist(shared, C) > EPS ? C : D;
        const d1 = vecSub(other1, shared);
        let d2 = vecSub(other2, shared);
        if (vecDot(d1, d2) < 0) d2 = vecScale(d2, -1);
        const built = buildArc(shared, d1, d2, baseArcRadius);
        arcPoints = built.arcPoints;
        labelPos = built.labelPos;
      } else {
        labelPos = proj(vecLerp(A, B, 0.5)).screen;
      }
    } else if (aSpec.kind === 'line-plane') {
      const [A, B, P, Q, R] = pts;
      if (!A || !B || !P || !Q || !R) {
        fail('Thiếu điểm đường thẳng AB hoặc mặt phẳng (PQR).');
        continue;
      }
      valDeg = angleLinePlane(A, B, P, Q, R);
      const n = vecCross(vecSub(Q, P), vecSub(R, P));
      const n2 = vecDot(n, n);
      if (n2 < EPS) {
        fail('Ba điểm mặt phẳng thẳng hàng.');
        continue;
      }
      const ab = vecSub(B, A);
      const denom = vecDot(ab, n);
      const dA = vecDot(vecSub(A, P), n);
      const dB = vecDot(vecSub(B, P), n);
      if (Math.abs(dA) < 1e-4) {
        vertex3D = A;
        const projB = vecSub(B, vecScale(n, dB / n2));
        const built = buildArc(A, ab, vecSub(projB, A), baseArcRadius);
        arcPoints = built.arcPoints;
        labelPos = built.labelPos;
      } else if (Math.abs(dB) < 1e-4) {
        vertex3D = B;
        const projA = vecSub(A, vecScale(n, dA / n2));
        const built = buildArc(B, vecSub(A, B), vecSub(projA, B), baseArcRadius);
        arcPoints = built.arcPoints;
        labelPos = built.labelPos;
      } else if (Math.abs(denom) > 1e-5) {
        const t = -dA / denom;
        const inter = vecAdd(A, vecScale(ab, t));
        const farPt = Math.abs(dA) >= Math.abs(dB) ? A : B;
        const dFar = vecDot(vecSub(farPt, P), n);
        const projFar = vecSub(farPt, vecScale(n, dFar / n2));
        vertex3D = inter;
        const built = buildArc(inter, vecSub(farPt, inter), vecSub(projFar, inter), baseArcRadius);
        arcPoints = built.arcPoints;
        labelPos = built.labelPos;
      } else {
        labelPos = proj(vecLerp(A, B, 0.5)).screen;
      }
    } else {
      // plane-plane
      const [A1, B1, C1, A2, B2, C2] = pts;
      if (!A1 || !B1 || !C1 || !A2 || !B2 || !C2) {
        fail('Thiếu điểm của hai mặt phẳng.');
        continue;
      }
      valDeg = angleBetweenPlanes(A1, B1, C1, A2, B2, C2);
      const ids1 = aSpec.points.slice(0, 3);
      const ids2 = aSpec.points.slice(3, 6);
      const common = ids1.filter((id) => ids2.includes(id));
      if (common.length >= 2 && allPoints[common[0]!] && allPoints[common[1]!]) {
        const U = allPoints[common[0]!]!;
        const V = allPoints[common[1]!]!;
        const edgeDir = vecNormalize(vecSub(V, U));
        const mid = vecLerp(U, V, 0.5);
        const other1 = [A1, B1, C1].find((p) => vecDist(p, U) > 1e-4 && vecDist(p, V) > 1e-4);
        const other2 = [A2, B2, C2].find((p) => vecDist(p, U) > 1e-4 && vecDist(p, V) > 1e-4);
        if (other1 && other2) {
          const w1 = vecSub(other1, U);
          const d1 = vecSub(w1, vecScale(edgeDir, vecDot(w1, edgeDir)));
          const w2 = vecSub(other2, U);
          let d2 = vecSub(w2, vecScale(edgeDir, vecDot(w2, edgeDir)));
          if (vecDot(d1, d2) < 0) d2 = vecScale(d2, -1);
          vertex3D = mid;
          const built = buildArc(mid, d1, d2, baseArcRadius);
          arcPoints = built.arcPoints;
          labelPos = built.labelPos;
        }
      } else {
        labelPos = proj(polygonCentroid3D([A1, B1, C1])).screen;
      }
    }

    if (!Number.isFinite(valDeg)) continue;
    const degStr = `${Number(valDeg.toFixed(1))}°`;
    const displayText = aSpec.showValue
      ? cleanLabel
        ? `${cleanLabel} ≈ ${degStr}`
        : degStr
      : cleanLabel || degStr;
    angles.push({
      id: aSpec.id,
      label: cleanLabel,
      displayText,
      kind: aSpec.kind,
      valueDeg: valDeg,
      vertexScreen: vertex3D ? proj(vertex3D).screen : null,
      arcPoints,
      labelPos,
      color: aSpec.color,
    });
  }

  // Vertices & smart outward label positioning
  const centerScreen = proj(sceneCenter).screen;
  const vertices: ProjectedVertex[] = [];
  for (const [id, pos3D] of Object.entries(allPoints)) {
    const { screen, depth } = proj(pos3D);
    let dx = screen[0] - centerScreen[0];
    let dy = screen[1] - centerScreen[1];
    const len = Math.hypot(dx, dy);
    if (len < 1) {
      dx = 0;
      dy = -1;
    } else {
      dx /= len;
      dy /= len;
    }
    const offsetDist = isAuxMap[id] ? 16 : 19;
    const userOff = input.labelOffsets[id] ?? [0, 0];
    const autoX = dx * offsetDist;
    const autoY = dy * offsetDist;
    const finalDx = autoX + userOff[0];
    const finalDy = autoY + userOff[1];
    vertices.push({
      id,
      label: labelMap[id] ?? id,
      pos3D,
      screen,
      labelPos: [screen[0] + finalDx, screen[1] + finalDy],
      depth,
      isAux: Boolean(isAuxMap[id]),
      color: colorMap[id] ?? '#111827',
      anchorHint: pickAnchorHint(finalDx, finalDy),
    });
  }

  // Corner Oxyz triad
  let triad: ResolvedTriad | null = null;
  if (input.showTriad) {
    const ox = 54;
    const oy = height - 48;
    const tLen = 30;
    const projectVec = (v: Vec3): Vec2 => [
      ox + vecDot(v, basis.right) * tLen,
      oy - vecDot(v, basis.up) * tLen,
    ];
    triad = {
      origin: [ox, oy],
      xEnd: projectVec([1, 0, 0]),
      yEnd: projectVec([0, 1, 0]),
      zEnd: projectVec([0, 0, 1]),
    };
  }

  return {
    width,
    height,
    scale,
    sceneCenter,
    cx,
    cy,
    projection: input.camera.projection,
    solid,
    metrics,
    basis,
    allPoints,
    auxErrors: auxResult.errors,
    faces,
    overlays,
    crossSectionResults,
    edges,
    rightAngles,
    distances,
    angles,
    vertices,
    triad,
    title: input.title,
    showGrid: input.showGrid !== false,
    showFaces: input.showFaces,
    showRightAngles: input.showRightAngles,
    showLabels: input.showLabels,
    showTriad: input.showTriad,
  };
}

// -----------------------------------------------------------------------------
// SVG Export
// -----------------------------------------------------------------------------

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function ptsToAttr(pts: readonly Vec2[]): string {
  return pts.map((p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`).join(' ');
}

export function buildGeometry3DSvgMarkup(resolved: ResolvedGeometry3DScene): string {
  const { width, height } = resolved;
  const parts: string[] = [];

  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
  );
  parts.push(
    `<style>.g3d-label{font-family:KaTeX_Math,'Times New Roman',Georgia,serif;font-style:italic;font-size:18px;}.g3d-title{font-family:KaTeX_Main,'Times New Roman',Georgia,serif;font-size:17px;font-weight:600;fill:#0f172a;}.g3d-triad{font-family:KaTeX_Math,'Times New Roman',Georgia,serif;font-style:italic;font-size:13px;font-weight:600;}</style>`,
  );
  parts.push(`<rect width="${width}" height="${height}" fill="#ffffff"/>`);

  // Faint drafting grid
  if (resolved.showGrid) {
    const step = 32;
    for (let gx = step; gx < width; gx += step) {
      parts.push(
        `<line x1="${gx}" y1="0" x2="${gx}" y2="${height}" stroke="#e2e8f0" stroke-width="0.85" stroke-opacity="0.65"/>`,
      );
    }
    for (let gy = step; gy < height; gy += step) {
      parts.push(
        `<line x1="0" y1="${gy}" x2="${width}" y2="${gy}" stroke="#e2e8f0" stroke-width="0.85" stroke-opacity="0.65"/>`,
      );
    }
  }

  // Solid faces (soft light blue)
  if (resolved.showFaces) {
    for (const face of resolved.faces) {
      const fill = face.isBase ? '#dbeafe' : '#bae6fd';
      parts.push(
        `<polygon points="${ptsToAttr(face.points)}" fill="${fill}" fill-opacity="${face.fillOpacity.toFixed(3)}" stroke="none"/>`,
      );
    }
  }

  // Overlays (cross-sections & shaded planes)
  for (const ov of resolved.overlays) {
    parts.push(
      `<polygon points="${ptsToAttr(ov.points)}" fill="${escapeXml(ov.color)}" fill-opacity="${ov.opacity.toFixed(3)}" stroke="${ov.isCrossSection ? 'none' : escapeXml(ov.color)}" stroke-opacity="0.45" stroke-width="1"/>`,
    );
  }

  // Right-angle marks
  if (resolved.showRightAngles) {
    for (const ra of resolved.rightAngles) {
      parts.push(
        `<polyline points="${ptsToAttr(ra.points)}" fill="none" stroke="${escapeXml(ra.color)}" stroke-width="1.35" stroke-linejoin="miter"${ra.dashed ? ' stroke-dasharray="3.5,2.5"' : ''}/>`,
      );
    }
  }

  // Angle arcs & labels
  for (const ang of resolved.angles) {
    if (ang.error) continue;
    if (ang.vertexScreen && ang.arcPoints.length >= 2) {
      const sector = [ang.vertexScreen, ...ang.arcPoints];
      parts.push(
        `<polygon points="${ptsToAttr(sector)}" fill="${escapeXml(ang.color)}" fill-opacity="0.16" stroke="none"/>`,
      );
      parts.push(
        `<polyline points="${ptsToAttr(ang.arcPoints)}" fill="none" stroke="${escapeXml(ang.color)}" stroke-width="1.6"/>`,
      );
    }
    const alx = ang.labelPos[0].toFixed(2);
    const aly = (ang.labelPos[1] + 4).toFixed(2);
    const txt = escapeXml(ang.displayText);
    parts.push(
      `<text x="${alx}" y="${aly}" text-anchor="middle" font-family="KaTeX_Main,'Times New Roman',serif" font-size="12.5" font-weight="600" stroke="#ffffff" stroke-width="3.6" stroke-linejoin="round" fill="none">${txt}</text>`,
    );
    parts.push(
      `<text x="${alx}" y="${aly}" text-anchor="middle" font-family="KaTeX_Main,'Times New Roman',serif" font-size="12.5" font-weight="600" fill="${escapeXml(ang.color)}">${txt}</text>`,
    );
  }

  // Distance segments & labels
  for (const d of resolved.distances) {
    if (d.error) continue;
    parts.push(
      `<line x1="${d.p1[0].toFixed(2)}" y1="${d.p1[1].toFixed(2)}" x2="${d.p2[0].toFixed(2)}" y2="${d.p2[1].toFixed(2)}" stroke="${escapeXml(d.color)}" stroke-width="2.1" stroke-linecap="round"${d.dashed ? ' stroke-dasharray="6,4"' : ''}/>`,
    );
    if (d.showFootDot1) {
      parts.push(
        `<circle cx="${d.p1[0].toFixed(2)}" cy="${d.p1[1].toFixed(2)}" r="3.1" fill="${escapeXml(d.color)}" stroke="#ffffff" stroke-width="1"/>`,
      );
    }
    if (d.showFootDot2) {
      parts.push(
        `<circle cx="${d.p2[0].toFixed(2)}" cy="${d.p2[1].toFixed(2)}" r="3.1" fill="${escapeXml(d.color)}" stroke="#ffffff" stroke-width="1"/>`,
      );
    }
    const dlx = d.labelPos[0].toFixed(2);
    const dly = (d.labelPos[1] + 4).toFixed(2);
    const dtxt = escapeXml(d.displayText);
    parts.push(
      `<text x="${dlx}" y="${dly}" text-anchor="middle" font-family="KaTeX_Main,'Times New Roman',serif" font-size="12.5" font-weight="600" stroke="#ffffff" stroke-width="3.6" stroke-linejoin="round" fill="none">${dtxt}</text>`,
    );
    parts.push(
      `<text x="${dlx}" y="${dly}" text-anchor="middle" font-family="KaTeX_Main,'Times New Roman',serif" font-size="12.5" font-weight="600" fill="${escapeXml(d.color)}">${dtxt}</text>`,
    );
  }

  // Dashed edges first, then solid edges
  const orderedEdges = [...resolved.edges].sort((a, b) => Number(b.dashed) - Number(a.dashed));
  for (const e of orderedEdges) {
    const dash = e.dashed ? ' stroke-dasharray="7,5"' : '';
    const opacity = e.dashed ? ' stroke-opacity="0.82"' : '';
    parts.push(
      `<line x1="${e.p1[0].toFixed(2)}" y1="${e.p1[1].toFixed(2)}" x2="${e.p2[0].toFixed(2)}" y2="${e.p2[1].toFixed(2)}" stroke="${escapeXml(e.color)}" stroke-width="${e.strokeWidth.toFixed(2)}" stroke-linecap="round"${dash}${opacity}/>`,
    );
  }

  // Vertex dots & labels
  for (const v of resolved.vertices) {
    const r = v.isAux ? 3.2 : 2.8;
    parts.push(
      `<circle cx="${v.screen[0].toFixed(2)}" cy="${v.screen[1].toFixed(2)}" r="${r}" fill="${escapeXml(v.color)}" stroke="#ffffff" stroke-width="1"/>`,
    );
    if (resolved.showLabels) {
      const lbl = escapeXml(v.label);
      const lx = v.labelPos[0].toFixed(2);
      const ly = (v.labelPos[1] + 5.5).toFixed(2);
      parts.push(
        `<text x="${lx}" y="${ly}" text-anchor="middle" class="g3d-label" stroke="#ffffff" stroke-width="4" stroke-linejoin="round" fill="none">${lbl}</text>`,
      );
      parts.push(
        `<text x="${lx}" y="${ly}" text-anchor="middle" class="g3d-label" fill="${escapeXml(v.color)}">${lbl}</text>`,
      );
    }
  }

  // Corner Oxyz triad
  if (resolved.triad) {
    const t = resolved.triad;
    const drawAxis = (end: Vec2, color: string, label: string) => {
      parts.push(
        `<line x1="${t.origin[0].toFixed(1)}" y1="${t.origin[1].toFixed(1)}" x2="${end[0].toFixed(1)}" y2="${end[1].toFixed(1)}" stroke="${color}" stroke-width="1.8" stroke-linecap="round"/>`,
      );
      const dx = end[0] - t.origin[0];
      const dy = end[1] - t.origin[1];
      const d = Math.hypot(dx, dy) || 1;
      parts.push(
        `<text x="${(end[0] + (dx / d) * 10).toFixed(1)}" y="${(end[1] + (dy / d) * 10 + 4).toFixed(1)}" text-anchor="middle" class="g3d-triad" fill="${color}">${label}</text>`,
      );
    };
    drawAxis(t.xEnd, '#dc2626', 'x');
    drawAxis(t.yEnd, '#16a34a', 'y');
    drawAxis(t.zEnd, '#2563eb', 'z');
    parts.push(
      `<circle cx="${t.origin[0].toFixed(1)}" cy="${t.origin[1].toFixed(1)}" r="2" fill="#334155"/>`,
    );
  }

  // Optional title
  const trimmedTitle = resolved.title.trim();
  if (trimmedTitle) {
    parts.push(
      `<text x="${(width / 2).toFixed(1)}" y="28" text-anchor="middle" class="g3d-title">${escapeXml(trimmedTitle)}</text>`,
    );
  }

  parts.push('</svg>');
  return parts.join('');
}

// -----------------------------------------------------------------------------
// High-DPI Canvas & PNG Export
// -----------------------------------------------------------------------------

const FONT_MAIN = "KaTeX_Main, 'Times New Roman', Georgia, serif";
const FONT_MATH = "KaTeX_Math, 'Times New Roman', Georgia, serif";

export function renderGeometry3DToCanvas(
  canvas: HTMLCanvasElement,
  resolved: ResolvedGeometry3DScene,
  scale = 3,
): void {
  const { width, height } = resolved;
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Không thể khởi tạo canvas 2D.');
  }

  ctx.save();
  ctx.scale(scale, scale);

  // White background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  // Faint drafting grid
  if (resolved.showGrid) {
    const step = 32;
    ctx.save();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 0.85;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    for (let gx = step; gx < width; gx += step) {
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, height);
    }
    for (let gy = step; gy < height; gy += step) {
      ctx.moveTo(0, gy);
      ctx.lineTo(width, gy);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Solid faces (soft light blue)
  if (resolved.showFaces) {
    for (const face of resolved.faces) {
      if (face.points.length < 3) continue;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(face.points[0]![0], face.points[0]![1]);
      for (let i = 1; i < face.points.length; i += 1) {
        ctx.lineTo(face.points[i]![0], face.points[i]![1]);
      }
      ctx.closePath();
      ctx.globalAlpha = face.fillOpacity;
      ctx.fillStyle = face.isBase ? '#dbeafe' : '#bae6fd';
      ctx.fill();
      ctx.restore();
    }
  }

  // Overlays
  for (const ov of resolved.overlays) {
    if (ov.points.length < 3) continue;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(ov.points[0]![0], ov.points[0]![1]);
    for (let i = 1; i < ov.points.length; i += 1) {
      ctx.lineTo(ov.points[i]![0], ov.points[i]![1]);
    }
    ctx.closePath();
    ctx.globalAlpha = ov.opacity;
    ctx.fillStyle = ov.color;
    ctx.fill();
    if (!ov.isCrossSection) {
      ctx.globalAlpha = 0.45;
      ctx.strokeStyle = ov.color;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();
  }

  // Right-angle markers
  if (resolved.showRightAngles) {
    for (const ra of resolved.rightAngles) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(ra.points[0][0], ra.points[0][1]);
      ctx.lineTo(ra.points[1][0], ra.points[1][1]);
      ctx.lineTo(ra.points[2][0], ra.points[2][1]);
      ctx.strokeStyle = ra.color;
      ctx.lineWidth = 1.35;
      ctx.lineJoin = 'miter';
      ctx.setLineDash(ra.dashed ? [3.5, 2.5] : []);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Angle arcs & labels
  for (const ang of resolved.angles) {
    if (ang.error) continue;
    if (ang.vertexScreen && ang.arcPoints.length >= 2) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(ang.vertexScreen[0], ang.vertexScreen[1]);
      for (const ap of ang.arcPoints) ctx.lineTo(ap[0], ap[1]);
      ctx.closePath();
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = ang.color;
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(ang.arcPoints[0]![0], ang.arcPoints[0]![1]);
      for (let i = 1; i < ang.arcPoints.length; i += 1) {
        ctx.lineTo(ang.arcPoints[i]![0], ang.arcPoints[i]![1]);
      }
      ctx.strokeStyle = ang.color;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.font = `600 12.5px ${FONT_MAIN}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3.6;
    ctx.strokeText(ang.displayText, ang.labelPos[0], ang.labelPos[1] + 4);
    ctx.fillStyle = ang.color;
    ctx.fillText(ang.displayText, ang.labelPos[0], ang.labelPos[1] + 4);
    ctx.restore();
  }

  // Distance segments & labels
  for (const d of resolved.distances) {
    if (d.error) continue;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(d.p1[0], d.p1[1]);
    ctx.lineTo(d.p2[0], d.p2[1]);
    ctx.strokeStyle = d.color;
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    ctx.setLineDash(d.dashed ? [6, 4] : []);
    ctx.stroke();
    ctx.restore();
    for (const [show, pt] of [
      [d.showFootDot1, d.p1],
      [d.showFootDot2, d.p2],
    ] as const) {
      if (!show) continue;
      ctx.save();
      ctx.beginPath();
      ctx.arc(pt[0], pt[1], 3.1, 0, Math.PI * 2);
      ctx.fillStyle = d.color;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.font = `600 12.5px ${FONT_MAIN}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3.6;
    ctx.strokeText(d.displayText, d.labelPos[0], d.labelPos[1] + 4);
    ctx.fillStyle = d.color;
    ctx.fillText(d.displayText, d.labelPos[0], d.labelPos[1] + 4);
    ctx.restore();
  }

  // Edges (dashed first, solid on top)
  const orderedEdges = [...resolved.edges].sort((a, b) => Number(b.dashed) - Number(a.dashed));
  for (const e of orderedEdges) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(e.p1[0], e.p1[1]);
    ctx.lineTo(e.p2[0], e.p2[1]);
    ctx.strokeStyle = e.color;
    ctx.lineWidth = e.strokeWidth;
    ctx.lineCap = 'round';
    ctx.globalAlpha = e.dashed ? 0.82 : 1;
    ctx.setLineDash(e.dashed ? [7, 5] : []);
    ctx.stroke();
    ctx.restore();
  }

  // Vertices & halo labels
  for (const v of resolved.vertices) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(v.screen[0], v.screen[1], v.isAux ? 3.2 : 2.8, 0, Math.PI * 2);
    ctx.fillStyle = v.color;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    if (resolved.showLabels) {
      ctx.save();
      ctx.font = `italic 18px ${FONT_MATH}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.strokeText(v.label, v.labelPos[0], v.labelPos[1] + 5.5);
      ctx.fillStyle = v.color;
      ctx.fillText(v.label, v.labelPos[0], v.labelPos[1] + 5.5);
      ctx.restore();
    }
  }

  // Corner Oxyz triad
  if (resolved.triad) {
    const t = resolved.triad;
    const drawAxis = (end: Vec2, color: string, label: string) => {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(t.origin[0], t.origin[1]);
      ctx.lineTo(end[0], end[1]);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.stroke();
      const dx = end[0] - t.origin[0];
      const dy = end[1] - t.origin[1];
      const d = Math.hypot(dx, dy) || 1;
      ctx.font = `italic 600 13px ${FONT_MATH}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = color;
      ctx.fillText(label, end[0] + (dx / d) * 10, end[1] + (dy / d) * 10 + 4);
      ctx.restore();
    };
    drawAxis(t.xEnd, '#dc2626', 'x');
    drawAxis(t.yEnd, '#16a34a', 'y');
    drawAxis(t.zEnd, '#2563eb', 'z');
    ctx.beginPath();
    ctx.arc(t.origin[0], t.origin[1], 2, 0, Math.PI * 2);
    ctx.fillStyle = '#334155';
    ctx.fill();
  }

  // Title
  const trimmedTitle = resolved.title.trim();
  if (trimmedTitle) {
    ctx.font = `600 17px ${FONT_MAIN}`;
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(trimmedTitle, width / 2, 28);
  }

  ctx.restore();
}

export async function exportGeometry3DPngBlob(
  resolved: ResolvedGeometry3DScene,
  scale = 3,
): Promise<Blob> {
  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await Promise.allSettled([
        document.fonts.load('400 16px KaTeX_Main'),
        document.fonts.load('italic 18px KaTeX_Math'),
      ]);
      await document.fonts.ready;
    } catch {
      // Fall back to system serif fonts.
    }
  }

  const canvas = document.createElement('canvas');
  renderGeometry3DToCanvas(canvas, resolved, scale);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Không thể xuất ảnh PNG từ trình duyệt.'));
    }, 'image/png');
  });
}

// -----------------------------------------------------------------------------
// TikZ Export
// -----------------------------------------------------------------------------

export function sanitizeTikzId(id: string): string {
  return id.replace(/'/g, 'p').replace(/[^a-zA-Z0-9_]/g, '_');
}

function hexToTikzColor(hex: string): string {
  const norm = hex.trim().toLowerCase();
  if (norm === '#111827' || norm === '#000000') return 'black';
  if (norm === '#1d4ed8' || norm === '#2563eb') return 'blue';
  if (norm === '#dc2626') return 'red';
  if (norm === '#0f766e') return 'teal';
  if (norm === '#15803d' || norm === '#16a34a') return 'green!60!black';
  if (norm === '#7c3aed') return 'violet';
  if (norm === '#ea580c') return 'orange';
  if (norm === '#db2777') return 'magenta';
  if (norm === '#475569' || norm === '#334155') return 'gray!70!black';
  return 'black';
}

export function generateGeometry3DTikz(resolved: ResolvedGeometry3DScene): string {
  // Map screen coordinates to comfortable TikZ cm coordinates (~8 cm wide max), Y flipped up
  const pxPerCm = Math.max(40, resolved.scale * 1.15);
  const originX = resolved.width / 2;
  const originY = resolved.height / 2;
  const toCm = (p: Vec2): string => {
    const x = (p[0] - originX) / pxPerCm;
    const y = (originY - p[1]) / pxPerCm;
    return `(${x.toFixed(2)},${y.toFixed(2)})`;
  };

  const lines: string[] = [];
  lines.push(String.raw`\begin{tikzpicture}[scale=1,line join=round,line cap=round,>=stealth]`);

  // Coordinate definitions
  for (const v of resolved.vertices) {
    lines.push(`  \\coordinate (${sanitizeTikzId(v.id)}) at ${toCm(v.screen)};`);
  }

  // Overlays (cross-sections & shaded planes)
  for (const ov of resolved.overlays) {
    if (ov.points.length < 3) continue;
    const color = hexToTikzColor(ov.color);
    const opPct = Math.round(Math.max(0.08, Math.min(0.8, ov.opacity)) * 100);
    const path = ov.points.map((p) => toCm(p)).join(' -- ');
    lines.push(`  \\fill[${color},opacity=${(opPct / 100).toFixed(2)}] ${path} -- cycle;`);
  }

  // Right-angle marks (raw coordinates to avoid requiring angles/quotes TikZ libraries)
  if (resolved.showRightAngles) {
    for (const ra of resolved.rightAngles) {
      const style = ra.dashed ? 'dashed,' : '';
      const color = hexToTikzColor(ra.color);
      lines.push(
        `  \\draw[${style}${color}] ${toCm(ra.points[0])} -- ${toCm(ra.points[1])} -- ${toCm(ra.points[2])};`,
      );
    }
  }

  // Edges (dashed first, solid second)
  const vertexIds = new Set(resolved.vertices.map((v) => v.id));
  const dashedEdges = resolved.edges.filter((e) => e.dashed);
  const solidEdges = resolved.edges.filter((e) => !e.dashed);

  const emitEdge = (e: ProjectedEdge) => {
    const color = hexToTikzColor(e.color);
    const styleParts: string[] = [];
    if (e.dashed) styleParts.push('dashed');
    if (color !== 'black') styleParts.push(color);
    if (e.strokeWidth >= 2.2) styleParts.push('thick');
    const opt = styleParts.length > 0 ? `[${styleParts.join(',')}]` : '';
    if (vertexIds.has(e.from) && vertexIds.has(e.to)) {
      lines.push(`  \\draw${opt} (${sanitizeTikzId(e.from)}) -- (${sanitizeTikzId(e.to)});`);
    } else {
      lines.push(`  \\draw${opt} ${toCm(e.p1)} -- ${toCm(e.p2)};`);
    }
  };

  for (const e of dashedEdges) emitEdge(e);
  for (const e of solidEdges) emitEdge(e);

  // Distance annotations
  for (const d of resolved.distances) {
    if (d.error) continue;
    const color = hexToTikzColor(d.color);
    const dash = d.dashed ? 'dashed,' : '';
    lines.push(`  \\draw[${dash}${color},thick] ${toCm(d.p1)} -- ${toCm(d.p2)};`);
    if (d.showFootDot1) lines.push(`  \\fill[${color}] ${toCm(d.p1)} circle (1.3pt);`);
    if (d.showFootDot2) lines.push(`  \\fill[${color}] ${toCm(d.p2)} circle (1.3pt);`);
    lines.push(`  \\node[${color},font=\\scriptsize] at ${toCm(d.labelPos)} {${d.displayText}};`);
  }

  // Angle arc annotations
  for (const ang of resolved.angles) {
    if (ang.error) continue;
    const color = hexToTikzColor(ang.color);
    if (ang.arcPoints.length >= 2) {
      const path = ang.arcPoints.map((p) => toCm(p)).join(' -- ');
      lines.push(`  \\draw[${color}] ${path};`);
    }
    lines.push(
      `  \\node[${color},font=\\scriptsize] at ${toCm(ang.labelPos)} {${ang.displayText}};`,
    );
  }

  // Vertex dots & labels
  if (resolved.showLabels) {
    for (const v of resolved.vertices) {
      const sid = sanitizeTikzId(v.id);
      const color = hexToTikzColor(v.color);
      const fillOpt = color !== 'black' ? `[${color}]` : '';
      lines.push(`  \\fill${fillOpt} (${sid}) circle (1.3pt);`);
      const textColor = color !== 'black' ? `,${color}` : '';
      lines.push(`  \\node[${v.anchorHint}${textColor}] at (${sid}) {$${v.label}$};`);
    }
  }

  const trimmedTitle = resolved.title.trim();
  if (trimmedTitle) {
    const maxY = Math.max(...resolved.vertices.map((v) => (originY - v.screen[1]) / pxPerCm), 2);
    lines.push(`  \\node[above] at (0,${(maxY + 0.7).toFixed(2)}) {$\\text{${trimmedTitle}}$};`);
  }

  lines.push(String.raw`\end{tikzpicture}`);
  return lines.join('\n');
}
