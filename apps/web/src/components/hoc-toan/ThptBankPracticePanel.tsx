import { useEffect, useState } from 'react';
import type { ExamDifficulty, ExamQuestion } from '@toan1/shared';
import { Play, RefreshCw } from 'lucide-react';
import {
  fetchQuizBankChapters,
  fetchQuizBankQuestionsByGrade,
  fetchQuizBankSubjects,
  type QuizBankChapter,
} from '../../lib/exam/quizbankApi';
import ExamMathContent from '../exam/ExamMathContent';

interface ThptBankPracticePanelProps {
  grade: 10 | 11 | 12;
}

export function ThptBankPracticePanel({ grade }: ThptBankPracticePanelProps) {
  const [chapters, setChapters] = useState<QuizBankChapter[]>([]);
  const [selectedChapterId, setSelectedChapterId] = useState<number>(0);
  const [difficulty, setDifficulty] = useState<'all' | ExamDifficulty>('all');
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setSelectedChapterId(0);
    setQuestions([]);
    setAnswers({});
    setError('');
    let active = true;
    void fetchQuizBankSubjects()
      .then((subjects) => {
        const match = subjects.find(
          (s) => s.grade === grade || new RegExp(`toán\\s*${grade}\\b`, 'i').test(s.name),
        );
        if (!match) return [];
        return fetchQuizBankChapters(match.id);
      })
      .then((list) => {
        if (active) setChapters(list);
      })
      .catch(() => {
        if (active) setChapters([]);
      });
    return () => {
      active = false;
    };
  }, [grade]);

  const loadPracticeSet = async () => {
    setLoading(true);
    setError('');
    setAnswers({});
    try {
      const res = await fetchQuizBankQuestionsByGrade(grade, {
        chapterId: selectedChapterId || undefined,
        difficulty: difficulty !== 'all' ? difficulty : undefined,
        onlyMcq: true,
        count: 10,
      });
      if (res.questions.length === 0) {
        setError('Chưa tìm thấy câu hỏi trắc nghiệm phù hợp cho mục này.');
        setQuestions([]);
      } else {
        setQuestions(res.questions);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Không tải được câu hỏi từ Ngân hàng api.hoc.io.vn.',
      );
      setQuestions([]);
    } finally {
      setLoading(false);
    }
  };

  const answeredCount = Object.keys(answers).length;
  const correctCount = questions.filter((q) => {
    const picked = answers[q.id];
    if (!picked) return false;
    return picked.toUpperCase() === (q.correct_option ?? 'A').trim().toUpperCase();
  }).length;

  return (
    <section
      style={{
        marginTop: '1.25rem',
        padding: '1.15rem',
        borderRadius: '1rem',
        border: '2px solid #c4dfcf',
        background: '#ffffff',
      }}
      aria-label={`Luyện tập nhanh Toán ${grade} từ Ngân hàng`}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.75rem',
          marginBottom: '0.85rem',
        }}
      >
        <div>
          <span
            style={{
              display: 'inline-block',
              fontSize: '0.74rem',
              fontWeight: 800,
              color: '#065f46',
              background: '#d1fae5',
              padding: '0.2rem 0.6rem',
              borderRadius: '999px',
              marginBottom: '0.3rem',
            }}
          >
            🌐 NGÂN HÀNG CÂU HỎI API.HOC.IO.VN
          </span>
          <h3 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 800 }}>
            Luyện tập nhanh Toán {grade} (Trắc nghiệm &amp; Lời giải chi tiết)
          </h3>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.6rem',
          alignItems: 'center',
          marginBottom: '0.9rem',
        }}
      >
        <select
          aria-label="Chọn chương luyện tập"
          value={selectedChapterId}
          onChange={(e) => setSelectedChapterId(Number(e.target.value))}
          style={{
            flex: '1 1 220px',
            padding: '0.5rem 0.75rem',
            borderRadius: '0.6rem',
            border: '1.5px solid #cbd5e1',
            background: '#ffffff',
          }}
        >
          <option value={0}>Tất cả chương Toán {grade}</option>
          {chapters.map((ch) => (
            <option key={ch.id} value={ch.id}>
              {ch.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Chọn mức độ"
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value as 'all' | ExamDifficulty)}
          style={{
            padding: '0.5rem 0.75rem',
            borderRadius: '0.6rem',
            border: '1.5px solid #cbd5e1',
            background: '#ffffff',
          }}
        >
          <option value="all">Tất cả mức độ</option>
          <option value="easy">Dễ</option>
          <option value="medium">Trung bình</option>
          <option value="hard">Khó</option>
        </select>

        <button
          type="button"
          className="home-button small"
          disabled={loading}
          onClick={() => void loadPracticeSet()}
        >
          {questions.length > 0 ? <RefreshCw size={15} /> : <Play size={15} />}
          {loading
            ? 'Đang tải...'
            : questions.length > 0
              ? 'Làm bộ 10 câu khác'
              : 'Luyện 10 câu từ Ngân hàng'}
        </button>
      </div>

      {error && (
        <div
          style={{
            padding: '0.7rem 0.9rem',
            borderRadius: '0.65rem',
            background: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#991b1b',
            fontSize: '0.86rem',
            marginBottom: '0.75rem',
          }}
        >
          {error}
        </div>
      )}

      {questions.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <div
            style={{
              padding: '0.6rem 0.85rem',
              borderRadius: '0.65rem',
              background: '#f0fdf4',
              border: '1px solid #bbf7d0',
              fontSize: '0.86rem',
              fontWeight: 700,
              color: '#166534',
            }}
          >
            Đã trả lời: {answeredCount}/{questions.length} · Số câu đúng: {correctCount}/
            {questions.length}
          </div>

          {questions.map((q, idx) => {
            const picked = answers[q.id];
            const correctLetter = (q.correct_option ?? 'A').trim().toUpperCase();
            const opts = [
              { key: 'A', val: q.option_a ?? '' },
              { key: 'B', val: q.option_b ?? '' },
              { key: 'C', val: q.option_c ?? '' },
              { key: 'D', val: q.option_d ?? '' },
            ];

            return (
              <div
                key={q.id}
                style={{
                  padding: '0.95rem',
                  borderRadius: '0.85rem',
                  border: '1.5px solid #e2e8f0',
                  background: '#fafcfb',
                }}
              >
                <div style={{ fontWeight: 700, marginBottom: '0.6rem', lineHeight: 1.55 }}>
                  <span style={{ color: '#007f4f', marginRight: '0.4rem' }}>Câu {idx + 1}:</span>
                  <ExamMathContent content={q.question} inline />
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                    gap: '0.5rem',
                  }}
                >
                  {opts.map((opt) => {
                    const isPicked = picked === opt.key;
                    const isCorrect = opt.key === correctLetter;
                    let borderColor = '#cbd5e1';
                    let background = '#ffffff';
                    if (picked) {
                      if (isCorrect) {
                        borderColor = '#16a34a';
                        background = '#dcfce7';
                      } else if (isPicked) {
                        borderColor = '#dc2626';
                        background = '#fee2e2';
                      }
                    }

                    return (
                      <button
                        key={opt.key}
                        type="button"
                        disabled={Boolean(picked)}
                        onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt.key }))}
                        style={{
                          padding: '0.55rem 0.75rem',
                          borderRadius: '0.6rem',
                          border: `1.5px solid ${borderColor}`,
                          background,
                          textAlign: 'left',
                          cursor: picked ? 'default' : 'pointer',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '0.4rem',
                        }}
                      >
                        <strong>{opt.key}.</strong>
                        <ExamMathContent content={opt.val} inline />
                      </button>
                    );
                  })}
                </div>

                {picked && (
                  <div
                    style={{
                      marginTop: '0.65rem',
                      padding: '0.65rem 0.8rem',
                      borderRadius: '0.6rem',
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      fontSize: '0.86rem',
                    }}
                  >
                    <strong>
                      {picked === correctLetter
                        ? '✅ Chính xác!'
                        : `❌ Chưa đúng. Đáp án ${correctLetter}.`}
                    </strong>
                    {q.explanation && (
                      <div style={{ marginTop: '0.3rem' }}>
                        <ExamMathContent content={q.explanation} />
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
