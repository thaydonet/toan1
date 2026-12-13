import { useState } from 'react';
import type { DiscoveryVideoItem, VideoCheckpointQuestion } from '../../lib/kham-pha/schema';
import { completeDiscovery } from '../../lib/kham-pha/passport';

export function VideoCheckpointQuiz({ video }: { video: DiscoveryVideoItem }) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const correctCount = video.checkpoints.filter((question) => answers[question.id] === question.correct).length;
  const submit = () => {
    setSubmitted(true);
    if (correctCount === video.checkpoints.length && video.checkpoints.length > 0) {
      completeDiscovery(`video:${video.id}`, { stars: 3, coins: 15 });
    }
  };
  return <div className="panel p-5 mt-5"><h2 className="text-xl font-bold">Kiểm tra hiểu bài</h2>{video.checkpoints.map((question: VideoCheckpointQuestion, index) => <fieldset className="mt-4" key={question.id}><legend className="font-semibold">{index + 1}. {question.prompt}</legend><div className="mt-2 grid gap-2">{question.options.map((option, optionIndex) => <label key={option}><input type="radio" name={question.id} checked={answers[question.id] === optionIndex} onChange={() => setAnswers({ ...answers, [question.id]: optionIndex })} /> <span className={submitted && optionIndex === question.correct ? 'text-green-600 font-semibold' : ''}>{option}</span></label>)}</div>{submitted && <p className="mt-2">{answers[question.id] === question.correct ? '✅ Chính xác!' : `💡 ${question.explanation}`}</p>}</fieldset>)}<button className="btn btn-accent mt-5" type="button" onClick={submit} disabled={video.checkpoints.some((question) => answers[question.id] === undefined)}>Kiểm tra đáp án</button>{submitted && <p className="mt-3">Bạn đúng {correctCount}/{video.checkpoints.length} câu.</p>}</div>;
}
