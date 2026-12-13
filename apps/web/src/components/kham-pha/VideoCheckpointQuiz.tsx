import { useEffect, useState } from 'react';
import type { DiscoveryVideoItem, VideoCheckpointQuestion } from '../../lib/kham-pha/schema';
import {
  DISCOVERY_PROGRESS_EVENT,
  completeDiscoveryFormat,
  isDiscoveryCompleted,
  readDiscoveryProgress,
} from '../../lib/kham-pha/passport';
import MathContent from '../hoc-toan/MathContent';

export function VideoCheckpointQuiz({ video }: { video: DiscoveryVideoItem }) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    const sync = () => {
      const progress = readDiscoveryProgress();
      setCompleted(isDiscoveryCompleted(progress, 'video', video.id));
    };
    sync();
    window.addEventListener(DISCOVERY_PROGRESS_EVENT, sync);
    return () => window.removeEventListener(DISCOVERY_PROGRESS_EVENT, sync);
  }, [video.id]);

  const correctCount = video.checkpoints.filter(
    (question) => answers[question.id] === question.correct,
  ).length;
  const allCorrect = video.checkpoints.length > 0 && correctCount === video.checkpoints.length;

  const submit = () => {
    setSubmitted(true);
    if (allCorrect) {
      completeDiscoveryFormat(video.grade, 'video', video.id, { stars: 3, coins: 15 });
      setCompleted(true);
    }
  };

  return (
    <div className="panel p-5 mt-5" data-grade={video.grade}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold m-0">Kiểm tra hiểu bài (Nhận +3 ⭐ sao)</h2>
        {completed && <span className="badge badge--accent">✓ Đã vượt checkpoint (+3 ⭐ · +15 xu)</span>}
      </div>

      {video.checkpoints.map((question: VideoCheckpointQuestion, index) => (
        <fieldset className="mt-4 border-0 p-0" key={question.id}>
          <legend className="font-semibold mb-2">
            {index + 1}. <MathContent content={question.prompt} inline />
          </legend>
          <div className="grid gap-2">
            {question.options.map((option, optionIndex) => (
              <label
                key={`${question.id}-${optionIndex}`}
                className="flex items-center gap-3 p-3 rounded-lg border border-slate-200 cursor-pointer"
                style={{ minHeight: 48 }}
              >
                <input
                  type="radio"
                  name={question.id}
                  checked={answers[question.id] === optionIndex}
                  onChange={() => {
                    setSubmitted(false);
                    setAnswers({ ...answers, [question.id]: optionIndex });
                  }}
                />
                <span
                  className={
                    submitted && optionIndex === question.correct
                      ? 'text-green-700 font-semibold'
                      : ''
                  }
                >
                  <MathContent content={option} inline />
                </span>
              </label>
            ))}
          </div>
          {submitted && (
            <p className="mt-2 text-sm">
              {answers[question.id] === question.correct ? (
                '✅ Chính xác! '
              ) : (
                '💡 Gợi ý: '
              )}
              <MathContent content={question.explanation} inline />
            </p>
          )}
        </fieldset>
      ))}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          className="btn btn-accent kp-touch-btn"
          type="button"
          onClick={submit}
          disabled={video.checkpoints.some((question) => answers[question.id] === undefined)}
        >
          Kiểm tra đáp án
        </button>
        {submitted && !allCorrect && (
          <button
            type="button"
            className="btn btn-ghost kp-touch-btn"
            onClick={() => {
              setSubmitted(false);
              setAnswers({});
            }}
          >
            Làm lại
          </button>
        )}
      </div>

      {submitted && (
        <p className="mt-3 font-semibold">
          Bạn trả lời đúng {correctCount}/{video.checkpoints.length} câu.
          {allCorrect ? ' Tuyệt vời! Hộ chiếu Khám phá đã ghi nhận +3 ⭐ và +15 xu.' : ''}
        </p>
      )}
    </div>
  );
}
