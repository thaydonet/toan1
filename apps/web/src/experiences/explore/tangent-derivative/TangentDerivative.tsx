import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { clamp, parseExpression } from '@toan1/math-engine';
import {
  MathBoard2D,
  clientToMath,
  mathToSvgX,
  mathToSvgY,
  segmentsToPolylines,
} from '../../../components/experience/MathBoard2D';
import type { ExperienceComponentProps } from '../../types';
import { LabMissionPanel, type LabMission } from '../../../components/kham-pha/LabMissionPanel';
import {
  DEFAULT_VIEWPORT,
  computeTangentView,
  encodeShareParams,
  readNumericParam,
} from '../explore-math';

const PRESETS: readonly { label: string; expr: string; x0: number }[] = [
  { label: 'Bậc ba có cực trị', expr: '0.35*x^3 - 2*x', x0: -0.6 },
  { label: 'Parabol', expr: '0.5*x^2 - 1.5', x0: 1.2 },
  { label: 'Sóng lượng giác', expr: '1.8*sin(x)', x0: 0.7 },
  { label: 'Hàm mũ', expr: 'exp(0.5*x) - 1.5', x0: 0.5 },
  { label: 'Logarit tự nhiên', expr: 'ln(x + 4)', x0: -1.0 },
];

const DEFAULT_CURVE = PRESETS[0]!;

const MONOTONICITY_LABELS = {
  increasing: "Đồng biến (f' > 0)",
  decreasing: "Nghịch biến (f' < 0)",
  stationary: "Điểm dừng / Cực trị (f' ≈ 0)",
  undefined: 'Không xác định tại x₀',
} as const;

export default function TangentDerivative({ manifest }: ExperienceComponentProps) {
  const [expression, setExpression] = useState(DEFAULT_CURVE.expr);
  const [x0, setX0] = useState(DEFAULT_CURVE.x0);
  const [showDerivative, setShowDerivative] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const exprInputId = useId();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const urlExpr = params.get('expr');
    if (urlExpr) {
      try {
        parseExpression(urlExpr);
        setExpression(urlExpr);
      } catch {
        // Ignore invalid URL query expression.
      }
    }
    setX0(readNumericParam(params, 'x0', DEFAULT_CURVE.x0, -5, 5));
  }, []);

  const view = useMemo(
    () => computeTangentView(expression, x0, DEFAULT_VIEWPORT, showDerivative),
    [expression, x0, showDerivative],
  );

  const curveLines = useMemo(
    () => (view.ok ? segmentsToPolylines(view.curveSegments, DEFAULT_VIEWPORT) : []),
    [view],
  );
  const derivLines = useMemo(
    () => (view.ok ? segmentsToPolylines(view.derivativeSegments, DEFAULT_VIEWPORT) : []),
    [view],
  );

  const updateX0FromPointer = (clientX: number, clientY: number) => {
    if (!svgRef.current) return;
    const pt = clientToMath(svgRef.current, clientX, clientY, DEFAULT_VIEWPORT);
    setX0(Number(clamp(pt.x, -5, 5).toFixed(2)));
  };

  const handleReset = () => {
    setExpression(DEFAULT_CURVE.expr);
    setX0(DEFAULT_CURVE.x0);
    setShowDerivative(true);
  };

  const handleShare = async () => {
    if (typeof window === 'undefined') return;
    const query = encodeShareParams({ expr: expression, x0: x0.toFixed(2) });
    window.history.replaceState(null, '', `${window.location.pathname}?${query}`);
    try {
      await navigator.clipboard?.writeText(window.location.href);
    } catch {
      // Clipboard optional
    }
    setCopiedNotice(true);
    window.setTimeout(() => setCopiedNotice(false), 2200);
  };

  const hasValidContact = view.ok && Number.isFinite(view.y0) && Number.isFinite(view.slope);

  return (
    <div>
      <div className="exp-curiosity">
        <strong>Câu hỏi gợi tò mò:</strong> Tại đỉnh hoặc đáy của một đường cong trơn, tiếp tuyến
        nằm ngang ra sao và giá trị đạo hàm <code>f&apos;(x₀)</code> bằng bao nhiêu?
      </div>

      <div className="exp-preset-row" role="group" aria-label="Đường cong mẫu">
        {PRESETS.map((preset) => (
          <button
            key={preset.expr}
            type="button"
            className="chip-btn"
            aria-pressed={expression === preset.expr}
            onClick={() => {
              setExpression(preset.expr);
              setX0(preset.x0);
            }}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className="exp-expr-bar">
        <label className="sr-only" htmlFor={exprInputId}>
          Biểu thức f(x)
        </label>
        <span className="mono" style={{ fontWeight: 700, color: 'var(--accent)' }}>
          f(x) =
        </span>
        <input
          id={exprInputId}
          className="exp-expr-input"
          type="text"
          value={expression}
          onChange={(e) => setExpression(e.target.value)}
          spellCheck={false}
          autoComplete="off"
        />
        <button
          type="button"
          className="chip-btn"
          aria-pressed={showDerivative}
          onClick={() => setShowDerivative((prev) => !prev)}
        >
          {showDerivative ? "Đang hiện f'(x)" : "Hiện đồ thị f'(x)"}
        </button>
      </div>

      {!view.ok && (
        <div className="exp-inline-error" role="alert">
          <strong>Chưa thể tính tiếp tuyến:</strong> {view.error}
        </div>
      )}

      <MathBoard2D
        viewport={DEFAULT_VIEWPORT}
        ariaLabel={manifest.accessibleDescription}
        svgRef={svgRef}
        isDragging={isDragging}
        onPointerMove={(e) => {
          if (!isDragging) return;
          updateX0FromPointer(e.clientX, e.clientY);
        }}
        onPointerUp={() => setIsDragging(false)}
        onPointerCancel={() => setIsDragging(false)}
      >
        {showDerivative &&
          derivLines.map((pts, idx) => (
            <polyline
              key={`deriv-${idx}`}
              fill="none"
              stroke="rgba(255, 196, 107, 0.72)"
              strokeWidth="2"
              strokeDasharray="3 4"
              points={pts}
            />
          ))}

        {curveLines.map((pts, idx) => (
          <polyline
            key={`curve-${idx}`}
            fill="none"
            stroke="#56c8ff"
            strokeWidth="3"
            strokeLinecap="round"
            points={pts}
          />
        ))}

        {hasValidContact && (
          <g>
            <line
              x1={mathToSvgX(view.tangentP1.x, DEFAULT_VIEWPORT)}
              y1={mathToSvgY(view.tangentP1.y, DEFAULT_VIEWPORT)}
              x2={mathToSvgX(view.tangentP2.x, DEFAULT_VIEWPORT)}
              y2={mathToSvgY(view.tangentP2.y, DEFAULT_VIEWPORT)}
              stroke="#8b7cff"
              strokeWidth="2.8"
              strokeDasharray="7 4"
            />
            <circle
              className="exp-drag-handle"
              cx={mathToSvgX(x0, DEFAULT_VIEWPORT)}
              cy={mathToSvgY(view.y0, DEFAULT_VIEWPORT)}
              r="9.5"
              fill="#54d6a0"
              stroke="#07111f"
              strokeWidth="2.5"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                setIsDragging(true);
                updateX0FromPointer(e.clientX, e.clientY);
              }}
            />
          </g>
        )}
      </MathBoard2D>

      <div className="explorer-readout" aria-live="polite">
        <div className="readout-pill">
          <span className="readout-pill__label">Điểm tiếp xúc (x₀, f(x₀))</span>
          <span className="readout-pill__value">
            ({x0.toFixed(2)}, {hasValidContact ? view.y0.toFixed(2) : '—'})
          </span>
        </div>
        <div className="readout-pill">
          <span className="readout-pill__label">Hệ số góc f&apos;(x₀)</span>
          <span className="readout-pill__value">
            {hasValidContact ? view.slope.toFixed(3) : 'Không xác định'}
          </span>
        </div>
        <div className="readout-pill">
          <span className="readout-pill__label">Chiều biến thiên</span>
          <span className="readout-pill__value">
            {view.ok ? MONOTONICITY_LABELS[view.monotonicity] : '—'}
          </span>
        </div>
      </div>

      <div className="explorer-controls">
        <label className="slider-field" style={{ gridColumn: '1 / -1' }}>
          <span className="slider-field__header">
            <span>Kéo điểm tiếp xúc x₀ (hoặc kéo chấm xanh trên đồ thị)</span>
            <span className="slider-field__value">{x0.toFixed(2)}</span>
          </span>
          <input
            className="slider-input"
            type="range"
            min="-5"
            max="5"
            step="0.05"
            value={x0}
            onChange={(e) => setX0(Number(e.target.value))}
          />
        </label>
      </div>

      {view.ok && (
        <div className="exp-mission-box">
          <strong>Đạo hàm tự động:</strong>{' '}
          {view.isSymbolic && view.derivativeFormula ? (
            <>
              <code>f&apos;(x) = {view.derivativeFormula}</code> (tính ký hiệu từ{' '}
              <code>@toan1/math-engine</code>).
            </>
          ) : (
            <>
              Đang dùng xấp xỉ sai phân trung tâm tại điểm này vì hàm chưa hỗ trợ đạo hàm ký hiệu
              trọn miền.
            </>
          )}
        </div>
      )}

      <details className="exp-details">
        <summary>Công thức tiếp tuyến &amp; liên hệ cực trị</summary>
        <p>
          Phương trình tiếp tuyến tại <code>x₀</code> là{' '}
          <code>y = f&apos;(x₀)·(x - x₀) + f(x₀)</code>. Khi <code>f&apos;(x₀) &gt; 0</code> hàm
          đồng biến (tiếp tuyến hướng lên); khi <code>f&apos;(x₀) &lt; 0</code> hàm nghịch biến; tại
          điểm cực trị trơn, đường màu vàng <code>f&apos;(x)</code> cắt trục hoành (
          <code>f&apos;(x₀) = 0</code>).
        </p>
      </details>

      <div className="exp-actions-row">
        <div className="explorer-card__actions">
          <button type="button" className="btn btn-secondary" onClick={handleReset}>
            Đặt lại mặc định
          </button>
          <button type="button" className="btn btn-ghost" onClick={handleShare}>
            {copiedNotice ? 'Đã lưu & sao chép link!' : 'Chia sẻ cấu hình (URL)'}
          </button>
        </div>

        <a className="btn btn-ghost" href="/kham-pha/kham-pha-vector-2d/">
          Khám phá tiếp: Khám phá Vector 2D →
        </a>
      </div>

      <LabMissionPanel
        manifest={manifest}
        missions={
          [
            {
              id: 'stationary',
              title: "Kéo điểm tiếp xúc x₀ tới gần một điểm cực trị (f'(x₀) ≈ 0)",
              hint: 'Trên đường bậc ba mặc định, kéo x₀ về khoảng ±1.38 (hoặc trên Parabol kéo về x₀ = 0).',
              completed:
                view.ok && (view.monotonicity === 'stationary' || Math.abs(view.slope) < 0.08),
            },
            {
              id: 'switch-fn',
              title: 'Khám phá thêm một hàm số khác mặc định',
              hint: 'Nhấn chọn Parabol, Sóng lượng giác, Hàm mũ hoặc Logarit tự nhiên.',
              completed: expression !== DEFAULT_CURVE.expr,
            },
          ] satisfies LabMission[]
        }
      />
    </div>
  );
}
