export type ArenaClassGrade =
  | 'lop-1'
  | 'lop-2'
  | 'lop-3'
  | 'lop-4'
  | 'lop-5'
  | 'lop-6'
  | 'lop-7'
  | 'lop-8'
  | 'lop-9'
  | 'lop-10'
  | 'lop-11'
  | 'lop-12';

export type ArenaGrade = 'grade12' | 'grade34' | 'grade56' | ArenaClassGrade;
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

export interface ArenaGradeInfo {
  id: ArenaClassGrade;
  level: 'tieu-hoc' | 'thcs' | 'thpt';
  label: string;
  sub: string;
}

export const ARENA_CLASS_GRADES: readonly ArenaGradeInfo[] = [
  { id: 'lop-1', level: 'tieu-hoc', label: 'Lớp 1', sub: 'Cộng trừ trong phạm vi 20' },
  { id: 'lop-2', level: 'tieu-hoc', label: 'Lớp 2', sub: 'Cộng trừ có nhớ trong 100' },
  { id: 'lop-3', level: 'tieu-hoc', label: 'Lớp 3', sub: 'Bảng nhân chia & tìm x' },
  { id: 'lop-4', level: 'tieu-hoc', label: 'Lớp 4', sub: 'Tính nhanh 4 phép tính' },
  { id: 'lop-5', level: 'tieu-hoc', label: 'Lớp 5', sub: 'Số thập phân, tỉ số % & biểu thức' },
  { id: 'lop-6', level: 'thcs', label: 'Lớp 6', sub: 'Số nguyên, lũy thừa & chia hết' },
  { id: 'lop-7', level: 'thcs', label: 'Lớp 7', sub: 'Tỉ lệ thức, giá trị tuyệt đối' },
  { id: 'lop-8', level: 'thcs', label: 'Lớp 8', sub: 'Hằng đẳng thức & phương trình bậc nhất' },
  { id: 'lop-9', level: 'thcs', label: 'Lớp 9', sub: 'Căn bậc hai & hệ thức Vi-ét' },
  { id: 'lop-10', level: 'thpt', label: 'Lớp 10', sub: 'Bất phương trình & tích vô hướng' },
  { id: 'lop-11', level: 'thpt', label: 'Lớp 11', sub: 'Cấp số cộng/nhân & đạo hàm' },
  { id: 'lop-12', level: 'thpt', label: 'Lớp 12', sub: 'Cực trị, logarit & tích phân' },
];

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
  const offsets = [-10, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 10];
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
 * Generates one age-appropriate mental math question for Thi Toán across Grades 1-12.
 */
export function generateArenaQuestion(
  grade: ArenaGrade,
  rng: () => number = Math.random,
): ArenaQuestion {
  const uid = `${grade}-${Math.floor(rng() * 1_000_000)}`;

  if (grade === 'grade12' || grade === 'lop-1') {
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

  if (grade === 'lop-2') {
    const isAdd = rng() < 0.55;
    if (isAdd) {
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
    const b = randInt(12, 48, rng);
    const answer = randInt(10, 51, rng);
    const a = b + answer;
    return {
      id: uid,
      prompt: `${a} - ${b} = ?`,
      answer,
      options: buildOptions(answer, false, rng),
    };
  }

  if (grade === 'grade34' || grade === 'lop-3') {
    const roll = rng();
    if (roll < 0.3) {
      const a = randInt(25, 180, rng);
      const b = randInt(15, 120, rng);
      const answer = a + b;
      return {
        id: uid,
        prompt: `${a} + ${b} = ?`,
        answer,
        options: buildOptions(answer, false, rng),
      };
    }
    if (roll < 0.65) {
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

  if (grade === 'lop-4') {
    const roll = rng();
    if (roll < 0.45) {
      const a = randInt(11, 25, rng);
      const b = randInt(3, 9, rng);
      const answer = a * b;
      return {
        id: uid,
        prompt: `${a} × ${b} = ?`,
        answer,
        options: buildOptions(answer, false, rng),
      };
    }
    if (roll < 0.75) {
      const d = randInt(4, 12, rng);
      const answer = randInt(11, 30, rng);
      return {
        id: uid,
        prompt: `${d * answer} ÷ ${d} = ?`,
        answer,
        options: buildOptions(answer, false, rng),
      };
    }
    const a = randInt(120, 450, rng);
    const b = randInt(35, 115, rng);
    const answer = a - b;
    return {
      id: uid,
      prompt: `${a} - ${b} = ?`,
      answer,
      options: buildOptions(answer, false, rng),
    };
  }

  if (grade === 'grade56' || grade === 'lop-5') {
    const roll = rng();
    if (roll < 0.4) {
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
    if (roll < 0.7) {
      const pct = [10, 20, 25, 50][randInt(0, 3, rng)] ?? 20;
      const base = (100 / pct) * randInt(2, 18, rng);
      const answer = Math.round((pct * base) / 100);
      return {
        id: uid,
        prompt: `${pct}% của ${base} = ?`,
        answer,
        options: buildOptions(answer, false, rng),
      };
    }
    const answer = randInt(6, 45, rng);
    const addend = randInt(10, 50, rng);
    return {
      id: uid,
      prompt: `? + ${addend} = ${answer + addend}`,
      answer,
      options: buildOptions(answer, false, rng),
    };
  }

  if (grade === 'lop-6') {
    const roll = rng();
    if (roll < 0.45) {
      const a = randInt(-15, 15, rng);
      const b = randInt(-15, 15, rng);
      const answer = a + b;
      return {
        id: uid,
        prompt: `(${a}) + (${b}) = ?`,
        answer,
        options: buildOptions(answer, true, rng),
      };
    }
    const base = randInt(2, 5, rng);
    const exp = base <= 3 ? randInt(2, 4, rng) : randInt(2, 3, rng);
    const c = randInt(1, 12, rng);
    const answer = base ** exp - c;
    return {
      id: uid,
      prompt: `${base}^${exp} - ${c} = ?`,
      answer,
      options: buildOptions(answer, true, rng),
    };
  }

  if (grade === 'lop-7') {
    const roll = rng();
    if (roll < 0.5) {
      const k = randInt(2, 8, rng);
      const b = randInt(2, 9, rng);
      const answer = randInt(2, 12, rng);
      return {
        id: uid,
        prompt: `Tìm x > 0: x/${b} = ${answer * k}/${b * k}`,
        answer,
        options: buildOptions(answer, false, rng),
      };
    }
    const a = randInt(-18, -3, rng);
    const b = randInt(2, 14, rng);
    const answer = Math.abs(a) + b;
    return {
      id: uid,
      prompt: `|${a}| + ${b} = ?`,
      answer,
      options: buildOptions(answer, false, rng),
    };
  }

  if (grade === 'lop-8') {
    const roll = rng();
    if (roll < 0.5) {
      const a = randInt(4, 15, rng);
      const b = randInt(1, 5, rng);
      const answer = (a + b) * (a + b) - a * a;
      return {
        id: uid,
        prompt: `${a + b}² - ${a}² = ?`,
        answer,
        options: buildOptions(answer, false, rng),
      };
    }
    const a = randInt(2, 6, rng);
    const x = randInt(-6, 9, rng);
    const b = randInt(-10, 10, rng);
    const rhs = a * x + b;
    return {
      id: uid,
      prompt: `Giải ${a}x ${b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`} = ${rhs}. Tìm x?`,
      answer: x,
      options: buildOptions(x, true, rng),
    };
  }

  if (grade === 'lop-9') {
    const roll = rng();
    if (roll < 0.5) {
      const a = randInt(2, 12, rng);
      const b = randInt(2, 12, rng);
      const answer = a + b;
      return {
        id: uid,
        prompt: `√${a * a} + √${b * b} = ?`,
        answer,
        options: buildOptions(answer, false, rng),
      };
    }
    const x1 = randInt(-5, 6, rng);
    const x2 = randInt(-5, 6, rng);
    const sum = x1 + x2;
    const prod = x1 * x2;
    const askProduct = rng() < 0.5;
    const answer = askProduct ? prod : sum;
    const bTerm = sum === 0 ? '' : sum > 0 ? ` - ${sum}x` : ` + ${Math.abs(sum)}x`;
    const cTerm = prod === 0 ? '' : prod > 0 ? ` + ${prod}` : ` - ${Math.abs(prod)}`;
    return {
      id: uid,
      prompt: `x²${bTerm}${cTerm} = 0. Tính ${askProduct ? 'x₁·x₂' : 'x₁ + x₂'}?`,
      answer,
      options: buildOptions(answer, true, rng),
    };
  }

  if (grade === 'lop-10') {
    const roll = rng();
    if (roll < 0.5) {
      const x1 = randInt(-4, 5, rng);
      const y1 = randInt(-4, 5, rng);
      const x2 = randInt(-4, 5, rng);
      const y2 = randInt(-4, 5, rng);
      const answer = x1 * x2 + y1 * y2;
      return {
        id: uid,
        prompt: `u=(${x1};${y1}), v=(${x2};${y2}). Tính u·v = ?`,
        answer,
        options: buildOptions(answer, true, rng),
      };
    }
    const a = randInt(1, 5, rng);
    const c = randInt(-8, 12, rng);
    const answer = a * a + c;
    return {
      id: uid,
      prompt: `Cho f(x) = x² ${c >= 0 ? `+ ${c}` : `- ${Math.abs(c)}`}. Tính f(${a}) = ?`,
      answer,
      options: buildOptions(answer, true, rng),
    };
  }

  if (grade === 'lop-11') {
    const roll = rng();
    if (roll < 0.5) {
      const u1 = randInt(1, 10, rng);
      const d = randInt(2, 7, rng);
      const n = randInt(4, 9, rng);
      const answer = u1 + (n - 1) * d;
      return {
        id: uid,
        prompt: `CSC có u₁=${u1}, d=${d}. Tìm u${n} = ?`,
        answer,
        options: buildOptions(answer, false, rng),
      };
    }
    const a = randInt(1, 5, rng);
    const b = randInt(1, 8, rng);
    const x0 = randInt(1, 4, rng);
    const answer = 2 * a * x0 + b;
    return {
      id: uid,
      prompt: `y = ${a === 1 ? '' : a}x² + ${b}x. Tính y'(${x0}) = ?`,
      answer,
      options: buildOptions(answer, false, rng),
    };
  }

  // lop-12
  const roll = rng();
  if (roll < 0.5) {
    const base = randInt(2, 5, rng);
    const exp = randInt(2, 4, rng);
    return {
      id: uid,
      prompt: `log_${base}(${base ** exp}) = ?`,
      answer: exp,
      options: buildOptions(exp, false, rng),
    };
  }
  const a = randInt(1, 4, rng);
  const b = randInt(1, 5, rng);
  // Integral of 2*a*x dx from 0 to b = a * b^2
  const answer = a * b * b;
  return {
    id: uid,
    prompt: `∫₀^${b} ${2 * a}x dx = ?`,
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

export function readArenaBest(grade?: ArenaGrade): ArenaBestRecord {
  if (typeof window === 'undefined') {
    return { bestScore: 0, bestStreak: 0 };
  }
  try {
    const key = grade ? `${ARENA_BEST_KEY}:${grade}` : ARENA_BEST_KEY;
    const raw = window.localStorage.getItem(key) ?? window.localStorage.getItem(ARENA_BEST_KEY);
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

export function saveArenaBest(score: number, streak: number, grade?: ArenaGrade): ArenaBestRecord {
  const prev = readArenaBest(grade);
  const next: ArenaBestRecord = {
    bestScore: Math.max(prev.bestScore, score),
    bestStreak: Math.max(prev.bestStreak, streak),
  };
  if (typeof window !== 'undefined') {
    try {
      if (grade) {
        window.localStorage.setItem(`${ARENA_BEST_KEY}:${grade}`, JSON.stringify(next));
      }
      const globalPrev = readArenaBest();
      window.localStorage.setItem(
        ARENA_BEST_KEY,
        JSON.stringify({
          bestScore: Math.max(globalPrev.bestScore, score),
          bestStreak: Math.max(globalPrev.bestStreak, streak),
        }),
      );
    } catch {
      /* ignore storage errors */
    }
  }
  return next;
}
