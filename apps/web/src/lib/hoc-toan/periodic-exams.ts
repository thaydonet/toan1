import type {
  ExamQuestion,
  PublicExamQuestion,
  PublicExamSummary,
  SubmissionAttempt,
  SubmissionQuestionGrade,
  SubmissionResult,
} from '@toan1/shared';
import {
  primaryLearningCatalogs,
  type LearningCatalog,
  type LearningQuestion,
} from './service';

export const PERIODIC_EXAM_SLUG_RE =
  /^lop-[1-5]-(giua-hoc-ki-[12]|cuoi-hoc-ki-1|cuoi-nam)$/;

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

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function isPeriodicExamSlug(slug: string): boolean {
  return PERIODIC_EXAM_SLUG_RE.test(slug.trim());
}

function resolveTermMeta(slug: string): { term: PeriodicExamTerm; termLabel: string } {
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

function buildQuestionIndex(catalog: LearningCatalog): Map<string, LearningQuestion> {
  const map = new Map<string, LearningQuestion>();
  for (const chapter of catalog.chapters) {
    for (const lesson of chapter.lessons) {
      for (const q of lesson.questions) {
        map.set(q.id, q);
      }
    }
    for (const q of chapter.review?.questions ?? []) {
      map.set(q.id, q);
    }
  }
  for (const q of catalog.legacyQuestions ?? []) {
    if (!map.has(q.id)) {
      map.set(q.id, q);
    }
  }
  return map;
}

function toExamQuestion(q: LearningQuestion): ExamQuestion {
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
      q.difficulty === 'basic'
        ? 'easy'
        : q.difficulty === 'challenge'
          ? 'hard'
          : 'medium',
    points: 1,
    source: 'hoc-toan-periodic',
  };
}

let cachedEntries: PrimaryPeriodicExamEntry[] | null = null;

export function listAllPeriodicExams(): PrimaryPeriodicExamEntry[] {
  if (cachedEntries) return cachedEntries;

  const entries: PrimaryPeriodicExamEntry[] = [];
  for (const catalog of primaryLearningCatalogs) {
    const qMap = buildQuestionIndex(catalog);
    const grade = catalog.grade as 1 | 2 | 3 | 4 | 5;
    for (const rawExam of catalog.periodicExams ?? []) {
      const { term, termLabel } = resolveTermMeta(rawExam.slug);
      const questions = rawExam.questionIds
        .map((id) => qMap.get(id))
        .filter((q): q is LearningQuestion => Boolean(q))
        .map(toExamQuestion);

      entries.push({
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
      });
    }
  }

  cachedEntries = entries;
  return entries;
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

export function periodicExamRunnerUrl(slug: string): string {
  return `/thi-toan/lam-bai/?slug=${encodeURIComponent(slug)}&source=periodic`;
}

export function thiToanPeriodicUrl(grade?: number): string {
  return `/thi-toan/?tab=periodic${grade ? `&grade=${grade}` : ''}`;
}
