import { type FormEvent, useMemo, useRef, useState } from 'react';
import katex from 'katex';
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
  CUBIC_PRESETS,
  analyzeCubicFunction,
  coeffsToPlainExpression,
  formatViDecimal,
  fracToInputString,
  isZeroF,
  parseCubicExpression,
  parseFrac,
  sampleCubicCurve,
  type CubicCoefficients,
  type CubicPreset,
  type CubicSurveyResult,
  type CubicViewport,
} from '../../lib/cong-cu/cubicSurvey';

export const FONT_MAIN = "KaTeX_Main, 'Times New Roman', Georgia, serif";
export const FONT_MATH = "KaTeX_Math, 'Times New Roman', Georgia, serif";
export const GRAPH_W = 640;
export const GRAPH_H = 460;
export const PAD_LEFT = 46;
export const PAD_RIGHT = 32;
export const PAD_TOP = 32;
export const PAD_BOTTOM = 38;

const INITIAL_PRESET = CUBIC_PRESETS[0]!;

export function MathTex({
  tex,
  display = false,
  className = '',
}: {
  tex: string;
  display?: boolean;
  className?: string;
}) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(tex, {
        displayMode: display,
        throwOnError: false,
        strict: 'ignore',
      });
    } catch {
      return tex;
    }
  }, [tex, display]);

  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function RichMathLine({ text }: { text: string }) {
  const parts = useMemo(() => {
    const out: Array<{ type: 'text' | 'math'; value: string }> = [];
    const regex = /\$([^$]+)\$/g;
    let lastIdx = 0;
    let match: RegExpExecArray | null = regex.exec(text);
    while (match !== null) {
      if (match.index > lastIdx) {
        out.push({ type: 'text', value: text.slice(lastIdx, match.index) });
      }
      out.push({ type: 'math', value: match[1]! });
      lastIdx = match.index + match[0].length;
      match = regex.exec(text);
    }
    if (lastIdx < text.length) {
      out.push({ type: 'text', value: text.slice(lastIdx) });
    }
    return out;
  }, [text]);

  return (
    <>
      {parts.map((part, idx) =>
        part.type === 'math' ? (
          <MathTex key={idx} tex={part.value} />
        ) : (
          <span key={idx}>{part.value}</span>
        ),
      )}
    </>
  );
}

export function computeNiceStep(span: number): number {
  const rough = Math.max(span / 8, 1e-6);
  const exp = Math.floor(Math.log10(rough));
  const base = 10 ** exp;
  const norm = rough / base;
  if (norm <= 1.2) return base;
  if (norm <= 2.5) return 2 * base;
  if (norm <= 5.5) return 5 * base;
  return 10 * base;
}

export function buildTicks(min: number, max: number, step: number): number[] {
  const ticks: number[] = [];
  const start = Math.ceil(min / step - 1e-9) * step;
  for (let v = start; v <= max + 1e-9; v += step) {
    const clean = Math.abs(v) < step * 1e-6 ? 0 : Number(v.toFixed(6));
    ticks.push(clean);
  }
  return ticks;
}

export function arrowPolygon(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  headLen = 9,
  headHalfW = 4.2,
): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;
  const bx = x2 - ux * headLen;
  const by = y2 - uy * headLen;
  return `${x2.toFixed(1)},${y2.toFixed(1)} ${(bx + px * headHalfW).toFixed(1)},${(by + py * headHalfW).toFixed(1)} ${(bx - px * headHalfW).toFixed(1)},${(by - py * headHalfW).toFixed(1)}`;
}

export function stealthRight(tipX: number, tipY: number): string {
  return `${tipX.toFixed(1)},${tipY.toFixed(1)} ${(tipX - 9.5).toFixed(1)},${(tipY - 3.6).toFixed(1)} ${(tipX - 7).toFixed(1)},${tipY.toFixed(1)} ${(tipX - 9.5).toFixed(1)},${(tipY + 3.6).toFixed(1)}`;
}

export function stealthUp(tipX: number, tipY: number): string {
  return `${tipX.toFixed(1)},${tipY.toFixed(1)} ${(tipX - 3.6).toFixed(1)},${(tipY + 9.5).toFixed(1)} ${tipX.toFixed(1)},${(tipY + 7).toFixed(1)} ${(tipX + 3.6).toFixed(1)},${(tipY + 9.5).toFixed(1)}`;
}

// ---------------------------------------------------------------------------
// Textbook Variation Table (Bảng biến thiên chuẩn SGK)
// ---------------------------------------------------------------------------

function VariationTable({ survey }: { survey: CubicSurveyResult }) {
  const { signA, caseType, critical1, critical2, doubleRootX, doubleRootY, inflectionXLatex } =
    survey;

  if (caseType === 'two_extrema' && critical1 && critical2) {
    const aPos = signA === 'positive';
    const signs = aPos ? ['+', '−', '+'] : ['−', '+', '−'];

    // Positions along 0..560 SVG viewBox matching the 7-column grid below
    // Centers of value slots: col 0 (10%), col 2 (37%), col 4 (63%), col 6 (90%)
    const arrowSegs: Array<{ x1: number; y1: number; x2: number; y2: number }> = aPos
      ? [
          { x1: 72, y1: 80, x2: 182, y2: 24 },
          { x1: 224, y1: 24, x2: 334, y2: 80 },
          { x1: 376, y1: 80, x2: 486, y2: 24 },
        ]
      : [
          { x1: 72, y1: 24, x2: 182, y2: 80 },
          { x1: 224, y1: 80, x2: 334, y2: 24 },
          { x1: 376, y1: 24, x2: 486, y2: 80 },
        ];

    return (
      <div className="cubic-print-block overflow-x-auto">
        <div className="min-w-[480px] max-w-[680px] mx-auto border-[1.5px] border-slate-800 rounded-sm bg-white text-slate-900">
          {/* Row x */}
          <div className="grid grid-cols-[56px_1fr] border-b border-slate-800">
            <div className="flex items-center justify-center border-r border-slate-800 py-2 font-bold">
              <MathTex tex="x" />
            </div>
            <div className="relative h-10 text-sm">
              <span className="absolute left-3 top-1/2 -translate-y-1/2">
                <MathTex tex="-\infty" />
              </span>
              <span className="absolute left-[36.2%] top-1/2 -translate-x-1/2 -translate-y-1/2">
                <MathTex tex={critical1.xShortLatex} />
              </span>
              <span className="absolute left-[63.4%] top-1/2 -translate-x-1/2 -translate-y-1/2">
                <MathTex tex={critical2.xShortLatex} />
              </span>
              <span className="absolute right-3 top-1/2 -translate-y-1/2">
                <MathTex tex="+\infty" />
              </span>
            </div>
          </div>

          {/* Row y' */}
          <div className="grid grid-cols-[56px_1fr] border-b border-slate-800">
            <div className="flex items-center justify-center border-r border-slate-800 py-2 font-bold">
              <MathTex tex="y'" />
            </div>
            <div className="relative h-10 text-base font-medium">
              <span className="absolute left-[18.1%] top-1/2 -translate-x-1/2 -translate-y-1/2">
                {signs[0]}
              </span>
              <span className="absolute left-[36.2%] top-1/2 -translate-x-1/2 -translate-y-1/2 text-sm">
                <MathTex tex="0" />
              </span>
              <span className="absolute left-[49.8%] top-1/2 -translate-x-1/2 -translate-y-1/2">
                {signs[1]}
              </span>
              <span className="absolute left-[63.4%] top-1/2 -translate-x-1/2 -translate-y-1/2 text-sm">
                <MathTex tex="0" />
              </span>
              <span className="absolute left-[81.7%] top-1/2 -translate-x-1/2 -translate-y-1/2">
                {signs[2]}
              </span>
            </div>
          </div>

          {/* Row y */}
          <div className="grid grid-cols-[56px_1fr]">
            <div className="flex items-center justify-center border-r border-slate-800 font-bold">
              <MathTex tex="y" />
            </div>
            <div className="relative h-[112px]">
              {/* SVG Arrows */}
              <svg
                viewBox="0 0 560 112"
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full pointer-events-none"
                aria-hidden="true"
              >
                {arrowSegs.map((seg, i) => (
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

              {/* Corner & extrema labels positioned cleanly in overlay */}
              <div
                className={`absolute left-3 text-sm leading-none ${aPos ? 'bottom-3' : 'top-3'}`}
              >
                <MathTex tex={aPos ? '-\\infty' : '+\\infty'} />
              </div>

              <div
                className={`absolute left-[36.2%] -translate-x-1/2 text-sm leading-none bg-white/90 px-1 rounded ${
                  aPos
                    ? 'top-2.5 font-semibold text-red-700'
                    : 'bottom-2.5 font-semibold text-emerald-700'
                }`}
              >
                <MathTex tex={critical1.yShortLatex} />
              </div>

              <div
                className={`absolute left-[63.4%] -translate-x-1/2 text-sm leading-none bg-white/90 px-1 rounded ${
                  aPos
                    ? 'bottom-2.5 font-semibold text-emerald-700'
                    : 'top-2.5 font-semibold text-red-700'
                }`}
              >
                <MathTex tex={critical2.yShortLatex} />
              </div>

              <div
                className={`absolute right-3 text-sm leading-none ${aPos ? 'top-3' : 'bottom-3'}`}
              >
                <MathTex tex={aPos ? '+\\infty' : '-\\infty'} />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Case: double_root or no_root (monotone on R)
  const aPos = signA === 'positive';
  const signChar = aPos ? '+' : '−';
  const hasDoubleRoot = caseType === 'double_root' && doubleRootX && doubleRootY;

  return (
    <div className="cubic-print-block overflow-x-auto">
      <div className="min-w-[420px] max-w-[600px] mx-auto border-[1.5px] border-slate-800 rounded-sm bg-white text-slate-900">
        {/* Row x */}
        <div className="grid grid-cols-[56px_1fr] border-b border-slate-800">
          <div className="flex items-center justify-center border-r border-slate-800 py-2 font-bold">
            <MathTex tex="x" />
          </div>
          <div className="grid grid-cols-[1fr_auto_1fr] items-center px-3 py-2 text-sm">
            <span className="text-left">
              <MathTex tex="-\infty" />
            </span>
            <span className="text-center px-2">
              {hasDoubleRoot ? <MathTex tex={inflectionXLatex} /> : null}
            </span>
            <span className="text-right">
              <MathTex tex="+\infty" />
            </span>
          </div>
        </div>

        {/* Row y' */}
        <div className="grid grid-cols-[56px_1fr] border-b border-slate-800">
          <div className="flex items-center justify-center border-r border-slate-800 py-2 font-bold">
            <MathTex tex="y'" />
          </div>
          {hasDoubleRoot ? (
            <div className="grid grid-cols-[1fr_auto_1fr] items-center px-6 py-2 text-base font-medium">
              <span className="text-center">{signChar}</span>
              <span className="text-center px-4 text-sm">
                <MathTex tex="0" />
              </span>
              <span className="text-center">{signChar}</span>
            </div>
          ) : (
            <div className="flex items-center justify-center py-2 text-base font-medium">
              {signChar}
            </div>
          )}
        </div>

        {/* Row y */}
        <div className="grid grid-cols-[56px_1fr]">
          <div className="flex items-center justify-center border-r border-slate-800 font-bold">
            <MathTex tex="y" />
          </div>
          <div className="relative h-[96px]">
            <svg
              viewBox="0 0 500 96"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none"
              aria-hidden="true"
            >
              {hasDoubleRoot ? (
                aPos ? (
                  <>
                    <line x1="66" y1="74" x2="220" y2="51" stroke="#1e293b" strokeWidth="1.5" />
                    <polygon points={arrowPolygon(66, 74, 220, 51, 8, 3.6)} fill="#1e293b" />
                    <line x1="280" y1="45" x2="434" y2="22" stroke="#1e293b" strokeWidth="1.5" />
                    <polygon points={arrowPolygon(280, 45, 434, 22, 8, 3.6)} fill="#1e293b" />
                  </>
                ) : (
                  <>
                    <line x1="66" y1="22" x2="220" y2="45" stroke="#1e293b" strokeWidth="1.5" />
                    <polygon points={arrowPolygon(66, 22, 220, 45, 8, 3.6)} fill="#1e293b" />
                    <line x1="280" y1="51" x2="434" y2="74" stroke="#1e293b" strokeWidth="1.5" />
                    <polygon points={arrowPolygon(280, 51, 434, 74, 8, 3.6)} fill="#1e293b" />
                  </>
                )
              ) : aPos ? (
                <>
                  <line x1="70" y1="74" x2="430" y2="22" stroke="#1e293b" strokeWidth="1.5" />
                  <polygon points={arrowPolygon(70, 74, 430, 22, 9, 4)} fill="#1e293b" />
                </>
              ) : (
                <>
                  <line x1="70" y1="22" x2="430" y2="74" stroke="#1e293b" strokeWidth="1.5" />
                  <polygon points={arrowPolygon(70, 22, 430, 74, 9, 4)} fill="#1e293b" />
                </>
              )}
            </svg>

            <div className={`absolute left-3 text-sm leading-none ${aPos ? 'bottom-3' : 'top-3'}`}>
              <MathTex tex={aPos ? '-\\infty' : '+\\infty'} />
            </div>

            {hasDoubleRoot && (
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-sm bg-white/95 px-1.5 rounded font-semibold text-violet-700">
                <MathTex tex={survey.inflectionYLatex} />
              </div>
            )}

            <div className={`absolute right-3 text-sm leading-none ${aPos ? 'top-3' : 'bottom-3'}`}>
              <MathTex tex={aPos ? '+\\infty' : '-\\infty'} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Interactive SGK/TikZ-Style SVG Graph
// ---------------------------------------------------------------------------

function CubicGraphSvg({
  survey,
  viewport,
  onZoom,
  onReset,
}: {
  survey: CubicSurveyResult;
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

  const xSpan = viewport.xMax - viewport.xMin;
  const ySpan = viewport.yMax - viewport.yMin;
  const xStep = computeNiceStep(xSpan);
  const yStep = computeNiceStep(ySpan);
  const xTicks = buildTicks(viewport.xMin, viewport.xMax, xStep);
  const yTicks = buildTicks(viewport.yMin, viewport.yMax, yStep);

  const xAxisVisible = viewport.yMin <= 0 && viewport.yMax >= 0;
  const yAxisVisible = viewport.xMin <= 0 && viewport.xMax >= 0;
  const xAxisY = xAxisVisible ? toPy(0) : viewport.yMin > 0 ? PAD_TOP + plotH : PAD_TOP;
  const yAxisX = yAxisVisible ? toPx(0) : viewport.xMin > 0 ? PAD_LEFT : PAD_LEFT + plotW;

  const curvePts = useMemo(
    () => sampleCubicCurve(survey.coeffs, viewport, 420),
    [survey.coeffs, viewport],
  );

  const curvePath = useMemo(() => {
    if (curvePts.length === 0) return '';
    return curvePts
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'}${toPx(pt.x).toFixed(2)},${toPy(pt.y).toFixed(2)}`)
      .join(' ');
  }, [curvePts, viewport]);

  const inView = (x: number, y: number) =>
    x >= viewport.xMin - 1e-6 &&
    x <= viewport.xMax + 1e-6 &&
    y >= viewport.yMin - 1e-6 &&
    y <= viewport.yMax + 1e-6;

  // Special points for dashed projections & dots
  const markers: Array<{
    key: string;
    x: number;
    y: number;
    color: string;
    label: string;
    dx: number;
    dy: number;
    anchor: 'start' | 'end' | 'middle';
    project: boolean;
  }> = [];

  if (survey.maxPoint && inView(survey.maxPoint.xNumeric, survey.maxPoint.yNumeric)) {
    markers.push({
      key: 'CD',
      x: survey.maxPoint.xNumeric,
      y: survey.maxPoint.yNumeric,
      color: '#dc2626',
      label: `CĐ (${formatViDecimal(survey.maxPoint.xNumeric)}; ${formatViDecimal(survey.maxPoint.yNumeric)})`,
      dx: survey.signA === 'positive' ? -8 : 8,
      dy: -11,
      anchor: survey.signA === 'positive' ? 'end' : 'start',
      project: true,
    });
  }

  if (survey.minPoint && inView(survey.minPoint.xNumeric, survey.minPoint.yNumeric)) {
    markers.push({
      key: 'CT',
      x: survey.minPoint.xNumeric,
      y: survey.minPoint.yNumeric,
      color: '#059669',
      label: `CT (${formatViDecimal(survey.minPoint.xNumeric)}; ${formatViDecimal(survey.minPoint.yNumeric)})`,
      dx: survey.signA === 'positive' ? 8 : -8,
      dy: 18,
      anchor: survey.signA === 'positive' ? 'start' : 'end',
      project: true,
    });
  }

  if (inView(survey.inflectionXNumeric, survey.inflectionYNumeric)) {
    const closeToCrit =
      (survey.maxPoint &&
        Math.hypot(
          survey.maxPoint.xNumeric - survey.inflectionXNumeric,
          survey.maxPoint.yNumeric - survey.inflectionYNumeric,
        ) < 0.05) ||
      (survey.minPoint &&
        Math.hypot(
          survey.minPoint.xNumeric - survey.inflectionXNumeric,
          survey.minPoint.yNumeric - survey.inflectionYNumeric,
        ) < 0.05);
    if (!closeToCrit) {
      markers.push({
        key: 'I',
        x: survey.inflectionXNumeric,
        y: survey.inflectionYNumeric,
        color: '#7c3aed',
        label: `I(${formatViDecimal(survey.inflectionXNumeric)}; ${formatViDecimal(survey.inflectionYNumeric)})`,
        dx: 9,
        dy: -8,
        anchor: 'start',
        project: true,
      });
    }
  }

  // Add Oy intercept if distinct from markers above
  const oyNum = survey.yIntercept.yNumeric;
  const oyDup = markers.some((m) => Math.abs(m.x) < 1e-4 && Math.abs(m.y - oyNum) < 1e-4);
  if (!oyDup && inView(0, oyNum)) {
    markers.push({
      key: 'Oy',
      x: 0,
      y: oyNum,
      color: '#334155',
      label: `(0; ${formatViDecimal(oyNum)})`,
      dx: 8,
      dy: oyNum >= 0 ? -7 : 15,
      anchor: 'start',
      project: false,
    });
  }

  const handleDownloadSvg = () => {
    const svgEl = svgRef.current;
    if (!svgEl) return;
    const serializer = new XMLSerializer();
    let markup = serializer.serializeToString(svgEl);
    if (!markup.includes('xmlns=')) {
      markup = markup.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
    }
    const blob = new Blob([markup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'do-thi-ham-bac-ba.svg';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="cubic-print-block flex flex-col items-center gap-2">
      <div className="cubic-no-print flex flex-wrap items-center justify-end gap-1.5 w-full max-w-[640px]">
        <button
          type="button"
          onClick={() => onZoom(0.8)}
          className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          title="Phóng to"
        >
          <ZoomIn className="w-3.5 h-3.5" />
          Phóng to
        </button>
        <button
          type="button"
          onClick={() => onZoom(1.25)}
          className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          title="Thu nhỏ"
        >
          <ZoomOut className="w-3.5 h-3.5" />
          Thu nhỏ
        </button>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          title="Đặt lại khung nhìn"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Đặt lại
        </button>
        <button
          type="button"
          onClick={handleDownloadSvg}
          className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-1 text-xs font-medium text-blue-800 hover:bg-blue-100 cursor-pointer"
          title="Tải đồ thị định dạng SVG"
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
          aria-label="Đồ thị hàm số bậc ba"
        >
          <defs>
            <clipPath id="cubic-plot-clip">
              <rect x={PAD_LEFT} y={PAD_TOP} width={plotW} height={plotH} />
            </clipPath>
          </defs>

          <rect x="0" y="0" width={GRAPH_W} height={GRAPH_H} fill="#ffffff" />

          {/* Grid lines */}
          <g stroke="#e2e8f0" strokeWidth="1">
            {xTicks.map((t) => {
              const px = toPx(t);
              return (
                <line
                  key={`gx-${t}`}
                  x1={px.toFixed(1)}
                  y1={PAD_TOP}
                  x2={px.toFixed(1)}
                  y2={PAD_TOP + plotH}
                />
              );
            })}
            {yTicks.map((t) => {
              const py = toPy(t);
              return (
                <line
                  key={`gy-${t}`}
                  x1={PAD_LEFT}
                  y1={py.toFixed(1)}
                  x2={PAD_LEFT + plotW}
                  y2={py.toFixed(1)}
                />
              );
            })}
          </g>

          {/* Outer light frame */}
          <rect
            x={PAD_LEFT}
            y={PAD_TOP}
            width={plotW}
            height={plotH}
            fill="none"
            stroke="#cbd5e1"
            strokeWidth="1"
          />

          {/* Coordinate axes */}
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
            fill="#0f172a"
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
            fill="#0f172a"
            fontSize="15"
            fontStyle="italic"
            fontFamily={FONT_MATH}
          >
            y
          </text>

          {/* Tick marks & labels */}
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

          {/* Dashed orthogonal projections for key points */}
          <g
            clipPath="url(#cubic-plot-clip)"
            stroke="#64748b"
            strokeWidth="1.1"
            strokeDasharray="4 3"
          >
            {markers.map((m) => {
              if (!m.project) return null;
              const px = toPx(m.x);
              const py = toPy(m.y);
              return (
                <g key={`proj-${m.key}`}>
                  {xAxisVisible && Math.abs(m.y) > 1e-4 && (
                    <line x1={px} y1={py} x2={px} y2={xAxisY} />
                  )}
                  {yAxisVisible && Math.abs(m.x) > 1e-4 && (
                    <line x1={px} y1={py} x2={yAxisX} y2={py} />
                  )}
                </g>
              );
            })}
          </g>

          {/* Cubic curve */}
          <g clipPath="url(#cubic-plot-clip)">
            {curvePath && (
              <path
                d={curvePath}
                fill="none"
                stroke="#1d4ed8"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </g>

          {/* Special point dots & labels */}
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
// Main Component
// ---------------------------------------------------------------------------

function buildCoeffsFromInputs(
  aStr: string,
  bStr: string,
  cStr: string,
  dStr: string,
): { ok: true; coeffs: CubicCoefficients } | { ok: false; error: string } {
  const a = parseFrac(aStr);
  const b = parseFrac(bStr);
  const c = parseFrac(cStr);
  const d = parseFrac(dStr);
  if (!a) return { ok: false, error: 'Hệ số a không hợp lệ (ví dụ: 1, -2, 1/3).' };
  if (isZeroF(a)) return { ok: false, error: 'Hệ số a phải khác 0 để là hàm số bậc ba.' };
  if (!b) return { ok: false, error: 'Hệ số b không hợp lệ.' };
  if (!c) return { ok: false, error: 'Hệ số c không hợp lệ.' };
  if (!d) return { ok: false, error: 'Hệ số d không hợp lệ.' };
  return { ok: true, coeffs: { a, b, c, d } };
}

export default function CubicFunctionSurvey() {
  const [exprInput, setExprInput] = useState(INITIAL_PRESET.expression);
  const [coeffInputs, setCoeffInputs] = useState(INITIAL_PRESET.coeffs);
  const [activePresetId, setActivePresetId] = useState(INITIAL_PRESET.id);
  const [inputError, setInputError] = useState<string | null>(null);
  const [coeffs, setCoeffs] = useState<CubicCoefficients>(() => {
    const parsed = parseCubicExpression(INITIAL_PRESET.expression);
    if (!parsed.ok) throw new Error(parsed.error);
    return parsed.coeffs;
  });
  const [customViewport, setCustomViewport] = useState<CubicViewport | null>(null);

  const survey = useMemo(() => analyzeCubicFunction(coeffs), [coeffs]);
  const activeViewport = customViewport ?? survey.defaultViewport;

  const applyPreset = (preset: CubicPreset) => {
    const parsed = parseCubicExpression(preset.expression);
    if (!parsed.ok) return;
    setActivePresetId(preset.id);
    setExprInput(preset.expression);
    setCoeffInputs(preset.coeffs);
    setCoeffs(parsed.coeffs);
    setInputError(null);
    setCustomViewport(null);
  };

  const handleExpressionSubmit = (e?: FormEvent) => {
    if (e) e.preventDefault();
    const parsed = parseCubicExpression(exprInput);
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
      d: fracToInputString(parsed.coeffs.d),
    });
    setCustomViewport(null);
  };

  const handleCoeffChange = (key: 'a' | 'b' | 'c' | 'd', value: string) => {
    const next = { ...coeffInputs, [key]: value };
    setCoeffInputs(next);
    setActivePresetId('');
    const built = buildCoeffsFromInputs(next.a, next.b, next.c, next.d);
    if (!built.ok) {
      setInputError(built.error);
      return;
    }
    setInputError(null);
    setCoeffs(built.coeffs);
    setExprInput(coeffsToPlainExpression(built.coeffs));
    setCustomViewport(null);
  };

  const handleZoom = (factor: number) => {
    const vp = customViewport ?? survey.defaultViewport;
    const cx = 0.5 * (vp.xMin + vp.xMax);
    const cy = 0.5 * (vp.yMin + vp.yMax);
    const halfW = Math.min(Math.max(0.5 * (vp.xMax - vp.xMin) * factor, 1.5), 100);
    const halfH = Math.min(Math.max(0.5 * (vp.yMax - vp.yMin) * factor, 1.5), 200);
    setCustomViewport({
      xMin: cx - halfW,
      xMax: cx + halfW,
      yMin: cy - halfH,
      yMax: cy + halfH,
    });
  };

  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  return (
    <div className="flex flex-col gap-5 pb-8">
      {/* Control Panel (hidden when printing) */}
      <section className="cubic-no-print rounded-2xl border border-orange-200 bg-white text-slate-900 shadow-sm overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-orange-100 bg-gradient-to-r from-orange-50 to-amber-50/70 px-5 py-3.5">
          <div>
            <a
              href="/cong-cu/"
              className="inline-flex items-center gap-1 text-xs font-semibold text-orange-800 hover:underline mb-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Quay lại Công cụ
            </a>
            <h1 className="m-0 text-lg sm:text-xl font-extrabold text-slate-900">
              📊 Khảo sát hàm số bậc ba (Toán 12)
            </h1>
            <p className="m-0 mt-0.5 text-xs sm:text-sm text-slate-600">
              Nhập hàm <MathTex tex="y = ax^3 + bx^2 + cx + d" /> (<MathTex tex="a \neq 0" />) để
              khảo sát từng bước chuẩn SGK, lập bảng biến thiên, vẽ đồ thị, nhận xét và in PDF.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-orange-900">
            <Sparkles className="w-3.5 h-3.5" />
            Chuẩn SGK 12
          </span>
        </div>

        <div className="p-4 sm:p-5 flex flex-col gap-4">
          {/* Expression Input */}
          <form onSubmit={handleExpressionSubmit} className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <label htmlFor="cubic-expr-input" className="sr-only">
                Nhập biểu thức hàm số bậc ba
              </label>
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-serif italic text-slate-500 text-sm">
                y =
              </span>
              <input
                id="cubic-expr-input"
                type="text"
                value={exprInput}
                onChange={(e) => {
                  setExprInput(e.target.value);
                  if (inputError) setInputError(null);
                }}
                placeholder="x^3 - 3x^2 + 2 hoặc 1/3 x^3 - x^2 - 3x + 5/3"
                className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3 py-2.5 text-sm font-mono text-slate-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-orange-700 transition-colors cursor-pointer shrink-0"
            >
              Khảo sát
            </button>
          </form>

          {/* Coefficient inputs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {(['a', 'b', 'c', 'd'] as const).map((key) => (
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

          {/* Preset pills */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500">Ví dụ SGK:</span>
            {CUBIC_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                title={preset.hint}
                aria-pressed={activePresetId === preset.id}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  activePresetId === preset.id
                    ? 'border-orange-500 bg-orange-100 text-orange-950'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-orange-300 hover:bg-orange-50'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* Error or live preview */}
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

      {/* Printable Textbook Survey Sheet */}
      <article className="cubic-print-sheet rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm p-5 sm:p-8 flex flex-col gap-6">
        {/* Print-only top running header */}
        <div className="hidden print:flex items-center justify-between border-b border-slate-300 pb-2 text-xs text-slate-500">
          <span className="font-bold text-slate-700">TOAN1.COM — Toán 12</span>
          <span>Khảo sát sự biến thiên và vẽ đồ thị hàm số bậc ba</span>
        </div>

        {/* Sheet Header with small Print PDF button */}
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
            onClick={handlePrint}
            className="cubic-no-print inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 hover:border-slate-400 transition-colors cursor-pointer"
            title="In bài giải hoặc xuất PDF khổ A4"
          >
            <Printer className="w-3.5 h-3.5" />
            In PDF
          </button>
        </header>

        {/* Step 1: Tập xác định */}
        <section className="flex flex-col gap-1.5">
          <h3 className="m-0 text-base font-bold text-slate-900">1. Tập xác định</h3>
          <p className="m-0 pl-4 text-[15px] leading-relaxed">
            <MathTex tex="D = \mathbb{R}" />.
          </p>
        </section>

        {/* Step 2: Sự biến thiên */}
        <section className="flex flex-col gap-3">
          <h3 className="m-0 text-base font-bold text-slate-900">2. Sự biến thiên</h3>

          <div className="pl-4 flex flex-col gap-2.5 text-[15px] leading-relaxed">
            {/* Chiều biến thiên */}
            <div>
              <p className="m-0 font-semibold text-slate-800">a) Đạo hàm và chiều biến thiên:</p>
              <p className="m-0 mt-1">
                Ta có đạo hàm: <MathTex tex={`y' = ${survey.derivativeLatex}`} />.
              </p>
              <p className="m-0 mt-1">
                Biệt thức thu gọn của <MathTex tex="y'" />:{' '}
                <MathTex tex={`\\Delta' = b^2 - 3ac = ${survey.deltaPrimeExprLatex}`} />.
              </p>

              {survey.caseType === 'two_extrema' && survey.critical1 && survey.critical2 && (
                <>
                  <p className="m-0 mt-1">
                    Giải phương trình <MathTex tex="y' = 0" /> có hai nghiệm phân biệt:{' '}
                    <MathTex
                      tex={`x_1 = ${survey.critical1.xLatex}, \\quad x_2 = ${survey.critical2.xLatex}`}
                    />
                    .
                  </p>
                  <ul className="m-0 mt-1.5 pl-5 list-disc space-y-1">
                    <li>
                      Hàm số <strong>đồng biến</strong> trên{' '}
                      {survey.increasingIntervals.map((iv, i) => (
                        <span key={iv}>
                          {i > 0 && ' và '}
                          <MathTex tex={iv} />
                        </span>
                      ))}
                      .
                    </li>
                    <li>
                      Hàm số <strong>nghịch biến</strong> trên{' '}
                      {survey.decreasingIntervals.map((iv, i) => (
                        <span key={iv}>
                          {i > 0 && ' và '}
                          <MathTex tex={iv} />
                        </span>
                      ))}
                      .
                    </li>
                  </ul>
                </>
              )}

              {survey.caseType === 'double_root' && survey.doubleRootX && (
                <>
                  <p className="m-0 mt-1">
                    Phương trình <MathTex tex="y' = 0" /> có nghiệm kép{' '}
                    <MathTex tex={`x_0 = ${survey.inflectionXLatex}`} /> nên{' '}
                    <MathTex
                      tex={
                        survey.signA === 'positive'
                          ? `y' \\ge 0, \\forall x \\in \\mathbb{R}`
                          : `y' \\le 0, \\forall x \\in \\mathbb{R}`
                      }
                    />{' '}
                    (chỉ bằng <MathTex tex="0" /> tại một điểm hữu hạn).
                  </p>
                  <p className="m-0 mt-1">
                    Vậy hàm số{' '}
                    <strong>{survey.signA === 'positive' ? 'đồng biến' : 'nghịch biến'}</strong>{' '}
                    trên <MathTex tex="(-\infty; +\infty)" />.
                  </p>
                </>
              )}

              {survey.caseType === 'no_root' && (
                <>
                  <p className="m-0 mt-1">
                    Vì <MathTex tex="\Delta' < 0" /> nên{' '}
                    <MathTex
                      tex={
                        survey.signA === 'positive'
                          ? `y' > 0, \\forall x \\in \\mathbb{R}`
                          : `y' < 0, \\forall x \\in \\mathbb{R}`
                      }
                    />
                    .
                  </p>
                  <p className="m-0 mt-1">
                    Vậy hàm số{' '}
                    <strong>{survey.signA === 'positive' ? 'đồng biến' : 'nghịch biến'}</strong>{' '}
                    trên <MathTex tex="(-\infty; +\infty)" />.
                  </p>
                </>
              )}
            </div>

            {/* Cực trị */}
            <div>
              <p className="m-0 font-semibold text-slate-800">b) Cực trị:</p>
              {survey.maxPoint && survey.minPoint ? (
                <ul className="m-0 mt-1 pl-5 list-disc space-y-1">
                  <li>
                    Hàm số đạt <strong>cực đại</strong> tại{' '}
                    <MathTex tex={`x_{\\text{CĐ}} = ${survey.maxPoint.xLatex}`} />, giá trị cực đại{' '}
                    <MathTex tex={`y_{\\text{CĐ}} = ${survey.maxPoint.yLatex}`} />.
                  </li>
                  <li>
                    Hàm số đạt <strong>cực tiểu</strong> tại{' '}
                    <MathTex tex={`x_{\\text{CT}} = ${survey.minPoint.xLatex}`} />, giá trị cực tiểu{' '}
                    <MathTex tex={`y_{\\text{CT}} = ${survey.minPoint.yLatex}`} />.
                  </li>
                </ul>
              ) : (
                <p className="m-0 mt-1">Hàm số không có cực trị.</p>
              )}
            </div>

            {/* Giới hạn tại vô cực */}
            <div>
              <p className="m-0 font-semibold text-slate-800">c) Giới hạn tại vô cực:</p>
              <p className="m-0 mt-1">
                <MathTex
                  tex={`\\lim_{x \\to -\\infty} y = ${survey.limNegInfLatex}, \\qquad \\lim_{x \\to +\\infty} y = ${survey.limPosInfLatex}`}
                />
                . Đồ thị hàm số đa thức bậc ba <strong>không có đường tiệm cận</strong>.
              </p>
            </div>

            {/* Bảng biến thiên */}
            <div className="pt-1">
              <p className="m-0 mb-2 font-semibold text-slate-800">d) Bảng biến thiên:</p>
              <VariationTable survey={survey} />
            </div>
          </div>
        </section>

        {/* Step 3: Đồ thị */}
        <section className="flex flex-col gap-3">
          <h3 className="m-0 text-base font-bold text-slate-900">3. Đồ thị</h3>

          <div className="pl-4 flex flex-col gap-3 text-[15px] leading-relaxed">
            {/* Giao điểm */}
            <div>
              <p className="m-0 font-semibold text-slate-800">a) Giao điểm với các trục tọa độ:</p>
              <ul className="m-0 mt-1 pl-5 list-disc space-y-1">
                <li>
                  Giao điểm với trục tung <MathTex tex="Oy" />: cho <MathTex tex="x = 0" /> suy ra{' '}
                  <MathTex tex={`y = ${survey.yIntercept.yLatex}`} /> → điểm{' '}
                  <MathTex tex={`\\left(0; ${survey.yIntercept.yLatex}\\right)`} />.
                </li>
                <li>
                  Giao điểm với trục hoành <MathTex tex="Ox" />: giải phương trình{' '}
                  <MathTex tex={`${survey.formulaLatex} = 0`} /> ta được{' '}
                  {survey.xIntercepts.map((root, idx) => (
                    <span key={idx}>
                      {idx > 0 && '; '}
                      <MathTex tex={`x_{${idx + 1}} = ${root.xLatex}`} />
                      {root.multiplicity === 2 && (
                        <span className="text-xs text-slate-500"> (nghiệm kép)</span>
                      )}
                      {root.multiplicity === 3 && (
                        <span className="text-xs text-slate-500"> (nghiệm bội 3)</span>
                      )}
                    </span>
                  ))}
                  .
                </li>
              </ul>
            </div>

            {/* Tâm đối xứng */}
            <div>
              <p className="m-0 font-semibold text-slate-800">b) Điểm uốn và tâm đối xứng:</p>
              <p className="m-0 mt-1">
                Ta có <MathTex tex={`y'' = ${survey.secondDerivativeLatex} = 0`} />{' '}
                <MathTex tex={`\\Leftrightarrow x = ${survey.inflectionXLatex}`} />{' '}
                <MathTex tex={`\\Rightarrow y = ${survey.inflectionYLatex}`} />. Vậy điểm uốn{' '}
                <MathTex
                  tex={`I\\left(${survey.inflectionXLatex}; ${survey.inflectionYLatex}\\right)`}
                />{' '}
                là <strong>tâm đối xứng</strong> của đồ thị hàm số.
              </p>
            </div>

            {/* Bảng giá trị */}
            <div className="cubic-print-block">
              <p className="m-0 mb-2 font-semibold text-slate-800">
                c) Bảng giá trị (5 điểm đặc biệt đối xứng qua tâm <MathTex tex="I" />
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
                                  : pt.role === 'CT'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : pt.role === 'Tâm ĐX I'
                                      ? 'bg-violet-50 text-violet-700'
                                      : 'bg-slate-100 text-slate-700'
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

            {/* Đồ thị SVG */}
            <div className="pt-1">
              <p className="m-0 mb-2 font-semibold text-slate-800">d) Hình vẽ đồ thị:</p>
              <CubicGraphSvg
                survey={survey}
                viewport={activeViewport}
                onZoom={handleZoom}
                onReset={() => setCustomViewport(null)}
              />
            </div>
          </div>
        </section>

        {/* Step 4: Nhận xét */}
        <section className="cubic-print-block rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 sm:p-5 flex flex-col gap-2">
          <h3 className="m-0 text-base font-bold text-emerald-950">4. Nhận xét</h3>
          <ul className="m-0 pl-5 list-disc space-y-1.5 text-[14.5px] leading-relaxed text-slate-800">
            <li>
              <strong>Dạng đồ thị:</strong> {survey.shapeDescription}
            </li>
            <li>
              <strong>Tính đối xứng:</strong> Đồ thị nhận điểm uốn{' '}
              <MathTex
                tex={`I\\left(${survey.inflectionXLatex}; ${survey.inflectionYLatex}\\right)`}
              />{' '}
              làm tâm đối xứng
              {survey.caseType === 'two_extrema'
                ? ' (đồng thời là trung điểm đoạn thẳng nối hai điểm cực trị CĐ và CT).'
                : '.'}
            </li>
            {survey.extremaLine && (
              <li>
                <strong>Đường thẳng qua hai điểm cực trị:</strong>{' '}
                <MathTex tex={`y = ${survey.extremaLine.latex}`} />.
              </li>
            )}
            <li>
              <strong>
                Tiếp tuyến tại tâm đối xứng <MathTex tex="I" />:
              </strong>{' '}
              <MathTex tex={`y = ${survey.inflectionTangent.latex}`} />.
            </li>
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
              <strong>Tập giá trị:</strong> <MathTex tex="T = \mathbb{R}" /> (hàm số không có giá
              trị lớn nhất và nhỏ nhất trên <MathTex tex="\mathbb{R}" />
              ).
            </li>
          </ul>
        </section>
      </article>
    </div>
  );
}
