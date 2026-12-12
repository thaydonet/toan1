import { useMemo, useState } from 'react';
import {
  findLessonForSkill,
  gradeLearningEvent,
  lessonPath,
  type LearningEvent,
  type LearningQuestion,
  type PrimaryQuestionType,
  type QuestionAnswer,
  type QuestionDifficulty,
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
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `evt-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function defaultQuestionType(question: LearningQuestion): PrimaryQuestionType {
  return question.questionType ?? 'mcq';
}

function isQuestionAnswerCorrect(question: LearningQuestion, answer: QuestionAnswer | undefined): boolean {
  if (answer === null || answer === undefined) return false;
  if (defaultQuestionType(question) === 'fill_number') {
    return question.acceptedAnswers?.some((accepted) => String(accepted).trim().toLocaleLowerCase('vi') === String(answer).trim().toLocaleLowerCase('vi')) ?? false;
  }
  if (defaultQuestionType(question) === 'compare' || defaultQuestionType(question) === 'true_false') {
    return String(answer).trim() === question.options[question.correct];
  }
  return typeof answer === 'number' && answer === question.correct;
}

function answerLabel(answer: QuestionAnswer | undefined): string {
  if (answer === null || answer === undefined) return '';
  if (Array.isArray(answer)) return answer.join(', ');
  return String(answer);
}

function NumericKeypad({ onInput, onBackspace, onClear }: { onInput: (value: string) => void; onBackspace: () => void; onClear: () => void }) {
  return <div className="learn-keypad" aria-label="Bàn phím số">
    {['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', '/'].map((key) => <button type="button" key={key} onClick={() => onInput(key)}>{key}</button>)}
    <button type="button" onClick={onBackspace}>⌫</button><button type="button" onClick={onClear}>Xóa</button>
  </div>;
}

function ScratchpadCanvas() {
  const [open, setOpen] = useState(false);
  return <div className="learn-scratchpad"><button type="button" className="learn-scratchpad-toggle" onClick={() => setOpen((value) => !value)}>✍️ Bảng nháp {open ? 'thu gọn' : ''}</button>{open && <textarea aria-label="Bảng nháp" placeholder="Viết nháp tại đây..." rows={4} />}</div>;
}

interface LearningQuizProps {
  target: string;
  questions: LearningQuestion[];
  mode: 'practice' | 'check';
  onComplete: (event: LearningEvent) => void;
  disabled: boolean;
  titleOverride?: string;
  showScratchpad?: boolean;
}

export default function LearningQuiz({ target, questions, mode, onComplete, disabled, titleOverride, showScratchpad }: LearningQuizProps) {
  const [round, setRound] = useState(0);
  const [difficulty, setDifficulty] = useState<QuestionDifficulty>('standard');
  const [answers, setAnswers] = useState<Record<string, QuestionAnswer>>({});
  const [finished, setFinished] = useState<LearningEvent | null>(null);

  const selected = useMemo(() => {
    const roleQuestions = questions.filter((question) => {
      const role = question.role ?? 'both';
      return role === 'both' || role === mode;
    });
    const difficultyQuestions = roleQuestions.filter((question) => !question.difficulty || question.difficulty === difficulty);
    const pool = difficultyQuestions.length > 0 ? difficultyQuestions : roleQuestions.length > 0 ? roleQuestions : questions;
    if (!target.startsWith('chuong-')) return shuffleLearningQuestions(pool);
    const groups = [...new Set(pool.map((q) => q.skillId))].map((id) => shuffleLearningQuestions(pool.filter((q) => q.skillId === id)));
    const result: LearningQuestion[] = [];
    for (let i = 0; result.length < Math.min(12, pool.length); i += 1) {
      let added = false;
      for (const group of groups) {
        const candidate = group[i];
        if (candidate && result.length < 12) { result.push(candidate); added = true; }
      }
      if (!added) break;
    }
    return shuffleLearningQuestions(result);
  }, [difficulty, mode, questions, round, target]);

  const grade = finished ? gradeLearningEvent(finished) : null;
  const answered = selected.filter((q) => answers[q.id] !== undefined).length;
  const setAnswer = (question: LearningQuestion, value: QuestionAnswer) => setAnswers((previous) => ({ ...previous, [question.id]: value }));
  const submit = () => {
    if (disabled || finished) return;
    const event: LearningEvent = { id: createEventId(), target, kind: mode, createdAt: new Date().toISOString(), questionIds: selected.map((q) => q.id), answers };
    setFinished(event); onComplete(event);
  };
  const heading = titleOverride ?? (mode === 'check' ? 'Kiểm tra kiến thức' : 'Luyện từng dạng');

  return <section className="learn-panel" aria-label={heading}>
    <div className="learn-row"><div><h2>{heading}</h2><p className="learn-muted">{selected.length} câu · {mode === 'check' ? 'Xem đáp án và lời giải sau khi nộp.' : 'Chọn đáp án để nhận lời giải ngay.'}</p></div><span className="learn-badge">{answered}/{selected.length} đã trả lời</span></div>
    <div className="learn-quiz-tools"><span>Mức độ:</span>{(['basic', 'standard', 'challenge'] as const).map((value) => <button type="button" key={value} className={difficulty === value ? 'active' : ''} onClick={() => { setDifficulty(value); setAnswers({}); setFinished(null); setRound((v) => v + 1); }}>{value === 'basic' ? 'Cơ bản' : value === 'standard' ? 'Thành thạo' : 'Thử thách'}</button>)}</div>
    {grade && <div className="learn-result" role="status" tabIndex={-1}><h3>{grade.correct}/{grade.total} câu đúng · {grade.percentage}%</h3><p>{grade.percentage >= 80 ? 'Bạn đã làm tốt. Hãy tiếp tục bài sau hoặc luyện thêm ở các dạng khác.' : 'Hãy xem lại lời giải và ôn những dạng dưới đây trước khi làm lại.'}</p><div className="learn-actions">{Object.entries(grade.skills).filter(([, s]) => s.correct / s.total < 0.8).map(([skillId, skill]) => <a className="learn-button secondary" key={skillId} href={lessonPath(skillId)}>{findLessonForSkill(skillId)?.skills.find((item) => item.id === skillId)?.title ?? skillId} · {skill.correct}/{skill.total}</a>)}</div><button type="button" className="learn-button" onClick={() => { setAnswers({}); setFinished(null); setRound((v) => v + 1); }}>Làm lại</button></div>}
    {selected.map((question, i) => {
      const type = defaultQuestionType(question); const answer = answers[question.id]; const reveal = Boolean(finished) || (mode === 'practice' && answer !== undefined); const textAnswer = typeof answer === 'string' ? answer : '';
      return <fieldset className={`learn-question learn-question--${type}`} key={`${round}-${question.id}`} disabled={Boolean(finished) || (mode === 'practice' && answer !== undefined) || disabled}>
        <legend>Câu {i + 1}</legend><div className="learn-question-heading"><MathContent content={question.prompt} /><button type="button" className="learn-speech-button" onClick={() => typeof window !== 'undefined' && window.speechSynthesis?.speak(new SpeechSynthesisUtterance(question.prompt))}>🔊 Nghe</button></div>
        {type === 'fill_number' ? <><input className="learn-answer-input" inputMode="decimal" value={textAnswer} onChange={(event) => setAnswer(question, event.target.value)} aria-label="Đáp án" /><NumericKeypad onInput={(value: string) => setAnswer(question, `${textAnswer}${value}`)} onBackspace={() => setAnswer(question, textAnswer.slice(0, -1))} onClear={() => setAnswer(question, '')} /></> : type === 'compare' ? <div className="learn-compare-options">{['<', '=', '>'].map((value) => <button type="button" key={value} className={answer === value ? 'selected' : ''} onClick={() => setAnswer(question, value)}>{value}</button>)}</div> : type === 'true_false' ? <div className="learn-compare-options">{['Đúng', 'Sai'].map((value) => <button type="button" key={value} className={answer === value ? 'selected' : ''} onClick={() => setAnswer(question, value)}>{value}</button>)}</div> : <div className="learn-options">{question.options.map((option, index) => <label key={index} className={`learn-option ${answer === index ? 'selected' : ''} ${reveal && index === question.correct ? 'correct' : ''} ${reveal && answer === index && index !== question.correct ? 'wrong' : ''}`}><input type="radio" name={`${round}-${question.id}`} checked={answer === index} onChange={() => setAnswer(question, index)} /><span>{String.fromCharCode(65 + index)}.</span><MathContent content={option} inline /></label>)}</div>}
        {(type === 'word_problem_steps' || showScratchpad) && <ScratchpadCanvas />}{reveal && <div className="learn-explanation"><strong>{isQuestionAnswerCorrect(question, answer) ? 'Đúng.' : answer === undefined ? 'Chưa trả lời.' : 'Cần xem lại.'} {type === 'mcq' ? `Đáp án ${String.fromCharCode(65 + question.correct)}.` : answerLabel(answer)}</strong><MathContent content={question.explanation} /></div>}
      </fieldset>;
    })}
    {!finished && <div className="learn-actions"><button type="button" className="learn-button" disabled={disabled || (mode === 'practice' && answered !== selected.length)} onClick={submit}>{mode === 'check' ? 'Nộp bài kiểm tra' : 'Hoàn tất luyện tập'}</button><p className="learn-muted">{mode === 'check' ? 'Câu bỏ trống được tính là chưa đúng. Đây là kiểm tra tự học.' : 'Trả lời tất cả câu để lưu kết quả.'}</p></div>}
  </section>;
}
