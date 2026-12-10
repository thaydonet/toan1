export type PillarId = 'explore' | 'play' | 'create' | 'solve' | 'learn';

export const PILLAR_IDS: readonly PillarId[] = [
  'explore',
  'play',
  'create',
  'solve',
  'learn',
] as const;

export interface HealthPayload {
  status: 'ok';
  service: string;
  version: string;
  timestamp: string;
}

/**
 * Builds a standardized health check payload for TOAN1 services.
 */
export function createHealthPayload(
  service: string,
  version: string,
  now: Date = new Date(),
): HealthPayload {
  return {
    status: 'ok',
    service,
    version,
    timestamp: now.toISOString(),
  };
}

export type UserRole = 'student' | 'teacher' | 'admin';

export interface PublicUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  studentClass?: string;
  isActive: boolean;
  createdAt: string;
}

export type ExamQuestionType = 'mcq' | 'msq' | 'sa' | 'tl';
export type ExamDifficulty = 'easy' | 'medium' | 'hard';
export type ExamSourceType = 'bank' | 'json' | 'latex' | 'word' | 'pdf' | 'ai' | 'manual';
export type ExamShowResultsMode = 'immediate' | 'after_deadline' | 'never';
export type ExamStatus = 'draft' | 'published' | 'archived';

export interface ExamQuestion {
  id: string;
  type: ExamQuestionType;
  question: string;
  option_a?: string;
  option_b?: string;
  option_c?: string;
  option_d?: string;
  correct_option?: string;
  explanation?: string;
  difficulty?: ExamDifficulty;
  points?: number;
  source?: string;
  needs_review?: boolean;
  review_notes?: string;
}

export type PublicExamQuestion = Omit<ExamQuestion, 'correct_option' | 'explanation'>;

export interface PublicExamSummary {
  id: string;
  slug: string;
  title: string;
  description?: string;
  grade: string;
  subject: string;
  sourceType: ExamSourceType;
  questionCount: number;
  mcqCount: number;
  msqCount: number;
  saCount: number;
  tlCount: number;
  timeLimitMinutes: number;
  maxAttempts: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  showResultsMode: ExamShowResultsMode;
  showCorrectAnswers: boolean;
  hasPassword: boolean;
  status: ExamStatus;
  isPublic: boolean;
  createdBy?: string | null;
  createdByName?: string;
  viewCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminExamDetail extends PublicExamSummary {
  questions: ExamQuestion[];
  submissionCount?: number;
}

export interface ExamDraft {
  answers: Record<string, string>;
  studentName: string;
  studentEmail: string;
  studentClass: string;
}

export interface SubmissionQuestionGrade {
  questionId: string;
  type: ExamQuestionType;
  userAnswer: string | null;
  isCorrect: boolean | null;
  pointsEarned: number;
  maxPoints: number;
  correctAnswer?: string;
  explanation?: string;
  teacherFeedback?: string;
}

export interface SubmissionResult {
  id: string;
  examId: string;
  hidden: boolean;
  gradingPending: boolean;
  score: number;
  totalPoints: number;
  percentage: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  totalQuestions: number;
  showCorrectAnswers: boolean;
  submittedAt: string;
  results: SubmissionQuestionGrade[];
}

export interface SubmissionAttempt {
  attemptId: string;
  attemptToken: string;
  examId: string;
  title: string;
  grade: string;
  startedAt: number;
  deadlineAt: number | null;
  serverTime: number;
  questions: PublicExamQuestion[];
  submitted: boolean;
  draft?: ExamDraft | null;
  draftRevision: number;
  result?: SubmissionResult | null;
}

export interface AdminSubmissionSummary {
  id: string;
  examId: string;
  examTitle: string;
  examSlug: string;
  userId?: string | null;
  studentName: string;
  studentEmail: string;
  studentClass: string;
  score: number;
  totalPoints: number;
  percentage: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  totalQuestions: number;
  status: 'in_progress' | 'submitted';
  gradingStatus: 'pending' | 'graded';
  attemptNumber: number;
  timeSpentSeconds: number;
  startedAt: number;
  submittedAt?: string | null;
  createdAt: string;
}

export interface AdminSubmissionDetail {
  submission: AdminSubmissionSummary;
  questions: ExamQuestion[];
  answers: Record<string, string>;
  results: SubmissionQuestionGrade[];
}

export interface AdminOverviewStats {
  totalUsers: number;
  totalExams: number;
  publishedExams: number;
  totalSubmissions: number;
  pendingEssays: number;
  totalBankQuestions: number;
  averageScorePercent: number;
}

export interface BankQuestionRecord {
  id: string;
  grade: string;
  chapter: string;
  lesson: string;
  questionType?: string;
  questionTypeId?: number | null;
  type: ExamQuestionType;
  question: string;
  option_a?: string;
  option_b?: string;
  option_c?: string;
  option_d?: string;
  correct_option?: string;
  explanation?: string;
  difficulty: ExamDifficulty;
  isDynamic?: boolean;
  source?: string;
  createdBy?: string | null;
  createdAt: string;
}
