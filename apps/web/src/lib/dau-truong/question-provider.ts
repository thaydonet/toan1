import {
  getArenaQuestionsForGrade,
  type ArenaBankQuestion,
} from '../../data/dau-truong-toan/arena-bank.js';
import { createSeededRng } from '../games/edu-games-engine.js';
import { generateArenaQuestion, type ArenaClassGrade } from '../math-arena.js';

export type ArenaQuestionSource = 'bank' | 'learning-catalog' | 'thcs-bank' | 'procedural';
export type ArenaDifficultyFilter = 'all' | 'co-ban' | 'trung-binh' | 'nang-cao';

export interface ArenaQuestionSet {
  questions: ArenaBankQuestion[];
  source: ArenaQuestionSource;
  sourceLabel: string;
}

export interface ArenaQuestionProviderOptions {
  grade: ArenaClassGrade;
  count?: number;
  seed?: string;
  topic?: string;
  difficulty?: ArenaDifficultyFilter;
}

export interface ArenaTopicOption {
  id: string;
  label: string;
  count: number;
}

interface RawPrimaryQuestion {
  id: string;
  skillId?: string;
  prompt: string;
  options?: unknown;
  correct?: number;
  explanation?: string;
  difficulty?: string;
}

interface RawPrimaryCatalog {
  chapters: Array<{
    slug: string;
    title: string;
    lessons: Array<{
      questions: RawPrimaryQuestion[];
    }>;
  }>;
}

function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(rng() * (index + 1));
    const current = result[index];
    const swap = result[swapIndex];
    if (current !== undefined && swap !== undefined) {
      result[index] = swap;
      result[swapIndex] = current;
    }
  }
  return result;
}

function gradeNumber(grade: ArenaClassGrade): number {
  return Number(grade.replace('lop-', ''));
}

function normalizeDifficulty(raw?: string): 'co-ban' | 'trung-binh' | 'nang-cao' {
  if (raw === 'easy' || raw === 'co-ban') return 'co-ban';
  if (raw === 'hard' || raw === 'nang-cao') return 'nang-cao';
  return 'trung-binh';
}

function shuffleQuestionOptions(q: ArenaBankQuestion, rng: () => number): ArenaBankQuestion {
  if (q.options.length !== 4 || q.answerIndex < 0 || q.answerIndex >= q.options.length) {
    return q;
  }
  const tagged = q.options.map((text, idx) => ({
    text,
    isCorrect: idx === q.answerIndex,
  }));
  const mixed = shuffle(tagged, rng);
  const newAnswerIndex = mixed.findIndex((item) => item.isCorrect);
  return {
    ...q,
    options: mixed.map((item) => item.text),
    answerIndex: newAnswerIndex >= 0 ? newAnswerIndex : 0,
  };
}

function fromGenerated(
  grade: ArenaClassGrade,
  count: number,
  seed: string,
  difficulty: ArenaDifficultyFilter = 'all',
  topicLabel?: string,
): ArenaBankQuestion[] {
  const rng = createSeededRng(`arena:${grade}:${seed}:${difficulty}:${topicLabel ?? ''}`);
  return Array.from({ length: count }, (_, index) => {
    const generated = generateArenaQuestion(grade, rng);
    const answerIndex = generated.options.indexOf(generated.answer);
    const assignedDifficulty =
      difficulty !== 'all'
        ? difficulty
        : index % 3 === 0
          ? 'co-ban'
          : index % 3 === 1
            ? 'trung-binh'
            : 'nang-cao';
    return {
      id: `${generated.id}-${index}`,
      prompt: generated.prompt,
      options: generated.options.map(String),
      answerIndex: answerIndex >= 0 ? answerIndex : 0,
      explanation: `Đáp án đúng là ${generated.answer}.`,
      difficulty: assignedDifficulty,
      ...(topicLabel ? { topic: topicLabel } : {}),
    };
  });
}

async function loadPrimaryCatalogJson(grade: number): Promise<RawPrimaryCatalog | null> {
  switch (grade) {
    case 1:
      return (await import('../../data/hoc-toan/math1.json')).default as RawPrimaryCatalog;
    case 2:
      return (await import('../../data/hoc-toan/math2.json')).default as RawPrimaryCatalog;
    case 3:
      return (await import('../../data/hoc-toan/math3.json')).default as RawPrimaryCatalog;
    case 4:
      return (await import('../../data/hoc-toan/math4.json')).default as RawPrimaryCatalog;
    case 5:
      return (await import('../../data/hoc-toan/math5.json')).default as RawPrimaryCatalog;
    default:
      return null;
  }
}

async function loadThcsBankJson(): Promise<Record<string, ArenaBankQuestion[]>> {
  return (await import('../../data/dau-truong-toan/thcs-bank.json')).default as Record<
    string,
    ArenaBankQuestion[]
  >;
}

function extractValidPrimaryQuestions(
  catalog: RawPrimaryCatalog,
  topicFilter?: string,
): ArenaBankQuestion[] {
  const out: ArenaBankQuestion[] = [];
  for (const chapter of catalog.chapters) {
    if (
      topicFilter &&
      topicFilter !== 'all' &&
      chapter.title !== topicFilter &&
      chapter.slug !== topicFilter
    ) {
      continue;
    }
    for (const lesson of chapter.lessons) {
      for (const q of lesson.questions) {
        if (!Array.isArray(q.options) || q.options.length !== 4) continue;
        const stringOpts = q.options.map(String);
        if (new Set(stringOpts).size !== 4) continue;
        const correctIdx =
          typeof q.correct === 'number' && Number.isInteger(q.correct) ? q.correct : -1;
        if (correctIdx < 0 || correctIdx >= 4) continue;

        out.push({
          id: q.id,
          prompt: q.prompt,
          options: stringOpts,
          answerIndex: correctIdx,
          topic: chapter.title,
          difficulty: normalizeDifficulty(q.difficulty),
          ...(q.explanation ? { explanation: q.explanation } : {}),
        });
      }
    }
  }
  return out;
}

const FALLBACK_TOPICS_BY_GRADE: Partial<Record<ArenaClassGrade, readonly string[]>> = {
  'lop-10': ['Mệnh đề & Tập hợp', 'Bất phương trình', 'Hệ thức lượng & Vectơ', 'Hàm số bậc hai'],
  'lop-11': ['Hàm số lượng giác', 'Dãy số & Cấp số', 'Giới hạn & Đạo hàm', 'Quan hệ vuông góc'],
  'lop-12': ['Ứng dụng đạo hàm', 'Mũ & Logarit', 'Nguyên hàm & Tích phân', 'Hình học Oxyz'],
};

/**
 * Lazily loads curriculum topics for any grade (1-12) without bloating the initial bundle.
 */
export async function loadArenaTopicsForGrade(grade: ArenaClassGrade): Promise<ArenaTopicOption[]> {
  const num = gradeNumber(grade);
  if (num >= 1 && num <= 5) {
    const catalog = await loadPrimaryCatalogJson(num);
    if (!catalog) return [];
    return catalog.chapters
      .map((chapter) => {
        const validCount = chapter.lessons.reduce(
          (sum, lesson) =>
            sum +
            lesson.questions.filter(
              (q) =>
                Array.isArray(q.options) &&
                q.options.length === 4 &&
                new Set(q.options.map(String)).size === 4 &&
                typeof q.correct === 'number' &&
                q.correct >= 0 &&
                q.correct < 4,
            ).length,
          0,
        );
        return {
          id: chapter.title,
          label: chapter.title,
          count: validCount,
        };
      })
      .filter((t) => t.count > 0);
  }

  if (num >= 6 && num <= 9) {
    const bank = await loadThcsBankJson();
    const list = bank[grade] ?? [];
    const counts = new Map<string, number>();
    for (const q of list) {
      if (!q.topic) continue;
      counts.set(q.topic, (counts.get(q.topic) ?? 0) + 1);
    }
    return [...counts.entries()].map(([label, count]) => ({
      id: label,
      label,
      count,
    }));
  }

  const fallback = FALLBACK_TOPICS_BY_GRADE[grade] ?? [];
  return fallback.map((label) => ({ id: label, label, count: 0 }));
}

function filterAndPadQuestions(params: {
  pool: ArenaBankQuestion[];
  grade: ArenaClassGrade;
  count: number;
  seed: string;
  difficulty: ArenaDifficultyFilter;
  topic?: string;
}): ArenaBankQuestion[] {
  const rng = createSeededRng(
    `select:${params.grade}:${params.seed}:${params.difficulty}:${params.topic ?? 'all'}`,
  );

  let filtered = params.pool;
  if (params.topic && params.topic !== 'all') {
    const byTopic = filtered.filter((q) => q.topic === params.topic);
    if (byTopic.length > 0) filtered = byTopic;
  }
  if (params.difficulty !== 'all') {
    const byDiff = filtered.filter((q) => q.difficulty === params.difficulty);
    if (byDiff.length > 0) filtered = byDiff;
  }

  const picked = shuffle(filtered, rng)
    .slice(0, params.count)
    .map((q) => shuffleQuestionOptions(q, rng));

  if (picked.length < params.count) {
    const needed = params.count - picked.length;
    const topicLabel = params.topic && params.topic !== 'all' ? params.topic : undefined;
    const extra = fromGenerated(
      params.grade,
      needed,
      `${params.seed}:pad`,
      params.difficulty,
      topicLabel,
    );
    picked.push(...extra);
  }

  return picked;
}

/**
 * Async lazy-loading question provider combining static arena-bank,
 * Grades 1-5 primary JSON banks, Grades 6-9 THCS JSON bank, and deterministic procedural generators.
 */
export async function loadArenaQuestionSet(
  options: ArenaQuestionProviderOptions,
): Promise<ArenaQuestionSet> {
  const count = Math.max(1, Math.min(60, Math.round(options.count ?? 20)));
  const seed = options.seed ?? 'default';
  const difficulty = options.difficulty ?? 'all';
  const topic = options.topic;

  const staticBank = getArenaQuestionsForGrade(options.grade);
  if (staticBank.length > 0) {
    return {
      questions: filterAndPadQuestions({
        pool: [...staticBank],
        grade: options.grade,
        count,
        seed,
        difficulty,
        topic,
      }),
      source: 'bank',
      sourceLabel: 'Ngân hàng Đấu trường',
    };
  }

  const num = gradeNumber(options.grade);
  if (num >= 1 && num <= 5) {
    const catalog = await loadPrimaryCatalogJson(num);
    if (catalog) {
      const valid = extractValidPrimaryQuestions(catalog, topic);
      if (valid.length > 0) {
        return {
          questions: filterAndPadQuestions({
            pool: valid,
            grade: options.grade,
            count,
            seed,
            difficulty,
            topic,
          }),
          source: 'learning-catalog',
          sourceLabel: `Kho Toán ${num} (SGK)`,
        };
      }
    }
  }

  if (num >= 6 && num <= 9) {
    const thcs = await loadThcsBankJson();
    const gradeQuestions = thcs[options.grade] ?? [];
    if (gradeQuestions.length > 0) {
      return {
        questions: filterAndPadQuestions({
          pool: gradeQuestions,
          grade: options.grade,
          count,
          seed,
          difficulty,
          topic,
        }),
        source: 'thcs-bank',
        sourceLabel: `Ngân hàng THCS Lớp ${num}`,
      };
    }
  }

  const topicLabel = topic && topic !== 'all' ? topic : undefined;
  return {
    questions: fromGenerated(options.grade, count, seed, difficulty, topicLabel),
    source: 'procedural',
    sourceLabel: 'Câu hỏi rèn luyện tự sinh',
  };
}

/**
 * Synchronous fallback provider (uses static arena-bank + procedural engine).
 * Prefer `loadArenaQuestionSet()` in UI to lazily stream Grade 1-9 JSON banks.
 */
export function getArenaQuestionSet(options: ArenaQuestionProviderOptions): ArenaQuestionSet {
  const count = Math.max(1, Math.min(60, Math.round(options.count ?? 20)));
  const seed = options.seed ?? 'default';
  const difficulty = options.difficulty ?? 'all';
  const bank = getArenaQuestionsForGrade(options.grade);
  if (bank.length > 0) {
    return {
      questions: filterAndPadQuestions({
        pool: [...bank],
        grade: options.grade,
        count,
        seed,
        difficulty,
        topic: options.topic,
      }),
      source: 'bank',
      sourceLabel: 'Ngân hàng Đấu trường',
    };
  }

  const topicLabel = options.topic && options.topic !== 'all' ? options.topic : undefined;
  return {
    questions: fromGenerated(options.grade, count, seed, difficulty, topicLabel),
    source: 'procedural',
    sourceLabel: 'Câu hỏi rèn luyện tự sinh',
  };
}

export function getArenaQuestionSetForGrade(
  grade: ArenaClassGrade,
  count = 20,
  seed = 'default',
): ArenaBankQuestion[] {
  return getArenaQuestionSet({ grade, count, seed }).questions;
}
