import { useState } from 'react';
import type { ManipulativeProps } from './types';

export default function CountingBoard({ spec }: ManipulativeProps) {
  const [count, setCount] = useState(Number(spec.initialConfig.count ?? 0));
  const max = Number(spec.initialConfig.max ?? 10);
  return <section className="learn-manipulative" aria-label={spec.title}><h3>{spec.title}</h3><p>{spec.prompt}</p><div className="manipulative-board" aria-live="polite">{Array.from({ length: max }, (_, i) => <button type="button" className={i < count ? 'filled' : ''} key={i} aria-label={`Ô ${i + 1}`} onClick={() => setCount(i < count ? i : i + 1)}>●</button>)}</div><strong>{count}</strong><div><button type="button" onClick={() => setCount(0)}>Đặt lại</button></div></section>;
}
