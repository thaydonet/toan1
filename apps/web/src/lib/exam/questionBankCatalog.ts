import type { ExamDifficulty, ExamQuestion } from '@toan1/shared';
import type { LearningCatalog } from '../hoc-toan/service';

export interface BuiltInBankQuestion {
  id: string;
  grade: number;
  gradeLabel: string;
  chapterTitle: string;
  lessonTitle: string;
  question: ExamQuestion;
}

export const BUILT_IN_BANK_GRADES = [1, 2, 3, 4, 5, 10, 11, 12] as const;

const LETTERS = ['A', 'B', 'C', 'D'] as const;

async function importCatalogByGrade(grade: number): Promise<LearningCatalog | null> {
  switch (grade) {
    case 1:
      return (await import('../../data/hoc-toan/math1.json')).default as LearningCatalog;
    case 2:
      return (await import('../../data/hoc-toan/math2.json')).default as LearningCatalog;
    case 3:
      return (await import('../../data/hoc-toan/math3.json')).default as LearningCatalog;
    case 4:
      return (await import('../../data/hoc-toan/math4.json')).default as LearningCatalog;
    case 5:
      return (await import('../../data/hoc-toan/math5.json')).default as LearningCatalog;
    case 10:
      return (await import('../../data/bank/math10.json')).default as LearningCatalog;
    case 11:
      return (await import('../../data/bank/math11.json')).default as LearningCatalog;
    case 12:
      return (await import('../../data/bank/math12.json')).default as LearningCatalog;
    default:
      return null;
  }
}

function normalizeCatalogToQuestions(catalog: LearningCatalog): BuiltInBankQuestion[] {
  const out: BuiltInBankQuestion[] = [];
  const gradeLabel = `Toán ${catalog.grade}`;

  for (const chapter of catalog.chapters) {
    for (const lesson of chapter.lessons) {
      for (const rawQ of lesson.questions) {
        const correctIdx = Number.isInteger(rawQ.correct) ? rawQ.correct : 0;
        const correctLetter = LETTERS[correctIdx] ?? 'A';
        const difficulty: ExamDifficulty =
          catalog.grade >= 10 ? 'medium' : catalog.grade >= 4 ? 'medium' : 'easy';

        out.push({
          id: rawQ.id,
          grade: catalog.grade,
          gradeLabel,
          chapterTitle: chapter.title,
          lessonTitle: `Bài ${lesson.number}. ${lesson.title}`,
          question: {
            id: rawQ.id,
            type: 'mcq',
            question: rawQ.prompt,
            option_a: rawQ.options[0] ?? '',
            option_b: rawQ.options[1] ?? '',
            option_c: rawQ.options[2] ?? '',
            option_d: rawQ.options[3] ?? '',
            correct_option: correctLetter,
            explanation: rawQ.explanation ?? '',
            difficulty,
            source: `Ngân hàng ${gradeLabel}`,
          },
        });
      }
    }
  }

  return out;
}

const gradeCache = new Map<number, BuiltInBankQuestion[]>();

export async function loadBuiltInBankForGrade(grade: number): Promise<BuiltInBankQuestion[]> {
  const cached = gradeCache.get(grade);
  if (cached) return cached;
  const catalog = await importCatalogByGrade(grade);
  if (!catalog) return [];
  const questions = normalizeCatalogToQuestions(catalog);
  gradeCache.set(grade, questions);
  return questions;
}
