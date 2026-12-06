import math10Raw from '../../data/hoc-toan/math10.json';
import math11Raw from '../../data/hoc-toan/math11.json';
import math12Raw from '../../data/hoc-toan/math12.json';

export interface LearningQuestion {
  id: string;
  skillId: string;
  prompt: string;
  options: string[];
  correct: number;
  explanation: string;
}

export interface LearningLesson {
  bankTabs?: boolean;
  bankNames?: string[];
  bankUseAllTypes?: boolean;
  theoryOnly?: boolean;
  theorySections?: Array<{ id: string; title: string; paragraphs: string[] }>;
  theorySource?: { title: string; url: string };
  slug: string;
  title: string;
  number: number;
  legacySlugs?: string[];
  prerequisites: string;
  objectives: string[];
  duration: number;
  theory: string[];
  skills: Array<{
    id: string;
    title: string;
    method: string;
    examples: Array<{ question: string; solution: string }>;
  }>;
  questions: LearningQuestion[];
}

export interface LearningChapter {
  slug: string;
  title: string;
  volume: number;
  theoryOnly?: boolean;
  review?: LearningLesson;
  lessons: LearningLesson[];
}

export interface LearningActivity {
  slug: string;
  volume: number;
  title: string;
  steps: string[];
  deliverable: string;
}

export interface LearningCatalog {
  version: number;
  grade: number;
  title: string;
  textbook: string;
  referenceUrl: string;
  aliases: Record<string, string>;
  legacyQuestions: LearningQuestion[];
  activities: LearningActivity[];
  chapters: LearningChapter[];
}

export interface LearningEvent {
  id: string;
  target: string;
  kind: 'read' | 'practice' | 'check';
  createdAt: string;
  questionIds?: string[];
  answers?: Record<string, number | null>;
}

export interface LearningSummary {
  read: boolean;
  practiced: boolean;
  best: number | null;
  latest: number | null;
  completed: boolean;
  needsReview: boolean;
}

export const math12 = math12Raw as LearningCatalog;
export const math11 = math11Raw as LearningCatalog;
export const math10 = math10Raw as LearningCatalog;

export const learningCatalogs: LearningCatalog[] = [math12, math11, math10];

export function getLearningCatalog(grade: number): LearningCatalog | undefined {
  return learningCatalogs.find((c) => c.grade === grade);
}

export const learningLessons: LearningLesson[] = math12.chapters.flatMap((c) => c.lessons);
export const allLearningLessons: LearningLesson[] = learningCatalogs.flatMap((c) =>
  c.chapters.flatMap((chapter) => chapter.lessons),
);

export function findLearningLesson(slug: string): LearningLesson | undefined {
  for (const catalog of learningCatalogs) {
    const resolved = catalog.aliases[slug] ?? slug;
    for (const chapter of catalog.chapters) {
      const match = chapter.lessons.find((l) => l.slug === resolved);
      if (match) return match;
    }
  }
  return undefined;
}

export function findLessonForSkill(slug: string): LearningLesson | undefined {
  return allLearningLessons.find((l) => l.skills.some((skill) => skill.id === slug));
}

export function catalogForTarget(slug: string): LearningCatalog | undefined {
  return learningCatalogs.find((c) => {
    const resolved = c.aliases[slug] ?? slug;
    return c.chapters.some(
      (chapter) =>
        `chuong-${chapter.slug}` === slug ||
        chapter.lessons.some((l) => l.slug === resolved || l.skills.some((s) => s.id === slug)),
    );
  });
}

export function learningTitle(lesson: LearningLesson): string {
  return `Bài ${lesson.number}. ${lesson.title}`;
}

export function gradeRoute(grade: number): string {
  return `/hoc-toan/lop-${grade}/`;
}

export function progressRoute(grade: number): string {
  return `/hoc-toan/lop-${grade}/tien-do/`;
}

export function lessonPath(slug: string): string {
  const grade = catalogForTarget(slug)?.grade ?? 12;
  const resolvedSlug = findLearningLesson(slug)?.slug ?? findLessonForSkill(slug)?.slug ?? slug;
  return `/hoc-toan/lop-${grade}/${resolvedSlug}/`;
}

export function questionsForTarget(target: string): LearningQuestion[] {
  const item = findLearningLesson(target);
  const catalog = catalogForTarget(target);
  if (item) {
    const legacy = (catalog?.legacyQuestions ?? []).filter((q) =>
      item.skills.some((skill) => skill.id === q.skillId),
    );
    return [...item.questions, ...legacy];
  }
  const chapter = catalog?.chapters.find((c) => `chuong-${c.slug}` === target);
  if (!chapter) {
    throw new Error('Bài học không tồn tại.');
  }
  const legacy = (catalog?.legacyQuestions ?? []).filter((q) =>
    chapter.lessons.some((l) => l.skills.some((skill) => skill.id === q.skillId)),
  );
  return [...chapter.lessons.flatMap((l) => l.questions), ...legacy];
}

/**
 * Returns the quiz question pool for a lesson, falling back to legacyQuestions
 * for Ch.1 bankTabs lessons when running fully offline.
 */
export function getLessonQuizQuestions(lesson: LearningLesson): LearningQuestion[] {
  if (lesson.questions.length > 0) {
    return lesson.questions;
  }
  return questionsForTarget(lesson.slug);
}

export function gradeLearningEvent(event: LearningEvent) {
  const pool = questionsForTarget(event.target);
  const ids = event.questionIds ?? [];
  const minimum = findLearningLesson(event.target) ? 5 : 10;
  if (
    ids.length < minimum ||
    ids.length > pool.length ||
    new Set(ids).size !== ids.length ||
    ids.some((id) => !pool.some((q) => q.id === id))
  ) {
    throw new Error('Danh sách câu hỏi không hợp lệ.');
  }

  const results = ids.map((id) => {
    const question = pool.find((q) => q.id === id);
    if (!question) {
      throw new Error('Câu hỏi không tồn tại.');
    }
    const answer = event.answers?.[id];
    if (
      answer !== undefined &&
      answer !== null &&
      (!Number.isInteger(answer) || answer < 0 || answer >= question.options.length)
    ) {
      throw new Error('Đáp án không hợp lệ.');
    }
    return { question, answer, correct: answer === question.correct };
  });

  const correct = results.filter((r) => r.correct).length;
  const skills: Record<string, { correct: number; total: number }> = {};
  for (const r of results) {
    const skill = (skills[r.question.skillId] ??= { correct: 0, total: 0 });
    skill.total += 1;
    if (r.correct) skill.correct += 1;
  }

  return {
    correct,
    total: ids.length,
    percentage: Math.round((correct / ids.length) * 100),
    results,
    skills,
  };
}

export function mergeLearningEvents(...groups: LearningEvent[][]): LearningEvent[] {
  const unique = new Map<string, LearningEvent>();
  for (const group of groups) {
    for (const event of group) {
      try {
        if (
          !event ||
          typeof event.id !== 'string' ||
          !Number.isFinite(Date.parse(event.createdAt))
        ) {
          continue;
        }
        if (event.kind === 'read') {
          if (!findLearningLesson(event.target)) continue;
        } else if (event.kind === 'practice' || event.kind === 'check') {
          gradeLearningEvent(event);
        } else {
          continue;
        }
        unique.set(event.id, event);
      } catch {
        // Ignore damaged or obsolete local entries.
      }
    }
  }
  return [...unique.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function summarizeLearning(events: LearningEvent[], slug: string): LearningSummary {
  const lesson = findLearningLesson(slug);
  if (!lesson) {
    return {
      read: false,
      practiced: false,
      best: null,
      latest: null,
      completed: false,
      needsReview: false,
    };
  }

  const lessonQuestions = getLessonQuizQuestions(lesson);
  let read = false;
  let best: number | null = null;
  let latest: number | null = null;
  let practiced = false;

  for (const event of events) {
    if (event.kind === 'read' && findLearningLesson(event.target)?.slug === lesson.slug) {
      read = true;
    }
    if (event.kind !== 'read') {
      try {
        const gradeResult = gradeLearningEvent(event);
        const parts = lesson.skills
          .map((skill) => gradeResult.skills[skill.id])
          .filter((part): part is { correct: number; total: number } => Boolean(part));
        if (!parts.length) continue;

        const skill = parts.reduce(
          (sum, part) => ({ correct: sum.correct + part.correct, total: sum.total + part.total }),
          { correct: 0, total: 0 },
        );
        practiced = true;
        if (event.kind === 'check') {
          latest = Math.round((skill.correct / skill.total) * 100);
          // A historic half-lesson attempt must not complete a newly merged lesson.
          const hasFullCoverage = lessonQuestions.every((q) => event.questionIds?.includes(q.id));
          if (findLearningLesson(event.target)?.slug === lesson.slug && hasFullCoverage) {
            best = Math.max(best ?? 0, latest);
          }
        }
      } catch {
        // Ignore invalid event against current catalog.
      }
    }
  }

  return {
    read,
    practiced,
    best,
    latest,
    completed: lesson.theoryOnly ? read : read && best !== null && best >= 80,
    needsReview: latest !== null && latest < 80,
  };
}

export const learningStorageKey = (owner = 'guest'): string => `math-learning-v1:${owner}`;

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
