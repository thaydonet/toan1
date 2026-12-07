import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  EDU_GAME_LEVELS,
  computeEduRewards,
  createSeededRng,
  generateEduQuestion,
  generateMatchPairs,
  getGradeInfo,
  type EduQuestion,
  type MatchPairItem,
} from '../../lib/games/edu-games-engine';
import type { EducationLevelId } from '../../lib/hoc-toan/service';
import {
  consumeBooster,
  type GamesRewardState,
  type RewardAwardInput,
} from '../../lib/games/rewards';
import { GroupBattleGame } from './GroupBattleGame';

interface EduGamesSectionProps {
  level: EducationLevelId;
  grade: number;
  playMode: 'don' | 'nhom';
  initialChallengeSeed?: string;
  rewards: GamesRewardState;
  onLevelChange: (nextLevel: EducationLevelId, nextGrade: number) => void;
  onGradeChange: (nextGrade: number) => void;
  onPlayModeChange: (nextMode: 'don' | 'nhom') => void;
  onReward: (input: RewardAwardInput) => void;
  onBoosterUsed: () => void;
}

type SoloSubMode = 'speed60' | 'quest10' | 'matching';

function shuffleLocal<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const a = arr[i];
    const b = arr[j];
    if (a !== undefined && b !== undefined) {
      arr[i] = b;
      arr[j] = a;
    }
  }
  return arr;
}

export function EduGamesSection({
  level,
  grade,
  playMode,
  initialChallengeSeed,
  rewards,
  onLevelChange,
  onGradeChange,
  onPlayModeChange,
  onReward,
  onBoosterUsed,
}: EduGamesSectionProps) {
  const [soloSubMode, setSoloSubMode] = useState<SoloSubMode>('speed60');

  // Solo quiz state (speed60 & quest10)
  const [quizPhase, setQuizPhase] = useState<'ready' | 'playing' | 'summary'>('ready');
  const [question, setQuestion] = useState<EduQuestion>(() =>
    generateEduQuestion(grade, createSeededRng(`edu-ssr-${grade}`)),
  );
  const [qIndex, setQIndex] = useState(1);
  const [correctCount, setCorrectCount] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [timeLeft, setTimeLeft] = useState(60);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [eliminatedOpts, setEliminatedOpts] = useState<number[]>([]);
  const [doubleNext, setDoubleNext] = useState(false);

  // Matching game state
  const [matchPairs, setMatchPairs] = useState<MatchPairItem[]>(() =>
    generateMatchPairs(grade, 6, createSeededRng(`match-ssr-${grade}`)),
  );
  const [shuffledAnswers, setShuffledAnswers] = useState<MatchPairItem[]>(() => [...matchPairs]);
  const [pickedExprId, setPickedExprId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [wrongFlash, setWrongFlash] = useState<string | null>(null);
  const [matchMoves, setMatchMoves] = useState(0);
  const [matchSeconds, setMatchSeconds] = useState(0);
  const [matchDone, setMatchDone] = useState(false);

  const quizDoneRef = useRef(false);
  const advanceTimerRef = useRef<number | null>(null);

  const activeLevelMeta = useMemo(
    () => EDU_GAME_LEVELS.find((l) => l.id === level) ?? EDU_GAME_LEVELS[0]!,
    [level],
  );
  const gradeInfo = useMemo(() => getGradeInfo(grade), [grade]);

  const resetMatching = useCallback((targetGrade: number) => {
    const pairs = generateMatchPairs(targetGrade, 6);
    setMatchPairs(pairs);
    setShuffledAnswers(shuffleLocal(pairs));
    setPickedExprId(null);
    setMatchedIds([]);
    setWrongFlash(null);
    setMatchMoves(0);
    setMatchSeconds(0);
    setMatchDone(false);
  }, []);

  const resetQuiz = useCallback(() => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    quizDoneRef.current = false;
    setQuizPhase('ready');
    setQuestion(generateEduQuestion(grade));
    setQIndex(1);
    setCorrectCount(0);
    setAnsweredCount(0);
    setScore(0);
    setCombo(0);
    setBestCombo(0);
    setHearts(3);
    setTimeLeft(60);
    setSelectedOpt(null);
    setEliminatedOpts([]);
    setDoubleNext(false);
  }, [grade]);

  useEffect(() => {
    resetQuiz();
    resetMatching(grade);
  }, [grade, resetQuiz, resetMatching]);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current !== null) {
        window.clearTimeout(advanceTimerRef.current);
      }
    };
  }, []);

  const finishQuiz = useCallback(
    (finalCorrect: number, finalAnswered: number, finalBestCombo: number) => {
      if (quizDoneRef.current) return;
      quizDoneRef.current = true;
      setQuizPhase('summary');
      const reward = computeEduRewards({
        correct: finalCorrect,
        total: Math.max(1, finalAnswered),
        bestCombo: finalBestCombo,
        isGroup: false,
      });
      onReward({
        category: 'edu',
        gameId: `edu-${soloSubMode}`,
        points: reward.points,
        coins: reward.coins,
        stars: reward.stars,
        combo: finalBestCombo,
      });
    },
    [onReward, soloSubMode],
  );

  useEffect(() => {
    if (quizPhase !== 'playing' || soloSubMode !== 'speed60') return;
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
  }, [quizPhase, soloSubMode]);

  useEffect(() => {
    if (quizPhase === 'playing' && soloSubMode === 'speed60' && timeLeft === 0) {
      finishQuiz(correctCount, answeredCount, bestCombo);
    }
  }, [quizPhase, soloSubMode, timeLeft, correctCount, answeredCount, bestCombo, finishQuiz]);

  useEffect(() => {
    if (playMode !== 'don' || soloSubMode !== 'matching' || matchDone) return;
    const id = window.setInterval(() => setMatchSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [playMode, soloSubMode, matchDone]);

  const startQuiz = () => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    quizDoneRef.current = false;
    setQuestion(generateEduQuestion(grade));
    setQIndex(1);
    setCorrectCount(0);
    setAnsweredCount(0);
    setScore(0);
    setCombo(0);
    setBestCombo(0);
    setHearts(3);
    setTimeLeft(60);
    setSelectedOpt(null);
    setEliminatedOpts([]);
    setDoubleNext(false);
    setQuizPhase('playing');
  };

  const handleChooseOpt = (opt: number) => {
    if (quizPhase !== 'playing' || selectedOpt !== null || eliminatedOpts.includes(opt)) return;
    setSelectedOpt(opt);
    const isRight = opt === question.answer;
    const nextCorrect = isRight ? correctCount + 1 : correctCount;
    const nextAnswered = answeredCount + 1;
    const nextCombo = isRight ? combo + 1 : 0;
    const nextBest = Math.max(bestCombo, nextCombo);
    const nextHearts = !isRight && soloSubMode === 'quest10' ? hearts - 1 : hearts;

    const gained = isRight ? (20 + Math.min(20, (nextCombo - 1) * 5)) * (doubleNext ? 2 : 1) : 0;
    setDoubleNext(false);
    setCorrectCount(nextCorrect);
    setAnsweredCount(nextAnswered);
    setCombo(nextCombo);
    setBestCombo(nextBest);
    setHearts(nextHearts);
    setScore((s) => s + gained);

    const shouldEndQuest = soloSubMode === 'quest10' && (qIndex >= 10 || nextHearts <= 0);
    advanceTimerRef.current = window.setTimeout(() => {
      if (shouldEndQuest) {
        finishQuiz(nextCorrect, nextAnswered, nextBest);
      } else {
        setQuestion(generateEduQuestion(grade));
        setQIndex((i) => i + 1);
        setSelectedOpt(null);
        setEliminatedOpts([]);
      }
    }, 650);
  };

  const useBoosterExtraTime = () => {
    if (quizPhase !== 'playing' || soloSubMode !== 'speed60') return;
    const res = consumeBooster('extraTime');
    if (!res.ok) return;
    setTimeLeft((t) => t + 15);
    onBoosterUsed();
  };

  const useBoosterFiftyFifty = () => {
    if (quizPhase !== 'playing' || selectedOpt !== null || eliminatedOpts.length > 0) return;
    const res = consumeBooster('fiftyFifty');
    if (!res.ok) return;
    const wrongOpts = question.options.filter((o) => o !== question.answer);
    setEliminatedOpts(wrongOpts.slice(0, 2));
    onBoosterUsed();
  };

  const useBoosterDouble = () => {
    if (quizPhase !== 'playing' || doubleNext) return;
    const res = consumeBooster('doubleScore');
    if (!res.ok) return;
    setDoubleNext(true);
    onBoosterUsed();
  };

  const handlePickAnswerCard = (item: MatchPairItem) => {
    if (matchDone || !pickedExprId || matchedIds.includes(item.id)) return;
    setMatchMoves((m) => m + 1);
    if (pickedExprId === item.id) {
      const nextMatched = [...matchedIds, item.id];
      setMatchedIds(nextMatched);
      setPickedExprId(null);
      if (nextMatched.length === matchPairs.length) {
        setMatchDone(true);
        const pts = Math.max(45, 110 - matchSeconds);
        onReward({
          category: 'edu',
          gameId: 'edu-matching',
          points: pts,
          coins: Math.round(pts / 4),
          stars: 3,
          combo: matchPairs.length,
        });
      }
    } else {
      setWrongFlash(item.id);
      window.setTimeout(() => setWrongFlash(null), 420);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Level & Grade Selection */}
      <div className="game-stage-panel p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="badge badge--secondary">CHIA THEO 3 CẤP &amp; 12 LỚP HỌC</span>
            <h2 className="mt-1 mb-0 text-xl font-extrabold">🎓 Trò chơi Học tập Toán Lớp 1–12</h2>
          </div>
          <a className="btn btn-secondary" href={`/hoc-toan/?cap=${level}&lop=${grade}`}>
            📚 Mở bài học {gradeInfo.label} →
          </a>
        </div>

        <div className="edu-level-tabs mb-3" role="tablist" aria-label="Chọn 3 cấp học">
          {EDU_GAME_LEVELS.map((lvl) => {
            const active = lvl.id === level;
            return (
              <button
                key={lvl.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`edu-level-tab ${active ? 'is-active' : ''}`}
                onClick={() => onLevelChange(lvl.id, lvl.grades[0] ?? 1)}
              >
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-base">{lvl.label}</strong>
                  <span className="badge badge--accent">{lvl.rangeLabel}</span>
                </div>
                <div className="mt-1 text-xs text-muted">{lvl.subtitle}</div>
              </button>
            );
          })}
        </div>

        <div className="edu-grade-pills mb-4" aria-label="Chọn lớp">
          {activeLevelMeta.grades.map((g) => (
            <button
              key={g}
              type="button"
              className={`edu-grade-pill ${grade === g ? 'is-active' : ''}`}
              onClick={() => onGradeChange(g)}
            >
              Toán {g}
            </button>
          ))}
        </div>

        {/* Solo vs Group Switcher */}
        <div className="edu-mode-switch" role="tablist" aria-label="Chế độ Chơi đơn hoặc Chơi nhóm">
          <button
            type="button"
            role="tab"
            aria-selected={playMode === 'don'}
            className={`games-category-tab ${playMode === 'don' ? 'is-active' : ''}`}
            onClick={() => onPlayModeChange('don')}
          >
            <span className="games-category-tab__left">
              <span className="games-category-tab__icon">👤</span>
              <span>
                <span className="games-category-tab__title">Chơi đơn (Solo)</span>
                <span className="games-category-tab__sub">
                  Đua tốc độ 60s · Chinh phục 10 chặng · Ghép cặp
                </span>
              </span>
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={playMode === 'nhom'}
            className={`games-category-tab ${playMode === 'nhom' ? 'is-active' : ''}`}
            onClick={() => onPlayModeChange('nhom')}
          >
            <span className="games-category-tab__left">
              <span className="games-category-tab__icon">👥</span>
              <span>
                <span className="games-category-tab__title">Chơi nhóm (2–6 Đội)</span>
                <span className="games-category-tab__sub">
                  Đấu luân phiên trên lớp / bạn bè · Vòng cuối x2 điểm
                </span>
              </span>
            </span>
          </button>
        </div>
      </div>

      {/* Play Area */}
      {playMode === 'nhom' ? (
        <GroupBattleGame
          grade={grade}
          initialChallengeSeed={initialChallengeSeed}
          onReward={onReward}
        />
      ) : (
        <div className="game-stage-panel">
          <div className="game-toolbar">
            <div>
              <h3 className="m-0 text-lg font-extrabold">
                👤 Chơi đơn · {gradeInfo.label}: {gradeInfo.sub}
              </h3>
            </div>
            <div className="game-toolbar__controls">
              <button
                type="button"
                className={`game-chip-btn ${soloSubMode === 'speed60' ? 'is-active' : ''}`}
                onClick={() => {
                  setSoloSubMode('speed60');
                  resetQuiz();
                }}
              >
                ⚡ Đua 60s
              </button>
              <button
                type="button"
                className={`game-chip-btn ${soloSubMode === 'quest10' ? 'is-active' : ''}`}
                onClick={() => {
                  setSoloSubMode('quest10');
                  resetQuiz();
                }}
              >
                🎯 10 Chặng (3 tim)
              </button>
              <button
                type="button"
                className={`game-chip-btn ${soloSubMode === 'matching' ? 'is-active' : ''}`}
                onClick={() => {
                  setSoloSubMode('matching');
                  resetMatching(grade);
                }}
              >
                🧩 Ghép cặp Biểu thức
              </button>
            </div>
          </div>

          <div className="p-4">
            {soloSubMode === 'matching' ? (
              <div>
                <div className={`game-status-banner mb-4 ${matchDone ? 'is-win' : ''}`}>
                  <span>
                    {matchDone
                      ? `🏆 Hoàn thành ghép 6 cặp Toán ${grade} trong ${matchSeconds}s (${matchMoves} lượt)!`
                      : 'Chọn 1 phép tính ở cột trái rồi chọn kết quả tương ứng ở cột phải.'}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="mono text-xs">
                      {matchedIds.length}/6 cặp · ⏱️ {matchSeconds}s
                    </span>
                    <button
                      type="button"
                      className="game-chip-btn"
                      onClick={() => resetMatching(grade)}
                    >
                      🔄 Bộ mới
                    </button>
                  </div>
                </div>

                <div className="match-columns">
                  <div className="flex flex-col gap-2">
                    {matchPairs.map((item) => {
                      const isMatched = matchedIds.includes(item.id);
                      const isPicked = pickedExprId === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          disabled={isMatched}
                          className={`match-card ${isMatched ? 'is-matched' : ''} ${isPicked ? 'is-selected' : ''}`}
                          onClick={() => setPickedExprId(item.id)}
                        >
                          {item.expression}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-col gap-2">
                    {shuffledAnswers.map((item) => {
                      const isMatched = matchedIds.includes(item.id);
                      const isWrong = wrongFlash === item.id;
                      return (
                        <button
                          key={`ans-${item.id}`}
                          type="button"
                          disabled={isMatched}
                          className={`match-card ${isMatched ? 'is-matched' : ''} ${isWrong ? 'is-wrong' : ''}`}
                          onClick={() => handlePickAnswerCard(item)}
                        >
                          = {item.answer}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : quizPhase === 'ready' ? (
              <div className="py-6 text-center">
                <span className="badge badge--secondary">{gradeInfo.label}</span>
                <h4 className="mt-2 mb-2 text-xl font-extrabold">
                  {soloSubMode === 'speed60'
                    ? '⚡ Thử thách Tốc độ 60 giây'
                    : '🎯 Hành trình Chinh phục 10 Chặng'}
                </h4>
                <p className="mx-auto mb-4 max-w-md text-sm text-muted">
                  {soloSubMode === 'speed60'
                    ? 'Trả lời liên tiếp nhiều câu nhất trong 60 giây để tích điểm, xu và sao thưởng. Có thể dùng vật phẩm từ Cửa hàng!'
                    : 'Hoàn thành 10 câu hỏi theo cấp độ lớp với 3 trái tim bảo vệ. Trả lời đúng liên tiếp để nhân combo!'}
                </p>
                <button type="button" className="btn btn-primary" onClick={startQuiz}>
                  ▶ Bắt đầu chơi ngay
                </button>
              </div>
            ) : quizPhase === 'playing' ? (
              <div>
                <div className="game-status-banner mb-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <span>
                      Điểm: <strong>{score}</strong>
                    </span>
                    <span>
                      Đúng:{' '}
                      <strong>
                        {correctCount}/{answeredCount}
                      </strong>
                    </span>
                    {combo >= 2 && (
                      <span className="badge badge--secondary">🔥 Combo x{combo}</span>
                    )}
                    {doubleNext && (
                      <span className="badge badge--success">⚡ Đang bật x2 Điểm!</span>
                    )}
                  </div>
                  <div className="mono font-extrabold">
                    {soloSubMode === 'speed60'
                      ? `⏱️ ${timeLeft}s`
                      : `Câu ${qIndex}/10 · ${'❤️'.repeat(Math.max(0, hearts))}`}
                  </div>
                </div>

                {/* Shop Boosters bar */}
                <div className="mb-4 flex flex-wrap gap-2">
                  {soloSubMode === 'speed60' && (
                    <button
                      type="button"
                      className="game-chip-btn"
                      disabled={rewards.boosters.extraTime <= 0}
                      onClick={useBoosterExtraTime}
                    >
                      ⏱️ Dùng +15s ({rewards.boosters.extraTime})
                    </button>
                  )}
                  <button
                    type="button"
                    className="game-chip-btn"
                    disabled={
                      rewards.boosters.fiftyFifty <= 0 ||
                      eliminatedOpts.length > 0 ||
                      selectedOpt !== null
                    }
                    onClick={useBoosterFiftyFifty}
                  >
                    ✂️ Dùng 50/50 ({rewards.boosters.fiftyFifty})
                  </button>
                  <button
                    type="button"
                    className="game-chip-btn"
                    disabled={rewards.boosters.doubleScore <= 0 || doubleNext}
                    onClick={useBoosterDouble}
                  >
                    ⚡ Dùng x2 Điểm ({rewards.boosters.doubleScore})
                  </button>
                </div>

                {question.visual && (
                  <div className="mb-2 text-center text-2xl">{question.visual}</div>
                )}
                <div className="my-4 text-center font-mono text-2xl font-black text-ink sm:text-3xl">
                  {question.prompt}
                </div>

                <div className="edu-options-grid">
                  {question.options.map((opt) => {
                    const isEliminated = eliminatedOpts.includes(opt);
                    const isCorrectOpt = selectedOpt !== null && opt === question.answer;
                    const isWrongOpt =
                      selectedOpt !== null && selectedOpt === opt && opt !== question.answer;

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={selectedOpt !== null || isEliminated}
                        className={`edu-opt-btn ${isCorrectOpt ? 'is-correct' : ''} ${
                          isWrongOpt ? 'is-wrong' : ''
                        } ${isEliminated ? 'is-eliminated' : ''}`}
                        onClick={() => handleChooseOpt(opt)}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="py-5 text-center">
                <span className="badge badge--success">🎉 Hoàn thành lượt chơi!</span>
                <h4 className="mt-2 mb-1 text-2xl font-extrabold">Tổng điểm trận: {score}</h4>
                <p className="mb-4 text-sm text-muted">
                  Trả lời đúng {correctCount}/{answeredCount} câu · Chuỗi combo cao nhất:{' '}
                  {bestCombo}. Điểm thưởng, xu và sao đã được lưu tự động!
                </p>
                <button type="button" className="btn btn-primary" onClick={startQuiz}>
                  🔄 Chơi lượt mới
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Specialised Math Game Experiences */}
      <div className="game-stage-panel p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="m-0 text-base font-extrabold">🌟 Thử thách Toán học chuyên sâu khác</h3>
          <a className="text-sm font-bold text-brand hover:underline" href="/thi-toan/">
            Mở Đấu trường Thi Toán →
          </a>
        </div>
        <div className="discoveries-grid">
          <a className="discovery-card" href="/games/daily-challenge/">
            <div>
              <div className="discovery-card__top">
                <span className="badge badge--secondary">3 câu / ngày</span>
                <span className="badge badge--success">Đang hoạt động</span>
              </div>
              <h4 className="discovery-card__title">🔥 Thử thách Toán mỗi ngày</h4>
              <p className="discovery-card__summary">
                Chuỗi 3 câu hỏi chọn lọc theo lịch UTC có gợi ý từng bước và giải thích chi tiết.
              </p>
            </div>
            <span className="portal-card__cta">Chơi ngay →</span>
          </a>

          <a className="discovery-card" href="/games/logic-puzzle/">
            <div>
              <div className="discovery-card__top">
                <span className="badge badge--secondary">5 vòng suy luận</span>
                <span className="badge badge--success">Đang hoạt động</span>
              </div>
              <h4 className="discovery-card__title">🧩 Câu đố Tư duy Logic</h4>
              <p className="discovery-card__summary">
                Rèn quy luật dãy số, chẵn lẻ, mệnh đề và tổ hợp với giải thích tức thì.
              </p>
            </div>
            <span className="portal-card__cta">Chơi ngay →</span>
          </a>

          <a className="discovery-card" href="/games/geometry-challenge/">
            <div>
              <div className="discovery-card__top">
                <span className="badge badge--secondary">Game Phaser 2D</span>
                <span className="badge badge--success">Đang hoạt động</span>
              </div>
              <h4 className="discovery-card__title">📐 Thử thách Hình học 2D</h4>
              <p className="discovery-card__summary">
                Đặt điểm trên lưới tọa độ 2D để chinh phục 5 màn trung điểm, đối xứng và Pytago.
              </p>
            </div>
            <span className="portal-card__cta">Chơi ngay →</span>
          </a>
        </div>
      </div>
    </div>
  );
}
