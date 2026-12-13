import { useState } from 'react';
import type { ManipulativeProps } from './types';

function angleName(angle: number) {
  if (angle === 0) return 'góc 0°';
  if (angle < 90) return 'góc nhọn';
  if (angle === 90) return 'góc vuông';
  if (angle < 180) return 'góc tù';
  return 'góc bẹt';
}

export default function AngleAndLinesLab({ spec }: ManipulativeProps) {
  const mode = String(spec.initialConfig.mode ?? 'protractor');
  const [angle, setAngle] = useState(
    Math.max(0, Math.min(180, Number(spec.initialConfig.angle ?? 65))),
  );
  const [offset, setOffset] = useState(
    Math.max(12, Math.min(80, Number(spec.initialConfig.offset ?? 38))),
  );
  const [slant, setSlant] = useState(
    Math.max(0, Math.min(60, Number(spec.initialConfig.slant ?? 30))),
  );
  const rad = (angle * Math.PI) / 180;
  const ex = 130 + Math.cos(rad) * 96;
  const ey = 118 - Math.sin(rad) * 96;

  if (mode === 'lines') {
    const isParallel = offset > 0;
    return (
      <section className="learn-manipulative" aria-label={spec.title}>
        <h3>{spec.title}</h3>
        <p>{spec.prompt}</p>
        <svg
          viewBox="0 0 300 150"
          className="lines-preview"
          role="img"
          aria-label="Hai đường thẳng song song và một cặp vuông góc"
        >
          <line
            x1="20"
            y1={45 - offset / 2}
            x2="280"
            y2={45 - offset / 2}
            className="visual-line visual-line-bold"
          />
          <line
            x1="20"
            y1={45 + offset / 2}
            x2="280"
            y2={45 + offset / 2}
            className="visual-line visual-line-bold"
          />
          <path
            d={`M 52 ${45 + offset / 2} l 8 -8 M 68 45 l -8 8`}
            className="visual-accent-line"
          />
          <line x1="150" y1="95" x2="150" y2="135" className="visual-line" />
          <line x1="110" y1="115" x2="200" y2="115" className="visual-line" />
          <rect x="150" y="103" width="12" height="12" className="visual-empty" />
          <rect x="100" y="103" width="10" height="10" className="visual-empty" />
        </svg>
        <label>
          Khoảng cách hai đường thẳng
          <input
            type="range"
            min="12"
            max="80"
            value={offset}
            onChange={(event) => setOffset(Number(event.target.value))}
            aria-label="Khoảng cách hai đường thẳng"
          />
        </label>
        <strong aria-live="polite">
          Song song: {isParallel ? 'không bao giờ gặp nhau' : ''} · Vuông góc: góc 90°
        </strong>
        <button
          type="button"
          onClick={() => {
            setOffset(Number(spec.initialConfig.offset ?? 38));
            setAngle(Number(spec.initialConfig.angle ?? 90));
          }}
        >
          Đặt lại
        </button>
      </section>
    );
  }

  if (mode === 'parallelogram') {
    const dx = slant;
    const equal = slant >= 48;
    return (
      <section className="learn-manipulative" aria-label={spec.title}>
        <h3>{spec.title}</h3>
        <p>{spec.prompt}</p>
        <svg
          viewBox="0 0 300 150"
          className="lines-preview"
          role="img"
          aria-label="Hình bình hành có thể kéo thành hình thoi"
        >
          <polygon
            points={`${70 + dx},35 ${230},35 ${230 - dx},115 ${70},115`}
            className="visual-empty"
          />
          <text x={150 + dx / 2} y="80" textAnchor="middle" className="visual-emphasis">
            {equal ? 'Hình thoi' : 'Hình bình hành'}
          </text>
          <text x="78" y="28" className="visual-text">
            A
          </text>
          <text x="232" y="28" className="visual-text">
            B
          </text>
          <text x="232" y="130" className="visual-text">
            C
          </text>
          <text x="62" y="130" className="visual-text">
            D
          </text>
          <path d={`M ${92 + dx} 35 l 10 6`} className="visual-accent-line" />
          <path d={`M ${208 - dx} 115 l -10 -6`} className="visual-accent-line" />
        </svg>
        <label>
          Độ nghiêng cạnh bên
          <input
            type="range"
            min="0"
            max="60"
            value={slant}
            onChange={(event) => setSlant(Number(event.target.value))}
            aria-label="Độ nghiêng"
          />
        </label>
        <strong aria-live="polite">
          {equal ? 'Bốn cạnh bằng nhau: hình thoi' : 'Hai cặp cạnh đối song song và bằng nhau'}
        </strong>
        <button type="button" onClick={() => setSlant(Number(spec.initialConfig.slant ?? 30))}>
          Đặt lại
        </button>
      </section>
    );
  }

  return (
    <section className="learn-manipulative" aria-label={spec.title}>
      <h3>{spec.title}</h3>
      <p>{spec.prompt}</p>
      <svg
        viewBox="0 0 300 150"
        className="protractor-preview"
        role="img"
        aria-label={`Thước đo độ đang chỉ ${angle} độ`}
      >
        <path d="M 34 118 A 96 96 0 0 1 226 118" className="protractor-arc" />
        {Array.from({ length: 19 }, (_, index) => {
          const a = (index * 10 * Math.PI) / 180;
          const x1 = 130 + Math.cos(a) * 88;
          const y1 = 118 - Math.sin(a) * 88;
          const x2 = 130 + Math.cos(a) * 96;
          const y2 = 118 - Math.sin(a) * 96;
          return <line key={index} x1={x1} y1={y1} x2={x2} y2={y2} className="visual-line" />;
        })}
        {[0, 45, 90, 135, 180].map((deg) => {
          const a = (deg * Math.PI) / 180;
          return (
            <text
              key={deg}
              x={130 + Math.cos(a) * 74}
              y={122 - Math.sin(a) * 74}
              textAnchor="middle"
              className="visual-text"
            >
              {deg}°
            </text>
          );
        })}
        <line x1="130" y1="118" x2="226" y2="118" className="visual-line visual-line-bold" />
        <line x1="130" y1="118" x2={ex} y2={ey} className="visual-accent-line" />
        <circle cx="130" cy="118" r="4" className="visual-filled" />
        <text x="130" y="140" textAnchor="middle" className="visual-text">
          Tâm thước trùng đỉnh, vạch 0° trùng cạnh góc
        </text>
      </svg>
      <input
        type="range"
        min="0"
        max="180"
        value={angle}
        onChange={(event) => setAngle(Number(event.target.value))}
        aria-label="Số đo góc"
      />
      <strong aria-live="polite">
        {angle}° · {angleName(angle)}
      </strong>
      <button type="button" onClick={() => setAngle(Number(spec.initialConfig.angle ?? 65))}>
        Đặt lại
      </button>
    </section>
  );
}
