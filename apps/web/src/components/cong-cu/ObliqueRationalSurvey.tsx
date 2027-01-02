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
  toNumberF,
  type CubicViewport,
} from '../../lib/cong-cu/cubicSurvey';
import {
  OBLIQUE_PRESETS,
  analyzeObliqueRationalFunction,
  computeRemainder,
  obliqueCoeffsToPlain,
  parseObliqueExpression,
  sampleObliqueBranches,
  type ObliquePreset,
  type ObliqueRationalCoefficients,
  type ObliqueRationalSurveyResult,
} from '../../lib/cong-cu/obliqueRationalSurvey';

const INITIAL_PRESET = OBLIQUE_PRESETS[0]!;

// ---------------------------------------------------------------------------
// Bảng biến thiên chuẩn SGK Toán 12 cho hàm phân thức b2/b1
// ---------------------------------------------------------------------------

function shortenSeg(x1: number, y1: number, x2: number, y2: number, pad: number) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  return {
    x1: x1 + (dx / len) * pad,
    y1: y1 + (dy / len) * pad,
    x2: x2 - (dx / len) * pad,
    y2: y2 - (dy / len) * pad,
  };
}

function ObliqueVariationTable({ survey }: { survey: ObliqueRationalSurveyResult }) {
  const mPos = survey.signM === 'positive';
  const toPx = (pct: number) => (pct / 100) * 600;
  const TOP = 20;
  const MID = 60;
  const BOTTOM = 100;

  const doubleBar = (
    <div className="absolute inset-y-0 left-1/2 w-[5px] -translate-x-1/2 border-x border-slate-800" />
  );

  if (survey.caseType === 'two_extrema' && survey.critical1 && survey.critical2) {
    const signs = mPos ? ['+', '−', '−', '+'] : ['−', '+', '+', '−'];
    // 5 vị trí x: 7% (-∞), 26% (x1), 50% (x0 ||), 74% (x2), 93% (+∞)
    // Các mức y:
    // mPos: -∞(B) ↗ y1(M) ↘ -∞(B) || +∞(T) ↘ y2(M) ↗ +∞(T)
    // mNeg: +∞(T) ↘ y1(M) ↗ +∞(T) || -∞(B) ↗ y2(M) ↘ -∞(B)
    const segs = mPos
      ? [
          shortenSeg(toPx(7), BOTTOM, toPx(26), MID, 20),
          shortenSeg(toPx(26), MID, toPx(44), BOTTOM, 20),
          shortenSeg(toPx(56), TOP, toPx(74), MID, 20),
          shortenSeg(toPx(74), MID, toPx(93), TOP, 20),
        ]
      : [
          shortenSeg(toPx(7), TOP, toPx(26), MID, 20),
          shortenSeg(toPx(26), MID, toPx(44), TOP, 20),
          shortenSeg(toPx(56), BOTTOM, toPx(74), MID, 20),
          shortenSeg(toPx(74), MID, toPx(93), BOTTOM, 20),
        ];

    const labelAt = (pct: number, yPx: number, tex: string, cls = '') => (
      <div
        className={`absolute -translate-x-1/2 -translate-y-1/2 text-sm leading-none bg-white/95 px-1 rounded ${cls}`}
        style={{ left: `${pct}%`, top: `${(yPx / 120) * 100}%` }}
      >
        <MathTex tex={tex} />
      </div>
    );

    return (
      <div className="cubic-print-block overflow-x-auto">
        <div className="min-w-[520px] max-w-[700px] mx-auto border-[1.5px] border-slate-800 rounded-sm bg-white text-slate-900">
          <div className="grid grid-cols-[56px_1fr] border-b border-slate-800">
            <div className="flex items-center justify-center border-r border-slate-800 py-2 font-bold">
              <MathTex tex="x" />
            </div>
            <div className="relative h-11 text-sm">
              <span className="absolute left-3 top-1/2 -translate-y-1/2">
                <MathTex tex="-\infty" />
              </span>
              <span className="absolute left-[26%] top-1/2 -translate-x-1/2 -translate-y-1/2">
                <MathTex tex={survey.critical1.xShortLatex} />
              </span>
              {doubleBar}
              <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-white px-1.5 z-10">
                <MathTex tex={survey.x0Latex} />
              </span>
              <span className="absolute left-[74%] top-1/2 -translate-x-1/2 -translate-y-1/2">
                <MathTex tex={survey.critical2.xShortLatex} />
              </span>
              <span className="absolute right-3 top-1/2 -translate-y-1/2">
                <MathTex tex="+\infty" />
              </span>
            </div>
          </div>

          <div className="grid grid-cols-[56px_1fr] border-b border-slate-800">
            <div className="flex items-center justify-center border-r border-slate-800 py-2 font-bold">
              <MathTex tex="y'" />
            </div>
            <div className="relative h-10 text-base font-medium">
              {doubleBar}
              <span className="absolute left-[16%] top-1/2 -translate-x-1/2 -translate-y-1/2">
                {signs[0]}
              </span>
              <span className="absolute left-[26%] top-1/2 -translate-x-1/2 -translate-y-1/2 text-sm">
                <MathTex tex="0" />
              </span>
              <span className="absolute left-[38%] top-1/2 -translate-x-1/2 -translate-y-1/2">
                {signs[1]}
              </span>
              <span className="absolute left-[62%] top-1/2 -translate-x-1/2 -translate-y-1/2">
                {signs[2]}
              </span>
              <span className="absolute left-[74%] top-1/2 -translate-x-1/2 -translate-y-1/2 text-sm">
                <MathTex tex="0" />
              </span>
              <span className="absolute left-[84%] top-1/2 -translate-x-1/2 -translate-y-1/2">
                {signs[3]}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-[56px_1fr]">
            <div className="flex items-center justify-center border-r border-slate-800 font-bold">
              <MathTex tex="y" />
            </div>
            <div className="relative w-full" style={{ aspectRatio: '600 / 120' }}>
              {doubleBar}
              <svg
                viewBox="0 0 600 120"
                className="absolute inset-0 w-full h-full pointer-events-none"
                aria-hidden="true"
              >
                {segs.map((s, i) => (
                  <g key={i}>
                    <line
                      x1={s.x1}
                      y1={s.y1}
                      x2={s.x2}
                      y2={s.y2}
                      stroke="#1e293b"
                      strokeWidth="1.5"
                    />
                    <polygon points={arrowPolygon(s.x1, s.y1, s.x2, s.y2, 8, 3.6)} fill="#1e293b" />
                  </g>
                ))}
              </svg>
              {labelAt(7, mPos ? BOTTOM : TOP, survey.limNegInfLatex)}
              {labelAt(
                26,
                MID,
                survey.critical1.yShortLatex,
                survey.critical1.kind === 'CD'
                  ? 'font-semibold text-red-700'
                  : 'font-semibold text-emerald-700',
              )}
              {labelAt(43.5, mPos ? BOTTOM : TOP, survey.limLeftLatex)}
              {labelAt(56.5, mPos ? TOP : BOTTOM, survey.limRightLatex)}
              {labelAt(
                74,
                MID,
                survey.critical2.yShortLatex,
                survey.critical2.kind === 'CD'
                  ? 'font-semibold text-red-700'
                  : 'font-semibold text-emerald-700',
              )}
              {labelAt(93, mPos ? TOP : BOTTOM, survey.limPosInfLatex)}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Trường hợp không có cực trị
  const sign = mPos ? '+' : '−';
  const seg1 = shortenSeg(toPx(9), mPos ? BOTTOM : TOP, toPx(42), mPos ? TOP : BOTTOM, 22);
  const seg2 = shortenSeg(toPx(58), mPos ? BOTTOM : TOP, toPx(91), mPos ? TOP : BOTTOM, 22);
  const labelAt = (pct: number, yPx: number, tex: string) => (
    <div
      className="absolute -translate-x-1/2 -translate-y-1/2 text-sm leading-none bg-white/95 px-1 rounded"
      style={{ left: `${pct}%`, top: `${(yPx / 120) * 100}%` }}
    >
      <MathTex tex={tex} />
    </div>
  );

  return (
    <div className="cubic-print-block overflow-x-auto">
      <div className="min-w-[480px] max-w-[660px] mx-auto border-[1.5px] border-slate-800 rounded-sm bg-white text-slate-900">
        <div className="grid grid-cols-[56px_1fr] border-b border-slate-800">
          <div className="flex items-center justify-center border-r border-slate-800 py-2 font-bold">
            <MathTex tex="x" />
          </div>
          <div className="relative h-10 text-sm">
            <span className="absolute left-3 top-1/2 -translate-y-1/2">
              <MathTex tex="-\infty" />
            </span>
            {doubleBar}
            <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-white px-1.5 z-10">
              <MathTex tex={survey.x0Latex} />
            </span>
            <span className="absolute right-3 top-1/2 -translate-y-1/2">
              <MathTex tex="+\infty" />
            </span>
          </div>
        </div>

        <div className="grid grid-cols-[56px_1fr] border-b border-slate-800">
          <div className="flex items-center justify-center border-r border-slate-800 py-2 font-bold">
            <MathTex tex="y'" />
          </div>
          <div className="relative h-10 text-base font-medium">
            {doubleBar}
            <span className="absolute left-[26%] top-1/2 -translate-x-1/2 -translate-y-1/2">
              {sign}
            </span>
            <span className="absolute left-[74%] top-1/2 -translate-x-1/2 -translate-y-1/2">
              {sign}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-[56px_1fr]">
          <div className="flex items-center justify-center border-r border-slate-800 font-bold">
            <MathTex tex="y" />
          </div>
          <div className="relative w-full" style={{ aspectRatio: '600 / 120' }}>
            {doubleBar}
            <svg
              viewBox="0 0 600 120"
              className="absolute inset-0 w-full h-full pointer-events-none"
              aria-hidden="true"
            >
              {[seg1, seg2].map((s, i) => (
                <g key={i}>
                  <line
                    x1={s.x1}
                    y1={s.y1}
                    x2={s.x2}
                    y2={s.y2}
                    stroke="#1e293b"
                    strokeWidth="1.5"
                  />
                  <polygon points={arrowPolygon(s.x1, s.y1, s.x2, s.y2, 8.5, 3.8)} fill="#1e293b" />
                </g>
              ))}
            </svg>
            {labelAt(9, mPos ? BOTTOM : TOP, survey.limNegInfLatex)}
            {labelAt(42, mPos ? TOP : BOTTOM, survey.limLeftLatex)}
            {labelAt(58, mPos ? BOTTOM : TOP, survey.limRightLatex)}
            {labelAt(91, mPos ? TOP : BOTTOM, survey.limPosInfLatex)}
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Đồ thị SVG (có TCĐ, TCX, tâm đối xứng I và cực trị)
// ---------------------------------------------------------------------------

function clipObliqueLine(
  m: number,
  n: number,
  vp: CubicViewport,
): [{ x: number; y: number }, { x: number; y: number }] | null {
  const pts: Array<{ x: number; y: number }> = [];
  const add = (x: number, y: number) => {
    if (
      x >= vp.xMin - 1e-6 &&
      x <= vp.xMax + 1e-6 &&
      y >= vp.yMin - 1e-6 &&
      y <= vp.yMax + 1e-6 &&
      !pts.some((p) => Math.hypot(p.x - x, p.y - y) < 1e-5)
    ) {
      pts.push({ x, y });
    }
  };
  add(vp.xMin, m * vp.xMin + n);
  add(vp.xMax, m * vp.xMax + n);
  if (Math.abs(m) > 1e-9) {
    add((vp.yMin - n) / m, vp.yMin);
    add((vp.yMax - n) / m, vp.yMax);
  }
  if (pts.length < 2) return null;
  pts.sort((u, v) => u.x - v.x);
  return [pts[0]!, pts[pts.length - 1]!];
}

function ObliqueGraphSvg({
  survey,
  viewport,
  onZoom,
  onReset,
}: {
  survey: ObliqueRationalSurveyResult;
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

  const branchPaths = useMemo(
    () =>
      sampleObliqueBranches(survey.coeffs, viewport, 340).map((pts) =>
        pts
          .map((p, i) => `${i === 0 ? 'M' : 'L'}${toPx(p.x).toFixed(2)},${toPy(p.y).toFixed(2)}`)
          .join(' '),
      ),
    [survey.coeffs, viewport],
  );

  const inView = (x: number, y: number) =>
    x >= viewport.xMin - 1e-6 &&
    x <= viewport.xMax + 1e-6 &&
    y >= viewport.yMin - 1e-6 &&
    y <= viewport.yMax + 1e-6;

  const vx = toPx(survey.x0Numeric);
  const vVisible = survey.x0Numeric >= viewport.xMin && survey.x0Numeric <= viewport.xMax;
  const mNum = toNumberF(survey.m);
  const nNum = toNumberF(survey.n);
  const obliqueSeg = clipObliqueLine(mNum, nNum, viewport);

  const dots: Array<{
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
    dots.push({
      key: 'CD',
      x: survey.maxPoint.xNumeric,
      y: survey.maxPoint.yNumeric,
      color: '#dc2626',
      label: `CĐ(${formatViDecimal(survey.maxPoint.xNumeric)}; ${formatViDecimal(survey.maxPoint.yNumeric)})`,
      dx: survey.signM === 'positive' ? -8 : 8,
      dy: -10,
      anchor: survey.signM === 'positive' ? 'end' : 'start',
      project: true,
    });
  }

  if (survey.minPoint && inView(survey.minPoint.xNumeric, survey.minPoint.yNumeric)) {
    dots.push({
      key: 'CT',
      x: survey.minPoint.xNumeric,
      y: survey.minPoint.yNumeric,
      color: '#059669',
      label: `CT(${formatViDecimal(survey.minPoint.xNumeric)}; ${formatViDecimal(survey.minPoint.yNumeric)})`,
      dx: survey.signM === 'positive' ? 8 : -8,
      dy: 17,
      anchor: survey.signM === 'positive' ? 'start' : 'end',
      project: true,
    });
  }

  if (inView(survey.x0Numeric, survey.y0Numeric)) {
    dots.push({
      key: 'I',
      x: survey.x0Numeric,
      y: survey.y0Numeric,
      color: '#7c3aed',
      label: `I(${formatViDecimal(survey.x0Numeric)}; ${formatViDecimal(survey.y0Numeric)})`,
      dx: 8,
      dy: -9,
      anchor: 'start',
      project: false,
    });
  }

  if (survey.yIntercept && inView(0, survey.yIntercept.yNumeric)) {
    const dup = dots.some(
      (d) => Math.abs(d.x) < 1e-4 && Math.abs(d.y - survey.yIntercept!.yNumeric) < 1e-4,
    );
    if (!dup) {
      dots.push({
        key: 'Oy',
        x: 0,
        y: survey.yIntercept.yNumeric,
        color: '#334155',
        label: `(0; ${formatViDecimal(survey.yIntercept.yNumeric)})`,
        dx: 8,
        dy: -7,
        anchor: 'start',
        project: false,
      });
    }
  }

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
    a.download = 'do-thi-ham-b2-b1.svg';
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
          aria-label="Đồ thị hàm số phân thức bậc 2 trên bậc 1"
        >
          <defs>
            <clipPath id="oblique-plot-clip">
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

          {/* Tiệm cận đứng & Tiệm cận xiên */}
          <g
            clipPath="url(#oblique-plot-clip)"
            stroke="#ea580c"
            strokeWidth="1.5"
            strokeDasharray="6 4"
          >
            {vVisible && <line x1={vx} y1={PAD_TOP} x2={vx} y2={PAD_TOP + plotH} />}
            {obliqueSeg && (
              <line
                x1={toPx(obliqueSeg[0].x)}
                y1={toPy(obliqueSeg[0].y)}
                x2={toPx(obliqueSeg[1].x)}
                y2={toPy(obliqueSeg[1].y)}
              />
            )}
          </g>

          <g fontFamily={FONT_MAIN} fontSize="11.5" fontWeight="600" fill="#c2410c">
            {vVisible && (
              <text
                x={Math.min(vx + 5, PAD_LEFT + plotW - 60)}
                y={PAD_TOP + 14}
                stroke="#ffffff"
                strokeWidth="3"
                paintOrder="stroke"
              >
                {`x = ${formatViDecimal(survey.x0Numeric)}`}
              </text>
            )}
            {obliqueSeg && (
              <text
                x={Math.min(
                  Math.max(toPx(obliqueSeg[1].x) - 6, PAD_LEFT + 60),
                  PAD_LEFT + plotW - 6,
                )}
                y={Math.min(
                  Math.max(toPy(obliqueSeg[1].y) + (mNum > 0 ? 16 : -8), PAD_TOP + 16),
                  PAD_TOP + plotH - 8,
                )}
                textAnchor="end"
                stroke="#ffffff"
                strokeWidth="3"
                paintOrder="stroke"
              >
                TCX
              </text>
            )}
          </g>

          {/* Nét đứt gióng cực trị */}
          <g
            clipPath="url(#oblique-plot-clip)"
            stroke="#64748b"
            strokeWidth="1.1"
            strokeDasharray="4 3"
          >
            {dots.map((m) =>
              m.project ? (
                <g key={`proj-${m.key}`}>
                  {xAxisVisible && Math.abs(m.y) > 1e-4 && (
                    <line x1={toPx(m.x)} y1={toPy(m.y)} x2={toPx(m.x)} y2={xAxisY} />
                  )}
                  {yAxisVisible && Math.abs(m.x) > 1e-4 && (
                    <line x1={toPx(m.x)} y1={toPy(m.y)} x2={yAxisX} y2={toPy(m.y)} />
                  )}
                </g>
              ) : null,
            )}
          </g>

          {/* Đường cong hai nhánh */}
          <g clipPath="url(#oblique-plot-clip)">
            {branchPaths.map((d, i) => (
              <path
                key={i}
                d={d}
                fill="none"
                stroke="#1d4ed8"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
          </g>

          {/* Giao điểm Ox */}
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
            {dots.map((m) => {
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
  pS: string,
  qS: string,
): { ok: true; coeffs: ObliqueRationalCoefficients } | { ok: false; error: string } {
  const a = parseFrac(aS);
  const b = parseFrac(bS);
  const c = parseFrac(cS);
  const p = parseFrac(pS);
  const q = parseFrac(qS);
  if (!a) return { ok: false, error: 'Hệ số a không hợp lệ.' };
  if (isZeroF(a)) return { ok: false, error: 'Hệ số a phải khác 0 để tử là tam thức bậc hai.' };
  if (!b) return { ok: false, error: 'Hệ số b không hợp lệ.' };
  if (!c) return { ok: false, error: 'Hệ số c không hợp lệ.' };
  if (!p) return { ok: false, error: 'Hệ số p không hợp lệ.' };
  if (isZeroF(p)) return { ok: false, error: 'Hệ số p phải khác 0 để mẫu là nhị thức bậc nhất.' };
  if (!q) return { ok: false, error: 'Hệ số q không hợp lệ.' };
  const co = { a, b, c, p, q };
  if (isZeroF(computeRemainder(co))) {
    return {
      ok: false,
      error:
        'Tử số chia hết cho mẫu số — hàm suy biến thành đường thẳng, không phải phân thức b2/b1.',
    };
  }
  return { ok: true, coeffs: co };
}

export default function ObliqueRationalSurvey() {
  const [exprInput, setExprInput] = useState(INITIAL_PRESET.expression);
  const [coeffInputs, setCoeffInputs] = useState(INITIAL_PRESET.coeffs);
  const [activePresetId, setActivePresetId] = useState(INITIAL_PRESET.id);
  const [inputError, setInputError] = useState<string | null>(null);
  const [coeffs, setCoeffs] = useState<ObliqueRationalCoefficients>(() => {
    const parsed = parseObliqueExpression(INITIAL_PRESET.expression);
    if (!parsed.ok) throw new Error(parsed.error);
    return parsed.coeffs;
  });
  const [customViewport, setCustomViewport] = useState<CubicViewport | null>(null);

  const survey = useMemo(() => analyzeObliqueRationalFunction(coeffs), [coeffs]);
  const activeViewport = customViewport ?? survey.defaultViewport;

  const applyPreset = (preset: ObliquePreset) => {
    const parsed = parseObliqueExpression(preset.expression);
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
    const parsed = parseObliqueExpression(exprInput);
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
      p: fracToInputString(parsed.coeffs.p),
      q: fracToInputString(parsed.coeffs.q),
    });
    setCustomViewport(null);
  };

  const handleCoeffChange = (key: 'a' | 'b' | 'c' | 'p' | 'q', value: string) => {
    const next = { ...coeffInputs, [key]: value };
    setCoeffInputs(next);
    setActivePresetId('');
    const built = buildCoeffs(next.a, next.b, next.c, next.p, next.q);
    if (!built.ok) {
      setInputError(built.error);
      return;
    }
    setInputError(null);
    setCoeffs(built.coeffs);
    setExprInput(obliqueCoeffsToPlain(built.coeffs));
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
      <section className="cubic-no-print rounded-2xl border border-fuchsia-200 bg-white text-slate-900 shadow-sm overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-fuchsia-100 bg-gradient-to-r from-fuchsia-50 to-purple-50/70 px-5 py-3.5">
          <div>
            <a
              href="/cong-cu/"
              className="inline-flex items-center gap-1 text-xs font-semibold text-fuchsia-800 hover:underline mb-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Quay lại Công cụ
            </a>
            <h1 className="m-0 text-lg sm:text-xl font-extrabold text-slate-900">
              📐 Khảo sát hàm phân thức bậc 2 / bậc 1 (Toán 12)
            </h1>
            <p className="m-0 mt-0.5 text-xs sm:text-sm text-slate-600">
              Nhập hàm <MathTex tex="y = \frac{ax^2 + bx + c}{px + q}" /> (
              <MathTex tex="a \neq 0,\ p \neq 0" />) để khảo sát từng bước chuẩn SGK, tìm tiệm cận
              đứng &amp; tiệm cận xiên, bảng biến thiên, đồ thị, nhận xét và in PDF.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-fuchsia-100 px-3 py-1 text-xs font-bold text-fuchsia-900">
            <Sparkles className="w-3.5 h-3.5" />
            Chuẩn SGK 12
          </span>
        </div>

        <div className="p-4 sm:p-5 flex flex-col gap-4">
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <label htmlFor="oblique-expr-input" className="sr-only">
                Nhập biểu thức hàm phân thức bậc 2 trên bậc 1
              </label>
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-serif italic text-slate-500 text-sm">
                y =
              </span>
              <input
                id="oblique-expr-input"
                type="text"
                value={exprInput}
                onChange={(e) => {
                  setExprInput(e.target.value);
                  if (inputError) setInputError(null);
                }}
                placeholder="(x^2 - 2x + 2)/(x - 1) hoặc x - 1 + 1/(x - 1)"
                className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3 py-2.5 text-sm font-mono text-slate-900 outline-none focus:border-fuchsia-600 focus:ring-2 focus:ring-fuchsia-200"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-fuchsia-700 px-5 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-fuchsia-800 transition-colors cursor-pointer shrink-0"
            >
              Khảo sát
            </button>
          </form>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {(['a', 'b', 'c', 'p', 'q'] as const).map((key) => (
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
                  placeholder={key === 'a' || key === 'p' ? '≠ 0' : '0'}
                />
              </label>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500">Ví dụ SGK:</span>
            {OBLIQUE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                title={preset.hint}
                aria-pressed={activePresetId === preset.id}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  activePresetId === preset.id
                    ? 'border-fuchsia-600 bg-fuchsia-100 text-fuchsia-950'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-fuchsia-300 hover:bg-fuchsia-50'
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
              <MathTex
                tex={`y = ${survey.formulaLatex} = ${survey.separatedLatex}`}
                className="text-base text-slate-900"
              />
            </div>
          )}
        </div>
      </section>

      <article className="cubic-print-sheet rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm p-5 sm:p-8 flex flex-col gap-6">
        <div className="hidden print:flex items-center justify-between border-b border-slate-300 pb-2 text-xs text-slate-500">
          <span className="font-bold text-slate-700">TOAN1.COM — Toán 12</span>
          <span>Khảo sát sự biến thiên và vẽ đồ thị hàm phân thức bậc 2 / bậc 1</span>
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
            <MathTex tex={`D = ${survey.domainLatex}`} />. Chia đa thức ta viết lại:{' '}
            <MathTex tex={`y = ${survey.separatedLatex}`} />.
          </p>
        </section>

        <section className="flex flex-col gap-3">
          <h3 className="m-0 text-base font-bold text-slate-900">2. Sự biến thiên</h3>
          <div className="pl-4 flex flex-col gap-2.5 text-[15px] leading-relaxed">
            <div>
              <p className="m-0 font-semibold text-slate-800">a) Đạo hàm và chiều biến thiên:</p>
              <p className="m-0 mt-1">
                Ta có <MathTex tex={`y' = ${survey.derivativeLatex}`} />.
              </p>
              {survey.caseType === 'two_extrema' && survey.critical1 && survey.critical2 ? (
                <>
                  <p className="m-0 mt-1">
                    Giải{' '}
                    <MathTex tex={`y' = 0 \\Leftrightarrow ${survey.derivativeNumLatex} = 0`} /> có
                    hai nghiệm phân biệt{' '}
                    <MathTex
                      tex={`x_1 = ${survey.critical1.xLatex},\\quad x_2 = ${survey.critical2.xLatex}`}
                    />
                    .
                  </p>
                  <ul className="m-0 mt-1.5 pl-5 list-disc space-y-1">
                    <li>
                      Hàm số <strong>đồng biến</strong> trên{' '}
                      {joinIntervals(survey.increasingIntervals)}.
                    </li>
                    <li>
                      Hàm số <strong>nghịch biến</strong> trên{' '}
                      {joinIntervals(survey.decreasingIntervals)}.
                    </li>
                  </ul>
                </>
              ) : (
                <p className="m-0 mt-1">
                  Phương trình <MathTex tex="y' = 0" /> vô nghiệm, do đó{' '}
                  <MathTex
                    tex={
                      survey.signM === 'positive'
                        ? `y' > 0,\\ \\forall x \\neq ${survey.x0Latex}`
                        : `y' < 0,\\ \\forall x \\neq ${survey.x0Latex}`
                    }
                  />
                  . Vậy hàm số{' '}
                  <strong>{survey.signM === 'positive' ? 'đồng biến' : 'nghịch biến'}</strong> trên{' '}
                  {joinIntervals(
                    survey.signM === 'positive'
                      ? survey.increasingIntervals
                      : survey.decreasingIntervals,
                  )}
                  .
                </p>
              )}
            </div>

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

            <div>
              <p className="m-0 font-semibold text-slate-800">c) Giới hạn và tiệm cận:</p>
              <ul className="m-0 mt-1 pl-5 list-disc space-y-1">
                <li>
                  <MathTex
                    tex={`\\lim_{x \\to -\\infty} y = ${survey.limNegInfLatex}, \\quad \\lim_{x \\to +\\infty} y = ${survey.limPosInfLatex}`}
                  />
                  .
                </li>
                <li>
                  <MathTex
                    tex={`\\lim_{x \\to ${survey.x0Latex}^-} y = ${survey.limLeftLatex}, \\quad \\lim_{x \\to ${survey.x0Latex}^+} y = ${survey.limRightLatex}`}
                  />{' '}
                  nên đường thẳng <MathTex tex={`x = ${survey.x0Latex}`} /> là{' '}
                  <strong>tiệm cận đứng</strong>.
                </li>
                <li>
                  <MathTex
                    tex={`\\lim_{x \\to \\pm\\infty} \\left[y - \\left(${survey.obliqueAsymptoteLatex}\\right)\\right] = 0`}
                  />{' '}
                  nên đường thẳng <MathTex tex={`y = ${survey.obliqueAsymptoteLatex}`} /> là{' '}
                  <strong>tiệm cận xiên</strong>.
                </li>
              </ul>
            </div>

            <div className="pt-1">
              <p className="m-0 mb-2 font-semibold text-slate-800">d) Bảng biến thiên:</p>
              <ObliqueVariationTable survey={survey} />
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
                  Với trục tung <MathTex tex="Oy" />:{' '}
                  {survey.yIntercept ? (
                    <>
                      cho <MathTex tex="x = 0" /> suy ra{' '}
                      <MathTex tex={`y = ${survey.yIntercept.yLatex}`} />, điểm{' '}
                      <MathTex tex={`\\left(0; ${survey.yIntercept.yLatex}\\right)`} />.
                    </>
                  ) : (
                    <>
                      <MathTex tex="x = 0" /> không thuộc tập xác định nên đồ thị{' '}
                      <strong>không cắt</strong> trục <MathTex tex="Oy" />.
                    </>
                  )}
                </li>
                <li>
                  Với trục hoành <MathTex tex="Ox" />:{' '}
                  {survey.xIntercepts.length === 0 ? (
                    <>
                      tử số vô nghiệm nên đồ thị <strong>không cắt</strong> trục{' '}
                      <MathTex tex="Ox" />.
                    </>
                  ) : (
                    <>
                      cho <MathTex tex="y = 0" /> được{' '}
                      {survey.xIntercepts.map((r, i) => (
                        <span key={i}>
                          {i > 0 && '; '}
                          <MathTex tex={`x = ${r.xLatex}`} />
                          {r.multiplicity === 2 && (
                            <span className="text-xs text-slate-500"> (nghiệm kép)</span>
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
              <p className="m-0 font-semibold text-slate-800">b) Tâm đối xứng:</p>
              <p className="m-0 mt-1">
                Giao điểm của tiệm cận đứng và tiệm cận xiên{' '}
                <MathTex tex={`I\\left(${survey.x0Latex}; ${survey.y0Latex}\\right)`} /> là{' '}
                <strong>tâm đối xứng</strong> của đồ thị hàm số.
              </p>
            </div>

            <div className="cubic-print-block">
              <p className="m-0 mb-2 font-semibold text-slate-800">
                c) Bảng giá trị (các điểm đối xứng qua tâm <MathTex tex="I" />
                ):
              </p>
              <div className="overflow-x-auto">
                <table className="w-full max-w-[640px] border-collapse border border-slate-400 text-center text-sm bg-white">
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
                    {survey.caseType === 'two_extrema' && (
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
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="pt-1">
              <p className="m-0 mb-2 font-semibold text-slate-800">d) Hình vẽ đồ thị:</p>
              <ObliqueGraphSvg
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
              <strong>Tâm đối xứng:</strong> đồ thị nhận giao điểm hai tiệm cận{' '}
              <MathTex tex={`I\\left(${survey.x0Latex}; ${survey.y0Latex}\\right)`} /> làm tâm đối
              xứng
              {survey.caseType === 'two_extrema'
                ? ' (đồng thời là trung điểm đoạn nối hai điểm cực trị CĐ và CT).'
                : '.'}
            </li>
            {survey.extremaLineLatex && (
              <li>
                <strong>Đường thẳng qua hai điểm cực trị:</strong>{' '}
                <MathTex tex={`y = ${survey.extremaLineLatex}`} />.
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
