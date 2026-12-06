export type ArenaGrade = 'grade12' | 'grade34' | 'grade56';
export type ArenaMode = 'speed60' | 'exam10';
export type ArenaMedal = 'gold' | 'silver' | 'bronze';

export interface ArenaQuestion {
  id: string;
  prompt: string;
  answer: number;
  options: number[];
  visual?: string;
}

export interface KidsProgress {
  stars: number;
  streak: number;
}

export interface ArenaBestRecord {
  bestScore: number;
  bestStreak: number;
}

export const KIDS_PROGRESS_KEY = 'toan1:kids-progress';
export const ARENA_BEST_KEY = 'toan1:arena-best';
export const PROGRESS_UPDATED_EVENT = 'toan1:progress-updated';

const VISUAL_EMOJIS = ['🍎', '⭐', '🍪', '🐥', '🚀', '💎'] as const;

function randInt(min: number, max: number, rng: () => number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const current = copy[i];
    const swap = copy[j];
    if (current !== undefined && swap !== undefined) {
      copy[i] = swap;
      copy[j] = current;
    }
  }
  return copy;
}

function buildOptions(answer: number, allowNegative: boolean, rng: () => number): number[] {
  const options = new Set<number>([answer]);
  const offsets = [-10, -5, -3, -2, -1, 1, 2, 3, 5, 10];
  let guard = 0;

  while (options.size < 4 && guard < 40) {
    guard += 1;
    const picked = offsets[randInt(0, offsets.length - 1, rng)] ?? 1;
    const candidate = answer + picked;
    if (!allowNegative && candidate < 0) continue;
    options.add(candidate);
  }

  let fallback = answer + 1;
  while (options.size < 4) {
    if (allowNegative || fallback >= 0) {
      options.add(fallback);
    }
    fallback += 1;
  }

  return shuffleWithRng([...options], rng);
}

/**
 * Generates one age-appropriate mental math question for Thi Toán.
 */
export function generateArenaQuestion(
  grade: ArenaGrade,
  rng: () => number = Math.random,
): ArenaQuestion {
  const uid = `${grade}-${Math.floor(rng() * 1_000_000)}`;

  if (grade === 'grade12') {
    const isAdd = rng() < 0.6;
    if (isAdd) {
      const a = randInt(1, 10, rng);
      const b = randInt(1, 10, rng);
      const answer = a + b;
      const emoji = VISUAL_EMOJIS[randInt(0, VISUAL_EMOJIS.length - 1, rng)] ?? '🍎';
      const visual = a <= 5 && b <= 5 ? `${emoji.repeat(a)} + ${emoji.repeat(b)}` : undefined;
      return {
        id: uid,
        prompt: `${a} + ${b} = ?`,
        answer,
        options: buildOptions(answer, false, rng),
        ...(visual ? { visual } : {}),
      };
    }

    const b = randInt(1, 9, rng);
    const answer = randInt(1, 10, rng);
    const a = b + answer;
    return {
      id: uid,
      prompt: `${a} - ${b} = ?`,
      answer,
      options: buildOptions(answer, false, rng),
    };
  }

  if (grade === 'grade34') {
    const roll = rng();
    if (roll < 0.35) {
      const a = randInt(12, 65, rng);
      const b = randInt(11, 34, rng);
      const answer = a + b;
      return {
        id: uid,
        prompt: `${a} + ${b} = ?`,
        answer,
        options: buildOptions(answer, false, rng),
      };
    }
    if (roll < 0.6) {
      const b = randInt(12, 48, rng);
      const answer = randInt(10, 52, rng);
      const a = b + answer;
      return {
        id: uid,
        prompt: `${a} - ${b} = ?`,
        answer,
        options: buildOptions(answer, false, rng),
      };
    }
    if (roll < 0.85) {
      const a = randInt(2, 9, rng);
      const b = randInt(2, 9, rng);
      const answer = a * b;
      return {
        id: uid,
        prompt: `${a} × ${b} = ?`,
        answer,
        options: buildOptions(answer, false, rng),
      };
    }
    const divisor = randInt(2, 9, rng);
    const answer = randInt(2, 9, rng);
    const dividend = divisor * answer;
    return {
      id: uid,
      prompt: `${dividend} ÷ ${divisor} = ?`,
      answer,
      options: buildOptions(answer, false, rng),
    };
  }

  // grade56: two-step arithmetic and missing-number puzzles
  const roll = rng();
  if (roll < 0.35) {
    const a = randInt(3, 12, rng);
    const b = randInt(2, 9, rng);
    const c = randInt(4, 25, rng);
    const answer = a * b + c;
    return {
      id: uid,
      prompt: `${a} × ${b} + ${c} = ?`,
      answer,
      options: buildOptions(answer, false, rng),
    };
  }
  if (roll < 0.65) {
    const a = randInt(4, 12, rng);
    const b = randInt(3, 9, rng);
    const product = a * b;
    const c = randInt(2, Math.max(3, product - 1), rng);
    const answer = product - c;
    return {
      id: uid,
      prompt: `${a} × ${b} - ${c} = ?`,
      answer,
      options: buildOptions(answer, false, rng),
    };
  }
  if (roll < 0.85) {
    const answer = randInt(6, 45, rng);
    const addend = randInt(10, 50, rng);
    const total = answer + addend;
    return {
      id: uid,
      prompt: `? + ${addend} = ${total}`,
      answer,
      options: buildOptions(answer, false, rng),
    };
  }

  const factor = randInt(3, 12, rng);
  const answer = randInt(3, 15, rng);
  const product = factor * answer;
  return {
    id: uid,
    prompt: `${factor} × ? = ${product}`,
    answer,
    options: buildOptions(answer, false, rng),
  };
}

/**
 * Computes medal tier and bonus stars earned from a Thi Toán session.
 */
export function computeArenaMedal(
  correct: number,
  total: number,
  mode: ArenaMode,
): { medal: ArenaMedal; label: string; starsEarned: number } {
  const safeTotal = Math.max(1, total);
  const ratio = correct / safeTotal;

  if (mode === 'speed60') {
    if (correct >= 12 && ratio >= 0.8) {
      return { medal: 'gold', label: 'Huy chương Vàng 🥇', starsEarned: correct + 5 };
    }
    if (correct >= 6 && ratio >= 0.6) {
      return { medal: 'silver', label: 'Huy chương Bạc 🥈', starsEarned: correct + 2 };
    }
    return { medal: 'bronze', label: 'Huy chương Đồng 🥉', starsEarned: Math.max(1, correct) };
  }

  if (ratio >= 0.8) {
    return { medal: 'gold', label: 'Huy chương Vàng 🥇', starsEarned: correct + 5 };
  }
  if (ratio >= 0.5) {
    return { medal: 'silver', label: 'Huy chương Bạc 🥈', starsEarned: correct + 2 };
  }
  return { medal: 'bronze', label: 'Huy chương Đồng 🥉', starsEarned: Math.max(1, correct) };
}

export function readKidsProgress(): KidsProgress {
  if (typeof window === 'undefined') {
    return { stars: 0, streak: 0 };
  }
  try {
    const raw = window.localStorage.getItem(KIDS_PROGRESS_KEY);
    if (!raw) return { stars: 0, streak: 0 };
    const parsed = JSON.parse(raw) as Partial<KidsProgress>;
    return {
      stars: Number(parsed.stars) || 0,
      streak: Number(parsed.streak) || 0,
    };
  } catch {
    return { stars: 0, streak: 0 };
  }
}

export function addKidsStars(deltaStars: number, bestCombo?: number): KidsProgress {
  const current = readKidsProgress();
  const next: KidsProgress = {
    stars: Math.max(0, current.stars + deltaStars),
    streak: bestCombo !== undefined ? Math.max(current.streak, bestCombo) : current.streak,
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(KIDS_PROGRESS_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent(PROGRESS_UPDATED_EVENT));
    } catch {
      /* ignore storage errors */
    }
  }
  return next;
}

export function readArenaBest(): ArenaBestRecord {
  if (typeof window === 'undefined') {
    return { bestScore: 0, bestStreak: 0 };
  }
  try {
    const raw = window.localStorage.getItem(ARENA_BEST_KEY);
    if (!raw) return { bestScore: 0, bestStreak: 0 };
    const parsed = JSON.parse(raw) as Partial<ArenaBestRecord>;
    return {
      bestScore: Number(parsed.bestScore) || 0,
      bestStreak: Number(parsed.bestStreak) || 0,
    };
  } catch {
    return { bestScore: 0, bestStreak: 0 };
  }
}

export function saveArenaBest(score: number, streak: number): ArenaBestRecord {
  const prev = readArenaBest();
  const next: ArenaBestRecord = {
    bestScore: Math.max(prev.bestScore, score),
    bestStreak: Math.max(prev.bestStreak, streak),
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(ARENA_BEST_KEY, JSON.stringify(next));
    } catch {
      /* ignore storage errors */
    }
  }
  return next;
}
