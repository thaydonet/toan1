import { ARENA_CLASS_GRADES, generateArenaQuestion, type ArenaClassGrade } from '../math-arena.js';
import type { EducationLevelId } from '../hoc-toan/service.js';

export interface EduLevelMeta {
  id: EducationLevelId;
  label: string;
  shortLabel: string;
  rangeLabel: string;
  subtitle: string;
  grades: readonly number[];
}

export const EDU_GAME_LEVELS: readonly EduLevelMeta[] = [
  {
    id: 'tieu-hoc',
    label: 'Cấp 1 · Tiểu học',
    shortLabel: 'Tiểu học',
    rangeLabel: 'Lớp 1–5',
    subtitle: 'Tính nhẩm, bảng nhân chia, phân số & tỉ số %',
    grades: [1, 2, 3, 4, 5],
  },
  {
    id: 'thcs',
    label: 'Cấp 2 · THCS',
    shortLabel: 'THCS',
    rangeLabel: 'Lớp 6–9',
    subtitle: 'Số nguyên, lũy thừa, hằng đẳng thức & phương trình',
    grades: [6, 7, 8, 9],
  },
  {
    id: 'thpt',
    label: 'Cấp 3 · THPT',
    shortLabel: 'THPT',
    rangeLabel: 'Lớp 10–12',
    subtitle: 'Vector, cấp số, đạo hàm, logarit & tích phân',
    grades: [10, 11, 12],
  },
];

export interface EduQuestion {
  id: string;
  grade: number;
  prompt: string;
  answer: number;
  options: number[];
  explanation: string;
  visual?: string;
}

export interface MatchPairItem {
  id: string;
  expression: string;
  answer: number;
}

export interface GroupPlayerConfig {
  id: string;
  name: string;
  avatar: string;
}

export interface GroupPlayerState extends GroupPlayerConfig {
  score: number;
  correct: number;
  answered: number;
  combo: number;
  bestCombo: number;
}

export interface GroupMatchConfig {
  grade: number;
  players: GroupPlayerConfig[];
  roundsPerPlayer: number;
  turnSeconds: number;
  seed: string;
}

export interface GroupMatchState {
  config: GroupMatchConfig;
  players: GroupPlayerState[];
  currentPlayerIndex: number;
  currentRound: number; // 1-based round per player
  totalTurns: number;
  completedTurns: number;
  currentQuestion: EduQuestion;
  finished: boolean;
}

export interface TeamPreset {
  id: string;
  label: string;
  players: GroupPlayerConfig[];
}

export const TEAM_AVATARS = ['🦁', '🐼', '🦊', '🐯', '🦉', '🚀', '🌟', '🐉'] as const;

export const TEAM_PRESETS: readonly TeamPreset[] = [
  {
    id: '2-doi',
    label: '2 Đội lớp học',
    players: [
      { id: 'team-1', name: 'Đội Xanh', avatar: '🦁' },
      { id: 'team-2', name: 'Đội Vàng', avatar: '🐯' },
    ],
  },
  {
    id: '4-to',
    label: '4 Tổ thi đua',
    players: [
      { id: 'to-1', name: 'Tổ 1', avatar: '🚀' },
      { id: 'to-2', name: 'Tổ 2', avatar: '🦉' },
      { id: 'to-3', name: 'Tổ 3', avatar: '🦊' },
      { id: 'to-4', name: 'Tổ 4', avatar: '🐼' },
    ],
  },
  {
    id: '2-ban',
    label: '2 Bạn đấu đơn',
    players: [
      { id: 'p-1', name: 'Bạn A', avatar: '🌟' },
      { id: 'p-2', name: 'Bạn B', avatar: '🐉' },
    ],
  },
];

export function getEduLevelForGrade(grade: number): EducationLevelId {
  if (grade <= 5) return 'tieu-hoc';
  if (grade <= 9) return 'thcs';
  return 'thpt';
}

export function getGradeInfo(grade: number) {
  const safeGrade = Math.min(12, Math.max(1, Math.round(grade)));
  const id = `lop-${safeGrade}` as ArenaClassGrade;
  return ARENA_CLASS_GRADES.find((g) => g.id === id) ?? ARENA_CLASS_GRADES[0]!;
}

/**
 * Deterministic PRNG (FNV-1a seed + Mulberry32) so group & challenge links match exactly.
 */
export function createSeededRng(seed: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let state = h >>> 0 || 1;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildExplanation(grade: number, prompt: string, answer: number): string {
  if (grade <= 5) {
    return `Kết quả đúng của phép tính "${prompt.replace(' = ?', '')}" là ${answer}.`;
  }
  if (grade <= 9) {
    return `Áp dụng quy tắc đại số / căn thức lớp ${grade}, giá trị đúng là ${answer}.`;
  }
  return `Áp dụng công thức giải tích / đại số lớp ${grade}, đáp án chính xác là ${answer}.`;
}

export function generateEduQuestion(grade: number, rng: () => number = Math.random): EduQuestion {
  const safeGrade = Math.min(12, Math.max(1, Math.round(grade)));
  const gradeId = `lop-${safeGrade}` as ArenaClassGrade;
  const q = generateArenaQuestion(gradeId, rng);
  return {
    id: q.id,
    grade: safeGrade,
    prompt: q.prompt,
    answer: q.answer,
    options: q.options,
    explanation: buildExplanation(safeGrade, q.prompt, q.answer),
    ...(q.visual ? { visual: q.visual } : {}),
  };
}

export function generateMatchPairs(
  grade: number,
  count = 6,
  rng: () => number = Math.random,
): MatchPairItem[] {
  const safeGrade = Math.min(12, Math.max(1, Math.round(grade)));
  const pairs: MatchPairItem[] = [];
  const usedAnswers = new Set<number>();
  const usedExprs = new Set<string>();

  let guard = 0;
  while (pairs.length < count && guard < 120) {
    guard += 1;
    const q = generateEduQuestion(safeGrade, rng);
    const expr = q.prompt.replace(/\s*=\s*\?$/, '').trim();
    if (usedAnswers.has(q.answer) || usedExprs.has(expr)) continue;
    usedAnswers.add(q.answer);
    usedExprs.add(expr);
    pairs.push({
      id: `pair-${pairs.length + 1}-${q.id}`,
      expression: expr,
      answer: q.answer,
    });
  }

  // Fallback unique simple expressions if needed
  let extra = 1;
  while (pairs.length < count) {
    const a = safeGrade + extra;
    const b = extra + 2;
    const ans = a + b;
    if (!usedAnswers.has(ans)) {
      usedAnswers.add(ans);
      pairs.push({
        id: `pair-fb-${pairs.length + 1}`,
        expression: `${a} + ${b}`,
        answer: ans,
      });
    }
    extra += 1;
  }

  return pairs;
}

export function createGroupMatch(config: GroupMatchConfig): GroupMatchState {
  const sanitizedPlayers = config.players.slice(0, 6).map((p, idx) => ({
    ...p,
    name: p.name.trim() || `Người chơi ${idx + 1}`,
    score: 0,
    correct: 0,
    answered: 0,
    combo: 0,
    bestCombo: 0,
  }));

  const rng = createSeededRng(`${config.seed}:turn-0`);
  const firstQuestion = generateEduQuestion(config.grade, rng);

  return {
    config: {
      ...config,
      players: sanitizedPlayers.map(({ id, name, avatar }) => ({ id, name, avatar })),
    },
    players: sanitizedPlayers,
    currentPlayerIndex: 0,
    currentRound: 1,
    totalTurns: sanitizedPlayers.length * config.roundsPerPlayer,
    completedTurns: 0,
    currentQuestion: firstQuestion,
    finished: false,
  };
}

export function isGroupFinalRound(match: GroupMatchState): boolean {
  return match.currentRound === match.config.roundsPerPlayer && match.config.roundsPerPlayer > 1;
}

export function recordGroupAnswer(
  match: GroupMatchState,
  chosenAnswer: number | null,
  timeLeftSec: number,
): {
  nextState: GroupMatchState;
  isCorrect: boolean;
  pointsEarned: number;
  correctAnswer: number;
} {
  if (match.finished) {
    return {
      nextState: match,
      isCorrect: false,
      pointsEarned: 0,
      correctAnswer: match.currentQuestion.answer,
    };
  }

  const activePlayer = match.players[match.currentPlayerIndex];
  const isCorrect = chosenAnswer !== null && chosenAnswer === match.currentQuestion.answer;
  const multiplier = isGroupFinalRound(match) ? 2 : 1;

  let pointsEarned = 0;
  const nextPlayers = match.players.map((p, idx) => {
    if (idx !== match.currentPlayerIndex || !activePlayer) return p;
    if (isCorrect) {
      const nextCombo = p.combo + 1;
      const speedBonus = Math.max(0, Math.min(20, Math.round(timeLeftSec)));
      const comboBonus = Math.min(30, (nextCombo - 1) * 10);
      pointsEarned = (20 + speedBonus + comboBonus) * multiplier;
      return {
        ...p,
        score: p.score + pointsEarned,
        correct: p.correct + 1,
        answered: p.answered + 1,
        combo: nextCombo,
        bestCombo: Math.max(p.bestCombo, nextCombo),
      };
    }
    return {
      ...p,
      answered: p.answered + 1,
      combo: 0,
    };
  });

  const nextCompletedTurns = match.completedTurns + 1;
  const finished = nextCompletedTurns >= match.totalTurns;
  const nextPlayerIndex = (match.currentPlayerIndex + 1) % nextPlayers.length;
  const nextRound = Math.floor(nextCompletedTurns / nextPlayers.length) + 1;

  const nextRng = createSeededRng(`${match.config.seed}:turn-${nextCompletedTurns}`);
  const nextQuestion = finished
    ? match.currentQuestion
    : generateEduQuestion(match.config.grade, nextRng);

  return {
    isCorrect,
    pointsEarned,
    correctAnswer: match.currentQuestion.answer,
    nextState: {
      ...match,
      players: nextPlayers,
      currentPlayerIndex: nextPlayerIndex,
      currentRound: Math.min(match.config.roundsPerPlayer, nextRound),
      completedTurns: nextCompletedTurns,
      currentQuestion: nextQuestion,
      finished,
    },
  };
}

export interface RankedGroupPlayer extends GroupPlayerState {
  rank: number;
}

export function rankGroupPlayers(players: readonly GroupPlayerState[]): RankedGroupPlayer[] {
  const sorted = [...players].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.correct !== a.correct) return b.correct - a.correct;
    return b.bestCombo - a.bestCombo;
  });

  return sorted.map((player, index) => {
    const prev = sorted[index - 1];
    const tied = prev && prev.score === player.score && prev.correct === player.correct;
    return {
      ...player,
      rank: tied ? (index === 0 ? 1 : index) : index + 1,
    };
  });
}

export function computeEduRewards(params: {
  correct: number;
  total: number;
  bestCombo: number;
  isGroup?: boolean;
}): { points: number; coins: number; stars: number } {
  const safeCorrect = Math.max(0, params.correct);
  const ratio = params.total > 0 ? safeCorrect / params.total : 0;
  const basePoints = safeCorrect * 15 + params.bestCombo * 5 + (params.isGroup ? 30 : 0);
  const bonusPoints = ratio >= 0.8 ? 25 : ratio >= 0.5 ? 10 : 0;
  const points = Math.max(10, basePoints + bonusPoints);
  const coins = Math.max(5, Math.round(points / 4));
  const stars = Math.max(1, safeCorrect + (ratio >= 0.8 ? 3 : 0));
  return { points, coins, stars };
}
