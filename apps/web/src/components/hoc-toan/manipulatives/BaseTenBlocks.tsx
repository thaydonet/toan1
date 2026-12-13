import { useState } from 'react';
import type { ManipulativeProps } from './types';

export default function BaseTenBlocks({ spec }: ManipulativeProps) {
  const initialValue = Math.max(0, Math.min(999, Number(spec.initialConfig.value ?? 25)));
  const [value, setValue] = useState(initialValue);

  const hundreds = Math.floor(value / 100);
  const tens = Math.floor((value % 100) / 10);
  const ones = value % 10;

  const adjust = (delta: number) => {
    setValue((prev) => Math.max(0, Math.min(999, prev + delta)));
  };

  return (
    <section className="learn-manipulative" aria-label={spec.title}>
      <h3>{spec.title}</h3>
      <p>{spec.prompt}</p>
      <div className="manipulative-blocks" aria-live="polite">
        <div className="block-group">
          <small>Trăm ({hundreds})</small>
          <div>
            {hundreds > 0
              ? Array.from({ length: hundreds }, (_, i) => (
                  <span key={i} className="block-hundred" title="100">
                    100
                  </span>
                ))
              : '—'}
          </div>
        </div>
        <div className="block-group">
          <small>Chục ({tens})</small>
          <div>
            {tens > 0
              ? Array.from({ length: tens }, (_, i) => (
                  <span key={i} className="block-ten" title="10">
                    10
                  </span>
                ))
              : '—'}
          </div>
        </div>
        <div className="block-group">
          <small>Đơn vị ({ones})</small>
          <div>
            {ones > 0
              ? Array.from({ length: ones }, (_, i) => (
                  <span key={i} className="block-one" title="1">
                    1
                  </span>
                ))
              : '—'}
          </div>
        </div>
      </div>
      <div className="operation-picker" role="group" aria-label="Thêm hoặc bớt khối">
        <button type="button" onClick={() => adjust(100)}>
          +100
        </button>
        <button type="button" onClick={() => adjust(10)}>
          +10
        </button>
        <button type="button" onClick={() => adjust(1)}>
          +1
        </button>
        <button type="button" onClick={() => adjust(-1)}>
          -1
        </button>
        <button type="button" onClick={() => adjust(-10)}>
          -10
        </button>
      </div>
      <div className="learn-actions">
        <input
          type="number"
          min="0"
          max="999"
          value={value}
          onChange={(e) => setValue(Math.max(0, Math.min(999, Number(e.target.value) || 0)))}
          aria-label="Số cần phân tích"
        />
        <strong>
          {value} = {hundreds} trăm + {tens} chục + {ones} đơn vị
        </strong>
        <button type="button" onClick={() => setValue(initialValue)}>
          Đặt lại
        </button>
      </div>
    </section>
  );
}
