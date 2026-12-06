import { useMemo, useState } from 'react';
import {
  findLessonForSkill,
  gradeLearningEvent,
  lessonPath,
  type LearningEvent,
  type LearningQuestion,
} from '../../lib/hoc-toan/service';
import MathContent from './MathContent';

export function shuffleLearningQuestions<T>(input: T[]): T[] {
  const output = [...input];
  for (let i = output.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const a = output[i];
    const b = output[j];
    if (a !== undefined && b !== undefined) {
      output[i] = b;
      output[j] = a;
    }
  }
  return output;
}

export function createEventId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `evt-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

interface LearningQuizProps {
  target: string;
  questions: LearningQuestion[];
  mode: 'practice' | 'check';
  onComplete: (event: LearningEvent) => void;
  disabled: boolean;
  titleOverride?: string;
}

export default function LearningQuiz({
  target,
  questions,
  mode,
  onComplete,
  disabled,
  titleOverride,
}: LearningQuizProps) {
  const [round, setRound] = useState(0);

  const selected = useMemo(() => {
    if (!target.startsWith('chuong-')) {
      return shuffleLearningQuestions(questions);
    }
    // Round robin ensures every lesson contributes to a chapter check.
    const groups = [...new Set(questions.map((q) => q.skillId))].map((id) =>
      shuffleLearningQuestions(questions.filter((q) => q.skillId === id)),
    );
    const result: LearningQuestion[] = [];
    for (let i = 0; result.length < Math.min(12, questions.length); i += 1) {
      let added = false;
      for (const group of groups) {
        const candidate = group[i];
        if (candidate && result.length < 12) {
          result.push(candidate);
          added = true;
        }
      }
      if (!added) break;
    }
    return shuffleLearningQuestions(result);
  }, [questions, target, round]);

  const [answers, setAnswers] = useState<Record<string, number | null>>({});
  const [finished, setFinished] = useState<LearningEvent | null>(null);
  const grade = finished ? gradeLearningEvent(finished) : null;
  const answered = selected.filter((q) => answers[q.id] !== undefined).length;

  function submit() {
    if (disabled || finished) return;
    const event: LearningEvent = {
      id: createEventId(),
      target,
      kind: mode,
      createdAt: new Date().toISOString(),
      questionIds: selected.map((q) => q.id),
      answers,
    };
    setFinished(event);
    onComplete(event);
  }

  const heading = titleOverride ?? (mode === 'check' ? 'Kiểm tra kiến thức' : 'Luyện từng dạng');

  return (
    <section className="learn-panel" aria-label={heading}>
      <div className="learn-row">
        <div>
          <h2>{heading}</h2>
          <p className="learn-muted">
            {selected.length} câu ·{' '}
            {mode === 'check'
              ? 'Xem đáp án và lời giải sau khi nộp.'
              : 'Chọn đáp án để nhận lời giải ngay.'}
          </p>
        </div>
        <span className="learn-badge">
          {answered}/{selected.length} đã trả lời
        </span>
      </div>

      {grade && (
        <div className="learn-result" role="status" tabIndex={-1}>
          <h3>
            {grade.correct}/{grade.total} câu đúng · {grade.percentage}%
          </h3>
          <p>
            {grade.percentage >= 80
              ? 'Bạn đã làm tốt. Hãy tiếp tục bài sau hoặc luyện thêm ở các dạng khác.'
              : 'Hãy xem lại lời giải và ôn những dạng dưới đây trước khi làm lại.'}
          </p>
          <div className="learn-actions">
            {Object.entries(grade.skills)
              .filter(([, s]) => s.correct / s.total < 0.8)
              .map(([slug, skill]) => {
                const skillTitle =
                  findLessonForSkill(slug)?.skills.find((item) => item.id === slug)?.title ?? slug;
                return (
                  <a className="learn-button secondary" key={slug} href={lessonPath(slug)}>
                    {skillTitle} · {skill.correct}/{skill.total}
                  </a>
                );
              })}
          </div>
          <button
            type="button"
            className="learn-button"
            onClick={() => {
              setAnswers({});
              setFinished(null);
              setRound((v) => v + 1);
            }}
          >
            Làm lại
          </button>
        </div>
      )}

      {selected.map((question, i) => {
        const answer = answers[question.id];
        const reveal = Boolean(finished) || (mode === 'practice' && answer !== undefined);
        return (
          <fieldset
            className="learn-question"
            key={`${round}-${question.id}`}
            disabled={
              Boolean(finished) || (mode === 'practice' && answer !== undefined) || disabled
            }
          >
            <legend>Câu {i + 1}</legend>
            <MathContent content={question.prompt} />
            <div className="learn-options">
              {question.options.map((option, index) => (
                <label
                  key={index}
                  className={`learn-option ${answer === index ? 'selected' : ''} ${
                    reveal && index === question.correct ? 'correct' : ''
                  } ${reveal && answer === index && index !== question.correct ? 'wrong' : ''}`}
                >
                  <input
                    type="radio"
                    name={`${round}-${question.id}`}
                    checked={answer === index}
                    onChange={() =>
                      setAnswers((previous) => ({ ...previous, [question.id]: index }))
                    }
                  />
                  <span>{String.fromCharCode(65 + index)}.</span>
                  <MathContent content={option} inline />
                </label>
              ))}
            </div>
            {reveal && (
              <div className="learn-explanation">
                <strong>
                  {answer === question.correct
                    ? 'Đúng.'
                    : answer === undefined
                      ? 'Chưa trả lời.'
                      : 'Cần xem lại.'}{' '}
                  Đáp án {String.fromCharCode(65 + question.correct)}.
                </strong>
                <MathContent content={question.explanation} />
              </div>
            )}
          </fieldset>
        );
      })}

      {!finished && (
        <div className="learn-actions">
          <button
            type="button"
            className="learn-button"
            disabled={disabled || (mode === 'practice' && answered !== selected.length)}
            onClick={submit}
          >
            {mode === 'check' ? 'Nộp bài kiểm tra' : 'Hoàn tất luyện tập'}
          </button>
          <p className="learn-muted">
            {mode === 'check'
              ? 'Câu bỏ trống được tính là chưa đúng. Đây là kiểm tra tự học.'
              : 'Trả lời tất cả câu để lưu kết quả.'}
          </p>
        </div>
      )}
    </section>
  );
}
