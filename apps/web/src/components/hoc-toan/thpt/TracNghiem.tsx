import { useState, useEffect, useRef } from 'react';

interface Variation {
  question: string;
  options: string[];
  answer: number;
  explanation?: string;
}

interface Props {
  index?: number;
  question: string;
  options: string[];
  answer: number;
  explanation?: string;
  variations?: Variation[];
}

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

// Function to shuffle options and track new answer index
function shuffleOptions(opts: string[], correctIdx: number) {
  const indexed = opts.map((opt, i) => ({ opt, isCorrect: i === correctIdx }));
  for (let i = indexed.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const a = indexed[i];
    const b = indexed[j];
    if (a && b) {
      indexed[i] = b;
      indexed[j] = a;
    }
  }
  return {
    options: indexed.map(x => x.opt),
    answer: indexed.findIndex(x => x.isCorrect),
  };
}

export default function TracNghiem({ index, question, options, answer, explanation, variations }: Props) {
  const [selected, setSelected] = useState<number | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  // Dynamic question state
  const [activeData, setActiveData] = useState(() => {
    return shuffleOptions(options, answer);
  });
  const [activeQuestion, setActiveQuestion] = useState(question);
  const [activeExplanation, setActiveExplanation] = useState(explanation);

  const answered = selected !== null;
  const correct = selected === activeData.answer;

  useEffect(() => { renderMath(ref.current); }, [selected, activeQuestion]);
  useEffect(() => { renderMath(ref.current); }, []);

  function handleReset() {
    setSelected(null);

    // Pick a variation if available, or re-shuffle options
    const pool: Variation[] = [{ question, options, answer, explanation }, ...(variations || [])];
    const picked = pool[Math.floor(Math.random() * pool.length)];
    if (!picked) return;

    const shuffled = shuffleOptions(picked.options, picked.answer);
    setActiveQuestion(picked.question);
    setActiveExplanation(picked.explanation);
    setActiveData(shuffled);

    setTimeout(() => renderMath(ref.current), 50);
  }

  return (
    <div className="ex-mcq" ref={ref}>
      <div className="ex-mcq-question">
        {index != null && <span className="ex-index">Câu {index}:</span>}
        <span dangerouslySetInnerHTML={{ __html: activeQuestion }} />
      </div>
      <div className="ex-mcq-options">
        {activeData.options.map((opt, i) => {
          let cls = 'ex-mcq-opt';
          if (answered && i === activeData.answer) cls += ' ex-correct';
          if (answered && selected === i && i !== activeData.answer) cls += ' ex-wrong';
          if (!answered && selected === i) cls += ' ex-selected';
          return (
            <button
              key={i}
              className={cls}
              onClick={() => { if (!answered) { setSelected(i); renderMath(ref.current); } }}
              disabled={answered}
            >
              <span
                className="ex-mcq-letter"
                style={
                  answered && i === activeData.answer
                    ? { background: '#16a34a', color: '#fff', borderColor: '#16a34a' }
                    : answered && selected === i && i !== activeData.answer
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
            {correct ? 'Chính xác!' : `Sai — Đáp án đúng: ${LETTERS[activeData.answer]}`}
          </span>
          {activeExplanation && (
            <div className="ex-fb-explain">
              <span className="ex-fb-label">💡</span>
              <span dangerouslySetInnerHTML={{ __html: activeExplanation }} />
            </div>
          )}
          <button className="ex-reset-btn" onClick={handleReset} aria-label="Làm lại câu này (đổi vị trí đáp án/số đề)">
            🔄 Làm lại (Đổi đề & đáp án)
          </button>
        </div>
      )}
      <style>{`
        .ex-index {
          display: inline-block;
          background: #4f46e5;
          color: #fff;
          font-size: 0.75rem;
          font-weight: 800;
          padding: 0.15rem 0.5rem;
          border-radius: 0.4rem;
          margin-right: 0.6rem;
          vertical-align: middle;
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
