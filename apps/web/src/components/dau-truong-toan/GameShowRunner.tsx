import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import type { ArenaBankQuestion } from '../../data/dau-truong-toan/arena-bank';
import { apiRequest } from '../../lib/api-client';
import { recordArenaResult } from '../../lib/dau-truong/arena-storage';
import {
  MILLIONAIRE_LADDER,
  MILLIONAIRE_SAFE_LEVELS,
  answerGoldenBell,
  answerMillionaire,
  answerOlympiaFinish,
  answerOlympiaSpeed,
  answerOlympiaWarmup,
  answerSpeed60,
  applyMillionaireAudiencePoll,
  applyMillionaireFiftyFifty,
  applyMillionaireOwlHint,
  applyMillionaireSkip,
  applySpeed60Double,
  applySpeed60ExtraTime,
  applySpeed60FiftyFifty,
  buildOwlHint,
  createGoldenBellState,
  createMillionaireState,
  createOlympiaState,
  createSpeed60State,
  declineGoldenBellRescue,
  getComboMultiplier,
  getGoldenBellTimeLimit,
  matchOlympiaPair,
  selectOlympiaFinishPack,
  stopMillionaire,
  useGoldenBellRescue,
  type GoldenBellState,
  type GoldenBellVariant,
  type MillionaireState,
  type OlympiaPackValue,
  type OlympiaState,
  type Speed60State,
} from '../../lib/dau-truong/game-show-engine';
import {
  isSoundEnabled,
  playCorrect,
  playMilestone,
  playTick,
  playWrong,
  setSoundEnabled,
} from '../../lib/dau-truong/sound-fx';
import { createSeededRng } from '../../lib/games/edu-games-engine';
import { awardGameReward, consumeBooster, type GamesRewardState } from '../../lib/games/rewards';
import type { ArenaGradeInfo } from '../../lib/math-arena';
import ExamMathContent from '../exam/ExamMathContent';
import { LifelinesBar } from './LifelinesBar';
import { ScorePodium } from './ScorePodium';

export type SoloGameShowFormat = 'millionaire' | 'golden-bell' | 'speed60' | 'olympia';

interface GameShowRunnerProps {
  format: SoloGameShowFormat;
  grade: ArenaGradeInfo;
  questions: readonly ArenaBankQuestion[];
  seed: string;
  shareUrl?: string;
  rewards: GamesRewardState;
  onRewardsUpdated: (next: GamesRewardState, toast?: string) => void;
  onNewSet?: () => void;
  onBackToLobby: () => void;
}

const LETTERS = ['A', 'B', 'C', 'D'] as const;

function getGradeNum(gradeId: string): number {
  const m = /(\d+)/.exec(gradeId);
  return m?.[1] ? Number.parseInt(m[1], 10) : 1;
}

function shuffleWithSeed<T>(items: readonly T[], seed: string): T[] {
  const rng = createSeededRng(seed);
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const a = arr[i];
    const b = arr[j];
    if (a !== undefined && b !== undefined) {
      arr[i] = b;
      arr[j] = a;
    }
  }
  return arr;
}

function stripLatexForSpeech(text: string): string {
  return text
    .replace(/\$\$?/g, '')
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '$1 phần $2')
    .replace(/\\sqrt\{([^}]+)\}/g, 'căn bậc hai của $1')
    .replace(/\\cdot/g, ' nhân ')
    .replace(/\\times/g, ' nhân ')
    .replace(/\\div/g, ' chia ')
    .replace(/\\[a-zA-Z]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function GameShowRunner({
  format,
  grade,
  questions,
  seed,
  shareUrl,
  rewards,
  onRewardsUpdated,
  onNewSet,
  onBackToLobby,
}: GameShowRunnerProps) {
  const gradeNum = getGradeNum(grade.id);
  const isPrimary = gradeNum <= 5;

  const [soundOn, setSoundOn] = useState(true);
  const [fastTurn, setFastTurn] = useState(true);
  const [gbVariant, setGbVariant] = useState<GoldenBellVariant>('standard');
  const [gbStarted, setGbStarted] = useState(false);

  // Format states
  const [millionaire, setMillionaire] = useState<MillionaireState>(() =>
    createMillionaireState(questions.slice(0, 15), questions.slice(15)),
  );
  const [goldenBell, setGoldenBell] = useState<GoldenBellState>(() =>
    createGoldenBellState(questions, gbVariant),
  );
  const [speed60, setSpeed60] = useState<Speed60State>(() => createSpeed60State(questions));
  const [olympia, setOlympia] = useState<OlympiaState>(() =>
    createOlympiaState({ grade: gradeNum, questions, seed }),
  );

  // Shared interactive feedback states
  const [pickedOption, setPickedOption] = useState<number | null>(null);
  const [locked, setLocked] = useState(false);
  const [gbTimeLeft, setGbTimeLeft] = useState<number>(() => getGoldenBellTimeLimit(0));
  const [olympiaTimeLeft, setOlympiaTimeLeft] = useState<number>(10);
  const [olympiaSpeedElapsed, setOlympiaSpeedElapsed] = useState<number>(0);
  const [selectedFinishPack, setSelectedFinishPack] = useState<OlympiaPackValue>(20);
  const [useHopeStarNext, setUseHopeStarNext] = useState(false);

  // Olympia Round 2 matching UI state
  const [pickedExprId, setPickedExprId] = useState<string | null>(null);
  const [wrongMatchId, setWrongMatchId] = useState<string | null>(null);
  const shuffledMatchAnswers = useMemo(
    () =>
      shuffleWithSeed(olympia.obstaclePairs, `oly-match:${seed}:${olympia.obstaclePairs.length}`),
    [olympia.obstaclePairs, seed],
  );

  // Extra booster feedback
  const [inlineHint, setInlineHint] = useState<string | null>(null);
  const [inlineEliminated, setInlineEliminated] = useState<number[]>([]);
  const [owlCheer, setOwlCheer] = useState('🦉 Cú Toán 1: Bình tĩnh đọc kỹ đề, bạn làm được!');
  const [completionInfo, setCompletionInfo] = useState<{
    rewardSummary: string;
    isNewBest: boolean;
  } | null>(null);

  const reportedFinishRef = useRef(false);
  const startMsRef = useRef<number>(Date.now());
  const autoAdvanceRef = useRef<number | null>(null);
  const pendingAdvanceRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    setSoundOn(isSoundEnabled());
  }, []);

  const resetAll = useCallback(
    (nextGbVariant: GoldenBellVariant = gbVariant) => {
      if (autoAdvanceRef.current !== null) {
        window.clearTimeout(autoAdvanceRef.current);
        autoAdvanceRef.current = null;
      }
      pendingAdvanceRef.current = null;
      reportedFinishRef.current = false;
      startMsRef.current = Date.now();
      setCompletionInfo(null);
      setPickedOption(null);
      setLocked(false);
      setInlineHint(null);
      setInlineEliminated([]);
      setPickedExprId(null);
      setWrongMatchId(null);
      setGbStarted(format !== 'golden-bell');
      setMillionaire(createMillionaireState(questions.slice(0, 15), questions.slice(15)));
      setGoldenBell(createGoldenBellState(questions, nextGbVariant));
      setSpeed60(createSpeed60State(questions));
      setOlympia(createOlympiaState({ grade: gradeNum, questions, seed }));
      setGbTimeLeft(getGoldenBellTimeLimit(0));
      setOlympiaTimeLeft(10);
      setOlympiaSpeedElapsed(0);
      setSelectedFinishPack(20);
      setUseHopeStarNext(false);
      setOwlCheer('🦉 Cú Toán 1: Sẵn sàng chinh phục thử thách mới nhé!');
    },
    [format, gbVariant, gradeNum, questions, seed],
  );

  // Re-initialize when question set or format changes
  useEffect(() => {
    resetAll(gbVariant);
  }, [questions, format, seed, resetAll, gbVariant]);

  useEffect(() => {
    return () => {
      if (autoAdvanceRef.current !== null) {
        window.clearTimeout(autoAdvanceRef.current);
      }
    };
  }, []);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
  };

  const speakPrompt = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(stripLatexForSpeech(text));
    utter.lang = 'vi-VN';
    utter.rate = 0.95;
    window.speechSynthesis.speak(utter);
  };

  // Determine whether current run is finished
  const isFinished =
    (format === 'millionaire' && millionaire.finished) ||
    (format === 'golden-bell' && goldenBell.finished) ||
    (format === 'speed60' && speed60.finished) ||
    (format === 'olympia' && olympia.round === 'finished');

  // Persist record, award rewards & badges, and post optional API run once on finish
  useEffect(() => {
    if (!isFinished || reportedFinishRef.current) return;
    reportedFinishRef.current = true;

    let finalScore = 0;
    let correct = 0;
    let total = 0;
    let bestCombo = 0;
    const badgeTriggers: string[] = [];

    if (format === 'millionaire') {
      finalScore = millionaire.earnedScore;
      correct = millionaire.wonGrandPrize
        ? 15
        : millionaire.stoppedVoluntarily
          ? millionaire.currentIndex
          : Math.max(0, millionaire.currentIndex);
      total = 15;
      bestCombo = correct;
      if (millionaire.wonGrandPrize) badgeTriggers.push('millionaire-master');
    } else if (format === 'golden-bell') {
      finalScore = goldenBell.score;
      correct = goldenBell.correctCount;
      total = goldenBell.questions.length;
      bestCombo = goldenBell.bestCombo;
      if (goldenBell.wonBell) badgeTriggers.push('golden-bell');
    } else if (format === 'speed60') {
      finalScore = speed60.score;
      correct = speed60.correctCount;
      total = Math.max(1, speed60.answeredCount);
      bestCombo = speed60.bestCombo;
      if (speed60.correctCount >= 15) badgeTriggers.push('speed-king');
    } else if (format === 'olympia') {
      finalScore = olympia.score;
      correct = olympia.correctCount;
      total = Math.max(1, olympia.totalQuestionsAnswered);
      bestCombo = olympia.bestCombo;
      if (olympia.score >= 180) badgeTriggers.push('olympia-laurel');
    }

    const durationSeconds = Math.max(1, Math.round((Date.now() - startMsRef.current) / 1000));
    const rec = recordArenaResult(grade.id, format, {
      score: finalScore,
      correct,
      combo: bestCombo,
    });

    const rewardPoints = Math.max(10, Math.round(finalScore / 5) + correct * 10);
    const rewardCoins = Math.max(5, Math.round(rewardPoints / 4));
    const rewardStars = Math.max(1, correct);

    const awarded = awardGameReward({
      category: 'edu',
      gameId: `arena-${format}`,
      points: rewardPoints,
      coins: rewardCoins,
      stars: rewardStars,
      combo: bestCombo,
      badgeTriggers,
    });

    const summary = `+${awarded.addedPoints} điểm · +${awarded.addedCoins} xu · +${awarded.addedStars} ⭐`;
    setCompletionInfo({ rewardSummary: summary, isNewBest: rec.isNewBest });
    onRewardsUpdated(awarded.state, summary);

    if (finalScore > 0) {
      playMilestone();
    }

    // Fire-and-forget D1 run logging (silently ignored when offline)
    void apiRequest('/api/v1/arena/runs', {
      method: 'POST',
      body: {
        grade: grade.id,
        format,
        mode: 'don',
        seed,
        score: finalScore,
        correctCount: correct,
        totalCount: total,
        bestCombo,
        durationSeconds,
      },
    }).catch(() => {});
  }, [
    isFinished,
    format,
    grade.id,
    seed,
    millionaire,
    goldenBell,
    speed60,
    olympia,
    onRewardsUpdated,
  ]);

  // Speed 60s countdown timer
  useEffect(() => {
    if (format !== 'speed60' || speed60.finished) return;
    const id = window.setInterval(() => {
      setSpeed60((prev) => {
        if (prev.finished) return prev;
        if (prev.timeLeft <= 1) {
          return { ...prev, timeLeft: 0, finished: true };
        }
        if (prev.timeLeft <= 6) playTick();
        return { ...prev, timeLeft: prev.timeLeft - 1 };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [format, speed60.finished]);

  // Golden Bell countdown timer
  useEffect(() => {
    if (
      format !== 'golden-bell' ||
      !gbStarted ||
      goldenBell.finished ||
      goldenBell.needsRescueChoice ||
      locked
    ) {
      return;
    }
    const id = window.setInterval(() => {
      setGbTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        if (prev <= 6) playTick();
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [format, gbStarted, goldenBell.finished, goldenBell.needsRescueChoice, locked]);

  // Golden Bell timeout handler
  useEffect(() => {
    if (
      format === 'golden-bell' &&
      gbStarted &&
      !goldenBell.finished &&
      !goldenBell.needsRescueChoice &&
      !locked &&
      gbTimeLeft === 0
    ) {
      playWrong();
      setLocked(true);
      const res = answerGoldenBell(goldenBell, null);
      setGoldenBell(res.nextState);
      if (!res.nextState.needsRescueChoice && !res.nextState.finished) {
        autoAdvanceRef.current = window.setTimeout(() => {
          setLocked(false);
          setPickedOption(null);
          setInlineHint(null);
          setInlineEliminated([]);
          setGbTimeLeft(getGoldenBellTimeLimit(res.nextState.currentIndex));
        }, 900);
      } else {
        setLocked(false);
      }
    }
  }, [format, gbStarted, gbTimeLeft, goldenBell, locked]);

  // Olympia Round 1 & Round 3 timers
  useEffect(() => {
    if (format !== 'olympia' || locked) return;
    if (olympia.round === 'khoi-dong') {
      const id = window.setInterval(() => {
        setOlympiaTimeLeft((prev) => {
          if (prev <= 1) {
            window.clearInterval(id);
            return 0;
          }
          if (prev <= 4) playTick();
          return prev - 1;
        });
      }, 1000);
      return () => window.clearInterval(id);
    }
    if (olympia.round === 'tang-toc') {
      const id = window.setInterval(() => {
        setOlympiaSpeedElapsed((s) => s + 1);
      }, 1000);
      return () => window.clearInterval(id);
    }
  }, [format, olympia.round, locked]);

  useEffect(() => {
    if (format === 'olympia' && olympia.round === 'khoi-dong' && !locked && olympiaTimeLeft === 0) {
      playWrong();
      setLocked(true);
      const res = answerOlympiaWarmup(olympia, null);
      setOlympia(res.nextState);
      autoAdvanceRef.current = window.setTimeout(() => {
        setLocked(false);
        setPickedOption(null);
        setOlympiaTimeLeft(10);
      }, 750);
    }
  }, [format, olympia, locked, olympiaTimeLeft]);

  // Active question lookup
  const currentQuestion: ArenaBankQuestion | undefined = useMemo(() => {
    if (format === 'millionaire') return millionaire.questions[millionaire.currentIndex];
    if (format === 'golden-bell') return goldenBell.questions[goldenBell.currentIndex];
    if (format === 'speed60') return speed60.questions[speed60.currentIndex];
    if (format === 'olympia') {
      if (olympia.round === 'khoi-dong') return olympia.warmupQuestions[olympia.warmupIndex];
      if (olympia.round === 'tang-toc') return olympia.speedQuestions[olympia.speedIndex];
      if (olympia.round === 've-dich') return olympia.finishQuestions[olympia.finishIndex];
    }
    return undefined;
  }, [format, millionaire, goldenBell, speed60, olympia]);

  const activeEliminated = useMemo(() => {
    if (format === 'millionaire') return millionaire.eliminatedOptions;
    if (format === 'speed60') return speed60.eliminatedOptions;
    return inlineEliminated;
  }, [format, millionaire.eliminatedOptions, speed60.eliminatedOptions, inlineEliminated]);

  // Unified option selection handler
  const handlePickOption = useCallback(
    (optIdx: number) => {
      if (locked || isFinished || !currentQuestion || activeEliminated.includes(optIdx)) return;
      if (format === 'olympia' && olympia.round === 've-dich' && olympia.activePack === null) {
        return;
      }

      setLocked(true);
      setPickedOption(optIdx);

      if (format === 'speed60') {
        const res = answerSpeed60(speed60, optIdx);
        if (res.isCorrect) {
          playCorrect(res.nextState.combo);
          setOwlCheer(
            res.nextState.feverActive
              ? '🔥 COMBO FEVER! Điểm đang được nhân đôi!'
              : '⚡ Chuẩn xác! Tiếp tục giữ nhịp!',
          );
        } else {
          playWrong();
          setOwlCheer('🦉 Không sao, sang câu tiếp ngay!');
        }

        const delayMs = fastTurn ? 240 : 700;
        autoAdvanceRef.current = window.setTimeout(() => {
          setSpeed60(res.nextState);
          setPickedOption(null);
          setLocked(false);
          setInlineHint(null);
        }, delayMs);
        return;
      }

      if (format === 'millionaire') {
        const delayMs = 280;
        autoAdvanceRef.current = window.setTimeout(() => {
          const res = answerMillionaire(millionaire, optIdx);
          if (res.isCorrect) {
            if (res.reachedSafeMilestone) {
              playMilestone();
              setOwlCheer('🎉 Tuyệt vời! Bạn vừa vượt qua mốc an toàn!');
            } else {
              playCorrect(millionaire.currentIndex + 1);
              setOwlCheer('🦉 Chính xác! Tiến lên nấc thang tiếp theo!');
            }
          } else {
            playWrong();
            setOwlCheer('🦉 Rất tiếc! Bạn vẫn bảo toàn mốc an toàn đã qua.');
          }

          if (res.nextState.finished) {
            autoAdvanceRef.current = window.setTimeout(() => {
              setMillionaire(res.nextState);
              setPickedOption(null);
              setLocked(false);
            }, 700);
          } else {
            pendingAdvanceRef.current = () => {
              setMillionaire(res.nextState);
            };
          }
        }, delayMs);
        return;
      }

      if (format === 'golden-bell') {
        const res = answerGoldenBell(goldenBell, optIdx);
        if (res.isCorrect) {
          playCorrect(res.nextState.combo);
          setOwlCheer(
            res.multiplier > 1
              ? `🔔 Tuyệt đỉnh! Chuỗi ${res.nextState.combo} câu (×${res.multiplier} điểm)!`
              : '🔔 Chính xác!',
          );
        } else {
          playWrong();
          setOwlCheer('💔 Cẩn thận! Mất 1 trái tim bảo vệ.');
        }

        if (res.nextState.finished || res.nextState.needsRescueChoice) {
          autoAdvanceRef.current = window.setTimeout(() => {
            setGoldenBell(res.nextState);
            setPickedOption(null);
            setLocked(false);
          }, 700);
        } else {
          pendingAdvanceRef.current = () => {
            setGoldenBell(res.nextState);
            setGbTimeLeft(getGoldenBellTimeLimit(res.nextState.currentIndex));
          };
        }
        return;
      }

      if (format === 'olympia') {
        if (olympia.round === 'khoi-dong') {
          const res = answerOlympiaWarmup(olympia, optIdx);
          if (res.isCorrect) playCorrect(res.nextState.combo);
          else playWrong();
          autoAdvanceRef.current = window.setTimeout(() => {
            setOlympia(res.nextState);
            setPickedOption(null);
            setLocked(false);
            setInlineHint(null);
            setInlineEliminated([]);
            setOlympiaTimeLeft(10);
          }, 700);
          return;
        }

        if (olympia.round === 'tang-toc') {
          const res = answerOlympiaSpeed(olympia, optIdx, olympiaSpeedElapsed);
          if (res.isCorrect) playCorrect(res.nextState.combo);
          else playWrong();
          if (res.nextState.round === 'finished') {
            autoAdvanceRef.current = window.setTimeout(() => {
              setOlympia(res.nextState);
              setPickedOption(null);
              setLocked(false);
            }, 700);
          } else {
            pendingAdvanceRef.current = () => {
              setOlympia(res.nextState);
              if (res.nextState.round === 'tang-toc') {
                setOlympiaSpeedElapsed(0);
              }
            };
          }
          return;
        }

        if (olympia.round === 've-dich') {
          const res = answerOlympiaFinish(olympia, optIdx);
          if (res.isCorrect) playMilestone();
          else playWrong();
          if (res.nextState.round === 'finished') {
            autoAdvanceRef.current = window.setTimeout(() => {
              setOlympia(res.nextState);
              setPickedOption(null);
              setLocked(false);
            }, 700);
          } else {
            pendingAdvanceRef.current = () => {
              setOlympia(res.nextState);
            };
          }
        }
      }
    },
    [
      locked,
      isFinished,
      currentQuestion,
      activeEliminated,
      format,
      olympia,
      speed60,
      fastTurn,
      millionaire,
      goldenBell,
      olympiaSpeedElapsed,
    ],
  );

  const handleAdvanceManual = useCallback(() => {
    if (!locked || isFinished) return;
    const advanceFn = pendingAdvanceRef.current;
    pendingAdvanceRef.current = null;
    advanceFn?.();
    setPickedOption(null);
    setLocked(false);
    setInlineHint(null);
    setInlineEliminated([]);
  }, [locked, isFinished]);

  // Keyboard shortcuts: 1-4 / A-D to answer, Space/Enter to advance
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')
      ) {
        return;
      }
      const key = e.key.toLowerCase();
      if (key === '1' || key === 'a') handlePickOption(0);
      else if (key === '2' || key === 'b') handlePickOption(1);
      else if (key === '3' || key === 'c') handlePickOption(2);
      else if (key === '4' || key === 'd') handlePickOption(3);
      else if ((key === ' ' || key === 'enter') && locked && !isFinished) {
        e.preventDefault();
        handleAdvanceManual();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlePickOption, handleAdvanceManual, locked, isFinished]);

  // Booster handlers for Speed60 / GoldenBell / Olympia
  const handleUseBoosterExtraTime = () => {
    const res = consumeBooster('extraTime');
    if (!res.ok) return;
    setSpeed60((prev) => applySpeed60ExtraTime(prev, 15));
    onRewardsUpdated(res.state, '⏱️ Đã dùng thẻ +15 giây!');
  };

  const handleUseBoosterFiftyFifty = () => {
    if (!currentQuestion || locked) return;
    const res = consumeBooster('fiftyFifty');
    if (!res.ok) return;
    if (format === 'speed60') {
      setSpeed60((prev) => applySpeed60FiftyFifty(prev));
    } else {
      const wrong = currentQuestion.options
        .map((_, idx) => idx)
        .filter((idx) => idx !== currentQuestion.answerIndex)
        .slice(0, 2);
      setInlineEliminated(wrong);
    }
    onRewardsUpdated(res.state, '✂️ Đã loại bỏ 2 đáp án sai!');
  };

  const handleUseBoosterDouble = () => {
    const res = consumeBooster('doubleScore');
    if (!res.ok) return;
    setSpeed60((prev) => applySpeed60Double(prev));
    onRewardsUpdated(res.state, '⚡ Thẻ ×2 điểm đã kích hoạt cho câu tiếp!');
  };

  const handleUseBoosterOwl = () => {
    if (!currentQuestion || inlineHint) return;
    const res = consumeBooster('owlHint');
    if (!res.ok) return;
    setInlineHint(buildOwlHint(currentQuestion));
    onRewardsUpdated(res.state, '🦉 Cú Toán 1 đã gửi gợi ý!');
  };

  const handleUseBoosterSkip = () => {
    if (locked || format !== 'speed60' || speed60.currentIndex + 1 >= speed60.questions.length) {
      return;
    }
    const res = consumeBooster('skipQuestion');
    if (!res.ok) return;
    setSpeed60((prev) => ({
      ...prev,
      currentIndex: prev.currentIndex + 1,
      eliminatedOptions: [],
    }));
    setInlineHint(null);
    onRewardsUpdated(res.state, '🔄 Đã đổi sang câu hỏi khác!');
  };

  // Golden Bell pre-start variant screen
  if (format === 'golden-bell' && !gbStarted) {
    return (
      <div className={`dt-stage ${isPrimary ? 'dt-stage--bright' : 'dt-stage--studio'}`}>
        <div className="dt-stage__bar">
          <span className="dt-stage-pill">🔔 Rung Chuông Vàng · {grade.label}</span>
          <button type="button" className="dt-close-btn" onClick={onBackToLobby}>
            ← Đổi chế độ
          </button>
        </div>
        <div className="dt-gb-intro">
          <h3>Chọn chế độ Rung Chuông Vàng (20 câu liên tiếp)</h3>
          <p>
            Thời gian mỗi câu rút ngắn dần: <strong>20s</strong> (câu 1–5) → <strong>15s</strong>{' '}
            (câu 6–12) → <strong>12s</strong> (câu 13–20). Đúng liên tiếp nhân điểm đến{' '}
            <strong>×3</strong>!
          </p>
          <div className="dt-variant-grid">
            <button
              type="button"
              className={`dt-variant-card ${gbVariant === 'standard' ? 'is-active' : ''}`}
              onClick={() => setGbVariant('standard')}
            >
              <strong>❤️❤️❤️ Tiêu chuẩn (3 Trái tim)</strong>
              <span>Phù hợp luyện tập &amp; được dùng 1 lần Phao cứu trợ khi hết tim.</span>
            </button>
            <button
              type="button"
              className={`dt-variant-card ${gbVariant === 'hardcore' ? 'is-active' : ''}`}
              onClick={() => setGbVariant('hardcore')}
            >
              <strong>🔔 Khắc nghiệt (1 Mạng duy nhất)</strong>
              <span>Sai 1 câu dừng cuộc chơi ngay lập tức. Dành cho cao thủ!</span>
            </button>
          </div>
          <button
            type="button"
            className="dt-cta-btn"
            onClick={() => {
              setGoldenBell(createGoldenBellState(questions, gbVariant));
              setGbTimeLeft(getGoldenBellTimeLimit(0));
              setGbStarted(true);
            }}
          >
            🚀 Bắt đầu Rung Chuông Vàng
          </button>
        </div>
      </div>
    );
  }

  // Final Podium View
  if (isFinished) {
    let icon = '🏆';
    let title = 'Hoàn thành Game Show!';
    let subtitle = `${grade.label} · ${grade.sub}`;
    let score = 0;
    let correct = 0;
    let total = 0;
    let bestCombo = 0;
    let celebrate = false;

    if (format === 'millionaire') {
      score = millionaire.earnedScore;
      correct = millionaire.wonGrandPrize ? 15 : millionaire.currentIndex;
      total = 15;
      bestCombo = correct;
      icon = millionaire.wonGrandPrize ? '💎' : '🏆';
      title = millionaire.wonGrandPrize
        ? 'CHÚC MỪNG TRIỆU PHÚ TOÁN HỌC!'
        : millionaire.stoppedVoluntarily
          ? `Dừng cuộc chơi an toàn tại câu ${millionaire.currentIndex + 1}`
          : 'Kết thúc hành trình Triệu phú';
      subtitle = `Điểm bảo toàn: ${millionaire.earnedScore} · Mốc an toàn cao nhất: ${millionaire.safeScore}`;
      celebrate = millionaire.wonGrandPrize || millionaire.earnedScore >= 100;
    } else if (format === 'golden-bell') {
      score = goldenBell.score;
      correct = goldenBell.correctCount;
      total = goldenBell.questions.length;
      bestCombo = goldenBell.bestCombo;
      icon = goldenBell.wonBell ? '🔔' : '🏅';
      title = goldenBell.wonBell
        ? 'RUNG CHUÔNG VÀNG THÀNH CÔNG!'
        : `Hoàn thành ${correct}/${total} câu Rung Chuông Vàng`;
      celebrate = goldenBell.wonBell || correct >= 12;
    } else if (format === 'speed60') {
      score = speed60.score;
      correct = speed60.correctCount;
      total = Math.max(1, speed60.answeredCount);
      bestCombo = speed60.bestCombo;
      icon = '⚡';
      title = `Tăng tốc 60 giây · ${correct} câu đúng!`;
      celebrate = correct >= 10;
    } else if (format === 'olympia') {
      score = olympia.score;
      correct = olympia.correctCount;
      total = Math.max(1, olympia.totalQuestionsAnswered);
      bestCombo = olympia.bestCombo;
      icon = '🏔️';
      title = `Đường lên Đỉnh Toán Học · ${score} điểm!`;
      subtitle = `Vòng nguyệt quế ${grade.label} · ${correct}/${total} câu trắc nghiệm + 6 cặp Vượt chướng ngại vật`;
      celebrate = score >= 140;
    }

    return (
      <div className={`dt-stage ${isPrimary ? 'dt-stage--bright' : 'dt-stage--studio'}`}>
        <ScorePodium
          kind="solo"
          icon={icon}
          title={title}
          subtitle={subtitle}
          score={score}
          correct={correct}
          total={total}
          bestCombo={bestCombo}
          rewardSummary={completionInfo?.rewardSummary}
          isNewBest={completionInfo?.isNewBest}
          shareUrl={shareUrl}
          celebrate={celebrate}
          onReplay={() => resetAll(gbVariant)}
          onNewSet={onNewSet}
          onBackToLobby={onBackToLobby}
        />
      </div>
    );
  }

  const formatTitle =
    format === 'millionaire'
      ? '💎 Ai là Triệu phú Toán'
      : format === 'golden-bell'
        ? '🔔 Rung Chuông Vàng'
        : format === 'speed60'
          ? '⚡ Tăng tốc 60s'
          : '🏔️ Đường lên Đỉnh Toán Học';

  const activeTimer =
    format === 'speed60'
      ? speed60.timeLeft
      : format === 'golden-bell'
        ? gbTimeLeft
        : format === 'olympia' && olympia.round === 'khoi-dong'
          ? olympiaTimeLeft
          : null;

  const timerUrgentClass =
    activeTimer !== null
      ? activeTimer <= 5
        ? 'is-danger'
        : activeTimer <= 10
          ? 'is-warn'
          : 'is-safe'
      : '';

  return (
    <div
      className={`dt-stage ${isPrimary ? 'dt-stage--bright' : 'dt-stage--studio'} ${
        format === 'speed60' && speed60.feverActive ? 'is-fever' : ''
      }`}
    >
      {/* Top Stage Header */}
      <div className="dt-stage__bar">
        <div className="dt-stage__meta">
          <span className="dt-stage-pill">{formatTitle}</span>
          <span className="dt-stage-pill">{grade.label}</span>
          {format === 'speed60' && speed60.feverActive && (
            <span className="dt-stage-pill is-gold">🔥 COMBO FEVER ×2</span>
          )}
          {format === 'golden-bell' && (
            <span className="dt-stage-pill">
              {'❤️'.repeat(Math.max(0, goldenBell.hearts)) || '💔'} · ×
              {getComboMultiplier(goldenBell.combo)}
            </span>
          )}
        </div>

        <div className="dt-stage__controls">
          {format === 'speed60' && (
            <button
              type="button"
              className={`dt-mini-btn ${fastTurn ? 'is-active' : ''}`}
              onClick={() => setFastTurn((v) => !v)}
              title="Chuyển câu siêu nhanh sau 250ms"
            >
              ⚡ Fast Turn: {fastTurn ? 'Bật' : 'Tắt'}
            </button>
          )}
          <button
            type="button"
            className="dt-mini-btn"
            onClick={toggleSound}
            aria-label={soundOn ? 'Tắt âm thanh' : 'Bật âm thanh'}
          >
            {soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
            {soundOn ? ' Âm thanh' : ' Đã tắt'}
          </button>
          <button type="button" className="dt-mini-btn" onClick={onBackToLobby}>
            ✕ Thoát
          </button>
        </div>
      </div>

      {/* Primary grade mascot banner + TTS */}
      {isPrimary && (
        <div className="dt-owl-banner">
          <span>{owlCheer}</span>
          {currentQuestion && (
            <button
              type="button"
              className="dt-mini-btn"
              onClick={() => speakPrompt(currentQuestion.prompt)}
            >
              🔊 Đọc câu hỏi
            </button>
          )}
        </div>
      )}

      {/* Golden Bell Rescue Prompt */}
      {format === 'golden-bell' && goldenBell.needsRescueChoice && (
        <div className="dt-rescue-box">
          <h4>🆘 Bạn đã hết trái tim! Dùng Phao Cứu Trợ hồi sinh 1 lần?</h4>
          <p>Hồi phục 1 ❤️ và đi tiếp sang câu kế tiếp (1 lần duy nhất trong trận).</p>
          <div className="dt-podium-actions">
            <button
              type="button"
              className="dt-cta-btn"
              onClick={() => {
                playMilestone();
                const rescued = useGoldenBellRescue(goldenBell);
                setGoldenBell(rescued);
                setPickedOption(null);
                setLocked(false);
                setGbTimeLeft(getGoldenBellTimeLimit(rescued.currentIndex));
              }}
            >
              🛟 Dùng Phao Cứu Trợ (+1 ❤️)
            </button>
            <button
              type="button"
              className="dt-close-btn"
              onClick={() => setGoldenBell((prev) => declineGoldenBellRescue(prev))}
            >
              Dừng cuộc chơi
            </button>
          </div>
        </div>
      )}

      {/* Olympia Round 2: Vượt chướng ngại vật (Matching 6 pairs) */}
      {format === 'olympia' && olympia.round === 'vuot-chuong-ngai-vat' ? (
        <div className="dt-olympia-obstacle">
          <div className="dt-quiz__meta">
            <span>🏔️ Vòng 2: Vượt chướng ngại vật (+10đ/cặp + 20đ giải mã)</span>
            <span>Điểm hiện tại: {olympia.score}</span>
          </div>
          <div className="dt-keyword-box">
            Từ khóa bí mật:{' '}
            <strong>
              {olympia.obstacleMatchedIds.length === olympia.obstaclePairs.length
                ? olympia.obstacleKeyword
                : `${olympia.obstacleMatchedIds.length}/6 mảnh ghép đã mở`}
            </strong>
          </div>
          <div className="dt-match-grid">
            <div className="dt-match-col">
              {olympia.obstaclePairs.map((pair) => {
                const isMatched = olympia.obstacleMatchedIds.includes(pair.id);
                const isSelected = pickedExprId === pair.id;
                return (
                  <button
                    key={pair.id}
                    type="button"
                    disabled={isMatched}
                    className={`dt-match-card ${isMatched ? 'is-matched' : ''} ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => setPickedExprId(pair.id)}
                  >
                    {pair.expression}
                  </button>
                );
              })}
            </div>
            <div className="dt-match-col">
              {shuffledMatchAnswers.map((pair) => {
                const isMatched = olympia.obstacleMatchedIds.includes(pair.id);
                const isWrong = wrongMatchId === pair.id;
                return (
                  <button
                    key={`ans-${pair.id}`}
                    type="button"
                    disabled={isMatched || !pickedExprId}
                    className={`dt-match-card ${isMatched ? 'is-matched' : ''} ${isWrong ? 'is-wrong' : ''}`}
                    onClick={() => {
                      if (!pickedExprId) return;
                      const res = matchOlympiaPair(olympia, pickedExprId, pair.id);
                      if (res.matched) {
                        playCorrect(res.nextState.obstacleMatchedIds.length);
                        setOlympia(res.nextState);
                        setPickedExprId(null);
                        if (res.completedObstacle) {
                          playMilestone();
                          setOlympiaSpeedElapsed(0);
                        }
                      } else {
                        playWrong();
                        setWrongMatchId(pair.id);
                        window.setTimeout(() => setWrongMatchId(null), 400);
                      }
                    }}
                  >
                    = {pair.answer}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : format === 'olympia' && olympia.round === 've-dich' && olympia.activePack === null ? (
        <div className="dt-olympia-pack">
          <div className="dt-quiz__meta">
            <span>
              🏁 Vòng 4: Về đích · Câu {olympia.finishIndex + 1}/{olympia.finishQuestions.length}
            </span>
            <span>Điểm: {olympia.score}</span>
          </div>
          <h4>Chọn gói điểm &amp; Ngôi sao Hy vọng cho câu hỏi tiếp theo</h4>
          <div className="dt-pack-row">
            {([10, 20, 30] as const).map((pack) => (
              <button
                key={pack}
                type="button"
                className={`dt-pack-btn ${selectedFinishPack === pack ? 'is-active' : ''}`}
                onClick={() => setSelectedFinishPack(pack)}
              >
                Gói {pack} điểm
              </button>
            ))}
          </div>
          {!olympia.hopeStarUsed && (
            <label className="dt-star-toggle">
              <input
                type="checkbox"
                checked={useHopeStarNext}
                onChange={(e) => setUseHopeStarNext(e.target.checked)}
              />
              <span>
                ⭐ Đặt Ngôi sao Hy vọng (Đúng ×2 điểm gói · Sai trừ nửa điểm gói, tối đa 1 lần)
              </span>
            </label>
          )}
          <button
            type="button"
            className="dt-cta-btn"
            onClick={() => {
              setOlympia((prev) =>
                selectOlympiaFinishPack(prev, selectedFinishPack, useHopeStarNext),
              );
              setUseHopeStarNext(false);
            }}
          >
            Mở câu hỏi gói {selectedFinishPack} điểm →
          </button>
        </div>
      ) : (
        /* Main Question Stage (with Millionaire sidebar when format === 'millionaire') */
        <div className={format === 'millionaire' ? 'dt-millionaire-layout' : ''}>
          <div className="dt-stage-main">
            {/* Score & Progress Strip */}
            <div className="dt-quiz__meta">
              <span>
                {format === 'millionaire' &&
                  `Câu ${millionaire.currentIndex + 1}/15 · Mốc hiện tại: ${millionaire.earnedScore}đ`}
                {format === 'golden-bell' &&
                  `Câu ${goldenBell.currentIndex + 1}/${goldenBell.questions.length} · Điểm: ${goldenBell.score}`}
                {format === 'speed60' &&
                  `Đã trả lời: ${speed60.answeredCount} · Đúng: ${speed60.correctCount} · Điểm: ${speed60.score}`}
                {format === 'olympia' &&
                  (olympia.round === 'khoi-dong'
                    ? `Vòng 1 Khởi động (${olympia.warmupIndex + 1}/5) · Điểm: ${olympia.score}`
                    : olympia.round === 'tang-toc'
                      ? `Vòng 3 Tăng tốc (${olympia.speedIndex + 1}/3 · ${olympiaSpeedElapsed}s) · Điểm: ${olympia.score}`
                      : `Vòng 4 Về đích (Gói ${olympia.activePack}đ${olympia.hopeStarActiveOnCurrent ? ' · ⭐' : ''}) · Điểm: ${olympia.score}`)}
              </span>

              {activeTimer !== null && (
                <span className={`dt-timer-pill ${timerUrgentClass}`}>⏱️ {activeTimer}s</span>
              )}
            </div>

            {/* Lifelines or Boosters */}
            {format === 'millionaire' ? (
              <LifelinesBar
                mode="millionaire"
                used={millionaire.lifelinesUsed}
                canSkip={millionaire.reserve.length > 0}
                disabled={locked}
                onFiftyFifty={() => setMillionaire((prev) => applyMillionaireFiftyFifty(prev))}
                onOwlHint={() => setMillionaire((prev) => applyMillionaireOwlHint(prev))}
                onAudiencePoll={() => setMillionaire((prev) => applyMillionaireAudiencePoll(prev))}
                onSkip={() => setMillionaire((prev) => applyMillionaireSkip(prev))}
              />
            ) : (
              <LifelinesBar
                mode="boosters"
                rewards={rewards}
                showExtraTime={format === 'speed60'}
                fiftyFiftyDisabled={locked || activeEliminated.length > 0}
                doubleDisabled={format !== 'speed60' || speed60.doubleNext}
                owlHintDisabled={Boolean(inlineHint)}
                skipDisabled={
                  format !== 'speed60' ||
                  locked ||
                  speed60.currentIndex + 1 >= speed60.questions.length
                }
                onUseExtraTime={handleUseBoosterExtraTime}
                onUseFiftyFifty={handleUseBoosterFiftyFifty}
                onUseDouble={format === 'speed60' ? handleUseBoosterDouble : undefined}
                onUseOwlHint={handleUseBoosterOwl}
                onUseSkip={format === 'speed60' ? handleUseBoosterSkip : undefined}
              />
            )}

            {/* Millionaire Audience Poll Chart */}
            {format === 'millionaire' && millionaire.audiencePoll && (
              <div className="dt-poll-box" role="region" aria-label="Kết quả khảo sát khán giả">
                <strong>📊 Khảo sát khán giả trường quay:</strong>
                <div className="dt-poll-bars">
                  {millionaire.audiencePoll.map((pct, i) => (
                    <div key={i} className="dt-poll-row">
                      <span>{LETTERS[i]}</span>
                      <div className="dt-poll-track">
                        <div className="dt-poll-fill" style={{ width: `${pct}%` }} />
                      </div>
                      <span>{pct}%</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Owl Hint Box */}
            {(millionaire.owlHintText || inlineHint) && (
              <div className="dt-hint-box">{millionaire.owlHintText ?? inlineHint}</div>
            )}

            {/* Question Prompt */}
            {currentQuestion && (
              <>
                <div className="dt-quiz__prompt">
                  {currentQuestion.topic && (
                    <span className="dt-topic-tag">🎯 {currentQuestion.topic}</span>
                  )}
                  <ExamMathContent content={currentQuestion.prompt} />
                </div>

                {/* 4 Options */}
                <div className="dt-quiz__options">
                  {currentQuestion.options.map((opt, idx) => {
                    const isEliminated = activeEliminated.includes(idx);
                    const showOutcome = pickedOption !== null && format !== 'speed60';
                    let cls = 'dt-quiz__opt';
                    if (isEliminated) cls += ' is-eliminated';
                    if (showOutcome) {
                      if (idx === currentQuestion.answerIndex) cls += ' is-correct';
                      else if (idx === pickedOption) cls += ' is-wrong';
                    } else if (pickedOption === idx) {
                      cls += ' is-selected';
                    }

                    return (
                      <button
                        key={`${currentQuestion.id}-${idx}`}
                        type="button"
                        className={cls}
                        disabled={locked || isEliminated}
                        onClick={() => handlePickOption(idx)}
                      >
                        <span className="dt-opt-letter">{LETTERS[idx]}.</span>
                        <ExamMathContent content={opt} inline />
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {/* Explanation + Next / Millionaire Safe Stop */}
            <div className="dt-stage-footer">
              {format === 'millionaire' && millionaire.currentIndex >= 5 && !locked && (
                <button
                  type="button"
                  className="dt-close-btn"
                  onClick={() => setMillionaire((prev) => stopMillionaire(prev))}
                >
                  💼 Dừng cuộc chơi &amp; Bảo toàn {millionaire.earnedScore} điểm
                </button>
              )}

              {locked &&
                format !== 'speed60' &&
                !(format === 'olympia' && olympia.round === 'khoi-dong') && (
                  <div className="dt-answer-reveal">
                    {currentQuestion?.explanation && (
                      <div className="dt-explanation-box">
                        <strong>Giải thích:</strong>{' '}
                        <ExamMathContent content={currentQuestion.explanation} />
                      </div>
                    )}
                    <button type="button" className="dt-cta-btn" onClick={handleAdvanceManual}>
                      Câu tiếp theo (Space) →
                    </button>
                  </div>
                )}
            </div>
          </div>

          {/* 15-Milestone Ladder Sidebar for Millionaire */}
          {format === 'millionaire' && (
            <aside className="dt-ladder" aria-label="15 mốc Triệu phú">
              <div className="dt-ladder__title">15 Mốc Triệu phú</div>
              <ol className="dt-ladder__list">
                {[...MILLIONAIRE_LADDER].reverse().map((val, revIdx) => {
                  const step = 15 - revIdx;
                  const isCurrent = step === millionaire.currentIndex + 1;
                  const isPassed = step <= millionaire.currentIndex;
                  const isSafe = MILLIONAIRE_SAFE_LEVELS.includes(step);
                  return (
                    <li
                      key={step}
                      className={`dt-ladder__item ${isCurrent ? 'is-current' : ''} ${
                        isPassed ? 'is-passed' : ''
                      } ${isSafe ? 'is-safe' : ''}`}
                    >
                      <span>Câu {step}</span>
                      <strong>
                        {val}đ {isSafe ? '★' : ''}
                      </strong>
                    </li>
                  );
                })}
              </ol>
            </aside>
          )}
        </div>
      )}
    </div>
  );
}
