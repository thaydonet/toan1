import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { clamp, type Vector2D } from '@toan1/math-engine';
import {
  MathBoard2D,
  clientToMath,
  mathToSvgX,
  mathToSvgY,
} from '../../../components/experience/MathBoard2D';
import type { ExperienceComponentProps } from '../../types';
import { LabMissionPanel, type LabMission } from '../../../components/kham-pha/LabMissionPanel';
import {
  DEFAULT_VIEWPORT,
  computeVectorView,
  encodeShareParams,
  readNumericParam,
} from '../explore-math';

type VectorMode = 'sum' | 'difference' | 'pair';

const DEFAULT_U: Vector2D = { x: 3, y: 1.5 };
const DEFAULT_V: Vector2D = { x: -1.5, y: 2.5 };

export default function VectorPlayground({ manifest }: ExperienceComponentProps) {
  const [u, setU] = useState<Vector2D>(DEFAULT_U);
  const [v, setV] = useState<Vector2D>(DEFAULT_V);
  const [mode, setMode] = useState<VectorMode>('sum');
  const [snapGrid, setSnapGrid] = useState(true);
  const [activeDrag, setActiveDrag] = useState<'u' | 'v' | null>(null);
  const [copiedNotice, setCopiedNotice] = useState(false);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const markerUid = useId().replace(/:/g, '');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    setU({
      x: readNumericParam(params, 'ux', DEFAULT_U.x, -5, 5),
      y: readNumericParam(params, 'uy', DEFAULT_U.y, -3.5, 3.5),
    });
    setV({
      x: readNumericParam(params, 'vx', DEFAULT_V.x, -5, 5),
      y: readNumericParam(params, 'vy', DEFAULT_V.y, -3.5, 3.5),
    });
    const m = params.get('mode');
    if (m === 'sum' || m === 'difference' || m === 'pair') {
      setMode(m);
    }
  }, []);

  const view = useMemo(() => computeVectorView(u, v), [u, v]);

  const snapOrRound = (value: number): number => {
    if (snapGrid) {
      return Math.round(value * 2) / 2;
    }
    return Number(value.toFixed(1));
  };

  const updateVectorFromPointer = (target: 'u' | 'v', clientX: number, clientY: number) => {
    if (!svgRef.current) return;
    const pt = clientToMath(svgRef.current, clientX, clientY, DEFAULT_VIEWPORT);
    const nextVec: Vector2D = {
      x: snapOrRound(clamp(pt.x, -5, 5)),
      y: snapOrRound(clamp(pt.y, -3.5, 3.5)),
    };
    if (target === 'u') {
      setU(nextVec);
    } else {
      setV(nextVec);
    }
  };

  const handleReset = () => {
    setU(DEFAULT_U);
    setV(DEFAULT_V);
    setMode('sum');
    setSnapGrid(true);
  };

  const handleShare = async () => {
    if (typeof window === 'undefined') return;
    const query = encodeShareParams({
      ux: u.x,
      uy: u.y,
      vx: v.x,
      vy: v.y,
      mode,
    });
    window.history.replaceState(null, '', `${window.location.pathname}?${query}`);
    try {
      await navigator.clipboard?.writeText(window.location.href);
    } catch {
      // Clipboard optional
    }
    setCopiedNotice(true);
    window.setTimeout(() => setCopiedNotice(false), 2200);
  };

  const ox = mathToSvgX(0, DEFAULT_VIEWPORT);
  const oy = mathToSvgY(0, DEFAULT_VIEWPORT);
  const ux = mathToSvgX(u.x, DEFAULT_VIEWPORT);
  const uy = mathToSvgY(u.y, DEFAULT_VIEWPORT);
  const vx = mathToSvgX(v.x, DEFAULT_VIEWPORT);
  const vy = mathToSvgY(v.y, DEFAULT_VIEWPORT);
  const sx = mathToSvgX(view.sum.x, DEFAULT_VIEWPORT);
  const sy = mathToSvgY(view.sum.y, DEFAULT_VIEWPORT);

  const arrowU = `${markerUid}-u`;
  const arrowV = `${markerUid}-v`;
  const arrowResult = `${markerUid}-res`;

  return (
    <div>
      <div className="exp-curiosity">
        <strong>Câu hỏi gợi tò mò:</strong> Khi hai vector <code>u</code> và <code>v</code> vuông
        góc với nhau (<code>90°</code>), tích vô hướng <code>u · v</code> có giá trị bằng bao nhiêu?
      </div>

      <div className="exp-preset-row" role="group" aria-label="Chế độ hiển thị vector">
        <button
          type="button"
          className="chip-btn"
          aria-pressed={mode === 'sum'}
          onClick={() => setMode('sum')}
        >
          Tổng u + v (Hình bình hành)
        </button>
        <button
          type="button"
          className="chip-btn"
          aria-pressed={mode === 'difference'}
          onClick={() => setMode('difference')}
        >
          Hiệu u - v (Từ v tới u)
        </button>
        <button
          type="button"
          className="chip-btn"
          aria-pressed={mode === 'pair'}
          onClick={() => setMode('pair')}
        >
          Chỉ u và v
        </button>
        <button
          type="button"
          className="chip-btn"
          aria-pressed={snapGrid}
          onClick={() => setSnapGrid((prev) => !prev)}
        >
          {snapGrid ? 'Bắt lưới 0.5: Bật' : 'Bắt lưới 0.5: Tắt'}
        </button>
      </div>

      <MathBoard2D
        viewport={DEFAULT_VIEWPORT}
        ariaLabel={manifest.accessibleDescription}
        svgRef={svgRef}
        isDragging={activeDrag !== null}
        onPointerMove={(e) => {
          if (!activeDrag) return;
          updateVectorFromPointer(activeDrag, e.clientX, e.clientY);
        }}
        onPointerUp={() => setActiveDrag(null)}
        onPointerCancel={() => setActiveDrag(null)}
      >
        <defs>
          <marker
            id={arrowU}
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#56c8ff" />
          </marker>
          <marker
            id={arrowV}
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#8b7cff" />
          </marker>
          <marker
            id={arrowResult}
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#54d6a0" />
          </marker>
        </defs>

        {mode === 'sum' && (
          <g>
            <line
              x1={ux}
              y1={uy}
              x2={sx}
              y2={sy}
              stroke="rgba(139, 124, 255, 0.45)"
              strokeWidth="1.5"
              strokeDasharray="5 4"
            />
            <line
              x1={vx}
              y1={vy}
              x2={sx}
              y2={sy}
              stroke="rgba(86, 200, 255, 0.45)"
              strokeWidth="1.5"
              strokeDasharray="5 4"
            />
            <line
              x1={ox}
              y1={oy}
              x2={sx}
              y2={sy}
              stroke="#54d6a0"
              strokeWidth="3"
              markerEnd={`url(#${arrowResult})`}
            />
            <text
              x={sx + 8}
              y={sy - 8}
              fill="#54d6a0"
              fontSize="13"
              fontWeight="700"
              fontFamily="monospace"
            >
              u+v
            </text>
          </g>
        )}

        {mode === 'difference' && (
          <g>
            <line
              x1={vx}
              y1={vy}
              x2={ux}
              y2={uy}
              stroke="#54d6a0"
              strokeWidth="3"
              markerEnd={`url(#${arrowResult})`}
            />
            <text
              x={(ux + vx) / 2 + 8}
              y={(uy + vy) / 2 - 8}
              fill="#54d6a0"
              fontSize="13"
              fontWeight="700"
              fontFamily="monospace"
            >
              u-v
            </text>
          </g>
        )}

        <line
          x1={ox}
          y1={oy}
          x2={ux}
          y2={uy}
          stroke="#56c8ff"
          strokeWidth="3.2"
          markerEnd={`url(#${arrowU})`}
        />
        <line
          x1={ox}
          y1={oy}
          x2={vx}
          y2={vy}
          stroke="#8b7cff"
          strokeWidth="3.2"
          markerEnd={`url(#${arrowV})`}
        />

        <circle
          className="exp-drag-handle"
          cx={ux}
          cy={uy}
          r="11"
          fill="rgba(86, 200, 255, 0.28)"
          stroke="#56c8ff"
          strokeWidth="2.5"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setActiveDrag('u');
            updateVectorFromPointer('u', e.clientX, e.clientY);
          }}
        />
        <text
          x={ux + 12}
          y={uy - 8}
          fill="#56c8ff"
          fontSize="13"
          fontWeight="700"
          fontFamily="monospace"
        >
          u
        </text>

        <circle
          className="exp-drag-handle"
          cx={vx}
          cy={vy}
          r="11"
          fill="rgba(139, 124, 255, 0.28)"
          stroke="#8b7cff"
          strokeWidth="2.5"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setActiveDrag('v');
            updateVectorFromPointer('v', e.clientX, e.clientY);
          }}
        />
        <text
          x={vx + 12}
          y={vy - 8}
          fill="#c2b8ff"
          fontSize="13"
          fontWeight="700"
          fontFamily="monospace"
        >
          v
        </text>
      </MathBoard2D>

      <div className="explorer-readout" aria-live="polite">
        <div className="readout-pill">
          <span className="readout-pill__label">Độ dài |u| &amp; |v|</span>
          <span className="readout-pill__value">
            {view.magU.toFixed(2)} &amp; {view.magV.toFixed(2)}
          </span>
        </div>
        <div className="readout-pill">
          <span className="readout-pill__label">Tích vô hướng u · v</span>
          <span className="readout-pill__value">
            {view.dot.toFixed(2)} {view.isOrthogonal ? '(Vuông góc!)' : ''}
          </span>
        </div>
        <div className="readout-pill">
          <span className="readout-pill__label">
            {mode === 'difference' ? 'u - v' : 'u + v'} &amp; Góc θ
          </span>
          <span className="readout-pill__value">
            (
            {mode === 'difference'
              ? `${view.difference.x.toFixed(1)}, ${view.difference.y.toFixed(1)}`
              : `${view.sum.x.toFixed(1)}, ${view.sum.y.toFixed(1)}`}
            ) · {view.angleDeg !== null ? `${view.angleDeg.toFixed(1)}°` : '—'}
          </span>
        </div>
      </div>

      <div
        className="explorer-controls"
        style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}
      >
        <label className="slider-field">
          <span className="slider-field__header">
            <span>uₓ</span>
            <span className="slider-field__value">{u.x.toFixed(1)}</span>
          </span>
          <input
            className="slider-input"
            type="range"
            min="-5"
            max="5"
            step="0.5"
            value={u.x}
            onChange={(e) => setU((prev) => ({ ...prev, x: Number(e.target.value) }))}
          />
        </label>

        <label className="slider-field">
          <span className="slider-field__header">
            <span>uᵧ</span>
            <span className="slider-field__value">{u.y.toFixed(1)}</span>
          </span>
          <input
            className="slider-input"
            type="range"
            min="-3.5"
            max="3.5"
            step="0.5"
            value={u.y}
            onChange={(e) => setU((prev) => ({ ...prev, y: Number(e.target.value) }))}
          />
        </label>

        <label className="slider-field">
          <span className="slider-field__header">
            <span>vₓ</span>
            <span className="slider-field__value">{v.x.toFixed(1)}</span>
          </span>
          <input
            className="slider-input"
            type="range"
            min="-5"
            max="5"
            step="0.5"
            value={v.x}
            onChange={(e) => setV((prev) => ({ ...prev, x: Number(e.target.value) }))}
          />
        </label>

        <label className="slider-field">
          <span className="slider-field__header">
            <span>vᵧ</span>
            <span className="slider-field__value">{v.y.toFixed(1)}</span>
          </span>
          <input
            className="slider-input"
            type="range"
            min="-3.5"
            max="3.5"
            step="0.5"
            value={v.y}
            onChange={(e) => setV((prev) => ({ ...prev, y: Number(e.target.value) }))}
          />
        </label>
      </div>

      <div className="exp-mission-box">
        <strong>Nhiệm vụ khám phá:</strong> Đặt <code>u = (3, 1.5)</code>, hãy kéo đầu mũi tên tím{' '}
        <code>v</code> tới <code>(-1.5, 3)</code> hoặc <code>(1.5, -3)</code> để thấy tích vô hướng{' '}
        <code>u · v = 0</code> và góc đạt đúng <code>90.0°</code>.
      </div>

      <details className="exp-details">
        <summary>Công thức vector &amp; tích vô hướng</summary>
        <p>
          Với <code>u = (uₓ, uᵧ)</code> và <code>v = (vₓ, vᵧ)</code>: tổng{' '}
          <code>u + v = (uₓ + vₓ, uᵧ + vᵧ)</code>, tích vô hướng{' '}
          <code>u · v = uₓ·vₓ + uᵧ·vᵧ = |u|·|v|·cos(θ)</code>. Hai vector khác không vuông góc khi
          và chỉ khi <code>u · v = 0</code>.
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

        <a className="btn btn-ghost" href="/kham-pha/kham-pha-ham-so/">
          Khám phá tiếp: Khám phá Hàm số &amp; Tham số →
        </a>
      </div>

      <LabMissionPanel
        manifest={manifest}
        missions={
          [
            {
              id: 'orthogonal',
              title: 'Kéo hai vector u và v vuông góc nhau để thấy u · v = 0',
              hint: 'Thử đặt u = (2; 0) và v = (0; 3), hoặc bất kỳ cặp nào có tích vô hướng xấp xỉ 0.',
              completed: Math.abs(view.dot) < 0.05 && view.magU > 0.5 && view.magV > 0.5,
            },
            {
              id: 'diff-mode',
              title: 'Chuyển sang chế độ hiển thị hiệu u − v',
              hint: 'Nhấn nút chế độ "Hiệu u − v" phía trên mặt phẳng tọa độ.',
              completed: mode === 'difference',
            },
          ] satisfies LabMission[]
        }
      />
    </div>
  );
}
