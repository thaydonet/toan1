import { useState } from 'react';
import type { ManipulativeProps } from './types';

const numerals = [
  ['I', 1],
  ['II', 2],
  ['III', 3],
  ['IV', 4],
  ['V', 5],
  ['VI', 6],
  ['VII', 7],
  ['VIII', 8],
  ['IX', 9],
  ['X', 10],
  ['XI', 11],
  ['XII', 12],
  ['XIII', 13],
  ['XIV', 14],
  ['XV', 15],
  ['XVI', 16],
  ['XVII', 17],
  ['XVIII', 18],
  ['XIX', 19],
  ['XX', 20],
] as const;

export default function RomanNumeralLab({ spec }: ManipulativeProps) {
  const initial = Number(spec.initialConfig.value ?? 14);
  const [value, setValue] = useState(Math.min(20, Math.max(1, initial)));
  const symbol = numerals[value - 1]![0];
  return (
    <section className="learn-manipulative" aria-label={spec.title}>
      <h3>{spec.title}</h3>
      <p>{spec.prompt}</p>
      <label>
        Chọn số từ 1 đến 20
        <input
          type="range"
          min="1"
          max="20"
          value={value}
          onChange={(event) => setValue(Number(event.target.value))}
          aria-label="Chọn số"
        />
      </label>
      <div className="roman-cards" aria-live="polite">
        {numerals.map(([text, number]) => (
          <button
            key={text}
            type="button"
            className={number === value ? 'active' : ''}
            onClick={() => setValue(number)}
            aria-label={`${text} là ${number}`}
          >
            <strong>{text}</strong>
            <span>{number}</span>
          </button>
        ))}
      </div>
      <strong className="roman-result">
        {value} = {symbol}
      </strong>
      <button type="button" onClick={() => setValue(Math.min(20, Math.max(1, initial)))}>
        Đặt lại
      </button>
    </section>
  );
}
