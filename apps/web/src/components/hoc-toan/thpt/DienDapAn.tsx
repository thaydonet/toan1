import { useState, useEffect, useRef } from 'react';

interface Props {
  index?: number;
  question: string;
  answer: string;
  explanation?: string;
  placeholder?: string;
}

import { generateVariables, evaluateTemplate } from '../../../lib/hoc-toan/thpt/dynamicQuizEvaluator';

function renderMath(el: HTMLElement | null) {
  if (!el) return;
  let attempts = 0;
  const doRender = () => {
    if ((window as any).renderMathInElement) {
      try {
        (window as any).renderMathInElement(el, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '$', right: '$', display: false },
            { left: '\\(', right: '\\)', display: false },
            { left: '\\[', right: '\\]', display: true },
          ],
          throwOnError: false,
        });
      } catch (e) {
        console.error('KaTeX render error:', e);
      }
    } else if (attempts < 10) {
      attempts++;
      setTimeout(doRender, 150);
    }
  };
  setTimeout(doRender, 50);
}

function evalDAData(question: string, answer: string, explanation?: string) {
  const fullText = [question, answer, explanation || ''].join(' ');
  const vars = generateVariables(fullText);
  return {
    question: evaluateTemplate(question, vars),
    answer: evaluateTemplate(answer, vars),
    explanation: explanation ? evaluateTemplate(explanation, vars) : '',
  };
}

export default function DienDapAn({ index, question, answer, explanation, placeholder = 'Nhập đáp án...' }: Props) {
  const [data, setData] = useState(() => evalDAData(question, answer, explanation));
  const [value, setValue] = useState('');
  const [checked, setChecked] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => { renderMath(ref.current); }, [checked, value, data]);
  useEffect(() => { renderMath(ref.current); }, []);

  const correct = value.trim().toLowerCase() === data.answer.trim().toLowerCase();

  function handleCheck() {
    if (value.trim()) {
      setChecked(true);
      renderMath(ref.current);
    }
  }

  function handleReset() {
    setData(evalDAData(question, answer, explanation));
    setValue('');
    setChecked(false);
    setTimeout(() => renderMath(ref.current), 50);
  }

  return (
    <div className="ex-fill" ref={ref}>
      <div className="ex-fill-question">
        {index != null && <span className="ex-fill-index">Câu {index}:</span>}
        <span dangerouslySetInnerHTML={{ __html: data.question }} />
      </div>
      <div className="ex-fill-input-row">
        <input
          className="ex-fill-input"
          type="text"
          placeholder={placeholder}
          value={value}
          onChange={e => setValue(e.target.value)}
          disabled={checked}
          onKeyDown={e => { if (e.key === 'Enter') handleCheck(); }}
        />
        {!checked && (
          <button className="ex-fill-btn" onClick={handleCheck} disabled={!value.trim()}>
            Kiểm tra
          </button>
        )}
      </div>
      {checked && (
        <div className={`ex-feedback ${correct ? 'ex-fb-correct' : 'ex-fb-wrong'}`}>
          <span className="ex-fb-icon">{correct ? '✅' : '❌'}</span>
          <span className="ex-fb-text">
            {correct ? 'Chính xác!' : <>Sai — Đáp án đúng: <strong>{data.answer}</strong></>}
          </span>
          {data.explanation && (
            <div className="ex-fb-explain">
              <span className="ex-fb-label">💡</span>
              <span dangerouslySetInnerHTML={{ __html: data.explanation }} />
            </div>
          )}
          <button className="ex-reset-btn" onClick={handleReset} aria-label="Làm lại câu này">
            🔄 Làm lại
          </button>
        </div>
      )}
      <style>{`
        .ex-fill-index {
          display: inline-block;
          background: #059669;
          color: #fff;
          font-size: 0.75rem;
          font-weight: 800;
          padding: 0.15rem 0.5rem;
          border-radius: 0.4rem;
          margin-right: 0.6rem;
          vertical-align: middle;
        }
        .ex-reset-btn {
          display: inline-flex;
          align-items: center;
          gap: 0.3rem;
          margin-top: 0.55rem;
          padding: 0.3rem 0.85rem;
          border: 1.5px solid currentColor;
          border-radius: 0.45rem;
          background: transparent;
          font-size: 0.8rem;
          font-weight: 600;
          cursor: pointer;
          opacity: 0.8;
          transition: opacity 0.15s, transform 0.15s;
        }
        .ex-reset-btn:hover { opacity: 1; transform: translateY(-1px); }
      `}</style>
    </div>
  );
}
