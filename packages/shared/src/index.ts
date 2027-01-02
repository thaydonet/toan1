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
  studentCode?: string;
  emailVerified?: boolean;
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
  source_bank?: 'd1';
  bank_question_id?: number;
  is_dynamic?: boolean;
  needs_review?: boolean;
  review_notes?: string;
  grade?: string;
  chapter?: string;
  lesson?: string;
  dang_toan?: string;
}

export type PublicExamQuestion = Omit<ExamQuestion, 'correct_option' | 'explanation'>;

export interface ExamScoringConfig {
  mcqPoints: number;
  saPoints: number;
  maxScore: number;
}

export interface ExamRandomPickConfig {
  mcq?: number | null;
  msq?: number | null;
  sa?: number | null;
  tl?: number | null;
}

export interface ExamConfig {
  scoring?: ExamScoringConfig;
  randomPick?: ExamRandomPickConfig;
}

export interface PracticeQuestionMeta {
  id: string;
  sourceIndex: number;
  optionOrder?: readonly ('A' | 'B' | 'C' | 'D')[];
  dynamicSeed?: number;
}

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
  isOfficialExam: boolean;
  openAt?: string | null;
  closeAt?: string | null;
  examConfig?: ExamConfig;
  hasPassword: boolean;
  status: ExamStatus;
  isPublic: boolean;
  createdBy?: string | null;
  createdByName?: string;
  viewCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminExamSummary extends PublicExamSummary {
  submissionCount?: number;
}

export interface AdminExamDetail extends AdminExamSummary {
  questions: ExamQuestion[];
}

export interface ExamDraft {
  answers: Record<string, string>;
  studentName: string;
  studentEmail: string;
  studentClass: string;
  studentCode: string;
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
  practiceMode?: boolean;
  timeSpentSeconds?: number;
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
  practiceMode?: boolean;
  practiceMeta?: PracticeQuestionMeta[];
  tabSwitchCount?: number;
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
  studentCode: string;
  tabSwitchCount?: number;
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

export type BankScope = 'd1' | 'teacher';

export interface ExamBankImportSummary {
  scope: BankScope;
  insertedCount: number;
  grade: string;
  chapter?: string;
  lesson?: string;
  questionType?: string;
}

export interface BankQuestionSyncSummary {
  linkedExamCount: number;
  syncedExamCount: number;
  skippedSubmittedCount: number;
}

export const TEACHER_PRIVATE_BANK_SOURCE = 'teacher_private';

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
  bankScope?: BankScope;
  createdBy?: string | null;
  createdAt: string;
}

export type AssignmentType = 'lesson' | 'exam' | 'homework';
export type AssignmentStatus = 'assigned' | 'in_progress' | 'completed';
export type NotificationType = 'assignment' | 'exam' | 'announcement';

export interface TeacherStudentRecord {
  id: string;
  rosterId: string | null;
  email: string;
  fullName: string;
  studentClass: string;
  studentCode: string;
  notes: string;
  source: 'roster' | 'exam' | 'both';
  attempts: number;
  avgPercentage: number;
  bestPercentage: number;
  lastSubmittedAt: string | null;
  createdAt: string;
}

export interface AssignmentRecipientSummary {
  studentId: string;
  studentName: string;
  studentEmail: string;
  studentClass: string;
  studentCode: string;
  status: AssignmentStatus;
  completedAt: string | null;
  examAttemptCount: number;
  examBestPercentage: number | null;
}

export interface TeacherAssignment {
  id: string;
  teacherId: string;
  teacherName: string;
  assignmentType: AssignmentType;
  title: string;
  description: string;
  examId: string | null;
  examSlug: string | null;
  lessonUrl: string | null;
  targetClass: string;
  dueAt: string | null;
  createdAt: string;
  recipients: AssignmentRecipientSummary[];
}

export interface StudentAssignmentItem {
  id: string;
  recipientId: string;
  teacherId: string;
  teacherName: string;
  assignmentType: AssignmentType;
  title: string;
  description: string;
  examId: string | null;
  examSlug: string | null;
  lessonUrl: string | null;
  targetClass: string;
  dueAt: string | null;
  status: AssignmentStatus;
  completedAt: string | null;
  createdAt: string;
  examAttemptId: string | null;
  examBestScore: number | null;
  examTotalPoints: number | null;
  examBestPercentage: number | null;
}

export interface UserNotification {
  id: string;
  userId: string;
  senderId: string | null;
  senderName: string;
  type: NotificationType;
  title: string;
  message: string;
  linkUrl: string | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

export interface StudentSubmissionReviewResponse {
  hidden: boolean;
  showCorrectAnswers: boolean;
  submission: AdminSubmissionSummary;
  detail?: AdminSubmissionDetail;
}

export type LearningEventKind = 'read' | 'practice' | 'check';

export interface SyncedLearningEvent {
  id: string;
  grade: number;
  target: string;
  kind: LearningEventKind;
  scorePct?: number | null;
  createdAt: string;
  questionIds?: string[];
  answers?: Record<string, unknown>;
}

export interface LearningStreakSummary {
  stars: number;
  currentStreak: number;
  bestStreak: number;
  lastActiveDate: string | null;
  updatedAt: string;
}

export interface LearningProgressGradeSummary {
  events: number;
  reads: number;
  passedChecks: number;
}

export interface LearningProgressSummary {
  totalEvents: number;
  readCount: number;
  practiceCount: number;
  checkCount: number;
  passedChecks: number;
  byGrade: Record<number, LearningProgressGradeSummary>;
}

export interface LearningProgressResponse {
  events: SyncedLearningEvent[];
  streak: LearningStreakSummary;
  summary: LearningProgressSummary;
}

export interface LearningSyncPage {
  syncedCount: number;
  events: SyncedLearningEvent[];
  cursor: string | null;
  hasMore: boolean;
  streak: LearningStreakSummary;
}

export interface LearningProgressSyncResponse extends LearningProgressResponse {
  syncedCount: number;
  totalEvents: number;
}

export type CommunityPostType = 'exercise' | 'question' | 'discussion' | 'article';
export type CommunityDifficulty = 'easy' | 'medium' | 'hard';
export type CommunityContextType = 'general' | 'lesson' | 'exam';
export type CommunityCommentType = 'comment' | 'solution';
export type CommunitySortMode = 'newest' | 'top' | 'discussed';

export interface CommunityPostSummary {
  id: string;
  slug: string;
  postType: CommunityPostType;
  title: string;
  bodyExcerpt: string;
  grade: string;
  topic: string;
  difficulty: CommunityDifficulty;
  tags: string[];
  hasImage: boolean;
  hasHint: boolean;
  hasSolution: boolean;
  contextType: CommunityContextType;
  contextRef: string | null;
  contextTitle: string | null;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  authorClass: string;
  isPinned: boolean;
  isLocked: boolean;
  isSolved: boolean;
  acceptedCommentId: string | null;
  upvoteCount: number;
  commentCount: number;
  viewCount: number;
  viewerUpvoted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CommunityPostDetail extends CommunityPostSummary {
  bodyMd: string;
  hintMd: string;
  solutionMd: string;
  imageUrl: string | null;
}

export interface CommunityCommentItem {
  id: string;
  postId: string;
  parentId: string | null;
  commentType: CommunityCommentType;
  bodyMd: string;
  imageUrl: string | null;
  isSpoiler: boolean;
  isAccepted: boolean;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  authorClass: string;
  upvoteCount: number;
  viewerUpvoted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CommunityListResponse {
  items: CommunityPostSummary[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export interface CommunityPostDetailResponse {
  post: CommunityPostDetail;
  comments: CommunityCommentItem[];
}

export * from './dynamic-question-engine.js';
