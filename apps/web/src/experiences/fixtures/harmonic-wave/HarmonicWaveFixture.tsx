import { useMemo, useState } from 'react';
import { evaluateWave, sampleWavePoints } from '../../../lib/wave-math';
import type { ExperienceComponentProps } from '../../types';

const WIDTH = 640;
const HEIGHT = 300;
const X_MIN = -4;
const X_MAX = 4;
const Y_MIN = -3;
const Y_MAX = 3;

function mapX(x: number): number {
  return ((x - X_MIN) / (X_MAX - X_MIN)) * WIDTH;
}

function mapY(y: number): number {
  return HEIGHT - ((y - Y_MIN) / (Y_MAX - Y_MIN)) * HEIGHT;
}

export default function HarmonicWaveFixture({ manifest }: ExperienceComponentProps) {
  const [amplitude, setAmplitude] = useState(1.2);
  const [frequency, setFrequency] = useState(1.5);

  const primaryPoints = useMemo(() => {
    return sampleWavePoints(amplitude, frequency, 0, X_MIN, X_MAX, 140)
      .map((p) => `${mapX(p.x).toFixed(2)},${mapY(p.y).toFixed(2)}`)
      .join(' ');
  }, [amplitude, frequency]);

  const combinedPoints = useMemo(() => {
    const steps = 140;
    const pts: string[] = [];
    for (let i = 0; i <= steps; i += 1) {
      const x = X_MIN + ((X_MAX - X_MIN) * i) / steps;
      const y = evaluateWave(x, amplitude, frequency, 0) + evaluateWave(x, 0.5, 2, 0);
      pts.push(`${mapX(x).toFixed(2)},${mapY(y).toFixed(2)}`);
    }
    return pts.join(' ');
  }, [amplitude, frequency]);

  return (
    <div>
      <div className="explorer-canvas-wrap">
        <svg
          className="explorer-svg"
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          role="img"
          aria-label={manifest.accessibleDescription}
        >
          <line
            x1={0}
            y1={mapY(0)}
            x2={WIDTH}
            y2={mapY(0)}
            stroke="rgba(180, 210, 245, 0.32)"
            strokeWidth={1.5}
          />
          <line
            x1={mapX(0)}
            y1={0}
            x2={mapX(0)}
            y2={HEIGHT}
            stroke="rgba(180, 210, 245, 0.32)"
            strokeWidth={1.5}
          />
          <polyline
            fill="none"
            stroke="#56c8ff"
            strokeWidth={3}
            strokeLinecap="round"
            points={primaryPoints}
          />
          <polyline
            fill="none"
            stroke="#8b7cff"
            strokeWidth={2}
            strokeDasharray="6 4"
            points={combinedPoints}
          />
        </svg>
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
            min="0.4"
            max="2.0"
            step="0.1"
            value={amplitude}
            onChange={(e) => setAmplitude(Number(e.target.value))}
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
            max="3.5"
            step="0.1"
            value={frequency}
            onChange={(e) => setFrequency(Number(e.target.value))}
          />
        </label>

        <div className="readout-pill">
          <span className="readout-pill__label">Biểu thức chính</span>
          <span className="readout-pill__value">
            {amplitude.toFixed(1)}·sin({frequency.toFixed(1)}x)
          </span>
        </div>
      </div>
    </div>
  );
}
