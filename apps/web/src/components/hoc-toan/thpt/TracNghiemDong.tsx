import { useState, useEffect, useRef } from 'react';
import { evaluateDynamicQuiz, type DynamicQuizProps } from '../../../lib/hoc-toan/thpt/dynamicQuizEvaluator';

const LETTERS = ['A', 'B', 'C', 'D'];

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

export default function TracNghiemDong(props: DynamicQuizProps) {
  const [selected, setSelected] = useState<number | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  // Evaluated question data
  const [data, setData] = useState(() => evaluateDynamicQuiz(props));

  const answered = selected !== null;
  const correct = selected === data.answer;

  useEffect(() => { renderMath(ref.current); }, [selected, data]);
  useEffect(() => { renderMath(ref.current); }, []);

  function handleRegenerate() {
    setSelected(null);
    const newData = evaluateDynamicQuiz(props);
    setData(newData);
    setTimeout(() => renderMath(ref.current), 50);
  }

  return (
    <div className="ex-mcq ex-mcq-dong" ref={ref}>
      <div className="ex-mcq-header-bar">
        {props.index != null && <span className="ex-index">Câu {props.index}:</span>}
        <span className="ex-tag-dong">🎲 Câu hỏi động</span>
      </div>

      <div className="ex-mcq-question" style={{ marginTop: '0.4rem' }}>
        <span dangerouslySetInnerHTML={{ __html: data.question }} />
      </div>

      <div className="ex-mcq-options">
        {data.options.map((opt, i) => {
          let cls = 'ex-mcq-opt';
          if (answered && i === data.answer) cls += ' ex-correct';
          if (answered && selected === i && i !== data.answer) cls += ' ex-wrong';
          if (!answered && selected === i) cls += ' ex-selected';
          return (
            <button
              key={`${data.answer}-${i}`}
              className={cls}
              onClick={() => { if (!answered) { setSelected(i); renderMath(ref.current); } }}
              disabled={answered}
            >
              <span
                className="ex-mcq-letter"
                style={
                  answered && i === data.answer
                    ? { background: '#16a34a', color: '#fff', borderColor: '#16a34a' }
                    : answered && selected === i && i !== data.answer
                    ? { background: '#dc2626', color: '#fff', borderColor: '#dc2626' }
                    : {}
                }
              >
                {LETTERS[i]}
              </span>
              <span className="ex-mcq-text" dangerouslySetInnerHTML={{ __html: opt }} />
            </button>
          );
        })}
      </div>

      {answered && (
        <div className={`ex-feedback ${correct ? 'ex-fb-correct' : 'ex-fb-wrong'}`}>
          <span className="ex-fb-icon">{correct ? '✅' : '❌'}</span>
          <span className="ex-fb-text">
            {correct ? 'Chính xác!' : `Sai — Đáp án đúng: ${LETTERS[data.answer]}`}
          </span>
          {data.explanation && (
            <div className="ex-fb-explain">
              <span className="ex-fb-label">💡</span>
              <span dangerouslySetInnerHTML={{ __html: data.explanation }} />
            </div>
          )}
          <button className="ex-reset-btn" onClick={handleRegenerate} aria-label="Sinh số & câu hỏi mới">
            🎲 Sinh câu hỏi & số mới
          </button>
        </div>
      )}

      <style>{`
        .ex-mcq-dong {
          border-left: 3px solid #8b5cf6 !important;
        }
        .ex-mcq-header-bar {
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }
        .ex-tag-dong {
          display: inline-block;
          background: #f3e8ff;
          color: #7c3aed;
          border: 1px solid #d8b4fe;
          font-size: 0.72rem;
          font-weight: 700;
          padding: 0.1rem 0.5rem;
          border-radius: 0.4rem;
        }
        [data-theme="dark"] .ex-tag-dong {
          background: #2e1065;
          color: #c084fc;
          border-color: #6b21a8;
        }
        .ex-index {
          display: inline-block;
          background: #4f46e5;
          color: #fff;
          font-size: 0.75rem;
          font-weight: 800;
          padding: 0.15rem 0.5rem;
          border-radius: 0.4rem;
          box-shadow: 0 2px 4px rgba(79, 70, 229, 0.2);
        }
        [data-theme="dark"] .ex-index {
          background: #6366f1;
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
          opacity: 0.85;
          transition: all 0.15s;
        }
        .ex-reset-btn:hover { opacity: 1; transform: translateY(-1px); }
      `}</style>
    </div>
  );
}
