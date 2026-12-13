import { useState } from 'react';
import type { ManipulativeProps } from './types';

export default function MultiplicationArrayLab({ spec }: ManipulativeProps) {
  const mode = String(spec.initialConfig.mode ?? 'array');
  const [rows, setRows] = useState(Math.max(1, Number(spec.initialConfig.rows ?? 3)));
  const [cols, setCols] = useState(Math.max(1, Number(spec.initialConfig.cols ?? 4)));
  const [remainder, setRemainder] = useState(
    Math.max(0, Number(spec.initialConfig.remainder ?? 0)),
  );
  const [cell, setCell] = useState<{ a: number; b: number }>({
    a: Number(spec.initialConfig.factor ?? 6),
    b: 7,
  });

  if (mode === 'table') {
    return (
      <section className="learn-manipulative" aria-label={spec.title}>
        <h3>{spec.title}</h3>
        <p>{spec.prompt}</p>
        <div className="multiplication-table" role="grid" aria-label="Bảng nhân từ 1 đến 9">
          <span className="table-corner">×</span>
          {Array.from({ length: 9 }, (_, index) => (
            <span className="table-head" key={`col-${index}`}>
              {index + 1}
            </span>
          ))}
          {Array.from({ length: 9 }, (_, row) => (
            <div className="table-row" key={`row-${row}`} role="row">
              <span className="table-head">{row + 1}</span>
              {Array.from({ length: 9 }, (_, col) => (
                <button
                  type="button"
                  key={`${row}-${col}`}
                  className={cell.a === row + 1 && cell.b === col + 1 ? 'active' : ''}
                  onClick={() => setCell({ a: row + 1, b: col + 1 })}
                  aria-label={`${row + 1} nhân ${col + 1} bằng ${(row + 1) * (col + 1)}`}
                >
                  {(row + 1) * (col + 1)}
                </button>
              ))}
            </div>
          ))}
        </div>
        <strong className="table-result" aria-live="polite">
          {cell.a} × {cell.b} = {cell.a * cell.b} · {cell.a * cell.b} : {cell.a} = {cell.b}
        </strong>
        <button
          type="button"
          onClick={() => setCell({ a: Number(spec.initialConfig.factor ?? 6), b: 7 })}
        >
          Đặt lại
        </button>
      </section>
    );
  }

  return (
    <section className="learn-manipulative" aria-label={spec.title}>
      <h3>{spec.title}</h3>
      <p>{spec.prompt}</p>
      <div
        className="array-grid"
        style={{ gridTemplateColumns: `repeat(${cols}, 24px)` }}
        aria-label={`${rows} hàng, mỗi hàng ${cols} chấm`}
      >
        {Array.from({ length: rows * cols }, (_, index) => (
          <span key={index}>●</span>
        ))}
      </div>
      {remainder > 0 && (
        <div className="array-remainder" aria-label={`${remainder} chấm dư`}>
          {Array.from({ length: remainder }, (_, index) => (
            <span key={index}>○</span>
          ))}
        </div>
      )}
      <label>
        Hàng{' '}
        <input
          type="number"
          min="1"
          max="20"
          value={rows}
          onChange={(event) => setRows(Number(event.target.value) || 1)}
        />
      </label>
      <label>
        Cột{' '}
        <input
          type="number"
          min="1"
          max="20"
          value={cols}
          onChange={(event) => setCols(Number(event.target.value) || 1)}
        />
      </label>
      <label>
        Dư{' '}
        <input
          type="number"
          min="0"
          max="9"
          value={remainder}
          onChange={(event) => setRemainder(Math.max(0, Number(event.target.value) || 0))}
        />
      </label>
      <strong aria-live="polite">
        {rows} × {cols} = {rows * cols}
        {remainder > 0 ? `, dư ${remainder}` : ''}
      </strong>
      <button
        type="button"
        onClick={() => {
          setRows(1);
          setCols(1);
          setRemainder(0);
        }}
      >
        Đặt lại
      </button>
    </section>
  );
}
