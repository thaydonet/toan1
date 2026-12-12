import { grade1 } from './catalogs/grade-1';
import { grade2 } from './catalogs/grade-2';
import { grade3 } from './catalogs/grade-3';
import { grade4 } from './catalogs/grade-4';
import { grade5 } from './catalogs/grade-5';
import thcsLinksRaw from '../../data/hoc-toan/thcs-links.json';
import thptLinksRaw from '../../data/hoc-toan/thpt-links.json';
import { createSeededRng } from '../games/edu-games-engine';
import { getQuestionGenerator } from './generators/registry';

export type EducationLevelId = 'tieu-hoc' | 'thcs' | 'thpt';

export interface EducationLevelMeta {
  id: EducationLevelId;
  label: string;
  shortLabel: string;
  gradeRangeLabel: string;
  subtitle: string;
  grades: readonly number[];
  mode: 'local' | 'external';
  externalUrl?: string;
}

export interface ExternalLessonLink {
  number: number;
  title: string;
  url: string;
}

export interface ExternalChapterLink {
  slug: string;
  number: number;
  title: string;
  volume: 1 | 2 | 3;
  unitLabel?: string;
  lessons: ExternalLessonLink[];
  reviewTitle?: string;
  reviewUrl?: string;
}

export interface ExternalGradeCatalog {
  grade: 6 | 7 | 8 | 9 | 10 | 11 | 12;
  title: string;
  textbook: string;
  sourceLabel: string;
  portalUrl: string;
  gradeUrl: string;
  chapters: ExternalChapterLink[];
}

export type QuestionAnswer =
  | number
  | string
  | boolean
  | number[]
  | string[]
  | Record<string, string | number>
  | null;

export interface LearningQuestion {
  id: string;
  skillId: string;
  prompt: string;
  options: string[];
  correct: number;
  explanation: string;
  questionType?: PrimaryQuestionType;
  difficulty?: QuestionDifficulty;
  role?: QuestionRole;
  visual?: LessonVisualSpec;
  acceptedAnswers?: Array<string | number>;
  pairs?: Array<{ left: string; right: string }>;
  items?: string[];
  steps?: Array<{ prompt: string; options: string[]; correct: number }>;
}

export type AgeBand = 'early' | 'middle' | 'upper';
export type ManipulativeId =
  | 'counting-board'
  | 'number-line'
  | 'base-ten-blocks'
  | 'vertical-arithmetic'
  | 'clock-calendar'
  | 'measurement-scale'
  | 'multiplication-array'
  | 'fraction-visualizer'
  | 'angle-lines'
  | 'geometry-area'
  | 'solid-3d-net'
  | 'motion-chart'
  | 'roman-numeral';
export type PrimaryQuestionType =
  | 'mcq'
  | 'fill_number'
  | 'compare'
  | 'true_false'
  | 'match_pairs'
  | 'sort_order'
  | 'visual_select'
  | 'word_problem_steps';
export type QuestionDifficulty = 'basic' | 'standard' | 'challenge';
export type QuestionRole = 'practice' | 'check' | 'both';
export interface LessonVisualSpec {
  kind: 'svg-preset';
  preset: string;
  params: Record<string, unknown>;
  caption?: string;
  alt: string;
}
export interface LessonManipulativeSpec {
  id: ManipulativeId;
  title: string;
  prompt: string;
  initialConfig: Record<string, unknown>;
  tasks: string[];
}
export interface CommonMistakeItem {
  wrong: string;
  why: string;
  fix: string;
}

export interface LearningLesson {
  ageBand?: AgeBand;
  visual?: LessonVisualSpec;
  manipulative?: LessonManipulativeSpec;
  generatorIds?: string[];
  summaryCard?: string[];
  commonMistakes?: CommonMistakeItem[];
  ttsSummary?: string;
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
  manipulative?: LessonManipulativeSpec;
}

export interface PeriodicExam {
  slug: string;
  title: string;
  scope: string;
  duration: number;
  questionIds: string[];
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
  periodicExams?: PeriodicExam[];
  chapters: LearningChapter[];
}

export interface LearningEvent {
  id: string;
  target: string;
  kind: 'read' | 'practice' | 'check';
  createdAt: string;
  questionIds?: string[];
  answers?: Record<string, QuestionAnswer>;
}

export interface LearningSummary {
  read: boolean;
  practiced: boolean;
  best: number | null;
  latest: number | null;
  completed: boolean;
  needsReview: boolean;
}

export const EDUCATION_LEVELS: readonly EducationLevelMeta[] = [
  {
    id: 'tieu-hoc',
    label: 'Tiểu học',
    shortLabel: 'Tiểu học',
    gradeRangeLabel: 'Toán 1 – Toán 5',
    subtitle: 'Kết nối tri thức',
    grades: [1, 2, 3, 4, 5],
    mode: 'local',
  },
  {
    id: 'thcs',
    label: 'Trung học cơ sở',
    shortLabel: 'THCS',
    gradeRangeLabel: 'Toán 6 – Toán 9',
    subtitle: 'Booktoan ↗',
    grades: [6, 7, 8, 9],
    mode: 'external',
    externalUrl: 'https://booktoan.com/toanc2/',
  },
  {
    id: 'thpt',
    label: 'THPT',
    shortLabel: 'THPT',
    gradeRangeLabel: 'Toán 10 – Toán 12',
    subtitle: 'Booktoan ↗',
    grades: [10, 11, 12],
    mode: 'external',
    externalUrl: 'https://booktoan.com/sachtoan/',
  },
];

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

export function getLevelForGrade(grade: number): EducationLevelId {
  if (grade <= 5) return 'tieu-hoc';
  if (grade <= 9) return 'thcs';
  return 'thpt';
}

export function getCatalogsForLevel(level: EducationLevelId): LearningCatalog[] {
  return level === 'tieu-hoc' ? primaryLearningCatalogs : [];
}

export function chapterUnitLabel(grade: number): string {
  return grade <= 5 ? 'Chủ đề' : 'Chương';
}

export function chapterReviewLabel(grade: number): string {
  return grade <= 5 ? 'Bài tập cuối chủ đề' : 'Bài tập cuối chương';
}

export const learningLessons: LearningLesson[] = math1.chapters.flatMap((c) => c.lessons);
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
  const grade = catalogForTarget(slug)?.grade ?? 1;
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
function makeGeneratorQuestion(generatorId: string, lesson: LearningLesson, index: number): LearningQuestion | null {
  const generator = getQuestionGenerator(generatorId);
  if (!generator) return null;
  return generator.generate(index % 3 === 0 ? 'basic' : index % 3 === 1 ? 'standard' : 'challenge', createSeededRng(`${lesson.slug}:${generatorId}:${index}`));
}

export function getGeneratedLessonQuestions(lesson: LearningLesson, count = 5): LearningQuestion[] {
  return (lesson.generatorIds ?? []).flatMap((generatorId) => Array.from({ length: count }, (_, index) => makeGeneratorQuestion(generatorId, lesson, index)).filter((question): question is LearningQuestion => Boolean(question)));
}
export function getLessonQuizQuestions(lesson: LearningLesson): LearningQuestion[] {
  return lesson.questions.length > 0 ? lesson.questions : questionsForTarget(lesson.slug);
}

function normalizeSearchText(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('vi');
}

function questionTypeOf(question: LearningQuestion): PrimaryQuestionType {
  return question.questionType ?? 'mcq';
}

function isQuestionCorrect(question: LearningQuestion, answer: QuestionAnswer): boolean {
  if (answer === null || answer === undefined) return false;
  switch (questionTypeOf(question)) {
    case 'fill_number':
      return question.acceptedAnswers?.some((accepted) => normalizeSearchText(String(accepted)) === normalizeSearchText(String(answer))) ?? false;
    case 'compare':
    case 'true_false':
      return normalizeSearchText(String(answer)) === normalizeSearchText(String(question.options[question.correct]));
    case 'sort_order':
      return JSON.stringify(answer) === JSON.stringify(question.items ?? question.options);
    case 'match_pairs':
      return JSON.stringify(answer) === JSON.stringify(question.pairs ?? []);
    case 'word_problem_steps':
      return JSON.stringify(answer) === JSON.stringify(question.steps?.map((step) => step.correct) ?? []);
    default:
      return typeof answer === 'number' && answer === question.correct;
  }
}

function validateQuestionAnswer(question: LearningQuestion, answer: QuestionAnswer): void {
  if (answer === null || answer === undefined) return;
  if (questionTypeOf(question) === 'mcq' || questionTypeOf(question) === 'visual_select') {
    if (typeof answer !== 'number' || !Number.isInteger(answer) || answer < 0 || answer >= question.options.length) {
      throw new Error('Đáp án không hợp lệ.');
    }
  }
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
    const answer = event.answers?.[id] ?? null;
    validateQuestionAnswer(question, answer);
    return { question, answer, correct: isQuestionCorrect(question, answer) };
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
