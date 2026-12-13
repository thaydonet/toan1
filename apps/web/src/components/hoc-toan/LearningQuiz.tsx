import { useMemo, useState } from 'react';
import { createSeededRng } from '../../lib/games/edu-games-engine';
import {
  findLessonForSkillInCatalog,
  getCheckQuestionsForLesson,
  gradeQuestionsDirect,
  isQuestionAnswerCorrect,
  lessonPathForGrade,
  questionTypeOf,
  type AgeBand,
  type DirectGradeResult,
  type LearningCatalog,
  type LearningEvent,
  type LearningQuestion,
  type QuestionAnswer,
  type QuestionDifficulty,
} from '../../lib/hoc-toan/catalog-helpers';
import { getQuestionGenerator } from '../../lib/hoc-toan/generators/registry';
import { useVietnameseSpeech } from '../../lib/hoc-toan/useVietnameseSpeech';
import MathContent from './MathContent';
import MathVisualSvg from './MathVisualSvg';
import NumericKeypad from './NumericKeypad';
import ScratchpadCanvas from './ScratchpadCanvas';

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

function answerLabel(question: LearningQuestion, answer: QuestionAnswer | undefined): string {
  if (answer === null || answer === undefined) return '';
  const qType = questionTypeOf(question);
  if (qType === 'word_problem_steps' && Array.isArray(answer) && question.steps) {
    return question.steps
      .map((step, idx) => {
        const chosen = typeof answer[idx] === 'number' ? step.options[answer[idx] as number] : '—';
        return `Bước ${idx + 1}: ${chosen ?? '—'}`;
      })
      .join(' · ');
  }
  if (qType === 'match_pairs' && typeof answer === 'object' && !Array.isArray(answer)) {
    return Object.entries(answer)
      .map(([left, right]) => `${left} → ${right}`)
      .join(', ');
  }
  if (Array.isArray(answer)) return answer.join(' → ');
  return String(answer);
}

function expectedAnswerSummary(question: LearningQuestion): string {
  const qType = questionTypeOf(question);
  if (qType === 'fill_number') {
    return String(question.acceptedAnswers?.[0] ?? question.options[question.correct] ?? '');
  }
  if (qType === 'compare' || qType === 'true_false') {
    return question.options[question.correct] ?? '';
  }
  if (qType === 'sort_order') {
    return (question.items ?? question.options).join(' → ');
  }
  if (qType === 'match_pairs') {
    return (question.pairs ?? []).map((p) => `${p.left} → ${p.right}`).join(', ');
  }
  if (qType === 'word_problem_steps') {
    return (question.steps ?? [])
      .map((s, idx) => `B${idx + 1}: ${s.options[s.correct] ?? ''}`)
      .join(' · ');
  }
  return `Đáp án ${String.fromCharCode(65 + question.correct)}.`;
}

function isMultiStepReady(question: LearningQuestion, answer: QuestionAnswer | undefined): boolean {
  const qType = questionTypeOf(question);
  if (answer === null || answer === undefined) return false;
  if (qType === 'fill_number') return String(answer).trim().length > 0;
  if (qType === 'sort_order') return Array.isArray(answer) && answer.length > 0;
  if (qType === 'match_pairs') {
    const pairs = question.pairs ?? [];
    return (
      typeof answer === 'object' &&
      !Array.isArray(answer) &&
      pairs.length > 0 &&
      pairs.every((p) => Boolean((answer as Record<string, string | number>)[p.left]))
    );
  }
  if (qType === 'word_problem_steps') {
    const steps = question.steps ?? [];
    return (
      Array.isArray(answer) &&
      answer.length === steps.length &&
      answer.every((val) => typeof val === 'number')
    );
  }
  return true;
}

type DifficultyFilter = 'all' | QuestionDifficulty;

interface LearningQuizProps {
  catalog?: LearningCatalog;
  target: string;
  questions: LearningQuestion[];
  mode: 'practice' | 'check';
  generatorIds?: string[];
  ageBand?: AgeBand;
  onComplete: (event: LearningEvent) => void;
  onPracticeReward?: (scorePct: number) => void;
  disabled: boolean;
  titleOverride?: string;
  showScratchpad?: boolean;
}

export default function LearningQuiz({
  catalog,
  target,
  questions,
  mode,
  generatorIds = [],
  ageBand = 'early',
  onComplete,
  onPracticeReward,
  disabled,
  titleOverride,
  showScratchpad,
}: LearningQuizProps) {
  const [round, setRound] = useState(0);
  const [difficulty, setDifficulty] = useState<DifficultyFilter>('all');
  const [generatedQuestions, setGeneratedQuestions] = useState<LearningQuestion[] | null>(null);
  const [genSeedCount, setGenSeedCount] = useState(0);
  const [answers, setAnswers] = useState<Record<string, QuestionAnswer>>({});
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [gradeResult, setGradeResult] = useState<DirectGradeResult | null>(null);
  const speech = useVietnameseSpeech(ageBand);

  const staticIds = useMemo(() => new Set(questions.map((q) => q.id)), [questions]);

  const selected = useMemo(() => {
    if (mode === 'practice' && generatedQuestions && generatedQuestions.length > 0) {
      return generatedQuestions;
    }

    if (mode === 'check') {
      const checkPool = getCheckQuestionsForLesson(questions);
      if (!target.startsWith('chuong-')) {
        return shuffleLearningQuestions(checkPool);
      }
      const groups = [...new Set(checkPool.map((q) => q.skillId))].map((id) =>
        shuffleLearningQuestions(checkPool.filter((q) => q.skillId === id)),
      );
      const result: LearningQuestion[] = [];
      for (let i = 0; result.length < Math.min(12, checkPool.length); i += 1) {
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
    }

    const practicePool = questions.filter((question) => {
      const role = question.role ?? 'both';
      return role === 'both' || role === 'practice';
    });
    const basePool = practicePool.length > 0 ? practicePool : questions;
    const filtered =
      difficulty === 'all'
        ? basePool
        : basePool.filter((question) => !question.difficulty || question.difficulty === difficulty);
    const pool = filtered.length > 0 ? filtered : basePool;
    return shuffleLearningQuestions(pool);
  }, [difficulty, generatedQuestions, mode, questions, round, target]);

  const hasGenerated = useMemo(
    () => selected.some((q) => !staticIds.has(q.id)),
    [selected, staticIds],
  );

  const generateInfiniteSet = (targetDiff: DifficultyFilter) => {
    if (!generatorIds.length) return;
    const nextSeed = genSeedCount + 1;
    const rng = createSeededRng(`${target}:gen:${nextSeed}:${Date.now()}`);
    const diff: QuestionDifficulty = targetDiff === 'all' ? 'standard' : targetDiff;
    const built: LearningQuestion[] = [];
    const seenPrompts = new Set<string>();

    for (let attempt = 0; attempt < 25 && built.length < 5; attempt += 1) {
      const genId = generatorIds[attempt % generatorIds.length]!;
      const generator = getQuestionGenerator(genId);
      if (!generator) continue;
      const pickedDiff: QuestionDifficulty =
        targetDiff === 'all' ? (['basic', 'standard', 'challenge'] as const)[attempt % 3]! : diff;
      const q = generator.generate(pickedDiff, rng);
      if (!seenPrompts.has(q.prompt)) {
        seenPrompts.add(q.prompt);
        built.push({
          ...q,
          id: `${q.id}-inf-${nextSeed}-${attempt}`,
          role: 'practice',
        });
      }
    }

    if (built.length > 0) {
      setGenSeedCount(nextSeed);
      setGeneratedQuestions(built);
      setAnswers({});
      setRevealedIds({});
      setGradeResult(null);
      speech.stop();
    }
  };

  const answeredCount = selected.filter((q) => {
    const qType = questionTypeOf(q);
    if (
      qType === 'fill_number' ||
      qType === 'match_pairs' ||
      qType === 'sort_order' ||
      qType === 'word_problem_steps'
    ) {
      return isMultiStepReady(q, answers[q.id]);
    }
    return answers[q.id] !== undefined;
  }).length;

  const setAnswer = (question: LearningQuestion, value: QuestionAnswer, autoReveal = false) => {
    setAnswers((previous) => ({ ...previous, [question.id]: value }));
    if (mode === 'practice' && autoReveal) {
      setRevealedIds((previous) => ({ ...previous, [question.id]: true }));
    }
  };

  const revealSingleQuestion = (questionId: string) => {
    setRevealedIds((previous) => ({ ...previous, [questionId]: true }));
  };

  const resetRound = (nextDiff: DifficultyFilter = difficulty, useGenerator = false) => {
    speech.stop();
    if (useGenerator && generatorIds.length > 0) {
      setDifficulty(nextDiff);
      generateInfiniteSet(nextDiff);
      return;
    }
    setDifficulty(nextDiff);
    setGeneratedQuestions(null);
    setAnswers({});
    setRevealedIds({});
    setGradeResult(null);
    setRound((v) => v + 1);
  };

  const submit = () => {
    if (disabled || gradeResult) return;
    speech.stop();
    const direct = gradeQuestionsDirect(selected, answers);
    setGradeResult(direct);

    if (!hasGenerated) {
      const event: LearningEvent = {
        id: createEventId(),
        target,
        kind: mode,
        createdAt: new Date().toISOString(),
        questionIds: selected.map((q) => q.id),
        answers,
      };
      onComplete(event);
    } else if (mode === 'practice') {
      onPracticeReward?.(direct.percentage);
    }
  };

  const heading = titleOverride ?? (mode === 'check' ? 'Kiểm tra kiến thức' : 'Luyện từng dạng');
  const nextDifficulty: QuestionDifficulty = difficulty === 'basic' ? 'standard' : 'challenge';

  return (
    <section className="learn-panel" aria-label={heading}>
      <div className="learn-row">
        <div>
          <h2>{heading}</h2>
          <p className="learn-muted">
            {selected.length} câu ·{' '}
            {mode === 'check'
              ? 'Ẩn đáp án cho tới khi nộp bài.'
              : 'Chọn hoặc nhập đáp án để xem giải thích từng bước.'}
          </p>
        </div>
        <span className="learn-badge">
          {answeredCount}/{selected.length} đã trả lời
        </span>
      </div>

      {mode === 'practice' && (
        <div className="learn-quiz-tools">
          <span>Mức độ:</span>
          {(
            [
              { id: 'all', label: 'Tất cả' },
              { id: 'basic', label: 'Cơ bản' },
              { id: 'standard', label: 'Thành thạo' },
              { id: 'challenge', label: 'Thử thách' },
            ] as const
          ).map((item) => (
            <button
              type="button"
              key={item.id}
              className={!hasGenerated && difficulty === item.id ? 'active' : ''}
              onClick={() => resetRound(item.id, false)}
            >
              {item.label}
            </button>
          ))}
          {generatorIds.length > 0 && (
            <button
              type="button"
              className={`learn-gen-button ${hasGenerated ? 'active' : ''}`}
              onClick={() => generateInfiniteSet(difficulty)}
            >
              ✨ Sinh đề mới vô hạn
            </button>
          )}
        </div>
      )}

      {gradeResult && (
        <div className="learn-result" role="status" tabIndex={-1}>
          <h3>
            {gradeResult.correct}/{gradeResult.total} câu đúng · {gradeResult.percentage}%
          </h3>
          <p>
            {mode === 'check'
              ? gradeResult.percentage >= 80
                ? 'Tuyệt vời! Em đã đạt >= 80% và hoàn thành bài kiểm tra.'
                : 'Em đạt dưới 80%. Hãy xem kỹ lời giải và ôn lại các kỹ năng gợi ý bên dưới rồi thử lại nhé.'
              : 'Em đã hoàn thành lượt luyện tập! Có thể thử sinh đề mới hoặc tăng độ khó.'}
          </p>
          <div className="learn-actions">
            {Object.entries(gradeResult.skills)
              .filter(([, s]) => s.correct / s.total < 0.8)
              .map(([skillId, skill]) => {
                const foundLesson = catalog
                  ? findLessonForSkillInCatalog(catalog, skillId)
                  : undefined;
                const skillTitle =
                  foundLesson?.skills.find((item) => item.id === skillId)?.title ?? skillId;
                const href =
                  catalog && foundLesson
                    ? lessonPathForGrade(catalog.grade, foundLesson.slug)
                    : '#';
                return (
                  <a className="learn-button secondary" key={skillId} href={href}>
                    Ôn lại: {skillTitle} · {skill.correct}/{skill.total}
                  </a>
                );
              })}
          </div>
          <div className="learn-actions">
            <button
              type="button"
              className="learn-button"
              onClick={() => resetRound(difficulty, hasGenerated)}
            >
              🔁 {hasGenerated ? 'Bài tương tự' : 'Làm lại'}
            </button>
            {mode === 'practice' && generatorIds.length > 0 && (
              <button
                type="button"
                className="learn-button secondary"
                onClick={() => resetRound(nextDifficulty, true)}
              >
                ⬆️ Tăng độ khó ({nextDifficulty === 'standard' ? 'Thành thạo' : 'Thử thách'})
              </button>
            )}
          </div>
        </div>
      )}

      {selected.map((question, i) => {
        const type = questionTypeOf(question);
        const answer = answers[question.id];
        const isOneTap =
          type === 'mcq' || type === 'visual_select' || type === 'compare' || type === 'true_false';
        const reveal =
          Boolean(gradeResult) || (mode === 'practice' && Boolean(revealedIds[question.id]));
        const locked =
          Boolean(gradeResult) ||
          (mode === 'practice' && Boolean(revealedIds[question.id])) ||
          disabled;
        const textAnswer = typeof answer === 'string' ? answer : '';
        const speechId = `${round}-${question.id}`;

        return (
          <fieldset
            className={`learn-question learn-question--${type}`}
            key={`${round}-${question.id}`}
            disabled={locked}
          >
            <legend>Câu {i + 1}</legend>
            <div className="learn-question-heading">
              <MathContent content={question.prompt} />
              {speech.supported && (
                <button
                  type="button"
                  className="learn-speech-button"
                  onClick={() => speech.speak(question.prompt, speechId)}
                >
                  {speech.speakingId === speechId ? '⏹️ Dừng' : '🔊 Nghe'}
                </button>
              )}
            </div>

            {question.visual && <MathVisualSvg visual={question.visual} />}

            {type === 'fill_number' ? (
              <>
                <input
                  className="learn-answer-input"
                  inputMode="decimal"
                  value={textAnswer}
                  placeholder="Nhập số hoặc phân số (vd: 3/4)"
                  onChange={(event) => setAnswer(question, event.target.value)}
                  aria-label="Đáp án"
                />
                <NumericKeypad
                  disabled={locked}
                  onInput={(value) => setAnswer(question, `${textAnswer}${value}`)}
                  onBackspace={() => setAnswer(question, textAnswer.slice(0, -1))}
                  onClear={() => setAnswer(question, '')}
                />
              </>
            ) : type === 'compare' ? (
              <div className="learn-compare-options">
                {['<', '=', '>'].map((value) => (
                  <button
                    type="button"
                    key={value}
                    className={answer === value ? 'selected' : ''}
                    onClick={() => setAnswer(question, value, isOneTap)}
                  >
                    {value}
                  </button>
                ))}
              </div>
            ) : type === 'true_false' ? (
              <div className="learn-compare-options">
                {['Đúng', 'Sai'].map((value) => (
                  <button
                    type="button"
                    key={value}
                    className={answer === value ? 'selected' : ''}
                    onClick={() => setAnswer(question, value, isOneTap)}
                  >
                    {value}
                  </button>
                ))}
              </div>
            ) : type === 'match_pairs' ? (
              <div className="learn-match-pairs">
                {(question.pairs ?? []).map((pair) => {
                  const rightPool = (question.pairs ?? []).map((p) => p.right);
                  const currentMap =
                    typeof answer === 'object' && answer !== null && !Array.isArray(answer)
                      ? (answer as Record<string, string>)
                      : {};
                  return (
                    <div className="learn-match-row" key={pair.left}>
                      <span className="learn-match-left">
                        <MathContent content={pair.left} inline />
                      </span>
                      <span aria-hidden="true">→</span>
                      <select
                        aria-label={`Ghép với ${pair.left}`}
                        value={currentMap[pair.left] ?? ''}
                        onChange={(e) =>
                          setAnswer(question, { ...currentMap, [pair.left]: e.target.value })
                        }
                      >
                        <option value="">-- Chọn cặp --</option>
                        {rightPool.map((right) => (
                          <option key={right} value={right}>
                            {right}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })}
              </div>
            ) : type === 'sort_order' ? (
              <div className="learn-sort-list">
                {(() => {
                  const currentOrder = Array.isArray(answer)
                    ? (answer as string[])
                    : [...(question.items ?? question.options)];
                  const moveItem = (from: number, to: number) => {
                    if (to < 0 || to >= currentOrder.length) return;
                    const copy = [...currentOrder];
                    const [picked] = copy.splice(from, 1);
                    if (picked !== undefined) copy.splice(to, 0, picked);
                    setAnswer(question, copy);
                  };
                  return currentOrder.map((item, idx) => (
                    <div className="learn-sort-item" key={`${item}-${idx}`}>
                      <span className="learn-sort-index">{idx + 1}.</span>
                      <span className="learn-sort-label">
                        <MathContent content={item} inline />
                      </span>
                      <div className="learn-sort-actions">
                        <button
                          type="button"
                          disabled={locked || idx === 0}
                          onClick={() => moveItem(idx, idx - 1)}
                          aria-label={`Đưa ${item} lên`}
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          disabled={locked || idx === currentOrder.length - 1}
                          onClick={() => moveItem(idx, idx + 1)}
                          aria-label={`Đưa ${item} xuống`}
                        >
                          ↓
                        </button>
                      </div>
                    </div>
                  ));
                })()}
              </div>
            ) : type === 'word_problem_steps' ? (
              <div className="learn-word-steps">
                {(question.steps ?? []).map((step, sIdx) => {
                  const stepAns = Array.isArray(answer) ? (answer as number[]) : [];
                  return (
                    <div className="learn-word-step" key={sIdx}>
                      <p>
                        <strong>Bước {sIdx + 1}:</strong>{' '}
                        <MathContent content={step.prompt} inline />
                      </p>
                      <div className="learn-options">
                        {step.options.map((opt, optIdx) => (
                          <label
                            key={optIdx}
                            className={`learn-option ${stepAns[sIdx] === optIdx ? 'selected' : ''} ${
                              reveal && optIdx === step.correct ? 'correct' : ''
                            } ${
                              reveal && stepAns[sIdx] === optIdx && optIdx !== step.correct
                                ? 'wrong'
                                : ''
                            }`}
                          >
                            <input
                              type="radio"
                              name={`${round}-${question.id}-step-${sIdx}`}
                              checked={stepAns[sIdx] === optIdx}
                              onChange={() => {
                                const next = [...stepAns];
                                next[sIdx] = optIdx;
                                setAnswer(question, next);
                              }}
                            />
                            <span>{String.fromCharCode(65 + optIdx)}.</span>
                            <MathContent content={opt} inline />
                          </label>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div
                className={`learn-options ${type === 'visual_select' ? 'learn-options--visual' : ''}`}
              >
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
                      onChange={() => setAnswer(question, index, isOneTap)}
                    />
                    <span>{String.fromCharCode(65 + index)}.</span>
                    <MathContent content={option} inline />
                  </label>
                ))}
              </div>
            )}

            {mode === 'practice' && !isOneTap && !reveal && (
              <div className="learn-actions" style={{ marginTop: 12 }}>
                <button
                  type="button"
                  className="learn-button secondary"
                  disabled={!isMultiStepReady(question, answer)}
                  onClick={() => revealSingleQuestion(question.id)}
                >
                  Kiểm tra câu này
                </button>
              </div>
            )}

            {(type === 'word_problem_steps' || showScratchpad) && <ScratchpadCanvas />}

            {reveal && (
              <div className="learn-explanation">
                <strong>
                  {isQuestionAnswerCorrect(question, answer)
                    ? 'Đúng!'
                    : answer === undefined
                      ? 'Chưa trả lời.'
                      : 'Cần xem lại.'}{' '}
                  {expectedAnswerSummary(question)}
                  {answer !== undefined && !isQuestionAnswerCorrect(question, answer)
                    ? ` (Em đã chọn: ${answerLabel(question, answer)})`
                    : ''}
                </strong>
                <MathContent content={question.explanation} />
              </div>
            )}
          </fieldset>
        );
      })}

      {!gradeResult && (
        <div className="learn-actions">
          <button
            type="button"
            className="learn-button"
            disabled={disabled || (mode === 'practice' && answeredCount !== selected.length)}
            onClick={submit}
          >
            {mode === 'check' ? 'Nộp bài kiểm tra' : 'Hoàn tất luyện tập'}
          </button>
          <p className="learn-muted">
            {mode === 'check'
              ? 'Câu bỏ trống được tính là chưa đúng. Đạt >= 80% để hoàn thành bài.'
              : 'Trả lời tất cả câu để ghi nhận luyện tập và nhận ⭐ sao.'}
          </p>
        </div>
      )}
    </section>
  );
}
