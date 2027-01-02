import type { ExamQuestion } from '@toan1/shared';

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
  number | string | boolean | number[] | string[] | Record<string, string | number> | null;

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

export type PeriodicExamTerm = 'giua-hk1' | 'cuoi-hk1' | 'giua-hk2' | 'cuoi-nam';

export interface PrimaryPeriodicExamEntry {
  slug: string;
  grade: 1 | 2 | 3 | 4 | 5;
  term: PeriodicExamTerm;
  termLabel: string;
  title: string;
  fullTitle: string;
  scope: string;
  duration: number;
  questionIds: string[];
  questions: ExamQuestion[];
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
    subtitle: 'Kết nối tri thức',
    grades: [6, 7, 8, 9],
    mode: 'local',
  },
  {
    id: 'thpt',
    label: 'THPT',
    shortLabel: 'THPT',
    gradeRangeLabel: 'Toán 10 – Toán 12',
    subtitle: 'Kết nối tri thức',
    grades: [10, 11, 12],
    mode: 'local',
  },
];

export function getLevelForGrade(grade: number): EducationLevelId {
  if (grade <= 5) return 'tieu-hoc';
  if (grade <= 9) return 'thcs';
  return 'thpt';
}

export function chapterUnitLabel(grade: number): string {
  return grade <= 5 ? 'Chủ đề' : 'Chương';
}

export function chapterReviewLabel(grade: number): string {
  return grade <= 5 ? 'Bài tập cuối chủ đề' : 'Bài tập cuối chương';
}

export function learningTitle(lesson: Pick<LearningLesson, 'number' | 'title'>): string {
  return `Bài ${lesson.number}. ${lesson.title}`;
}

export function gradeRoute(grade: number): string {
  return `/hoc-toan/lop-${grade}/`;
}

export function progressRoute(grade: number): string {
  return `/hoc-toan/lop-${grade}/tien-do/`;
}

export function lessonPathForGrade(grade: number, slug: string): string {
  return `/hoc-toan/lop-${grade}/${slug}/`;
}

export function normalizeVietnameseText(value: string): string {
  return value
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('vi')
    .trim();
}

export function findLessonInCatalog(
  catalog: LearningCatalog,
  slug: string,
): LearningLesson | undefined {
  const resolved = catalog.aliases[slug] ?? slug;
  for (const chapter of catalog.chapters) {
    const match = chapter.lessons.find((l) => l.slug === resolved);
    if (match) return match;
  }
  return undefined;
}

export function findLessonForSkillInCatalog(
  catalog: LearningCatalog,
  skillId: string,
): LearningLesson | undefined {
  for (const chapter of catalog.chapters) {
    const match = chapter.lessons.find((l) => l.skills.some((s) => s.id === skillId));
    if (match) return match;
  }
  return undefined;
}

export function catalogContainsTarget(catalog: LearningCatalog, target: string): boolean {
  const resolved = catalog.aliases[target] ?? target;
  return catalog.chapters.some(
    (chapter) =>
      `chuong-${chapter.slug}` === target ||
      chapter.lessons.some(
        (lesson) => lesson.slug === resolved || lesson.skills.some((s) => s.id === target),
      ),
  );
}

export function questionsForTargetInCatalog(
  catalog: LearningCatalog,
  target: string,
): LearningQuestion[] {
  const item = findLessonInCatalog(catalog, target);
  if (item) {
    const legacy = (catalog.legacyQuestions ?? []).filter((q) =>
      item.skills.some((skill) => skill.id === q.skillId),
    );
    const seen = new Set<string>();
    return [...item.questions, ...legacy].filter((q) => {
      if (seen.has(q.id)) return false;
      seen.add(q.id);
      return true;
    });
  }

  const chapter = catalog.chapters.find((c) => `chuong-${c.slug}` === target);
  if (!chapter) {
    throw new Error('Bài học không tồn tại.');
  }

  const legacy = (catalog.legacyQuestions ?? []).filter((q) =>
    chapter.lessons.some((l) => l.skills.some((skill) => skill.id === q.skillId)),
  );
  const reviewQuestions = chapter.review?.questions ?? [];
  const lessonQuestions = chapter.lessons.flatMap((l) => l.questions);
  const seen = new Set<string>();
  return [...reviewQuestions, ...lessonQuestions, ...legacy].filter((q) => {
    if (seen.has(q.id)) return false;
    seen.add(q.id);
    return true;
  });
}

export function getLessonQuizQuestionsInCatalog(
  catalog: LearningCatalog,
  lesson: LearningLesson,
): LearningQuestion[] {
  if (lesson.questions.length > 0) return lesson.questions;
  return questionsForTargetInCatalog(catalog, lesson.slug);
}

export function getCheckQuestionsForLesson(
  questions: readonly LearningQuestion[],
): LearningQuestion[] {
  const checkOnly = questions.filter((q) => (q.role ?? 'both') !== 'practice');
  return checkOnly.length > 0 ? checkOnly : [...questions];
}

export function questionTypeOf(question: LearningQuestion): PrimaryQuestionType {
  return question.questionType ?? 'mcq';
}

export function isQuestionAnswerCorrect(
  question: LearningQuestion,
  answer: QuestionAnswer | undefined,
): boolean {
  if (answer === null || answer === undefined) return false;
  switch (questionTypeOf(question)) {
    case 'fill_number': {
      const normalized = normalizeVietnameseText(String(answer)).replace(/\s+/g, '');
      if (!normalized) return false;
      const accepted = question.acceptedAnswers?.length
        ? question.acceptedAnswers.map(String)
        : question.options[question.correct] !== undefined
          ? [question.options[question.correct]!]
          : [];
      return accepted.some(
        (item) => normalizeVietnameseText(item).replace(/\s+/g, '') === normalized,
      );
    }
    case 'compare':
    case 'true_false': {
      const expected = question.options[question.correct];
      if (expected === undefined) return false;
      if (typeof answer === 'number') return answer === question.correct;
      return normalizeVietnameseText(String(answer)) === normalizeVietnameseText(String(expected));
    }
    case 'sort_order': {
      const expected = question.items ?? question.options;
      return Array.isArray(answer) && JSON.stringify(answer) === JSON.stringify(expected);
    }
    case 'match_pairs': {
      const expected = question.pairs ?? [];
      if (!expected.length) return false;
      if (Array.isArray(answer)) {
        return JSON.stringify(answer) === JSON.stringify(expected);
      }
      if (typeof answer === 'object' && answer !== null) {
        const record = answer as Record<string, string | number>;
        return expected.every((pair) => String(record[pair.left] ?? '') === pair.right);
      }
      return false;
    }
    case 'word_problem_steps': {
      const expected = question.steps?.map((step) => step.correct) ?? [];
      return (
        expected.length > 0 &&
        Array.isArray(answer) &&
        answer.length === expected.length &&
        expected.every((val, idx) => answer[idx] === val)
      );
    }
    default:
      return typeof answer === 'number' && answer === question.correct;
  }
}

export function validateQuestionAnswer(
  question: LearningQuestion,
  answer: QuestionAnswer | undefined,
): void {
  if (answer === null || answer === undefined) return;
  const qType = questionTypeOf(question);
  if (qType === 'mcq' || qType === 'visual_select') {
    if (
      typeof answer !== 'number' ||
      !Number.isInteger(answer) ||
      answer < 0 ||
      answer >= question.options.length
    ) {
      throw new Error('Đáp án không hợp lệ.');
    }
  }
}

export interface DirectGradeResult {
  correct: number;
  total: number;
  percentage: number;
  results: Array<{
    question: LearningQuestion;
    answer: QuestionAnswer;
    correct: boolean;
  }>;
  skills: Record<string, { correct: number; total: number }>;
}

export function gradeQuestionsDirect(
  questions: readonly LearningQuestion[],
  answers: Record<string, QuestionAnswer> | undefined,
): DirectGradeResult {
  const results = questions.map((question) => {
    const answer = answers?.[question.id] ?? null;
    validateQuestionAnswer(question, answer);
    return {
      question,
      answer,
      correct: isQuestionAnswerCorrect(question, answer),
    };
  });

  const correct = results.filter((r) => r.correct).length;
  const total = Math.max(1, results.length);
  const skills: Record<string, { correct: number; total: number }> = {};
  for (const r of results) {
    const skill = (skills[r.question.skillId] ??= { correct: 0, total: 0 });
    skill.total += 1;
    if (r.correct) skill.correct += 1;
  }

  return {
    correct,
    total: results.length,
    percentage: results.length > 0 ? Math.round((correct / total) * 100) : 0,
    results,
    skills,
  };
}

export function gradeLearningEventInCatalog(
  catalog: LearningCatalog,
  event: LearningEvent,
): DirectGradeResult {
  const pool = questionsForTargetInCatalog(catalog, event.target);
  const ids = event.questionIds ?? [];
  const lesson = findLessonInCatalog(catalog, event.target);
  const checkCount = lesson ? getCheckQuestionsForLesson(pool).length : pool.length;
  const minimum =
    event.kind === 'practice'
      ? Math.min(1, pool.length)
      : lesson
        ? Math.min(5, checkCount)
        : Math.min(10, pool.length);

  if (
    ids.length < minimum ||
    ids.length > pool.length ||
    new Set(ids).size !== ids.length ||
    ids.some((id) => !pool.some((q) => q.id === id))
  ) {
    throw new Error('Danh sách câu hỏi không hợp lệ.');
  }

  const questions = ids.map((id) => {
    const q = pool.find((item) => item.id === id);
    if (!q) throw new Error('Câu hỏi không tồn tại.');
    return q;
  });

  return gradeQuestionsDirect(questions, event.answers);
}

export function summarizeLearningInCatalog(
  catalog: LearningCatalog,
  events: readonly LearningEvent[],
  slug: string,
): LearningSummary {
  const lesson = findLessonInCatalog(catalog, slug);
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

  const lessonQuestions = getLessonQuizQuestionsInCatalog(catalog, lesson);
  const checkQuestions = getCheckQuestionsForLesson(lessonQuestions);
  let read = false;
  let best: number | null = null;
  let latest: number | null = null;
  let practiced = false;

  for (const event of events) {
    if (event.kind === 'read' && findLessonInCatalog(catalog, event.target)?.slug === lesson.slug) {
      read = true;
    }
    if (event.kind !== 'read') {
      try {
        const gradeResult = gradeLearningEventInCatalog(catalog, event);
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
          const hasFullCheckCoverage =
            checkQuestions.length > 0 &&
            checkQuestions.every((q) => event.questionIds?.includes(q.id));
          const hasAllLessonCoverage =
            lessonQuestions.length > 0 &&
            lessonQuestions.every((q) => event.questionIds?.includes(q.id));
          if (
            findLessonInCatalog(catalog, event.target)?.slug === lesson.slug &&
            (hasFullCheckCoverage || hasAllLessonCoverage)
          ) {
            best = Math.max(best ?? 0, latest);
          }
        }
      } catch {
        // Ignore events belonging to other grades or malformed entries.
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

// The legacy guest key can hold several accounts. Never upload it automatically.
export function learningOwner(id?: string) {
  return id ? `user:${id}` : 'guest:v2';
}

export function learningStorageKey(owner = learningOwner()): string {
  return `math-learning-v1:${owner}`;
}

export function mergeLearningEventsSafe(
  groups: ReadonlyArray<readonly LearningEvent[]>,
  validator?: (event: LearningEvent) => boolean,
): LearningEvent[] {
  const unique = new Map<string, LearningEvent>();
  for (const group of groups) {
    for (const event of group) {
      if (
        !event ||
        typeof event.id !== 'string' ||
        !event.id ||
        typeof event.target !== 'string' ||
        !event.target ||
        !Number.isFinite(Date.parse(event.createdAt))
      ) {
        continue;
      }
      if (event.kind !== 'read' && event.kind !== 'practice' && event.kind !== 'check') {
        continue;
      }
      if (validator && !validator(event)) {
        continue;
      }
      unique.set(event.id, event);
    }
  }
  return [...unique.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

function resolvePeriodicTermMeta(slug: string): {
  term: PeriodicExamTerm;
  termLabel: string;
} {
  if (slug.endsWith('-giua-hoc-ki-1')) {
    return { term: 'giua-hk1', termLabel: 'Giữa HK1' };
  }
  if (slug.endsWith('-cuoi-hoc-ki-1')) {
    return { term: 'cuoi-hk1', termLabel: 'Cuối HK1' };
  }
  if (slug.endsWith('-giua-hoc-ki-2')) {
    return { term: 'giua-hk2', termLabel: 'Giữa HK2' };
  }
  return { term: 'cuoi-nam', termLabel: 'Cuối năm' };
}

function toPeriodicExamQuestion(q: LearningQuestion): ExamQuestion {
  const safeCorrect =
    Number.isInteger(q.correct) && q.correct >= 0 && q.correct < OPTION_LETTERS.length
      ? q.correct
      : 0;
  return {
    id: q.id,
    type: 'mcq',
    question: q.prompt,
    option_a: q.options[0] ?? '',
    option_b: q.options[1] ?? '',
    option_c: q.options[2] ?? '',
    option_d: q.options[3] ?? '',
    correct_option: OPTION_LETTERS[safeCorrect] ?? 'A',
    explanation: q.explanation,
    difficulty:
      q.difficulty === 'basic' ? 'easy' : q.difficulty === 'challenge' ? 'hard' : 'medium',
    points: 1,
    source: 'hoc-toan-periodic',
  };
}

export function extractPeriodicExamsForCatalog(
  catalog: LearningCatalog,
): PrimaryPeriodicExamEntry[] {
  const qMap = new Map<string, LearningQuestion>();
  for (const chapter of catalog.chapters) {
    for (const lesson of chapter.lessons) {
      for (const q of lesson.questions) qMap.set(q.id, q);
    }
    for (const q of chapter.review?.questions ?? []) {
      qMap.set(q.id, q);
    }
  }
  for (const q of catalog.legacyQuestions ?? []) {
    if (!qMap.has(q.id)) qMap.set(q.id, q);
  }

  const grade = catalog.grade as 1 | 2 | 3 | 4 | 5;
  return (catalog.periodicExams ?? []).map((rawExam) => {
    const { term, termLabel } = resolvePeriodicTermMeta(rawExam.slug);
    const questions = rawExam.questionIds
      .map((id) => qMap.get(id))
      .filter((q): q is LearningQuestion => Boolean(q))
      .map(toPeriodicExamQuestion);

    return {
      slug: rawExam.slug,
      grade,
      term,
      termLabel,
      title: rawExam.title,
      fullTitle: `Toán ${grade} — ${rawExam.title}`,
      scope: rawExam.scope,
      duration: rawExam.duration,
      questionIds: [...rawExam.questionIds],
      questions,
    };
  });
}

export function periodicExamRunnerUrl(slug: string): string {
  return `/thi-toan/lam-bai/?slug=${encodeURIComponent(slug)}&source=periodic`;
}
