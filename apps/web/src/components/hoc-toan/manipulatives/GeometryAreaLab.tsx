import { useState } from 'react';
import type { ManipulativeProps } from './types';

const fmt = (value: number) => {
  const trimmed = Number(value.toFixed(6)).toString().replace('.', ',');
  return trimmed;
};

export default function GeometryAreaLab({ spec }: ManipulativeProps) {
  const mode = String(spec.initialConfig.mode ?? 'rectangle');
  const [length, setLength] = useState(Math.max(1, Number(spec.initialConfig.length ?? 5)));
  const [width, setWidth] = useState(Math.max(1, Number(spec.initialConfig.width ?? 3)));
  const [radius, setRadius] = useState(Math.max(1, Number(spec.initialConfig.radius ?? 3)));
  const [base2, setBase2] = useState(
    Math.max(1, Number(spec.initialConfig.base2 ?? Math.max(1, Math.round(length / 2)))),
  );
  const reset = () => {
    setLength(Math.max(1, Number(spec.initialConfig.length ?? 5)));
    setWidth(Math.max(1, Number(spec.initialConfig.width ?? 3)));
    setRadius(Math.max(1, Number(spec.initialConfig.radius ?? 3)));
    setBase2(Math.max(1, Number(spec.initialConfig.base2 ?? 4)));
  };

  if (mode === 'triangle') {
    const area = (length * width) / 2;
    return (
      <section className="learn-manipulative" aria-label={spec.title}>
        <h3>{spec.title}</h3>
        <p>{spec.prompt}</p>
        <svg
          viewBox="0 0 300 150"
          className="shape-preview"
          role="img"
          aria-label={`Hình tam giác đáy ${length} cm cao ${width} cm`}
        >
          <polygon
            points={`40,118 ${40 + length * 16},118 ${40 + (length * 16) / 2},${118 - width * 12}`}
            className="visual-empty"
          />
          <line
            x1={40 + (length * 16) / 2}
            y1={118 - width * 12}
            x2={40 + (length * 16) / 2}
            y2="118"
            className="visual-accent-line"
            strokeDasharray="5 4"
          />
          <text x={40 + (length * 16) / 2} y="136" textAnchor="middle" className="visual-text">
            Đáy {length} cm
          </text>
          <text x={52 + (length * 16) / 2} y={118 - (width * 12) / 2} className="visual-text">
            Cao {width} cm
          </text>
        </svg>
        <div className="fraction-controls">
          <label>
            Đáy{' '}
            <input
              type="number"
              min="1"
              max="20"
              value={length}
              onChange={(event) => setLength(Number(event.target.value) || 1)}
            />{' '}
            cm
          </label>
          <label>
            Chiều cao{' '}
            <input
              type="number"
              min="1"
              max="20"
              value={width}
              onChange={(event) => setWidth(Number(event.target.value) || 1)}
            />{' '}
            cm
          </label>
        </div>
        <strong aria-live="polite">
          Diện tích = {length} × {width} : 2 = {fmt(area)} cm²
        </strong>
        <button type="button" onClick={reset}>
          Đặt lại
        </button>
      </section>
    );
  }

  if (mode === 'trapezoid') {
    const area = ((length + base2) * width) / 2;
    return (
      <section className="learn-manipulative" aria-label={spec.title}>
        <h3>{spec.title}</h3>
        <p>{spec.prompt}</p>
        <svg
          viewBox="0 0 300 150"
          className="shape-preview"
          role="img"
          aria-label={`Hình thang hai đáy ${length} cm và ${base2} cm cao ${width} cm`}
        >
          <polygon
            points={`60,118 ${60 + length * 14},118 ${60 + length * 14 - base2 * 5},${118 - width * 11} ${60 + base2 * 5},${118 - width * 11}`}
            className="visual-empty"
          />
          <line
            x1={150}
            y1={118 - width * 11}
            x2="150"
            y2="118"
            className="visual-accent-line"
            strokeDasharray="5 4"
          />
          <text x="150" y="136" textAnchor="middle" className="visual-text">
            Đáy lớn {length} cm · Đáy bé {base2} cm · Cao {width} cm
          </text>
        </svg>
        <div className="fraction-controls">
          <label>
            Đáy lớn{' '}
            <input
              type="number"
              min="1"
              max="20"
              value={length}
              onChange={(event) => setLength(Number(event.target.value) || 1)}
            />
          </label>
          <label>
            Đáy bé{' '}
            <input
              type="number"
              min="1"
              max="20"
              value={base2}
              onChange={(event) => setBase2(Number(event.target.value) || 1)}
            />
          </label>
          <label>
            Chiều cao{' '}
            <input
              type="number"
              min="1"
              max="20"
              value={width}
              onChange={(event) => setWidth(Number(event.target.value) || 1)}
            />
          </label>
        </div>
        <strong aria-live="polite">
          Diện tích = ({length} + {base2}) × {width} : 2 = {fmt(area)} cm²
        </strong>
        <button type="button" onClick={reset}>
          Đặt lại
        </button>
      </section>
    );
  }

  if (mode === 'circle') {
    const perimeter = 2 * 3.14 * radius;
    const area = 3.14 * radius * radius;
    const scale = Math.min(6, 90 / Math.max(1, radius));
    return (
      <section className="learn-manipulative" aria-label={spec.title}>
        <h3>{spec.title}</h3>
        <p>{spec.prompt}</p>
        <svg
          viewBox="0 0 300 150"
          className="shape-preview"
          role="img"
          aria-label={`Hình tròn bán kính ${radius} cm`}
        >
          <circle cx="150" cy="75" r={radius * scale} className="visual-empty" />
          <line x1="150" y1="75" x2={150 + radius * scale} y2="75" className="visual-accent-line" />
          <circle cx="150" cy="75" r="3" className="visual-filled" />
          <text x={150 + (radius * scale) / 2} y="68" textAnchor="middle" className="visual-text">
            r = {radius} cm
          </text>
        </svg>
        <label>
          Bán kính (cm)
          <input
            type="range"
            min="1"
            max="15"
            value={radius}
            onChange={(event) => setRadius(Number(event.target.value))}
            aria-label="Bán kính"
          />
        </label>
        <strong aria-live="polite">
          Chu vi: {fmt(perimeter)} cm · Diện tích: {fmt(area)} cm²
        </strong>
        <button type="button" onClick={reset}>
          Đặt lại
        </button>
      </section>
    );
  }

  const perimeter = (length + width) * 2;
  const area = length * width;
  return (
    <section className="learn-manipulative" aria-label={spec.title}>
      <h3>{spec.title}</h3>
      <p>{spec.prompt}</p>
      {mode === 'grid' ? (
        <div
          className="area-grid"
          style={{ gridTemplateColumns: `repeat(${length}, 28px)` }}
          aria-label={`Hình chữ nhật ${length} ô nhân ${width} ô`}
        >
          {Array.from({ length: area }, (_, index) => (
            <span key={index} className="area-cell" />
          ))}
        </div>
      ) : (
        <div
          className="area-rectangle"
          style={{ width: `${length * 20}px`, height: `${width * 20}px` }}
          aria-hidden="true"
        />
      )}
      <div className="fraction-controls">
        <label>
          Dài{' '}
          <input
            type="number"
            min="1"
            max="20"
            value={length}
            onChange={(event) => setLength(Number(event.target.value) || 1)}
          />
        </label>
        <label>
          Rộng{' '}
          <input
            type="number"
            min="1"
            max="20"
            value={width}
            onChange={(event) => setWidth(Number(event.target.value) || 1)}
          />
        </label>
      </div>
      <p className="area-results" aria-live="polite">
        <strong>Chu vi: {perimeter} cm</strong>
        <strong>Diện tích: {area} cm²</strong>
      </p>
      {mode === 'grid' && <p className="area-note">Mỗi ô vuông có cạnh 1 cm và diện tích 1 cm².</p>}
      <button type="button" onClick={reset}>
        Đặt lại
      </button>
    </section>
  );
}
