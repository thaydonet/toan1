import { useState, useEffect, useRef } from 'react';

interface Item {
  label: string;
  content: string;
  correct: boolean;
}

interface Props {
  index?: number;
  question: string;
  items: Item[];
  explanation?: string;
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

function evalDSData(question: string, items: Item[], explanation?: string) {
  const fullText = [question, ...items.map(i => i.content), explanation || ''].join(' ');
  const vars = generateVariables(fullText);
  return {
    question: evaluateTemplate(question, vars),
    items: items.map(item => ({
      ...item,
      content: evaluateTemplate(item.content, vars),
    })),
    explanation: explanation ? evaluateTemplate(explanation, vars) : '',
  };
}

export default function CauHoiDungSai({ index, question, items, explanation }: Props) {
  const [data, setData] = useState(() => evalDSData(question, items, explanation));
  const [answers, setAnswers] = useState<(boolean | null)[]>(() => items.map(() => null));
  const [submitted, setSubmitted] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => { renderMath(ref.current); }, [submitted, answers, data]);
  useEffect(() => { renderMath(ref.current); }, []);

  function handleAnswer(idx: number, value: boolean) {
    if (submitted) return;
    const next = [...answers];
    next[idx] = value;
    setAnswers(next);
    renderMath(ref.current);
  }

  const allAnswered = answers.every(a => a !== null);
  const correctCount = submitted ? data.items.filter((item, i) => answers[i] === item.correct).length : 0;
  const total = data.items.length;

  function getResultClass() {
    if (!submitted) return '';
    if (correctCount === total) return 'ds-result--full';
    if (correctCount >= Math.ceil(total / 2)) return 'ds-result--half';
    return 'ds-result--low';
  }

  function handleReset() {
    setData(evalDSData(question, items, explanation));
    setAnswers(items.map(() => null));
    setSubmitted(false);
    setTimeout(() => renderMath(ref.current), 50);
  }

  return (
    <div ref={ref} className="ds-wrap">
      <div className="ds-header">
        <span className="ds-badge">Đúng / Sai</span>
        <div className="ds-question-row">
          {index != null && <span className="ds-index">Câu {index}</span>}
          <span className="ds-question" dangerouslySetInnerHTML={{ __html: data.question }} />
        </div>
      </div>
      <div className="ds-items">
        {data.items.map((item, i) => {
          const val = answers[i];
          let cls = 'ds-item';
          if (submitted) {
            cls += val === item.correct ? ' ds-item--ok' : ' ds-item--err';
          }
          return (
            <div key={i} className={cls}>
              <span className="ds-label">{item.label})</span>
              <span className="ds-content" dangerouslySetInnerHTML={{ __html: item.content }} />
              <div className="ds-btns">
                <button
                  className={`ds-btn ds-btn--true${val === true ? ' ds-btn--picked' : ''}${submitted && item.correct === true ? ' ds-btn--correct' : ''}${submitted && val === true && !item.correct ? ' ds-btn--wrong' : ''}`}
                  onClick={() => handleAnswer(i, true)}
                  disabled={submitted}
                >
                  Đúng
                </button>
                <button
                  className={`ds-btn ds-btn--false${val === false ? ' ds-btn--picked' : ''}${submitted && item.correct === false ? ' ds-btn--correct' : ''}${submitted && val === false && item.correct ? ' ds-btn--wrong' : ''}`}
                  onClick={() => handleAnswer(i, false)}
                  disabled={submitted}
                >
                  Sai
                </button>
              </div>
              {submitted && <span className="ds-tick">{val === item.correct ? '✅' : '❌'}</span>}
            </div>
          );
        })}
      </div>
      {!submitted && (
        <button className="ds-submit" disabled={!allAnswered} onClick={() => { setSubmitted(true); renderMath(ref.current); }}>
          Nộp bài
        </button>
      )}
      {submitted && (
        <div className={`ds-result ${getResultClass()}`}>
          <div className="ds-score">
            {correctCount}/{total} — {correctCount === total ? 'Hoàn hảo!' : correctCount >= Math.ceil(total / 2) ? 'Khá tốt!' : 'Cần cố gắng hơn!'}
          </div>
          {data.explanation && <div className="ds-explain" dangerouslySetInnerHTML={{ __html: data.explanation }} />}
          <button className="ds-reset-btn" onClick={handleReset} aria-label="Làm lại câu này">
            🔄 Làm lại
          </button>
        </div>
      )}
      <style>{`
        .ds-wrap {
          border: 2px solid #a5b4fc;
          border-radius: 0.85rem;
          margin: 1rem 0;
          overflow: hidden;
          background: var(--ds-bg, #f5f3ff);
        }
        [data-theme="dark"] .ds-wrap { --ds-bg: #13111f; border-color: #4338ca; }
        .ds-header {
          display: flex;
          flex-direction: column;
          gap: 0.6rem;
          padding: 1rem 1.25rem;
          background: linear-gradient(135deg, #6366f1, #4f46e5);
          color: #fff;
        }
        .ds-question-row {
          display: flex;
          align-items: flex-start;
          gap: 0.75rem;
        }
        .ds-index {
          background: rgba(255, 255, 255, 0.2);
          border: 1px solid rgba(255, 255, 255, 0.4);
          padding: 0.1rem 0.6rem;
          border-radius: 0.4rem;
          font-size: 0.8rem;
          font-weight: 800;
          white-space: nowrap;
          margin-top: 0.1rem;
        }
        .ds-badge {
          display: inline-block;
          background: rgba(255,255,255,0.22);
          border-radius: 0.4rem;
          font-size: 0.72rem;
          font-weight: 700;
          letter-spacing: 0.08em;
          padding: 0.15rem 0.5rem;
          width: fit-content;
          text-transform: uppercase;
        }
        .ds-question {
          font-size: 1rem;
          font-weight: 600;
          line-height: 1.5;
          flex: 1;
        }
        .ds-items {
          padding: 0.75rem 1.25rem;
          display: flex;
          flex-direction: column;
          gap: 0.6rem;
        }
        .ds-item {
          display: flex;
          align-items: center;
          gap: 0.55rem;
          padding: 0.55rem 0.75rem;
          border-radius: 0.55rem;
          border: 1.5px solid #e0e7ff;
          background: #fff;
          transition: border-color 0.2s;
          flex-wrap: wrap;
        }
        [data-theme="dark"] .ds-item { background: #1e1b33; border-color: #312e6a; }
        .ds-item--ok { border-color: #22c55e !important; background: #f0fdf4 !important; }
        .ds-item--err { border-color: #ef4444 !important; background: #fef2f2 !important; }
        [data-theme="dark"] .ds-item--ok { background: #052e16 !important; }
        [data-theme="dark"] .ds-item--err { background: #2d0a0a !important; }
        .ds-label {
          font-weight: 800;
          font-size: 0.9rem;
          color: #4f46e5;
          min-width: 1.2rem;
        }
        [data-theme="dark"] .ds-label { color: #a5b4fc; }
        .ds-content {
          flex: 1;
          font-size: 0.9rem;
          line-height: 1.5;
          min-width: 0;
        }
        .ds-btns { display: flex; gap: 0.4rem; flex-shrink: 0; }
        .ds-btn {
          padding: 0.3rem 0.85rem;
          border-radius: 0.4rem;
          font-size: 0.82rem;
          font-weight: 700;
          border: 2px solid transparent;
          cursor: pointer;
          transition: all 0.15s;
        }
        .ds-btn--true { background: #e0f2fe; color: #0369a1; border-color: #bae6fd; }
        .ds-btn--false { background: #fee2e2; color: #b91c1c; border-color: #fecaca; }
        .ds-btn--true.ds-btn--picked { background: #0284c7; color: #fff; border-color: #0284c7; }
        .ds-btn--false.ds-btn--picked { background: #dc2626; color: #fff; border-color: #dc2626; }
        .ds-btn--correct { box-shadow: 0 0 0 2px #16a34a; }
        .ds-btn--wrong { box-shadow: 0 0 0 2px #dc2626; }
        .ds-btn:disabled { cursor: not-allowed; opacity: 0.85; }
        .ds-tick { font-size: 1rem; flex-shrink: 0; }
        .ds-submit {
          display: block;
          width: calc(100% - 2.5rem);
          margin: 0 1.25rem 1.1rem;
          padding: 0.65rem 1rem;
          background: linear-gradient(135deg, #6366f1, #4f46e5);
          color: #fff;
          border: none;
          border-radius: 0.55rem;
          font-size: 0.9rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s;
          box-shadow: 0 3px 10px rgba(99,102,241,0.3);
        }
        .ds-submit:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow: 0 5px 18px rgba(99,102,241,0.4);
        }
        .ds-submit:disabled { opacity: 0.55; cursor: not-allowed; transform: none; }
        .ds-result {
          margin: 0 1.25rem 1.1rem;
          padding: 0.75rem 1rem;
          border-radius: 0.55rem;
          font-size: 0.9rem;
          display: flex;
          flex-direction: column;
          gap: 0.4rem;
        }
        .ds-result--full { background: #f0fdf4; border: 1.5px solid #22c55e; color: #15803d; }
        .ds-result--half { background: #fefce8; border: 1.5px solid #eab308; color: #854d0e; }
        .ds-result--low  { background: #fef2f2; border: 1.5px solid #ef4444; color: #991b1b; }
        [data-theme="dark"] .ds-result--full { background: #052e16; color: #4ade80; }
        [data-theme="dark"] .ds-result--half { background: #1c1507; color: #facc15; }
        [data-theme="dark"] .ds-result--low  { background: #2d0a0a; color: #f87171; }
        .ds-score { font-weight: 700; font-size: 0.95rem; }
        .ds-explain { font-size: 0.85rem; line-height: 1.6; margin-top: 0.25rem; opacity: 0.9; }
        .ds-reset-btn {
          display: inline-flex;
          align-items: center;
          gap: 0.3rem;
          margin-top: 0.5rem;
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
        .ds-reset-btn:hover { opacity: 1; transform: translateY(-1px); }
      `}</style>
    </div>
  );
}
