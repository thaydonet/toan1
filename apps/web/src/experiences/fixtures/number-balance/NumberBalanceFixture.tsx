import { useState } from 'react';
import type { ExperienceComponentProps } from '../../types';

const OFFSET = 5;
const TARGET = 12;

export default function NumberBalanceFixture({ manifest }: ExperienceComponentProps) {
  const [xValue, setXValue] = useState(3);
  const leftSide = xValue + OFFSET;
  const diff = leftSide - TARGET;
  const isBalanced = diff === 0;
  const tiltDeg = Math.max(-14, Math.min(14, diff * 2.2));

  return (
    <div>
      <div className="explorer-canvas-wrap" style={{ padding: '1rem' }}>
        <svg
          className="explorer-svg"
          viewBox="0 0 600 220"
          role="img"
          aria-label={manifest.accessibleDescription}
        >
          <polygon points="280,195 320,195 300,150" fill="#172942" stroke="#56c8ff" />
          <g transform={`rotate(${tiltDeg} 300 145)`}>
            <line
              x1="120"
              y1="145"
              x2="480"
              y2="145"
              stroke={isBalanced ? '#54d6a0' : '#56c8ff'}
              strokeWidth="6"
              strokeLinecap="round"
            />
            <rect x="95" y="90" width="130" height="45" rx="10" fill="#101d30" stroke="#56c8ff" />
            <text
              x="160"
              y="118"
              textAnchor="middle"
              fill="#f4f7fb"
              fontSize="18"
              fontFamily="monospace"
            >
              x + {OFFSET} = {leftSide}
            </text>
            <rect x="375" y="90" width="130" height="45" rx="10" fill="#101d30" stroke="#8b7cff" />
            <text
              x="440"
              y="118"
              textAnchor="middle"
              fill="#f4f7fb"
              fontSize="18"
              fontFamily="monospace"
            >
              Mục tiêu: {TARGET}
            </text>
          </g>
        </svg>
      </div>

      <div className="explorer-readout" aria-live="polite">
        <div className="readout-pill">
          <span className="readout-pill__label">Giá trị x</span>
          <span className="readout-pill__value">{xValue}</span>
        </div>
        <div className="readout-pill">
          <span className="readout-pill__label">Vế trái (x + {OFFSET})</span>
          <span className="readout-pill__value">{leftSide}</span>
        </div>
        <div className="readout-pill">
          <span className="readout-pill__label">Trạng thái</span>
          <span
            className="readout-pill__value"
            style={{ color: isBalanced ? 'var(--success)' : 'var(--warning)' }}
          >
            {isBalanced ? 'Cân bằng!' : diff > 0 ? `Dư +${diff}` : `Thiếu ${diff}`}
          </span>
        </div>
      </div>

      <div className="explorer-card__actions">
        {[-2, -1, 1, 2].map((delta) => (
          <button
            key={delta}
            type="button"
            className="btn btn-secondary"
            onClick={() => setXValue((prev) => prev + delta)}
          >
            {delta > 0 ? `+${delta}` : `${delta}`}
          </button>
        ))}
      </div>
    </div>
  );
}
