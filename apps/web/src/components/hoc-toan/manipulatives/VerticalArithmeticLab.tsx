import { useState } from 'react';
import type { ManipulativeProps } from './types';

type Operation = '+' | '-' | '×' | ':';

function cleanInput(value: string) {
  const normalized = value.replace(',', '.').replace(/[^\d.]/g, '');
  const firstDot = normalized.indexOf('.');
  if (firstDot < 0) return normalized;
  return normalized.slice(0, firstDot + 1) + normalized.slice(firstDot + 1).replace(/\./g, '');
}

function parseDecimal(value: string) {
  const parsed = Number(value.replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatVi(value: number) {
  const rounded = Number(value.toFixed(6));
  return rounded.toString().replace('.', ',');
}

export default function VerticalArithmeticLab({ spec }: ManipulativeProps) {
  const initialOp = String(spec.initialConfig.op ?? '+') as Operation;
  const [operation, setOperation] = useState<Operation>(initialOp);
  const [a, setA] = useState(String(spec.initialConfig.a ?? '24'));
  const [b, setB] = useState(String(spec.initialConfig.b ?? '13'));
  const first = parseDecimal(a);
  const second = parseDecimal(b);
  const isDecimal = a.includes('.') || a.includes(',') || b.includes('.') || b.includes(',');
  let result = 0;
  let remainder = 0;
  if (operation === '+') result = first + second;
  else if (operation === '-') result = first - second;
  else if (operation === '×') result = first * second;
  else if (second > 0 && !isDecimal) {
    result = Math.floor(first / second);
    remainder = first % second;
  } else if (second > 0) {
    result = first / second;
  }
  const displayResult = isDecimal
    ? formatVi(result)
    : String(result).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

  return (
    <section className="learn-manipulative" aria-label={spec.title}>
      <h3>{spec.title}</h3>
      <p>{spec.prompt}</p>
      <div className="operation-picker" role="group" aria-label="Chọn phép tính">
        {(['+', '-', '×', ':'] as Operation[]).map((op) => (
          <button
            type="button"
            key={op}
            className={op === operation ? 'active' : ''}
            onClick={() => setOperation(op)}
            aria-pressed={op === operation}
          >
            {op}
          </button>
        ))}
      </div>
      <div className="vertical-arithmetic">
        <input
          value={a}
          onChange={(event) => setA(cleanInput(event.target.value))}
          aria-label="Số thứ nhất"
          inputMode="decimal"
        />
        <span>{operation}</span>
        <input
          value={b}
          onChange={(event) => setB(cleanInput(event.target.value))}
          aria-label="Số thứ hai"
          inputMode="decimal"
        />
        <strong aria-live="polite">
          {displayResult}
          {remainder > 0 ? ` dư ${remainder}` : ''}
        </strong>
      </div>
      <p className="vertical-note">
        {isDecimal
          ? 'Căn thẳng dấu phẩy khi cộng, trừ số thập phân.'
          : 'Tính từ phải sang trái, căn chỉnh thẳng cột các hàng.'}
      </p>
      <button
        type="button"
        onClick={() => {
          setA(String(spec.initialConfig.a ?? '24'));
          setB(String(spec.initialConfig.b ?? '13'));
          setOperation(initialOp);
        }}
      >
        Đặt lại
      </button>
    </section>
  );
}
