import type { ArenaBankQuestion } from '../../data/dau-truong-toan/arena-bank.js';
import {
  TEAM_AVATARS,
  createSeededRng,
  generateMatchPairs,
  type GroupPlayerConfig,
  type MatchPairItem,
} from '../games/edu-games-engine.js';

// ============================================================================
// Format 1: Ai là Triệu phú Toán (15 mốc leo thang)
// ============================================================================

export const MILLIONAIRE_LADDER: readonly number[] = [
  10, 20, 30, 50, 100, 150, 200, 300, 450, 600, 800, 1000, 1300, 1600, 2000,
];

export const MILLIONAIRE_SAFE_LEVELS: readonly number[] = [5, 10, 15];

export interface MillionaireLifelinesUsed {
  fiftyFifty: boolean;
  owlHint: boolean;
  audiencePoll: boolean;
  skipQuestion: boolean;
}

export interface MillionaireState {
  questions: ArenaBankQuestion[];
  reserve: ArenaBankQuestion[];
  currentIndex: number; // 0..14
  earnedScore: number;
  safeScore: number;
  lifelinesUsed: MillionaireLifelinesUsed;
  eliminatedOptions: number[];
  audiencePoll: number[] | null;
  owlHintText: string | null;
  finished: boolean;
  wonGrandPrize: boolean;
  stoppedVoluntarily: boolean;
  failedAtQuestion: number | null;
}

const DIFFICULTY_RANK: Record<NonNullable<ArenaBankQuestion['difficulty']>, number> = {
  'co-ban': 0,
  'trung-binh': 1,
  'nang-cao': 2,
};

export function createMillionaireState(
  questions: readonly ArenaBankQuestion[],
  reserveQuestions: readonly ArenaBankQuestion[] = [],
): MillionaireState {
  const ordered = [...questions]
    .slice(0, 15)
    .sort((a, b) => {
      const ra = DIFFICULTY_RANK[a.difficulty ?? 'co-ban'] ?? 0;
      const rb = DIFFICULTY_RANK[b.difficulty ?? 'co-ban'] ?? 0;
      return ra - rb;
    });

  const extraReserve =
    reserveQuestions.length > 0 ? [...reserveQuestions] : [...questions.slice(15)];

  return {
    questions: ordered,
    reserve: extraReserve,
    currentIndex: 0,
    earnedScore: 0,
    safeScore: 0,
    lifelinesUsed: {
      fiftyFifty: false,
      owlHint: false,
      audiencePoll: false,
      skipQuestion: false,
    },
    eliminatedOptions: [],
    audiencePoll: null,
    owlHintText: null,
    finished: ordered.length === 0,
    wonGrandPrize: false,
    stoppedVoluntarily: false,
    failedAtQuestion: null,
  };
}

export function applyMillionaireFiftyFifty(
  state: MillionaireState,
  rng: () => number = Math.random,
): MillionaireState {
  if (state.finished || state.lifelinesUsed.fiftyFifty) return state;
  const current = state.questions[state.currentIndex];
  if (!current) return state;

  const wrongIndices = current.options
    .map((_, idx) => idx)
    .filter((idx) => idx !== current.answerIndex);

  for (let i = wrongIndices.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const a = wrongIndices[i];
    const b = wrongIndices[j];
    if (a !== undefined && b !== undefined) {
      wrongIndices[i] = b;
      wrongIndices[j] = a;
    }
  }

  return {
    ...state,
    lifelinesUsed: { ...state.lifelinesUsed, fiftyFifty: true },
    eliminatedOptions: wrongIndices.slice(0, 2),
  };
}

export function buildOwlHint(question: ArenaBankQuestion): string {
  const topicNote = question.topic ? `Chủ đề: ${question.topic}. ` : '';
  const correctText = question.options[question.answerIndex] ?? '';
  const rawExp = (question.explanation ?? '').trim();

  if (rawExp) {
    // Strip exact answer value if it appears verbatim as a short standalone conclusion
    const firstSentence = rawExp.split(/(?<=[.!?])\s+/)[0] ?? rawExp;
    const sanitized =
      correctText && firstSentence.includes(correctText) && firstSentence.length < 80
        ? ''
        : firstSentence;
    if (sanitized) {
      return `🦉 Cú Toán 1 gợi ý: ${topicNote}${sanitized}`;
    }
  }

  const prompt = question.prompt;
  if (/[+\-×÷*/]/.test(prompt)) {
    return `🦉 Cú Toán 1 gợi ý: ${topicNote}Tính cẩn thận thứ tự phép tính (nhân/chia trước, cộng/trừ sau) và kiểm tra lại dấu.`;
  }
  if (/x|phương trình|bất phương trình/i.test(prompt)) {
    return `🦉 Cú Toán 1 gợi ý: ${topicNote}Thử biến đổi tương đương hoặc thay nhanh các giá trị hợp lý để kiểm chứng.`;
  }
  return `🦉 Cú Toán 1 gợi ý: ${topicNote}Đọc kỹ giả thiết, loại trừ các đáp án vô lý trước khi chốt phương án cuối.`;
}

export function applyMillionaireOwlHint(state: MillionaireState): MillionaireState {
  if (state.finished || state.lifelinesUsed.owlHint) return state;
  const current = state.questions[state.currentIndex];
  if (!current) return state;
  return {
    ...state,
    lifelinesUsed: { ...state.lifelinesUsed, owlHint: true },
    owlHintText: buildOwlHint(current),
  };
}

export function buildAudiencePoll(
  question: ArenaBankQuestion,
  rng: () => number = Math.random,
): number[] {
  const optionCount = question.options.length || 4;
  const diff = question.difficulty ?? 'co-ban';
  const baseCorrectPct =
    diff === 'co-ban'
      ? 65 + Math.floor(rng() * 14) // 65..78
      : diff === 'trung-binh'
        ? 50 + Math.floor(rng() * 15) // 50..64
        : 38 + Math.floor(rng() * 15); // 38..52

  const remainder = 100 - baseCorrectPct;
  const wrongIndices = Array.from({ length: optionCount }, (_, i) => i).filter(
    (i) => i !== question.answerIndex,
  );
  const weights = wrongIndices.map(() => 0.2 + rng());
  const totalWeight = weights.reduce((s, w) => s + w, 0) || 1;

  const result = new Array<number>(optionCount).fill(0);
  result[question.answerIndex] = baseCorrectPct;

  let distributed = 0;
  wrongIndices.forEach((optIdx, i) => {
    if (i === wrongIndices.length - 1) {
      result[optIdx] = Math.max(0, remainder - distributed);
    } else {
      const share = Math.round((remainder * (weights[i] ?? 1)) / totalWeight);
      const clamped = Math.min(share, remainder - distributed);
      result[optIdx] = clamped;
      distributed += clamped;
    }
  });

  return result;
}

export function applyMillionaireAudiencePoll(
  state: MillionaireState,
  rng: () => number = Math.random,
): MillionaireState {
  if (state.finished || state.lifelinesUsed.audiencePoll) return state;
  const current = state.questions[state.currentIndex];
  if (!current) return state;
  return {
    ...state,
    lifelinesUsed: { ...state.lifelinesUsed, audiencePoll: true },
    audiencePoll: buildAudiencePoll(current, rng),
  };
}

export function applyMillionaireSkip(state: MillionaireState): MillionaireState {
  if (state.finished || state.lifelinesUsed.skipQuestion || state.reserve.length === 0) {
    return state;
  }
  const [replacement, ...restReserve] = state.reserve;
  if (!replacement) return state;

  const nextQuestions = [...state.questions];
  nextQuestions[state.currentIndex] = replacement;
  return {
    ...state,
    questions: nextQuestions,
    reserve: restReserve,
    lifelinesUsed: { ...state.lifelinesUsed, skipQuestion: true },
    eliminatedOptions: [],
    audiencePoll: null,
    owlHintText: null,
  };
}

export function answerMillionaire(
  state: MillionaireState,
  optionIndex: number | null,
): {
  nextState: MillionaireState;
  isCorrect: boolean;
  reachedSafeMilestone: boolean;
} {
  if (state.finished) {
    return { nextState: state, isCorrect: false, reachedSafeMilestone: false };
  }
  const current = state.questions[state.currentIndex];
  if (!current) {
    return {
      nextState: { ...state, finished: true },
      isCorrect: false,
      reachedSafeMilestone: false,
    };
  }

  const isCorrect = optionIndex !== null && optionIndex === current.answerIndex;
  const stepNumber = state.currentIndex + 1;
  const tierValue = MILLIONAIRE_LADDER[state.currentIndex] ?? MILLIONAIRE_LADDER[MILLIONAIRE_LADDER.length - 1] ?? 100;

  if (isCorrect) {
    const isSafe = MILLIONAIRE_SAFE_LEVELS.includes(stepNumber);
    const nextSafe = isSafe ? tierValue : state.safeScore;
    const isLast = stepNumber >= state.questions.length;

    return {
      isCorrect: true,
      reachedSafeMilestone: isSafe,
      nextState: {
        ...state,
        currentIndex: isLast ? state.currentIndex : state.currentIndex + 1,
        earnedScore: tierValue,
        safeScore: nextSafe,
        eliminatedOptions: [],
        audiencePoll: null,
        owlHintText: null,
        finished: isLast,
        wonGrandPrize: isLast && stepNumber === 15,
      },
    };
  }

  return {
    isCorrect: false,
    reachedSafeMilestone: false,
    nextState: {
      ...state,
      earnedScore: state.safeScore,
      finished: true,
      wonGrandPrize: false,
      failedAtQuestion: stepNumber,
    },
  };
}

export function stopMillionaire(state: MillionaireState): MillionaireState {
  if (state.finished || state.currentIndex < 5) return state;
  return {
    ...state,
    finished: true,
    stoppedVoluntarily: true,
  };
}

// ============================================================================
// Format 2: Rung Chuông Vàng (Sinh tồn 20 câu)
// ============================================================================

export type GoldenBellVariant = 'standard' | 'hardcore';

export interface GoldenBellState {
  variant: GoldenBellVariant;
  questions: ArenaBankQuestion[];
  currentIndex: number;
  hearts: number;
  maxHearts: number;
  rescueAvailable: boolean;
  rescueUsed: boolean;
  needsRescueChoice: boolean;
  score: number;
  correctCount: number;
  combo: number;
  bestCombo: number;
  finished: boolean;
  wonBell: boolean;
}

export function getGoldenBellTimeLimit(questionIndex: number): number {
  if (questionIndex < 5) return 20;
  if (questionIndex < 12) return 15;
  return 12;
}

export function getComboMultiplier(combo: number): number {
  if (combo >= 10) return 3;
  if (combo >= 5) return 2;
  if (combo >= 3) return 1.5;
  return 1;
}

export function createGoldenBellState(
  questions: readonly ArenaBankQuestion[],
  variant: GoldenBellVariant = 'standard',
): GoldenBellState {
  const maxHearts = variant === 'hardcore' ? 1 : 3;
  const list = questions.slice(0, 20);
  return {
    variant,
    questions: list,
    currentIndex: 0,
    hearts: maxHearts,
    maxHearts,
    rescueAvailable: variant === 'standard',
    rescueUsed: false,
    needsRescueChoice: false,
    score: 0,
    correctCount: 0,
    combo: 0,
    bestCombo: 0,
    finished: list.length === 0,
    wonBell: false,
  };
}

export function answerGoldenBell(
  state: GoldenBellState,
  optionIndex: number | null,
): {
  nextState: GoldenBellState;
  isCorrect: boolean;
  pointsDelta: number;
  multiplier: number;
  knockedOut: boolean;
  wonBell: boolean;
} {
  if (state.finished || state.needsRescueChoice) {
    return {
      nextState: state,
      isCorrect: false,
      pointsDelta: 0,
      multiplier: 1,
      knockedOut: false,
      wonBell: state.wonBell,
    };
  }

  const current = state.questions[state.currentIndex];
  if (!current) {
    return {
      nextState: { ...state, finished: true },
      isCorrect: false,
      pointsDelta: 0,
      multiplier: 1,
      knockedOut: false,
      wonBell: false,
    };
  }

  const isCorrect = optionIndex !== null && optionIndex === current.answerIndex;
  if (isCorrect) {
    const nextCombo = state.combo + 1;
    const multiplier = getComboMultiplier(nextCombo);
    const pointsDelta = Math.round(20 * multiplier);
    const isLast = state.currentIndex + 1 >= state.questions.length;

    return {
      isCorrect: true,
      pointsDelta,
      multiplier,
      knockedOut: false,
      wonBell: isLast,
      nextState: {
        ...state,
        currentIndex: isLast ? state.currentIndex : state.currentIndex + 1,
        score: state.score + pointsDelta,
        correctCount: state.correctCount + 1,
        combo: nextCombo,
        bestCombo: Math.max(state.bestCombo, nextCombo),
        finished: isLast,
        wonBell: isLast,
      },
    };
  }

  const nextHearts = Math.max(0, state.hearts - 1);
  const canRescue = nextHearts === 0 && state.rescueAvailable && !state.rescueUsed;
  const isLast = state.currentIndex + 1 >= state.questions.length;
  const knockedOut = nextHearts === 0 && !canRescue;

  return {
    isCorrect: false,
    pointsDelta: 0,
    multiplier: 1,
    knockedOut,
    wonBell: false,
    nextState: {
      ...state,
      hearts: nextHearts,
      combo: 0,
      needsRescueChoice: canRescue,
      currentIndex:
        canRescue || knockedOut || isLast ? state.currentIndex : state.currentIndex + 1,
      finished: knockedOut || (!canRescue && isLast),
      wonBell: false,
    },
  };
}

export function useGoldenBellRescue(state: GoldenBellState): GoldenBellState {
  if (state.finished || !state.rescueAvailable || state.rescueUsed || state.variant === 'hardcore') {
    return state;
  }
  const isLast = state.currentIndex + 1 >= state.questions.length;
  return {
    ...state,
    hearts: 1,
    rescueAvailable: false,
    rescueUsed: true,
    needsRescueChoice: false,
    currentIndex: isLast ? state.currentIndex : state.currentIndex + 1,
    finished: isLast,
  };
}

export function declineGoldenBellRescue(state: GoldenBellState): GoldenBellState {
  if (!state.needsRescueChoice) return state;
  return {
    ...state,
    needsRescueChoice: false,
    finished: true,
  };
}

// ============================================================================
// Format 3: Tăng tốc 60 Giây (Speed Blitz + Combo Fever)
// ============================================================================

export interface Speed60State {
  questions: ArenaBankQuestion[];
  currentIndex: number;
  timeLeft: number;
  score: number;
  correctCount: number;
  answeredCount: number;
  combo: number;
  bestCombo: number;
  feverThreshold: number;
  feverActive: boolean;
  doubleNext: boolean;
  eliminatedOptions: number[];
  finished: boolean;
}

export function createSpeed60State(questions: readonly ArenaBankQuestion[]): Speed60State {
  return {
    questions: [...questions],
    currentIndex: 0,
    timeLeft: 60,
    score: 0,
    correctCount: 0,
    answeredCount: 0,
    combo: 0,
    bestCombo: 0,
    feverThreshold: 5,
    feverActive: false,
    doubleNext: false,
    eliminatedOptions: [],
    finished: questions.length === 0,
  };
}

export function answerSpeed60(
  state: Speed60State,
  optionIndex: number,
): {
  nextState: Speed60State;
  isCorrect: boolean;
  pointsDelta: number;
} {
  if (state.finished) {
    return { nextState: state, isCorrect: false, pointsDelta: 0 };
  }
  const current = state.questions[state.currentIndex];
  if (!current) {
    return { nextState: { ...state, finished: true }, isCorrect: false, pointsDelta: 0 };
  }

  const isCorrect = optionIndex === current.answerIndex;
  const nextCombo = isCorrect ? state.combo + 1 : 0;
  const nextFever = nextCombo >= state.feverThreshold;
  const basePoints = isCorrect ? 20 : 0;
  const feverMultiplier = nextFever ? 2 : 1;
  const doubleMultiplier = state.doubleNext ? 2 : 1;
  const pointsDelta = basePoints * feverMultiplier * doubleMultiplier;

  const hasNext = state.currentIndex + 1 < state.questions.length;
  return {
    isCorrect,
    pointsDelta,
    nextState: {
      ...state,
      currentIndex: hasNext ? state.currentIndex + 1 : state.currentIndex,
      score: state.score + pointsDelta,
      correctCount: state.correctCount + (isCorrect ? 1 : 0),
      answeredCount: state.answeredCount + 1,
      combo: nextCombo,
      bestCombo: Math.max(state.bestCombo, nextCombo),
      feverActive: nextFever,
      doubleNext: false,
      eliminatedOptions: [],
      finished: !hasNext,
    },
  };
}

export function applySpeed60ExtraTime(state: Speed60State, seconds = 15): Speed60State {
  if (state.finished) return state;
  return { ...state, timeLeft: state.timeLeft + seconds };
}

export function applySpeed60FiftyFifty(
  state: Speed60State,
  rng: () => number = Math.random,
): Speed60State {
  if (state.finished || state.eliminatedOptions.length > 0) return state;
  const current = state.questions[state.currentIndex];
  if (!current) return state;
  const wrong = current.options
    .map((_, idx) => idx)
    .filter((idx) => idx !== current.answerIndex);
  for (let i = wrong.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const a = wrong[i];
    const b = wrong[j];
    if (a !== undefined && b !== undefined) {
      wrong[i] = b;
      wrong[j] = a;
    }
  }
  return { ...state, eliminatedOptions: wrong.slice(0, 2) };
}

export function applySpeed60Double(state: Speed60State): Speed60State {
  if (state.finished || state.doubleNext) return state;
  return { ...state, doubleNext: true };
}

// ============================================================================
// Format 4: Đường lên Đỉnh Toán Học (Olympia Mini 4 Vòng)
// ============================================================================

export type OlympiaRound =
  | 'khoi-dong'
  | 'vuot-chuong-ngai-vat'
  | 'tang-toc'
  | 've-dich'
  | 'finished';

export type OlympiaPackValue = 10 | 20 | 30;

const OLYMPIA_KEYWORDS = [
  'HẰNG ĐẲNG THỨC',
  'ĐỊNH LÍ PYTAGO',
  'PHƯƠNG TRÌNH',
  'ĐẠO HÀM',
  'TÍCH PHÂN',
  'SỐ NGUYÊN TỐ',
  'TỈ SỐ PHẦN TRĂM',
] as const;

export interface OlympiaState {
  round: OlympiaRound;
  score: number;
  correctCount: number;
  totalQuestionsAnswered: number;
  combo: number;
  bestCombo: number;
  // Vòng 1: Khởi động (5 câu x 10s)
  warmupQuestions: ArenaBankQuestion[];
  warmupIndex: number;
  // Vòng 2: Vượt chướng ngại vật (6 cặp + từ khóa)
  obstaclePairs: MatchPairItem[];
  obstacleMatchedIds: string[];
  obstacleKeyword: string;
  // Vòng 3: Tăng tốc (3 câu tính theo giây)
  speedQuestions: ArenaBankQuestion[];
  speedIndex: number;
  // Vòng 4: Về đích (3 câu chọn gói 10/20/30 + Ngôi sao Hy vọng)
  finishQuestions: ArenaBankQuestion[];
  finishIndex: number;
  activePack: OlympiaPackValue | null;
  hopeStarUsed: boolean;
  hopeStarActiveOnCurrent: boolean;
}

export function scoreOlympiaSpeed(elapsedSeconds: number): number {
  if (elapsedSeconds <= 5) return 40;
  if (elapsedSeconds <= 10) return 30;
  if (elapsedSeconds <= 15) return 20;
  return 10;
}

export function createOlympiaState(params: {
  grade: number;
  questions: readonly ArenaBankQuestion[];
  seed?: string;
}): OlympiaState {
  const rng = createSeededRng(`olympia:${params.grade}:${params.seed ?? 'default'}`);
  const warmupQuestions = params.questions.slice(0, 5);
  const speedQuestions = params.questions.slice(5, 8);
  const finishQuestions = params.questions.slice(8, 11);
  const obstaclePairs = generateMatchPairs(params.grade, 6, rng);
  const keywordIdx = Math.floor(rng() * OLYMPIA_KEYWORDS.length);
  const obstacleKeyword = OLYMPIA_KEYWORDS[keywordIdx] ?? OLYMPIA_KEYWORDS[0];

  return {
    round: 'khoi-dong',
    score: 0,
    correctCount: 0,
    totalQuestionsAnswered: 0,
    combo: 0,
    bestCombo: 0,
    warmupQuestions,
    warmupIndex: 0,
    obstaclePairs,
    obstacleMatchedIds: [],
    obstacleKeyword,
    speedQuestions,
    speedIndex: 0,
    finishQuestions,
    finishIndex: 0,
    activePack: null,
    hopeStarUsed: false,
    hopeStarActiveOnCurrent: false,
  };
}

export function answerOlympiaWarmup(
  state: OlympiaState,
  optionIndex: number | null,
): { nextState: OlympiaState; isCorrect: boolean; pointsDelta: number } {
  if (state.round !== 'khoi-dong') {
    return { nextState: state, isCorrect: false, pointsDelta: 0 };
  }
  const current = state.warmupQuestions[state.warmupIndex];
  const isCorrect = Boolean(current && optionIndex !== null && optionIndex === current.answerIndex);
  const pointsDelta = isCorrect ? 10 : 0;
  const nextCombo = isCorrect ? state.combo + 1 : 0;
  const nextIndex = state.warmupIndex + 1;
  const moveToNextRound = nextIndex >= state.warmupQuestions.length;

  return {
    isCorrect,
    pointsDelta,
    nextState: {
      ...state,
      score: state.score + pointsDelta,
      correctCount: state.correctCount + (isCorrect ? 1 : 0),
      totalQuestionsAnswered: state.totalQuestionsAnswered + 1,
      combo: nextCombo,
      bestCombo: Math.max(state.bestCombo, nextCombo),
      warmupIndex: moveToNextRound ? state.warmupIndex : nextIndex,
      round: moveToNextRound ? 'vuot-chuong-ngai-vat' : 'khoi-dong',
    },
  };
}

export function matchOlympiaPair(
  state: OlympiaState,
  exprId: string,
  answerId: string,
): {
  nextState: OlympiaState;
  matched: boolean;
  completedObstacle: boolean;
  pointsDelta: number;
} {
  if (state.round !== 'vuot-chuong-ngai-vat') {
    return { nextState: state, matched: false, completedObstacle: false, pointsDelta: 0 };
  }
  if (exprId !== answerId || state.obstacleMatchedIds.includes(exprId)) {
    return { nextState: state, matched: false, completedObstacle: false, pointsDelta: 0 };
  }

  const nextMatched = [...state.obstacleMatchedIds, exprId];
  const completedObstacle = nextMatched.length >= state.obstaclePairs.length;
  const pointsDelta = 10 + (completedObstacle ? 20 : 0);

  return {
    matched: true,
    completedObstacle,
    pointsDelta,
    nextState: {
      ...state,
      score: state.score + pointsDelta,
      obstacleMatchedIds: nextMatched,
      round: completedObstacle ? 'tang-toc' : 'vuot-chuong-ngai-vat',
    },
  };
}

export function answerOlympiaSpeed(
  state: OlympiaState,
  optionIndex: number | null,
  elapsedSeconds: number,
): { nextState: OlympiaState; isCorrect: boolean; pointsDelta: number } {
  if (state.round !== 'tang-toc') {
    return { nextState: state, isCorrect: false, pointsDelta: 0 };
  }
  const current = state.speedQuestions[state.speedIndex];
  const isCorrect = Boolean(current && optionIndex !== null && optionIndex === current.answerIndex);
  const pointsDelta = isCorrect ? scoreOlympiaSpeed(elapsedSeconds) : 0;
  const nextCombo = isCorrect ? state.combo + 1 : 0;
  const nextIndex = state.speedIndex + 1;
  const moveToNextRound = nextIndex >= state.speedQuestions.length;

  return {
    isCorrect,
    pointsDelta,
    nextState: {
      ...state,
      score: state.score + pointsDelta,
      correctCount: state.correctCount + (isCorrect ? 1 : 0),
      totalQuestionsAnswered: state.totalQuestionsAnswered + 1,
      combo: nextCombo,
      bestCombo: Math.max(state.bestCombo, nextCombo),
      speedIndex: moveToNextRound ? state.speedIndex : nextIndex,
      round: moveToNextRound ? 've-dich' : 'tang-toc',
    },
  };
}

export function selectOlympiaFinishPack(
  state: OlympiaState,
  pack: OlympiaPackValue,
  useHopeStar = false,
): OlympiaState {
  if (state.round !== 've-dich' || state.activePack !== null) return state;
  const activateStar = useHopeStar && !state.hopeStarUsed;
  return {
    ...state,
    activePack: pack,
    hopeStarUsed: state.hopeStarUsed || activateStar,
    hopeStarActiveOnCurrent: activateStar,
  };
}

export function answerOlympiaFinish(
  state: OlympiaState,
  optionIndex: number | null,
): { nextState: OlympiaState; isCorrect: boolean; pointsDelta: number } {
  if (state.round !== 've-dich' || state.activePack === null) {
    return { nextState: state, isCorrect: false, pointsDelta: 0 };
  }
  const current = state.finishQuestions[state.finishIndex];
  const isCorrect = Boolean(current && optionIndex !== null && optionIndex === current.answerIndex);
  const pack = state.activePack;
  const pointsDelta = isCorrect
    ? pack * (state.hopeStarActiveOnCurrent ? 2 : 1)
    : state.hopeStarActiveOnCurrent
      ? -Math.round(pack / 2)
      : 0;

  const nextCombo = isCorrect ? state.combo + 1 : 0;
  const nextIndex = state.finishIndex + 1;
  const finished = nextIndex >= state.finishQuestions.length;

  return {
    isCorrect,
    pointsDelta,
    nextState: {
      ...state,
      score: Math.max(0, state.score + pointsDelta),
      correctCount: state.correctCount + (isCorrect ? 1 : 0),
      totalQuestionsAnswered: state.totalQuestionsAnswered + 1,
      combo: nextCombo,
      bestCombo: Math.max(state.bestCombo, nextCombo),
      finishIndex: finished ? state.finishIndex : nextIndex,
      activePack: null,
      hopeStarActiveOnCurrent: false,
      round: finished ? 'finished' : 've-dich',
    },
  };
}

// ============================================================================
// Format 5: Sân khấu Lớp học & Máy chiếu (2–6 Đội · Luân phiên & Buzzer)
// ============================================================================

export type ClassroomRuleMode = 'turn' | 'buzzer';
export type ClassroomPackValue = 10 | 20 | 30;

export interface ClassroomTeamState extends GroupPlayerConfig {
  score: number;
  correct: number;
  answered: number;
  combo: number;
  bestCombo: number;
  hopeStarUsed: boolean;
}

export interface ClassroomShowState {
  grade: number;
  ruleMode: ClassroomRuleMode;
  roundsPerTeam: number;
  turnSeconds: number;
  teams: ClassroomTeamState[];
  questions: ArenaBankQuestion[];
  questionIndex: number;
  currentTeamIndex: number;
  currentRound: number;
  totalTurns: number;
  completedTurns: number;
  // Turn mode options
  selectedPack: ClassroomPackValue | null;
  hopeStarActive: boolean;
  // Buzzer mode state
  buzzedTeamIndex: number | null;
  triedTeamIndices: number[];
  finished: boolean;
}

export interface RankedClassroomTeam extends ClassroomTeamState {
  rank: number;
}

export function createClassroomShow(params: {
  grade: number;
  teams: readonly GroupPlayerConfig[];
  roundsPerTeam: number;
  ruleMode: ClassroomRuleMode;
  turnSeconds: number;
  questions: readonly ArenaBankQuestion[];
}): ClassroomShowState {
  const sanitizedTeams: ClassroomTeamState[] = params.teams.slice(0, 6).map((t, idx) => ({
    id: t.id || `team-${idx + 1}`,
    name: t.name.trim() || `Đội ${idx + 1}`,
    avatar: t.avatar || TEAM_AVATARS[idx % TEAM_AVATARS.length] || '🌟',
    score: 0,
    correct: 0,
    answered: 0,
    combo: 0,
    bestCombo: 0,
    hopeStarUsed: false,
  }));

  const totalTurns =
    params.ruleMode === 'turn'
      ? sanitizedTeams.length * params.roundsPerTeam
      : Math.min(params.questions.length, sanitizedTeams.length * params.roundsPerTeam);

  return {
    grade: params.grade,
    ruleMode: params.ruleMode,
    roundsPerTeam: params.roundsPerTeam,
    turnSeconds: params.turnSeconds,
    teams: sanitizedTeams,
    questions: [...params.questions],
    questionIndex: 0,
    currentTeamIndex: 0,
    currentRound: 1,
    totalTurns,
    completedTurns: 0,
    selectedPack: params.ruleMode === 'turn' ? 20 : null,
    hopeStarActive: false,
    buzzedTeamIndex: null,
    triedTeamIndices: [],
    finished: sanitizedTeams.length === 0 || params.questions.length === 0,
  };
}

export function selectClassroomPack(
  state: ClassroomShowState,
  pack: ClassroomPackValue,
  useHopeStar = false,
): ClassroomShowState {
  if (state.finished || state.ruleMode !== 'turn') return state;
  const activeTeam = state.teams[state.currentTeamIndex];
  if (!activeTeam) return state;
  const activateStar = useHopeStar && !activeTeam.hopeStarUsed;
  return {
    ...state,
    selectedPack: pack,
    hopeStarActive: activateStar,
  };
}

export function answerClassroomTurn(
  state: ClassroomShowState,
  optionIndex: number | null,
  timeLeftSec: number,
): {
  nextState: ClassroomShowState;
  isCorrect: boolean;
  pointsDelta: number;
  correctIndex: number;
} {
  const currentQ = state.questions[state.questionIndex];
  if (state.finished || state.ruleMode !== 'turn' || !currentQ) {
    return {
      nextState: state,
      isCorrect: false,
      pointsDelta: 0,
      correctIndex: currentQ?.answerIndex ?? 0,
    };
  }

  const isCorrect = optionIndex !== null && optionIndex === currentQ.answerIndex;
  const pack = state.selectedPack ?? 20;
  const isFinalRound = state.currentRound === state.roundsPerTeam && state.roundsPerTeam > 1;
  const roundMult = isFinalRound ? 2 : 1;
  const speedBonus = isCorrect ? Math.max(0, Math.min(10, Math.round(timeLeftSec / 2))) : 0;

  let pointsDelta = 0;
  if (isCorrect) {
    pointsDelta = (pack + speedBonus) * (state.hopeStarActive ? 2 : 1) * roundMult;
  } else if (state.hopeStarActive) {
    pointsDelta = -Math.round(pack / 2);
  }

  const nextTeams = state.teams.map((t, idx) => {
    if (idx !== state.currentTeamIndex) return t;
    const nextCombo = isCorrect ? t.combo + 1 : 0;
    return {
      ...t,
      score: Math.max(0, t.score + pointsDelta),
      correct: t.correct + (isCorrect ? 1 : 0),
      answered: t.answered + 1,
      combo: nextCombo,
      bestCombo: Math.max(t.bestCombo, nextCombo),
      hopeStarUsed: t.hopeStarUsed || state.hopeStarActive,
    };
  });

  const nextCompleted = state.completedTurns + 1;
  const nextQIdx = state.questionIndex + 1;
  const finished = nextCompleted >= state.totalTurns || nextQIdx >= state.questions.length;
  const nextTeamIndex = (state.currentTeamIndex + 1) % nextTeams.length;
  const nextRound = Math.min(
    state.roundsPerTeam,
    Math.floor(nextCompleted / nextTeams.length) + 1,
  );

  return {
    isCorrect,
    pointsDelta,
    correctIndex: currentQ.answerIndex,
    nextState: {
      ...state,
      teams: nextTeams,
      questionIndex: finished ? state.questionIndex : nextQIdx,
      currentTeamIndex: nextTeamIndex,
      currentRound: nextRound,
      completedTurns: nextCompleted,
      selectedPack: 20,
      hopeStarActive: false,
      finished,
    },
  };
}

export function buzzClassroomTeam(
  state: ClassroomShowState,
  teamIndex: number,
): ClassroomShowState {
  if (
    state.finished ||
    state.ruleMode !== 'buzzer' ||
    state.buzzedTeamIndex !== null ||
    teamIndex < 0 ||
    teamIndex >= state.teams.length ||
    state.triedTeamIndices.includes(teamIndex)
  ) {
    return state;
  }
  return {
    ...state,
    buzzedTeamIndex: teamIndex,
  };
}

export function answerClassroomBuzzer(
  state: ClassroomShowState,
  optionIndex: number | null,
): {
  nextState: ClassroomShowState;
  isCorrect: boolean;
  pointsDelta: number;
  questionResolved: boolean;
  correctIndex: number;
} {
  const currentQ = state.questions[state.questionIndex];
  if (
    state.finished ||
    state.ruleMode !== 'buzzer' ||
    state.buzzedTeamIndex === null ||
    !currentQ
  ) {
    return {
      nextState: state,
      isCorrect: false,
      pointsDelta: 0,
      questionResolved: false,
      correctIndex: currentQ?.answerIndex ?? 0,
    };
  }

  const teamIdx = state.buzzedTeamIndex;
  const isCorrect = optionIndex !== null && optionIndex === currentQ.answerIndex;
  const isStealAttempt = state.triedTeamIndices.length > 0;
  const pointsDelta = isCorrect ? (isStealAttempt ? 25 : 30) : -5;

  const nextTeams = state.teams.map((t, idx) => {
    if (idx !== teamIdx) return t;
    const nextCombo = isCorrect ? t.combo + 1 : 0;
    return {
      ...t,
      score: Math.max(0, t.score + pointsDelta),
      correct: t.correct + (isCorrect ? 1 : 0),
      answered: t.answered + 1,
      combo: nextCombo,
      bestCombo: Math.max(t.bestCombo, nextCombo),
    };
  });

  const nextTried = [...state.triedTeamIndices, teamIdx];
  const allTeamsTried = nextTried.length >= nextTeams.length;
  const questionResolved = isCorrect || allTeamsTried;

  if (!questionResolved) {
    return {
      isCorrect: false,
      pointsDelta,
      questionResolved: false,
      correctIndex: currentQ.answerIndex,
      nextState: {
        ...state,
        teams: nextTeams,
        buzzedTeamIndex: null,
        triedTeamIndices: nextTried,
      },
    };
  }

  const nextCompleted = state.completedTurns + 1;
  const nextQIdx = state.questionIndex + 1;
  const finished = nextCompleted >= state.totalTurns || nextQIdx >= state.questions.length;

  return {
    isCorrect,
    pointsDelta,
    questionResolved: true,
    correctIndex: currentQ.answerIndex,
    nextState: {
      ...state,
      teams: nextTeams,
      questionIndex: finished ? state.questionIndex : nextQIdx,
      completedTurns: nextCompleted,
      buzzedTeamIndex: null,
      triedTeamIndices: [],
      finished,
    },
  };
}

export function skipClassroomBuzzerQuestion(state: ClassroomShowState): ClassroomShowState {
  if (state.finished || state.ruleMode !== 'buzzer') return state;
  const nextCompleted = state.completedTurns + 1;
  const nextQIdx = state.questionIndex + 1;
  const finished = nextCompleted >= state.totalTurns || nextQIdx >= state.questions.length;

  return {
    ...state,
    questionIndex: finished ? state.questionIndex : nextQIdx,
    completedTurns: nextCompleted,
    buzzedTeamIndex: null,
    triedTeamIndices: [],
    finished,
  };
}

export function rankClassroomTeams(teams: readonly ClassroomTeamState[]): RankedClassroomTeam[] {
  const sorted = [...teams].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.correct !== a.correct) return b.correct - a.correct;
    return b.bestCombo - a.bestCombo;
  });

  return sorted.map((team, idx) => {
    const prev = sorted[idx - 1];
    const tied = prev && prev.score === team.score && prev.correct === team.correct;
    return {
      ...team,
      rank: tied ? (idx === 0 ? 1 : idx) : idx + 1,
    };
  });
}
