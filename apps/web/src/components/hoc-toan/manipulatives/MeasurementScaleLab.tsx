import { useState } from 'react';
import type { ManipulativeProps } from './types';

export default function MeasurementScaleLab({ spec }: ManipulativeProps) {
  const unit = String(spec.initialConfig.unit ?? 'cm');
  const min = Number(spec.initialConfig.min ?? 0);
  const max = Number(spec.initialConfig.max ?? 100);
  const step = Math.max(1, Number(spec.initialConfig.step ?? 1));
  const label = String(spec.initialConfig.label ?? 'Số đo');
  const mode = String(spec.initialConfig.mode ?? 'scale');
  const initial = Number(spec.initialConfig.value ?? 5);
  const [value, setValue] = useState(initial);
  const format = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const percent = Math.max(0, Math.min(100, ((value - min) / Math.max(1, max - min)) * 100));

  return (
    <section className="learn-manipulative" aria-label={spec.title}>
      <h3>{spec.title}</h3>
      <p>{spec.prompt}</p>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => setValue(Number(event.target.value))}
        aria-label={label}
      />
      <strong className="measure-result" aria-live="polite">
        {format(value)} {unit}
      </strong>

      {mode === 'ladder' && Array.isArray(spec.initialConfig.chain) && (
        <div
          className="unit-ladder"
          aria-label={`Thang quy đổi: ${(spec.initialConfig.chain as string[]).join(' đến ')}`}
        >
          {(spec.initialConfig.chain as string[]).map((unitName, index, chain) => (
            <span key={unitName}>
              <span className="unit-step">{unitName}</span>
              {index < chain.length - 1 && <span className="unit-arrow">→</span>}
            </span>
          ))}
        </div>
      )}

      {mode === 'thermometer' && (
        <div className="thermometer" aria-hidden="true">
          <div className="thermometer-column">
            <div className="thermometer-mercury" style={{ height: `${percent}%` }} />
          </div>
          <div className="thermometer-scale">
            <span>{max} °C</span>
            <span>0 °C</span>
            <span>{min} °C</span>
          </div>
        </div>
      )}

      {mode === 'money' && (
        <div className="money-tray" aria-label={`Khay tiền có ${format(value)} đồng`}>
          {(() => {
            let remaining = value;
            return [50000, 20000, 10000, 5000, 2000, 1000]
              .map((note) => {
                const count = Math.floor(remaining / note);
                remaining -= count * note;
                return { note, count };
              })
              .filter((item) => item.count > 0)
              .map((item) => (
                <span className="money-note" key={item.note}>
                  {format(item.note)} × {item.count}
                </span>
              ));
          })()}
        </div>
      )}

      <div className="measurement-ticks" aria-hidden="true">
        {Array.from({ length: 11 }, (_, index) => (
          <span key={index}>{format(Math.round(min + ((max - min) / 10) * index))}</span>
        ))}
      </div>
      <button type="button" onClick={() => setValue(initial)}>
        Đặt lại
      </button>
    </section>
  );
}
