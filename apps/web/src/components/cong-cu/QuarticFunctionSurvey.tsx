import { useMemo, useRef, useState } from 'react';
import 'katex/dist/katex.min.css';
import {
  AlertCircle,
  ArrowLeft,
  Download,
  Printer,
  RotateCcw,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  FONT_MAIN,
  FONT_MATH,
  GRAPH_H,
  GRAPH_W,
  MathTex,
  PAD_BOTTOM,
  PAD_LEFT,
  PAD_RIGHT,
  PAD_TOP,
  RichMathLine,
  arrowPolygon,
  buildTicks,
  computeNiceStep,
  stealthRight,
  stealthUp,
} from './CubicFunctionSurvey';
import {
  formatViDecimal,
  fracToInputString,
  isZeroF,
  parseFrac,
  type CubicViewport,
} from '../../lib/cong-cu/cubicSurvey';
import {
  QUARTIC_PRESETS,
  analyzeQuarticFunction,
  parseQuarticExpression,
  quarticCoeffsToPlain,
  sampleQuarticCurve,
  type QuarticCoefficients,
  type QuarticPreset,
  type QuarticSurveyResult,
} from '../../lib/cong-cu/quarticSurvey';

const INITIAL_PRESET = QUARTIC_PRESETS[0]!;

// ---------------------------------------------------------------------------
// Bảng biến thiên
// ---------------------------------------------------------------------------

type Level = 'top' | 'mid' | 'bottom';
const LEVEL_Y: Record<Level, number> = { top: 20, mid: 56, bottom: 92 };

interface BbtNode {
  xLatex: string;
  yLatex: string;
  level: Level;
  tone: 'inf' | 'max' | 'min';
}

function buildBbt(survey: QuarticSurveyResult): {
  nodes: BbtNode[];
  signs: string[];
  xs: number[];
} {
  const aPos = survey.signA === 'positive';
  const infLevel: Level = aPos ? 'top' : 'bottom';
  const infTex = aPos ? '+\\infty' : '-\\infty';
  const nodes: BbtNode[] = [{ xLatex: '-\\infty', yLatex: infTex, level: infLevel, tone: 'inf' }];
  for (const e of survey.extrema) {
    const level: Level = e.kind === 'CT' ? (aPos ? 'bottom' : 'mid') : aPos ? 'mid' : 'top';
    nodes.push({
      xLatex: e.xLatex,
      yLatex: e.yLatex,
      level,
      tone: e.kind === 'CD' ? 'max' : 'min',
    });
  }
  nodes.push({ xLatex: '+\\infty', yLatex: infTex, level: infLevel, tone: 'inf' });

  const signs: string[] = [];
  let sign = aPos ? '−' : '+';
  for (let i = 0; i < nodes.length - 1; i += 1) {
    signs.push(sign);
    sign = sign === '+' ? '−' : '+';
  }
  const xs = nodes.length === 5 ? [7, 27, 50, 73, 93] : [8, 50, 92];
  return { nodes, signs, xs };
}

function shortenSegment(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  pad: number,
): { x1: number; y1: number; x2: number; y2: number } {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  return {
    x1: x1 + ux * pad,
    y1: y1 + uy * pad,
    x2: x2 - ux * pad,
    y2: y2 - uy * pad,
  };
}

function QuarticVariationTable({ survey }: { survey: QuarticSurveyResult }) {
  const { nodes, signs, xs } = buildBbt(survey);
  const toPx = (pct: number) => (pct / 100) * 560;

  const segments = nodes.slice(0, -1).map((n, i) => {
    const m = nodes[i + 1]!;
    return shortenSegment(toPx(xs[i]!), LEVEL_Y[n.level], toPx(xs[i + 1]!), LEVEL_Y[m.level], 24);
  });

  const toneClass = (tone: BbtNode['tone']) =>
    tone === 'max'
      ? 'font-semibold text-red-700'
      : tone === 'min'
        ? 'font-semibold text-emerald-700'
        : '';

  return (
    <div className="cubic-print-block overflow-x-auto">
      <div className="min-w-[480px] max-w-[680px] mx-auto border-[1.5px] border-slate-800 rounded-sm bg-white text-slate-900">
        <div className="grid grid-cols-[56px_1fr] border-b border-slate-800">
          <div className="flex items-center justify-center border-r border-slate-800 py-2 font-bold">
            <MathTex tex="x" />
          </div>
          <div className="relative h-10 text-sm">
            {nodes.map((n, i) => (
              <span
                key={i}
                className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${xs[i]}%` }}
              >
                <MathTex tex={n.xLatex} />
              </span>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-[56px_1fr] border-b border-slate-800">
          <div className="flex items-center justify-center border-r border-slate-800 py-2 font-bold">
            <MathTex tex="y'" />
          </div>
          <div className="relative h-10 text-base font-medium">
            {nodes.slice(1, -1).map((_, i) => (
              <span
                key={`z-${i}`}
                className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 text-sm"
                style={{ left: `${xs[i + 1]}%` }}
              >
                <MathTex tex="0" />
              </span>
            ))}
            {signs.map((s, i) => (
              <span
                key={`s-${i}`}
                className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${(xs[i]! + xs[i + 1]!) / 2}%` }}
              >
                {s}
              </span>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-[56px_1fr]">
          <div className="flex items-center justify-center border-r border-slate-800 font-bold">
            <MathTex tex="y" />
          </div>
          <div className="relative w-full" style={{ aspectRatio: '560 / 112' }}>
            <svg
              viewBox="0 0 560 112"
              className="absolute inset-0 w-full h-full pointer-events-none"
              aria-hidden="true"
            >
              {segments.map((seg, i) => (
                <g key={i}>
                  <line
                    x1={seg.x1}
                    y1={seg.y1}
                    x2={seg.x2}
                    y2={seg.y2}
                    stroke="#1e293b"
                    strokeWidth="1.5"
                  />
                  <polygon
                    points={arrowPolygon(seg.x1, seg.y1, seg.x2, seg.y2, 8.5, 3.8)}
                    fill="#1e293b"
                  />
                </g>
              ))}
            </svg>
            {nodes.map((n, i) => (
              <div
                key={i}
                className={`absolute -translate-x-1/2 -translate-y-1/2 text-sm leading-none bg-white/90 px-1 rounded ${toneClass(n.tone)}`}
                style={{
                  left: `${xs[i]}%`,
                  top: `${(LEVEL_Y[n.level] / 112) * 100}%`,
                }}
              >
                <MathTex tex={n.yLatex} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Đồ thị
// ---------------------------------------------------------------------------

function QuarticGraphSvg({
  survey,
  viewport,
  onZoom,
  onReset,
}: {
  survey: QuarticSurveyResult;
  viewport: CubicViewport;
  onZoom: (factor: number) => void;
  onReset: () => void;
}) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const plotW = GRAPH_W - PAD_LEFT - PAD_RIGHT;
  const plotH = GRAPH_H - PAD_TOP - PAD_BOTTOM;

  const toPx = (x: number) =>
    PAD_LEFT + ((x - viewport.xMin) / (viewport.xMax - viewport.xMin)) * plotW;
  const toPy = (y: number) =>
    PAD_TOP + ((viewport.yMax - y) / (viewport.yMax - viewport.yMin)) * plotH;

  const xTicks = buildTicks(
    viewport.xMin,
    viewport.xMax,
    computeNiceStep(viewport.xMax - viewport.xMin),
  );
  const yTicks = buildTicks(
    viewport.yMin,
    viewport.yMax,
    computeNiceStep(viewport.yMax - viewport.yMin),
  );

  const xAxisVisible = viewport.yMin <= 0 && viewport.yMax >= 0;
  const yAxisVisible = viewport.xMin <= 0 && viewport.xMax >= 0;
  const xAxisY = xAxisVisible ? toPy(0) : viewport.yMin > 0 ? PAD_TOP + plotH : PAD_TOP;
  const yAxisX = yAxisVisible ? toPx(0) : viewport.xMin > 0 ? PAD_LEFT : PAD_LEFT + plotW;

  const curvePath = useMemo(() => {
    const pts = sampleQuarticCurve(survey.coeffs, viewport, 480);
    return pts
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${toPx(p.x).toFixed(2)},${toPy(p.y).toFixed(2)}`)
      .join(' ');
  }, [survey.coeffs, viewport]);

  const inView = (x: number, y: number) =>
    x >= viewport.xMin - 1e-6 &&
    x <= viewport.xMax + 1e-6 &&
    y >= viewport.yMin - 1e-6 &&
    y <= viewport.yMax + 1e-6;

  const markers = survey.extrema
    .filter((e) => inView(e.xNumeric, e.yNumeric))
    .map((e) => {
      const isMax = e.kind === 'CD';
      const side = e.xNumeric < -1e-9 ? -1 : e.xNumeric > 1e-9 ? 1 : 0;
      return {
        key: `${e.kind}-${e.xNumeric}`,
        x: e.xNumeric,
        y: e.yNumeric,
        color: isMax ? '#dc2626' : '#059669',
        label: `${isMax ? 'CĐ' : 'CT'}(${formatViDecimal(e.xNumeric)}; ${formatViDecimal(e.yNumeric)})`,
        dx: side * 8,
        dy: isMax ? -11 : 18,
        anchor: (side < 0 ? 'end' : side > 0 ? 'start' : 'middle') as 'end' | 'start' | 'middle',
      };
    });

  const handleDownloadSvg = () => {
    const el = svgRef.current;
    if (!el) return;
    let markup = new XMLSerializer().serializeToString(el);
    if (!markup.includes('xmlns=')) {
      markup = markup.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
    }
    const blob = new Blob([markup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'do-thi-ham-trung-phuong.svg';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const btn =
    'inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer';

  return (
    <div className="cubic-print-block flex flex-col items-center gap-2">
      <div className="cubic-no-print flex flex-wrap items-center justify-end gap-1.5 w-full max-w-[640px]">
        <button type="button" onClick={() => onZoom(0.8)} className={btn}>
          <ZoomIn className="w-3.5 h-3.5" />
          Phóng to
        </button>
        <button type="button" onClick={() => onZoom(1.25)} className={btn}>
          <ZoomOut className="w-3.5 h-3.5" />
          Thu nhỏ
        </button>
        <button type="button" onClick={onReset} className={btn}>
          <RotateCcw className="w-3.5 h-3.5" />
          Đặt lại
        </button>
        <button
          type="button"
          onClick={handleDownloadSvg}
          className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-1 text-xs font-medium text-blue-800 hover:bg-blue-100 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          SVG
        </button>
      </div>

      <div className="w-full max-w-[640px] rounded-xl border border-slate-200 bg-white p-2 shadow-xs">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${GRAPH_W} ${GRAPH_H}`}
          className="w-full h-auto block select-none"
          role="img"
          aria-label="Đồ thị hàm số trùng phương"
        >
          <defs>
            <clipPath id="quartic-plot-clip">
              <rect x={PAD_LEFT} y={PAD_TOP} width={plotW} height={plotH} />
            </clipPath>
          </defs>
          <rect x="0" y="0" width={GRAPH_W} height={GRAPH_H} fill="#ffffff" />

          <g stroke="#e2e8f0" strokeWidth="1">
            {xTicks.map((t) => (
              <line key={`gx-${t}`} x1={toPx(t)} y1={PAD_TOP} x2={toPx(t)} y2={PAD_TOP + plotH} />
            ))}
            {yTicks.map((t) => (
              <line key={`gy-${t}`} x1={PAD_LEFT} y1={toPy(t)} x2={PAD_LEFT + plotW} y2={toPy(t)} />
            ))}
          </g>
          <rect
            x={PAD_LEFT}
            y={PAD_TOP}
            width={plotW}
            height={plotH}
            fill="none"
            stroke="#cbd5e1"
          />

          <line
            x1={PAD_LEFT - 10}
            y1={xAxisY}
            x2={PAD_LEFT + plotW + 16}
            y2={xAxisY}
            stroke="#0f172a"
            strokeWidth="1.5"
          />
          <polygon points={stealthRight(PAD_LEFT + plotW + 18, xAxisY)} fill="#0f172a" />
          <text
            x={PAD_LEFT + plotW + 21}
            y={xAxisY + 4}
            fontSize="15"
            fontStyle="italic"
            fontFamily={FONT_MATH}
          >
            x
          </text>
          <line
            x1={yAxisX}
            y1={PAD_TOP + plotH + 10}
            x2={yAxisX}
            y2={PAD_TOP - 16}
            stroke="#0f172a"
            strokeWidth="1.5"
          />
          <polygon points={stealthUp(yAxisX, PAD_TOP - 18)} fill="#0f172a" />
          <text
            x={yAxisX - 14}
            y={PAD_TOP - 14}
            fontSize="15"
            fontStyle="italic"
            fontFamily={FONT_MATH}
          >
            y
          </text>

          <g fill="#334155" fontSize="11.5" fontFamily={FONT_MAIN}>
            {xTicks.map((t) => {
              if (Math.abs(t) < 1e-6 && yAxisVisible) return null;
              const px = toPx(t);
              if (px < PAD_LEFT + 6 || px > PAD_LEFT + plotW - 6) return null;
              return (
                <g key={`tx-${t}`}>
                  <line
                    x1={px}
                    y1={xAxisY - 3}
                    x2={px}
                    y2={xAxisY + 3}
                    stroke="#0f172a"
                    strokeWidth="1.1"
                  />
                  <text x={px} y={xAxisY + 15} textAnchor="middle">
                    {formatViDecimal(t, 2)}
                  </text>
                </g>
              );
            })}
            {yTicks.map((t) => {
              if (Math.abs(t) < 1e-6 && xAxisVisible) return null;
              const py = toPy(t);
              if (py < PAD_TOP + 6 || py > PAD_TOP + plotH - 6) return null;
              return (
                <g key={`ty-${t}`}>
                  <line
                    x1={yAxisX - 3}
                    y1={py}
                    x2={yAxisX + 3}
                    y2={py}
                    stroke="#0f172a"
                    strokeWidth="1.1"
                  />
                  <text x={yAxisX - 7} y={py + 4} textAnchor="end">
                    {formatViDecimal(t, 2)}
                  </text>
                </g>
              );
            })}
            {xAxisVisible && yAxisVisible && (
              <text x={yAxisX - 7} y={xAxisY + 15} textAnchor="end" fontSize="12" fill="#0f172a">
                O
              </text>
            )}
          </g>

          <g
            clipPath="url(#quartic-plot-clip)"
            stroke="#64748b"
            strokeWidth="1.1"
            strokeDasharray="4 3"
          >
            {markers.map((m) => (
              <g key={`proj-${m.key}`}>
                {xAxisVisible && Math.abs(m.y) > 1e-4 && (
                  <line x1={toPx(m.x)} y1={toPy(m.y)} x2={toPx(m.x)} y2={xAxisY} />
                )}
                {yAxisVisible && Math.abs(m.x) > 1e-4 && (
                  <line x1={toPx(m.x)} y1={toPy(m.y)} x2={yAxisX} y2={toPy(m.y)} />
                )}
              </g>
            ))}
          </g>

          <g clipPath="url(#quartic-plot-clip)">
            <path
              d={curvePath}
              fill="none"
              stroke="#1d4ed8"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>

          {xAxisVisible &&
            survey.xIntercepts
              .filter((r) => inView(r.xNumeric, 0))
              .map((r, i) => (
                <circle
                  key={`root-${i}`}
                  cx={toPx(r.xNumeric)}
                  cy={toPy(0)}
                  r="3.6"
                  fill="#ffffff"
                  stroke="#334155"
                  strokeWidth="1.6"
                />
              ))}

          <g fontFamily={FONT_MAIN} fontSize="11.5" fontWeight="600">
            {markers.map((m) => {
              const px = toPx(m.x);
              const py = toPy(m.y);
              const lx = Math.min(Math.max(px + m.dx, PAD_LEFT + 6), PAD_LEFT + plotW - 6);
              const ly = Math.min(Math.max(py + m.dy, PAD_TOP + 12), PAD_TOP + plotH - 6);
              return (
                <g key={`pt-${m.key}`}>
                  <circle
                    cx={px}
                    cy={py}
                    r="4.2"
                    fill={m.color}
                    stroke="#ffffff"
                    strokeWidth="1.5"
                  />
                  <text
                    x={lx}
                    y={ly}
                    textAnchor={m.anchor}
                    fill={m.color}
                    stroke="#ffffff"
                    strokeWidth="3"
                    paintOrder="stroke"
                  >
                    {m.label}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Component chính
// ---------------------------------------------------------------------------

function buildCoeffs(
  aS: string,
  bS: string,
  cS: string,
): { ok: true; coeffs: QuarticCoefficients } | { ok: false; error: string } {
  const a = parseFrac(aS);
  const b = parseFrac(bS);
  const c = parseFrac(cS);
  if (!a) return { ok: false, error: 'Hệ số a không hợp lệ (ví dụ: 1, -2, 1/4).' };
  if (isZeroF(a)) return { ok: false, error: 'Hệ số a phải khác 0 để là hàm trùng phương.' };
  if (!b) return { ok: false, error: 'Hệ số b không hợp lệ.' };
  if (!c) return { ok: false, error: 'Hệ số c không hợp lệ.' };
  return { ok: true, coeffs: { a, b, c } };
}

export default function QuarticFunctionSurvey() {
  const [exprInput, setExprInput] = useState(INITIAL_PRESET.expression);
  const [coeffInputs, setCoeffInputs] = useState(INITIAL_PRESET.coeffs);
  const [activePresetId, setActivePresetId] = useState(INITIAL_PRESET.id);
  const [inputError, setInputError] = useState<string | null>(null);
  const [coeffs, setCoeffs] = useState<QuarticCoefficients>(() => {
    const parsed = parseQuarticExpression(INITIAL_PRESET.expression);
    if (!parsed.ok) throw new Error(parsed.error);
    return parsed.coeffs;
  });
  const [customViewport, setCustomViewport] = useState<CubicViewport | null>(null);

  const survey = useMemo(() => analyzeQuarticFunction(coeffs), [coeffs]);
  const activeViewport = customViewport ?? survey.defaultViewport;
  const three = survey.caseType === 'three_extrema';

  const applyPreset = (preset: QuarticPreset) => {
    const parsed = parseQuarticExpression(preset.expression);
    if (!parsed.ok) return;
    setActivePresetId(preset.id);
    setExprInput(preset.expression);
    setCoeffInputs(preset.coeffs);
    setCoeffs(parsed.coeffs);
    setInputError(null);
    setCustomViewport(null);
  };

  const handleSubmit = (e?: { preventDefault: () => void }) => {
    e?.preventDefault();
    const parsed = parseQuarticExpression(exprInput);
    if (!parsed.ok) {
      setInputError(parsed.error);
      return;
    }
    setActivePresetId('');
    setInputError(null);
    setCoeffs(parsed.coeffs);
    setCoeffInputs({
      a: fracToInputString(parsed.coeffs.a),
      b: fracToInputString(parsed.coeffs.b),
      c: fracToInputString(parsed.coeffs.c),
    });
    setCustomViewport(null);
  };

  const handleCoeffChange = (key: 'a' | 'b' | 'c', value: string) => {
    const next = { ...coeffInputs, [key]: value };
    setCoeffInputs(next);
    setActivePresetId('');
    const built = buildCoeffs(next.a, next.b, next.c);
    if (!built.ok) {
      setInputError(built.error);
      return;
    }
    setInputError(null);
    setCoeffs(built.coeffs);
    setExprInput(quarticCoeffsToPlain(built.coeffs));
    setCustomViewport(null);
  };

  const handleZoom = (factor: number) => {
    const vp = customViewport ?? survey.defaultViewport;
    const cx = 0.5 * (vp.xMin + vp.xMax);
    const cy = 0.5 * (vp.yMin + vp.yMax);
    const halfW = Math.min(Math.max(0.5 * (vp.xMax - vp.xMin) * factor, 1.5), 100);
    const halfH = Math.min(Math.max(0.5 * (vp.yMax - vp.yMin) * factor, 1.5), 200);
    setCustomViewport({ xMin: cx - halfW, xMax: cx + halfW, yMin: cy - halfH, yMax: cy + halfH });
  };

  const joinIntervals = (list: readonly string[]) =>
    list.map((iv, i) => (
      <span key={iv}>
        {i > 0 && ' và '}
        <MathTex tex={iv} />
      </span>
    ));

  return (
    <div className="flex flex-col gap-5 pb-8">
      <section className="cubic-no-print rounded-2xl border border-lime-200 bg-white text-slate-900 shadow-sm overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-lime-100 bg-gradient-to-r from-lime-50 to-emerald-50/70 px-5 py-3.5">
          <div>
            <a
              href="/cong-cu/"
              className="inline-flex items-center gap-1 text-xs font-semibold text-lime-800 hover:underline mb-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Quay lại Công cụ
            </a>
            <h1 className="m-0 text-lg sm:text-xl font-extrabold text-slate-900">
              🌊 Khảo sát hàm số trùng phương (Toán 12)
            </h1>
            <p className="m-0 mt-0.5 text-xs sm:text-sm text-slate-600">
              Nhập hàm <MathTex tex="y = ax^4 + bx^2 + c" /> (<MathTex tex="a \neq 0" />) để khảo
              sát từng bước chuẩn SGK, lập bảng biến thiên, vẽ đồ thị, nhận xét và in PDF.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-lime-100 px-3 py-1 text-xs font-bold text-lime-900">
            <Sparkles className="w-3.5 h-3.5" />
            Chuẩn SGK 12
          </span>
        </div>

        <div className="p-4 sm:p-5 flex flex-col gap-4">
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <label htmlFor="quartic-expr-input" className="sr-only">
                Nhập biểu thức hàm số trùng phương
              </label>
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-serif italic text-slate-500 text-sm">
                y =
              </span>
              <input
                id="quartic-expr-input"
                type="text"
                value={exprInput}
                onChange={(e) => {
                  setExprInput(e.target.value);
                  if (inputError) setInputError(null);
                }}
                placeholder="x^4 - 2x^2 - 3 hoặc 1/4 x^4 - 2x^2 + 3"
                className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3 py-2.5 text-sm font-mono text-slate-900 outline-none focus:border-lime-600 focus:ring-2 focus:ring-lime-200"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-lime-700 px-5 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-lime-800 transition-colors cursor-pointer shrink-0"
            >
              Khảo sát
            </button>
          </form>

          <div className="grid grid-cols-3 gap-2.5">
            {(['a', 'b', 'c'] as const).map((key) => (
              <label
                key={key}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm"
              >
                <span className="font-serif italic font-bold text-slate-700 w-6">{key} =</span>
                <input
                  type="text"
                  value={coeffInputs[key]}
                  onChange={(e) => handleCoeffChange(key, e.target.value)}
                  aria-label={`Hệ số ${key}`}
                  className="w-full bg-transparent font-mono text-sm text-slate-900 outline-none"
                  placeholder={key === 'a' ? '≠ 0' : '0'}
                />
              </label>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500">Ví dụ SGK:</span>
            {QUARTIC_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                title={preset.hint}
                aria-pressed={activePresetId === preset.id}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  activePresetId === preset.id
                    ? 'border-lime-600 bg-lime-100 text-lime-950'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-lime-300 hover:bg-lime-50'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {inputError ? (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{inputError}</span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 px-3.5 py-2 text-sm text-slate-700 border border-slate-100">
              <span className="text-xs font-semibold text-slate-500">Hàm số đang khảo sát:</span>
              <MathTex tex={`y = ${survey.formulaLatex}`} className="text-base text-slate-900" />
            </div>
          )}
        </div>
      </section>

      <article className="cubic-print-sheet rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm p-5 sm:p-8 flex flex-col gap-6">
        <div className="hidden print:flex items-center justify-between border-b border-slate-300 pb-2 text-xs text-slate-500">
          <span className="font-bold text-slate-700">TOAN1.COM — Toán 12</span>
          <span>Khảo sát sự biến thiên và vẽ đồ thị hàm số trùng phương</span>
        </div>

        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
          <div className="flex flex-col gap-1">
            <h2 className="m-0 text-lg sm:text-xl font-extrabold text-slate-900">
              Bài giải: Khảo sát sự biến thiên và vẽ đồ thị hàm số
            </h2>
            <div className="text-lg sm:text-xl text-blue-900 mt-1">
              <MathTex tex={`y = ${survey.formulaLatex}`} />
            </div>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="cubic-no-print inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 hover:border-slate-400 transition-colors cursor-pointer"
            title="In bài giải hoặc xuất PDF khổ A4"
          >
            <Printer className="w-3.5 h-3.5" />
            In PDF
          </button>
        </header>

        <section className="flex flex-col gap-1.5">
          <h3 className="m-0 text-base font-bold text-slate-900">1. Tập xác định</h3>
          <p className="m-0 pl-4 text-[15px] leading-relaxed">
            <MathTex tex="D = \mathbb{R}" />.
          </p>
        </section>

        <section className="flex flex-col gap-3">
          <h3 className="m-0 text-base font-bold text-slate-900">2. Sự biến thiên</h3>
          <div className="pl-4 flex flex-col gap-2.5 text-[15px] leading-relaxed">
            <div>
              <p className="m-0 font-semibold text-slate-800">a) Đạo hàm và chiều biến thiên:</p>
              <p className="m-0 mt-1">
                Ta có{' '}
                <MathTex
                  tex={`y' = ${survey.derivativeLatex} = ${survey.derivativeFactoredLatex}`}
                />
                .
              </p>
              {three ? (
                <p className="m-0 mt-1">
                  Vì <MathTex tex="ab < 0" /> nên <MathTex tex="y' = 0" /> có 3 nghiệm phân biệt{' '}
                  <MathTex tex={`x = -${survey.sideXLatex},\\ x = 0,\\ x = ${survey.sideXLatex}`} />
                  .
                </p>
              ) : (
                <p className="m-0 mt-1">
                  Vì <MathTex tex="ab \ge 0" /> nên <MathTex tex="y' = 0" /> chỉ có đúng một nghiệm{' '}
                  <MathTex tex="x = 0" />.
                </p>
              )}
              <ul className="m-0 mt-1.5 pl-5 list-disc space-y-1">
                <li>
                  Hàm số <strong>đồng biến</strong> trên {joinIntervals(survey.increasingIntervals)}
                  .
                </li>
                <li>
                  Hàm số <strong>nghịch biến</strong> trên{' '}
                  {joinIntervals(survey.decreasingIntervals)}.
                </li>
              </ul>
            </div>

            <div>
              <p className="m-0 font-semibold text-slate-800">b) Cực trị:</p>
              <ul className="m-0 mt-1 pl-5 list-disc space-y-1">
                {survey.extrema.map((e) => (
                  <li key={`${e.kind}-${e.xNumeric}`}>
                    Hàm số đạt <strong>{e.kind === 'CD' ? 'cực đại' : 'cực tiểu'}</strong> tại{' '}
                    <MathTex tex={`x = ${e.xLatex}`} />, giá trị{' '}
                    {e.kind === 'CD' ? 'cực đại' : 'cực tiểu'}{' '}
                    <MathTex tex={`y_{\\text{${e.kind === 'CD' ? 'CĐ' : 'CT'}}} = ${e.yLatex}`} />.
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="m-0 font-semibold text-slate-800">c) Giới hạn tại vô cực:</p>
              <p className="m-0 mt-1">
                <MathTex
                  tex={`\\lim_{x \\to -\\infty} y = ${survey.limitLatex}, \\qquad \\lim_{x \\to +\\infty} y = ${survey.limitLatex}`}
                />
                . Đồ thị hàm số đa thức <strong>không có đường tiệm cận</strong>.
              </p>
            </div>

            <div className="pt-1">
              <p className="m-0 mb-2 font-semibold text-slate-800">d) Bảng biến thiên:</p>
              <QuarticVariationTable survey={survey} />
            </div>
          </div>
        </section>

        <section className="flex flex-col gap-3">
          <h3 className="m-0 text-base font-bold text-slate-900">3. Đồ thị</h3>
          <div className="pl-4 flex flex-col gap-3 text-[15px] leading-relaxed">
            <div>
              <p className="m-0 font-semibold text-slate-800">a) Giao điểm với các trục tọa độ:</p>
              <ul className="m-0 mt-1 pl-5 list-disc space-y-1">
                <li>
                  Với trục tung <MathTex tex="Oy" />: cho <MathTex tex="x = 0" /> suy ra{' '}
                  <MathTex tex={`y = ${survey.yIntercept.yLatex}`} />, điểm{' '}
                  <MathTex tex={`\\left(0; ${survey.yIntercept.yLatex}\\right)`} />.
                </li>
                <li>
                  Với trục hoành <MathTex tex="Ox" />: cho <MathTex tex="y = 0" />, đặt{' '}
                  <MathTex tex="t = x^2 \ (t \ge 0)" /> được phương trình bậc hai theo{' '}
                  <MathTex tex="t" />, có{' '}
                  <MathTex tex={`\\Delta = b^2 - 4ac = ${survey.deltaLatex}`} />
                  {survey.xIntercepts.length === 0 ? (
                    <>
                      {' '}
                      và không có nghiệm <MathTex tex="t \ge 0" /> nào, nên đồ thị{' '}
                      <strong>không cắt</strong> trục <MathTex tex="Ox" />.
                    </>
                  ) : (
                    <>
                      {' '}
                      suy ra{' '}
                      {survey.xIntercepts.map((r, i) => (
                        <span key={i}>
                          {i > 0 && '; '}
                          <MathTex tex={`x = ${r.xLatex}`} />
                          {r.multiplicity === 2 && (
                            <span className="text-xs text-slate-500"> (nghiệm kép)</span>
                          )}
                          {r.multiplicity === 4 && (
                            <span className="text-xs text-slate-500"> (nghiệm bội 4)</span>
                          )}
                        </span>
                      ))}
                      .
                    </>
                  )}
                </li>
              </ul>
            </div>

            <div>
              <p className="m-0 font-semibold text-slate-800">b) Tính đối xứng:</p>
              <p className="m-0 mt-1">
                Hàm số <MathTex tex="y = f(x)" /> là hàm số <strong>chẵn</strong> vì{' '}
                <MathTex tex="f(-x) = f(x)" /> nên đồ thị nhận trục tung <MathTex tex="Oy" /> làm
                trục đối xứng.
              </p>
            </div>

            <div className="cubic-print-block">
              <p className="m-0 mb-2 font-semibold text-slate-800">
                c) Bảng giá trị (đối xứng qua trục <MathTex tex="Oy" />
                ):
              </p>
              <div className="overflow-x-auto">
                <table className="w-full max-w-[600px] border-collapse border border-slate-400 text-center text-sm bg-white">
                  <tbody>
                    <tr className="bg-slate-50">
                      <th className="border border-slate-400 px-3 py-1.5 w-14 font-bold">
                        <MathTex tex="x" />
                      </th>
                      {survey.valueTable.map((pt, i) => (
                        <td key={i} className="border border-slate-400 px-2.5 py-1.5">
                          <MathTex tex={pt.xLatex} />
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <th className="border border-slate-400 px-3 py-1.5 bg-slate-50 font-bold">
                        <MathTex tex="y" />
                      </th>
                      {survey.valueTable.map((pt, i) => (
                        <td key={i} className="border border-slate-400 px-2.5 py-1.5">
                          <MathTex tex={pt.yLatex} />
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <th className="border border-slate-400 px-3 py-1 bg-slate-50 text-xs font-semibold text-slate-600">
                        Vai trò
                      </th>
                      {survey.valueTable.map((pt, i) => (
                        <td key={i} className="border border-slate-400 px-2 py-1 text-xs">
                          {pt.role ? (
                            <span
                              className={`inline-block rounded-full px-2 py-0.5 font-semibold ${
                                pt.role === 'CĐ'
                                  ? 'bg-red-50 text-red-700'
                                  : 'bg-emerald-50 text-emerald-700'
                              }`}
                            >
                              {pt.role}
                            </span>
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="pt-1">
              <p className="m-0 mb-2 font-semibold text-slate-800">d) Hình vẽ đồ thị:</p>
              <QuarticGraphSvg
                survey={survey}
                viewport={activeViewport}
                onZoom={handleZoom}
                onReset={() => setCustomViewport(null)}
              />
            </div>
          </div>
        </section>

        <section className="cubic-print-block rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 sm:p-5 flex flex-col gap-2">
          <h3 className="m-0 text-base font-bold text-emerald-950">4. Nhận xét</h3>
          <ul className="m-0 pl-5 list-disc space-y-1.5 text-[14.5px] leading-relaxed text-slate-800">
            <li>
              <strong>Dạng đồ thị:</strong> {survey.shapeDescription}
            </li>
            <li>
              <strong>Tính đối xứng:</strong> Hàm số chẵn nên đồ thị nhận trục tung{' '}
              <MathTex tex="Oy" /> làm trục đối xứng.
            </li>
            {survey.triangleRemark && (
              <li>
                <strong>Ba điểm cực trị:</strong> <RichMathLine text={survey.triangleRemark} />
              </li>
            )}
            <li>
              <strong>Giao với trục hoành:</strong> {survey.oxIntersectionDescription}
            </li>
            <li>
              <strong>
                Biện luận số nghiệm phương trình <MathTex tex="f(x) = m" />:
              </strong>
              <ul className="m-0 mt-1 pl-5 list-[circle] space-y-0.5 text-[14px]">
                {survey.equationDiscussion.map((line, i) => (
                  <li key={i}>
                    <RichMathLine text={line} />
                  </li>
                ))}
              </ul>
            </li>
            <li>
              <strong>Tập giá trị:</strong> <RichMathLine text={survey.rangeRemark} />
            </li>
          </ul>
        </section>
      </article>
    </div>
  );
}
