import { useState } from 'react';
import type { ManipulativeProps } from './types';

export default function Solid3DNetLab({ spec }: ManipulativeProps) {
  const mode = String(spec.initialConfig.mode ?? 'net');
  const [length, setLength] = useState(Math.max(1, Number(spec.initialConfig.length ?? 4)));
  const [width, setWidth] = useState(Math.max(1, Number(spec.initialConfig.width ?? 3)));
  const [height, setHeight] = useState(Math.max(1, Number(spec.initialConfig.height ?? 2)));
  const [open, setOpen] = useState(0);
  const volume = length * width * height;
  const lateralSurface = 2 * (length + width) * height;
  const surface = lateralSurface + 2 * length * width;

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
        <div
          className="cube-stack"
          aria-label={`Hình hộp ${length} nhân ${width} nhân ${height} khối lập phương`}
        >
          {Array.from({ length: Math.min(3, width) }, (_, deep) => (
            <div className="cube-layer" key={deep}>
              {Array.from({ length: height }, (_, layer) => (
                <div className="cube-row" key={layer} style={{ opacity: 1 - deep * 0.2 }}>
                  {Array.from({ length: length }, (_, i) => (
                    <span key={i}>▣</span>
                  ))}
                </div>
              ))}
              <span className="cube-layer-label">
                Lớp {deep + 1}: {length} × {height}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <svg
          viewBox="0 0 360 190"
          className="solid-net-preview"
          role="img"
          aria-label={open > 50 ? 'Hình khai triển 6 mặt' : 'Hình hộp chữ nhật đóng'}
        >
          {open > 50 ? (
            <>
              {/* Mặt nắp trên */}
              <rect x="130" y="8" width="76" height="40" className="visual-accent" />
              <text x="168" y="32" textAnchor="middle" className="visual-text">
                Nắp
              </text>
              {/* Mặt trái */}
              <rect x="74" y="48" width="56" height="54" className="visual-empty" />
              <text x="102" y="78" textAnchor="middle" className="visual-text">
                Trái
              </text>
              {/* Mặt trước */}
              <rect x="130" y="48" width="76" height="54" className="visual-filled" />
              <text x="168" y="78" textAnchor="middle" className="visual-text-light">
                Trước
              </text>
              {/* Mặt phải */}
              <rect x="206" y="48" width="56" height="54" className="visual-empty" />
              <text x="234" y="78" textAnchor="middle" className="visual-text">
                Phải
              </text>
              {/* Mặt sau */}
              <rect x="262" y="48" width="76" height="54" className="visual-filled" />
              <text x="300" y="78" textAnchor="middle" className="visual-text-light">
                Sau
              </text>
              {/* Mặt đáy dưới */}
              <rect x="130" y="102" width="76" height="40" className="visual-accent" />
              <text x="168" y="126" textAnchor="middle" className="visual-text">
                Đáy
              </text>
              <text x="180" y="172" textAnchor="middle" className="visual-emphasis">
                Hình khai triển đủ 6 mặt
              </text>
            </>
          ) : (
            <>
              <polygon points="106,36 230,36 254,56 130,56" className="visual-accent" />
              <rect x="106" y="56" width="124" height="74" className="visual-filled" />
              <polygon points="230,56 254,56 254,130 230,130" className="visual-empty" />
              <text x="168" y="98" textAnchor="middle" className="visual-text-light">
                {length} × {width} × {height}
              </text>
              <text x="180" y="168" textAnchor="middle" className="visual-emphasis">
                Kéo thanh trượt để mở 6 mặt
              </text>
            </>
          )}
        </svg>
      )}
      <div className="fraction-controls">
        <label>
          Dài{' '}
          <input
            type="number"
            min="1"
            max="12"
            value={length}
            onChange={(event) => setLength(Math.max(1, Number(event.target.value) || 1))}
          />
        </label>
        <label>
          Rộng{' '}
          <input
            type="number"
            min="1"
            max="12"
            value={width}
            onChange={(event) => setWidth(Math.max(1, Number(event.target.value) || 1))}
          />
        </label>
        <label>
          Cao{' '}
          <input
            type="number"
            min="1"
            max="12"
            value={height}
            onChange={(event) => setHeight(Math.max(1, Number(event.target.value) || 1))}
          />
        </label>
      </div>
      {mode !== 'cubes' && (
        <label>
          Mở hình khai triển ({open}%)
          <input
            type="range"
            min="0"
            max="100"
            value={open}
            onChange={(event) => setOpen(Number(event.target.value))}
            aria-label="Mở hình khai triển"
          />
        </label>
      )}
      <p className="area-results" aria-live="polite">
        <strong>S xung quanh: {lateralSurface} cm²</strong>
        <strong>S toàn phần: {surface} cm²</strong>
        <strong>Thể tích: {volume} cm³</strong>
      </p>
      <button type="button" onClick={reset}>
        Đặt lại
      </button>
    </section>
  );
}
