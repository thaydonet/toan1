import { useState } from 'react';
import type { ManipulativeProps } from './types';

export default function BaseTenBlocks({ spec }: ManipulativeProps) {
  const [value, setValue] = useState(Number(spec.initialConfig.value ?? 0));
  return <section className="learn-manipulative" aria-label={spec.title}><h3>{spec.title}</h3><p>{spec.prompt}</p><div className="manipulative-blocks"><span>▦ × {Math.floor(value / 100)}</span><span>▤ × {Math.floor(value % 100 / 10)}</span><span>▪ × {value % 10}</span></div><input type="number" min="0" value={value} onChange={(e) => setValue(Math.max(0, Number(e.target.value) || 0))} aria-label="Số cần phân tích" /><button type="button" onClick={() => setValue(0)}>Đặt lại</button></section>;
}
