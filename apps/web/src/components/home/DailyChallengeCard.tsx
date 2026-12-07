import { useEffect, useState } from 'react';
import { formatUtcDateKey, getDailyChallenge } from '../../lib/catalog';
import { readDailyAnswer, recordActivity, saveDailyAnswer } from '../../lib/local-history';

export function DailyChallengeCard() {
  const dateKey = formatUtcDateKey();
  const challenge = getDailyChallenge();
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    const saved = readDailyAnswer(dateKey);
    if (saved && saved.challengeId === challenge.id) {
      setSelectedIndex(saved.selectedIndex);
    }
  }, [dateKey, challenge.id]);

  const handleSelect = (index: number) => {
    setSelectedIndex(index);
    const isCorrect = index === challenge.correctIndex;
    saveDailyAnswer({
      dateKey,
      challengeId: challenge.id,
      selectedIndex: index,
      isCorrect,
    });
    recordActivity({
      id: 'daily-challenge',
      title: `Thử thách ngày ${dateKey}: ${challenge.topic}`,
      href: '/#daily-challenge',
    });
  };

  const isAnswered = selectedIndex !== null;
  const isCorrect = selectedIndex === challenge.correctIndex;

  return (
    <div className="challenge-card">
      <div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.85rem' }}>
          <span className="badge badge--secondary">Thử thách ngày · {dateKey}</span>
          <span className="badge">{challenge.topic}</span>
        </div>

        <h2 className="section-title" style={{ marginBottom: '0.75rem' }}>
          Thử thách Toán học hôm nay
        </h2>
        <p className="challenge-prompt">{challenge.prompt}</p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
          <button
            type="button"
            className="btn btn-secondary"
            aria-expanded={showHint}
            onClick={() => setShowHint((prev) => !prev)}
          >
            {showHint ? 'Ẩn gợi ý' : 'Xem gợi ý'}
          </button>
          <a className="btn btn-ghost" href={challenge.relatedHref}>
            Khám phá chủ đề liên quan
          </a>
          <a className="btn btn-ghost" href="/games/daily-challenge/">
            Mở chuỗi Thử thách ngày →
          </a>
        </div>

        {showHint && (
          <div className="challenge-feedback" style={{ marginTop: '0.85rem' }}>
            <strong>Gợi ý:</strong> {challenge.hint}
          </div>
        )}
      </div>

      <div>
        <div className="challenge-options" role="group" aria-label="Các lựa chọn đáp án">
          {challenge.options.map((option, index) => {
            let state: 'correct' | 'wrong' | undefined;
            if (isAnswered) {
              if (index === challenge.correctIndex) {
                state = 'correct';
              } else if (index === selectedIndex) {
                state = 'wrong';
              }
            }

            return (
              <button
                key={option}
                type="button"
                className="option-btn"
                data-state={state}
                aria-pressed={selectedIndex === index}
                onClick={() => handleSelect(index)}
              >
                <span className="mono">{option}</span>
                {isAnswered && index === challenge.correctIndex && (
                  <span style={{ color: 'var(--success)', fontSize: '0.82rem' }}>Đúng</span>
                )}
                {isAnswered && index === selectedIndex && index !== challenge.correctIndex && (
                  <span style={{ color: 'var(--danger)', fontSize: '0.82rem' }}>Chưa đúng</span>
                )}
              </button>
            );
          })}
        </div>

        <div aria-live="polite">
          {isAnswered && (
            <div
              className={`challenge-feedback ${
                isCorrect ? 'challenge-feedback--correct' : 'challenge-feedback--wrong'
              }`}
            >
              <strong>{isCorrect ? 'Chính xác!' : 'Gần đúng rồi — cùng xem giải thích:'}</strong>{' '}
              {challenge.explanation}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
