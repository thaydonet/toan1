import { useState } from 'react';
import type { ManipulativeProps } from './types';

export default function CountingBoard({ spec }: ManipulativeProps) {
  const initialCount = Number(spec.initialConfig.count ?? 4);
  const defaultMax = Number(spec.initialConfig.max ?? 10) > 10 ? 20 : 10;
  const [max, setMax] = useState<10 | 20>(defaultMax);
  const [count, setCount] = useState(Math.min(defaultMax, Math.max(0, initialCount)));
  const [splitAt, setSplitAt] = useState(Math.floor(Math.min(defaultMax, initialCount) / 2));

  const safeSplit = Math.min(count, Math.max(0, splitAt));
  const rest = Math.max(0, count - safeSplit);

  return (
    <section className="learn-manipulative" aria-label={spec.title}>
      <h3>{spec.title}</h3>
      <p>{spec.prompt}</p>
      <div className="operation-picker" role="group" aria-label="Chọn khung đếm">
        <button
          type="button"
          className={max === 10 ? 'active' : ''}
          onClick={() => {
            setMax(10);
            setCount((c) => Math.min(10, c));
          }}
        >
          Khung 10 ô
        </button>
        <button
          type="button"
          className={max === 20 ? 'active' : ''}
          onClick={() => setMax(20)}
        >
          Khung 20 ô (qua 10)
        </button>
      </div>
      <div className="manipulative-board" aria-live="polite">
        {Array.from({ length: max }, (_, i) => {
          const isFilled = i < count;
          const isSecondGroup = isFilled && i >= safeSplit;
          return (
            <button
              type="button"
              className={`${isFilled ? 'filled' : ''} ${isSecondGroup ? 'split-second' : ''}`.trim()}
              key={i}
              aria-label={`Ô ${i + 1}`}
              onClick={() => {
                const next = i < count ? i : i + 1;
                setCount(next);
                if (splitAt > next) setSplitAt(next);
              }}
            >
              {isFilled ? '🍎' : '·'}
            </button>
          );
        })}
      </div>
      {count > 0 && (
        <label>
          Tách thành 2 nhóm ({safeSplit} và {rest}):
          <input
            type="range"
            min="0"
            max={count}
            value={safeSplit}
            onChange={(e) => setSplitAt(Number(e.target.value))}
            aria-label="Thanh chia tách-gộp số"
          />
        </label>
      )}
      <strong aria-live="polite">
        Tổng: {count} {count > 0 ? `(${safeSplit} + ${rest} = ${count})` : ''}
      </strong>
      <div>
        <button
          type="button"
          onClick={() => {
            setCount(initialCount);
            setSplitAt(Math.floor(initialCount / 2));
          }}
        >
          Đặt lại
        </button>
      </div>
    </section>
  );
}
