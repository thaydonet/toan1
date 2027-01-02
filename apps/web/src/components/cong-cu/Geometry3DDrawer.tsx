import React, { useEffect, useMemo, useRef, useState } from 'react';
import 'katex/dist/katex.min.css';
import {
  DEMO_BUTTONS,
  GEOMETRY3D_COLORS,
  SOLID_PRESETS,
  buildDemoScenarioForPreset,
  buildGeometry3DSvgMarkup,
  exportGeometry3DPngBlob,
  generateGeometry3DTikz,
  resolveGeometry3DScene,
  unprojectScreenToZPlane,
  type AngleAnnotationKind,
  type AngleAnnotationSpec,
  type AuxPointMode,
  type AuxPointSpec,
  type BaseShapeType,
  type CameraState,
  type CrossSectionSpec,
  type DemoKind,
  type DistanceAnnotationKind,
  type DistanceAnnotationSpec,
  type LineVisibilityStyle,
  type ProjectionMode,
  type PyramidType,
  type RightAngleSpec,
  type SegmentSpec,
  type ShadedPlaneSpec,
  type SolidParams,
  type SolidPresetDef,
  type SolidPresetId,
  type Vec2,
} from '../../lib/cong-cu/geometry3d';

const BOARD_WIDTH = 800;
const BOARD_HEIGHT = 600;
const GRID_STEP = 32;
const FONT_MAIN = "KaTeX_Main, 'Times New Roman', Georgia, serif";
const FONT_MATH = "KaTeX_Math, 'Times New Roman', Georgia, serif";

type PanelTab = 'solid' | 'construct' | 'section' | 'measure';
type ExportScale = 2 | 3 | 4;

const AUTO_LABEL_POOL = ['M', 'N', 'P', 'Q', 'H', 'I', 'K', 'E', 'F', 'G', 'J', 'R', 'T', 'U', 'V'];
const FREE_LABEL_POOL = ['A', 'B', 'C', 'D', 'S', 'E', 'F', 'M', 'N', 'P', 'Q', 'H', 'I', 'K'];

const AUX_MODE_OPTIONS: ReadonlyArray<{ value: AuxPointMode; label: string }> = [
  { value: 'midpoint', label: 'Trung điểm AB' },
  { value: 'ratio', label: 'Chia đoạn AB theo tỉ số t' },
  { value: 'centroid', label: 'Trọng tâm ΔABC' },
  { value: 'foot-line', label: 'Chân đường cao từ P xuống AB' },
  { value: 'foot-plane', label: 'Hình chiếu P lên (ABC)' },
  { value: 'line-intersection', label: 'Giao điểm AB ∩ CD' },
  { value: 'free', label: 'Tọa độ tự do (x; y; z)' },
];

const DISTANCE_KIND_OPTIONS: ReadonlyArray<{ value: DistanceAnnotationKind; label: string }> = [
  { value: 'point-point', label: 'Độ dài đoạn AB' },
  { value: 'point-line', label: 'd(P, AB)' },
  { value: 'point-plane', label: 'd(P, (ABC))' },
  { value: 'skew-lines', label: 'd(AB, CD) chéo nhau' },
];

const ANGLE_KIND_OPTIONS: ReadonlyArray<{ value: AngleAnnotationKind; label: string }> = [
  { value: 'vertex', label: 'Góc ∠ABC' },
  { value: 'line-line', label: 'Góc (AB, CD)' },
  { value: 'line-plane', label: 'Góc (AB, (PQR))' },
  { value: 'plane-plane', label: 'Góc ((ABC), (PQR))' },
];

const INITIAL_PRESET = SOLID_PRESETS[0]!;

function suggestAuxLabel(existingIds: Set<string>, preferFree = false): string {
  const pool = preferFree ? FREE_LABEL_POOL : AUTO_LABEL_POOL;
  for (const ch of pool) {
    if (!existingIds.has(ch)) return ch;
  }
  let idx = 1;
  while (existingIds.has(`P${idx}`)) idx += 1;
  return `P${idx}`;
}

function fmtNum(val: number, digits = 2): string {
  if (!Number.isFinite(val)) return '—';
  const rounded = Number(val.toFixed(digits));
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

function distanceSlotLabels(kind: DistanceAnnotationKind): string[] {
  switch (kind) {
    case 'point-point':
      return ['A', 'B'];
    case 'point-line':
      return ['P', 'A', 'B'];
    case 'point-plane':
      return ['P', 'A', 'B', 'C'];
    case 'skew-lines':
      return ['A', 'B', 'C', 'D'];
  }
}

function angleSlotLabels(kind: AngleAnnotationKind): string[] {
  switch (kind) {
    case 'vertex':
      return ['A', 'Đỉnh', 'C'];
    case 'line-line':
      return ['A', 'B', 'C', 'D'];
    case 'line-plane':
      return ['A', 'B', 'P', 'Q', 'R'];
    case 'plane-plane':
      return ['A', 'B', 'C', 'P', 'Q', 'R'];
  }
}

function ensurePointsArray(
  curr: readonly string[],
  count: number,
  available: readonly string[],
): string[] {
  const out: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const c = curr[i];
    if (c && available.includes(c)) out.push(c);
    else out.push(available[Math.min(i, Math.max(0, available.length - 1))] ?? 'A');
  }
  return out;
}

interface SidebarSectionProps {
  title: string;
  open: boolean;
  onToggle: () => void;
  badge?: number | string;
  children: React.ReactNode;
}

function SidebarSection({ title, open, onToggle, badge, children }: SidebarSectionProps) {
  return (
    <div className="rounded-lg border border-sky-100 bg-white overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-left text-[11px] font-bold text-sky-950 bg-sky-50/60 hover:bg-sky-100/70 transition-colors cursor-pointer"
      >
        <span className="truncate flex items-center gap-1.5">
          <span>{title}</span>
          {badge !== undefined && badge !== 0 && (
            <span className="rounded-full bg-sky-100 text-sky-800 px-1.5 py-0 text-[10px] font-semibold leading-4">
              {badge}
            </span>
          )}
        </span>
        <span className="text-[10px] text-sky-700 shrink-0" aria-hidden="true">
          {open ? '▾' : '▸'}
        </span>
      </button>
      {open && <div className="p-2 flex flex-col gap-2 border-t border-sky-100">{children}</div>}
    </div>
  );
}

export default function Geometry3DDrawer() {
  const [activeTab, setActiveTab] = useState<PanelTab>('solid');
  const [presetId, setPresetId] = useState<SolidPresetId>(INITIAL_PRESET.id);
  const [activeDemoKind, setActiveDemoKind] = useState<DemoKind | null>(null);
  const [params, setParams] = useState<SolidParams>(() => ({ ...INITIAL_PRESET.defaultParams }));
  const [camera, setCamera] = useState<CameraState>(() => ({
    ...INITIAL_PRESET.defaultCamera,
    projection: 'orthographic',
  }));
  const [autoHiddenLines, setAutoHiddenLines] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [showFaces, setShowFaces] = useState(true);
  const [showRightAngles, setShowRightAngles] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showTriad, setShowTriad] = useState(false);
  const [title, setTitle] = useState('');

  const [auxPoints, setAuxPoints] = useState<AuxPointSpec[]>([]);
  const [segments, setSegments] = useState<SegmentSpec[]>([]);
  const [rightAngles, setRightAngles] = useState<RightAngleSpec[]>([]);
  const [crossSections, setCrossSections] = useState<CrossSectionSpec[]>([]);
  const [shadedPlanes, setShadedPlanes] = useState<ShadedPlaneSpec[]>([]);
  const [distanceAnnotations, setDistanceAnnotations] = useState<DistanceAnnotationSpec[]>([]);
  const [angleAnnotations, setAngleAnnotations] = useState<AngleAnnotationSpec[]>([]);
  const [labelOffsets, setLabelOffsets] = useState<Record<string, Vec2>>({});

  // Collapsible sidebar section state
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    'solid-dims': true,
    'solid-display': false,
    'solid-camera': false,
    'solid-metrics': false,
    'con-point': true,
    'con-seg': false,
    'con-ra': false,
    'con-list': true,
    'sec-auto': true,
    'sec-manual': false,
    'sec-list': true,
    'mea-dist': true,
    'mea-dist-add': false,
    'mea-ang': false,
    'mea-ang-add': false,
  });
  const toggleSection = (key: string) =>
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));

  // Freehand click-to-place state
  const [clickPlaceMode, setClickPlaceMode] = useState(false);
  const [placeZ, setPlaceZ] = useState(0);

  // Export & UI feedback
  const [exportScale, setExportScale] = useState<ExportScale>(3);
  const [exportBusy, setExportBusy] = useState(false);
  const [showTikz, setShowTikz] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  // Dragging, pan & auto-rotate state
  const [panMode, setPanMode] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);
  const [isOrbiting, setIsOrbiting] = useState(false);
  const [draggingLabelId, setDraggingLabelId] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const orbitRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startYaw: number;
    startPitch: number;
    moved: boolean;
  } | null>(null);
  const panRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startPanX: number;
    startPanY: number;
  } | null>(null);
  const labelDragRef = useRef<{
    pointerId: number;
    id: string;
    startX: number;
    startY: number;
    startOffset: Vec2;
  } | null>(null);

  // Construct tab form state
  const [auxLabel, setAuxLabel] = useState('M');
  const [auxMode, setAuxMode] = useState<AuxPointMode>('midpoint');
  const [auxColor, setAuxColor] = useState('#dc2626');
  const [auxA, setAuxA] = useState('S');
  const [auxB, setAuxB] = useState('A');
  const [auxC, setAuxC] = useState('B');
  const [auxD, setAuxD] = useState('D');
  const [auxP, setAuxP] = useState('A');
  const [auxT, setAuxT] = useState(0.5);
  const [auxFree, setAuxFree] = useState<[number, number, number]>([0, 0, 0]);

  const [segFrom, setSegFrom] = useState('S');
  const [segTo, setSegTo] = useState('C');
  const [segStyle, setSegStyle] = useState<LineVisibilityStyle>('auto');
  const [segColor, setSegColor] = useState('#0369a1');

  const [raA, setRaA] = useState('S');
  const [raVertex, setRaVertex] = useState('A');
  const [raB, setRaB] = useState('C');
  const [raColor, setRaColor] = useState('#dc2626');

  // Section tab form state
  const [csP, setCsP] = useState('S');
  const [csQ, setCsQ] = useState('B');
  const [csR, setCsR] = useState('D');
  const [csColor, setCsColor] = useState('#0284c7');
  const [csOpacity, setCsOpacity] = useState(0.22);
  const [manualPlaneVerts, setManualPlaneVerts] = useState<string[]>(['S', 'A', 'C']);
  const [manualPlaneColor, setManualPlaneColor] = useState('#0f766e');
  const manualPlaneOpacity = 0.16;

  // Measure / Distance / Angle creator state
  const [newDistKind, setNewDistKind] = useState<DistanceAnnotationKind>('point-plane');
  const [newDistLabel, setNewDistLabel] = useState('d');
  const [newDistPts, setNewDistPts] = useState<string[]>(['A', 'S', 'B', 'D']);
  const [newDistColor, setNewDistColor] = useState('#dc2626');
  const [newDistShowVal, setNewDistShowVal] = useState(true);

  const [newAngKind, setNewAngKind] = useState<AngleAnnotationKind>('line-plane');
  const [newAngLabel, setNewAngLabel] = useState('φ');
  const [newAngPts, setNewAngPts] = useState<string[]>(['S', 'C', 'A', 'B', 'D']);
  const [newAngColor, setNewAngColor] = useState('#0f766e');
  const [newAngShowVal, setNewAngShowVal] = useState(true);

  const showTempNotice = (type: 'ok' | 'error', text: string) => {
    setNotice({ type, text });
    if (noticeTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(noticeTimerRef.current);
    }
    if (typeof window !== 'undefined') {
      noticeTimerRef.current = window.setTimeout(() => setNotice(null), 3200);
    }
  };

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  // Smooth auto-rotate loop
  useEffect(() => {
    if (!autoRotate || isOrbiting || isPanning || draggingLabelId) return;
    let rafId = 0;
    let lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;
      setCamera((prev) => {
        let nextYaw = prev.yaw + 22 * dt;
        if (nextYaw > 180) nextYaw -= 360;
        if (nextYaw < -180) nextYaw += 360;
        return { ...prev, yaw: nextYaw };
      });
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [autoRotate, isOrbiting, isPanning, draggingLabelId]);

  const resolved = useMemo(
    () =>
      resolveGeometry3DScene(
        {
          presetId,
          params,
          camera,
          autoHiddenLines,
          showGrid,
          showFaces,
          showRightAngles,
          showLabels,
          showTriad,
          title,
          auxPoints,
          segments,
          rightAngles,
          crossSections,
          shadedPlanes,
          distanceAnnotations,
          angleAnnotations,
          labelOffsets,
        },
        BOARD_WIDTH,
        BOARD_HEIGHT,
      ),
    [
      presetId,
      params,
      camera,
      autoHiddenLines,
      showGrid,
      showFaces,
      showRightAngles,
      showLabels,
      showTriad,
      title,
      auxPoints,
      segments,
      rightAngles,
      crossSections,
      shadedPlanes,
      distanceAnnotations,
      angleAnnotations,
      labelOffsets,
    ],
  );

  const tikzCode = useMemo(
    () => (showTikz ? generateGeometry3DTikz(resolved) : ''),
    [showTikz, resolved],
  );

  const availablePointIds = useMemo(() => Object.keys(resolved.allPoints), [resolved.allPoints]);

  // Keep form point selectors valid when solid preset changes
  useEffect(() => {
    if (availablePointIds.length === 0) {
      setAuxLabel('A');
      return;
    }
    const ensure = (curr: string, fallbackIdx: number) =>
      availablePointIds.includes(curr)
        ? curr
        : (availablePointIds[Math.min(fallbackIdx, availablePointIds.length - 1)] ??
          availablePointIds[0]!);
    setAuxA((c) => ensure(c, 0));
    setAuxB((c) => ensure(c, 1));
    setAuxC((c) => ensure(c, 2));
    setAuxD((c) => ensure(c, 3));
    setAuxP((c) => ensure(c, 0));
    setSegFrom((c) => ensure(c, 0));
    setSegTo((c) => ensure(c, 2));
    setRaA((c) => ensure(c, 0));
    setRaVertex((c) => ensure(c, 1));
    setRaB((c) => ensure(c, 2));
    setCsP((c) => ensure(c, 0));
    setCsQ((c) => ensure(c, 1));
    setCsR((c) => ensure(c, 2));
    setManualPlaneVerts((prev) => {
      const valid = prev.filter((id) => availablePointIds.includes(id));
      return valid.length >= 3 ? valid : availablePointIds.slice(0, 3);
    });
    setNewDistPts((prev) =>
      ensurePointsArray(prev, distanceSlotLabels(newDistKind).length, availablePointIds),
    );
    setNewAngPts((prev) =>
      ensurePointsArray(prev, angleSlotLabels(newAngKind).length, availablePointIds),
    );
    setAuxLabel(suggestAuxLabel(new Set(availablePointIds), presetId === 'tu-do'));
  }, [presetId, availablePointIds.length]);

  const currentPreset = SOLID_PRESETS.find((p) => p.id === presetId) ?? INITIAL_PRESET;
  const isFreeMode = presetId === 'tu-do';

  const applyPreset = (preset: SolidPresetDef) => {
    setPresetId(preset.id);
    setActiveDemoKind(null);
    setClickPlaceMode(false);
    setPanMode(false);
    setParams({ ...preset.defaultParams });
    setCamera({
      ...preset.defaultCamera,
      projection: camera.projection,
      panX: 0,
      panY: 0,
    });
    setAuxPoints([]);
    setSegments([]);
    setRightAngles([]);
    setCrossSections([]);
    setShadedPlanes([]);
    setDistanceAnnotations([]);
    setAngleAnnotations([]);
    setLabelOffsets({});
    setTitle('');
    setNotice(null);
  };

  const applyDemoKind = (kind: DemoKind) => {
    const demo = buildDemoScenarioForPreset(presetId, kind, params);
    setPresetId(demo.presetId);
    setActiveDemoKind(kind);
    setClickPlaceMode(false);
    setPanMode(false);
    setParams({ ...demo.params });
    setCamera({ ...demo.camera, panX: 0, panY: 0 });
    setAuxPoints([...demo.auxPoints]);
    setSegments([...demo.segments]);
    setRightAngles([...demo.rightAngles]);
    setCrossSections([...demo.crossSections]);
    setShadedPlanes([...demo.shadedPlanes]);
    setDistanceAnnotations([...demo.distanceAnnotations]);
    setAngleAnnotations([...demo.angleAnnotations]);
    setLabelOffsets({});
    setTitle(demo.title);
    setAutoHiddenLines(true);
    setShowRightAngles(true);
    setShowFaces(true);
    if (kind === 'distance') {
      setActiveTab('measure');
      setOpenSections((prev) => ({ ...prev, 'mea-dist': true, 'mea-ang': false }));
    } else if (kind === 'angle') {
      setActiveTab('measure');
      setOpenSections((prev) => ({ ...prev, 'mea-dist': false, 'mea-ang': true }));
    } else {
      setActiveTab('section');
      setOpenSections((prev) => ({ ...prev, 'sec-list': true }));
    }
    showTempNotice('ok', `Đã nạp ví dụ "${demo.label}" cho hình đang chọn.`);
  };

  const handleStartFreeDrawing = () => {
    setPresetId('tu-do');
    setActiveDemoKind(null);
    setAuxPoints([]);
    setSegments([]);
    setRightAngles([]);
    setCrossSections([]);
    setShadedPlanes([]);
    setDistanceAnnotations([]);
    setAngleAnnotations([]);
    setLabelOffsets({});
    setTitle('');
    setShowGrid(true);
    setShowTriad(true);
    setAuxMode('free');
    setAuxLabel('A');
    setAuxFree([0, 0, 0]);
    setAutoRotate(false);
    setPanMode(false);
    setClickPlaceMode(true);
    setPlaceZ(0);
    setCamera({ yaw: -112, pitch: 24, zoom: 1, projection: camera.projection, panX: 0, panY: 0 });
    setOpenSections((prev) => ({ ...prev, 'con-point': true, 'con-list': true }));
    showTempNotice('ok', 'Đã xóa hình cũ! Chạm nền lưới hoặc nhập tọa độ để dựng hình mới.');
  };

  const setCameraPreset = (yaw: number, pitch: number) => {
    setCamera((prev) => ({ ...prev, yaw, pitch }));
  };

  // Pointer handlers for panning, orbiting camera (+ click-to-place in free mode)
  const handleCanvasPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    const wantsPan = panMode || e.button === 1 || e.button === 2 || e.shiftKey;
    if (wantsPan) {
      panRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        startPanX: camera.panX ?? 0,
        startPanY: camera.panY ?? 0,
      };
      setIsPanning(true);
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    orbitRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startYaw: camera.yaw,
      startPitch: camera.pitch,
      moved: false,
    };
    setIsOrbiting(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (labelDragRef.current && labelDragRef.current.pointerId === e.pointerId) {
      const rect = svgRef.current?.getBoundingClientRect();
      const sx = rect ? BOARD_WIDTH / Math.max(1, rect.width) : 1;
      const sy = rect ? BOARD_HEIGHT / Math.max(1, rect.height) : 1;
      const dx = (e.clientX - labelDragRef.current.startX) * sx;
      const dy = (e.clientY - labelDragRef.current.startY) * sy;
      const id = labelDragRef.current.id;
      const startOff = labelDragRef.current.startOffset;
      setLabelOffsets((prev) => ({
        ...prev,
        [id]: [startOff[0] + dx, startOff[1] + dy],
      }));
      return;
    }

    if (panRef.current && panRef.current.pointerId === e.pointerId) {
      const rect = svgRef.current?.getBoundingClientRect();
      const sx = rect ? BOARD_WIDTH / Math.max(1, rect.width) : 1;
      const sy = rect ? BOARD_HEIGHT / Math.max(1, rect.height) : 1;
      const dx = (e.clientX - panRef.current.startX) * sx;
      const dy = (e.clientY - panRef.current.startY) * sy;
      const nextPanX = Math.max(-320, Math.min(320, panRef.current.startPanX + dx));
      const nextPanY = Math.max(-240, Math.min(240, panRef.current.startPanY + dy));
      setCamera((prev) => ({ ...prev, panX: nextPanX, panY: nextPanY }));
      return;
    }

    if (!orbitRef.current || orbitRef.current.pointerId !== e.pointerId) return;
    const dx = e.clientX - orbitRef.current.startX;
    const dy = e.clientY - orbitRef.current.startY;
    if (Math.hypot(dx, dy) > 4) {
      orbitRef.current.moved = true;
    }
    let nextYaw = orbitRef.current.startYaw - dx * 0.45;
    if (nextYaw > 180) nextYaw -= 360;
    if (nextYaw < -180) nextYaw += 360;
    const nextPitch = Math.max(-75, Math.min(85, orbitRef.current.startPitch + dy * 0.35));
    setCamera((prev) => ({
      ...prev,
      yaw: Math.round(nextYaw),
      pitch: Math.round(nextPitch),
    }));
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (labelDragRef.current && labelDragRef.current.pointerId === e.pointerId) {
      labelDragRef.current = null;
      setDraggingLabelId(null);
    }
    if (panRef.current && panRef.current.pointerId === e.pointerId) {
      panRef.current = null;
      setIsPanning(false);
    }
    const orbit = orbitRef.current;
    if (orbit && orbit.pointerId === e.pointerId) {
      orbitRef.current = null;
      setIsOrbiting(false);

      if (!orbit.moved && clickPlaceMode && svgRef.current) {
        const rect = svgRef.current.getBoundingClientRect();
        const svgX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * BOARD_WIDTH;
        const svgY = ((e.clientY - rect.top) / Math.max(1, rect.height)) * BOARD_HEIGHT;
        const pt3D = unprojectScreenToZPlane(
          svgX,
          svgY,
          placeZ,
          resolved.sceneCenter,
          resolved.basis,
          resolved.scale,
          resolved.cx,
          resolved.cy,
          resolved.projection,
          0.5,
        );
        if (!pt3D) {
          showTempNotice(
            'error',
            'Góc nhìn quá ngang — hãy nghiêng camera lên một chút để đặt điểm.',
          );
        } else {
          const used = new Set(availablePointIds);
          const cleanLabel =
            auxLabel.trim() && !used.has(auxLabel.trim())
              ? auxLabel.trim()
              : suggestAuxLabel(used, true);
          const spec: AuxPointSpec = {
            id: cleanLabel,
            label: cleanLabel,
            mode: 'free',
            color: auxColor,
            coords: pt3D,
          };
          setAuxPoints((prev) => [...prev, spec]);
          setAuxLabel(suggestAuxLabel(new Set([...used, cleanLabel]), true));
          showTempNotice(
            'ok',
            `Đã đặt điểm ${cleanLabel}(${fmtNum(pt3D[0], 1)}; ${fmtNum(pt3D[1], 1)}; ${fmtNum(pt3D[2], 1)}).`,
          );
        }
      }
    }
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleLabelPointerDown = (e: React.PointerEvent<SVGGElement>, id: string) => {
    e.stopPropagation();
    const startOff = labelOffsets[id] ?? [0, 0];
    labelDragRef.current = {
      pointerId: e.pointerId,
      id,
      startX: e.clientX,
      startY: e.clientY,
      startOffset: startOff,
    };
    setDraggingLabelId(id);
    svgRef.current?.setPointerCapture(e.pointerId);
  };

  // Construct handlers
  const handleAddAuxPoint = () => {
    const cleanLabel = auxLabel.trim() || suggestAuxLabel(new Set(availablePointIds), isFreeMode);
    const id = resolved.allPoints[cleanLabel]
      ? `${cleanLabel}_${Date.now().toString(36).slice(-3)}`
      : cleanLabel;
    const newSpec: AuxPointSpec = {
      id,
      label: cleanLabel,
      mode: auxMode,
      color: auxColor,
      a: auxA,
      b: auxB,
      c: auxC,
      d: auxD,
      p: auxP,
      t: auxT,
      coords: [...auxFree],
    };
    setAuxPoints((prev) => [...prev, newSpec]);
    setOpenSections((prev) => ({ ...prev, 'con-list': true }));
    const nextUsed = new Set([...availablePointIds, id, cleanLabel]);
    setAuxLabel(suggestAuxLabel(nextUsed, isFreeMode));
    showTempNotice('ok', `Đã thêm điểm ${cleanLabel}.`);
  };

  const handleUpdateFreeCoord = (id: string, axisIdx: 0 | 1 | 2, val: number) => {
    setAuxPoints((prev) =>
      prev.map((ap) => {
        if (ap.id !== id || ap.mode !== 'free') return ap;
        const curr = ap.coords ?? [0, 0, 0];
        const next: [number, number, number] = [curr[0], curr[1], curr[2]];
        next[axisIdx] = Number.isFinite(val) ? val : 0;
        return { ...ap, coords: next };
      }),
    );
  };

  const handleAddSegment = () => {
    if (!segFrom || !segTo || segFrom === segTo) {
      showTempNotice('error', 'Vui lòng chọn hai điểm khác nhau.');
      return;
    }
    const newSeg: SegmentSpec = {
      id: `seg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      from: segFrom,
      to: segTo,
      style: segStyle,
      color: segColor,
      strokeWidth: 2.0,
    };
    setSegments((prev) => [...prev, newSeg]);
    setOpenSections((prev) => ({ ...prev, 'con-list': true }));
    showTempNotice('ok', `Đã nối đoạn ${segFrom}${segTo}.`);
  };

  const handleAddRightAngle = () => {
    if (new Set([raA, raVertex, raB]).size < 3) {
      showTempNotice('error', 'Ba điểm của góc vuông phải đôi một khác nhau.');
      return;
    }
    const newRa: RightAngleSpec = {
      id: `ra-${Date.now()}`,
      a: raA,
      vertex: raVertex,
      b: raB,
      color: raColor,
    };
    setRightAngles((prev) => [...prev, newRa]);
    setShowRightAngles(true);
    setOpenSections((prev) => ({ ...prev, 'con-list': true }));
    showTempNotice('ok', `Đã thêm ký hiệu góc vuông ∠${raA}${raVertex}${raB}.`);
  };

  const handleAddCrossSection = () => {
    if (new Set([csP, csQ, csR]).size < 3) {
      showTempNotice('error', 'Vui lòng chọn 3 điểm khác nhau.');
      return;
    }
    const newCs: CrossSectionSpec = {
      id: `cs-${Date.now()}`,
      label: `Thiết diện (${csP}${csQ}${csR})`,
      points: [csP, csQ, csR],
      color: csColor,
      opacity: csOpacity,
    };
    setCrossSections((prev) => [...prev, newCs]);
    setOpenSections((prev) => ({ ...prev, 'sec-list': true }));
    showTempNotice('ok', `Đã dựng thiết diện qua (${csP}${csQ}${csR}).`);
  };

  const handleAddManualPlane = () => {
    if (manualPlaneVerts.length < 3) {
      showTempNotice('error', 'Chọn ít nhất 3 đỉnh để tô mặt phẳng.');
      return;
    }
    const newSp: ShadedPlaneSpec = {
      id: `sp-${Date.now()}`,
      label: `(${manualPlaneVerts.join('')})`,
      vertices: [...manualPlaneVerts],
      color: manualPlaneColor,
      opacity: manualPlaneOpacity,
    };
    setShadedPlanes((prev) => [...prev, newSp]);
    setOpenSections((prev) => ({ ...prev, 'sec-list': true }));
    showTempNotice('ok', `Đã tô mặt phẳng (${manualPlaneVerts.join('')}).`);
  };

  const handleClearAux = () => {
    setAuxPoints([]);
    setSegments([]);
    setRightAngles([]);
    setCrossSections([]);
    setShadedPlanes([]);
    setDistanceAnnotations([]);
    setAngleAnnotations([]);
    setActiveDemoKind(null);
    showTempNotice('ok', 'Đã xóa toàn bộ nét phụ, thiết diện và ký hiệu đo.');
  };

  // Distance & Angle Annotation CRUD handlers
  const handleAddDistanceAnnotation = () => {
    const needed = distanceSlotLabels(newDistKind).length;
    const pts = ensurePointsArray(newDistPts, needed, availablePointIds);
    const autoLabel =
      newDistKind === 'point-point'
        ? `${pts[0]}${pts[1]}`
        : newDistKind === 'point-line'
          ? `d(${pts[0]},${pts[1]}${pts[2]})`
          : newDistKind === 'point-plane'
            ? `d(${pts[0]},(${pts[1]}${pts[2]}${pts[3]}))`
            : `d(${pts[0]}${pts[1]},${pts[2]}${pts[3]})`;
    setDistanceAnnotations((prev) => [
      ...prev,
      {
        id: `dist-${Date.now()}`,
        label: newDistLabel.trim() || autoLabel,
        kind: newDistKind,
        points: pts,
        color: newDistColor,
        showValue: newDistShowVal,
      },
    ]);
    setOpenSections((prev) => ({ ...prev, 'mea-dist': true, 'mea-dist-add': false }));
    showTempNotice('ok', `Đã thêm khoảng cách ${newDistLabel.trim() || autoLabel}.`);
  };

  const handleUpdateDistance = (id: string, patch: Partial<DistanceAnnotationSpec>) => {
    setDistanceAnnotations((prev) =>
      prev.map((d) => {
        if (d.id !== id) return d;
        const nextKind = patch.kind ?? d.kind;
        const nextPts = patch.points
          ? patch.points
          : ensurePointsArray(d.points, distanceSlotLabels(nextKind).length, availablePointIds);
        return { ...d, ...patch, kind: nextKind, points: nextPts };
      }),
    );
  };

  const handleAddAngleAnnotation = () => {
    const needed = angleSlotLabels(newAngKind).length;
    const pts = ensurePointsArray(newAngPts, needed, availablePointIds);
    setAngleAnnotations((prev) => [
      ...prev,
      {
        id: `ang-${Date.now()}`,
        label: newAngLabel.trim() || 'φ',
        kind: newAngKind,
        points: pts,
        color: newAngColor,
        showValue: newAngShowVal,
      },
    ]);
    setOpenSections((prev) => ({ ...prev, 'mea-ang': true, 'mea-ang-add': false }));
    showTempNotice('ok', `Đã thêm góc ${newAngLabel.trim() || 'φ'}.`);
  };

  const handleUpdateAngle = (id: string, patch: Partial<AngleAnnotationSpec>) => {
    setAngleAnnotations((prev) =>
      prev.map((a) => {
        if (a.id !== id) return a;
        const nextKind = patch.kind ?? a.kind;
        const nextPts = patch.points
          ? patch.points
          : ensurePointsArray(a.points, angleSlotLabels(nextKind).length, availablePointIds);
        return { ...a, ...patch, kind: nextKind, points: nextPts };
      }),
    );
  };

  // Export handlers
  const handleDownloadPng = async () => {
    if (exportBusy) return;
    setExportBusy(true);
    try {
      const blob = await exportGeometry3DPngBlob(resolved, exportScale);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `hinh-3d-${presetId}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showTempNotice(
        'ok',
        `Đã tải ảnh PNG (${BOARD_WIDTH * exportScale}×${BOARD_HEIGHT * exportScale}px).`,
      );
    } catch (err) {
      showTempNotice(
        'error',
        err instanceof Error ? err.message : 'Không thể xuất ảnh PNG. Vui lòng thử lại.',
      );
    } finally {
      setExportBusy(false);
    }
  };

  const handleDownloadSvg = () => {
    const svgMarkup = buildGeometry3DSvgMarkup(resolved);
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hinh-3d-${presetId}.svg`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showTempNotice('ok', 'Đã tải file vector SVG.');
  };

  const handleDownloadTikzFile = () => {
    const code = generateGeometry3DTikz(resolved);
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hinh-3d-${presetId}.tex`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showTempNotice('ok', 'Đã tải file TikZ (.tex).');
  };

  const handleCopyTikz = async () => {
    const code = generateGeometry3DTikz(resolved);
    try {
      await navigator.clipboard.writeText(code);
      setShowTikz(true);
      showTempNotice('ok', 'Đã copy mã TikZ vào clipboard!');
    } catch {
      setShowTikz(true);
      showTempNotice('error', 'Không thể tự động copy — hãy copy thủ công từ khung bên dưới.');
    }
  };

  const renderPointSelect = (value: string, onChange: (val: string) => void, label: string) => (
    <label className="flex flex-col gap-0.5 text-[10px] font-medium text-slate-600">
      <span>{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={availablePointIds.length === 0}
        className="rounded border border-slate-200 bg-white px-1 py-0.5 text-[11px] font-semibold text-slate-800 outline-none focus:border-sky-500 disabled:opacity-50"
      >
        {availablePointIds.length === 0 ? (
          <option value="">—</option>
        ) : (
          availablePointIds.map((id) => (
            <option key={id} value={id}>
              {id}
            </option>
          ))
        )}
      </select>
    </label>
  );

  const orderedEdges = useMemo(
    () => [...resolved.edges].sort((a, b) => Number(b.dashed) - Number(a.dashed)),
    [resolved.edges],
  );

  const hasSlant = presetId === 'lang-tru-tam-giac' || presetId === 'hinh-hop';
  const isSquareBase =
    (presetId === 'chop-tu-giac-sa' || presetId === 'hinh-hop') && params.baseShape === 'square';
  const hasWidth =
    !isFreeMode && presetId !== 'chop-tu-giac-deu' && presetId !== 'chop-cut-deu' && !isSquareBase;
  const hasDiagonalsOption =
    presetId === 'chop-tu-giac-sa' ||
    presetId === 'chop-tu-giac-deu' ||
    presetId === 'hinh-hop' ||
    presetId === 'chop-cut-deu';
  const hasAltitudeOption =
    presetId === 'chop-tu-giac-deu' ||
    presetId === 'chop-cut-deu' ||
    (presetId === 'tu-dien' && params.pyramidType !== 'sa-perp');

  const activePresetName = isFreeMode ? 'Hình tự do' : currentPreset.shortLabel;
  const constructCount = auxPoints.length + segments.length + rightAngles.length;
  const sectionCount = crossSections.length + shadedPlanes.length;

  const gridLinesX = useMemo(() => {
    const arr: number[] = [];
    for (let x = GRID_STEP; x < BOARD_WIDTH; x += GRID_STEP) arr.push(x);
    return arr;
  }, []);
  const gridLinesY = useMemo(() => {
    const arr: number[] = [];
    for (let y = GRID_STEP; y < BOARD_HEIGHT; y += GRID_STEP) arr.push(y);
    return arr;
  }, []);

  return (
    <section className="bg-white rounded-xl shadow-md border-t-4 border-sky-400 overflow-hidden">
      {/* Compact Header */}
      <div className="bg-gradient-to-r from-sky-50 to-white px-2.5 sm:px-3 py-1 sm:py-1.5 border-b border-sky-100 flex items-center justify-between gap-2">
        <h1 className="text-xs sm:text-base font-bold text-sky-950 m-0 truncate">
          🧊 Vẽ hình học 3D <span className="hidden sm:inline">— Hình học không gian Toán 11</span>
        </h1>
        <a
          href="/cong-cu/"
          className="text-[11px] font-semibold text-sky-700 hover:text-sky-950 hover:underline shrink-0"
        >
          ← Công cụ
        </a>
      </div>

      {/* Compact Presets & Demo Strip (single-line horizontal scroll on mobile) */}
      <div className="px-2 sm:px-3 py-1 bg-slate-50/80 border-b border-slate-200 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-1 sm:gap-x-2">
        <div className="flex flex-nowrap overflow-x-auto sm:flex-wrap items-center gap-1 [scrollbar-width:none]">
          <span className="text-[10px] font-semibold text-slate-500 shrink-0">Khối:</span>
          {SOLID_PRESETS.map((preset) => {
            const isActive = presetId === preset.id && !activeDemoKind;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                aria-pressed={isActive}
                className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] sm:text-[11px] font-medium border transition-colors cursor-pointer leading-tight ${
                  isActive
                    ? 'bg-sky-100 text-sky-950 border-sky-400 font-bold shadow-2xs'
                    : 'bg-white text-slate-700 border-sky-200 hover:border-sky-400 hover:bg-sky-50'
                }`}
              >
                {preset.shortLabel}
              </button>
            );
          })}
          <button
            type="button"
            onClick={handleStartFreeDrawing}
            aria-pressed={isFreeMode}
            className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] sm:text-[11px] font-medium border transition-colors cursor-pointer leading-tight ${
              isFreeMode
                ? 'bg-sky-100 text-sky-950 border-sky-400 font-bold shadow-2xs'
                : 'bg-white text-slate-600 border-slate-300 hover:border-sky-400 hover:bg-sky-50'
            }`}
          >
            ✏️ Tự do
          </button>
        </div>

        <span className="hidden sm:inline text-slate-300">|</span>

        <div className="flex flex-nowrap overflow-x-auto sm:flex-wrap items-center gap-1 [scrollbar-width:none]">
          <span className="text-[10px] font-semibold text-slate-500 shrink-0">
            Ví dụ ({activePresetName}):
          </span>
          {DEMO_BUTTONS.map((btn) => {
            const isActive = activeDemoKind === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => applyDemoKind(btn.id)}
                aria-pressed={isActive}
                className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] sm:text-[11px] font-medium border transition-colors cursor-pointer leading-tight ${
                  isActive
                    ? 'bg-sky-600 text-white border-sky-600 shadow-2xs'
                    : 'bg-white text-sky-800 border-sky-200 hover:border-sky-400 hover:bg-sky-50'
                }`}
              >
                ✨ {btn.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Workspace: canvas FIRST on mobile, narrow left sidebar on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] xl:grid-cols-[276px_minmax(0,1fr)] gap-2 sm:gap-3 p-1.5 sm:p-3">
        {/* Narrow Left Control Sidebar (below canvas on mobile) */}
        <aside className="order-last lg:order-first flex flex-col gap-2 min-w-0">
          {/* 4 compact tabs */}
          <div
            className="grid grid-cols-4 gap-0.5 rounded-lg bg-sky-50 p-0.5 border border-sky-100"
            role="tablist"
            aria-label="Bảng điều khiển 3D"
          >
            {(
              [
                { id: 'solid', label: 'Khối 3D' },
                { id: 'construct', label: 'Dựng' },
                { id: 'section', label: 'T.diện' },
                { id: 'measure', label: 'Đo đạc' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-md px-1 py-1 text-[11px] font-bold transition-colors cursor-pointer truncate ${
                  activeTab === tab.id
                    ? 'bg-white text-sky-900 shadow-2xs border border-sky-200'
                    : 'text-slate-600 hover:text-sky-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* TAB 1: Khối 3D */}
          {activeTab === 'solid' && (
            <div className="flex flex-col gap-1.5">
              {isFreeMode ? (
                <div className="rounded-lg border border-sky-200 bg-sky-50 p-2 text-[11px] text-sky-900">
                  <div className="font-bold mb-1">✏️ Chế độ vẽ hình tự do</div>
                  <p className="m-0 text-sky-800 leading-snug mb-1.5">
                    Chạm nền lưới hoặc nhập tọa độ để dựng hình bất kỳ.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('construct')}
                    className="rounded bg-sky-600 hover:bg-sky-700 text-white px-2 py-0.5 text-[10px] font-semibold cursor-pointer"
                  >
                    Mở tab Dựng →
                  </button>
                </div>
              ) : (
                <SidebarSection
                  title="Kích thước & Đáy"
                  open={openSections['solid-dims'] ?? true}
                  onToggle={() => toggleSection('solid-dims')}
                >
                  {presetId === 'chop-tu-giac-sa' && (
                    <div className="grid grid-cols-2 gap-1">
                      {(
                        [
                          { v: 'square', l: 'Hình vuông' },
                          { v: 'rect', l: 'Chữ nhật' },
                          { v: 'parallelogram', l: 'Hình bình hành' },
                          { v: 'trapezoid', l: 'Thang vuông' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.v}
                          type="button"
                          onClick={() =>
                            setParams((p) => ({ ...p, baseShape: opt.v as BaseShapeType }))
                          }
                          className={`rounded border px-1.5 py-0.5 text-[10px] font-medium cursor-pointer ${
                            params.baseShape === opt.v
                              ? 'bg-sky-100 text-sky-950 border-sky-400 font-bold'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-sky-50'
                          }`}
                        >
                          {opt.l}
                        </button>
                      ))}
                    </div>
                  )}

                  {presetId === 'hinh-hop' && (
                    <div className="flex flex-col gap-1">
                      <div className="grid grid-cols-3 gap-1">
                        {(
                          [
                            { v: 'square', l: 'Vuông' },
                            { v: 'rect', l: 'C.nhật' },
                            { v: 'parallelogram', l: 'B.hành' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.v}
                            type="button"
                            onClick={() =>
                              setParams((p) => ({ ...p, baseShape: opt.v as BaseShapeType }))
                            }
                            className={`rounded border px-1 py-0.5 text-[10px] font-medium cursor-pointer ${
                              params.baseShape === opt.v
                                ? 'bg-sky-100 text-sky-950 border-sky-400 font-bold'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-sky-50'
                            }`}
                          >
                            {opt.l}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setParams((p) => ({
                            ...p,
                            baseShape: 'square',
                            b: p.a,
                            h: p.a,
                            slantX: 0,
                            slantY: 0,
                          }))
                        }
                        className="text-[10px] font-semibold text-sky-700 hover:underline text-left cursor-pointer"
                      >
                        ↳ Đặt thành lập phương
                      </button>
                    </div>
                  )}

                  {presetId === 'tu-dien' && (
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          { v: 'sa-perp', l: 'SA⊥đáy' },
                          { v: 'regular', l: 'Đều' },
                          { v: 'general', l: 'Thường' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.v}
                          type="button"
                          onClick={() =>
                            setParams((p) => ({
                              ...p,
                              pyramidType: opt.v as PyramidType,
                              showAltitude: opt.v !== 'sa-perp' ? true : p.showAltitude,
                            }))
                          }
                          className={`rounded border px-1 py-0.5 text-[10px] font-medium cursor-pointer ${
                            params.pyramidType === opt.v
                              ? 'bg-sky-100 text-sky-950 border-sky-400 font-bold'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-sky-50'
                          }`}
                        >
                          {opt.l}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] text-slate-700">
                      <div className="flex justify-between font-medium">
                        <span>{isSquareBase ? 'Cạnh vuông a' : 'Cạnh đáy a'}</span>
                        <span className="font-mono text-sky-800">{fmtNum(params.a, 1)}</span>
                      </div>
                      <input
                        type="range"
                        min={1.5}
                        max={6.5}
                        step={0.1}
                        value={params.a}
                        onChange={(e) => setParams((p) => ({ ...p, a: Number(e.target.value) }))}
                        className="w-full h-3.5 accent-sky-600"
                      />
                    </label>

                    {hasWidth && (
                      <label className="text-[11px] text-slate-700">
                        <div className="flex justify-between font-medium">
                          <span>Cạnh đáy b</span>
                          <span className="font-mono text-sky-800">{fmtNum(params.b, 1)}</span>
                        </div>
                        <input
                          type="range"
                          min={1.5}
                          max={6.0}
                          step={0.1}
                          value={params.b}
                          onChange={(e) => setParams((p) => ({ ...p, b: Number(e.target.value) }))}
                          className="w-full h-3.5 accent-sky-600"
                        />
                      </label>
                    )}

                    <label className="text-[11px] text-slate-700">
                      <div className="flex justify-between font-medium">
                        <span>Chiều cao h</span>
                        <span className="font-mono text-sky-800">{fmtNum(params.h, 1)}</span>
                      </div>
                      <input
                        type="range"
                        min={1.5}
                        max={6.5}
                        step={0.1}
                        value={params.h}
                        onChange={(e) => setParams((p) => ({ ...p, h: Number(e.target.value) }))}
                        className="w-full h-3.5 accent-sky-600"
                      />
                    </label>

                    {presetId === 'chop-cut-deu' && (
                      <label className="text-[11px] text-slate-700">
                        <div className="flex justify-between font-medium">
                          <span>Tỉ lệ đáy trên</span>
                          <span className="font-mono text-sky-800">
                            {fmtNum(params.topRatio, 2)}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0.25}
                          max={0.85}
                          step={0.05}
                          value={params.topRatio}
                          onChange={(e) =>
                            setParams((p) => ({ ...p, topRatio: Number(e.target.value) }))
                          }
                          className="w-full h-3.5 accent-sky-600"
                        />
                      </label>
                    )}

                    {hasSlant && (
                      <label className="text-[11px] text-slate-700">
                        <div className="flex justify-between font-medium">
                          <span>Nghiêng xiên (X)</span>
                          <span className="font-mono text-sky-800">{fmtNum(params.slantX, 1)}</span>
                        </div>
                        <input
                          type="range"
                          min={-2.5}
                          max={2.5}
                          step={0.1}
                          value={params.slantX}
                          onChange={(e) =>
                            setParams((p) => ({ ...p, slantX: Number(e.target.value) }))
                          }
                          className="w-full h-3.5 accent-sky-600"
                        />
                      </label>
                    )}
                  </div>
                </SidebarSection>
              )}

              <SidebarSection
                title="Hiển thị"
                open={openSections['solid-display'] ?? false}
                onToggle={() => toggleSection('solid-display')}
              >
                <div className="grid grid-cols-2 gap-1 text-[11px] text-slate-700">
                  <label className="flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showGrid}
                      onChange={(e) => setShowGrid(e.target.checked)}
                      className="accent-sky-600"
                    />
                    <span>Lưới mờ</span>
                  </label>
                  <label className="flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoHiddenLines}
                      onChange={(e) => setAutoHiddenLines(e.target.checked)}
                      className="accent-sky-600"
                    />
                    <span>Nét đứt tự động</span>
                  </label>
                  <label className="flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showFaces}
                      onChange={(e) => setShowFaces(e.target.checked)}
                      className="accent-sky-600"
                    />
                    <span>Tô mặt mờ</span>
                  </label>
                  <label className="flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showRightAngles}
                      onChange={(e) => setShowRightAngles(e.target.checked)}
                      className="accent-sky-600"
                    />
                    <span>Góc vuông</span>
                  </label>
                  <label className="flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showLabels}
                      onChange={(e) => setShowLabels(e.target.checked)}
                      className="accent-sky-600"
                    />
                    <span>Nhãn đỉnh</span>
                  </label>
                  <label className="flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showTriad}
                      onChange={(e) => setShowTriad(e.target.checked)}
                      className="accent-sky-600"
                    />
                    <span>Trục Oxyz</span>
                  </label>
                  {!isFreeMode && hasDiagonalsOption && (
                    <label className="flex items-center gap-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={params.showBaseDiagonals}
                        onChange={(e) =>
                          setParams((p) => ({ ...p, showBaseDiagonals: e.target.checked }))
                        }
                        className="accent-sky-600"
                      />
                      <span>Chéo đáy</span>
                    </label>
                  )}
                  {!isFreeMode && hasAltitudeOption && (
                    <label className="flex items-center gap-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={params.showAltitude}
                        onChange={(e) =>
                          setParams((p) => ({ ...p, showAltitude: e.target.checked }))
                        }
                        className="accent-sky-600"
                      />
                      <span>Đường cao</span>
                    </label>
                  )}
                </div>
              </SidebarSection>

              <SidebarSection
                title="Góc nhìn & Phép chiếu"
                open={openSections['solid-camera'] ?? false}
                onToggle={() => toggleSection('solid-camera')}
              >
                <div className="inline-flex w-full rounded border border-sky-200 bg-white p-0.5 text-[10px] font-semibold">
                  {(
                    [
                      { id: 'orthographic', label: 'Song song SGK' },
                      { id: 'perspective', label: 'Phối cảnh' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        setCamera((c) => ({ ...c, projection: m.id as ProjectionMode }))
                      }
                      className={`flex-1 py-0.5 rounded cursor-pointer ${
                        camera.projection === m.id
                          ? 'bg-sky-600 text-white'
                          : 'text-slate-600 hover:bg-sky-50'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[10px] text-slate-700">
                  <label>
                    <div className="flex justify-between">
                      <span>Xoay ngang</span>
                      <span className="font-mono">{Math.round(camera.yaw)}°</span>
                    </div>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      value={camera.yaw}
                      onChange={(e) => setCamera((c) => ({ ...c, yaw: Number(e.target.value) }))}
                      className="w-full h-3 accent-sky-600"
                    />
                  </label>
                  <label>
                    <div className="flex justify-between">
                      <span>Nghiêng</span>
                      <span className="font-mono">{camera.pitch}°</span>
                    </div>
                    <input
                      type="range"
                      min={-75}
                      max={85}
                      value={camera.pitch}
                      onChange={(e) => setCamera((c) => ({ ...c, pitch: Number(e.target.value) }))}
                      className="w-full h-3 accent-sky-600"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setCameraPreset(
                        currentPreset.defaultCamera.yaw,
                        currentPreset.defaultCamera.pitch,
                      )
                    }
                    className="rounded border border-sky-200 bg-white hover:bg-sky-50 py-0.5 text-[10px] font-semibold text-slate-700 cursor-pointer"
                  >
                    Mặc định
                  </button>
                  <button
                    type="button"
                    onClick={() => setCameraPreset(-90, 0)}
                    className="rounded border border-sky-200 bg-white hover:bg-sky-50 py-0.5 text-[10px] font-semibold text-slate-700 cursor-pointer"
                  >
                    Chính diện
                  </button>
                  <button
                    type="button"
                    onClick={() => setCameraPreset(-90, 82)}
                    className="rounded border border-sky-200 bg-white hover:bg-sky-50 py-0.5 text-[10px] font-semibold text-slate-700 cursor-pointer"
                  >
                    Từ trên
                  </button>
                </div>
              </SidebarSection>

              {!isFreeMode && (
                <SidebarSection
                  title="Thông số hình học"
                  open={openSections['solid-metrics'] ?? false}
                  onToggle={() => toggleSection('solid-metrics')}
                >
                  <div className="grid grid-cols-2 gap-1 text-[11px]">
                    <div className="rounded bg-sky-50/70 px-1.5 py-1 border border-sky-100">
                      <span className="text-[9px] text-slate-500 block">S đáy</span>
                      <strong className="font-mono text-sky-900">
                        {fmtNum(resolved.metrics.baseArea, 2)}
                      </strong>
                    </div>
                    <div className="rounded bg-sky-50/70 px-1.5 py-1 border border-sky-100">
                      <span className="text-[9px] text-slate-500 block">Chiều cao h</span>
                      <strong className="font-mono text-sky-900">
                        {fmtNum(resolved.metrics.height, 2)}
                      </strong>
                    </div>
                    <div className="rounded bg-sky-50/70 px-1.5 py-1 border border-sky-100">
                      <span className="text-[9px] text-slate-500 block">Thể tích V</span>
                      <strong className="font-mono text-sky-700">
                        {fmtNum(resolved.metrics.volume, 2)}
                      </strong>
                    </div>
                    <div className="rounded bg-sky-50/70 px-1.5 py-1 border border-sky-100">
                      <span className="text-[9px] text-slate-500 block">S toàn phần</span>
                      <strong className="font-mono text-sky-900">
                        {fmtNum(resolved.metrics.surfaceArea, 2)}
                      </strong>
                    </div>
                  </div>
                </SidebarSection>
              )}
            </div>
          )}

          {/* TAB 2: Dựng hình */}
          {activeTab === 'construct' && (
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                onClick={handleStartFreeDrawing}
                className="w-full rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 px-2.5 py-1.5 text-[11px] font-bold cursor-pointer transition-colors"
              >
                🗑️ Xóa hình cũ — Vẽ mới
              </button>

              {isFreeMode && (
                <div className="rounded-lg bg-sky-50 border border-sky-200 p-2 flex flex-col gap-1 text-[10px] text-sky-950">
                  <label className="flex items-center gap-1.5 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={clickPlaceMode}
                      onChange={(e) => setClickPlaceMode(e.target.checked)}
                      className="accent-sky-600"
                    />
                    <span>📍 Chạm nền lưới đặt điểm</span>
                  </label>
                  <div className="flex items-center gap-1">
                    <span className="text-slate-600 font-medium">z=</span>
                    <input
                      type="number"
                      step={0.5}
                      value={placeZ}
                      onChange={(e) => setPlaceZ(Number(e.target.value) || 0)}
                      className="w-12 rounded border border-sky-200 bg-white px-1 py-0.5 text-[10px] font-mono"
                    />
                    {[0, 3, 4].map((zv) => (
                      <button
                        key={zv}
                        type="button"
                        onClick={() => setPlaceZ(zv)}
                        className={`rounded px-1 py-0.5 text-[10px] font-mono border cursor-pointer ${
                          placeZ === zv
                            ? 'bg-sky-600 text-white border-sky-600'
                            : 'bg-white text-sky-800 border-sky-200'
                        }`}
                      >
                        {zv}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <SidebarSection
                title="Thêm điểm"
                open={openSections['con-point'] ?? true}
                onToggle={() => toggleSection('con-point')}
              >
                <div className="grid grid-cols-3 gap-1.5">
                  <label className="flex flex-col gap-0.5 text-[10px] font-medium text-slate-600">
                    <span>Tên</span>
                    <input
                      type="text"
                      value={auxLabel}
                      onChange={(e) => setAuxLabel(e.target.value)}
                      maxLength={4}
                      className="rounded border border-slate-200 px-1.5 py-0.5 text-[11px] font-bold text-slate-800 outline-none focus:border-sky-500"
                    />
                  </label>
                  <label className="col-span-2 flex flex-col gap-0.5 text-[10px] font-medium text-slate-600">
                    <span>Cách dựng</span>
                    <select
                      value={auxMode}
                      onChange={(e) => setAuxMode(e.target.value as AuxPointMode)}
                      className="rounded border border-slate-200 bg-white px-1 py-0.5 text-[11px] text-slate-800 outline-none focus:border-sky-500"
                    >
                      {AUX_MODE_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {(auxMode === 'midpoint' || auxMode === 'ratio') && (
                  <div className="grid grid-cols-2 gap-1.5">
                    {renderPointSelect(auxA, setAuxA, 'A')}
                    {renderPointSelect(auxB, setAuxB, 'B')}
                  </div>
                )}
                {auxMode === 'ratio' && (
                  <label className="text-[10px] text-slate-700">
                    <div className="flex justify-between">
                      <span>Tỉ số t</span>
                      <span className="font-mono font-bold text-sky-800">{fmtNum(auxT, 2)}</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={auxT}
                      onChange={(e) => setAuxT(Number(e.target.value))}
                      className="w-full h-3 accent-sky-600"
                    />
                  </label>
                )}
                {auxMode === 'centroid' && (
                  <div className="grid grid-cols-3 gap-1">
                    {renderPointSelect(auxA, setAuxA, 'A')}
                    {renderPointSelect(auxB, setAuxB, 'B')}
                    {renderPointSelect(auxC, setAuxC, 'C')}
                  </div>
                )}
                {auxMode === 'foot-line' && (
                  <div className="grid grid-cols-3 gap-1">
                    {renderPointSelect(auxP, setAuxP, 'P')}
                    {renderPointSelect(auxA, setAuxA, 'A')}
                    {renderPointSelect(auxB, setAuxB, 'B')}
                  </div>
                )}
                {auxMode === 'foot-plane' && (
                  <div className="grid grid-cols-4 gap-1">
                    {renderPointSelect(auxP, setAuxP, 'P')}
                    {renderPointSelect(auxA, setAuxA, 'A')}
                    {renderPointSelect(auxB, setAuxB, 'B')}
                    {renderPointSelect(auxC, setAuxC, 'C')}
                  </div>
                )}
                {auxMode === 'line-intersection' && (
                  <div className="grid grid-cols-4 gap-1">
                    {renderPointSelect(auxA, setAuxA, 'A')}
                    {renderPointSelect(auxB, setAuxB, 'B')}
                    {renderPointSelect(auxC, setAuxC, 'C')}
                    {renderPointSelect(auxD, setAuxD, 'D')}
                  </div>
                )}
                {auxMode === 'free' && (
                  <div className="grid grid-cols-3 gap-1">
                    {(['x', 'y', 'z'] as const).map((axis, idx) => (
                      <label key={axis} className="text-[10px] font-medium text-slate-600">
                        <span>{axis}</span>
                        <input
                          type="number"
                          step={0.5}
                          value={auxFree[idx]}
                          onChange={(e) => {
                            const next: [number, number, number] = [...auxFree];
                            next[idx] = Number(e.target.value) || 0;
                            setAuxFree(next);
                          }}
                          className="w-full rounded border border-slate-200 px-1 py-0.5 text-[11px] font-mono"
                        />
                      </label>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1">
                    {GEOMETRY3D_COLORS.slice(0, 5).map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        title={c.label}
                        onClick={() => setAuxColor(c.value)}
                        className={`w-4 h-4 rounded-full border cursor-pointer ${
                          auxColor === c.value
                            ? 'ring-2 ring-sky-500 border-white'
                            : 'border-slate-300'
                        }`}
                        style={{ backgroundColor: c.value }}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleAddAuxPoint}
                    className="rounded bg-sky-600 hover:bg-sky-700 text-white px-2 py-0.5 text-[11px] font-semibold cursor-pointer"
                  >
                    + Thêm
                  </button>
                </div>
              </SidebarSection>

              <SidebarSection
                title="Nối đoạn thẳng"
                open={openSections['con-seg'] ?? false}
                onToggle={() => toggleSection('con-seg')}
              >
                <div className="grid grid-cols-3 gap-1">
                  {renderPointSelect(segFrom, setSegFrom, 'Từ')}
                  {renderPointSelect(segTo, setSegTo, 'Đến')}
                  <label className="flex flex-col gap-0.5 text-[10px] font-medium text-slate-600">
                    <span>Nét</span>
                    <select
                      value={segStyle}
                      onChange={(e) => setSegStyle(e.target.value as LineVisibilityStyle)}
                      className="rounded border border-slate-200 bg-white px-1 py-0.5 text-[11px] text-slate-800"
                    >
                      <option value="auto">Tự động</option>
                      <option value="solid">Liền</option>
                      <option value="dashed">Đứt</option>
                    </select>
                  </label>
                </div>
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1">
                    {GEOMETRY3D_COLORS.slice(0, 5).map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        title={c.label}
                        onClick={() => setSegColor(c.value)}
                        className={`w-4 h-4 rounded-full border cursor-pointer ${
                          segColor === c.value
                            ? 'ring-2 ring-sky-500 border-white'
                            : 'border-slate-300'
                        }`}
                        style={{ backgroundColor: c.value }}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleAddSegment}
                    className="rounded bg-slate-800 hover:bg-slate-900 text-white px-2 py-0.5 text-[11px] font-semibold cursor-pointer"
                  >
                    + Nối
                  </button>
                </div>
              </SidebarSection>

              <SidebarSection
                title="Ký hiệu góc vuông"
                open={openSections['con-ra'] ?? false}
                onToggle={() => toggleSection('con-ra')}
              >
                <div className="grid grid-cols-3 gap-1">
                  {renderPointSelect(raA, setRaA, 'A')}
                  {renderPointSelect(raVertex, setRaVertex, 'Đỉnh')}
                  {renderPointSelect(raB, setRaB, 'B')}
                </div>
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1">
                    {GEOMETRY3D_COLORS.slice(0, 5).map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        title={c.label}
                        onClick={() => setRaColor(c.value)}
                        className={`w-4 h-4 rounded-full border cursor-pointer ${
                          raColor === c.value
                            ? 'ring-2 ring-sky-500 border-white'
                            : 'border-slate-300'
                        }`}
                        style={{ backgroundColor: c.value }}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleAddRightAngle}
                    className="rounded bg-teal-600 hover:bg-teal-700 text-white px-2 py-0.5 text-[11px] font-semibold cursor-pointer"
                  >
                    + Góc ⊥
                  </button>
                </div>
              </SidebarSection>

              {constructCount > 0 && (
                <SidebarSection
                  title="Đối tượng đã thêm"
                  badge={constructCount}
                  open={openSections['con-list'] ?? true}
                  onToggle={() => toggleSection('con-list')}
                >
                  <button
                    type="button"
                    onClick={handleClearAux}
                    className="self-end text-[10px] font-semibold text-red-600 hover:underline cursor-pointer"
                  >
                    Xóa tất cả nét phụ
                  </button>
                  {auxPoints.map((ap) => (
                    <div
                      key={ap.id}
                      className="flex flex-col gap-1 rounded bg-sky-50/60 border border-sky-100 px-1.5 py-1 text-[10px]"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="flex items-center gap-1 font-semibold text-slate-800 truncate">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: ap.color || '#dc2626' }}
                          />
                          {ap.label} <span className="font-normal text-slate-500">({ap.mode})</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setAuxPoints((prev) => prev.filter((x) => x.id !== ap.id))}
                          className="text-slate-400 hover:text-red-600 cursor-pointer"
                          aria-label={`Xóa điểm ${ap.label}`}
                        >
                          ✕
                        </button>
                      </div>
                      {ap.mode === 'free' && ap.coords && (
                        <div className="grid grid-cols-3 gap-1">
                          {(['x', 'y', 'z'] as const).map((axis, idx) => (
                            <label key={axis} className="flex items-center gap-0.5">
                              <span className="text-slate-500">{axis}:</span>
                              <input
                                type="number"
                                step={0.5}
                                value={ap.coords![idx]}
                                onChange={(e) =>
                                  handleUpdateFreeCoord(
                                    ap.id,
                                    idx as 0 | 1 | 2,
                                    Number(e.target.value),
                                  )
                                }
                                className="w-full rounded border border-sky-200 bg-white px-0.5 py-0 font-mono text-[10px]"
                              />
                            </label>
                          ))}
                        </div>
                      )}
                      {resolved.auxErrors[ap.id] && (
                        <span className="text-[10px] text-red-600">
                          ⚠️ {resolved.auxErrors[ap.id]}
                        </span>
                      )}
                    </div>
                  ))}
                  {segments.map((seg) => (
                    <div
                      key={seg.id}
                      className="flex items-center justify-between gap-1 rounded bg-slate-50 px-1.5 py-0.5 text-[10px]"
                    >
                      <span className="flex items-center gap-1 font-medium text-slate-800">
                        <span
                          className="w-2.5 border-t-2"
                          style={{
                            borderColor: seg.color,
                            borderStyle: seg.style === 'dashed' ? 'dashed' : 'solid',
                          }}
                        />
                        {seg.from}
                        {seg.to}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSegments((prev) => prev.filter((x) => x.id !== seg.id))}
                        className="text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                  {rightAngles.map((ra) => (
                    <div
                      key={ra.id}
                      className="flex items-center justify-between gap-1 rounded bg-slate-50 px-1.5 py-0.5 text-[10px]"
                    >
                      <span className="font-medium text-slate-800">
                        ∠{ra.a}
                        {ra.vertex}
                        {ra.b} ⊥
                      </span>
                      <button
                        type="button"
                        onClick={() => setRightAngles((prev) => prev.filter((x) => x.id !== ra.id))}
                        className="text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </SidebarSection>
              )}
            </div>
          )}

          {/* TAB 3: Thiết diện */}
          {activeTab === 'section' && (
            <div className="flex flex-col gap-1.5">
              <SidebarSection
                title="Cắt thiết diện tự động (PQR)"
                open={openSections['sec-auto'] ?? true}
                onToggle={() => toggleSection('sec-auto')}
              >
                <div className="grid grid-cols-3 gap-1">
                  {renderPointSelect(csP, setCsP, 'P')}
                  {renderPointSelect(csQ, setCsQ, 'Q')}
                  {renderPointSelect(csR, setCsR, 'R')}
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-slate-600">
                  <span>Mờ {Math.round(csOpacity * 100)}%</span>
                  <input
                    type="range"
                    min={0.1}
                    max={0.6}
                    step={0.02}
                    value={csOpacity}
                    onChange={(e) => setCsOpacity(Number(e.target.value))}
                    className="flex-1 h-3 accent-sky-600"
                  />
                </div>
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1">
                    {GEOMETRY3D_COLORS.slice(1, 6).map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        title={c.label}
                        onClick={() => setCsColor(c.value)}
                        className={`w-4 h-4 rounded-full border cursor-pointer ${
                          csColor === c.value
                            ? 'ring-2 ring-sky-500 border-white'
                            : 'border-slate-300'
                        }`}
                        style={{ backgroundColor: c.value }}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleAddCrossSection}
                    className="rounded bg-sky-600 hover:bg-sky-700 text-white px-2 py-0.5 text-[11px] font-semibold cursor-pointer"
                  >
                    + Cắt
                  </button>
                </div>
              </SidebarSection>

              <SidebarSection
                title="Tô mặt phẳng thủ công"
                open={openSections['sec-manual'] ?? false}
                onToggle={() => toggleSection('sec-manual')}
              >
                <div className="flex flex-wrap gap-1">
                  {availablePointIds.map((id) => {
                    const checked = manualPlaneVerts.includes(id);
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() =>
                          setManualPlaneVerts((prev) =>
                            checked
                              ? prev.filter((x) => x !== id)
                              : prev.length < 6
                                ? [...prev, id]
                                : prev,
                          )
                        }
                        className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold cursor-pointer ${
                          checked
                            ? 'bg-sky-600 text-white border-sky-600'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-sky-50'
                        }`}
                      >
                        {id}
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1">
                    {GEOMETRY3D_COLORS.slice(1, 6).map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        title={c.label}
                        onClick={() => setManualPlaneColor(c.value)}
                        className={`w-4 h-4 rounded-full border cursor-pointer ${
                          manualPlaneColor === c.value
                            ? 'ring-2 ring-teal-500 border-white'
                            : 'border-slate-300'
                        }`}
                        style={{ backgroundColor: c.value }}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleAddManualPlane}
                    className="rounded bg-teal-600 hover:bg-teal-700 text-white px-2 py-0.5 text-[11px] font-semibold cursor-pointer"
                  >
                    + Tô mặt
                  </button>
                </div>
              </SidebarSection>

              {sectionCount > 0 && (
                <SidebarSection
                  title="Danh sách thiết diện & mặt"
                  badge={sectionCount}
                  open={openSections['sec-list'] ?? true}
                  onToggle={() => toggleSection('sec-list')}
                >
                  {resolved.crossSectionResults.map((res) => (
                    <div
                      key={res.specId}
                      className="rounded border border-sky-100 bg-sky-50/40 p-1.5 text-[10px]"
                    >
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <span className="flex items-center gap-1 font-bold text-slate-800 truncate">
                          <span
                            className="w-2.5 h-2.5 rounded-xs shrink-0"
                            style={{ backgroundColor: res.color }}
                          />
                          {res.label}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setCrossSections((prev) => prev.filter((c) => c.id !== res.specId))
                          }
                          className="text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>
                      {res.error ? (
                        <p className="text-red-600 m-0">⚠️ {res.error}</p>
                      ) : (
                        <>
                          <div className="text-slate-600">
                            {res.vertices.length} đỉnh · S=
                            <strong className="font-mono text-sky-800">
                              {fmtNum(res.area, 2)}
                            </strong>{' '}
                            · P=<strong className="font-mono">{fmtNum(res.perimeter, 2)}</strong>
                          </div>
                          <div className="mt-1 flex flex-wrap gap-0.5">
                            {res.vertices.map((v, idx) => (
                              <span
                                key={`${v.edgeLabel}-${idx}`}
                                className="rounded bg-white border border-sky-200 px-1 py-0 font-mono text-[9px] text-sky-900"
                              >
                                {v.vertexId ? v.vertexId : `${v.edgeLabel}(${fmtNum(v.ratio, 2)})`}
                              </span>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                  {shadedPlanes.map((sp) => (
                    <div
                      key={sp.id}
                      className="flex items-center justify-between rounded border border-slate-200 bg-slate-50 px-1.5 py-1 text-[10px]"
                    >
                      <span className="flex items-center gap-1 font-semibold text-slate-800">
                        <span
                          className="w-2.5 h-2.5 rounded-xs"
                          style={{ backgroundColor: sp.color }}
                        />
                        MP {sp.label}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setShadedPlanes((prev) => prev.filter((x) => x.id !== sp.id))
                        }
                        className="text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </SidebarSection>
              )}
            </div>
          )}

          {/* TAB 4: Đo đạc — Editable Distance & Angle objects */}
          {activeTab === 'measure' && (
            <div className="flex flex-col gap-1.5">
              {/* Distance Group */}
              <SidebarSection
                title="Khoảng cách"
                badge={distanceAnnotations.length}
                open={openSections['mea-dist'] ?? true}
                onToggle={() => toggleSection('mea-dist')}
              >
                {distanceAnnotations.map((d) => {
                  const rd = resolved.distances.find((x) => x.id === d.id);
                  return (
                    <div
                      key={d.id}
                      className="rounded bg-sky-50/50 border border-sky-100 p-1.5 flex flex-col gap-1 text-[10px]"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-slate-800 flex items-center gap-1 truncate">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: d.color }}
                          />
                          {rd?.displayText ?? d.label}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setDistanceAnnotations((prev) => prev.filter((x) => x.id !== d.id))
                          }
                          className="text-slate-400 hover:text-red-600 cursor-pointer"
                          aria-label={`Xóa khoảng cách ${d.label}`}
                        >
                          ✕
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-1">
                        <select
                          value={d.kind}
                          onChange={(e) =>
                            handleUpdateDistance(d.id, {
                              kind: e.target.value as DistanceAnnotationKind,
                            })
                          }
                          className="col-span-2 rounded border border-slate-200 bg-white px-1 py-0.5 text-[10px]"
                        >
                          {DISTANCE_KIND_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={d.label}
                          onChange={(e) => handleUpdateDistance(d.id, { label: e.target.value })}
                          className="rounded border border-slate-200 bg-white px-1 py-0.5 text-[10px] font-semibold"
                          aria-label="Sửa nhãn khoảng cách"
                        />
                      </div>
                      <div className="grid grid-cols-4 gap-1">
                        {distanceSlotLabels(d.kind).map((lbl, idx) => (
                          <select
                            key={`${d.id}-p-${idx}`}
                            value={d.points[idx] ?? ''}
                            title={lbl}
                            onChange={(e) => {
                              const next = [...d.points];
                              next[idx] = e.target.value;
                              handleUpdateDistance(d.id, { points: next });
                            }}
                            className="rounded border border-slate-200 bg-white px-0.5 py-0.5 text-[10px] font-semibold"
                          >
                            {availablePointIds.map((pid) => (
                              <option key={pid} value={pid}>
                                {pid}
                              </option>
                            ))}
                          </select>
                        ))}
                      </div>
                      {rd?.error && <span className="text-red-600">⚠️ {rd.error}</span>}
                    </div>
                  );
                })}

                <button
                  type="button"
                  onClick={() => toggleSection('mea-dist-add')}
                  className="text-[10px] font-bold text-sky-700 hover:underline text-left cursor-pointer"
                >
                  {openSections['mea-dist-add'] ? '▾ Ẩn form thêm' : '+ Thêm khoảng cách'}
                </button>

                {openSections['mea-dist-add'] && (
                  <div className="rounded border border-sky-200 bg-white p-1.5 flex flex-col gap-1.5">
                    <div className="grid grid-cols-3 gap-1">
                      <select
                        value={newDistKind}
                        onChange={(e) => {
                          const k = e.target.value as DistanceAnnotationKind;
                          setNewDistKind(k);
                          setNewDistPts((prev) =>
                            ensurePointsArray(
                              prev,
                              distanceSlotLabels(k).length,
                              availablePointIds,
                            ),
                          );
                        }}
                        className="col-span-2 rounded border border-slate-200 bg-white px-1 py-0.5 text-[10px]"
                      >
                        {DISTANCE_KIND_OPTIONS.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={newDistLabel}
                        onChange={(e) => setNewDistLabel(e.target.value)}
                        placeholder="d"
                        className="rounded border border-slate-200 px-1 py-0.5 text-[10px]"
                      />
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                      {distanceSlotLabels(newDistKind).map((lbl, idx) =>
                        renderPointSelect(
                          newDistPts[idx] ?? availablePointIds[0] ?? 'A',
                          (val) =>
                            setNewDistPts((prev) => {
                              const next = [...prev];
                              next[idx] = val;
                              return next;
                            }),
                          lbl,
                        ),
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-1">
                      <label className="flex items-center gap-1 text-[10px] text-slate-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newDistShowVal}
                          onChange={(e) => setNewDistShowVal(e.target.checked)}
                          className="accent-sky-600"
                        />
                        <span>Số</span>
                      </label>
                      <div className="flex items-center gap-1">
                        {GEOMETRY3D_COLORS.slice(1, 5).map((c) => (
                          <button
                            key={c.value}
                            type="button"
                            onClick={() => setNewDistColor(c.value)}
                            className={`w-3.5 h-3.5 rounded-full border cursor-pointer ${
                              newDistColor === c.value
                                ? 'ring-2 ring-sky-500 border-white'
                                : 'border-slate-300'
                            }`}
                            style={{ backgroundColor: c.value }}
                          />
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={handleAddDistanceAnnotation}
                        disabled={availablePointIds.length < 2}
                        className="rounded bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white px-2 py-0.5 text-[10px] font-semibold cursor-pointer"
                      >
                        Thêm
                      </button>
                    </div>
                  </div>
                )}
              </SidebarSection>

              {/* Angle Group */}
              <SidebarSection
                title="Góc"
                badge={angleAnnotations.length}
                open={openSections['mea-ang'] ?? false}
                onToggle={() => toggleSection('mea-ang')}
              >
                {angleAnnotations.map((a) => {
                  const ra = resolved.angles.find((x) => x.id === a.id);
                  return (
                    <div
                      key={a.id}
                      className="rounded bg-teal-50/50 border border-teal-100 p-1.5 flex flex-col gap-1 text-[10px]"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-slate-800 flex items-center gap-1 truncate">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: a.color }}
                          />
                          {ra?.displayText ?? a.label}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setAngleAnnotations((prev) => prev.filter((x) => x.id !== a.id))
                          }
                          className="text-slate-400 hover:text-red-600 cursor-pointer"
                          aria-label={`Xóa góc ${a.label}`}
                        >
                          ✕
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-1">
                        <select
                          value={a.kind}
                          onChange={(e) =>
                            handleUpdateAngle(a.id, {
                              kind: e.target.value as AngleAnnotationKind,
                            })
                          }
                          className="col-span-2 rounded border border-slate-200 bg-white px-1 py-0.5 text-[10px]"
                        >
                          {ANGLE_KIND_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={a.label}
                          onChange={(e) => handleUpdateAngle(a.id, { label: e.target.value })}
                          className="rounded border border-slate-200 bg-white px-1 py-0.5 text-[10px] font-semibold"
                          aria-label="Sửa nhãn góc"
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-1">
                        {angleSlotLabels(a.kind).map((lbl, idx) => (
                          <select
                            key={`${a.id}-p-${idx}`}
                            value={a.points[idx] ?? ''}
                            title={lbl}
                            onChange={(e) => {
                              const next = [...a.points];
                              next[idx] = e.target.value;
                              handleUpdateAngle(a.id, { points: next });
                            }}
                            className="rounded border border-slate-200 bg-white px-0.5 py-0.5 text-[10px] font-semibold"
                          >
                            {availablePointIds.map((pid) => (
                              <option key={pid} value={pid}>
                                {pid}
                              </option>
                            ))}
                          </select>
                        ))}
                      </div>
                      {ra?.error && <span className="text-red-600">⚠️ {ra.error}</span>}
                    </div>
                  );
                })}

                <button
                  type="button"
                  onClick={() => toggleSection('mea-ang-add')}
                  className="text-[10px] font-bold text-teal-700 hover:underline text-left cursor-pointer"
                >
                  {openSections['mea-ang-add'] ? '▾ Ẩn form thêm' : '+ Thêm góc'}
                </button>

                {openSections['mea-ang-add'] && (
                  <div className="rounded border border-teal-200 bg-white p-1.5 flex flex-col gap-1.5">
                    <div className="grid grid-cols-3 gap-1">
                      <select
                        value={newAngKind}
                        onChange={(e) => {
                          const k = e.target.value as AngleAnnotationKind;
                          setNewAngKind(k);
                          setNewAngPts((prev) =>
                            ensurePointsArray(prev, angleSlotLabels(k).length, availablePointIds),
                          );
                        }}
                        className="col-span-2 rounded border border-slate-200 bg-white px-1 py-0.5 text-[10px]"
                      >
                        {ANGLE_KIND_OPTIONS.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={newAngLabel}
                        onChange={(e) => setNewAngLabel(e.target.value)}
                        placeholder="φ"
                        className="rounded border border-slate-200 px-1 py-0.5 text-[10px]"
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {angleSlotLabels(newAngKind).map((lbl, idx) =>
                        renderPointSelect(
                          newAngPts[idx] ?? availablePointIds[0] ?? 'A',
                          (val) =>
                            setNewAngPts((prev) => {
                              const next = [...prev];
                              next[idx] = val;
                              return next;
                            }),
                          lbl,
                        ),
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-1">
                      <label className="flex items-center gap-1 text-[10px] text-slate-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newAngShowVal}
                          onChange={(e) => setNewAngShowVal(e.target.checked)}
                          className="accent-teal-600"
                        />
                        <span>Độ</span>
                      </label>
                      <div className="flex items-center gap-1">
                        {GEOMETRY3D_COLORS.slice(1, 5).map((c) => (
                          <button
                            key={c.value}
                            type="button"
                            onClick={() => setNewAngColor(c.value)}
                            className={`w-3.5 h-3.5 rounded-full border cursor-pointer ${
                              newAngColor === c.value
                                ? 'ring-2 ring-teal-500 border-white'
                                : 'border-slate-300'
                            }`}
                            style={{ backgroundColor: c.value }}
                          />
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={handleAddAngleAnnotation}
                        disabled={availablePointIds.length < 3}
                        className="rounded bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white px-2 py-0.5 text-[10px] font-semibold cursor-pointer"
                      >
                        Thêm
                      </button>
                    </div>
                  </div>
                )}
              </SidebarSection>
            </div>
          )}
        </aside>

        {/* Dominant 3D Canvas Area (FIRST on mobile) */}
        <div className="order-first lg:order-last flex flex-col gap-2 min-w-0">
          <div className="relative rounded-xl border border-sky-200 bg-white shadow-inner overflow-hidden">
            {/* Compact top-right overlay: Quay, Kéo, Lưới, +, − */}
            <div className="pointer-events-none absolute right-1.5 top-1.5 z-10 flex flex-wrap justify-end items-center gap-1">
              {clickPlaceMode && (
                <span className="pointer-events-auto rounded bg-sky-100/95 border border-sky-300 px-1.5 py-0.5 text-[10px] font-semibold text-sky-900 shadow-2xs">
                  Đặt {auxLabel || 'điểm'} (z={placeZ})
                </span>
              )}
              {Object.keys(labelOffsets).length > 0 && (
                <button
                  type="button"
                  onClick={() => setLabelOffsets({})}
                  title="Đặt lại vị trí nhãn"
                  className="pointer-events-auto rounded bg-white/90 border border-slate-200 hover:bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 shadow-2xs cursor-pointer"
                >
                  ↺ Nhãn
                </button>
              )}
              {((camera.panX ?? 0) !== 0 || (camera.panY ?? 0) !== 0) && (
                <button
                  type="button"
                  onClick={() => setCamera((c) => ({ ...c, panX: 0, panY: 0 }))}
                  title="Đưa hình về giữa"
                  aria-label="Đưa hình về giữa"
                  className="pointer-events-auto rounded bg-white/90 border border-slate-200 hover:bg-sky-50 w-5 h-5 flex items-center justify-center text-[11px] font-bold text-sky-800 shadow-2xs cursor-pointer"
                >
                  ⌖
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setAutoRotate((r) => {
                    const next = !r;
                    if (next) setClickPlaceMode(false);
                    return next;
                  });
                }}
                aria-pressed={autoRotate}
                title={autoRotate ? 'Dừng tự quay' : 'Tự động quay 3D'}
                className={`pointer-events-auto rounded border px-1.5 py-0.5 text-[10px] font-semibold shadow-2xs cursor-pointer ${
                  autoRotate
                    ? 'bg-sky-600 border-sky-600 text-white'
                    : 'bg-white/90 border-slate-200 text-slate-700 hover:bg-sky-50'
                }`}
              >
                {autoRotate ? '⏸ Dừng' : '▶ Quay'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPanMode((p) => {
                    const next = !p;
                    if (next) setClickPlaceMode(false);
                    return next;
                  });
                }}
                aria-pressed={panMode}
                title="Bật để nắm kéo di chuyển nguyên hình"
                className={`pointer-events-auto rounded border px-1.5 py-0.5 text-[10px] font-semibold shadow-2xs cursor-pointer ${
                  panMode
                    ? 'bg-sky-600 border-sky-600 text-white'
                    : 'bg-white/90 border-slate-200 text-slate-700 hover:bg-sky-50'
                }`}
              >
                ✋ Kéo
              </button>
              <button
                type="button"
                onClick={() => setShowGrid((g) => !g)}
                className={`pointer-events-auto rounded border px-1.5 py-0.5 text-[10px] font-semibold shadow-2xs cursor-pointer ${
                  showGrid
                    ? 'bg-sky-100/95 border-sky-300 text-sky-900'
                    : 'bg-white/90 border-slate-200 text-slate-600'
                }`}
              >
                Lưới
              </button>
              <button
                type="button"
                onClick={() =>
                  setCamera((c) => ({
                    ...c,
                    zoom: Math.min(1.6, Number((c.zoom + 0.1).toFixed(2))),
                  }))
                }
                aria-label="Phóng to"
                className="pointer-events-auto rounded bg-white/90 border border-slate-200 hover:bg-sky-50 w-5 h-5 flex items-center justify-center text-[11px] font-bold text-slate-700 shadow-2xs cursor-pointer"
              >
                +
              </button>
              <button
                type="button"
                onClick={() =>
                  setCamera((c) => ({
                    ...c,
                    zoom: Math.max(0.6, Number((c.zoom - 0.1).toFixed(2))),
                  }))
                }
                aria-label="Thu nhỏ"
                className="pointer-events-auto rounded bg-white/90 border border-slate-200 hover:bg-sky-50 w-5 h-5 flex items-center justify-center text-[11px] font-bold text-slate-700 shadow-2xs cursor-pointer"
              >
                −
              </button>
            </div>

            <svg
              ref={svgRef}
              viewBox={`0 0 ${BOARD_WIDTH} ${BOARD_HEIGHT}`}
              className={`block w-full h-auto select-none ${
                draggingLabelId || isOrbiting || isPanning
                  ? 'cursor-grabbing'
                  : panMode
                    ? 'cursor-move'
                    : clickPlaceMode
                      ? 'cursor-crosshair'
                      : 'cursor-grab'
              }`}
              style={{ touchAction: 'none' }}
              onPointerDown={handleCanvasPointerDown}
              onPointerMove={handleCanvasPointerMove}
              onPointerUp={handleCanvasPointerUp}
              onPointerCancel={handleCanvasPointerUp}
              onContextMenu={(e) => e.preventDefault()}
              aria-label="Khung vẽ hình học không gian 3D — kéo để xoay hình, bật Kéo hoặc giữ Shift/chuột phải để dời nguyên hình"
            >
              <rect width={BOARD_WIDTH} height={BOARD_HEIGHT} fill="#ffffff" />

              {/* Faint drafting grid */}
              {showGrid && (
                <g stroke="#e2e8f0" strokeWidth={0.85} strokeOpacity={0.65}>
                  {gridLinesX.map((gx) => (
                    <line key={`gx-${gx}`} x1={gx} y1={0} x2={gx} y2={BOARD_HEIGHT} />
                  ))}
                  {gridLinesY.map((gy) => (
                    <line key={`gy-${gy}`} x1={0} y1={gy} x2={BOARD_WIDTH} y2={gy} />
                  ))}
                </g>
              )}

              {/* Solid faces — soft light blue */}
              {showFaces &&
                resolved.faces.map((face) => (
                  <polygon
                    key={face.id}
                    points={face.points
                      .map((p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`)
                      .join(' ')}
                    fill={face.isBase ? '#dbeafe' : '#bae6fd'}
                    fillOpacity={face.fillOpacity}
                    stroke="none"
                  />
                ))}

              {/* Overlays: cross-sections & shaded planes */}
              {resolved.overlays.map((ov) => (
                <polygon
                  key={ov.id}
                  points={ov.points.map((p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`).join(' ')}
                  fill={ov.color}
                  fillOpacity={ov.opacity}
                  stroke={ov.isCrossSection ? 'none' : ov.color}
                  strokeOpacity={0.45}
                  strokeWidth={1}
                />
              ))}

              {/* Right-angle markers */}
              {showRightAngles &&
                resolved.rightAngles.map((ra) => (
                  <polyline
                    key={ra.id}
                    points={ra.points.map((p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`).join(' ')}
                    fill="none"
                    stroke={ra.color}
                    strokeWidth={1.35}
                    strokeLinejoin="miter"
                    strokeDasharray={ra.dashed ? '3.5,2.5' : undefined}
                  />
                ))}

              {/* Angle arcs & labels */}
              {resolved.angles.map((ang) =>
                ang.error ? null : (
                  <g key={ang.id}>
                    {ang.vertexScreen && ang.arcPoints.length >= 2 && (
                      <>
                        <polygon
                          points={[ang.vertexScreen, ...ang.arcPoints]
                            .map((p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`)
                            .join(' ')}
                          fill={ang.color}
                          fillOpacity={0.16}
                          stroke="none"
                        />
                        <polyline
                          points={ang.arcPoints
                            .map((p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`)
                            .join(' ')}
                          fill="none"
                          stroke={ang.color}
                          strokeWidth={1.6}
                        />
                      </>
                    )}
                    <text
                      x={ang.labelPos[0]}
                      y={ang.labelPos[1] + 4}
                      textAnchor="middle"
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth={3.6}
                      strokeLinejoin="round"
                      style={{ fontFamily: FONT_MAIN, fontWeight: 600, fontSize: 12.5 }}
                    >
                      {ang.displayText}
                    </text>
                    <text
                      x={ang.labelPos[0]}
                      y={ang.labelPos[1] + 4}
                      textAnchor="middle"
                      fill={ang.color}
                      style={{ fontFamily: FONT_MAIN, fontWeight: 600, fontSize: 12.5 }}
                    >
                      {ang.displayText}
                    </text>
                  </g>
                ),
              )}

              {/* Distance segments & labels */}
              {resolved.distances.map((d) =>
                d.error ? null : (
                  <g key={d.id}>
                    <line
                      x1={d.p1[0]}
                      y1={d.p1[1]}
                      x2={d.p2[0]}
                      y2={d.p2[1]}
                      stroke={d.color}
                      strokeWidth={2.1}
                      strokeLinecap="round"
                      strokeDasharray={d.dashed ? '6,4' : undefined}
                    />
                    {d.showFootDot1 && (
                      <circle
                        cx={d.p1[0]}
                        cy={d.p1[1]}
                        r={3.1}
                        fill={d.color}
                        stroke="#ffffff"
                        strokeWidth={1}
                      />
                    )}
                    {d.showFootDot2 && (
                      <circle
                        cx={d.p2[0]}
                        cy={d.p2[1]}
                        r={3.1}
                        fill={d.color}
                        stroke="#ffffff"
                        strokeWidth={1}
                      />
                    )}
                    <text
                      x={d.labelPos[0]}
                      y={d.labelPos[1] + 4}
                      textAnchor="middle"
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth={3.6}
                      strokeLinejoin="round"
                      style={{ fontFamily: FONT_MAIN, fontWeight: 600, fontSize: 12.5 }}
                    >
                      {d.displayText}
                    </text>
                    <text
                      x={d.labelPos[0]}
                      y={d.labelPos[1] + 4}
                      textAnchor="middle"
                      fill={d.color}
                      style={{ fontFamily: FONT_MAIN, fontWeight: 600, fontSize: 12.5 }}
                    >
                      {d.displayText}
                    </text>
                  </g>
                ),
              )}

              {/* Edges (dashed first, solid on top) */}
              {orderedEdges.map((e) => (
                <line
                  key={e.id}
                  x1={e.p1[0]}
                  y1={e.p1[1]}
                  x2={e.p2[0]}
                  y2={e.p2[1]}
                  stroke={e.color}
                  strokeWidth={e.strokeWidth}
                  strokeLinecap="round"
                  strokeDasharray={e.dashed ? '7,5' : undefined}
                  strokeOpacity={e.dashed ? 0.82 : 1}
                />
              ))}

              {/* Vertices & draggable labels */}
              {resolved.vertices.map((v) => (
                <g key={v.id}>
                  <circle
                    cx={v.screen[0]}
                    cy={v.screen[1]}
                    r={v.isAux ? 3.4 : 2.9}
                    fill={v.color}
                    stroke="#ffffff"
                    strokeWidth={1}
                  />
                  {showLabels && (
                    <g
                      onPointerDown={(e) => handleLabelPointerDown(e, v.id)}
                      className="cursor-move"
                      style={{ touchAction: 'none' }}
                    >
                      <title>Kéo để di chuyển nhãn {v.label}</title>
                      <text
                        x={v.labelPos[0]}
                        y={v.labelPos[1] + 5.5}
                        textAnchor="middle"
                        fill="none"
                        stroke="#ffffff"
                        strokeWidth={4.2}
                        strokeLinejoin="round"
                        style={{ fontFamily: FONT_MATH, fontStyle: 'italic', fontSize: 18 }}
                      >
                        {v.label}
                      </text>
                      <text
                        x={v.labelPos[0]}
                        y={v.labelPos[1] + 5.5}
                        textAnchor="middle"
                        fill={v.color}
                        style={{ fontFamily: FONT_MATH, fontStyle: 'italic', fontSize: 18 }}
                      >
                        {v.label}
                      </text>
                    </g>
                  )}
                </g>
              ))}

              {/* Corner Oxyz triad */}
              {resolved.triad && (
                <g>
                  {(
                    [
                      { end: resolved.triad.xEnd, color: '#dc2626', lbl: 'x' },
                      { end: resolved.triad.yEnd, color: '#16a34a', lbl: 'y' },
                      { end: resolved.triad.zEnd, color: '#2563eb', lbl: 'z' },
                    ] as const
                  ).map((ax) => {
                    const dx = ax.end[0] - resolved.triad!.origin[0];
                    const dy = ax.end[1] - resolved.triad!.origin[1];
                    const d = Math.hypot(dx, dy) || 1;
                    return (
                      <g key={ax.lbl}>
                        <line
                          x1={resolved.triad!.origin[0]}
                          y1={resolved.triad!.origin[1]}
                          x2={ax.end[0]}
                          y2={ax.end[1]}
                          stroke={ax.color}
                          strokeWidth={1.8}
                          strokeLinecap="round"
                        />
                        <text
                          x={ax.end[0] + (dx / d) * 10}
                          y={ax.end[1] + (dy / d) * 10 + 4}
                          textAnchor="middle"
                          fill={ax.color}
                          style={{
                            fontFamily: FONT_MATH,
                            fontStyle: 'italic',
                            fontWeight: 600,
                            fontSize: 13,
                          }}
                        >
                          {ax.lbl}
                        </text>
                      </g>
                    );
                  })}
                  <circle
                    cx={resolved.triad.origin[0]}
                    cy={resolved.triad.origin[1]}
                    r={2}
                    fill="#334155"
                  />
                </g>
              )}

              {/* Optional figure title */}
              {title.trim() && (
                <text
                  x={BOARD_WIDTH / 2}
                  y={28}
                  textAnchor="middle"
                  fill="#0f172a"
                  style={{ fontFamily: FONT_MAIN, fontWeight: 600, fontSize: 17 }}
                >
                  {title.trim()}
                </text>
              )}

              {/* Empty state hint in free mode */}
              {isFreeMode && resolved.vertices.length === 0 && (
                <text
                  x={BOARD_WIDTH / 2}
                  y={BOARD_HEIGHT / 2}
                  textAnchor="middle"
                  fill="#64748b"
                  style={{ fontFamily: FONT_MAIN, fontSize: 15 }}
                >
                  Chạm lên nền lưới để đặt điểm đầu tiên (hoặc nhập tọa độ ở tab Dựng)
                </text>
              )}
            </svg>
          </div>

          {/* Slim Title + Compact Export Bar */}
          <div className="rounded-lg border border-sky-100 bg-sky-50/50 p-2 flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Tiêu đề hình (tùy chọn)..."
                className="min-w-[160px] flex-1 rounded-md border border-sky-200 bg-white px-2.5 py-1 text-[11px] text-slate-800 outline-none focus:border-sky-500"
              />
              <div className="inline-flex items-center gap-0.5 rounded-md border border-sky-200 bg-white p-0.5 text-[10px]">
                {([2, 3, 4] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setExportScale(s)}
                    className={`rounded px-1.5 py-0.5 font-semibold cursor-pointer ${
                      exportScale === s ? 'bg-sky-600 text-white' : 'text-slate-600 hover:bg-sky-50'
                    }`}
                  >
                    {s}×
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => void handleDownloadPng()}
                disabled={exportBusy}
                className="rounded-md bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white px-2.5 py-1 text-[11px] font-semibold shadow-2xs cursor-pointer"
              >
                {exportBusy ? '...' : '↓ PNG'}
              </button>
              <button
                type="button"
                onClick={handleDownloadSvg}
                className="rounded-md border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
              >
                ↓ SVG
              </button>
              <button
                type="button"
                onClick={() => setShowTikz((v) => !v)}
                className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                  showTikz
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'border-blue-300 bg-blue-50 text-blue-800 hover:bg-blue-100'
                }`}
              >
                ↓ TikZ
              </button>
              <button
                type="button"
                onClick={() => void handleCopyTikz()}
                className="rounded-md border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
              >
                Copy TikZ
              </button>
            </div>
          </div>

          {notice && (
            <div
              role="status"
              className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-medium ${
                notice.type === 'ok'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-red-200 bg-red-50 text-red-800'
              }`}
            >
              {notice.type === 'ok' ? '✅' : '⚠️'} {notice.text}
            </div>
          )}

          {showTikz && (
            <div className="rounded-lg border border-blue-200 bg-blue-50/40 overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 border-b border-blue-200 bg-blue-50">
                <span className="text-[11px] font-bold text-blue-900">
                  Mã TikZ (Overleaf / pdflatex)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleDownloadTikzFile}
                    className="rounded bg-white border border-blue-300 hover:bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-800 cursor-pointer"
                  >
                    ↓ .tex
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopyTikz()}
                    className="rounded bg-white border border-blue-300 hover:bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-800 cursor-pointer"
                  >
                    Copy
                  </button>
                  <a
                    href="/cong-cu/tikz2svg"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[10px] font-semibold text-blue-700 hover:underline"
                  >
                    TikZ → SVG ↗
                  </a>
                </div>
              </div>
              <textarea
                readOnly
                value={tikzCode}
                rows={9}
                className="w-full p-2.5 font-mono text-[11px] bg-white text-slate-800 border-0 outline-none resize-y"
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
