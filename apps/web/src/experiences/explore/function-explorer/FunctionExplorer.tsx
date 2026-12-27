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
  computeFunctionView,
  encodeShareParams,
  readNumericParam,
} from '../explore-math';

interface FunctionPreset {
  label: string;
  expr: string;
  a: number;
  b: number;
  c: number;
}

const PRESETS: readonly FunctionPreset[] = [
  { label: 'Sóng sin', expr: 'a*sin(b*x) + c', a: 1.5, b: 1.2, c: 0 },
  { label: 'Parabol', expr: 'a*x^2 + b*x + c', a: 0.4, b: 0, c: -1.5 },
  { label: 'Bậc ba', expr: 'a*x^3 - 3*x + c', a: 0.3, b: 1, c: 0 },
  { label: 'Phân thức 1/(x-b)', expr: 'a/(x - b) + c', a: 1.5, b: 1, c: 0 },
  { label: 'Căn bậc hai', expr: 'a*sqrt(x - b) + c', a: 1.4, b: -2, c: -1 },
];

const DEFAULT_PRESET = PRESETS[0]!;

export default function FunctionExplorer({ manifest }: ExperienceComponentProps) {
  const [expression, setExpression] = useState(DEFAULT_PRESET.expr);
  const [a, setA] = useState(DEFAULT_PRESET.a);
  const [b, setB] = useState(DEFAULT_PRESET.b);
  const [c, setC] = useState(DEFAULT_PRESET.c);
  const [probeX, setProbeX] = useState(1.2);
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
        // Ignore untrusted invalid query expressions cleanly.
      }
    }
    setA(readNumericParam(params, 'a', DEFAULT_PRESET.a, -3, 3));
    setB(readNumericParam(params, 'b', DEFAULT_PRESET.b, -3, 3));
    setC(readNumericParam(params, 'c', DEFAULT_PRESET.c, -3, 3));
    setProbeX(readNumericParam(params, 'x', 1.2, DEFAULT_VIEWPORT.xMin, DEFAULT_VIEWPORT.xMax));
  }, []);

  const view = useMemo(
    () => computeFunctionView(expression, { a, b, c }, DEFAULT_VIEWPORT, probeX),
    [expression, a, b, c, probeX],
  );

  const polylines = useMemo(
    () => (view.ok ? segmentsToPolylines(view.segments, DEFAULT_VIEWPORT) : []),
    [view],
  );

  const updateProbeFromPointer = (clientX: number, clientY: number) => {
    if (!svgRef.current) return;
    const pt = clientToMath(svgRef.current, clientX, clientY, DEFAULT_VIEWPORT);
    setProbeX(Number(clamp(pt.x, DEFAULT_VIEWPORT.xMin, DEFAULT_VIEWPORT.xMax).toFixed(2)));
  };

  const handleReset = () => {
    setExpression(DEFAULT_PRESET.expr);
    setA(DEFAULT_PRESET.a);
    setB(DEFAULT_PRESET.b);
    setC(DEFAULT_PRESET.c);
    setProbeX(1.2);
  };

  const handleShare = async () => {
    if (typeof window === 'undefined') return;
    const query = encodeShareParams({
      expr: expression,
      a: a.toFixed(1),
      b: b.toFixed(1),
      c: c.toFixed(1),
      x: probeX.toFixed(2),
    });
    const shareUrl = `${window.location.pathname}?${query}`;
    window.history.replaceState(null, '', shareUrl);
    try {
      await navigator.clipboard?.writeText(window.location.href);
    } catch {
      // Clipboard may be unavailable in restricted contexts; URL bar is still updated.
    }
    setCopiedNotice(true);
    window.setTimeout(() => setCopiedNotice(false), 2200);
  };

  const probeInDomain = view.ok && Number.isFinite(view.probeY);

  return (
    <div>
      <div className="exp-curiosity">
        <strong>Câu hỏi gợi tò mò:</strong> Khi bạn kéo thanh <code>b</code> trong hàm{' '}
        <code>a/(x - b) + c</code> hay <code>a·sin(b·x) + c</code>, điều gì dịch chuyển theo — hình
        dạng đồ thị hay vị trí đường tiệm cận?
      </div>

      <div className="exp-preset-row" role="group" aria-label="Mẫu hàm số gợi ý">
        {PRESETS.map((preset) => (
          <button
            key={preset.expr}
            type="button"
            className="chip-btn"
            aria-pressed={expression === preset.expr}
            onClick={() => {
              setExpression(preset.expr);
              setA(preset.a);
              setB(preset.b);
              setC(preset.c);
            }}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className="exp-expr-bar">
        <label className="sr-only" htmlFor={exprInputId}>
          Biểu thức hàm số f(x)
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
          placeholder="Ví dụ: a*sin(b*x) + c"
          spellCheck={false}
          autoComplete="off"
        />
      </div>

      {!view.ok && (
        <div className="exp-inline-error" role="alert">
          <strong>Chưa thể vẽ biểu thức:</strong> {view.error}
        </div>
      )}

      <MathBoard2D
        viewport={DEFAULT_VIEWPORT}
        ariaLabel={manifest.accessibleDescription}
        svgRef={svgRef}
        isDragging={isDragging}
        onPointerMove={(e) => {
          if (!isDragging) return;
          updateProbeFromPointer(e.clientX, e.clientY);
        }}
        onPointerUp={() => setIsDragging(false)}
        onPointerCancel={() => setIsDragging(false)}
      >
        {polylines.map((points, idx) => (
          <polyline
            key={`seg-${idx}`}
            fill="none"
            stroke="#56c8ff"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={points}
          />
        ))}

        {probeInDomain && (
          <g>
            <line
              x1={mathToSvgX(probeX, DEFAULT_VIEWPORT)}
              y1={mathToSvgY(0, DEFAULT_VIEWPORT)}
              x2={mathToSvgX(probeX, DEFAULT_VIEWPORT)}
              y2={mathToSvgY(view.probeY, DEFAULT_VIEWPORT)}
              stroke="rgba(84, 214, 160, 0.55)"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
            <circle
              className="exp-drag-handle"
              cx={mathToSvgX(probeX, DEFAULT_VIEWPORT)}
              cy={mathToSvgY(view.probeY, DEFAULT_VIEWPORT)}
              r="9"
              fill="#54d6a0"
              stroke="#07111f"
              strokeWidth="2.5"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                setIsDragging(true);
                updateProbeFromPointer(e.clientX, e.clientY);
              }}
            />
          </g>
        )}
      </MathBoard2D>

      <div className="explorer-readout" aria-live="polite">
        <div className="readout-pill">
          <span className="readout-pill__label">Hoành độ dò x</span>
          <span className="readout-pill__value">{probeX.toFixed(2)}</span>
        </div>
        <div className="readout-pill">
          <span className="readout-pill__label">Giá trị f(x)</span>
          <span className="readout-pill__value">
            {probeInDomain ? view.probeY.toFixed(3) : 'Ngoài miền xác định'}
          </span>
        </div>
        <div className="readout-pill">
          <span className="readout-pill__label">Số nhánh / điểm gián đoạn</span>
          <span className="readout-pill__value">
            {view.ok ? `${view.segments.length} nhánh (${view.domainGaps} điểm loại)` : '—'}
          </span>
        </div>
      </div>

      <div className="explorer-controls">
        <label className="slider-field">
          <span className="slider-field__header">
            <span>Tham số a</span>
            <span className="slider-field__value">{a.toFixed(1)}</span>
          </span>
          <input
            className="slider-input"
            type="range"
            min="-3"
            max="3"
            step="0.1"
            value={a}
            onChange={(e) => setA(Number(e.target.value))}
          />
        </label>

        <label className="slider-field">
          <span className="slider-field__header">
            <span>Tham số b</span>
            <span className="slider-field__value">{b.toFixed(1)}</span>
          </span>
          <input
            className="slider-input"
            type="range"
            min="-3"
            max="3"
            step="0.1"
            value={b}
            onChange={(e) => setB(Number(e.target.value))}
          />
        </label>

        <label className="slider-field">
          <span className="slider-field__header">
            <span>Tham số c</span>
            <span className="slider-field__value">{c.toFixed(1)}</span>
          </span>
          <input
            className="slider-input"
            type="range"
            min="-3"
            max="3"
            step="0.1"
            value={c}
            onChange={(e) => setC(Number(e.target.value))}
          />
        </label>
      </div>

      <div className="explorer-controls" style={{ marginTop: '0.75rem' }}>
        <label className="slider-field">
          <span className="slider-field__header">
            <span>Điểm dò x (hoặc kéo chấm xanh)</span>
            <span className="slider-field__value">{probeX.toFixed(2)}</span>
          </span>
          <input
            className="slider-input"
            type="range"
            min={DEFAULT_VIEWPORT.xMin}
            max={DEFAULT_VIEWPORT.xMax}
            step="0.1"
            value={probeX}
            onChange={(e) => setProbeX(Number(e.target.value))}
          />
        </label>
      </div>

      <div className="exp-mission-box">
        <strong>Nhiệm vụ khám phá:</strong> Chọn mẫu <strong>Phân thức 1/(x-b)</strong>, kéo{' '}
        <code>b = 2</code> rồi di chuyển điểm dò qua vùng <code>x = 2</code> để thấy đường tiệm cận
        đứng tự tách đồ thị thành hai nhánh độc lập.
      </div>

      <details className="exp-details">
        <summary>Công thức &amp; giới hạn toán học</summary>
        <p>
          Biểu thức được parse an toàn bằng cây cú pháp AST trong <code>@toan1/math-engine</code>{' '}
          (tuyệt đối không dùng <code>eval</code>). Các hàm hỗ trợ gồm đa thức, phân thức, lượng
          giác (<code>sin</code>, <code>cos</code>, <code>tan</code>), mũ/logarit (<code>exp</code>,{' '}
          <code>ln</code>) và căn bậc hai (<code>sqrt</code>) trên tập số thực.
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

        <a className="btn btn-ghost" href="/kham-pha/tiep-tuyen-va-dao-ham/">
          Khám phá tiếp: Tiếp tuyến &amp; Đạo hàm →
        </a>
      </div>

      <LabMissionPanel
        manifest={manifest}
        missions={
          [
            {
              id: 'change-param',
              title: 'Thay đổi tham số a, b hoặc c để quan sát đồ thị biến đổi',
              hint: 'Kéo bất kỳ thanh trượt a, b hoặc c khác với giá trị mặc định.',
              completed:
                a !== DEFAULT_PRESET.a || b !== DEFAULT_PRESET.b || c !== DEFAULT_PRESET.c,
            },
            {
              id: 'switch-preset',
              title: 'Khám phá một hàm mẫu khác (Parabol, Bậc ba, Phân thức...)',
              hint: 'Chọn một nút hàm mẫu khác hoặc tự nhập biểu thức mới.',
              completed: expression !== DEFAULT_PRESET.expr,
            },
          ] satisfies LabMission[]
        }
      />
    </div>
  );
}
