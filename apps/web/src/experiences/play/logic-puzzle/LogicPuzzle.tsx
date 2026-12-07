import { useCallback, useEffect, useState } from 'react';
import {
  advanceRound,
  computeAccuracy,
  createGameSession,
  readGameProgress,
  recordRoundAnswer,
  resetGameSession,
  saveGameRun,
  startGameSession,
  type GameScoreRecord,
} from '@toan1/game-engine';
import type { ExperienceComponentProps } from '../../types';
import { LOGIC_PUZZLES, scoreLogicAnswer } from './logic-puzzle-data';

const GAME_ID = 'logic-puzzle';

export default function LogicPuzzle(_props: ExperienceComponentProps) {
  const [session, setSession] = useState(() => createGameSession(LOGIC_PUZZLES.length));
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [progress, setProgress] = useState<GameScoreRecord | null>(null);

  useEffect(() => {
    setProgress(readGameProgress(GAME_ID));
  }, []);

  const currentPuzzle = LOGIC_PUZZLES[session.currentRound]!;
  const isAnswered = selectedIndex !== null;

  const handleSelectOption = useCallback(
    (index: number) => {
      if (session.status !== 'playing' || selectedIndex !== null) return;
      const correct = scoreLogicAnswer(currentPuzzle, index);
      const { next } = recordRoundAnswer(session, { correct, usedHint: showHint });
      setSelectedIndex(index);
      setSession(next);
    },
    [session, selectedIndex, currentPuzzle, showHint],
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
        handleSelectOption(Number(e.key) - 1);
      } else if (e.key.toLowerCase() === 'h') {
        setShowHint((prev) => !prev);
      } else if (e.key === 'Enter' && selectedIndex !== null) {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [session.status, selectedIndex, handleSelectOption, handleNext]);

  const handleStart = () => {
    setSelectedIndex(null);
    setShowHint(false);
    setSession(startGameSession(LOGIC_PUZZLES.length));
  };

  const handleRestart = () => {
    setSelectedIndex(null);
    setShowHint(false);
    setSession(resetGameSession(LOGIC_PUZZLES.length));
  };

  return (
    <div>
      <div className="game-hud">
        <div className="game-hud__stats">
          <span>
            Vòng: {Math.min(session.currentRound + 1, session.totalRounds)}/{session.totalRounds}
          </span>
          <span>Điểm: {session.score}</span>
          {progress && <span>Kỷ lục cá nhân: {progress.bestScore}</span>}
        </div>

        {session.status === 'playing' && (
          <button type="button" className="btn btn-ghost" onClick={handleRestart}>
            Chơi lại
          </button>
        )}
      </div>

      {session.status === 'idle' && (
        <div className="game-intro-box">
          <span className="badge badge--secondary">Hướng dẫn 10 giây</span>
          <h2 style={{ marginTop: '0.75rem', marginBottom: '0.5rem', fontSize: '1.25rem' }}>
            5 câu đố suy luận không áp lực thời gian
          </h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>
            Mỗi câu trả lời đúng đạt <strong>100 điểm</strong> (70 điểm nếu mở gợi ý). Tiến trình và
            điểm cao nhất được lưu ngay trên thiết bị này, không cần tài khoản.
          </p>
          <button type="button" className="btn btn-primary" onClick={handleStart}>
            Bắt đầu chơi ngay
          </button>
        </div>
      )}

      {session.status === 'playing' && (
        <div>
          <div
            style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}
          >
            <span className="badge badge--accent">Cấp {currentPuzzle.level}</span>
            <span className="badge">{currentPuzzle.category}</span>
          </div>

          <p className="challenge-prompt">{currentPuzzle.prompt}</p>

          <div className="challenge-options" role="group" aria-label="Đáp án câu đố">
            {currentPuzzle.options.map((opt, idx) => {
              let state: 'correct' | 'wrong' | undefined;
              if (isAnswered) {
                if (idx === currentPuzzle.correctIndex) state = 'correct';
                else if (idx === selectedIndex) state = 'wrong';
              }
              return (
                <button
                  key={opt}
                  type="button"
                  className="option-btn"
                  data-state={state}
                  disabled={isAnswered}
                  onClick={() => handleSelectOption(idx)}
                >
                  <span>
                    <strong
                      className="mono"
                      style={{ color: 'var(--accent)', marginRight: '0.45rem' }}
                    >
                      [{idx + 1}]
                    </strong>
                    {opt}
                  </span>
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
                {showHint ? 'Ẩn gợi ý (H)' : 'Xem gợi ý (H)'}
              </button>
            )}
            {isAnswered && (
              <button type="button" className="btn btn-primary" onClick={handleNext}>
                {session.currentRound + 1 >= session.totalRounds
                  ? 'Xem kết quả (Enter)'
                  : 'Câu tiếp theo (Enter) →'}
              </button>
            )}
          </div>

          {showHint && !isAnswered && (
            <div className="challenge-feedback">
              <strong>Gợi ý:</strong> {currentPuzzle.hint}
            </div>
          )}

          <div aria-live="polite">
            {isAnswered && (
              <div
                className={`challenge-feedback ${
                  selectedIndex === currentPuzzle.correctIndex
                    ? 'challenge-feedback--correct'
                    : 'challenge-feedback--wrong'
                }`}
              >
                <strong>
                  {selectedIndex === currentPuzzle.correctIndex
                    ? 'Chính xác!'
                    : 'Chưa chính xác — cùng xem lời giải:'}
                </strong>{' '}
                {currentPuzzle.explanation}
              </div>
            )}
          </div>

          <p className="kbd-hint">
            Phím tắt: <code>1–4</code> chọn đáp án · <code>H</code> gợi ý · <code>Enter</code> tiếp
            tục.
          </p>
        </div>
      )}

      {session.status === 'completed' && (
        <div className="game-summary-box" aria-live="polite">
          <span className="badge badge--success">Hoàn thành!</span>
          <h2 style={{ marginTop: '0.75rem', marginBottom: '0.5rem', fontSize: '1.35rem' }}>
            Tổng điểm: {session.score} / {LOGIC_PUZZLES.length * 100}
          </h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>
            Trả lời đúng {session.correctCount}/{session.totalRounds} câu (độ chính xác{' '}
            {computeAccuracy(session)}%).
            {progress &&
              ` Kỷ lục trên thiết bị: ${progress.bestScore} điểm (${progress.runsCompleted} lượt chơi).`}
          </p>
          <div className="explorer-card__actions">
            <button type="button" className="btn btn-primary" onClick={handleRestart}>
              Chơi lại
            </button>
            <a className="btn btn-secondary" href="/games/geometry-challenge/">
              Thử tiếp: Geometry Challenge 2D →
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
