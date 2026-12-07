import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  advanceRound,
  computeAccuracy,
  readGameProgress,
  recordRoundAnswer,
  resetGameSession,
  saveGameRun,
  startGameSession,
  type GameScoreRecord,
} from '@toan1/game-engine';
import type { ExperienceComponentProps } from '../../types';
import { getDailyQuestRounds } from './daily-quest-data';

const GAME_ID = 'daily-challenge';

export default function DailyChallengeGame(_props: ExperienceComponentProps) {
  const { dateKey, rounds } = useMemo(() => getDailyQuestRounds(new Date(), 3), []);
  const [session, setSession] = useState(() => startGameSession(rounds.length));
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [progress, setProgress] = useState<GameScoreRecord | null>(null);

  useEffect(() => {
    setProgress(readGameProgress(GAME_ID));
  }, []);

  const current = rounds[session.currentRound]!;
  const isAnswered = selectedIndex !== null;

  const handleSelect = useCallback(
    (index: number) => {
      if (session.status !== 'playing' || selectedIndex !== null) return;
      const correct = index === current.correctIndex;
      const { next } = recordRoundAnswer(session, { correct, usedHint: showHint });
      setSelectedIndex(index);
      setSession(next);
    },
    [session, selectedIndex, current, showHint],
  );

  const handleNext = useCallback(() => {
    if (session.status !== 'playing' || selectedIndex === null) return;
    const nextSession = advanceRound(session);
    setSelectedIndex(null);
    setShowHint(false);
    setSession(nextSession);

    if (nextSession.status === 'completed') {
      const saved = saveGameRun(GAME_ID, {
        score: nextSession.score,
        accuracy: computeAccuracy(nextSession),
      });
      setProgress(saved);
    }
  }, [session, selectedIndex]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (session.status !== 'playing') return;
      if (e.key >= '1' && e.key <= '4' && selectedIndex === null) {
        handleSelect(Number(e.key) - 1);
      } else if (e.key === 'Enter' && selectedIndex !== null) {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [session.status, selectedIndex, handleSelect, handleNext]);

  const handleRestart = () => {
    setSelectedIndex(null);
    setShowHint(false);
    setSession(resetGameSession(rounds.length));
  };

  return (
    <div>
      <div className="game-hud">
        <div className="game-hud__stats">
          <span>Ngày: {dateKey}</span>
          <span>
            Câu: {Math.min(session.currentRound + 1, session.totalRounds)}/{session.totalRounds}
          </span>
          <span>Điểm: {session.score}</span>
          {progress && <span>Kỷ lục: {progress.bestScore}</span>}
        </div>

        <button type="button" className="btn btn-ghost" onClick={handleRestart}>
          Làm lại
        </button>
      </div>

      {session.status === 'playing' && (
        <div>
          <div style={{ marginBottom: '0.75rem' }}>
            <span className="badge badge--secondary">{current.topic}</span>
          </div>
          <p className="challenge-prompt">{current.prompt}</p>

          <div className="challenge-options" role="group" aria-label="Lựa chọn đáp án">
            {current.options.map((opt, idx) => {
              let state: 'correct' | 'wrong' | undefined;
              if (isAnswered) {
                if (idx === current.correctIndex) state = 'correct';
                else if (idx === selectedIndex) state = 'wrong';
              }
              return (
                <button
                  key={opt}
                  type="button"
                  className="option-btn"
                  data-state={state}
                  disabled={isAnswered}
                  onClick={() => handleSelect(idx)}
                >
                  <span className="mono">{opt}</span>
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', marginTop: '0.9rem' }}>
            {!isAnswered && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowHint((prev) => !prev)}
              >
                {showHint ? 'Ẩn gợi ý' : 'Xem gợi ý'}
              </button>
            )}
            {isAnswered && (
              <button type="button" className="btn btn-primary" onClick={handleNext}>
                {session.currentRound + 1 >= session.totalRounds
                  ? 'Hoàn tất Daily Quest'
                  : 'Câu tiếp theo →'}
              </button>
            )}
          </div>

          {showHint && !isAnswered && (
            <div className="challenge-feedback">
              <strong>Gợi ý:</strong> {current.hint}
            </div>
          )}

          <div aria-live="polite">
            {isAnswered && (
              <div
                className={`challenge-feedback ${
                  selectedIndex === current.correctIndex
                    ? 'challenge-feedback--correct'
                    : 'challenge-feedback--wrong'
                }`}
              >
                <strong>
                  {selectedIndex === current.correctIndex ? 'Chính xác!' : 'Xem giải thích:'}
                </strong>{' '}
                {current.explanation}
              </div>
            )}
          </div>
        </div>
      )}

      {session.status === 'completed' && (
        <div className="game-summary-box" aria-live="polite">
          <span className="badge badge--success">Hoàn thành Daily Math Quest ({dateKey})!</span>
          <h2 style={{ marginTop: '0.75rem', marginBottom: '0.5rem', fontSize: '1.35rem' }}>
            Điểm hôm nay: {session.score} / {rounds.length * 100}
          </h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>
            Đúng {session.correctCount}/{session.totalRounds} câu ({computeAccuracy(session)}%).
            {progress && ` Đã hoàn thành ${progress.runsCompleted} lượt trên thiết bị này.`}
          </p>
          <div className="explorer-card__actions">
            <button type="button" className="btn btn-primary" onClick={handleRestart}>
              Chơi lại
            </button>
            <a className="btn btn-secondary" href="/games/logic-puzzle/">
              Mở Logic Puzzle →
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
