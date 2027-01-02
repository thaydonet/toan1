import { useEffect, useMemo, useRef, useState } from 'react';
import 'katex/dist/katex.min.css';
import {
  GRAPH_PRESETS,
  TIKZ_CURVE_COLORS,
  buildGraphSvgMarkup,
  clipAsymptoteToViewport,
  collectVisibleAsymptotes,
  computeGraphLayout,
  enforceSquareAspect,
  evaluateFunctionAtX,
  exportGraphPngBlob,
  formatDisplayFormula,
  formatTickNumber,
  sampleAllFunctions,
  segmentsToSvgPath,
  type CurveLineStyle,
  type GraphFunctionItem,
  type GraphPreset,
  type GraphRenderOptions,
  type GraphViewport,
  type GridStyle,
} from '../../lib/cong-cu/functionGrapher';
import {
  HATCH_ANGLES_DEG,
  INEQUALITY_PRESETS,
  clipBoundaryLineToViewport,
  computeExcludedHalfPlanePolygon,
  computeFeasiblePolygon,
  computeFeasibleVertices,
  generateHatchSegments,
  parseAllInequalities,
  type InequalityItem,
  type InequalityPreset,
  type ShadingMode,
} from '../../lib/cong-cu/linearInequality';

const MAX_FUNCTIONS = 8;
const MAX_INEQUALITIES = 6;
const GRAPH_WIDTH = 800;
const GRAPH_HEIGHT = 600;
const FONT_MAIN = "KaTeX_Main, 'Times New Roman', Georgia, serif";
const FONT_MATH = "KaTeX_Math, 'Times New Roman', Georgia, serif";

type ExportScale = 2 | 3 | 4;
type PlotMode = 'functions' | 'inequalities';

interface HoverState {
  px: number;
  py: number;
  mathX: number;
  mathY: number;
  snapped?: {
    x: number;
    y: number;
    px: number;
    py: number;
    color: string;
    label: string;
  };
}

const KEYPAD_BUTTONS: ReadonlyArray<{ label: string; insert: string; cursorOffset?: number }> = [
  { label: 'x²', insert: '^2' },
  { label: 'x³', insert: '^3' },
  { label: '√( )', insert: 'sqrt()', cursorOffset: -1 },
  { label: '| |', insert: '||', cursorOffset: -1 },
  { label: 'sin( )', insert: 'sin()', cursorOffset: -1 },
  { label: 'cos( )', insert: 'cos()', cursorOffset: -1 },
  { label: 'tan( )', insert: 'tan()', cursorOffset: -1 },
  { label: 'ln( )', insert: 'ln()', cursorOffset: -1 },
  { label: 'π', insert: 'pi' },
  { label: 'eˣ', insert: 'e^x' },
  { label: '( )/( )', insert: '()/()', cursorOffset: -4 },
];

const INEQ_KEYPAD_BUTTONS: ReadonlyArray<{ label: string; insert: string }> = [
  { label: '≤', insert: ' <= ' },
  { label: '≥', insert: ' >= ' },
  { label: '<', insert: ' < ' },
  { label: '>', insert: ' > ' },
  { label: 'x', insert: 'x' },
  { label: 'y', insert: 'y' },
  { label: '+', insert: ' + ' },
  { label: '−', insert: ' - ' },
];

const INITIAL_PRESET = GRAPH_PRESETS[0]!;
const INITIAL_INEQ_PRESET = INEQUALITY_PRESETS[1]!;

function createPresetFunctions(preset: GraphPreset, strokeWidth: number): GraphFunctionItem[] {
  return preset.functions.map((fn, idx) => ({
    id: `fn-${preset.id}-${idx}-${Date.now()}`,
    expression: fn.expression,
    color: fn.color,
    visible: true,
    lineStyle: fn.lineStyle ?? 'solid',
    strokeWidth,
  }));
}

function createPresetInequalities(preset: InequalityPreset): InequalityItem[] {
  return preset.items.map((item, idx) => ({
    id: `iq-${preset.id}-${idx}-${Date.now()}`,
    expression: item.expression,
    color: item.color,
    visible: true,
  }));
}

function stealthArrowRightPoints(tipX: number, tipY: number): string {
  return `${tipX.toFixed(2)},${tipY.toFixed(2)} ${(tipX - 10).toFixed(2)},${(tipY - 3.6).toFixed(2)} ${(tipX - 7.5).toFixed(2)},${tipY.toFixed(2)} ${(tipX - 10).toFixed(2)},${(tipY + 3.6).toFixed(2)}`;
}

function stealthArrowUpPoints(tipX: number, tipY: number): string {
  return `${tipX.toFixed(2)},${tipY.toFixed(2)} ${(tipX - 3.6).toFixed(2)},${(tipY + 10).toFixed(2)} ${tipX.toFixed(2)},${(tipY + 7.5).toFixed(2)} ${(tipX + 3.6).toFixed(2)},${(tipY + 10).toFixed(2)}`;
}

export default function FunctionGrapher() {
  const [plotMode, setPlotMode] = useState<PlotMode>('functions');
  const [strokeWidth, setStrokeWidth] = useState<number>(2.4);
  const [functions, setFunctions] = useState<GraphFunctionItem[]>(() =>
    createPresetFunctions(INITIAL_PRESET, 2.4),
  );
  const [inequalities, setInequalities] = useState<InequalityItem[]>(() =>
    createPresetInequalities(INITIAL_INEQ_PRESET),
  );
  const [shadingMode, setShadingMode] = useState<ShadingMode>('sgk');
  const [showVertices, setShowVertices] = useState(true);
  const [activeIneqPresetId, setActiveIneqPresetId] = useState<string>(INITIAL_INEQ_PRESET.id);
  const [viewport, setViewport] = useState<GraphViewport>(INITIAL_PRESET.viewport);
  const [gridStyle, setGridStyle] = useState<GridStyle>('solid');
  const [showTicks, setShowTicks] = useState(true);
  const [showLegend, setShowLegend] = useState(true);
  const [showAsymptotes, setShowAsymptotes] = useState(true);
  const [title, setTitle] = useState('');
  const [activePresetId, setActivePresetId] = useState<string>(INITIAL_PRESET.id);
  const [exportScale, setExportScale] = useState<ExportScale>(3);
  const [exportBusy, setExportBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [openColorId, setOpenColorId] = useState<string | null>(null);
  const [hover, setHover] = useState<HoverState | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [focusedId, setFocusedId] = useState<string>(() => functions[0]?.id ?? '');
  const [focusedIneqId, setFocusedIneqId] = useState<string>(() => inequalities[0]?.id ?? '');
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const ineqInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const svgRef = useRef<SVGSVGElement | null>(null);
  const boardWrapRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startViewport: GraphViewport;
  } | null>(null);

  // Sync draft text inputs for viewport fields so typing negative numbers or decimals works smoothly
  const [vpDraft, setVpDraft] = useState({
    xMin: String(INITIAL_PRESET.viewport.xMin),
    xMax: String(INITIAL_PRESET.viewport.xMax),
    yMin: String(INITIAL_PRESET.viewport.yMin),
    yMax: String(INITIAL_PRESET.viewport.yMax),
  });

  useEffect(() => {
    setVpDraft({
      xMin: String(Number(viewport.xMin.toFixed(3))),
      xMax: String(Number(viewport.xMax.toFixed(3))),
      yMin: String(Number(viewport.yMin.toFixed(3))),
      yMax: String(Number(viewport.yMax.toFixed(3))),
    });
  }, [viewport]);

  // Close color swatch popup when clicking outside
  useEffect(() => {
    if (!openColorId) return;
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest('[data-color-popover]')) {
        setOpenColorId(null);
      }
    };
    window.addEventListener('mousedown', handleClick);
    return () => window.removeEventListener('mousedown', handleClick);
  }, [openColorId]);

  const parsedInequalities = useMemo(() => parseAllInequalities(inequalities), [inequalities]);
  const activeInequalities = useMemo(
    () => parsedInequalities.filter((q) => q.visible && !q.error && q.expression.trim().length > 0),
    [parsedInequalities],
  );
  const feasiblePoly = useMemo(
    () => (plotMode === 'inequalities' ? computeFeasiblePolygon(activeInequalities, viewport) : []),
    [plotMode, activeInequalities, viewport],
  );
  const feasibleVertices = useMemo(
    () =>
      plotMode === 'inequalities' ? computeFeasibleVertices(activeInequalities, viewport) : [],
    [plotMode, activeInequalities, viewport],
  );

  const renderOptions: GraphRenderOptions = useMemo(
    () => ({
      width: GRAPH_WIDTH,
      height: GRAPH_HEIGHT,
      gridStyle,
      showTicks,
      showLegend,
      showOrigin: true,
      showAsymptotes,
      inequalityScene:
        plotMode === 'inequalities'
          ? {
              inequalities: parsedInequalities,
              shadingMode,
              showVertices,
            }
          : undefined,
      xLabel: 'x',
      yLabel: 'y',
      title,
    }),
    [
      gridStyle,
      showTicks,
      showLegend,
      showAsymptotes,
      plotMode,
      parsedInequalities,
      shadingMode,
      showVertices,
      title,
    ],
  );

  const layout = useMemo(
    () => computeGraphLayout(viewport, renderOptions),
    [viewport, renderOptions],
  );

  const sampledCurves = useMemo(
    () => (plotMode === 'functions' ? sampleAllFunctions(functions, viewport) : []),
    [plotMode, functions, viewport],
  );

  const layoutRef = useRef(layout);
  layoutRef.current = layout;

  // Non-passive wheel listener for smooth zoom around cursor position
  useEffect(() => {
    const el = boardWrapRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const svgX = ((e.clientX - rect.left) / rect.width) * GRAPH_WIDTH;
      const svgY = ((e.clientY - rect.top) / rect.height) * GRAPH_HEIGHT;
      const curLayout = layoutRef.current;
      const anchorX = curLayout.pixelToMathX(svgX);
      const anchorY = curLayout.pixelToMathY(svgY);

      const factor = e.deltaY < 0 ? 0.85 : 1 / 0.85;
      setViewport((prev) => {
        const nextXSpan = Math.max(0.2, Math.min(200, (prev.xMax - prev.xMin) * factor));
        const nextYSpan = Math.max(0.2, Math.min(200, (prev.yMax - prev.yMin) * factor));
        const relX = (anchorX - prev.xMin) / (prev.xMax - prev.xMin);
        const relY = (anchorY - prev.yMin) / (prev.yMax - prev.yMin);
        return {
          xMin: anchorX - relX * nextXSpan,
          xMax: anchorX + (1 - relX) * nextXSpan,
          yMin: anchorY - relY * nextYSpan,
          yMax: anchorY + (1 - relY) * nextYSpan,
        };
      });
      setActivePresetId('');
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, []);

  const showTempNotice = (type: 'ok' | 'error', text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => {
      setNotice((prev) => (prev?.text === text ? null : prev));
    }, 3200);
  };

  const applyPreset = (preset: GraphPreset) => {
    const nextFns = createPresetFunctions(preset, strokeWidth);
    setFunctions(nextFns);
    setViewport(preset.viewport);
    setTitle(preset.title ?? '');
    setActivePresetId(preset.id);
    setFocusedId(nextFns[0]?.id ?? '');
    setOpenColorId(null);
    setHover(null);
  };

  const applyIneqPreset = (preset: InequalityPreset) => {
    const nextItems = createPresetInequalities(preset);
    setInequalities(nextItems);
    setViewport(preset.viewport);
    setTitle('');
    setActiveIneqPresetId(preset.id);
    setFocusedIneqId(nextItems[0]?.id ?? '');
    setOpenColorId(null);
    setHover(null);
  };

  const handleSwitchMode = (nextMode: PlotMode) => {
    if (nextMode === plotMode) return;
    setPlotMode(nextMode);
    setOpenColorId(null);
    setHover(null);
    if (nextMode === 'inequalities') {
      const matched = INEQUALITY_PRESETS.find((p) => p.id === activeIneqPresetId);
      if (matched) setViewport(matched.viewport);
    } else {
      const matched = GRAPH_PRESETS.find((p) => p.id === activePresetId);
      if (matched) setViewport(matched.viewport);
    }
  };

  const updateInequality = (id: string, patch: Partial<InequalityItem>) => {
    setInequalities((prev) => prev.map((q) => (q.id === id ? { ...q, ...patch } : q)));
    setActiveIneqPresetId('');
  };

  const handleAddInequality = () => {
    if (inequalities.length >= MAX_INEQUALITIES) return;
    const usedColors = new Set(inequalities.map((q) => q.color.toLowerCase()));
    const nextColor =
      TIKZ_CURVE_COLORS.find((c) => !usedColors.has(c.value.toLowerCase()))?.value ??
      TIKZ_CURVE_COLORS[inequalities.length % TIKZ_CURVE_COLORS.length]!.value;
    const newId = `iq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setInequalities((prev) => [
      ...prev,
      { id: newId, expression: '', color: nextColor, visible: true },
    ]);
    setFocusedIneqId(newId);
    setActiveIneqPresetId('');
    window.setTimeout(() => {
      ineqInputRefs.current[newId]?.focus();
    }, 30);
  };

  const handleRemoveInequality = (id: string) => {
    if (inequalities.length <= 1) return;
    setInequalities((prev) => {
      const next = prev.filter((q) => q.id !== id);
      if (focusedIneqId === id) {
        setFocusedIneqId(next[0]?.id ?? '');
      }
      return next;
    });
    setActiveIneqPresetId('');
  };

  const handleInsertIneqToken = (insert: string) => {
    const targetId =
      focusedIneqId && inequalities.some((q) => q.id === focusedIneqId)
        ? focusedIneqId
        : inequalities[0]?.id;
    if (!targetId) return;
    const input = ineqInputRefs.current[targetId];
    const target = inequalities.find((q) => q.id === targetId);
    if (!target) return;
    const cur = target.expression;
    const start = input?.selectionStart ?? cur.length;
    const end = input?.selectionEnd ?? cur.length;
    const nextVal = cur.slice(0, start) + insert + cur.slice(end);
    updateInequality(targetId, { expression: nextVal });
    const nextCaret = start + insert.length;
    window.setTimeout(() => {
      const el = ineqInputRefs.current[targetId];
      if (el) {
        el.focus();
        el.setSelectionRange(nextCaret, nextCaret);
      }
    }, 10);
  };

  const updateFunction = (id: string, patch: Partial<GraphFunctionItem>) => {
    setFunctions((prev) => prev.map((fn) => (fn.id === id ? { ...fn, ...patch } : fn)));
    setActivePresetId('');
  };

  const handleAddFunction = () => {
    if (functions.length >= MAX_FUNCTIONS) return;
    const usedColors = new Set(functions.map((f) => f.color.toLowerCase()));
    const nextColor =
      TIKZ_CURVE_COLORS.find((c) => !usedColors.has(c.value.toLowerCase()))?.value ??
      TIKZ_CURVE_COLORS[functions.length % TIKZ_CURVE_COLORS.length]!.value;
    const newId = `fn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newItem: GraphFunctionItem = {
      id: newId,
      expression: '',
      color: nextColor,
      visible: true,
      lineStyle: 'solid',
      strokeWidth,
    };
    setFunctions((prev) => [...prev, newItem]);
    setFocusedId(newId);
    setActivePresetId('');
    window.setTimeout(() => {
      inputRefs.current[newId]?.focus();
    }, 30);
  };

  const handleRemoveFunction = (id: string) => {
    if (functions.length <= 1) return;
    setFunctions((prev) => {
      const next = prev.filter((f) => f.id !== id);
      if (focusedId === id) {
        setFocusedId(next[0]?.id ?? '');
      }
      return next;
    });
    setActivePresetId('');
  };

  const handleStrokeWidthChange = (nextWidth: number) => {
    setStrokeWidth(nextWidth);
    setFunctions((prev) => prev.map((f) => ({ ...f, strokeWidth: nextWidth })));
  };

  const handleInsertToken = (insert: string, cursorOffset = 0) => {
    const targetId =
      focusedId && functions.some((f) => f.id === focusedId) ? focusedId : functions[0]?.id;
    if (!targetId) return;
    const input = inputRefs.current[targetId];
    const targetFn = functions.find((f) => f.id === targetId);
    if (!targetFn) return;

    const currentVal = targetFn.expression;
    const start = input?.selectionStart ?? currentVal.length;
    const end = input?.selectionEnd ?? currentVal.length;
    const nextVal = currentVal.slice(0, start) + insert + currentVal.slice(end);
    updateFunction(targetId, { expression: nextVal });

    const nextCaret = Math.max(0, start + insert.length + cursorOffset);
    window.setTimeout(() => {
      const el = inputRefs.current[targetId];
      if (el) {
        el.focus();
        el.setSelectionRange(nextCaret, nextCaret);
      }
    }, 10);
  };

  const commitViewportField = (key: keyof GraphViewport, raw: string) => {
    const num = Number(raw.replace(',', '.'));
    if (!Number.isFinite(num)) {
      setVpDraft((prev) => ({ ...prev, [key]: String(Number(viewport[key].toFixed(3))) }));
      return;
    }
    setViewport((prev) => {
      const next = { ...prev, [key]: num };
      if (next.xMin >= next.xMax || next.yMin >= next.yMax) {
        return prev;
      }
      return next;
    });
    setActivePresetId('');
  };

  const handleZoomByFactor = (factor: number) => {
    setViewport((prev) => {
      const cx = (prev.xMin + prev.xMax) / 2;
      const cy = (prev.yMin + prev.yMax) / 2;
      const halfW = Math.max(0.1, Math.min(100, ((prev.xMax - prev.xMin) / 2) * factor));
      const halfH = Math.max(0.1, Math.min(100, ((prev.yMax - prev.yMin) / 2) * factor));
      return { xMin: cx - halfW, xMax: cx + halfW, yMin: cy - halfH, yMax: cy + halfH };
    });
    setActivePresetId('');
  };

  const handleCenterOrigin = () => {
    setViewport((prev) => {
      const halfW = (prev.xMax - prev.xMin) / 2;
      const halfH = (prev.yMax - prev.yMin) / 2;
      return { xMin: -halfW, xMax: halfW, yMin: -halfH, yMax: halfH };
    });
  };

  const handleSquareAspect = () => {
    setViewport((prev) => enforceSquareAspect(prev, layout.plotWidth, layout.plotHeight));
  };

  const handleResetRange = () => {
    setViewport({ xMin: -5, xMax: 5, yMin: -5, yMax: 5 });
    setActivePresetId('');
  };

  const getSvgCoords = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      px: ((clientX - rect.left) / rect.width) * GRAPH_WIDTH,
      py: ((clientY - rect.top) / rect.height) * GRAPH_HEIGHT,
      scaleX: GRAPH_WIDTH / rect.width,
      scaleY: GRAPH_HEIGHT / rect.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startViewport: viewport,
    };
    setIsDragging(true);
    setHover(null);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    if (drag && drag.pointerId === e.pointerId) {
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dxSvg = ((e.clientX - drag.startClientX) / rect.width) * GRAPH_WIDTH;
      const dySvg = ((e.clientY - drag.startClientY) / rect.height) * GRAPH_HEIGHT;
      const vp = drag.startViewport;
      const dxMath = (dxSvg / layout.plotWidth) * (vp.xMax - vp.xMin);
      const dyMath = (dySvg / layout.plotHeight) * (vp.yMax - vp.yMin);
      setViewport({
        xMin: vp.xMin - dxMath,
        xMax: vp.xMax - dxMath,
        yMin: vp.yMin + dyMath,
        yMax: vp.yMax + dyMath,
      });
      setActivePresetId('');
      return;
    }

    const coords = getSvgCoords(e.clientX, e.clientY);
    if (!coords) return;
    const { px, py } = coords;
    if (
      px < layout.plotLeft ||
      px > layout.plotRight ||
      py < layout.plotTop ||
      py > layout.plotBottom
    ) {
      setHover(null);
      return;
    }

    const mathX = layout.pixelToMathX(px);
    const mathY = layout.pixelToMathY(py);

    let best: HoverState['snapped'] | undefined;
    let bestDist = 18;
    if (plotMode === 'functions') {
      for (const fn of functions) {
        if (!fn.visible || !fn.expression.trim()) continue;
        const y = evaluateFunctionAtX(fn.expression, mathX);
        if (y === null || !Number.isFinite(y)) continue;
        const curvePy = layout.mathToPixelY(y);
        if (curvePy < layout.plotTop - 4 || curvePy > layout.plotBottom + 4) continue;
        const dist = Math.abs(curvePy - py);
        if (dist < bestDist) {
          bestDist = dist;
          best = {
            x: mathX,
            y,
            px,
            py: curvePy,
            color: fn.color,
            label: formatDisplayFormula(fn.expression),
          };
        }
      }
    }

    setHover({ px, py, mathX, mathY, snapped: best });
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (dragRef.current && dragRef.current.pointerId === e.pointerId) {
      dragRef.current = null;
      setIsDragging(false);
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  const handleDownloadPng = async () => {
    if (exportBusy) return;
    setExportBusy(true);
    try {
      const blob = await exportGraphPngBlob(sampledCurves, layout, renderOptions, exportScale);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = plotMode === 'inequalities' ? 'mien-nghiem-bpt.png' : 'do-thi-ham-so.png';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showTempNotice(
        'ok',
        `Đã tải ảnh PNG (${GRAPH_WIDTH * exportScale}×${GRAPH_HEIGHT * exportScale}px).`,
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
    const svgMarkup = buildGraphSvgMarkup(sampledCurves, layout, renderOptions);
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = plotMode === 'inequalities' ? 'mien-nghiem-bpt.svg' : 'do-thi-ham-so.svg';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showTempNotice('ok', 'Đã tải file vector SVG.');
  };

  const oxEnd = layout.plotRight + 14;
  const oyTop = layout.plotTop - 14;
  const showO = renderOptions.showOrigin && layout.xAxisVisible && layout.yAxisVisible;
  const visibleAsymptotes = useMemo(
    () =>
      plotMode === 'functions' && showAsymptotes ? collectVisibleAsymptotes(sampledCurves) : [],
    [plotMode, showAsymptotes, sampledCurves],
  );
  const visibleLegendCurves = sampledCurves.filter(
    (c) => c.visible && !c.error && c.expression.trim().length > 0,
  );
  const legendMetrics = useMemo(() => {
    const rows: Array<{
      key: string;
      label: string;
      color: string;
      dashed: boolean;
      strokeWidth: number;
      isAsymptote: boolean;
    }> =
      plotMode === 'inequalities'
        ? activeInequalities.map((q) => ({
            key: `leg-iq-${q.id}`,
            label: q.displayEquation,
            color: q.color,
            dashed: q.strict,
            strokeWidth: 2.1,
            isAsymptote: false,
          }))
        : [
            ...visibleLegendCurves.map((c) => ({
              key: `leg-${c.id}`,
              label: formatDisplayFormula(c.expression),
              color: c.color,
              dashed: c.lineStyle === 'dashed',
              strokeWidth: Math.max(2, c.strokeWidth),
              isAsymptote: false,
            })),
            ...visibleAsymptotes.map((a) => ({
              key: `leg-asy-${a.kind}-${a.equation}`,
              label: a.label,
              color: a.color,
              dashed: true,
              strokeWidth: 1.5,
              isAsymptote: true,
            })),
          ];
    if (!showLegend || rows.length === 0) return null;
    const maxLen = Math.max(...rows.map((r) => r.label.length));
    const boxW = Math.min(layout.plotWidth - 20, Math.max(124, maxLen * 7.8 + 48));
    const rowH = 22;
    const boxH = rows.length * rowH + 12;
    const boxX = layout.plotRight - boxW - 10;
    const boxY = layout.plotTop + 10;
    return { rows, boxW, rowH, boxH, boxX, boxY };
  }, [
    showLegend,
    plotMode,
    activeInequalities,
    visibleLegendCurves,
    visibleAsymptotes,
    layout.plotWidth,
    layout.plotRight,
    layout.plotTop,
  ]);

  return (
    <section className="bg-white rounded-xl shadow-lg border-t-4 border-teal-600 overflow-hidden">
      <div className="bg-gradient-to-r from-teal-50 to-white px-4 py-2.5 border-b border-teal-100">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-base sm:text-lg font-bold text-teal-900 m-0">
              📈 Vẽ đồ thị hàm số &amp; Miền nghiệm BPT chuẩn TikZ / SGK
            </h1>
            <p className="text-[11px] text-teal-800/85 mt-0.5 mb-0 leading-snug">
              Vẽ đồ thị hàm số (tự tính tiệm cận Toán 12) hoặc miền nghiệm bất phương trình bậc nhất
              (Toán 10), tải ảnh PNG nét cao.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              className="inline-flex rounded-lg border border-teal-200 bg-white p-0.5"
              role="tablist"
              aria-label="Chế độ vẽ"
            >
              <button
                type="button"
                role="tab"
                aria-selected={plotMode === 'functions'}
                onClick={() => handleSwitchMode('functions')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  plotMode === 'functions'
                    ? 'bg-teal-600 text-white shadow-2xs'
                    : 'text-teal-800 hover:bg-teal-50'
                }`}
              >
                Đồ thị hàm số
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={plotMode === 'inequalities'}
                onClick={() => handleSwitchMode('inequalities')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  plotMode === 'inequalities'
                    ? 'bg-teal-600 text-white shadow-2xs'
                    : 'text-teal-800 hover:bg-teal-50'
                }`}
              >
                BPT Toán 10
              </button>
            </div>
            <a
              href="/cong-cu/"
              className="text-xs font-semibold text-teal-700 hover:text-teal-900 hover:underline hidden sm:inline"
            >
              ← Kho công cụ
            </a>
          </div>
        </div>
      </div>

      {/* Presets strip */}
      <div className="px-4 py-1.5 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center gap-1.5">
        {plotMode === 'functions' ? (
          <>
            <span className="text-[11px] font-semibold text-slate-500 mr-0.5">
              Mẫu SGK Toán 12:
            </span>
            {GRAPH_PRESETS.map((preset) => {
              const isActive = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  aria-pressed={isActive}
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium border transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                      : 'bg-white text-teal-800 border-teal-200 hover:border-teal-400 hover:bg-teal-50'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </>
        ) : (
          <>
            <span className="text-[11px] font-semibold text-slate-500 mr-0.5">
              Mẫu SGK Toán 10:
            </span>
            {INEQUALITY_PRESETS.map((preset) => {
              const isActive = activeIneqPresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyIneqPreset(preset)}
                  aria-pressed={isActive}
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium border transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                      : 'bg-white text-teal-800 border-teal-200 hover:border-teal-400 hover:bg-teal-50'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 p-3 sm:p-4">
        {/* Left Control Panel */}
        <div className="lg:col-span-4 flex flex-col gap-3">
          {plotMode === 'functions' ? (
            /* Function List */
            <div>
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-sm font-bold text-slate-800 m-0">
                  Danh sách hàm số ({functions.length}/{MAX_FUNCTIONS})
                </h2>
                <button
                  type="button"
                  onClick={handleAddFunction}
                  disabled={functions.length >= MAX_FUNCTIONS}
                  className="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                >
                  + Thêm hàm
                </button>
              </div>

              <div className="flex flex-col gap-2">
                {functions.map((fn, idx) => {
                  const sampled = sampledCurves[idx];
                  const isPopoverOpen = openColorId === fn.id;
                  return (
                    <div
                      key={fn.id}
                      className={`rounded-xl border p-2.5 bg-white shadow-2xs transition-colors ${
                        sampled?.error
                          ? 'border-red-300 bg-red-50/30'
                          : focusedId === fn.id
                            ? 'border-teal-500 ring-1 ring-teal-200'
                            : 'border-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        {/* Color swatch popover */}
                        <div className="relative shrink-0" data-color-popover>
                          <button
                            type="button"
                            onClick={() => setOpenColorId(isPopoverOpen ? null : fn.id)}
                            aria-label={`Chọn màu hàm số ${idx + 1}`}
                            title="Đổi màu đường cong"
                            className="w-6 h-6 rounded-md border border-slate-300 shadow-xs flex items-center justify-center cursor-pointer"
                            style={{ backgroundColor: fn.color }}
                          />
                          {isPopoverOpen && (
                            <div className="absolute left-0 top-9 z-30 w-48 rounded-xl border border-slate-200 bg-white p-2.5 shadow-xl">
                              <div className="grid grid-cols-4 gap-1.5 mb-2">
                                {TIKZ_CURVE_COLORS.map((c) => (
                                  <button
                                    key={c.value}
                                    type="button"
                                    title={c.label}
                                    onClick={() => {
                                      updateFunction(fn.id, { color: c.value });
                                      setOpenColorId(null);
                                    }}
                                    className={`w-8 h-7 rounded-md border cursor-pointer ${
                                      fn.color.toLowerCase() === c.value.toLowerCase()
                                        ? 'border-slate-900 ring-2 ring-teal-400'
                                        : 'border-slate-200'
                                    }`}
                                    style={{ backgroundColor: c.value }}
                                  />
                                ))}
                              </div>
                              <label className="flex items-center justify-between text-xs text-slate-600 cursor-pointer pt-1 border-t border-slate-100">
                                <span>Màu tùy chỉnh</span>
                                <input
                                  type="color"
                                  value={fn.color}
                                  onChange={(e) => updateFunction(fn.id, { color: e.target.value })}
                                  className="w-7 h-6 p-0 border-0 rounded cursor-pointer bg-transparent"
                                />
                              </label>
                            </div>
                          )}
                        </div>

                        <span
                          className="text-sm italic text-slate-700 shrink-0 select-none"
                          style={{ fontFamily: FONT_MATH }}
                        >
                          y =
                        </span>

                        <input
                          ref={(el) => {
                            inputRefs.current[fn.id] = el;
                          }}
                          type="text"
                          value={fn.expression}
                          onFocus={() => setFocusedId(fn.id)}
                          onChange={(e) => updateFunction(fn.id, { expression: e.target.value })}
                          placeholder="Ví dụ: x^2 - 2x + 1"
                          aria-label={`Biểu thức hàm số ${idx + 1}`}
                          spellCheck={false}
                          autoComplete="off"
                          className="min-w-0 flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50/60 focus:bg-white focus:border-teal-500 outline-none font-mono text-sm text-slate-900"
                        />

                        <button
                          type="button"
                          onClick={() =>
                            updateFunction(fn.id, {
                              lineStyle: (fn.lineStyle === 'solid'
                                ? 'dashed'
                                : 'solid') as CurveLineStyle,
                            })
                          }
                          title={
                            fn.lineStyle === 'solid'
                              ? 'Đang dùng nét liền (bấm đổi nét đứt)'
                              : 'Đang dùng nét đứt (bấm đổi nét liền)'
                          }
                          aria-label={`Đổi kiểu nét hàm số ${idx + 1}`}
                          className="w-7 h-7 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-[11px] font-mono text-slate-700 shrink-0 cursor-pointer"
                        >
                          {fn.lineStyle === 'solid' ? '—' : '---'}
                        </button>

                        <button
                          type="button"
                          onClick={() => updateFunction(fn.id, { visible: !fn.visible })}
                          title={fn.visible ? 'Ẩn đường cong' : 'Hiện đường cong'}
                          aria-label={
                            fn.visible ? `Ẩn hàm số ${idx + 1}` : `Hiện hàm số ${idx + 1}`
                          }
                          className={`w-7 h-7 rounded-md border text-xs shrink-0 cursor-pointer ${
                            fn.visible
                              ? 'border-slate-200 bg-white hover:bg-slate-100 text-slate-700'
                              : 'border-slate-200 bg-slate-100 text-slate-400'
                          }`}
                        >
                          {fn.visible ? '👁' : '◌'}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRemoveFunction(fn.id)}
                          disabled={functions.length <= 1}
                          title="Xóa hàm số"
                          aria-label={`Xóa hàm số ${idx + 1}`}
                          className="w-7 h-7 rounded-md border border-slate-200 bg-white hover:bg-red-50 hover:text-red-600 hover:border-red-200 text-slate-500 text-[11px] disabled:opacity-35 shrink-0 cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>

                      {sampled?.error && (
                        <p role="alert" className="mt-1.5 mb-0 text-xs text-red-700 font-medium">
                          ⚠️ {sampled.error}
                        </p>
                      )}

                      {showAsymptotes &&
                        sampled &&
                        !sampled.error &&
                        sampled.asymptotes.length > 0 && (
                          <div className="mt-2 flex flex-wrap items-center gap-1.5 rounded-lg bg-rose-50/80 border border-rose-200/80 px-2.5 py-1.5 text-[11px] text-rose-900">
                            <span className="font-semibold text-rose-700">Tiệm cận:</span>
                            {sampled.asymptotes.map((a) => (
                              <span
                                key={`${a.kind}-${a.equation}`}
                                className="inline-flex items-center gap-1 rounded-md bg-white px-1.5 py-0.5 border border-rose-200 font-mono text-[11px] text-slate-800 shadow-xs"
                              >
                                <span
                                  className="inline-block w-3 border-t-2 border-dashed"
                                  style={{ borderColor: a.color }}
                                  aria-hidden="true"
                                />
                                {a.label}
                              </span>
                            ))}
                          </div>
                        )}
                    </div>
                  );
                })}
              </div>

              {/* Quick math keypad */}
              <div className="mt-2">
                <div className="text-[10px] font-medium text-slate-500 mb-1">Chèn nhanh:</div>
                <div className="flex flex-wrap gap-1">
                  {KEYPAD_BUTTONS.map((btn) => (
                    <button
                      key={btn.label}
                      type="button"
                      onClick={() => handleInsertToken(btn.insert, btn.cursorOffset ?? 0)}
                      className="px-1.5 py-0.5 rounded border border-slate-200 bg-slate-50 hover:bg-teal-50 hover:border-teal-300 text-[11px] font-mono text-slate-700 cursor-pointer"
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            /* Grade 10 Linear Inequalities List */
            <div>
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-sm font-bold text-slate-800 m-0">
                  Hệ bất phương trình ({inequalities.length}/{MAX_INEQUALITIES})
                </h2>
                <button
                  type="button"
                  onClick={handleAddInequality}
                  disabled={inequalities.length >= MAX_INEQUALITIES}
                  className="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                >
                  + Thêm BPT
                </button>
              </div>

              <div className="flex flex-col gap-2">
                {inequalities.map((item, idx) => {
                  const parsed = parsedInequalities[idx];
                  const isPopoverOpen = openColorId === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`rounded-xl border p-2.5 bg-white shadow-2xs transition-colors ${
                        parsed?.error
                          ? 'border-red-300 bg-red-50/30'
                          : focusedIneqId === item.id
                            ? 'border-teal-500 ring-1 ring-teal-200'
                            : 'border-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <div className="relative shrink-0" data-color-popover>
                          <button
                            type="button"
                            onClick={() => setOpenColorId(isPopoverOpen ? null : item.id)}
                            aria-label={`Chọn màu bất phương trình ${idx + 1}`}
                            title="Đổi màu đường bờ"
                            className="w-6 h-6 rounded-md border border-slate-300 shadow-xs cursor-pointer"
                            style={{ backgroundColor: item.color }}
                          />
                          {isPopoverOpen && (
                            <div className="absolute left-0 top-8 z-30 w-48 rounded-xl border border-slate-200 bg-white p-2.5 shadow-xl">
                              <div className="grid grid-cols-4 gap-1.5 mb-2">
                                {TIKZ_CURVE_COLORS.map((c) => (
                                  <button
                                    key={c.value}
                                    type="button"
                                    title={c.label}
                                    onClick={() => {
                                      updateInequality(item.id, { color: c.value });
                                      setOpenColorId(null);
                                    }}
                                    className={`w-8 h-7 rounded-md border cursor-pointer ${
                                      item.color.toLowerCase() === c.value.toLowerCase()
                                        ? 'border-slate-900 ring-2 ring-teal-400'
                                        : 'border-slate-200'
                                    }`}
                                    style={{ backgroundColor: c.value }}
                                  />
                                ))}
                              </div>
                              <label className="flex items-center justify-between text-xs text-slate-600 cursor-pointer pt-1 border-t border-slate-100">
                                <span>Màu tùy chỉnh</span>
                                <input
                                  type="color"
                                  value={item.color}
                                  onChange={(e) =>
                                    updateInequality(item.id, { color: e.target.value })
                                  }
                                  className="w-7 h-6 p-0 border-0 rounded cursor-pointer bg-transparent"
                                />
                              </label>
                            </div>
                          )}
                        </div>

                        <input
                          ref={(el) => {
                            ineqInputRefs.current[item.id] = el;
                          }}
                          type="text"
                          value={item.expression}
                          onFocus={() => setFocusedIneqId(item.id)}
                          onChange={(e) =>
                            updateInequality(item.id, { expression: e.target.value })
                          }
                          placeholder="Ví dụ: 2x + y <= 4"
                          aria-label={`Bất phương trình ${idx + 1}`}
                          spellCheck={false}
                          autoComplete="off"
                          className="min-w-0 flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50/60 focus:bg-white focus:border-teal-500 outline-none font-mono text-sm text-slate-900"
                        />

                        <button
                          type="button"
                          onClick={() => updateInequality(item.id, { visible: !item.visible })}
                          title={item.visible ? 'Ẩn BPT' : 'Hiện BPT'}
                          aria-label={item.visible ? `Ẩn BPT ${idx + 1}` : `Hiện BPT ${idx + 1}`}
                          className={`w-7 h-7 rounded-md border text-xs shrink-0 cursor-pointer ${
                            item.visible
                              ? 'border-slate-200 bg-white hover:bg-slate-100 text-slate-700'
                              : 'border-slate-200 bg-slate-100 text-slate-400'
                          }`}
                        >
                          {item.visible ? '👁' : '◌'}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRemoveInequality(item.id)}
                          disabled={inequalities.length <= 1}
                          title="Xóa BPT"
                          aria-label={`Xóa BPT ${idx + 1}`}
                          className="w-7 h-7 rounded-md border border-slate-200 bg-white hover:bg-red-50 hover:text-red-600 hover:border-red-200 text-slate-500 text-[11px] disabled:opacity-35 shrink-0 cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>

                      {parsed?.error ? (
                        <p
                          role="alert"
                          className="mt-1.5 mb-0 text-[11px] text-red-700 font-medium"
                        >
                          ⚠️ {parsed.error}
                        </p>
                      ) : (
                        parsed &&
                        item.expression.trim() && (
                          <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500">
                            <span>Bờ: {parsed.boundaryEquation}</span>
                            <span className="font-medium">
                              {parsed.strict ? 'Nét đứt (không kể bờ)' : 'Nét liền (kể cả bờ)'}
                            </span>
                          </div>
                        )
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Inequality quick keypad */}
              <div className="mt-2">
                <div className="text-[10px] font-medium text-slate-500 mb-1">Chèn nhanh:</div>
                <div className="flex flex-wrap gap-1">
                  {INEQ_KEYPAD_BUTTONS.map((btn) => (
                    <button
                      key={btn.label}
                      type="button"
                      onClick={() => handleInsertIneqToken(btn.insert)}
                      className="px-2 py-0.5 rounded border border-slate-200 bg-slate-50 hover:bg-teal-50 hover:border-teal-300 text-[11px] font-mono text-slate-700 cursor-pointer"
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Feasible region vertices / empty warning */}
              {activeInequalities.length > 0 && (
                <div
                  className={`mt-2.5 rounded-lg border px-2.5 py-1.5 text-[11px] ${
                    feasiblePoly.length < 3
                      ? 'bg-amber-50 border-amber-200 text-amber-900'
                      : 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
                  }`}
                >
                  {feasiblePoly.length < 3 ? (
                    <span className="font-semibold">
                      ⚠️ Miền nghiệm rỗng (vô nghiệm trong khung nhìn hiện tại).
                    </span>
                  ) : feasibleVertices.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="font-semibold text-emerald-800">Đỉnh miền nghiệm:</span>
                      {feasibleVertices.map((v) => (
                        <span
                          key={v.label}
                          className="rounded bg-white px-1.5 py-0.5 border border-emerald-200 font-mono text-[11px] text-slate-800"
                        >
                          {v.label}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-emerald-800">
                      {shadingMode === 'sgk'
                        ? 'Miền không gạch chéo là miền nghiệm.'
                        : 'Miền tô màu là miền nghiệm.'}
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Viewport range (compact) */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
            <div className="flex items-center justify-between mb-1.5">
              <h2 className="text-[11px] font-bold uppercase tracking-wide text-slate-600 m-0">
                Khoảng trục
              </h2>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={handleSquareAspect}
                  className="px-1.5 py-0.5 rounded bg-white border border-slate-300 hover:border-teal-400 text-[10px] font-semibold text-slate-700 cursor-pointer"
                >
                  Tỉ lệ 1:1
                </button>
                <button
                  type="button"
                  onClick={handleResetRange}
                  className="px-1.5 py-0.5 rounded bg-white border border-slate-300 hover:border-teal-400 text-[10px] font-semibold text-slate-700 cursor-pointer"
                >
                  [-5; 5]
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              {(
                [
                  { key: 'xMin', label: 'x từ' },
                  { key: 'xMax', label: 'x đến' },
                  { key: 'yMin', label: 'y từ' },
                  { key: 'yMax', label: 'y đến' },
                ] as const
              ).map((field) => (
                <label key={field.key} className="flex items-center gap-1.5 text-slate-600">
                  <span className="w-8 font-medium shrink-0">{field.label}</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={vpDraft[field.key]}
                    onChange={(e) =>
                      setVpDraft((prev) => ({ ...prev, [field.key]: e.target.value }))
                    }
                    onBlur={(e) => commitViewportField(field.key, e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        commitViewportField(field.key, e.currentTarget.value);
                      }
                    }}
                    className="min-w-0 flex-1 px-1.5 py-0.5 rounded border border-slate-300 bg-white font-mono text-[11px] text-slate-900 focus:border-teal-500 outline-none"
                  />
                </label>
              ))}
            </div>
          </div>

          {/* Style options (compact) */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 flex flex-col gap-2">
            <h2 className="text-[11px] font-bold uppercase tracking-wide text-slate-600 m-0">
              Tùy chọn
            </h2>

            <div className="grid grid-cols-3 gap-1" role="group" aria-label="Kiểu lưới tọa độ">
              {(
                [
                  { key: 'solid', label: 'Lưới mờ' },
                  { key: 'dashed', label: 'Nét đứt' },
                  { key: 'none', label: 'Tắt lưới' },
                ] as const
              ).map((g) => (
                <button
                  key={g.key}
                  type="button"
                  onClick={() => setGridStyle(g.key)}
                  aria-pressed={gridStyle === g.key}
                  className={`py-1 px-1.5 rounded text-[11px] font-medium border cursor-pointer ${
                    gridStyle === g.key
                      ? 'bg-teal-600 text-white border-teal-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>

            {plotMode === 'inequalities' ? (
              <div
                className="grid grid-cols-2 gap-1"
                role="group"
                aria-label="Cách biểu diễn miền nghiệm"
              >
                {(
                  [
                    { key: 'sgk', label: 'Gạch bỏ (SGK)' },
                    { key: 'fill', label: 'Tô miền nghiệm' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => setShadingMode(m.key)}
                    aria-pressed={shadingMode === m.key}
                    className={`py-1 px-1.5 rounded text-[11px] font-medium border cursor-pointer ${
                      shadingMode === m.key
                        ? 'bg-slate-800 text-white border-slate-800'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-medium text-slate-600">Nét vẽ</span>
                <div className="flex gap-1">
                  {[
                    { value: 1.8, label: 'Mảnh' },
                    { value: 2.4, label: 'Chuẩn' },
                    { value: 3.2, label: 'Đậm' },
                  ].map((sw) => (
                    <button
                      key={sw.value}
                      type="button"
                      onClick={() => handleStrokeWidthChange(sw.value)}
                      aria-pressed={strokeWidth === sw.value}
                      className={`px-2 py-0.5 rounded border text-[11px] font-medium cursor-pointer ${
                        strokeWidth === sw.value
                          ? 'bg-slate-800 text-white border-slate-800'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {sw.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-700">
              {plotMode === 'functions' ? (
                <label className="flex items-center gap-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showAsymptotes}
                    onChange={(e) => setShowAsymptotes(e.target.checked)}
                    className="rounded border-slate-300 accent-teal-600"
                  />
                  Tiệm cận
                </label>
              ) : (
                <label className="flex items-center gap-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showVertices}
                    onChange={(e) => setShowVertices(e.target.checked)}
                    className="rounded border-slate-300 accent-teal-600"
                  />
                  Đỉnh
                </label>
              )}
              <label className="flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showTicks}
                  onChange={(e) => setShowTicks(e.target.checked)}
                  className="rounded border-slate-300 accent-teal-600"
                />
                Số trục
              </label>
              <label className="flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showLegend}
                  onChange={(e) => setShowLegend(e.target.checked)}
                  className="rounded border-slate-300 accent-teal-600"
                />
                Chú thích
              </label>
            </div>

            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              aria-label="Tiêu đề đồ thị"
              placeholder="Tiêu đề đồ thị (tùy chọn)..."
              className="px-2 py-1 rounded border border-slate-300 bg-white text-[11px] text-slate-900 focus:border-teal-500 outline-none"
            />
          </div>
        </div>

        {/* Right Graph Panel */}
        <div className="lg:col-span-8 flex flex-col gap-2">
          {/* Action toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 bg-slate-50 border border-slate-200 rounded-lg p-1.5">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleZoomByFactor(0.8)}
                title="Phóng to"
                className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                + Phóng to
              </button>
              <button
                type="button"
                onClick={() => handleZoomByFactor(1.25)}
                title="Thu nhỏ"
                className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                − Thu nhỏ
              </button>
              <button
                type="button"
                onClick={handleCenterOrigin}
                title="Đưa gốc tọa độ O vào giữa"
                className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Về gốc O
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Độ phân giải ảnh PNG"
                value={exportScale}
                onChange={(e) => setExportScale(Number(e.target.value) as ExportScale)}
                className="px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 outline-none focus:border-teal-500 cursor-pointer"
              >
                <option value={2}>1600×1200 (2×)</option>
                <option value={3}>2400×1800 (3× — Khuyên dùng)</option>
                <option value={4}>3200×2400 (4× In ấn)</option>
              </select>

              <button
                type="button"
                onClick={() => void handleDownloadPng()}
                disabled={exportBusy}
                className="px-3.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-xs disabled:opacity-60 cursor-pointer"
              >
                {exportBusy ? 'Đang xuất…' : '⬇ Tải ảnh PNG'}
              </button>

              <button
                type="button"
                onClick={handleDownloadSvg}
                className="px-3 py-1.5 rounded-lg bg-white border border-teal-300 hover:bg-teal-50 text-teal-800 text-xs font-semibold cursor-pointer"
              >
                Tải SVG
              </button>
            </div>
          </div>

          {notice && (
            <div
              role="status"
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold border ${
                notice.type === 'ok'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-red-50 text-red-700 border-red-200'
              }`}
            >
              {notice.type === 'ok' ? '✅ ' : '⚠️ '}
              {notice.text}
            </div>
          )}

          {/* Live Interactive Graph Canvas */}
          <div
            ref={boardWrapRef}
            className="relative rounded-xl border border-slate-200 bg-white shadow-inner overflow-hidden select-none"
            style={{ touchAction: 'none' }}
          >
            <svg
              ref={svgRef}
              viewBox={`0 0 ${GRAPH_WIDTH} ${GRAPH_HEIGHT}`}
              className={`block w-full h-auto ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
              role="img"
              aria-label="Đồ thị hàm số trên hệ trục tọa độ Oxy"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onPointerLeave={() => {
                if (!isDragging) setHover(null);
              }}
            >
              <defs>
                <clipPath id="live-graph-plot-clip">
                  <rect
                    x={layout.plotLeft}
                    y={layout.plotTop}
                    width={layout.plotWidth}
                    height={layout.plotHeight}
                  />
                </clipPath>
              </defs>

              <rect width={GRAPH_WIDTH} height={GRAPH_HEIGHT} fill="#ffffff" />

              {/* Faint grid */}
              {gridStyle !== 'none' && (
                <g
                  stroke={gridStyle === 'dashed' ? '#cbd5e1' : '#e2e8f0'}
                  strokeWidth={gridStyle === 'dashed' ? 0.85 : 0.8}
                  strokeDasharray={gridStyle === 'dashed' ? '4 3' : undefined}
                >
                  {layout.xTicks.map((x) => {
                    if (Math.abs(x) < 1e-10 && layout.yAxisVisible) return null;
                    const px = layout.mathToPixelX(x);
                    return (
                      <line
                        key={`gx-${x}`}
                        x1={px}
                        y1={layout.plotTop}
                        x2={px}
                        y2={layout.plotBottom}
                      />
                    );
                  })}
                  {layout.yTicks.map((y) => {
                    if (Math.abs(y) < 1e-10 && layout.xAxisVisible) return null;
                    const py = layout.mathToPixelY(y);
                    return (
                      <line
                        key={`gy-${y}`}
                        x1={layout.plotLeft}
                        y1={py}
                        x2={layout.plotRight}
                        y2={py}
                      />
                    );
                  })}
                </g>
              )}

              {/* Linear inequality regions, auto-detected asymptotes & clipped curves */}
              <g clipPath="url(#live-graph-plot-clip)">
                {plotMode === 'inequalities' && activeInequalities.length > 0 && (
                  <>
                    {shadingMode === 'sgk' ? (
                      <>
                        {feasiblePoly.length >= 3 && (
                          <polygon
                            points={feasiblePoly
                              .map(
                                (p) =>
                                  `${layout.mathToPixelX(p.x).toFixed(2)},${layout.mathToPixelY(p.y).toFixed(2)}`,
                              )
                              .join(' ')}
                            fill="rgba(16,185,129,0.08)"
                            stroke="none"
                          />
                        )}
                        {activeInequalities.map((ineq, idx) => {
                          const excludedMath = computeExcludedHalfPlanePolygon(ineq, viewport);
                          if (excludedMath.length < 3) return null;
                          const excludedPx = excludedMath.map((p) => ({
                            x: layout.mathToPixelX(p.x),
                            y: layout.mathToPixelY(p.y),
                          }));
                          const angle = HATCH_ANGLES_DEG[idx % HATCH_ANGLES_DEG.length]!;
                          const segs = generateHatchSegments(excludedPx, angle, 11);
                          if (segs.length === 0) return null;
                          const d = segs
                            .map(
                              ([a, b]) =>
                                `M${a.x.toFixed(1)} ${a.y.toFixed(1)} L${b.x.toFixed(1)} ${b.y.toFixed(1)}`,
                            )
                            .join(' ');
                          return (
                            <path
                              key={`hatch-${ineq.id}`}
                              d={d}
                              fill="none"
                              stroke={ineq.color}
                              strokeWidth={0.9}
                              opacity={0.34}
                            />
                          );
                        })}
                      </>
                    ) : (
                      feasiblePoly.length >= 3 && (
                        <polygon
                          points={feasiblePoly
                            .map(
                              (p) =>
                                `${layout.mathToPixelX(p.x).toFixed(2)},${layout.mathToPixelY(p.y).toFixed(2)}`,
                            )
                            .join(' ')}
                          fill="rgba(13,148,136,0.20)"
                          stroke="none"
                        />
                      )
                    )}
                    {activeInequalities.map((ineq) => {
                      const seg = clipBoundaryLineToViewport(ineq, viewport);
                      if (!seg) return null;
                      return (
                        <line
                          key={`bnd-${ineq.id}`}
                          x1={layout.mathToPixelX(seg[0].x)}
                          y1={layout.mathToPixelY(seg[0].y)}
                          x2={layout.mathToPixelX(seg[1].x)}
                          y2={layout.mathToPixelY(seg[1].y)}
                          stroke={ineq.color}
                          strokeWidth={2.1}
                          strokeLinecap="round"
                          strokeDasharray={ineq.strict ? '7 5' : undefined}
                        />
                      );
                    })}
                  </>
                )}
                {visibleAsymptotes.map((a) => {
                  const seg = clipAsymptoteToViewport(a, viewport);
                  if (!seg) return null;
                  return (
                    <line
                      key={`asy-${a.kind}-${a.equation}`}
                      x1={layout.mathToPixelX(seg[0].x)}
                      y1={layout.mathToPixelY(seg[0].y)}
                      x2={layout.mathToPixelX(seg[1].x)}
                      y2={layout.mathToPixelY(seg[1].y)}
                      stroke={a.color}
                      strokeWidth={1.4}
                      strokeDasharray="6 4"
                      opacity={0.85}
                    />
                  );
                })}
                {sampledCurves.map((curve) => {
                  if (!curve.visible || curve.error || curve.segments.length === 0) return null;
                  const d = segmentsToSvgPath(curve.segments, layout);
                  if (!d) return null;
                  return (
                    <path
                      key={curve.id}
                      d={d}
                      fill="none"
                      stroke={curve.color}
                      strokeWidth={curve.strokeWidth}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeDasharray={curve.lineStyle === 'dashed' ? '7 5' : undefined}
                    />
                  );
                })}
              </g>

              {/* Textbook coordinate axes & stealth arrowheads */}
              <g>
                <line
                  x1={layout.plotLeft}
                  y1={layout.xAxisY}
                  x2={oxEnd - 2}
                  y2={layout.xAxisY}
                  stroke="#111827"
                  strokeWidth={1.5}
                />
                <polygon points={stealthArrowRightPoints(oxEnd, layout.xAxisY)} fill="#111827" />

                <line
                  x1={layout.yAxisX}
                  y1={layout.plotBottom}
                  x2={layout.yAxisX}
                  y2={oyTop + 2}
                  stroke="#111827"
                  strokeWidth={1.5}
                />
                <polygon points={stealthArrowUpPoints(layout.yAxisX, oyTop)} fill="#111827" />

                {layout.xTicks.map((x) => {
                  if (Math.abs(x) < 1e-10) return null;
                  const px = layout.mathToPixelX(x);
                  if (px < layout.plotLeft + 1 || px > layout.plotRight - 1) return null;
                  const labelY =
                    layout.xAxisY + 17 > GRAPH_HEIGHT - 4 ? layout.xAxisY - 7 : layout.xAxisY + 17;
                  return (
                    <g key={`tx-${x}`}>
                      <line
                        x1={px}
                        y1={layout.xAxisY - 2.5}
                        x2={px}
                        y2={layout.xAxisY + 2.5}
                        stroke="#111827"
                        strokeWidth={1.15}
                      />
                      {showTicks && (
                        <text
                          x={px}
                          y={labelY}
                          textAnchor="middle"
                          fontFamily={FONT_MAIN}
                          fontSize={13}
                          fill="#111827"
                          stroke="#ffffff"
                          strokeWidth={3.5}
                          paintOrder="stroke"
                        >
                          {formatTickNumber(x)}
                        </text>
                      )}
                    </g>
                  );
                })}

                {layout.yTicks.map((y) => {
                  if (Math.abs(y) < 1e-10) return null;
                  const py = layout.mathToPixelY(y);
                  if (py < layout.plotTop + 1 || py > layout.plotBottom - 1) return null;
                  const onLeft = layout.yAxisX - 8 >= 24;
                  const labelX = onLeft ? layout.yAxisX - 8 : layout.yAxisX + 8;
                  return (
                    <g key={`ty-${y}`}>
                      <line
                        x1={layout.yAxisX - 2.5}
                        y1={py}
                        x2={layout.yAxisX + 2.5}
                        y2={py}
                        stroke="#111827"
                        strokeWidth={1.15}
                      />
                      {showTicks && (
                        <text
                          x={labelX}
                          y={py + 4.5}
                          textAnchor={onLeft ? 'end' : 'start'}
                          fontFamily={FONT_MAIN}
                          fontSize={13}
                          fill="#111827"
                          stroke="#ffffff"
                          strokeWidth={3.5}
                          paintOrder="stroke"
                        >
                          {formatTickNumber(y)}
                        </text>
                      )}
                    </g>
                  );
                })}

                {showO && (
                  <text
                    x={layout.originX - 7}
                    y={layout.originY + 17}
                    textAnchor="end"
                    fontFamily={FONT_MATH}
                    fontStyle="italic"
                    fontSize={16}
                    fill="#111827"
                    stroke="#ffffff"
                    strokeWidth={3.5}
                    paintOrder="stroke"
                  >
                    O
                  </text>
                )}

                <text
                  x={oxEnd + 3}
                  y={layout.xAxisY + 18 > GRAPH_HEIGHT - 4 ? layout.xAxisY - 8 : layout.xAxisY + 18}
                  textAnchor="start"
                  fontFamily={FONT_MATH}
                  fontStyle="italic"
                  fontSize={18}
                  fill="#111827"
                  stroke="#ffffff"
                  strokeWidth={3.5}
                  paintOrder="stroke"
                >
                  x
                </text>

                <text
                  x={layout.yAxisX - 9 >= 14 ? layout.yAxisX - 9 : layout.yAxisX + 10}
                  y={oyTop + 6}
                  textAnchor={layout.yAxisX - 9 >= 14 ? 'end' : 'start'}
                  fontFamily={FONT_MATH}
                  fontStyle="italic"
                  fontSize={18}
                  fill="#111827"
                  stroke="#ffffff"
                  strokeWidth={3.5}
                  paintOrder="stroke"
                >
                  y
                </text>
              </g>

              {/* Feasible vertices dots & labels */}
              {plotMode === 'inequalities' && showVertices && feasibleVertices.length > 0 && (
                <g>
                  {feasibleVertices.map((v) => {
                    const vx = layout.mathToPixelX(v.x);
                    const vy = layout.mathToPixelY(v.y);
                    const labelX = vx + 8 > layout.plotRight - 48 ? vx - 8 : vx + 8;
                    const anchor = vx + 8 > layout.plotRight - 48 ? 'end' : 'start';
                    const labelY = vy - 8 < layout.plotTop + 14 ? vy + 16 : vy - 8;
                    return (
                      <g key={`vtx-${v.label}`}>
                        <circle
                          cx={vx}
                          cy={vy}
                          r={4.2}
                          fill={v.closed ? '#0f766e' : '#ffffff'}
                          stroke="#0f766e"
                          strokeWidth={1.8}
                        />
                        <text
                          x={labelX}
                          y={labelY}
                          textAnchor={anchor}
                          fontFamily={FONT_MAIN}
                          fontSize={12}
                          fontWeight={600}
                          fill="#0f766e"
                          stroke="#ffffff"
                          strokeWidth={3.5}
                          paintOrder="stroke"
                        >
                          {v.label}
                        </text>
                      </g>
                    );
                  })}
                </g>
              )}

              {/* Title */}
              {title.trim() && (
                <text
                  x={GRAPH_WIDTH / 2}
                  y={24}
                  textAnchor="middle"
                  fontFamily={FONT_MAIN}
                  fontWeight={600}
                  fontSize={17}
                  fill="#0f172a"
                >
                  {title.trim()}
                </text>
              )}

              {/* Legend box */}
              {legendMetrics && (
                <g>
                  <rect
                    x={legendMetrics.boxX}
                    y={legendMetrics.boxY}
                    width={legendMetrics.boxW}
                    height={legendMetrics.boxH}
                    rx={6}
                    ry={6}
                    fill="rgba(255,255,255,0.92)"
                    stroke="#cbd5e1"
                    strokeWidth={1}
                  />
                  {legendMetrics.rows.map((row, idx) => {
                    const cy = legendMetrics.boxY + 17 + idx * legendMetrics.rowH;
                    return (
                      <g key={row.key}>
                        <line
                          x1={legendMetrics.boxX + 10}
                          y1={cy}
                          x2={legendMetrics.boxX + 32}
                          y2={cy}
                          stroke={row.color}
                          strokeWidth={row.strokeWidth}
                          strokeLinecap="round"
                          strokeDasharray={row.dashed ? '5 3' : undefined}
                          opacity={row.isAsymptote ? 0.88 : undefined}
                        />
                        <text
                          x={legendMetrics.boxX + 40}
                          y={cy + 4.5}
                          fontFamily={FONT_MAIN}
                          fontSize={13}
                          fill={row.isAsymptote ? '#334155' : '#0f172a'}
                        >
                          {row.label}
                        </text>
                      </g>
                    );
                  })}
                </g>
              )}

              {/* Interactive Hover Overlay (excluded from exported PNG/SVG) */}
              {hover && !isDragging && (
                <g pointerEvents="none">
                  <line
                    x1={hover.px}
                    y1={layout.plotTop}
                    x2={hover.px}
                    y2={layout.plotBottom}
                    stroke="rgba(15, 23, 42, 0.25)"
                    strokeWidth={1}
                    strokeDasharray="3 3"
                  />
                  <line
                    x1={layout.plotLeft}
                    y1={hover.snapped ? hover.snapped.py : hover.py}
                    x2={layout.plotRight}
                    y2={hover.snapped ? hover.snapped.py : hover.py}
                    stroke="rgba(15, 23, 42, 0.25)"
                    strokeWidth={1}
                    strokeDasharray="3 3"
                  />
                  {hover.snapped && (
                    <circle
                      cx={hover.snapped.px}
                      cy={hover.snapped.py}
                      r={5}
                      fill={hover.snapped.color}
                      stroke="#ffffff"
                      strokeWidth={2}
                    />
                  )}
                </g>
              )}
            </svg>

            {/* Coordinate readout pill */}
            {hover && !isDragging && (
              <div
                className="pointer-events-none absolute bottom-2 left-2 rounded-lg bg-slate-900/85 px-2.5 py-1 text-xs font-mono text-white shadow"
                aria-hidden="true"
              >
                {hover.snapped ? (
                  <span>
                    <span
                      className="inline-block w-2 h-2 rounded-full mr-1.5 align-middle"
                      style={{ backgroundColor: hover.snapped.color }}
                    />
                    ({hover.snapped.x.toFixed(2)}; {hover.snapped.y.toFixed(2)})
                  </span>
                ) : (
                  <span>
                    ({hover.mathX.toFixed(2)}; {hover.mathY.toFixed(2)})
                  </span>
                )}
              </div>
            )}
          </div>

          <p className="text-[11px] text-slate-500 m-0 leading-snug">
            {plotMode === 'functions' ? (
              <>
                <strong>Chỉ dẫn:</strong> Kéo chuột để di chuyển, cuộn chuột để phóng to/thu nhỏ. Hỗ
                trợ: <code>x^3 - 3x^2 + 1</code>, <code>(2x-1)/(x-1)</code>, <code>|x-2|</code>,{' '}
                <code>sqrt(x)</code>, <code>sin(x)</code>, <code>log_2(x)</code>, <code>2^x</code>,{' '}
                <code>
                  \frac{'{1}'}
                  {'{x}'}
                </code>
                .
              </>
            ) : (
              <>
                <strong>Chỉ dẫn:</strong> Nhập bất phương trình bậc nhất 2 ẩn dạng{' '}
                <code>2x + y &lt;= 4</code>, <code>x &gt;= 0</code>, <code>y &gt; -x + 2</code> (dấu{' '}
                <code>≤, ≥</code> bờ nét liền; <code>&lt;, &gt;</code> bờ nét đứt). Chế độ SGK gạch
                bỏ phần không thuộc miền nghiệm.
              </>
            )}
          </p>
        </div>
      </div>
    </section>
  );
}
