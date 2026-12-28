import { useMemo, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { TEACHER_PRIVATE_BANK_SOURCE } from '@toan1/shared';
import { Pencil, RefreshCw, Sparkles, Trash2 } from 'lucide-react';
import {
  processDynamicQuestion,
  type ProcessedDynamicQuestion,
} from '../../../lib/exam/dynamicQuestionEngine';
import type { QuizBankQuestion } from '../../../lib/exam/quizbankApi';
import ExamMathContent from '../../exam/ExamMathContent';

interface QuizBankCardProps {
  question: QuizBankQuestion;
  index: number;
  isSelected: boolean;
  onToggleSelect: (question: QuizBankQuestion) => void;
  onFilterBySource?: (source: string) => void;
  onEdit?: (question: QuizBankQuestion) => void;
  onDelete?: (question: QuizBankQuestion) => void;
}

const TYPE_LABEL: Record<QuizBankQuestion['type'], string> = {
  mcq: 'Trắc nghiệm',
  msq: 'Đúng - Sai',
  sa: 'Trả lời ngắn',
  tl: 'Tự luận',
};

const DIFF_LABEL: Record<QuizBankQuestion['difficulty'], string> = {
  easy: 'Dễ',
  medium: 'TB',
  hard: 'Khó',
};

export function QuizBankCard({
  question,
  index,
  isSelected,
  onToggleSelect,
  onFilterBySource,
  onEdit,
  onDelete,
}: QuizBankCardProps) {
  const [showAnswer, setShowAnswer] = useState(false);
  const [regenTick, setRegenTick] = useState(0);

  const processedDynamic = useMemo<ProcessedDynamicQuestion | null>(() => {
    if (!question.isDynamic) return null;
    try {
      // regenTick intentionally triggers a fresh random instance
      void regenTick;
      return processDynamicQuestion({
        question: question.question,
        option_a: question.option_a,
        option_b: question.option_b,
        option_c: question.option_c,
        option_d: question.option_d,
        correct_option: question.correct_option,
        explanation: question.explanation,
        isDynamic: true,
      });
    } catch {
      return null;
    }
  }, [question, regenTick]);

  const displayQuestion = processedDynamic?.question ?? question.question;
  const displayOptionA = processedDynamic?.option_a ?? question.option_a;
  const displayOptionB = processedDynamic?.option_b ?? question.option_b;
  const displayOptionC = processedDynamic?.option_c ?? question.option_c;
  const displayOptionD = processedDynamic?.option_d ?? question.option_d;
  const displayCorrect = processedDynamic?.correct_option ?? question.correct_option;
  const displayExplanation = processedDynamic?.explanation ?? question.explanation;

  const options = useMemo(() => {
    if (question.type === 'sa' || question.type === 'tl') return [];
    const keys = question.type === 'msq' ? ['a', 'b', 'c', 'd'] : ['A', 'B', 'C', 'D'];
    const values = [displayOptionA, displayOptionB, displayOptionC, displayOptionD];
    return keys
      .map((key, idx) => ({ key, value: values[idx] ?? '' }))
      .filter((opt) => opt.value.trim().length > 0);
  }, [question.type, displayOptionA, displayOptionB, displayOptionC, displayOptionD]);

  const correctLetters = useMemo(() => {
    return new Set(
      displayCorrect
        .split(',')
        .map((item) => item.trim().toLowerCase())
        .filter(Boolean),
    );
  }, [displayCorrect]);

  const handleCardClick = (e: MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('input') || target.closest('button') || target.closest('a')) {
      return;
    }
    onToggleSelect(question);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onToggleSelect(question);
    }
  };

  const rawSource = question.source?.trim() ?? '';
  const sourceDisplay = !rawSource
    ? '—'
    : rawSource === TEACHER_PRIVATE_BANK_SOURCE
      ? 'Ngân hàng GV'
      : rawSource;
  const canFilterSource = Boolean(
    onFilterBySource && rawSource && rawSource !== TEACHER_PRIVATE_BANK_SOURCE,
  );

  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={isSelected}
      aria-label={`Câu hỏi ${index + 1}`}
      onClick={handleCardClick}
      onKeyDown={handleKeyDown}
      className={`qb-card qb-card--${question.type} ${isSelected ? 'is-selected' : ''}`}
    >
      <div className="qb-card-head">
        <div className="qb-card-stem-wrap">
          <input
            type="checkbox"
            checked={isSelected}
            onChange={() => onToggleSelect(question)}
            onClick={(e) => e.stopPropagation()}
            aria-label={`Chọn câu hỏi ${index + 1}`}
            className="qb-card-checkbox"
          />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 600, color: '#111827', lineHeight: 1.55 }}>
              <span style={{ color: '#4f46e5', fontWeight: 800, marginRight: '0.45rem' }}>
                Câu {index + 1}:
              </span>
              <ExamMathContent content={displayQuestion} inline />
            </div>
          </div>
        </div>

        <div className="qb-card-badges">
          {question.isDynamic && (
            <span className="qb-pill qb-pill--dynamic">
              <Sparkles size={12} /> Động
            </span>
          )}
          {isSelected && <span className="qb-pill qb-pill--selected">✓ Đã chọn</span>}
          <span className={`qb-pill qb-pill--${question.difficulty}`}>
            {DIFF_LABEL[question.difficulty]}
          </span>
          <span className={`qb-pill qb-pill--${question.type}`}>{TYPE_LABEL[question.type]}</span>
          <span className="qb-pill qb-pill--id">ID: {question.rawId ?? question.id}</span>
        </div>
      </div>

      {options.length > 0 && (
        <div className="qb-options-grid">
          {options.map((opt) => {
            const isCorrect =
              showAnswer &&
              (question.type === 'msq'
                ? correctLetters.has(opt.key.toLowerCase()) ||
                  displayCorrect
                    .toLowerCase()
                    .replace(/[^a-d]/g, '')
                    .includes(opt.key.toLowerCase())
                : displayCorrect.trim().toLowerCase() === opt.key.toLowerCase());
            return (
              <div key={opt.key} className={`qb-option ${isCorrect ? 'is-correct' : ''}`}>
                <strong style={{ flexShrink: 0 }}>
                  {question.type === 'msq' ? `${opt.key})` : `${opt.key}.`}
                </strong>
                <ExamMathContent content={opt.value} inline />
              </div>
            );
          })}
        </div>
      )}

      {showAnswer && (
        <div className="qb-answer-box">
          {(question.type === 'sa' || question.type === 'tl' || question.type === 'msq') && (
            <div style={{ marginBottom: '0.6rem' }}>
              <strong style={{ fontSize: '0.84rem', color: '#374151' }}>Đáp án đúng: </strong>
              <span style={{ color: '#15803d', fontWeight: 700 }}>
                <ExamMathContent content={displayCorrect || '(Tự luận)'} inline />
              </span>
            </div>
          )}

          {question.isDynamic && processedDynamic && (
            <div className="qb-dynamic-vars">
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.45rem',
                }}
              >
                <div>
                  <strong>Biến số đã sinh:</strong>{' '}
                  {Object.entries(processedDynamic.variables).map(([name, value]) => (
                    <span key={name} style={{ marginRight: '0.75rem' }}>
                      {name} = {String(value)}
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  style={{ padding: '0.25rem 0.6rem', fontSize: '0.76rem' }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setRegenTick((t) => t + 1);
                  }}
                >
                  <RefreshCw size={12} /> Tạo lại biến số
                </button>
              </div>
            </div>
          )}

          <div>
            <strong
              style={{
                display: 'block',
                fontSize: '0.84rem',
                color: '#374151',
                marginBottom: '0.25rem',
              }}
            >
              Lời giải chi tiết:
            </strong>
            <div style={{ fontSize: '0.9rem', color: '#374151', lineHeight: 1.55 }}>
              {displayExplanation ? (
                <ExamMathContent content={displayExplanation} />
              ) : (
                <span style={{ color: '#6b7280' }}>Chưa có lời giải chi tiết.</span>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="qb-card-footer">
        {canFilterSource ? (
          <button
            type="button"
            className="qb-card-meta qb-card-source-btn"
            title={`Lọc tất cả câu hỏi từ nguồn: ${sourceDisplay}`}
            onClick={(e) => {
              e.stopPropagation();
              onFilterBySource!(rawSource);
            }}
          >
            Nguồn: {sourceDisplay}
          </button>
        ) : (
          <span className="qb-card-meta" title={`Nguồn: ${sourceDisplay}`}>
            Nguồn: {sourceDisplay}
          </span>
        )}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
          {onEdit && (
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              style={{ fontSize: '0.78rem', padding: '0.35rem 0.65rem' }}
              onClick={(e) => {
                e.stopPropagation();
                onEdit(question);
              }}
            >
              <Pencil size={13} /> Sửa
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              className="admin-btn admin-btn-danger"
              style={{ fontSize: '0.78rem', padding: '0.35rem 0.65rem' }}
              onClick={(e) => {
                e.stopPropagation();
                onDelete(question);
              }}
            >
              <Trash2 size={13} /> Xóa
            </button>
          )}
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            style={{
              background: '#eef2ff',
              color: '#3730a3',
              borderColor: '#c7d2fe',
              fontSize: '0.8rem',
              padding: '0.38rem 0.75rem',
            }}
            onClick={(e) => {
              e.stopPropagation();
              setShowAnswer((prev) => !prev);
            }}
          >
            {showAnswer ? 'Ẩn đáp án & Lời giải' : 'Xem đáp án & Lời giải'}
          </button>
        </div>
      </div>
    </div>
  );
}
