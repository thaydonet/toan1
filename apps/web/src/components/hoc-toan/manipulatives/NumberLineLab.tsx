import { useState } from 'react';
import type { ManipulativeProps } from './types';

export default function NumberLineLab({ spec }: ManipulativeProps) {
  const min = Number(spec.initialConfig.min ?? 0);
  const max = Number(spec.initialConfig.max ?? 10);
  const initial = Number(spec.initialConfig.value ?? min);
  const decimals = Math.max(0, Number(spec.initialConfig.decimals ?? 0));
  const configuredStep = Number(spec.initialConfig.step ?? 0);
  const [value, setValue] = useState(initial);
  const step =
    configuredStep > 0
      ? configuredStep
      : decimals > 0
        ? Number((1 / 10 ** decimals).toFixed(6))
        : Math.max(1, Math.ceil((max - min) / 20));
  const format = (n: number) =>
    decimals > 0
      ? n
          .toFixed(decimals)
          .replace(/\.?0+$/, '')
          .replace('.', ',')
      : String(Math.round(n * 1000) / 1000);
  const marks: number[] = [];
  if (step > 0) {
    for (let mark = min; mark <= max + step / 2; mark += step) marks.push(Number(mark.toFixed(6)));
  }
  if (!marks.length || marks[marks.length - 1] !== max) marks.push(max);
  const shownMarks =
    marks.length > 21 ? marks.filter((_, i) => i % Math.ceil(marks.length / 21) === 0) : marks;
  const inputStep = configuredStep > 0 ? configuredStep : step;
  return (
    <section className="learn-manipulative" aria-label={spec.title}>
      <h3>{spec.title}</h3>
      <p>{spec.prompt}</p>
      <input
        type="range"
        min={min}
        max={max}
        step={inputStep}
        value={value}
        onChange={(event) => setValue(Number(event.target.value))}
        aria-label="Vị trí trên tia số"
      />
      <div className="manipulative-number-line" aria-live="polite">
        {shownMarks.map((mark) => (
          <span key={mark} className={Math.abs(mark - value) < inputStep / 2 ? 'active' : ''}>
            {format(mark)}
          </span>
        ))}
      </div>
      <strong>Đang chọn: {format(value)}</strong>
      <button type="button" onClick={() => setValue(initial)}>
        Đặt lại
      </button>
    </section>
  );
}
