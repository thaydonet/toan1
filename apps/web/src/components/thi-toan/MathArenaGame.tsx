import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  addKidsStars,
  ARENA_CLASS_GRADES,
  computeArenaMedal,
  generateArenaQuestion,
  readArenaBest,
  saveArenaBest,
  type ArenaBestRecord,
  type ArenaClassGrade,
  type ArenaMode,
  type ArenaQuestion,
} from '../../lib/math-arena';

type Phase = 'lobby' | 'playing' | 'result';
type ArenaLevel = 'tieu-hoc' | 'thcs' | 'thpt';

interface MissedItem {
  prompt: string;
  chosen: number;
  answer: number;
}

const LEVEL_TABS: readonly { id: ArenaLevel; label: string }[] = [
  { id: 'tieu-hoc', label: '🌱 Tiểu học (Lớp 1–5)' },
  { id: 'thcs', label: '📐 THCS (Lớp 6–9)' },
  { id: 'thpt', label: '🎓 THPT (Lớp 10–12)' },
];

const MODE_OPTIONS: readonly { id: ArenaMode; label: string; sub: string }[] = [
  { id: 'speed60', label: '⚡ Thi nhanh 60s', sub: 'Trả lời thật nhanh trong 1 phút' },
  { id: 'exam10', label: '🏆 Đề 10 câu', sub: 'Không giới hạn giờ, chinh phục điểm 10' },
];

export function MathArenaGame() {
  const [level, setLevel] = useState<ArenaLevel>('tieu-hoc');
  const [grade, setGrade] = useState<ArenaClassGrade>('lop-1');
  const [mode, setMode] = useState<ArenaMode>('speed60');
  const [phase, setPhase] = useState<Phase>('lobby');
  const [best, setBest] = useState<ArenaBestRecord>({ bestScore: 0, bestStreak: 0 });

  const [question, setQuestion] = useState<ArenaQuestion>(() => generateArenaQuestion('lop-1'));
  const [questionIndex, setQuestionIndex] = useState(1);
  const [correctCount, setCorrectCount] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [missed, setMissed] = useState<MissedItem[]>([]);
  const [showMissed, setShowMissed] = useState(false);

  const advanceTimerRef = useRef<number | null>(null);
  const finishedRef = useRef(false);

  const visibleGrades = useMemo(
    () => ARENA_CLASS_GRADES.filter((item) => item.level === level),
    [level],
  );
  const activeGradeInfo = useMemo(
    () => ARENA_CLASS_GRADES.find((item) => item.id === grade) ?? ARENA_CLASS_GRADES[0]!,
    [grade],
  );

  useEffect(() => {
    setBest(readArenaBest(grade));
  }, [grade]);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current !== null) {
        window.clearTimeout(advanceTimerRef.current);
      }
    };
  }, []);

  const handleSelectLevel = (nextLevel: ArenaLevel) => {
    setLevel(nextLevel);
    const first = ARENA_CLASS_GRADES.find((item) => item.level === nextLevel);
    if (first) setGrade(first.id);
  };

  const finishRound = useCallback(
    (finalCorrect: number, finalAnswered: number, finalMaxCombo: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      if (advanceTimerRef.current !== null) {
        window.clearTimeout(advanceTimerRef.current);
        advanceTimerRef.current = null;
      }
      const result = computeArenaMedal(finalCorrect, finalAnswered, mode);
      addKidsStars(result.starsEarned, finalMaxCombo);
      const updatedBest = saveArenaBest(finalCorrect, finalMaxCombo, grade);
      setBest(updatedBest);
      setPhase('result');
    },
    [mode, grade],
  );

  useEffect(() => {
    if (phase !== 'playing' || mode !== 'speed60') return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, mode]);

  useEffect(() => {
    if (phase === 'playing' && mode === 'speed60' && timeLeft === 0) {
      finishRound(correctCount, answeredCount, maxCombo);
    }
  }, [phase, mode, timeLeft, correctCount, answeredCount, maxCombo, finishRound]);

  const startGame = () => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    finishedRef.current = false;
    setQuestion(generateArenaQuestion(grade));
    setQuestionIndex(1);
    setCorrectCount(0);
    setAnsweredCount(0);
    setCombo(0);
    setMaxCombo(0);
    setTimeLeft(60);
    setSelectedOpt(null);
    setMissed([]);
    setShowMissed(false);
    setPhase('playing');
  };

  const handleChoose = useCallback(
    (choice: number) => {
      if (phase !== 'playing' || selectedOpt !== null) return;
      setSelectedOpt(choice);

      const isRight = choice === question.answer;
      const nextCorrect = isRight ? correctCount + 1 : correctCount;
      const nextAnswered = answeredCount + 1;
      const nextCombo = isRight ? combo + 1 : 0;
      const nextMaxCombo = Math.max(maxCombo, nextCombo);

      setCorrectCount(nextCorrect);
      setAnsweredCount(nextAnswered);
      setCombo(nextCombo);
      setMaxCombo(nextMaxCombo);

      if (!isRight) {
        setMissed((prev) => [
          ...prev,
          { prompt: question.prompt, chosen: choice, answer: question.answer },
        ]);
      }

      advanceTimerRef.current = window.setTimeout(() => {
        if (mode === 'exam10' && nextAnswered >= 10) {
          finishRound(nextCorrect, nextAnswered, nextMaxCombo);
          return;
        }
        setQuestion(generateArenaQuestion(grade));
        setQuestionIndex((idx) => idx + 1);
        setSelectedOpt(null);
      }, 520);
    },
    [
      phase,
      selectedOpt,
      question,
      correctCount,
      answeredCount,
      combo,
      maxCombo,
      mode,
      grade,
      finishRound,
    ],
  );

  useEffect(() => {
    if (phase !== 'playing') return;
    const onKeyDown = (event: KeyboardEvent) => {
      const idx = ['1', '2', '3', '4'].indexOf(event.key);
      if (idx === -1) return;
      const opt = question.options[idx];
      if (opt !== undefined) {
        handleChoose(opt);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, question.options, handleChoose]);

  const progressPct = useMemo(() => {
    if (mode === 'speed60') {
      return Math.max(0, Math.min(100, Math.round((timeLeft / 60) * 100)));
    }
    return Math.max(5, Math.min(100, Math.round(((questionIndex - 1) / 10) * 100)));
  }, [mode, timeLeft, questionIndex]);

  const resultSummary = useMemo(
    () => computeArenaMedal(correctCount, answeredCount, mode),
    [correctCount, answeredCount, mode],
  );

  if (phase === 'lobby') {
    return (
      <section className="arena-shell">
        <div className="arena-lobby">
          <div className="arena-lobby__head">
            <span className="arena-badge">🏆 ĐẤU TRƯỜNG TOÁN THEO LỚP</span>
            <h2 className="arena-title">Đấu trường Tính nhẩm Lớp 1–12</h2>
            <p className="arena-sub">
              Chọn đúng lớp của bạn và chế độ thi tốc độ để gom thật nhiều ⭐ và huy chương vàng!
            </p>
            {best.bestScore > 0 && (
              <div className="arena-best-pill">
                🏅 Kỷ lục {activeGradeInfo.label}: <strong>{best.bestScore} câu đúng</strong> · 🔥
                Chuỗi <strong>{best.bestStreak}</strong>
              </div>
            )}
          </div>

          <div className="arena-group">
            <span className="arena-label">1. Chọn cấp học &amp; lớp thi đấu</span>
            <div className="arena-level-tabs" role="tablist" aria-label="Cấp học">
              {LEVEL_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={level === tab.id}
                  className={`arena-level-tab ${level === tab.id ? 'is-active' : ''}`}
                  onClick={() => handleSelectLevel(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="arena-class-grid">
              {visibleGrades.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`arena-pick ${grade === item.id ? 'is-active' : ''}`}
                  onClick={() => setGrade(item.id)}
                  aria-pressed={grade === item.id}
                >
                  <strong>{item.label}</strong>
                  <span>{item.sub}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="arena-group">
            <span className="arena-label">2. Chọn chế độ thi</span>
            <div className="arena-picks arena-picks--2">
              {MODE_OPTIONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`arena-pick ${mode === item.id ? 'is-active' : ''}`}
                  onClick={() => setMode(item.id)}
                  aria-pressed={mode === item.id}
                >
                  <strong>{item.label}</strong>
                  <span>{item.sub}</span>
                </button>
              ))}
            </div>
          </div>

          <button type="button" className="arena-start-btn" onClick={startGame}>
            ▶ Bắt đầu Đấu trường {activeGradeInfo.label}
          </button>
        </div>
      </section>
    );
  }

  if (phase === 'result') {
    const accuracy = answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;
    return (
      <section className="arena-shell">
        <div className="arena-result">
          <div className={`arena-medal arena-medal--${resultSummary.medal}`}>
            {resultSummary.label}
          </div>
          <h2 className="arena-result__title">Hoàn thành vòng thi {activeGradeInfo.label}!</h2>

          <div className="arena-stats">
            <div className="arena-stat">
              <span>Đúng</span>
              <strong>
                {correctCount}/{answeredCount}
              </strong>
            </div>
            <div className="arena-stat">
              <span>Chính xác</span>
              <strong>{accuracy}%</strong>
            </div>
            <div className="arena-stat">
              <span>Combo cao</span>
              <strong>🔥 {maxCombo}</strong>
            </div>
            <div className="arena-stat arena-stat--star">
              <span>Nhận thêm</span>
              <strong>+{resultSummary.starsEarned} ⭐</strong>
            </div>
          </div>

          {missed.length > 0 && (
            <div className="arena-missed-wrap">
              <button
                type="button"
                className="arena-missed-toggle"
                onClick={() => setShowMissed((v) => !v)}
              >
                {showMissed ? 'Ẩn' : 'Xem'} {missed.length} câu cần chú ý
              </button>
              {showMissed && (
                <ul className="arena-missed-list">
                  {missed.map((item, idx) => (
                    <li key={`${item.prompt}-${idx}`}>
                      <span>{item.prompt}</span>
                      <span>
                        Chọn <s>{item.chosen}</s> → Đáp án <strong>{item.answer}</strong>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="arena-result__actions">
            <button type="button" className="arena-start-btn" onClick={startGame}>
              🔄 Thi lại ngay
            </button>
            <button type="button" className="arena-home-btn" onClick={() => setPhase('lobby')}>
              🎯 Đổi lớp / chế độ khác
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="arena-shell" aria-label="Đang thi Toán">
      <div className="arena-hud">
        <span className="arena-hud__pill">{activeGradeInfo.label}</span>
        {mode === 'speed60' ? (
          <span className={`arena-hud__pill ${timeLeft <= 10 ? 'is-urgent' : ''}`}>
            ⏱ {timeLeft}s
          </span>
        ) : (
          <span className="arena-hud__pill">📝 Câu {questionIndex}/10</span>
        )}
        <span className="arena-hud__pill">✅ {correctCount}</span>
        <span className="arena-hud__pill">🔥 {combo}</span>
      </div>

      <div
        className="arena-progress"
        role="progressbar"
        aria-valuenow={progressPct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <span className="arena-progress__fill" style={{ width: `${progressPct}%` }} />
      </div>

      <div
        className={`arena-card ${
          selectedOpt !== null ? (selectedOpt === question.answer ? 'is-right' : 'is-wrong') : ''
        }`}
      >
        {question.visual && <div className="arena-visual">{question.visual}</div>}
        <div className="arena-prompt" aria-live="polite">
          {question.prompt}
        </div>
      </div>

      <div className="arena-options">
        {question.options.map((opt, idx) => {
          const isPicked = selectedOpt === opt;
          const isAnswer = opt === question.answer;
          let stateClass = '';
          if (selectedOpt !== null) {
            if (isAnswer) stateClass = 'is-correct';
            else if (isPicked) stateClass = 'is-wrong';
          }
          return (
            <button
              key={`${question.id}-${opt}`}
              type="button"
              className={`arena-opt arena-opt--${idx} ${stateClass}`}
              onClick={() => handleChoose(opt)}
              disabled={selectedOpt !== null}
            >
              {opt}
            </button>
          );
        })}
      </div>
    </section>
  );
}
