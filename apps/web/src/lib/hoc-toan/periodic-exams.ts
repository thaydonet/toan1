import type {
  PublicExamQuestion,
  PublicExamSummary,
  SubmissionAttempt,
  SubmissionQuestionGrade,
  SubmissionResult,
} from '@toan1/shared';
import {
  extractPeriodicExamsForCatalog,
  periodicExamRunnerUrl,
  type PeriodicExamTerm,
  type PrimaryPeriodicExamEntry,
} from './catalog-helpers';
import { primaryLearningCatalogs } from './service';

export const PERIODIC_EXAM_SLUG_RE =
  /^lop-[1-5]-(giua-hoc-ki-[12]|cuoi-hoc-ki-1|cuoi-nam)$/;

export type { PeriodicExamTerm, PrimaryPeriodicExamEntry };
export { periodicExamRunnerUrl };

export function isPeriodicExamSlug(slug: string): boolean {
  return PERIODIC_EXAM_SLUG_RE.test(slug.trim());
}

let cachedEntries: PrimaryPeriodicExamEntry[] | null = null;

export function listAllPeriodicExams(): PrimaryPeriodicExamEntry[] {
  if (cachedEntries) return cachedEntries;
  cachedEntries = primaryLearningCatalogs.flatMap(extractPeriodicExamsForCatalog);
  return cachedEntries;
}

export function findPeriodicExamBySlug(slug: string): PrimaryPeriodicExamEntry | undefined {
  const clean = slug.trim();
  return listAllPeriodicExams().find((entry) => entry.slug === clean);
}

export function periodicExamToPublicSummary(entry: PrimaryPeriodicExamEntry): PublicExamSummary {
  const nowIso = new Date().toISOString();
  return {
    id: `periodic-${entry.slug}`,
    slug: entry.slug,
    title: entry.fullTitle,
    description: entry.scope,
    grade: `Lớp ${entry.grade}`,
    subject: 'Toán Tiểu học',
    sourceType: 'bank',
    questionCount: entry.questions.length,
    mcqCount: entry.questions.length,
    msqCount: 0,
    saCount: 0,
    tlCount: 0,
    timeLimitMinutes: entry.duration,
    maxAttempts: 0,
    shuffleQuestions: false,
    shuffleOptions: false,
    showResultsMode: 'immediate',
    showCorrectAnswers: true,
    isOfficialExam: false,
    hasPassword: false,
    status: 'published',
    isPublic: true,
    createdByName: 'TOAN1.COM · Tiểu học',
    viewCount: 0,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function buildLocalPeriodicAttempt(entry: PrimaryPeriodicExamEntry): SubmissionAttempt {
  const startedAt = Math.floor(Date.now() / 1000);
  const publicQuestions: PublicExamQuestion[] = entry.questions.map((q) => ({
    id: q.id,
    type: q.type,
    question: q.question,
    option_a: q.option_a,
    option_b: q.option_b,
    option_c: q.option_c,
    option_d: q.option_d,
    difficulty: q.difficulty,
    points: q.points,
    source: q.source,
  }));

  return {
    attemptId: `local-${entry.slug}-${startedAt}`,
    attemptToken: 'local-periodic',
    examId: `periodic-${entry.slug}`,
    title: entry.fullTitle,
    grade: `Lớp ${entry.grade}`,
    startedAt,
    deadlineAt: entry.duration > 0 ? startedAt + entry.duration * 60 : null,
    serverTime: startedAt,
    questions: publicQuestions,
    submitted: false,
    practiceMode: true,
    draftRevision: 0,
    result: null,
  };
}

export function gradeLocalPeriodicAttempt(
  entry: PrimaryPeriodicExamEntry,
  answers: Record<string, string>,
  startedAt: number,
): SubmissionResult {
  const nowSeconds = Math.floor(Date.now() / 1000);
  const timeSpentSeconds = Math.max(0, nowSeconds - startedAt);
  let score = 0;
  let totalPoints = 0;
  let correctCount = 0;
  let wrongCount = 0;
  let unansweredCount = 0;

  const results: SubmissionQuestionGrade[] = entry.questions.map((q) => {
    const maxPoints = Number(q.points ?? 1);
    totalPoints += maxPoints;
    const rawAns = (answers[q.id] ?? '').trim().toUpperCase();
    const expected = (q.correct_option ?? 'A').trim().toUpperCase();

    if (!rawAns) {
      unansweredCount += 1;
      return {
        questionId: q.id,
        type: q.type,
        userAnswer: null,
        isCorrect: false,
        pointsEarned: 0,
        maxPoints,
        correctAnswer: expected,
        explanation: q.explanation,
      };
    }

    const isCorrect = rawAns === expected;
    if (isCorrect) {
      correctCount += 1;
      score += maxPoints;
    } else {
      wrongCount += 1;
    }

    return {
      questionId: q.id,
      type: q.type,
      userAnswer: rawAns,
      isCorrect,
      pointsEarned: isCorrect ? maxPoints : 0,
      maxPoints,
      correctAnswer: expected,
      explanation: q.explanation,
    };
  });

  const percentage = totalPoints > 0 ? Math.round((score / totalPoints) * 100) : 0;

  return {
    id: `local-result-${entry.slug}-${nowSeconds}`,
    examId: `periodic-${entry.slug}`,
    hidden: false,
    gradingPending: false,
    practiceMode: true,
    timeSpentSeconds,
    score,
    totalPoints,
    percentage,
    correctCount,
    wrongCount,
    unansweredCount,
    totalQuestions: entry.questions.length,
    showCorrectAnswers: true,
    submittedAt: new Date().toISOString(),
    results,
  };
}

export function getPeriodicExamsByGrade(grade: number): PrimaryPeriodicExamEntry[] {
  return listAllPeriodicExams().filter((entry) => entry.grade === grade);
}

export function hocToanPeriodicUrl(grade?: number): string {
  if (typeof grade === 'number' && Number.isInteger(grade) && grade >= 1 && grade <= 5) {
    return `/hoc-toan/?lop=${grade}#de-dinh-ki`;
  }
  return '/hoc-toan/#de-dinh-ki';
}

export function thiToanPeriodicUrl(grade?: number): string {
  return hocToanPeriodicUrl(grade);
}
