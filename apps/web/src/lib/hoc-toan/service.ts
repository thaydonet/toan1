import { grade1 } from './catalogs/grade-1';
import { grade2 } from './catalogs/grade-2';
import { grade3 } from './catalogs/grade-3';
import { grade4 } from './catalogs/grade-4';
import { grade5 } from './catalogs/grade-5';
import thcsLinksRaw from '../../data/hoc-toan/thcs-links.json';
import thptLinksRaw from '../../data/hoc-toan/thpt-links.json';
import { createSeededRng } from '../games/edu-games-engine';
import { getQuestionGenerator } from './generators/registry';
import {
  EDUCATION_LEVELS,
  catalogContainsTarget,
  chapterReviewLabel,
  chapterUnitLabel,
  findLessonForSkillInCatalog,
  findLessonInCatalog,
  getLevelForGrade,
  gradeLearningEventInCatalog,
  gradeRoute,
  learningStorageKey,
  learningTitle,
  lessonPathForGrade,
  mergeLearningEventsSafe,
  progressRoute,
  questionsForTargetInCatalog,
  summarizeLearningInCatalog,
  type EducationLevelId,
  type ExternalGradeCatalog,
  type LearningCatalog,
  type LearningEvent,
  type LearningLesson,
  type LearningQuestion,
  type LearningSummary,
} from './catalog-helpers';

export * from './catalog-helpers';

export const math1 = grade1;
export const math2 = grade2;
export const math3 = grade3;
export const math4 = grade4;
export const math5 = grade5;

export const primaryLearningCatalogs: LearningCatalog[] = [math1, math2, math3, math4, math5];
export const learningCatalogs: LearningCatalog[] = [...primaryLearningCatalogs];
export const thcsExternalCatalogs: ExternalGradeCatalog[] = thcsLinksRaw as ExternalGradeCatalog[];
export const thptExternalCatalogs: ExternalGradeCatalog[] = thptLinksRaw as ExternalGradeCatalog[];
export const externalGradeCatalogs: ExternalGradeCatalog[] = [
  ...thcsExternalCatalogs,
  ...thptExternalCatalogs,
];

export function getLearningCatalog(grade: number): LearningCatalog | undefined {
  return learningCatalogs.find((c) => c.grade === grade);
}

export function getExternalGradeCatalog(grade: number): ExternalGradeCatalog | undefined {
  return externalGradeCatalogs.find((c) => c.grade === grade);
}

export function getCatalogsForLevel(level: EducationLevelId): LearningCatalog[] {
  return level === 'tieu-hoc' ? primaryLearningCatalogs : [];
}

export {
  EDUCATION_LEVELS,
  chapterReviewLabel,
  chapterUnitLabel,
  getLevelForGrade,
  gradeRoute,
  learningStorageKey,
  learningTitle,
  progressRoute,
};

export const learningLessons: LearningLesson[] = math1.chapters.flatMap((c) => c.lessons);
export const allLearningLessons: LearningLesson[] = learningCatalogs.flatMap((c) =>
  c.chapters.flatMap((chapter) => chapter.lessons),
);

export function findLearningLesson(slug: string): LearningLesson | undefined {
  for (const catalog of learningCatalogs) {
    const match = findLessonInCatalog(catalog, slug);
    if (match) return match;
  }
  return undefined;
}

export function findLessonForSkill(slug: string): LearningLesson | undefined {
  for (const catalog of learningCatalogs) {
    const match = findLessonForSkillInCatalog(catalog, slug);
    if (match) return match;
  }
  return undefined;
}

export function catalogForTarget(slug: string): LearningCatalog | undefined {
  return learningCatalogs.find((c) => catalogContainsTarget(c, slug));
}

export function lessonPath(slug: string): string {
  const grade = catalogForTarget(slug)?.grade ?? 1;
  const resolvedSlug = findLearningLesson(slug)?.slug ?? findLessonForSkill(slug)?.slug ?? slug;
  return lessonPathForGrade(grade, resolvedSlug);
}

export function questionsForTarget(target: string): LearningQuestion[] {
  const catalog = catalogForTarget(target);
  if (!catalog) {
    throw new Error('Bài học không tồn tại.');
  }
  return questionsForTargetInCatalog(catalog, target);
}

function makeGeneratorQuestion(
  generatorId: string,
  lesson: LearningLesson,
  index: number,
): LearningQuestion | null {
  const generator = getQuestionGenerator(generatorId);
  if (!generator) return null;
  return generator.generate(
    index % 3 === 0 ? 'basic' : index % 3 === 1 ? 'standard' : 'challenge',
    createSeededRng(`${lesson.slug}:${generatorId}:${index}`),
  );
}

export function getGeneratedLessonQuestions(
  lesson: LearningLesson,
  count = 5,
): LearningQuestion[] {
  return (lesson.generatorIds ?? []).flatMap((generatorId) =>
    Array.from({ length: count }, (_, index) => makeGeneratorQuestion(generatorId, lesson, index))
      .filter((question): question is LearningQuestion => Boolean(question)),
  );
}

export function getLessonQuizQuestions(lesson: LearningLesson): LearningQuestion[] {
  return lesson.questions.length > 0 ? lesson.questions : questionsForTarget(lesson.slug);
}

export function gradeLearningEvent(event: LearningEvent) {
  const catalog = catalogForTarget(event.target);
  if (!catalog) {
    throw new Error('Bài học không tồn tại.');
  }
  return gradeLearningEventInCatalog(catalog, event);
}

export function mergeLearningEvents(...groups: LearningEvent[][]): LearningEvent[] {
  return mergeLearningEventsSafe(groups, (event) => {
    try {
      if (event.kind === 'read') {
        return Boolean(findLearningLesson(event.target));
      }
      gradeLearningEvent(event);
      return true;
    } catch {
      return false;
    }
  });
}

export function summarizeLearning(events: LearningEvent[], slug: string): LearningSummary {
  const catalog = catalogForTarget(slug);
  if (!catalog) {
    return {
      read: false,
      practiced: false,
      best: null,
      latest: null,
      completed: false,
      needsReview: false,
    };
  }
  return summarizeLearningInCatalog(catalog, events, slug);
}

export function readLearningEvents(owner = 'guest'): LearningEvent[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(learningStorageKey(owner));
    const parsed: unknown = JSON.parse(raw || '[]');
    if (!Array.isArray(parsed)) return [];
    return mergeLearningEvents(parsed as LearningEvent[]);
  } catch {
    return [];
  }
}

export function writeLearningEvents(events: LearningEvent[], owner = 'guest'): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(learningStorageKey(owner), JSON.stringify(events));
    return true;
  } catch {
    return false;
  }
}
