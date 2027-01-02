import type {
  AdminOverviewStats,
  AdminSubmissionSummary,
  AssignmentStatus,
  AssignmentType,
  BankScope,
  CommunityCommentType,
  CommunityContextType,
  CommunityDifficulty,
  CommunityPostType,
  CommunitySortMode,
  ExamDifficulty,
  ExamQuestionType,
  ExamShowResultsMode,
  ExamSourceType,
  ExamStatus,
  LearningEventKind,
  NotificationType,
  StudentAssignmentItem,
  TeacherAssignment,
  UserNotification,
  UserRole,
} from '@toan1/shared';

export interface ExperienceRow {
  id: string;
  slug: string;
  title: string;
  summary: string;
  type: 'explore' | 'game' | 'studio' | 'solver' | 'lesson';
  level: string;
  manifest_json: string;
  status: string;
}

export interface ChallengeRow {
  id: string;
  slug: string;
  title: string;
  prompt_md: string;
  answer_config_json: string | null;
  difficulty: number;
  publish_at: string | null;
  status: string;
}

export interface AttemptInsert {
  id: string;
  challengeId: string;
  anonymousSessionId: string | null;
  answerJson: string;
  isCorrect: 0 | 1;
  score: number;
  durationMs: number | null;
}

export interface FeedbackInsert {
  id: string;
  experienceId: string | null;
  category: string;
  message: string;
  contact: string | null;
}

export interface ProjectRow {
  id: string;
  slug: string | null;
  title: string;
  project_type: string;
  config_json: string;
  visibility: 'private' | 'unlisted' | 'public';
  schema_version: number;
  created_at: string;
}

export interface ProjectInsert {
  id: string;
  anonymousSessionId: string | null;
  slug: string | null;
  title: string;
  projectType: string;
  configJson: string;
  visibility: 'private' | 'unlisted' | 'public';
  schemaVersion: number;
}

export interface UserRow {
  id: string;
  email: string;
  full_name: string;
  password_hash: string;
  role: UserRole;
  student_class: string;
  student_code: string;
  email_verified: number;
  is_active: number;
  created_at: string;
  updated_at: string;
}

export interface UserInsert {
  id: string;
  email: string;
  fullName: string;
  passwordHash: string;
  role: UserRole;
  studentClass: string;
  studentCode: string;
  emailVerified?: number;
}

export interface UserUpdate {
  fullName?: string;
  role?: UserRole;
  studentClass?: string;
  studentCode?: string;
  emailVerified?: number;
  isActive?: number;
  passwordHash?: string;
}

export type AuthTokenPurpose = 'verify_email' | 'reset_password';

export interface AuthTokenRow {
  id: string;
  user_id: string;
  token_hash: string;
  purpose: AuthTokenPurpose;
  expires_at: string;
  used_at: string | null;
  created_at: string;
}

export interface AuthTokenInsert {
  id: string;
  userId: string;
  tokenHash: string;
  purpose: AuthTokenPurpose;
  expiresAt: string;
}

export interface SessionInsert {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
}

export interface SessionWithUser {
  sessionId: string;
  expiresAt: string;
  user: UserRow;
}

export interface ExamRow {
  id: string;
  slug: string;
  title: string;
  description: string;
  grade: string;
  subject: string;
  source_type: ExamSourceType;
  questions_json: string;
  question_count: number;
  mcq_count: number;
  msq_count: number;
  sa_count: number;
  tl_count: number;
  time_limit_minutes: number;
  max_attempts: number;
  shuffle_questions: number;
  shuffle_options: number;
  show_results_mode: ExamShowResultsMode;
  show_correct_answers: number;
  is_official_exam: number;
  open_at: string | null;
  close_at: string | null;
  exam_config_json: string;
  password_hash: string | null;
  status: ExamStatus;
  is_public: number;
  created_by: string | null;
  created_by_name: string;
  view_count: number;
  created_at: string;
  updated_at: string;
}

export type ExamSummaryRow = Omit<ExamRow, 'questions_json'>;

export interface ExamInsert {
  id: string;
  slug: string;
  title: string;
  description: string;
  grade: string;
  subject: string;
  sourceType: ExamSourceType;
  questionsJson: string;
  questionCount: number;
  mcqCount: number;
  msqCount: number;
  saCount: number;
  tlCount: number;
  timeLimitMinutes: number;
  maxAttempts: number;
  shuffleQuestions: number;
  shuffleOptions: number;
  showResultsMode: ExamShowResultsMode;
  showCorrectAnswers: number;
  isOfficialExam: number;
  openAt: string | null;
  closeAt: string | null;
  examConfigJson: string;
  passwordHash: string | null;
  status: ExamStatus;
  isPublic: number;
  createdBy: string | null;
  createdByName: string;
}

export interface ExamUpdate {
  title?: string;
  description?: string;
  grade?: string;
  subject?: string;
  questionsJson?: string;
  questionCount?: number;
  mcqCount?: number;
  msqCount?: number;
  saCount?: number;
  tlCount?: number;
  timeLimitMinutes?: number;
  maxAttempts?: number;
  shuffleQuestions?: number;
  shuffleOptions?: number;
  showResultsMode?: ExamShowResultsMode;
  showCorrectAnswers?: number;
  isOfficialExam?: number;
  openAt?: string | null;
  closeAt?: string | null;
  examConfigJson?: string;
  passwordHash?: string | null;
  status?: ExamStatus;
  isPublic?: number;
}

export interface ExamAttemptRow {
  id: string;
  exam_id: string;
  user_id: string | null;
  attempt_token_hash: string;
  student_name: string;
  student_email: string;
  student_class: string;
  student_code: string;
  tab_switch_count: number;
  snapshot_questions_json: string;
  answers_json: string;
  draft_revision: number;
  started_at: number;
  deadline_at: number | null;
  submitted_at: string | null;
  time_spent_seconds: number;
  status: 'in_progress' | 'submitted';
  grading_status: 'pending' | 'graded';
  score: number;
  total_points: number;
  percentage: number;
  correct_count: number;
  wrong_count: number;
  unanswered_count: number;
  result_details_json: string;
  attempt_number: number;
  created_at: string;
}

export interface ExamAttemptInsert {
  id: string;
  examId: string;
  userId: string | null;
  attemptTokenHash: string;
  studentName: string;
  studentEmail: string;
  studentClass: string;
  studentCode: string;
  snapshotQuestionsJson: string;
  answersJson: string;
  startedAt: number;
  deadlineAt: number | null;
  totalPoints: number;
  attemptNumber: number;
}

export interface ExamAttemptComplete {
  answersJson: string;
  studentName: string;
  studentEmail: string;
  studentClass: string;
  studentCode: string;
  tabSwitchCount?: number;
  submittedAt: string;
  timeSpentSeconds: number;
  gradingStatus: 'pending' | 'graded';
  score: number;
  totalPoints: number;
  percentage: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  resultDetailsJson: string;
}

export interface BankQuestionRow {
  id: string;
  grade: string;
  chapter: string;
  lesson: string;
  question_type?: string;
  question_type_id?: number | null;
  type: ExamQuestionType;
  question: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_option: string;
  explanation: string;
  difficulty: ExamDifficulty;
  is_dynamic?: number;
  source?: string | null;
  is_shared?: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface BankQuestionInsert {
  id?: string;
  grade: string;
  chapter: string;
  lesson: string;
  questionType?: string;
  subjectId?: number;
  chapterId?: number;
  lessonId?: number;
  questionTypeId?: number;
  type: ExamQuestionType;
  question: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: string;
  explanation: string;
  difficulty: ExamDifficulty;
  isDynamic?: boolean;
  source?: string;
  isShared?: boolean;
  createdBy: string | null;
}

export interface ListBankQuestionsOptions {
  grade?: string;
  type?: string;
  scope?: BankScope;
  ownerId?: string;
}

export interface BankQuestionUpdate {
  grade: string;
  chapter: string;
  lesson: string;
  questionType?: string;
  subjectId?: number;
  chapterId?: number;
  lessonId?: number;
  questionTypeId?: number;
  type: ExamQuestionType;
  question: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: string;
  explanation: string;
  difficulty: ExamDifficulty;
  isDynamic?: boolean;
  updatedBy: string | null;
}

export interface TeacherStudentRow {
  roster_id: string;
  teacher_id: string;
  student_id: string;
  class_name: string;
  notes: string;
  created_at: string;
  email: string;
  full_name: string;
  student_class: string;
  student_code: string;
  user_created_at: string;
}

export interface AssignmentInsert {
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
}

export interface NotificationInsert {
  id: string;
  userId: string;
  senderId: string | null;
  senderName: string;
  type: NotificationType;
  title: string;
  message: string;
  linkUrl: string | null;
}

export interface LearningEventRow {
  id: string;
  user_id: string;
  grade: number;
  target: string;
  kind: LearningEventKind;
  score_pct: number | null;
  payload_json: string;
  created_at: string;
}

export interface LearningEventInsert {
  id: string;
  userId: string;
  grade: number;
  target: string;
  kind: LearningEventKind;
  scorePct: number | null;
  payloadJson: string;
  createdAt: string;
}

export interface LearningStreakRow {
  user_id: string;
  stars: number;
  current_streak: number;
  best_streak: number;
  last_active_date: string | null;
  updated_at: string;
}

export interface ExamBankQuestionLink {
  id?: string;
  examId: string;
  questionOrder: number;
  questionUid: string;
  sourceBank: 'd1';
  bankQuestionId: number;
  isDynamic: boolean;
}

export interface QuizBankTypeCountsRow {
  mcq: number;
  msq: number;
  sa: number;
  tl: number;
}

export interface QuizBankSubjectRow {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  grade: number | null;
  display_order: number;
  is_active: number;
  chapter_count: number;
  question_count: number;
}

export interface QuizBankChapterRow {
  id: number;
  subject_id: number;
  name: string;
  slug: string;
  description: string | null;
  display_order: number;
  is_active: number;
  question_count: number;
}

export interface QuizBankLessonRow {
  id: number;
  chapter_id: number;
  name: string;
  slug: string;
  description: string | null;
  display_order: number;
  is_active: number;
  question_count: number;
}

export interface QuizBankQuestionTypeRow {
  id: number;
  lesson_id: number;
  name: string;
  slug: string;
  description: string | null;
  difficulty_level: string;
  display_order: number;
  is_active: number;
  question_count: number;
}

export interface QuizBankHierarchySubjectRow extends QuizBankSubjectRow {
  chapters: Array<
    QuizBankChapterRow & {
      lessons: Array<
        QuizBankLessonRow & {
          question_types: QuizBankQuestionTypeRow[];
        }
      >;
    }
  >;
}

export type TaxonomyNodeLevel = 'subject' | 'chapter' | 'lesson' | 'question_type';

export interface QuizBankQuestionItemRow {
  id: number;
  question_type_id: number;
  type: ExamQuestionType;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_option: string;
  explanation: string | null;
  difficulty: ExamDifficulty;
  is_dynamic: number;
  source: string | null;
  tags: string | null;
  view_count: number;
  use_count: number;
  is_active: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  subject_name: string;
  chapter_name: string;
  lesson_name: string;
  question_type_name: string;
}

export interface QuizBankStatsRow {
  total_questions: number;
  by_type: QuizBankTypeCountsRow;
  by_difficulty: Record<string, number>;
  by_subject: Array<{
    id: number;
    name: string;
    count: number;
    by_type: QuizBankTypeCountsRow;
  }>;
}

export interface QuizBankSourceSummaryRow {
  source: string;
  count: number;
}

export interface QuizBankSearchOptions {
  q?: string;
  source?: string;
  subjectId?: number;
  chapterId?: number;
  lessonId?: number;
  questionTypeId?: number;
  type?: ExamQuestionType;
  difficulty?: ExamDifficulty;
  isDynamic?: boolean;
  page: number;
  perPage: number;
}

export interface QuizBankSearchResult {
  items: QuizBankQuestionItemRow[];
  total: number;
  page: number;
  perPage: number;
  byType: QuizBankTypeCountsRow;
}

export interface LearningStreakUpsert {
  userId: string;
  stars: number;
  currentStreak: number;
  bestStreak: number;
  lastActiveDate: string | null;
  updatedAt: string;
}

export type ArenaRoomStatus = 'waiting' | 'playing' | 'finished';

export interface ArenaSession {
  id: string;
  user_id: string | null;
  grade: string;
  answers_json: string;
  started_ms: number;
  expires_ms: number;
}

export interface ArenaRunRow {
  id: string;
  user_id: string | null;
  nickname: string;
  grade: string;
  format: string;
  mode: string;
  seed: string | null;
  score: number;
  correct_count: number;
  total_count: number;
  best_combo: number;
  duration_seconds: number;
  created_at: string;
}

export interface ArenaRunInsert {
  id: string;
  userId: string | null;
  nickname: string;
  grade: string;
  format: string;
  mode: string;
  seed: string | null;
  score: number;
  correctCount: number;
  totalCount: number;
  bestCombo: number;
  durationSeconds: number;
  createdAt: string;
}

export interface ArenaRoomRow {
  id: string;
  pin_code: string;
  host_user_id: string;
  title: string;
  grade: string;
  format: string;
  questions_json: string;
  status: ArenaRoomStatus;
  current_index: number;
  question_started_at: string | null;
  created_at: string;
  expires_at: string;
}

export interface ArenaRoomInsert {
  id: string;
  pinCode: string;
  hostUserId: string;
  title: string;
  grade: string;
  format: string;
  questionsJson: string;
  status: ArenaRoomStatus;
  currentIndex: number;
  questionStartedAt: string | null;
  createdAt: string;
  expiresAt: string;
}

export interface ArenaRoomPlayerRow {
  id: string;
  room_id: string;
  nickname: string;
  avatar: string;
  score: number;
  combo: number;
  last_answered_idx: number;
  joined_at: string;
}

export interface ArenaRoomPlayerInsert {
  id: string;
  roomId: string;
  nickname: string;
  avatar: string;
  joinedAt: string;
}

export interface CommunityPostRow {
  id: string;
  slug: string;
  post_type: CommunityPostType;
  title: string;
  body_md: string;
  hint_md: string;
  solution_md: string;
  grade: string;
  topic: string;
  difficulty: CommunityDifficulty;
  tags_json: string;
  image_url: string | null;
  context_type: CommunityContextType;
  context_ref: string | null;
  context_title: string | null;
  author_id: string;
  author_name: string;
  author_role: UserRole;
  author_class: string;
  is_pinned: number;
  is_locked: number;
  is_solved: number;
  accepted_comment_id: string | null;
  upvote_count: number;
  comment_count: number;
  view_count: number;
  created_at: string;
  updated_at: string;
}

export interface CommunityPostInsert {
  id: string;
  slug: string;
  postType: CommunityPostType;
  title: string;
  bodyMd: string;
  hintMd: string;
  solutionMd: string;
  grade: string;
  topic: string;
  difficulty: CommunityDifficulty;
  tagsJson: string;
  imageUrl: string | null;
  contextType: CommunityContextType;
  contextRef: string | null;
  contextTitle: string | null;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  authorClass: string;
  isPinned: number;
}

export interface CommunityPostUpdate {
  postType?: CommunityPostType;
  title?: string;
  bodyMd?: string;
  hintMd?: string;
  solutionMd?: string;
  grade?: string;
  topic?: string;
  difficulty?: CommunityDifficulty;
  tagsJson?: string;
  imageUrl?: string | null;
  isPinned?: number;
  isLocked?: number;
}

export interface CommunityPostListOptions {
  postType?: CommunityPostType;
  grade?: string;
  authorRole?: 'staff' | UserRole;
  solved?: boolean;
  tag?: string;
  search?: string;
  contextType?: CommunityContextType;
  contextRef?: string;
  sort?: CommunitySortMode;
  page: number;
  pageSize: number;
  viewerUserId?: string | null;
}

export interface CommunityCommentRow {
  id: string;
  post_id: string;
  parent_id: string | null;
  comment_type: CommunityCommentType;
  body_md: string;
  image_url: string | null;
  is_spoiler: number;
  is_accepted: number;
  author_id: string;
  author_name: string;
  author_role: UserRole;
  author_class: string;
  upvote_count: number;
  created_at: string;
  updated_at: string;
}

export interface CommunityCommentInsert {
  id: string;
  postId: string;
  parentId: string | null;
  commentType: CommunityCommentType;
  bodyMd: string;
  imageUrl: string | null;
  isSpoiler: number;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  authorClass: string;
}

export interface CommunityCommentUpdate {
  commentType?: CommunityCommentType;
  bodyMd?: string;
  imageUrl?: string | null;
  isSpoiler?: number;
}

export type DiscoveryMediaKind = 'video' | 'visual';
export type DiscoveryMediaProvider =
  'youtube-nocookie' | 'r2-mp4' | 'cloudflare-stream' | 'asset-url';

export interface DiscoveryMediaRow {
  slug: string;
  kind: DiscoveryMediaKind;
  grade: number;
  provider: DiscoveryMediaProvider;
  source_id: string;
  poster_url: string;
  captions_url: string;
  updated_by: string | null;
  updated_at: string;
}

export interface DiscoveryMediaUpsert {
  slug: string;
  kind: DiscoveryMediaKind;
  grade: number;
  provider: DiscoveryMediaProvider;
  sourceId: string;
  posterUrl: string;
  captionsUrl: string;
  updatedBy: string | null;
}

export interface SolveHistoryRow {
  id: string;
  user_id: string;
  query: string;
  interpreted_as: string;
  result_value: string;
  result_latex: string;
  topic: string;
  is_favorite: number;
  created_at: string;
  updated_at: string;
}

export interface SolveHistoryUpsert {
  id: string;
  userId: string;
  query: string;
  interpretedAs: string;
  resultValue: string;
  resultLatex: string;
  topic: string;
  isFavorite: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Toan1Repository {
  listPublishedExperiences(typeFilter?: string): Promise<ExperienceRow[]>;
  experienceExists(id: string): Promise<boolean>;
  getTodayChallenge(): Promise<ChallengeRow | null>;
  getChallengeById(id: string): Promise<ChallengeRow | null>;
  insertAttempt(attempt: AttemptInsert): Promise<void>;
  insertFeedback(feedback: FeedbackInsert): Promise<void>;
  insertProject(project: ProjectInsert): Promise<ProjectRow>;
  getShareableProjectById(id: string): Promise<ProjectRow | null>;

  // Auth & Users
  countUsers(): Promise<number>;
  getUserByEmail(email: string): Promise<UserRow | null>;
  getUserById(id: string): Promise<UserRow | null>;
  insertUser(user: UserInsert): Promise<UserRow>;
  listUsers(): Promise<UserRow[]>;
  updateUser(id: string, patch: UserUpdate): Promise<UserRow | null>;
  deleteUser(id: string): Promise<boolean>;

  // Sessions
  insertSession(session: SessionInsert): Promise<void>;
  getSessionWithUserByTokenHash(tokenHash: string): Promise<SessionWithUser | null>;
  deleteSessionByTokenHash(tokenHash: string): Promise<void>;
  deleteSessionsByUserId(userId: string): Promise<void>;

  // Auth tokens (email verification & password reset)
  insertAuthToken(token: AuthTokenInsert): Promise<void>;
  getAuthTokenByHash(tokenHash: string, purpose: AuthTokenPurpose): Promise<AuthTokenRow | null>;
  markAuthTokenUsed(id: string, usedAt: string): Promise<void>;
  invalidateAuthTokensForUser(userId: string, purpose: AuthTokenPurpose): Promise<void>;

  // Exams
  listPublicExams(gradeFilter?: string): Promise<ExamSummaryRow[]>;
  getExamBySlugOrId(slugOrId: string): Promise<ExamRow | null>;
  incrementExamViewCount(id: string): Promise<void>;
  listAdminExams(creatorId?: string): Promise<Array<ExamSummaryRow & { submission_count: number }>>;
  insertExam(exam: ExamInsert): Promise<ExamRow>;
  updateExam(id: string, patch: ExamUpdate): Promise<ExamRow | null>;
  updateExamQuestionsJson(examId: string, questionsJson: string): Promise<void>;
  syncExamBankQuestions(examId: string, links: readonly ExamBankQuestionLink[]): Promise<void>;
  listExamBankQuestions(examId: string): Promise<ExamBankQuestionLink[]>;
  listLinkedExamIdsByBankQuestion(sourceBank: 'd1', bankQuestionId: number): Promise<string[]>;
  deleteExam(id: string): Promise<boolean>;
  examSlugExists(slug: string): Promise<boolean>;

  // Exam attempts & grading
  countSubmittedAttemptsForExam(examId: string): Promise<number>;
  countAttemptsForExamActor(
    examId: string,
    userId: string | null,
    studentEmail: string,
    studentCode?: string,
    studentClass?: string,
  ): Promise<number>;
  insertExamAttempt(attempt: ExamAttemptInsert): Promise<ExamAttemptRow>;
  getExamAttemptById(id: string): Promise<ExamAttemptRow | null>;
  updateExamAttemptDraft(
    id: string,
    answersJson: string,
    studentName: string,
    studentEmail: string,
    studentClass: string,
    studentCode: string,
    tabSwitchCount?: number,
    expectedRevision?: number,
  ): Promise<{ ok: boolean; revision: number }>;
  completeExamAttempt(id: string, completion: ExamAttemptComplete): Promise<void>;
  listAdminSubmissions(
    creatorId?: string,
    examId?: string,
    userId?: string,
  ): Promise<AdminSubmissionSummary[]>;
  updateAttemptEssayGrades(
    id: string,
    score: number,
    totalPoints: number,
    percentage: number,
    correctCount: number,
    wrongCount: number,
    unansweredCount: number,
    gradingStatus: 'pending' | 'graded',
    resultDetailsJson: string,
  ): Promise<ExamAttemptRow | null>;
  deleteExamAttempt(id: string): Promise<boolean>;

  // Custom Question Bank & Overview
  listBankQuestions(options?: ListBankQuestionsOptions): Promise<BankQuestionRow[]>;
  getBankQuestionById(id: string): Promise<BankQuestionRow | null>;
  insertBankQuestions(items: readonly BankQuestionInsert[]): Promise<BankQuestionRow[]>;
  updateBankQuestion(id: string, patch: BankQuestionUpdate): Promise<BankQuestionRow | null>;
  deleteBankQuestion(id: string): Promise<boolean>;
  getAdminOverviewStats(creatorId?: string): Promise<AdminOverviewStats>;

  // Public/Shared D1 Quiz Bank (normalized 4-level hierarchy)
  listQuizBankSubjects(): Promise<QuizBankSubjectRow[]>;
  listQuizBankChapters(subjectId: number): Promise<QuizBankChapterRow[]>;
  listQuizBankLessons(chapterId: number): Promise<QuizBankLessonRow[]>;
  listQuizBankQuestionTypes(lessonId: number): Promise<QuizBankQuestionTypeRow[]>;
  getQuizBankHierarchy(): Promise<QuizBankHierarchySubjectRow[]>;
  getQuizBankStats(): Promise<QuizBankStatsRow>;
  listQuizBankSources(): Promise<QuizBankSourceSummaryRow[]>;
  searchQuizBankQuestions(options: QuizBankSearchOptions): Promise<QuizBankSearchResult>;
  getQuizBankQuestionById(id: number): Promise<QuizBankQuestionItemRow | null>;
  getRandomQuizBankQuestions(options: {
    questionTypeIds?: number[];
    difficulty?: ExamDifficulty;
    count: number;
  }): Promise<QuizBankQuestionItemRow[]>;
  renameQuizBankNode(
    level: TaxonomyNodeLevel,
    id: number,
    name: string,
  ): Promise<{ id: number; name: string; slug: string } | null>;
  reorderQuizBankNodes(
    level: Exclude<TaxonomyNodeLevel, 'subject'>,
    parentId: number,
    orderedIds: readonly number[],
  ): Promise<boolean>;
  moveQuizBankNode(
    level: Exclude<TaxonomyNodeLevel, 'subject'>,
    id: number,
    targetParentId: number,
  ): Promise<boolean>;
  mergeQuizBankNodes(
    level: TaxonomyNodeLevel,
    sourceId: number,
    targetId: number,
  ): Promise<{ movedQuestions: number } | null>;

  // LMS Roster, Assignments & Notifications
  listTeacherRosterStudents(teacherId: string): Promise<TeacherStudentRow[]>;
  upsertTeacherStudent(input: {
    id: string;
    teacherId: string;
    studentId: string;
    className: string;
    notes: string;
  }): Promise<void>;
  deleteTeacherStudent(teacherId: string, studentId: string): Promise<boolean>;
  insertAssignmentWithRecipients(
    assignment: AssignmentInsert,
    recipients: Array<{ id: string; studentId: string }>,
  ): Promise<TeacherAssignment>;
  listTeacherAssignments(teacherId?: string): Promise<TeacherAssignment[]>;
  deleteAssignment(id: string, teacherId?: string): Promise<boolean>;
  listStudentAssignments(studentId: string): Promise<StudentAssignmentItem[]>;
  updateStudentAssignmentStatus(
    assignmentId: string,
    studentId: string,
    status: AssignmentStatus,
  ): Promise<boolean>;
  insertNotifications(items: readonly NotificationInsert[]): Promise<UserNotification[]>;
  listUserNotifications(
    userId: string,
    limit?: number,
  ): Promise<{ items: UserNotification[]; unreadCount: number }>;
  markNotificationRead(id: string, userId: string): Promise<boolean>;
  markAllNotificationsRead(userId: string): Promise<number>;

  // Learning Progress & Streaks (/hoc-toan/)
  listLearningPage(
    userId: string,
    afterId: string | null,
    limit: number,
  ): Promise<LearningEventRow[]>;
  learningActivity(userId: string): Promise<{ dates: string[]; stars: number }>;
  listLearningEvents(userId: string, grade?: number): Promise<LearningEventRow[]>;
  upsertLearningEvents(items: readonly LearningEventInsert[]): Promise<{ inserted: number }>;
  getLearningStreak(userId: string): Promise<LearningStreakRow | null>;
  upsertLearningStreak(streak: LearningStreakUpsert): Promise<LearningStreakRow>;

  // Arena Game Show (/dau-truong-toan/)
  startArenaSession(session: ArenaSession): Promise<void>;
  getArenaSession(id: string): Promise<ArenaSession | null>;
  insertArenaRun(run: ArenaRunInsert): Promise<ArenaRunRow | null>;
  listArenaLeaderboard(grade: string, format: string, limit?: number): Promise<ArenaRunRow[]>;
  createArenaRoom(room: ArenaRoomInsert): Promise<ArenaRoomRow>;
  getArenaRoomByPin(pinCode: string): Promise<ArenaRoomRow | null>;
  updateArenaRoomState(
    pinCode: string,
    patch: { status?: ArenaRoomStatus; currentIndex?: number; questionStartedAt?: string | null },
  ): Promise<ArenaRoomRow | null>;
  insertArenaRoomPlayer(player: ArenaRoomPlayerInsert): Promise<ArenaRoomPlayerRow>;
  listArenaRoomPlayers(roomId: string): Promise<ArenaRoomPlayerRow[]>;
  getArenaRoomPlayerById(playerId: string): Promise<ArenaRoomPlayerRow | null>;
  recordArenaPlayerAnswer(
    playerId: string,
    questionIdx: number,
    pointsDelta: number,
    isCorrect: boolean,
  ): Promise<{ ok: boolean; player: ArenaRoomPlayerRow | null }>;

  // Community Hub (/thao-luan/)
  listCommunityPosts(options: CommunityPostListOptions): Promise<{
    rows: CommunityPostRow[];
    total: number;
    upvotedPostIds: string[];
  }>;
  getCommunityPostBySlugOrId(
    slugOrId: string,
    viewerUserId?: string | null,
  ): Promise<{ row: CommunityPostRow; viewerUpvoted: boolean } | null>;
  incrementCommunityPostViewCount(id: string): Promise<void>;
  insertCommunityPost(post: CommunityPostInsert): Promise<CommunityPostRow>;
  updateCommunityPost(id: string, patch: CommunityPostUpdate): Promise<CommunityPostRow | null>;
  deleteCommunityPost(id: string): Promise<boolean>;
  toggleCommunityPostVote(
    postId: string,
    userId: string,
  ): Promise<{ upvoted: boolean; upvoteCount: number } | null>;
  listCommunityComments(
    postId: string,
    viewerUserId?: string | null,
  ): Promise<{ rows: CommunityCommentRow[]; upvotedCommentIds: string[] }>;
  getCommunityCommentById(id: string): Promise<CommunityCommentRow | null>;
  insertCommunityComment(comment: CommunityCommentInsert): Promise<CommunityCommentRow>;
  updateCommunityComment(
    id: string,
    patch: CommunityCommentUpdate,
  ): Promise<CommunityCommentRow | null>;
  deleteCommunityComment(id: string): Promise<{ deleted: boolean; postId: string | null }>;
  toggleCommunityCommentVote(
    commentId: string,
    userId: string,
  ): Promise<{ upvoted: boolean; upvoteCount: number } | null>;
  setCommunityAcceptedComment(
    postId: string,
    commentId: string | null,
  ): Promise<{ post: CommunityPostRow | null; comment: CommunityCommentRow | null }>;

  // Discovery Media Overrides (/kham-pha/)
  listDiscoveryMedia(grade?: number): Promise<DiscoveryMediaRow[]>;
  upsertDiscoveryMedia(item: DiscoveryMediaUpsert): Promise<DiscoveryMediaRow>;
  deleteDiscoveryMedia(slug: string): Promise<boolean>;

  // Solve History & Favorites (/giai-toan/)
  listSolveHistory(
    userId: string,
    options?: { favoritesOnly?: boolean; limit?: number },
  ): Promise<SolveHistoryRow[]>;
  upsertSolveHistory(item: SolveHistoryUpsert): Promise<SolveHistoryRow>;
  toggleSolveHistoryFavorite(
    id: string,
    userId: string,
    isFavorite: boolean,
  ): Promise<SolveHistoryRow | null>;
  deleteSolveHistoryItem(id: string, userId: string): Promise<boolean>;
}
