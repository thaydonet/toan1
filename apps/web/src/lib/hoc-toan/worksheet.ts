import { createSeededRng } from '../games/edu-games-engine';
import { getQuestionGenerator } from './generators/registry';
import type {
  LearningCatalog,
  LearningQuestion,
  PrimaryQuestionType,
  QuestionDifficulty,
} from './catalog-helpers';

export type WorksheetDifficulty = 'basic' | 'standard' | 'challenge' | 'mixed';

export interface WorksheetItem {
  number: number;
  id: string;
  prompt: string;
  questionType: PrimaryQuestionType;
  options: string[];
  correctIndex: number;
  correctAnswerText: string;
  explanation: string;
}

export interface WorksheetDocument {
  grade: number;
  scopeTitle: string;
  difficulty: WorksheetDifficulty;
  difficultyLabel: string;
  seed: string;
  items: WorksheetItem[];
}

const DIFFICULTY_LABELS: Record<WorksheetDifficulty, string> = {
  mixed: 'Hỗn hợp (Cơ bản – Thành thạo – Thử thách)',
  basic: 'Cơ bản',
  standard: 'Thành thạo',
  challenge: 'Thử thách',
};

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'] as const;

function normalizePrompt(prompt: string): string {
  return prompt.trim().replace(/\s+/g, ' ').toLocaleLowerCase('vi');
}

function resolveDifficultyForIndex(
  mode: WorksheetDifficulty,
  index: number,
): QuestionDifficulty {
  if (mode !== 'mixed') return mode;
  return (['basic', 'standard', 'challenge'] as const)[index % 3]!;
}

function deterministicShuffle<T>(items: readonly T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

function toWorksheetItem(question: LearningQuestion, number: number): WorksheetItem {
  const qType: PrimaryQuestionType = question.questionType ?? 'mcq';
  const options = [...question.options];
  const safeCorrect =
    Number.isInteger(question.correct) &&
    question.correct >= 0 &&
    question.correct < options.length
      ? question.correct
      : 0;

  let correctAnswerText = options[safeCorrect] ?? '';
  if (qType === 'fill_number' && question.acceptedAnswers?.length) {
    correctAnswerText = String(question.acceptedAnswers[0]);
  } else if (options.length > 0 && qType !== 'fill_number') {
    const letter = OPTION_LETTERS[safeCorrect] ?? String(safeCorrect + 1);
    correctAnswerText = `${letter}. ${options[safeCorrect] ?? ''}`;
  }

  return {
    number,
    id: question.id,
    prompt: question.prompt,
    questionType: qType,
    options,
    correctIndex: safeCorrect,
    correctAnswerText,
    explanation: question.explanation,
  };
}

export function buildPrintableWorksheet(
  catalog: LearningCatalog,
  options: {
    chapterSlug?: string;
    count: number;
    difficulty: WorksheetDifficulty;
    seed: string;
  },
): WorksheetDocument {
  const targetCount = Math.max(1, Math.min(30, Math.floor(options.count)));
  const selectedChapters = options.chapterSlug
    ? catalog.chapters.filter((chapter) => chapter.slug === options.chapterSlug)
    : catalog.chapters;
  const chapters = selectedChapters.length > 0 ? selectedChapters : catalog.chapters;

  const scopeTitle = options.chapterSlug
    ? chapters[0]?.title ?? `Toán Lớp ${catalog.grade}`
    : `Cả năm — Toán ${catalog.grade} (${catalog.textbook})`;

  const rng = createSeededRng(`${catalog.grade}:${options.chapterSlug ?? 'all'}:${options.difficulty}:${options.seed}`);

  const generatorIds: string[] = [];
  const seenGen = new Set<string>();
  const staticPool: LearningQuestion[] = [];

  for (const chapter of chapters) {
    for (const lesson of chapter.lessons) {
      for (const genId of lesson.generatorIds ?? []) {
        if (!seenGen.has(genId)) {
          seenGen.add(genId);
          generatorIds.push(genId);
        }
      }
      staticPool.push(...lesson.questions);
    }
    if (chapter.review?.questions?.length) {
      staticPool.push(...chapter.review.questions);
    }
  }

  const picked: LearningQuestion[] = [];
  const seenPrompts = new Set<string>();
  const seenIds = new Set<string>();

  const tryAdd = (q: LearningQuestion | null | undefined): boolean => {
    if (!q || !q.prompt) return false;
    const key = normalizePrompt(q.prompt);
    if (seenPrompts.has(key) || seenIds.has(q.id)) return false;
    seenPrompts.add(key);
    seenIds.add(q.id);
    picked.push(q);
    return true;
  };

  if (generatorIds.length > 0) {
    const shuffledGens = deterministicShuffle(generatorIds, rng);
    const maxAttempts = targetCount * 4;
    for (let attempt = 0; attempt < maxAttempts && picked.length < targetCount; attempt += 1) {
      const genId = shuffledGens[attempt % shuffledGens.length]!;
      const generator = getQuestionGenerator(genId);
      if (!generator) continue;
      const diff = resolveDifficultyForIndex(options.difficulty, attempt);
      try {
        const generated = generator.generate(diff, rng);
        tryAdd({
          ...generated,
          id: `${generated.id}-ws-${attempt}`,
        });
      } catch {
        // Ignore transient generator errors and continue with remaining pool.
      }
    }
  }

  if (picked.length < targetCount) {
    const shuffledStatic = deterministicShuffle(staticPool, rng);
    const matching =
      options.difficulty === 'mixed'
        ? shuffledStatic
        : [
            ...shuffledStatic.filter((q) => q.difficulty === options.difficulty),
            ...shuffledStatic.filter((q) => q.difficulty !== options.difficulty),
          ];

    for (const q of matching) {
      if (picked.length >= targetCount) break;
      tryAdd(q);
    }
  }

  return {
    grade: catalog.grade,
    scopeTitle,
    difficulty: options.difficulty,
    difficultyLabel: DIFFICULTY_LABELS[options.difficulty],
    seed: options.seed,
    items: picked.slice(0, targetCount).map((q, idx) => toWorksheetItem(q, idx + 1)),
  };
}
