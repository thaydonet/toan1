import { useEffect, useId, useMemo, useState } from 'react';
import { recordActivity } from '../../lib/local-history';
import { computeTangentSegment, sampleWavePoints } from '../../lib/wave-math';

const VIEW_WIDTH = 640;
const VIEW_HEIGHT = 360;
const X_MIN = -4;
const X_MAX = 4;
const Y_MIN = -3;
const Y_MAX = 3;

const DEFAULT_AMPLITUDE = 1.4;
const DEFAULT_FREQUENCY = 1.2;
const DEFAULT_X0 = 0.8;

function toSvgX(x: number): number {
  return ((x - X_MIN) / (X_MAX - X_MIN)) * VIEW_WIDTH;
}

function toSvgY(y: number): number {
  return VIEW_HEIGHT - ((y - Y_MIN) / (Y_MAX - Y_MIN)) * VIEW_HEIGHT;
}

export function HeroWaveExplorer() {
  const [amplitude, setAmplitude] = useState(DEFAULT_AMPLITUDE);
  const [frequency, setFrequency] = useState(DEFAULT_FREQUENCY);
  const [phase, setPhase] = useState(0);
  const [x0, setX0] = useState(DEFAULT_X0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);

  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncPreference = () => {
      setReducedMotion(media.matches);
      if (media.matches) {
        setIsPlaying(false);
      }
    };
    syncPreference();
    media.addEventListener('change', syncPreference);
    return () => media.removeEventListener('change', syncPreference);
  }, []);

  useEffect(() => {
    if (!isPlaying || reducedMotion) return;

    let frameId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      if (document.hidden) {
        setIsPlaying(false);
        return;
      }
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      setPhase((prev) => (prev + dt * 0.85) % (Math.PI * 2));
      frameId = window.requestAnimationFrame(tick);
    };

    const handleVisibility = () => {
      if (document.hidden) {
        setIsPlaying(false);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    frameId = window.requestAnimationFrame(tick);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.cancelAnimationFrame(frameId);
    };
  }, [isPlaying, reducedMotion]);

  const markInteracted = () => {
    if (!hasInteracted) {
      setHasInteracted(true);
      recordActivity({
        id: 'hero-wave-explorer',
        title: 'Sóng lượng giác & Tiếp tuyến',
        href: '/#hero-explorer',
      });
    }
  };

  const wavePointsAttr = useMemo(() => {
    const pts = sampleWavePoints(amplitude, frequency, phase, X_MIN, X_MAX, 140);
    return pts.map((p) => `${toSvgX(p.x).toFixed(2)},${toSvgY(p.y).toFixed(2)}`).join(' ');
  }, [amplitude, frequency, phase]);

  const tangent = useMemo(
    () => computeTangentSegment(x0, amplitude, frequency, phase, 1.35),
    [x0, amplitude, frequency, phase],
  );

  const handleReset = () => {
    setAmplitude(DEFAULT_AMPLITUDE);
    setFrequency(DEFAULT_FREQUENCY);
    setPhase(0);
    setX0(DEFAULT_X0);
    setIsPlaying(false);
  };

  const gridXs = [-3, -2, -1, 0, 1, 2, 3];
  const gridYs = [-2, -1, 0, 1, 2];

  return (
    <div className="explorer-card" id="hero-explorer">
      <div className="explorer-card__top">
        <span className="badge badge--accent">Mô phỏng trực tiếp · Đồ thị SVG</span>
        <code className="explorer-card__formula">
          f(x) = {amplitude.toFixed(1)}·sin({frequency.toFixed(1)}x + {phase.toFixed(2)})
        </code>
      </div>

      <div className="explorer-canvas-wrap">
        <svg
          className="explorer-svg"
          viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
          role="img"
          aria-labelledby={`${titleId} ${descId}`}
        >
          <title id={titleId}>Đồ thị hàm sóng lượng giác và tiếp tuyến tại điểm x0</title>
          <desc id={descId}>
            Đồ thị f(x) = {amplitude.toFixed(1)} sin({frequency.toFixed(1)}x + {phase.toFixed(2)}).
            Tại x0 = {x0.toFixed(1)}, giá trị hàm là {tangent.y0.toFixed(2)} và hệ số góc tiếp tuyến
            là {tangent.slope.toFixed(2)}.
          </desc>

          {gridXs.map((gx) => (
            <line
              key={`gx-${gx}`}
              x1={toSvgX(gx)}
              y1={0}
              x2={toSvgX(gx)}
              y2={VIEW_HEIGHT}
              stroke={gx === 0 ? 'rgba(100, 200, 220, 0.4)' : 'rgba(100, 200, 220, 0.14)'}
              strokeWidth={gx === 0 ? 1.5 : 1}
            />
          ))}

          {gridYs.map((gy) => (
            <line
              key={`gy-${gy}`}
              x1={0}
              y1={toSvgY(gy)}
              x2={VIEW_WIDTH}
              y2={toSvgY(gy)}
              stroke={gy === 0 ? 'rgba(100, 200, 220, 0.4)' : 'rgba(100, 200, 220, 0.14)'}
              strokeWidth={gy === 0 ? 1.5 : 1}
            />
          ))}

          <polyline
            fill="none"
            stroke="#56c8ff"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={wavePointsAttr}
          />

          <line
            x1={toSvgX(tangent.p1.x)}
            y1={toSvgY(tangent.p1.y)}
            x2={toSvgX(tangent.p2.x)}
            y2={toSvgY(tangent.p2.y)}
            stroke="#8b7cff"
            strokeWidth="2.5"
            strokeDasharray="6 4"
          />

          <line
            x1={toSvgX(x0)}
            y1={toSvgY(0)}
            x2={toSvgX(x0)}
            y2={toSvgY(tangent.y0)}
            stroke="rgba(84, 214, 160, 0.45)"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />

          <circle
            cx={toSvgX(x0)}
            cy={toSvgY(tangent.y0)}
            r="6.5"
            fill="#54d6a0"
            stroke="#062c47"
            strokeWidth="2"
          />
        </svg>
      </div>

      <div className="explorer-readout" aria-live="polite">
        <div className="readout-pill">
          <span className="readout-pill__label">Điểm x₀</span>
          <span className="readout-pill__value" data-testid="readout-x0">
            {x0.toFixed(1)}
          </span>
        </div>
        <div className="readout-pill">
          <span className="readout-pill__label">Giá trị f(x₀)</span>
          <span className="readout-pill__value" data-testid="readout-fx">
            {tangent.y0.toFixed(2)}
          </span>
        </div>
        <div className="readout-pill">
          <span className="readout-pill__label">Độ dốc f&apos;(x₀)</span>
          <span className="readout-pill__value" data-testid="readout-slope">
            {tangent.slope.toFixed(2)}
          </span>
        </div>
      </div>

      <div className="explorer-controls">
        <label className="slider-field">
          <span className="slider-field__header">
            <span>Biên độ (a)</span>
            <span className="slider-field__value">{amplitude.toFixed(1)}</span>
          </span>
          <input
            className="slider-input"
            type="range"
            min="0.5"
            max="2.5"
            step="0.1"
            value={amplitude}
            onChange={(e) => {
              markInteracted();
              setAmplitude(Number(e.target.value));
            }}
          />
        </label>

        <label className="slider-field">
          <span className="slider-field__header">
            <span>Tần số (b)</span>
            <span className="slider-field__value">{frequency.toFixed(1)}</span>
          </span>
          <input
            className="slider-input"
            type="range"
            min="0.5"
            max="3.0"
            step="0.1"
            value={frequency}
            onChange={(e) => {
              markInteracted();
              setFrequency(Number(e.target.value));
            }}
          />
        </label>

        <label className="slider-field">
          <span className="slider-field__header">
            <span>Điểm tiếp xúc (x₀)</span>
            <span className="slider-field__value">{x0.toFixed(1)}</span>
          </span>
          <input
            className="slider-input"
            type="range"
            min="-3.0"
            max="3.0"
            step="0.1"
            value={x0}
            onChange={(e) => {
              markInteracted();
              setX0(Number(e.target.value));
            }}
          />
        </label>
      </div>

      <div className="explorer-card__footer">
        <div className="explorer-card__actions">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={reducedMotion}
            onClick={() => {
              markInteracted();
              setIsPlaying((prev) => !prev);
            }}
          >
            {reducedMotion
              ? 'Chế độ giảm chuyển động'
              : isPlaying
                ? 'Tạm dừng sóng'
                : 'Chạy pha sóng'}
          </button>
          <button type="button" className="btn btn-ghost" onClick={handleReset}>
            Đặt lại
          </button>
        </div>

        <p className="explorer-card__hint">
          Đường nét đứt tím là tiếp tuyến có độ dốc bằng đạo hàm f&apos;(x₀).
        </p>
      </div>
    </div>
  );
}
