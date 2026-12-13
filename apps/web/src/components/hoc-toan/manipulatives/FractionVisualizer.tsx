import { useState } from 'react';
import type { ManipulativeProps } from './types';

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) [x, y] = [y, x % y];
  return x || 1;
}

function reduce(n: number, d: number): [number, number] {
  const g = gcd(n, d);
  return [n / g, d / g];
}

function Bar({ n, d, label }: { n: number; d: number; label: string }) {
  return (
    <div>
      <span className="fraction-label">{label}</span>
      <div
        className="fraction-bar fraction-bar-lg"
        role="img"
        aria-label={`${label}: ${n} phần ${d}`}
      >
        {Array.from({ length: d }, (_, index) => (
          <span key={index} className={index < n ? 'filled' : ''} />
        ))}
      </div>
    </div>
  );
}

export default function FractionVisualizer({ spec }: ManipulativeProps) {
  const mode = String(spec.initialConfig.mode ?? 'bar');
  const [n, setN] = useState(Math.max(0, Number(spec.initialConfig.numerator ?? 1)));
  const [d, setD] = useState(Math.max(1, Number(spec.initialConfig.denominator ?? 4)));
  const [n2, setN2] = useState(Math.max(0, Number(spec.initialConfig.numerator2 ?? 1)));
  const [d2, setD2] = useState(Math.max(1, Number(spec.initialConfig.denominator2 ?? 3)));
  const [k, setK] = useState(Math.max(1, Number(spec.initialConfig.multiplier ?? 2)));
  const [total, setTotal] = useState(Math.max(1, Number(spec.initialConfig.total ?? 20)));
  const [rn, rd] = reduce(n, d);

  const reset = () => {
    setN(Number(spec.initialConfig.numerator ?? 1));
    setD(Number(spec.initialConfig.denominator ?? 4));
    setN2(Number(spec.initialConfig.numerator2 ?? 1));
    setD2(Number(spec.initialConfig.denominator2 ?? 3));
    setK(Number(spec.initialConfig.multiplier ?? 2));
    setTotal(Number(spec.initialConfig.total ?? 20));
  };

  if (mode === 'equivalent') {
    return (
      <section className="learn-manipulative" aria-label={spec.title}>
        <h3>{spec.title}</h3>
        <p>{spec.prompt}</p>
        <Bar n={n} d={d} label={`${n}/${d}`} />
        <Bar n={n * k} d={d * k} label={`${n * k}/${d * k}`} />
        <label>
          Nhân tử và mẫu với
          <input
            type="range"
            min="1"
            max="5"
            value={k}
            onChange={(event) => setK(Number(event.target.value))}
            aria-label="Số nhân"
          />
        </label>
        <strong aria-live="polite">
          {n}/{d} = {n * k}/{d * k}
        </strong>
        <button type="button" onClick={reset}>
          Đặt lại
        </button>
      </section>
    );
  }

  if (mode === 'compare') {
    const left = n * d2;
    const right = n2 * d;
    const sign = left > right ? '>' : left < right ? '<' : '=';
    const lcm = (d * d2) / gcd(d, d2);
    return (
      <section className="learn-manipulative" aria-label={spec.title}>
        <h3>{spec.title}</h3>
        <p>{spec.prompt}</p>
        <Bar n={n} d={d} label={`${n}/${d}`} />
        <Bar n={n2} d={d2} label={`${n2}/${d2}`} />
        <div className="fraction-controls">
          <label>
            Tử số 1{' '}
            <input
              type="number"
              min="0"
              max="12"
              value={n}
              onChange={(event) => setN(Math.max(0, Number(event.target.value) || 0))}
            />
          </label>
          <label>
            Mẫu số 1{' '}
            <input
              type="number"
              min="1"
              max="12"
              value={d}
              onChange={(event) => setD(Math.max(1, Number(event.target.value) || 1))}
            />
          </label>
          <label>
            Tử số 2{' '}
            <input
              type="number"
              min="0"
              max="12"
              value={n2}
              onChange={(event) => setN2(Math.max(0, Number(event.target.value) || 0))}
            />
          </label>
          <label>
            Mẫu số 2{' '}
            <input
              type="number"
              min="1"
              max="12"
              value={d2}
              onChange={(event) => setD2(Math.max(1, Number(event.target.value) || 1))}
            />
          </label>
        </div>
        <strong aria-live="polite">
          {n}/{d} {sign} {n2}/{d2} · Mẫu chung: {lcm}
        </strong>
        <button type="button" onClick={reset}>
          Đặt lại
        </button>
      </section>
    );
  }

  if (mode === 'multiply') {
    const productN = n * n2;
    const productD = d * d2;
    const [pn, pd] = reduce(productN, productD);
    return (
      <section className="learn-manipulative" aria-label={spec.title}>
        <h3>{spec.title}</h3>
        <p>{spec.prompt}</p>
        <div
          className="fraction-grid"
          role="img"
          aria-label={`Lưới nhân ${n}/${d} với ${n2}/${d2}`}
        >
          {Array.from({ length: d2 }, (_, row) => (
            <div className="fraction-grid-row" key={row}>
              {Array.from({ length: d }, (_, col) => (
                <span key={col} className={col < n && row < n2 ? 'cell-filled' : 'cell-empty'} />
              ))}
            </div>
          ))}
        </div>
        <div className="fraction-controls">
          <label>
            Phân số 1:{' '}
            <input
              type="number"
              min="1"
              max="9"
              value={n}
              onChange={(event) => setN(Math.max(1, Number(event.target.value) || 1))}
            />
            /
            <input
              type="number"
              min="1"
              max="9"
              value={d}
              onChange={(event) => setD(Math.max(1, Number(event.target.value) || 1))}
            />
          </label>
          <label>
            Phân số 2:{' '}
            <input
              type="number"
              min="1"
              max="9"
              value={n2}
              onChange={(event) => setN2(Math.max(1, Number(event.target.value) || 1))}
            />
            /
            <input
              type="number"
              min="1"
              max="9"
              value={d2}
              onChange={(event) => setD2(Math.max(1, Number(event.target.value) || 1))}
            />
          </label>
        </div>
        <strong aria-live="polite">
          {n}/{d} × {n2}/{d2} = {productN}/{productD} = {pn}/{pd}
        </strong>
        <button type="button" onClick={reset}>
          Đặt lại
        </button>
      </section>
    );
  }

  if (mode === 'of-number') {
    const unit = total / d;
    const answer = unit * n;
    return (
      <section className="learn-manipulative" aria-label={spec.title}>
        <h3>{spec.title}</h3>
        <p>{spec.prompt}</p>
        <Bar n={n} d={d} label={`${n}/${d} của ${total}`} />
        <div className="fraction-controls">
          <label>
            Tử số{' '}
            <input
              type="number"
              min="1"
              max="12"
              value={n}
              onChange={(event) => setN(Math.max(1, Number(event.target.value) || 1))}
            />
          </label>
          <label>
            Mẫu số{' '}
            <input
              type="number"
              min="1"
              max="12"
              value={d}
              onChange={(event) => setD(Math.max(1, Number(event.target.value) || 1))}
            />
          </label>
          <label>
            Tổng{' '}
            <input
              type="number"
              min="1"
              max="200"
              value={total}
              onChange={(event) => setTotal(Math.max(1, Number(event.target.value) || 1))}
            />
          </label>
        </div>
        <strong aria-live="polite">
          {Number.isInteger(unit)
            ? `${total} : ${d} = ${unit}; ${n} × ${unit} = ${answer}`
            : `${total} không chia hết cho ${d}`}
        </strong>
        <button type="button" onClick={reset}>
          Đặt lại
        </button>
      </section>
    );
  }

  if (mode === 'percent') {
    const [percent, setPercent] = useState(
      Math.max(0, Math.min(100, Number(spec.initialConfig.percent ?? 25))),
    );
    return (
      <section className="learn-manipulative" aria-label={spec.title}>
        <h3>{spec.title}</h3>
        <p>{spec.prompt}</p>
        <div className="percent-grid" role="img" aria-label={`Lưới 100 ô tô ${percent} phần trăm`}>
          {Array.from({ length: 100 }, (_, index) => (
            <span key={index} className={index < percent ? 'filled' : ''} />
          ))}
        </div>
        <label>
          Tỉ số phần trăm
          <input
            type="range"
            min="0"
            max="100"
            value={percent}
            onChange={(event) => setPercent(Number(event.target.value))}
            aria-label="Phần trăm"
          />
        </label>
        <strong aria-live="polite">
          {percent}% = {percent}/100 ={' '}
          {(percent / 100).toFixed(2).replace('.', ',').replace(/,?0+$/, '')}
        </strong>
        <button
          type="button"
          onClick={() =>
            setPercent(Math.max(0, Math.min(100, Number(spec.initialConfig.percent ?? 25))))
          }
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
      <Bar n={n} d={d} label={`${n}/${d}`} />
      <label>
        Tử số
        <input
          type="range"
          min="0"
          max={d}
          value={n}
          onChange={(event) => setN(Number(event.target.value))}
          aria-label="Tử số"
        />
      </label>
      <label>
        Mẫu số
        <input
          type="number"
          min="1"
          max="16"
          value={d}
          onChange={(event) => {
            const next = Math.max(1, Number(event.target.value) || 1);
            setD(next);
            setN(Math.min(n, next));
          }}
          aria-label="Mẫu số"
        />
      </label>
      <strong aria-live="polite">
        {n}/{d}
        {rn !== n || rd !== d ? ` = ${rn}/${rd}` : ''}
      </strong>
      <button type="button" onClick={reset}>
        Đặt lại
      </button>
    </section>
  );
}
