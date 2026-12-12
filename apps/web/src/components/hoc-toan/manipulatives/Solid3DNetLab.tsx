import { useState } from 'react';
import type { ManipulativeProps } from './types';

export default function Solid3DNetLab({ spec }: ManipulativeProps) {
  const mode = String(spec.initialConfig.mode ?? 'net');
  const [length, setLength] = useState(Math.max(1, Number(spec.initialConfig.length ?? 4)));
  const [width, setWidth] = useState(Math.max(1, Number(spec.initialConfig.width ?? 3)));
  const [height, setHeight] = useState(Math.max(1, Number(spec.initialConfig.height ?? 2)));
  const [open, setOpen] = useState(0);
  const volume = length * width * height;
  const surface = 2 * (length * width + width * height + height * length);
  const reset = () => {
    setLength(Math.max(1, Number(spec.initialConfig.length ?? 4)));
    setWidth(Math.max(1, Number(spec.initialConfig.width ?? 3)));
    setHeight(Math.max(1, Number(spec.initialConfig.height ?? 2)));
    setOpen(0);
  };

  return (
    <section className="learn-manipulative" aria-label={spec.title}>
      <h3>{spec.title}</h3>
      <p>{spec.prompt}</p>
      {mode === 'cubes' ? (
        <div className="cube-stack" aria-label={`Hình hộp ${length} nhân ${width} nhân ${height} khối lập phương`}>
          {[0, 1].map((deep) => (
            <div className="cube-layer" key={deep}>
              {Array.from({ length: height }, (_, layer) => (
                <div className="cube-row" key={layer} style={{ opacity: 1 - deep * 0.25 }}>
                  {Array.from({ length: length }, (_, i) => <span key={i}>▣</span>)}
                </div>
              ))}
              <span className="cube-layer-label">Lớp {deep + 1}: {length} × {height}</span>
            </div>
          ))}
        </div>
      ) : (
        <svg viewBox="0 0 320 170" className="solid-net-preview" role="img" aria-label={open > 50 ? 'Hình khai triển sáu mặt' : 'Hình hộp chữ nhật đóng'}>
          {open > 50 ? (
            <>
              <rect x="118" y="12" width="84" height="52" className="visual-empty" />
              <rect x="118" y="64" width="84" height="52" className="visual-filled" />
              <rect x="34" y="64" width="84" height="52" className="visual-empty" />
              <rect x="202" y="64" width="84" height="52" className="visual-accent" />
              <rect x="118" y="116" width="84" height="52" className="visual-empty" />
              <text x="160" y="96" textAnchor="middle" className="visual-text-light">Đáy</text>
              <text x="160" y="145" textAnchor="middle" className="visual-text">Mặt bên</text>
            </>
          ) : (
            <>
              <polygon points="96,34 220,34 244,54 120,54" className="visual-accent" />
              <rect x="96" y="54" width="124" height="74" className="visual-filled" />
              <polygon points="220,54 244,54 244,128 220,128" className="visual-empty" />
              <text x="160" y="98" textAnchor="middle" className="visual-text-light">Dài × Rộng × Cao</text>
            </>
          )}
        </svg>
      )}
      <div className="fraction-controls">
        <label>Dài <input type="number" min="1" max="12" value={length} onChange={(event) => setLength(Number(event.target.value) || 1)} /></label>
        <label>Rộng <input type="number" min="1" max="12" value={width} onChange={(event) => setWidth(Number(event.target.value) || 1)} /></label>
        <label>Cao <input type="number" min="1" max="12" value={height} onChange={(event) => setHeight(Number(event.target.value) || 1)} /></label>
      </div>
      {mode !== 'cubes' && (
        <label>
          Mở hình khai triển
          <input type="range" min="0" max="100" value={open} onChange={(event) => setOpen(Number(event.target.value))} aria-label="Mở hình khai triển" />
        </label>
      )}
      <p className="area-results" aria-live="polite">
        <strong>Thể tích: {volume} cm³</strong>
        <strong>Toàn phần: {surface} cm²</strong>
      </p>
      <button type="button" onClick={reset}>Đặt lại</button>
    </section>
  );
}
