import {
  TEACHER_PRIVATE_BANK_SOURCE,
  type AdminOverviewStats,
  type AdminSubmissionSummary,
  type AssignmentRecipientSummary,
  type AssignmentStatus,
  type AssignmentType,
  type ExamDifficulty,
  type StudentAssignmentItem,
  type TeacherAssignment,
  type UserNotification,
} from '@toan1/shared';
import type {
  ArenaRoomInsert,
  ArenaRoomPlayerInsert,
  ArenaRoomPlayerRow,
  ArenaRoomRow,
  ArenaRoomStatus,
  ArenaRunInsert,
  ArenaSession,
  ArenaRunRow,
  AssignmentInsert,
  AttemptInsert,
  AuthTokenInsert,
  AuthTokenPurpose,
  AuthTokenRow,
  BankQuestionInsert,
  BankQuestionRow,
  BankQuestionUpdate,
  ChallengeRow,
  CommunityCommentInsert,
  CommunityCommentRow,
  CommunityCommentUpdate,
  CommunityPostInsert,
  CommunityPostListOptions,
  CommunityPostRow,
  CommunityPostUpdate,
  DiscoveryMediaRow,
  DiscoveryMediaUpsert,
  SolveHistoryRow,
  SolveHistoryUpsert,
  ExamAttemptComplete,
  ExamAttemptInsert,
  ExamAttemptRow,
  ExamBankQuestionLink,
  ExamInsert,
  ExamRow,
  ExamUpdate,
  ExperienceRow,
  FeedbackInsert,
  LearningEventInsert,
  LearningEventRow,
  LearningStreakRow,
  LearningStreakUpsert,
  ListBankQuestionsOptions,
  NotificationInsert,
  ProjectInsert,
  ProjectRow,
  QuizBankChapterRow,
  QuizBankHierarchySubjectRow,
  QuizBankLessonRow,
  QuizBankQuestionItemRow,
  QuizBankQuestionTypeRow,
  QuizBankSearchOptions,
  QuizBankSearchResult,
  QuizBankSourceSummaryRow,
  QuizBankStatsRow,
  QuizBankSubjectRow,
  QuizBankTypeCountsRow,
  TaxonomyNodeLevel,
  SessionInsert,
  SessionWithUser,
  TeacherStudentRow,
  Toan1Repository,
  UserInsert,
  UserRow,
  UserUpdate,
} from './types.js';

const DEFAULT_EXPERIENCES: ExperienceRow[] = [
  {
    id: 'function-explorer',
    slug: 'function-explorer',
    title: 'Function Explorer',
    summary: 'Khám phá đồ thị hàm số với tham số a, b, c.',
    type: 'explore',
    level: 'school',
    manifest_json: '{"id":"function-explorer","slug":"function-explorer","type":"explore"}',
    status: 'published',
  },
  {
    id: 'logic-puzzle',
    slug: 'logic-puzzle',
    title: 'Logic Puzzle',
    summary: '5 câu đố suy luận logic tăng dần độ khó.',
    type: 'game',
    level: 'beginner',
    manifest_json: '{"id":"logic-puzzle","slug":"logic-puzzle","type":"game"}',
    status: 'published',
  },
];

const DEFAULT_CHALLENGES: ChallengeRow[] = [
  {
    id: 'daily-derivative-sin',
    slug: 'daily-derivative-sin',
    title: 'Đạo hàm & Tiếp tuyến tại x = 0',
    prompt_md: 'Với hàm số f(x) = 2·sin(x), hệ số góc của tiếp tuyến tại x = 0 là bao nhiêu?',
    answer_config_json: JSON.stringify({
      topic: 'Đạo hàm & Tiếp tuyến',
      options: ['0', '1', '2', '-2'],
      correctIndex: 2,
      hint: 'Đạo hàm của sin(x) là cos(x), và cos(0) = 1.',
      explanation: "Vì f'(x) = 2·cos(x), tại x = 0 ta có f'(0) = 2.",
    }),
    difficulty: 2,
    publish_at: '2026-12-01T00:00:00Z',
    status: 'published',
  },
];

export interface MemoryRepository extends Toan1Repository {
  readonly attempts: AttemptInsert[];
  readonly feedbacks: FeedbackInsert[];
}

export function createMemoryRepository(
  seedExperiences: readonly ExperienceRow[] = DEFAULT_EXPERIENCES,
  seedChallenges: readonly ChallengeRow[] = DEFAULT_CHALLENGES,
): MemoryRepository {
  const experiences = [...seedExperiences];
  const discoveryMedia = new Map<string, DiscoveryMediaRow>();
  const solveHistory = new Map<string, SolveHistoryRow>();
  const challenges = [...seedChallenges];
  const attempts: AttemptInsert[] = [];
  const feedbacks: FeedbackInsert[] = [];
  const projects = new Map<string, ProjectRow>();
  const users = new Map<string, UserRow>();
  const sessions = new Map<string, SessionInsert>();
  const authTokens = new Map<string, AuthTokenRow>();
  const exams = new Map<string, ExamRow>();
  const examBankQuestions = new Map<string, ExamBankQuestionLink[]>();
  const examAttempts = new Map<string, ExamAttemptRow>();
  const bankQuestions = new Map<string, BankQuestionRow>();
  let nextBankQuestionId = 1;
  const memDisplayOrders = new Map<string, number>();
  const memNodeIds = new Map<string, number>();
  let nextMemSubId = 1;
  let nextMemChapId = 1;
  let nextMemLesId = 1;
  let nextMemQtId = 10000;

  function getOrCreateMemId(key: string, alloc: () => number): number {
    const existing = memNodeIds.get(key);
    if (existing !== undefined) return existing;
    const id = alloc();
    memNodeIds.set(key, id);
    return id;
  }

  function toSlug(text: string, fallback: string): string {
    return (
      text
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'd')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 80) || fallback
    );
  }

  function isSharedBankRow(q: BankQuestionRow): boolean {
    if (q.is_shared === 0) return false;
    if (q.source === TEACHER_PRIVATE_BANK_SOURCE) return false;
    if (q.created_by) {
      const author = users.get(q.created_by);
      if (author?.role === 'teacher') return false;
    }
    return true;
  }

  function buildMemQuizBankHierarchy(): QuizBankHierarchySubjectRow[] {
    const subMap = new Map<string, QuizBankHierarchySubjectRow>();
    const chapMap = new Map<string, QuizBankHierarchySubjectRow['chapters'][number]>();
    const lesMap = new Map<
      string,
      QuizBankHierarchySubjectRow['chapters'][number]['lessons'][number]
    >();
    const qtMap = new Map<string, QuizBankQuestionTypeRow>();
    const claimedQtIds = new Map<number, string>();

    for (const q of bankQuestions.values()) {
      if (!isSharedBankRow(q)) continue;
      const sName = q.grade.trim() || 'Khác';
      const cName = q.chapter.trim() || 'Chung';
      const lName = q.lesson.trim() || 'Chung';
      const qtName = (q.question_type ?? '').trim() || 'Mặc định';

      const sKey = toSlug(sName, 'khac');
      let subj = subMap.get(sKey);
      if (!subj) {
        const gradeMatch = /\b(1[0-2]|[1-9])\b/.exec(sName);
        const sId = getOrCreateMemId(`s:${sKey}`, () => nextMemSubId++);
        subj = {
          id: sId,
          name: sName,
          slug: sKey,
          description: null,
          grade: gradeMatch?.[1] ? Number(gradeMatch[1]) : null,
          display_order: memDisplayOrders.get(`subject:${sId}`) ?? 0,
          is_active: 1,
          chapter_count: 0,
          question_count: 0,
          chapters: [],
        };
        subMap.set(sKey, subj);
      }

      const cSlug = toSlug(cName, 'chung');
      const cKey = `${sKey}|${cSlug}`;
      let chap = chapMap.get(cKey);
      if (!chap) {
        const cId = getOrCreateMemId(`c:${cKey}`, () => nextMemChapId++);
        chap = {
          id: cId,
          subject_id: subj.id,
          name: cName,
          slug: cSlug,
          description: null,
          display_order: memDisplayOrders.get(`chapter:${cId}`) ?? 0,
          is_active: 1,
          question_count: 0,
          lessons: [],
        };
        chapMap.set(cKey, chap);
        subj.chapters.push(chap);
        subj.chapter_count = subj.chapters.length;
      }

      const lSlug = toSlug(lName, 'chung');
      const lKey = `${cKey}|${lSlug}`;
      let les = lesMap.get(lKey);
      if (!les) {
        const lId = getOrCreateMemId(`l:${lKey}`, () => nextMemLesId++);
        les = {
          id: lId,
          chapter_id: chap.id,
          name: lName,
          slug: lSlug,
          description: null,
          display_order: memDisplayOrders.get(`lesson:${lId}`) ?? 0,
          is_active: 1,
          question_count: 0,
          question_types: [],
        };
        lesMap.set(lKey, les);
        chap.lessons.push(les);
      }

      const qtSlug = toSlug(qtName, 'mac-dinh');
      const qtKey = `${lKey}|${qtSlug}`;
      let qt = qtMap.get(qtKey);
      if (!qt) {
        let qtId = memNodeIds.get(`qt:${qtKey}`);
        if (qtId === undefined) {
          const preferred = q.question_type_id && q.question_type_id > 0 ? q.question_type_id : 0;
          const existingClaim = preferred > 0 ? claimedQtIds.get(preferred) : undefined;
          const usedValues = new Set(memNodeIds.values());
          if (preferred > 0 && !existingClaim && !usedValues.has(preferred)) {
            qtId = preferred;
          } else {
            qtId = nextMemQtId++;
          }
          memNodeIds.set(`qt:${qtKey}`, qtId);
        }
        claimedQtIds.set(qtId, qtKey);
        qt = {
          id: qtId,
          lesson_id: les.id,
          name: qtName,
          slug: qtSlug,
          description: null,
          difficulty_level: 'medium',
          display_order: memDisplayOrders.get(`question_type:${qtId}`) ?? 0,
          is_active: 1,
          question_count: 0,
        };
        qtMap.set(qtKey, qt);
        les.question_types.push(qt);
      }

      qt.question_count += 1;
      les.question_count += 1;
      chap.question_count += 1;
      subj.question_count += 1;
    }

    const sortByOrder = <T extends { display_order: number; id: number }>(arr: T[]) =>
      arr.sort((a, b) => a.display_order - b.display_order || a.id - b.id);

    const result = [...subMap.values()];
    for (const s of result) {
      for (const c of s.chapters) {
        for (const l of c.lessons) {
          sortByOrder(l.question_types);
        }
        sortByOrder(c.lessons);
      }
      sortByOrder(s.chapters);
    }
    return sortByOrder(result);
  }

  function getSharedQuizBankItems(): QuizBankQuestionItemRow[] {
    const items: QuizBankQuestionItemRow[] = [];
    for (const q of bankQuestions.values()) {
      if (!isSharedBankRow(q)) continue;
      const numId = Number.parseInt(q.id, 10);
      if (!Number.isInteger(numId) || numId <= 0) continue;
      items.push({
        id: numId,
        question_type_id: q.question_type_id ?? 1,
        type: q.type,
        question_text: q.question,
        option_a: q.option_a,
        option_b: q.option_b,
        option_c: q.option_c,
        option_d: q.option_d,
        correct_option: q.correct_option,
        explanation: q.explanation || null,
        difficulty: q.difficulty,
        is_dynamic: q.is_dynamic ?? 0,
        source: q.source ?? null,
        tags: null,
        view_count: 0,
        use_count: 0,
        is_active: 1,
        created_by: q.created_by,
        created_at: q.created_at,
        updated_at: q.updated_at,
        subject_name: q.grade.trim() || 'Khác',
        chapter_name: q.chapter.trim() || 'Chung',
        lesson_name: q.lesson.trim() || 'Chung',
        question_type_name: (q.question_type ?? '').trim() || 'Mặc định',
      });
    }
    return items;
  }
  const teacherStudents = new Map<
    string,
    {
      id: string;
      teacherId: string;
      studentId: string;
      className: string;
      notes: string;
      createdAt: string;
    }
  >();
  const assignments = new Map<string, AssignmentInsert & { createdAt: string }>();
  const assignmentRecipients = new Map<
    string,
    {
      id: string;
      assignmentId: string;
      studentId: string;
      status: AssignmentStatus;
      completedAt: string | null;
      createdAt: string;
    }
  >();
  const notifications = new Map<string, UserNotification>();
  const learningEvents = new Map<string, LearningEventRow>();
  const learningStreaks = new Map<string, LearningStreakRow>();
  const arenaSessions = new Map<string, ArenaSession>();
  const arenaRuns: ArenaRunRow[] = [];
  const arenaRooms = new Map<string, ArenaRoomRow>();
  const arenaRoomPlayers = new Map<string, ArenaRoomPlayerRow>();
  const communityPosts = new Map<string, CommunityPostRow>();
  const communityComments = new Map<string, CommunityCommentRow>();
  const communityPostVotes = new Set<string>();
  const communityCommentVotes = new Set<string>();

  const postVoteKey = (postId: string, userId: string) => `${postId}::${userId}`;
  const commentVoteKey = (commentId: string, userId: string) => `${commentId}::${userId}`;

  return {
    attempts,
    feedbacks,

    async listPublishedExperiences(typeFilter?: string) {
      return experiences.filter(
        (exp) => exp.status === 'published' && (!typeFilter || exp.type === typeFilter),
      );
    },

    async experienceExists(id: string) {
      return experiences.some((exp) => exp.id === id);
    },

    async getTodayChallenge() {
      return challenges.find((c) => c.status === 'published') ?? null;
    },

    async getChallengeById(id: string) {
      return challenges.find((c) => c.id === id && c.status === 'published') ?? null;
    },

    async insertAttempt(attempt: AttemptInsert) {
      attempts.push(attempt);
    },

    async insertFeedback(feedback: FeedbackInsert) {
      feedbacks.push(feedback);
    },

    async insertProject(project: ProjectInsert) {
      const row: ProjectRow = {
        id: project.id,
        slug: project.slug,
        title: project.title,
        project_type: project.projectType,
        config_json: project.configJson,
        visibility: project.visibility,
        schema_version: project.schemaVersion,
        created_at: new Date().toISOString(),
      };
      projects.set(project.id, row);
      return row;
    },

    async getShareableProjectById(id: string) {
      const row = projects.get(id);
      if (!row || row.visibility === 'private') return null;
      return row;
    },

    async countUsers() {
      return users.size;
    },

    async getUserByEmail(email: string) {
      const needle = email.trim().toLowerCase();
      for (const user of users.values()) {
        if (user.email.toLowerCase() === needle) return user;
      }
      return null;
    },

    async getUserById(id: string) {
      return users.get(id) ?? null;
    },

    async insertUser(user: UserInsert) {
      const now = new Date().toISOString();
      const row: UserRow = {
        id: user.id,
        email: user.email.trim().toLowerCase(),
        full_name: user.fullName,
        password_hash: user.passwordHash,
        role: user.role,
        student_class: user.studentClass,
        student_code: user.studentCode,
        email_verified: user.emailVerified ?? 1,
        is_active: 1,
        created_at: now,
        updated_at: now,
      };
      users.set(row.id, row);
      return row;
    },

    async listUsers() {
      return [...users.values()].sort((a, b) => b.created_at.localeCompare(a.created_at));
    },

    async updateUser(id: string, patch: UserUpdate) {
      const existing = users.get(id);
      if (!existing) return null;
      const updated: UserRow = {
        ...existing,
        full_name: patch.fullName ?? existing.full_name,
        role: patch.role ?? existing.role,
        student_class: patch.studentClass ?? existing.student_class,
        student_code: patch.studentCode ?? existing.student_code,
        email_verified: patch.emailVerified ?? existing.email_verified,
        is_active: patch.isActive ?? existing.is_active,
        password_hash: patch.passwordHash ?? existing.password_hash,
        updated_at: new Date().toISOString(),
      };
      users.set(id, updated);
      return updated;
    },

    async deleteUser(id: string) {
      const existed = users.delete(id);
      if (existed) {
        for (const [tokenHash, session] of sessions.entries()) {
          if (session.userId === id) sessions.delete(tokenHash);
        }
      }
      return existed;
    },

    async insertSession(session: SessionInsert) {
      sessions.set(session.tokenHash, session);
    },

    async getSessionWithUserByTokenHash(tokenHash: string): Promise<SessionWithUser | null> {
      const session = sessions.get(tokenHash);
      if (!session) return null;
      const user = users.get(session.userId);
      if (!user) return null;
      return { sessionId: session.id, expiresAt: session.expiresAt, user };
    },

    async deleteSessionByTokenHash(tokenHash: string) {
      sessions.delete(tokenHash);
    },

    async deleteSessionsByUserId(userId: string) {
      for (const [tokenHash, session] of sessions.entries()) {
        if (session.userId === userId) sessions.delete(tokenHash);
      }
    },

    async insertAuthToken(token: AuthTokenInsert) {
      authTokens.set(token.tokenHash, {
        id: token.id,
        user_id: token.userId,
        token_hash: token.tokenHash,
        purpose: token.purpose,
        expires_at: token.expiresAt,
        used_at: null,
        created_at: new Date().toISOString(),
      });
    },

    async getAuthTokenByHash(tokenHash: string, purpose: AuthTokenPurpose) {
      const row = authTokens.get(tokenHash);
      if (!row || row.purpose !== purpose) return null;
      return row;
    },

    async markAuthTokenUsed(id: string, usedAt: string) {
      for (const [hash, row] of authTokens.entries()) {
        if (row.id === id) {
          authTokens.set(hash, { ...row, used_at: usedAt });
          break;
        }
      }
    },

    async invalidateAuthTokensForUser(userId: string, purpose: AuthTokenPurpose) {
      const now = new Date().toISOString();
      for (const [hash, row] of authTokens.entries()) {
        if (row.user_id === userId && row.purpose === purpose && row.used_at === null) {
          authTokens.set(hash, { ...row, used_at: now });
        }
      }
    },

    async listPublicExams(gradeFilter?: string) {
      return [...exams.values()]
        .filter(
          (exam) =>
            exam.status === 'published' &&
            exam.is_public === 1 &&
            (!gradeFilter || gradeFilter === 'all' || exam.grade === gradeFilter),
        )
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map(({ questions_json: _q, ...summary }) => {
          let attemptCount = 0;
          for (const attempt of examAttempts.values()) {
            if (attempt.exam_id === summary.id) {
              attemptCount += 1;
            }
          }
          return { ...summary, view_count: summary.view_count + attemptCount };
        });
    },

    async getExamBySlugOrId(slugOrId: string) {
      const byId = exams.get(slugOrId);
      if (byId) return byId;
      for (const exam of exams.values()) {
        if (exam.slug === slugOrId) return exam;
      }
      return null;
    },

    async incrementExamViewCount(id: string) {
      const exam = exams.get(id);
      if (exam) {
        exams.set(id, { ...exam, view_count: exam.view_count + 1 });
      }
    },

    async listAdminExams(creatorId?: string) {
      const rows = [...exams.values()].filter((e) => !creatorId || e.created_by === creatorId);
      return rows
        .map((exam) => {
          let submissionCount = 0;
          for (const attempt of examAttempts.values()) {
            if (attempt.exam_id === exam.id && attempt.status === 'submitted') {
              submissionCount += 1;
            }
          }
          const { questions_json: _q, ...summary } = exam;
          return { ...summary, submission_count: submissionCount };
        })
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
    },

    async insertExam(exam: ExamInsert) {
      const now = new Date().toISOString();
      const row: ExamRow = {
        id: exam.id,
        slug: exam.slug,
        title: exam.title,
        description: exam.description,
        grade: exam.grade,
        subject: exam.subject,
        source_type: exam.sourceType,
        questions_json: exam.questionsJson,
        question_count: exam.questionCount,
        mcq_count: exam.mcqCount,
        msq_count: exam.msqCount,
        sa_count: exam.saCount,
        tl_count: exam.tlCount,
        time_limit_minutes: exam.timeLimitMinutes,
        max_attempts: exam.maxAttempts,
        shuffle_questions: exam.shuffleQuestions,
        shuffle_options: exam.shuffleOptions,
        show_results_mode: exam.showResultsMode,
        show_correct_answers: exam.showCorrectAnswers,
        is_official_exam: exam.isOfficialExam,
        open_at: exam.openAt,
        close_at: exam.closeAt,
        exam_config_json: exam.examConfigJson,
        password_hash: exam.passwordHash,
        status: exam.status,
        is_public: exam.isPublic,
        created_by: exam.createdBy,
        created_by_name: exam.createdByName,
        view_count: 0,
        created_at: now,
        updated_at: now,
      };
      exams.set(row.id, row);
      return row;
    },

    async updateExam(id: string, patch: ExamUpdate) {
      const existing = exams.get(id);
      if (!existing) return null;
      const updated: ExamRow = {
        ...existing,
        title: patch.title ?? existing.title,
        description: patch.description ?? existing.description,
        grade: patch.grade ?? existing.grade,
        subject: patch.subject ?? existing.subject,
        questions_json: patch.questionsJson ?? existing.questions_json,
        question_count: patch.questionCount ?? existing.question_count,
        mcq_count: patch.mcqCount ?? existing.mcq_count,
        msq_count: patch.msqCount ?? existing.msq_count,
        sa_count: patch.saCount ?? existing.sa_count,
        tl_count: patch.tlCount ?? existing.tl_count,
        time_limit_minutes: patch.timeLimitMinutes ?? existing.time_limit_minutes,
        max_attempts: patch.maxAttempts ?? existing.max_attempts,
        shuffle_questions: patch.shuffleQuestions ?? existing.shuffle_questions,
        shuffle_options: patch.shuffleOptions ?? existing.shuffle_options,
        show_results_mode: patch.showResultsMode ?? existing.show_results_mode,
        show_correct_answers: patch.showCorrectAnswers ?? existing.show_correct_answers,
        is_official_exam: patch.isOfficialExam ?? existing.is_official_exam,
        open_at: patch.openAt !== undefined ? patch.openAt : existing.open_at,
        close_at: patch.closeAt !== undefined ? patch.closeAt : existing.close_at,
        exam_config_json: patch.examConfigJson ?? existing.exam_config_json,
        password_hash:
          patch.passwordHash !== undefined ? patch.passwordHash : existing.password_hash,
        status: patch.status ?? existing.status,
        is_public: patch.isPublic ?? existing.is_public,
        updated_at: new Date().toISOString(),
      };
      exams.set(id, updated);
      return updated;
    },

    async updateExamQuestionsJson(examId: string, questionsJson: string) {
      const existing = exams.get(examId);
      if (!existing) return;
      exams.set(examId, {
        ...existing,
        questions_json: questionsJson,
        updated_at: new Date().toISOString(),
      });
    },

    async syncExamBankQuestions(examId: string, links: readonly ExamBankQuestionLink[]) {
      examBankQuestions.set(
        examId,
        links.map((link) => ({
          ...link,
          id: link.id || `${examId}:${link.questionOrder}:${link.bankQuestionId}`,
          examId,
        })),
      );
    },

    async listExamBankQuestions(examId: string) {
      return [...(examBankQuestions.get(examId) ?? [])].sort(
        (a, b) => a.questionOrder - b.questionOrder,
      );
    },

    async listLinkedExamIdsByBankQuestion(sourceBank: 'd1', bankQuestionId: number) {
      const examIds = new Set<string>();
      for (const [examId, links] of examBankQuestions.entries()) {
        if (
          links.some(
            (link) => link.sourceBank === sourceBank && link.bankQuestionId === bankQuestionId,
          )
        ) {
          examIds.add(examId);
        }
      }
      return [...examIds];
    },

    async deleteExam(id: string) {
      const deleted = exams.delete(id);
      if (deleted) {
        examBankQuestions.delete(id);
        for (const [attemptId, attempt] of examAttempts.entries()) {
          if (attempt.exam_id === id) examAttempts.delete(attemptId);
        }
      }
      return deleted;
    },

    async examSlugExists(slug: string) {
      for (const exam of exams.values()) {
        if (exam.slug === slug) return true;
      }
      return false;
    },

    async countSubmittedAttemptsForExam(examId: string) {
      let count = 0;
      for (const attempt of examAttempts.values()) {
        if (attempt.exam_id === examId && attempt.status === 'submitted') {
          count += 1;
        }
      }
      return count;
    },

    async countAttemptsForExamActor(
      examId: string,
      userId: string | null,
      studentEmail: string,
      studentCode?: string,
      studentClass?: string,
    ) {
      let count = 0;
      const normalizedEmail = studentEmail.trim().toLowerCase();
      const normalizedCode = studentCode?.trim().toLowerCase() ?? '';
      const normalizedClass = studentClass?.trim().toLowerCase() ?? '';
      for (const attempt of examAttempts.values()) {
        if (attempt.exam_id !== examId || attempt.status !== 'submitted') continue;
        if (userId) {
          if (attempt.user_id === userId) count += 1;
        } else if (normalizedEmail) {
          if (attempt.student_email.toLowerCase() === normalizedEmail) count += 1;
        } else if (normalizedCode && normalizedClass) {
          if (
            (attempt.student_code ?? '').trim().toLowerCase() === normalizedCode &&
            attempt.student_class.trim().toLowerCase() === normalizedClass
          ) {
            count += 1;
          }
        }
      }
      return count;
    },

    async insertExamAttempt(attempt: ExamAttemptInsert) {
      const row: ExamAttemptRow = {
        id: attempt.id,
        exam_id: attempt.examId,
        user_id: attempt.userId,
        attempt_token_hash: attempt.attemptTokenHash,
        student_name: attempt.studentName,
        student_email: attempt.studentEmail,
        student_class: attempt.studentClass,
        student_code: attempt.studentCode,
        tab_switch_count: 0,
        snapshot_questions_json: attempt.snapshotQuestionsJson,
        answers_json: attempt.answersJson,
        draft_revision: 0,
        started_at: attempt.startedAt,
        deadline_at: attempt.deadlineAt,
        submitted_at: null,
        time_spent_seconds: 0,
        status: 'in_progress',
        grading_status: 'graded',
        score: 0,
        total_points: attempt.totalPoints,
        percentage: 0,
        correct_count: 0,
        wrong_count: 0,
        unanswered_count: 0,
        result_details_json: '[]',
        attempt_number: attempt.attemptNumber,
        created_at: new Date().toISOString(),
      };
      examAttempts.set(row.id, row);
      return row;
    },

    async getExamAttemptById(id: string) {
      return examAttempts.get(id) ?? null;
    },

    async updateExamAttemptDraft(
      id: string,
      answersJson: string,
      studentName: string,
      studentEmail: string,
      studentClass: string,
      studentCode: string,
      tabSwitchCount?: number,
      expectedRevision?: number,
    ) {
      const existing = examAttempts.get(id);
      if (!existing || existing.status !== 'in_progress') {
        return { ok: false, revision: existing?.draft_revision ?? 0 };
      }
      if (expectedRevision !== undefined && expectedRevision !== existing.draft_revision) {
        return { ok: false, revision: existing.draft_revision };
      }
      const nextRevision = existing.draft_revision + 1;
      examAttempts.set(id, {
        ...existing,
        answers_json: answersJson,
        student_name: studentName,
        student_email: studentEmail,
        student_class: studentClass,
        student_code: studentCode,
        tab_switch_count:
          tabSwitchCount !== undefined
            ? Math.max(existing.tab_switch_count, tabSwitchCount)
            : existing.tab_switch_count,
        draft_revision: nextRevision,
      });
      return { ok: true, revision: nextRevision };
    },

    async completeExamAttempt(id: string, completion: ExamAttemptComplete): Promise<void> {
      const existing = examAttempts.get(id);
      if (!existing) return;
      const updated: ExamAttemptRow = {
        ...existing,
        answers_json: completion.answersJson,
        student_name: completion.studentName,
        student_email: completion.studentEmail,
        student_class: completion.studentClass,
        student_code: completion.studentCode,
        tab_switch_count:
          completion.tabSwitchCount !== undefined
            ? Math.max(existing.tab_switch_count, completion.tabSwitchCount)
            : existing.tab_switch_count,
        submitted_at: completion.submittedAt,
        time_spent_seconds: completion.timeSpentSeconds,
        status: 'submitted',
        grading_status: completion.gradingStatus,
        score: completion.score,
        total_points: completion.totalPoints,
        percentage: completion.percentage,
        correct_count: completion.correctCount,
        wrong_count: completion.wrongCount,
        unanswered_count: completion.unansweredCount,
        result_details_json: completion.resultDetailsJson,
      };
      examAttempts.set(id, updated);
    },

    async listAdminSubmissions(
      creatorId?: string,
      examId?: string,
      userId?: string,
    ): Promise<AdminSubmissionSummary[]> {
      const out: AdminSubmissionSummary[] = [];
      for (const a of examAttempts.values()) {
        if (a.status !== 'submitted') continue;
        if (userId && a.user_id !== userId) continue;
        if (examId && examId !== 'all' && a.exam_id !== examId) continue;
        const exam = exams.get(a.exam_id);
        if (!exam) continue;
        if (creatorId && exam.created_by !== creatorId) continue;
        out.push({
          id: a.id,
          examId: a.exam_id,
          examTitle: exam.title,
          examSlug: exam.slug,
          userId: a.user_id,
          studentName: a.student_name,
          studentEmail: a.student_email,
          studentClass: a.student_class,
          studentCode: a.student_code,
          tabSwitchCount: a.tab_switch_count,
          score: a.score,
          totalPoints: a.total_points,
          percentage: a.percentage,
          correctCount: a.correct_count,
          wrongCount: a.wrong_count,
          unansweredCount: a.unanswered_count,
          totalQuestions: exam.question_count,
          status: a.status,
          gradingStatus: a.grading_status,
          attemptNumber: a.attempt_number,
          timeSpentSeconds: a.time_spent_seconds,
          startedAt: a.started_at,
          submittedAt: a.submitted_at,
          createdAt: a.created_at,
        });
      }
      return out.sort((a, b) =>
        (b.submittedAt ?? b.createdAt).localeCompare(a.submittedAt ?? a.createdAt),
      );
    },

    async updateAttemptEssayGrades(
      id: string,
      score: number,
      totalPoints: number,
      percentage: number,
      correctCount: number,
      wrongCount: number,
      unansweredCount: number,
      gradingStatus: 'pending' | 'graded',
      resultDetailsJson: string,
    ) {
      const existing = examAttempts.get(id);
      if (!existing) return null;
      const updated: ExamAttemptRow = {
        ...existing,
        score,
        total_points: totalPoints,
        percentage,
        correct_count: correctCount,
        wrong_count: wrongCount,
        unanswered_count: unansweredCount,
        grading_status: gradingStatus,
        result_details_json: resultDetailsJson,
      };
      examAttempts.set(id, updated);
      return updated;
    },

    async deleteExamAttempt(id: string) {
      return examAttempts.delete(id);
    },

    async listBankQuestions(options: ListBankQuestionsOptions = {}) {
      const { grade: gradeFilter, type: typeFilter, scope = 'd1', ownerId } = options;
      return [...bankQuestions.values()]
        .filter((q) => {
          if (scope === 'teacher') {
            if (!ownerId || isSharedBankRow(q) || q.created_by !== ownerId) {
              return false;
            }
          } else if (!isSharedBankRow(q)) {
            return false;
          }
          if (gradeFilter && gradeFilter !== 'all' && q.grade !== gradeFilter) {
            return false;
          }
          if (typeFilter && typeFilter !== 'all' && q.type !== typeFilter) {
            return false;
          }
          return true;
        })
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
    },

    async getBankQuestionById(id: string) {
      return bankQuestions.get(id) ?? null;
    },

    async insertBankQuestions(items: readonly BankQuestionInsert[]) {
      const now = new Date().toISOString();
      const inserted: BankQuestionRow[] = [];
      for (const item of items) {
        const id = item.id ?? String(nextBankQuestionId++);
        const questionType = item.questionType?.trim() || 'Mặc định';
        const hasDyn = /\{tinh:|iff\(|![a-zA-Z_][a-zA-Z0-9_]*(?::[^!]+|\([^!)]+\))?!/.test(
          [
            item.question,
            item.optionA,
            item.optionB,
            item.optionC,
            item.optionD,
            item.correctOption,
            item.explanation,
          ].join(' '),
        );
        const isDynamic = item.isDynamic === true || hasDyn ? 1 : 0;
        const authorIsTeacher = Boolean(
          item.createdBy && users.get(item.createdBy)?.role === 'teacher',
        );
        const isShared =
          item.isShared === false || item.source === TEACHER_PRIVATE_BANK_SOURCE || authorIsTeacher
            ? 0
            : 1;
        const row: BankQuestionRow = {
          id,
          grade: item.grade,
          chapter: item.chapter,
          lesson: item.lesson,
          question_type: questionType,
          question_type_id: item.questionTypeId ?? 1,
          type: item.type,
          question: item.question,
          option_a: item.optionA,
          option_b: item.optionB,
          option_c: item.optionC,
          option_d: item.optionD,
          correct_option: item.correctOption,
          explanation: item.explanation,
          difficulty: item.difficulty,
          is_dynamic: isDynamic,
          source: item.source ?? null,
          is_shared: isShared,
          created_by: item.createdBy,
          created_at: now,
          updated_at: now,
        };
        bankQuestions.set(row.id, row);
        inserted.push(row);
      }
      return inserted;
    },

    async updateBankQuestion(id: string, patch: BankQuestionUpdate) {
      const existing = bankQuestions.get(id);
      if (!existing) return null;

      const hasDyn = /\{tinh:|iff\(|![a-zA-Z_][a-zA-Z0-9_]*(?::[^!]+|\([^!)]+\))?!/.test(
        [
          patch.question,
          patch.optionA,
          patch.optionB,
          patch.optionC,
          patch.optionD,
          patch.correctOption,
          patch.explanation,
        ].join(' '),
      );
      const isDynamic = patch.isDynamic === true || hasDyn ? 1 : 0;
      const now = new Date().toISOString();
      const updated: BankQuestionRow = {
        ...existing,
        grade: patch.grade,
        chapter: patch.chapter,
        lesson: patch.lesson,
        question_type: patch.questionType?.trim() || existing.question_type || 'Mặc định',
        question_type_id: patch.questionTypeId ?? existing.question_type_id,
        type: patch.type,
        question: patch.question,
        option_a: patch.optionA,
        option_b: patch.optionB,
        option_c: patch.optionC,
        option_d: patch.optionD,
        correct_option: patch.correctOption,
        explanation: patch.explanation,
        difficulty: patch.difficulty,
        is_dynamic: isDynamic,
        updated_at: now,
      };
      bankQuestions.set(id, updated);
      return updated;
    },

    async deleteBankQuestion(id: string) {
      return bankQuestions.delete(id);
    },

    async getAdminOverviewStats(creatorId?: string): Promise<AdminOverviewStats> {
      const examList = [...exams.values()].filter((e) => !creatorId || e.created_by === creatorId);
      const examIds = new Set(examList.map((e) => e.id));
      const submissions = [...examAttempts.values()].filter(
        (a) => a.status === 'submitted' && (!creatorId || examIds.has(a.exam_id)),
      );
      const avg =
        submissions.length > 0
          ? submissions.reduce((sum, s) => sum + s.percentage, 0) / submissions.length
          : 0;

      const sharedBankCount = [...bankQuestions.values()].filter(isSharedBankRow).length;

      return {
        totalUsers: users.size,
        totalExams: examList.length,
        publishedExams: examList.filter((e) => e.status === 'published').length,
        totalSubmissions: submissions.length,
        pendingEssays: submissions.filter((s) => s.grading_status === 'pending').length,
        totalBankQuestions: sharedBankCount,
        averageScorePercent: Math.round((avg + Number.EPSILON) * 10) / 10,
      };
    },

    async listQuizBankSubjects(): Promise<QuizBankSubjectRow[]> {
      return buildMemQuizBankHierarchy().map((s) => ({
        id: s.id,
        name: s.name,
        slug: s.slug,
        description: s.description,
        grade: s.grade,
        display_order: s.display_order,
        is_active: s.is_active,
        chapter_count: s.chapter_count,
        question_count: s.question_count,
      }));
    },

    async listQuizBankChapters(subjectId: number): Promise<QuizBankChapterRow[]> {
      const subj = buildMemQuizBankHierarchy().find((s) => s.id === subjectId);
      if (!subj) return [];
      return subj.chapters.map((c) => ({
        id: c.id,
        subject_id: c.subject_id,
        name: c.name,
        slug: c.slug,
        description: c.description,
        display_order: c.display_order,
        is_active: c.is_active,
        question_count: c.question_count,
      }));
    },

    async listQuizBankLessons(chapterId: number): Promise<QuizBankLessonRow[]> {
      for (const s of buildMemQuizBankHierarchy()) {
        const chap = s.chapters.find((c) => c.id === chapterId);
        if (chap) {
          return chap.lessons.map((l) => ({
            id: l.id,
            chapter_id: l.chapter_id,
            name: l.name,
            slug: l.slug,
            description: l.description,
            display_order: l.display_order,
            is_active: l.is_active,
            question_count: l.question_count,
          }));
        }
      }
      return [];
    },

    async listQuizBankQuestionTypes(lessonId: number): Promise<QuizBankQuestionTypeRow[]> {
      for (const s of buildMemQuizBankHierarchy()) {
        for (const c of s.chapters) {
          const les = c.lessons.find((l) => l.id === lessonId);
          if (les) return les.question_types;
        }
      }
      return [];
    },

    async getQuizBankHierarchy(): Promise<QuizBankHierarchySubjectRow[]> {
      return buildMemQuizBankHierarchy();
    },

    async getQuizBankStats(): Promise<QuizBankStatsRow> {
      const items = getSharedQuizBankItems();
      const byType: QuizBankTypeCountsRow = { mcq: 0, msq: 0, sa: 0, tl: 0 };
      const byDifficulty: Record<string, number> = { easy: 0, medium: 0, hard: 0 };
      const bySubjectMap = new Map<
        number,
        { id: number; name: string; count: number; by_type: QuizBankTypeCountsRow }
      >();
      const hierarchy = buildMemQuizBankHierarchy();
      const subjectIdByName = new Map(hierarchy.map((s) => [s.name, s.id]));

      for (const item of items) {
        byType[item.type] += 1;
        byDifficulty[item.difficulty] = (byDifficulty[item.difficulty] ?? 0) + 1;
        const sId = subjectIdByName.get(item.subject_name) ?? 1;
        let bucket = bySubjectMap.get(sId);
        if (!bucket) {
          bucket = {
            id: sId,
            name: item.subject_name,
            count: 0,
            by_type: { mcq: 0, msq: 0, sa: 0, tl: 0 },
          };
          bySubjectMap.set(sId, bucket);
        }
        bucket.count += 1;
        bucket.by_type[item.type] += 1;
      }

      return {
        total_questions: items.length,
        by_type: byType,
        by_difficulty: byDifficulty,
        by_subject: [...bySubjectMap.values()].sort((a, b) => a.id - b.id),
      };
    },

    async listQuizBankSources(): Promise<QuizBankSourceSummaryRow[]> {
      const counts = new Map<string, number>();
      for (const item of getSharedQuizBankItems()) {
        const src = (item.source ?? '').trim();
        if (!src) continue;
        counts.set(src, (counts.get(src) ?? 0) + 1);
      }
      return [...counts.entries()]
        .map(([source, count]) => ({ source, count }))
        .sort((a, b) => b.count - a.count || a.source.localeCompare(b.source));
    },

    async searchQuizBankQuestions(options: QuizBankSearchOptions): Promise<QuizBankSearchResult> {
      const hierarchy = buildMemQuizBankHierarchy();
      const subNameById = new Map<number, string>();
      const chapNameById = new Map<number, { subject: string; chapter: string }>();
      const lesNameById = new Map<number, { subject: string; chapter: string; lesson: string }>();
      const qtMetaById = new Map<
        number,
        { subject: string; chapter: string; lesson: string; qt: string }
      >();
      for (const s of hierarchy) {
        subNameById.set(s.id, s.name);
        for (const c of s.chapters) {
          chapNameById.set(c.id, { subject: s.name, chapter: c.name });
          for (const l of c.lessons) {
            lesNameById.set(l.id, { subject: s.name, chapter: c.name, lesson: l.name });
            for (const qt of l.question_types) {
              qtMetaById.set(qt.id, {
                subject: s.name,
                chapter: c.name,
                lesson: l.name,
                qt: qt.name,
              });
            }
          }
        }
      }

      const kw = options.q?.trim().toLowerCase() ?? '';
      const trimmedSource = options.source?.trim() ?? '';
      const scoped = getSharedQuizBankItems().filter((item) => {
        if (options.subjectId && item.subject_name !== subNameById.get(options.subjectId)) {
          return false;
        }
        if (options.chapterId) {
          const m = chapNameById.get(options.chapterId);
          if (!m || item.subject_name !== m.subject || item.chapter_name !== m.chapter)
            return false;
        }
        if (options.lessonId) {
          const m = lesNameById.get(options.lessonId);
          if (
            !m ||
            item.subject_name !== m.subject ||
            item.chapter_name !== m.chapter ||
            item.lesson_name !== m.lesson
          ) {
            return false;
          }
        }
        if (options.questionTypeId && item.question_type_id !== options.questionTypeId) {
          return false;
        }
        if (trimmedSource && (item.source ?? '').trim() !== trimmedSource) return false;
        if (options.difficulty && item.difficulty !== options.difficulty) return false;
        if (options.isDynamic !== undefined && (item.is_dynamic === 1) !== options.isDynamic) {
          return false;
        }
        if (kw) {
          const matchedId = /^\d+$/.test(kw) && item.id === Number.parseInt(kw, 10);
          const matchedText =
            item.question_text.toLowerCase().includes(kw) ||
            (item.source ?? '').toLowerCase().includes(kw) ||
            item.subject_name.toLowerCase().includes(kw) ||
            item.chapter_name.toLowerCase().includes(kw) ||
            item.lesson_name.toLowerCase().includes(kw) ||
            item.question_type_name.toLowerCase().includes(kw);
          if (!matchedId && !matchedText) return false;
        }
        return true;
      });

      const byType: QuizBankTypeCountsRow = { mcq: 0, msq: 0, sa: 0, tl: 0 };
      for (const it of scoped) byType[it.type] += 1;

      const typed = options.type ? scoped.filter((it) => it.type === options.type) : scoped;
      typed.sort((a, b) => b.id - a.id);

      const safePerPage = Math.max(1, Math.min(100, options.perPage));
      const safePage = Math.max(1, options.page);
      const offset = (safePage - 1) * safePerPage;

      return {
        items: typed.slice(offset, offset + safePerPage),
        total: typed.length,
        page: safePage,
        perPage: safePerPage,
        byType,
      };
    },

    async getQuizBankQuestionById(id: number): Promise<QuizBankQuestionItemRow | null> {
      return getSharedQuizBankItems().find((it) => it.id === id) ?? null;
    },

    async getRandomQuizBankQuestions(options: {
      questionTypeIds?: number[];
      difficulty?: ExamDifficulty;
      count: number;
    }): Promise<QuizBankQuestionItemRow[]> {
      const idSet = new Set(
        (options.questionTypeIds ?? []).filter((n) => Number.isInteger(n) && n > 0),
      );
      const pool = getSharedQuizBankItems().filter((item) => {
        if (idSet.size > 0 && !idSet.has(item.question_type_id)) return false;
        if (options.difficulty && item.difficulty !== options.difficulty) return false;
        return true;
      });
      for (let i = pool.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = pool[i]!;
        pool[i] = pool[j]!;
        pool[j] = tmp;
      }
      return pool.slice(0, Math.max(1, Math.min(100, options.count)));
    },

    async renameQuizBankNode(
      level: TaxonomyNodeLevel,
      id: number,
      name: string,
    ): Promise<{ id: number; name: string; slug: string } | null> {
      const trimmed = name.trim();
      if (!trimmed) return null;
      const hierarchy = buildMemQuizBankHierarchy();
      const now = new Date().toISOString();

      const updateMatching = (
        pred: (q: BankQuestionRow) => boolean,
        apply: (q: BankQuestionRow) => BankQuestionRow,
      ) => {
        for (const [k, q] of bankQuestions.entries()) {
          if (isSharedBankRow(q) && pred(q)) {
            bankQuestions.set(k, { ...apply(q), updated_at: now });
          }
        }
      };

      for (const s of hierarchy) {
        if (level === 'subject' && s.id === id) {
          const slug = toSlug(trimmed, 'toan');
          memNodeIds.delete(`s:${s.slug}`);
          memNodeIds.set(`s:${slug}`, id);
          updateMatching(
            (q) => toSlug(q.grade.trim() || 'Khác', 'khac') === s.slug,
            (q) => ({ ...q, grade: trimmed }),
          );
          return { id, name: trimmed, slug };
        }
        for (const c of s.chapters) {
          if (level === 'chapter' && c.id === id) {
            const slug = toSlug(trimmed, 'chung');
            memNodeIds.delete(`c:${s.slug}|${c.slug}`);
            memNodeIds.set(`c:${s.slug}|${slug}`, id);
            updateMatching(
              (q) =>
                toSlug(q.grade.trim() || 'Khác', 'khac') === s.slug &&
                toSlug(q.chapter.trim() || 'Chung', 'chung') === c.slug,
              (q) => ({ ...q, chapter: trimmed }),
            );
            return { id, name: trimmed, slug };
          }
          for (const l of c.lessons) {
            if (level === 'lesson' && l.id === id) {
              const slug = toSlug(trimmed, 'chung');
              memNodeIds.delete(`l:${s.slug}|${c.slug}|${l.slug}`);
              memNodeIds.set(`l:${s.slug}|${c.slug}|${slug}`, id);
              updateMatching(
                (q) =>
                  toSlug(q.grade.trim() || 'Khác', 'khac') === s.slug &&
                  toSlug(q.chapter.trim() || 'Chung', 'chung') === c.slug &&
                  toSlug(q.lesson.trim() || 'Chung', 'chung') === l.slug,
                (q) => ({ ...q, lesson: trimmed }),
              );
              return { id, name: trimmed, slug };
            }
            for (const qt of l.question_types) {
              if (level === 'question_type' && qt.id === id) {
                const slug = toSlug(trimmed, 'mac-dinh');
                memNodeIds.delete(`qt:${s.slug}|${c.slug}|${l.slug}|${qt.slug}`);
                memNodeIds.set(`qt:${s.slug}|${c.slug}|${l.slug}|${slug}`, id);
                updateMatching(
                  (q) =>
                    toSlug(q.grade.trim() || 'Khác', 'khac') === s.slug &&
                    toSlug(q.chapter.trim() || 'Chung', 'chung') === c.slug &&
                    toSlug(q.lesson.trim() || 'Chung', 'chung') === l.slug &&
                    toSlug((q.question_type ?? '').trim() || 'Mặc định', 'mac-dinh') === qt.slug,
                  (q) => ({ ...q, question_type: trimmed }),
                );
                return { id, name: trimmed, slug };
              }
            }
          }
        }
      }
      return null;
    },

    async reorderQuizBankNodes(
      level: Exclude<TaxonomyNodeLevel, 'subject'>,
      _parentId: number,
      orderedIds: readonly number[],
    ): Promise<boolean> {
      orderedIds.forEach((nodeId, idx) => {
        memDisplayOrders.set(`${level}:${nodeId}`, (idx + 1) * 10);
      });
      return true;
    },

    async moveQuizBankNode(
      level: Exclude<TaxonomyNodeLevel, 'subject'>,
      id: number,
      targetParentId: number,
    ): Promise<boolean> {
      const hierarchy = buildMemQuizBankHierarchy();
      const now = new Date().toISOString();

      const locate = () => {
        for (const s of hierarchy) {
          for (const c of s.chapters) {
            if (level === 'chapter' && c.id === id) return { s, c };
            for (const l of c.lessons) {
              if (level === 'lesson' && l.id === id) return { s, c, l };
              for (const qt of l.question_types) {
                if (level === 'question_type' && qt.id === id) return { s, c, l, qt };
              }
            }
          }
        }
        return null;
      };

      const src = locate();
      if (!src) return false;

      if (level === 'chapter' && src.c) {
        const tgtS = hierarchy.find((s) => s.id === targetParentId);
        if (!tgtS) return false;
        memNodeIds.delete(`c:${src.s.slug}|${src.c.slug}`);
        memNodeIds.set(`c:${tgtS.slug}|${src.c.slug}`, src.c.id);
        for (const [k, q] of bankQuestions.entries()) {
          if (
            isSharedBankRow(q) &&
            toSlug(q.grade.trim() || 'Khác', 'khac') === src.s.slug &&
            toSlug(q.chapter.trim() || 'Chung', 'chung') === src.c.slug
          ) {
            bankQuestions.set(k, { ...q, grade: tgtS.name, updated_at: now });
          }
        }
        return true;
      }

      if (level === 'lesson' && src.l) {
        let tgtS: QuizBankHierarchySubjectRow | undefined;
        let tgtC: QuizBankHierarchySubjectRow['chapters'][number] | undefined;
        for (const s of hierarchy) {
          const found = s.chapters.find((c) => c.id === targetParentId);
          if (found) {
            tgtS = s;
            tgtC = found;
            break;
          }
        }
        if (!tgtS || !tgtC) return false;
        memNodeIds.delete(`l:${src.s.slug}|${src.c.slug}|${src.l.slug}`);
        memNodeIds.set(`l:${tgtS.slug}|${tgtC.slug}|${src.l.slug}`, src.l.id);
        for (const [k, q] of bankQuestions.entries()) {
          if (
            isSharedBankRow(q) &&
            toSlug(q.grade.trim() || 'Khác', 'khac') === src.s.slug &&
            toSlug(q.chapter.trim() || 'Chung', 'chung') === src.c.slug &&
            toSlug(q.lesson.trim() || 'Chung', 'chung') === src.l.slug
          ) {
            bankQuestions.set(k, {
              ...q,
              grade: tgtS.name,
              chapter: tgtC.name,
              updated_at: now,
            });
          }
        }
        return true;
      }

      if (level === 'question_type' && src.qt) {
        for (const s of hierarchy) {
          for (const c of s.chapters) {
            const tgtL = c.lessons.find((l) => l.id === targetParentId);
            if (tgtL) {
              memNodeIds.delete(`qt:${src.s.slug}|${src.c.slug}|${src.l!.slug}|${src.qt.slug}`);
              memNodeIds.set(`qt:${s.slug}|${c.slug}|${tgtL.slug}|${src.qt.slug}`, src.qt.id);
              for (const [k, q] of bankQuestions.entries()) {
                if (
                  isSharedBankRow(q) &&
                  toSlug(q.grade.trim() || 'Khác', 'khac') === src.s.slug &&
                  toSlug(q.chapter.trim() || 'Chung', 'chung') === src.c.slug &&
                  toSlug(q.lesson.trim() || 'Chung', 'chung') === src.l!.slug &&
                  toSlug((q.question_type ?? '').trim() || 'Mặc định', 'mac-dinh') === src.qt.slug
                ) {
                  bankQuestions.set(k, {
                    ...q,
                    grade: s.name,
                    chapter: c.name,
                    lesson: tgtL.name,
                    updated_at: now,
                  });
                }
              }
              return true;
            }
          }
        }
      }
      return false;
    },

    async mergeQuizBankNodes(
      level: TaxonomyNodeLevel,
      sourceId: number,
      targetId: number,
    ): Promise<{ movedQuestions: number } | null> {
      if (sourceId === targetId) return null;
      const hierarchy = buildMemQuizBankHierarchy();
      const now = new Date().toISOString();

      interface NodePath {
        s: QuizBankHierarchySubjectRow;
        c?: QuizBankHierarchySubjectRow['chapters'][number];
        l?: QuizBankHierarchySubjectRow['chapters'][number]['lessons'][number];
        qt?: QuizBankQuestionTypeRow;
      }

      const find = (id: number): NodePath | null => {
        for (const s of hierarchy) {
          if (level === 'subject' && s.id === id) return { s };
          for (const c of s.chapters) {
            if (level === 'chapter' && c.id === id) return { s, c };
            for (const l of c.lessons) {
              if (level === 'lesson' && l.id === id) return { s, c, l };
              for (const qt of l.question_types) {
                if (level === 'question_type' && qt.id === id) return { s, c, l, qt };
              }
            }
          }
        }
        return null;
      };

      const src = find(sourceId);
      const tgt = find(targetId);
      if (!src || !tgt) return null;

      let movedQuestions = 0;
      for (const [k, q] of bankQuestions.entries()) {
        if (!isSharedBankRow(q)) continue;
        const gs = toSlug(q.grade.trim() || 'Khác', 'khac');
        const cs = toSlug(q.chapter.trim() || 'Chung', 'chung');
        const ls = toSlug(q.lesson.trim() || 'Chung', 'chung');
        const qts = toSlug((q.question_type ?? '').trim() || 'Mặc định', 'mac-dinh');

        if (level === 'subject' && gs === src.s.slug) {
          bankQuestions.set(k, { ...q, grade: tgt.s.name, updated_at: now });
          movedQuestions += 1;
        } else if (
          level === 'chapter' &&
          src.c &&
          tgt.c &&
          gs === src.s.slug &&
          cs === src.c.slug
        ) {
          bankQuestions.set(k, {
            ...q,
            grade: tgt.s.name,
            chapter: tgt.c.name,
            updated_at: now,
          });
          movedQuestions += 1;
        } else if (
          level === 'lesson' &&
          src.c &&
          src.l &&
          tgt.c &&
          tgt.l &&
          gs === src.s.slug &&
          cs === src.c.slug &&
          ls === src.l.slug
        ) {
          bankQuestions.set(k, {
            ...q,
            grade: tgt.s.name,
            chapter: tgt.c.name,
            lesson: tgt.l.name,
            updated_at: now,
          });
          movedQuestions += 1;
        } else if (
          level === 'question_type' &&
          src.c &&
          src.l &&
          src.qt &&
          tgt.c &&
          tgt.l &&
          tgt.qt &&
          gs === src.s.slug &&
          cs === src.c.slug &&
          ls === src.l.slug &&
          qts === src.qt.slug
        ) {
          bankQuestions.set(k, {
            ...q,
            grade: tgt.s.name,
            chapter: tgt.c.name,
            lesson: tgt.l.name,
            question_type: tgt.qt.name,
            question_type_id: tgt.qt.id,
            updated_at: now,
          });
          movedQuestions += 1;
        }
      }
      return { movedQuestions };
    },

    async listTeacherRosterStudents(teacherId: string): Promise<TeacherStudentRow[]> {
      const rows: TeacherStudentRow[] = [];
      for (const entry of teacherStudents.values()) {
        if (entry.teacherId !== teacherId) continue;
        const user = users.get(entry.studentId);
        if (!user) continue;
        rows.push({
          roster_id: entry.id,
          teacher_id: entry.teacherId,
          student_id: entry.studentId,
          class_name: entry.className,
          notes: entry.notes,
          created_at: entry.createdAt,
          email: user.email,
          full_name: user.full_name,
          student_class: user.student_class,
          student_code: user.student_code,
          user_created_at: user.created_at,
        });
      }
      return rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
    },

    async upsertTeacherStudent(input: {
      id: string;
      teacherId: string;
      studentId: string;
      className: string;
      notes: string;
    }): Promise<void> {
      const key = `${input.teacherId}::${input.studentId}`;
      const existing = teacherStudents.get(key);
      if (existing) {
        teacherStudents.set(key, {
          ...existing,
          className: input.className || existing.className,
          notes: input.notes || existing.notes,
        });
        return;
      }
      teacherStudents.set(key, {
        id: input.id,
        teacherId: input.teacherId,
        studentId: input.studentId,
        className: input.className,
        notes: input.notes,
        createdAt: new Date().toISOString(),
      });
    },

    async deleteTeacherStudent(teacherId: string, studentId: string): Promise<boolean> {
      return teacherStudents.delete(`${teacherId}::${studentId}`);
    },

    async insertAssignmentWithRecipients(
      assignment: AssignmentInsert,
      recipients: Array<{ id: string; studentId: string }>,
    ): Promise<TeacherAssignment> {
      const now = new Date().toISOString();
      assignments.set(assignment.id, { ...assignment, createdAt: now });
      for (const rec of recipients) {
        const key = `${assignment.id}::${rec.studentId}`;
        if (!assignmentRecipients.has(key)) {
          assignmentRecipients.set(key, {
            id: rec.id,
            assignmentId: assignment.id,
            studentId: rec.studentId,
            status: 'assigned',
            completedAt: null,
            createdAt: now,
          });
        }
      }
      const list = await this.listTeacherAssignments(assignment.teacherId);
      const found = list.find((a) => a.id === assignment.id);
      if (found) return found;
      return { ...assignment, createdAt: now, recipients: [] };
    },

    async listTeacherAssignments(teacherId?: string): Promise<TeacherAssignment[]> {
      const list = [...assignments.values()]
        .filter((a) => !teacherId || a.teacherId === teacherId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

      return list.map((a) => {
        const recs: AssignmentRecipientSummary[] = [];
        for (const r of assignmentRecipients.values()) {
          if (r.assignmentId !== a.id) continue;
          const u = users.get(r.studentId);
          if (!u) continue;
          let count = 0;
          let bestPct: number | null = null;
          let latestAt: string | null = null;
          if (a.examId) {
            for (const att of examAttempts.values()) {
              if (
                att.exam_id === a.examId &&
                att.user_id === r.studentId &&
                att.status === 'submitted'
              ) {
                count += 1;
                bestPct = bestPct === null ? att.percentage : Math.max(bestPct, att.percentage);
                if (!latestAt || (att.submitted_at && att.submitted_at > latestAt)) {
                  latestAt = att.submitted_at;
                }
              }
            }
          }
          recs.push({
            studentId: r.studentId,
            studentName: u.full_name,
            studentEmail: u.email,
            studentClass: u.student_class,
            studentCode: u.student_code,
            status: count > 0 ? 'completed' : r.status,
            completedAt: r.completedAt ?? latestAt,
            examAttemptCount: count,
            examBestPercentage: bestPct,
          });
        }
        recs.sort((x, y) => x.studentName.localeCompare(y.studentName, 'vi'));
        return {
          id: a.id,
          teacherId: a.teacherId,
          teacherName: a.teacherName,
          assignmentType: a.assignmentType as AssignmentType,
          title: a.title,
          description: a.description,
          examId: a.examId,
          examSlug: a.examSlug,
          lessonUrl: a.lessonUrl,
          targetClass: a.targetClass,
          dueAt: a.dueAt,
          createdAt: a.createdAt,
          recipients: recs,
        };
      });
    },

    async deleteAssignment(id: string, teacherId?: string): Promise<boolean> {
      const existing = assignments.get(id);
      if (!existing) return false;
      if (teacherId && existing.teacherId !== teacherId) return false;
      assignments.delete(id);
      for (const [key, rec] of assignmentRecipients.entries()) {
        if (rec.assignmentId === id) assignmentRecipients.delete(key);
      }
      return true;
    },

    async listStudentAssignments(studentId: string): Promise<StudentAssignmentItem[]> {
      const out: StudentAssignmentItem[] = [];
      for (const r of assignmentRecipients.values()) {
        if (r.studentId !== studentId) continue;
        const a = assignments.get(r.assignmentId);
        if (!a) continue;
        let bestAttempt:
          | {
              id: string;
              score: number;
              totalPoints: number;
              percentage: number;
              submittedAt: string | null;
            }
          | undefined;
        if (a.examId) {
          for (const att of examAttempts.values()) {
            if (
              att.exam_id === a.examId &&
              att.user_id === studentId &&
              att.status === 'submitted'
            ) {
              if (!bestAttempt || att.percentage > bestAttempt.percentage) {
                bestAttempt = {
                  id: att.id,
                  score: att.score,
                  totalPoints: att.total_points,
                  percentage: att.percentage,
                  submittedAt: att.submitted_at,
                };
              }
            }
          }
        }
        out.push({
          id: a.id,
          recipientId: r.id,
          teacherId: a.teacherId,
          teacherName: a.teacherName,
          assignmentType: a.assignmentType,
          title: a.title,
          description: a.description,
          examId: a.examId,
          examSlug: a.examSlug,
          lessonUrl: a.lessonUrl,
          targetClass: a.targetClass,
          dueAt: a.dueAt,
          status: bestAttempt ? 'completed' : r.status,
          completedAt: r.completedAt ?? bestAttempt?.submittedAt ?? null,
          createdAt: a.createdAt,
          examAttemptId: bestAttempt?.id ?? null,
          examBestScore: bestAttempt?.score ?? null,
          examTotalPoints: bestAttempt?.totalPoints ?? null,
          examBestPercentage: bestAttempt?.percentage ?? null,
        });
      }
      return out.sort((x, y) => y.createdAt.localeCompare(x.createdAt));
    },

    async updateStudentAssignmentStatus(
      assignmentId: string,
      studentId: string,
      status: AssignmentStatus,
    ): Promise<boolean> {
      const key = `${assignmentId}::${studentId}`;
      const existing = assignmentRecipients.get(key);
      if (!existing) return false;
      assignmentRecipients.set(key, {
        ...existing,
        status,
        completedAt: status === 'completed' ? new Date().toISOString() : null,
      });
      return true;
    },

    async insertNotifications(items: readonly NotificationInsert[]): Promise<UserNotification[]> {
      const now = new Date().toISOString();
      const out: UserNotification[] = [];
      for (const item of items) {
        const record: UserNotification = {
          id: item.id,
          userId: item.userId,
          senderId: item.senderId,
          senderName: item.senderName,
          type: item.type,
          title: item.title,
          message: item.message,
          linkUrl: item.linkUrl,
          isRead: false,
          readAt: null,
          createdAt: now,
        };
        notifications.set(record.id, record);
        out.push(record);
      }
      return out;
    },

    async listUserNotifications(
      userId: string,
      limit = 30,
    ): Promise<{ items: UserNotification[]; unreadCount: number }> {
      const safeLimit = Math.max(1, Math.min(100, Math.floor(limit)));
      const all = [...notifications.values()]
        .filter((n) => n.userId === userId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return {
        items: all.slice(0, safeLimit),
        unreadCount: all.filter((n) => !n.isRead).length,
      };
    },

    async markNotificationRead(id: string, userId: string): Promise<boolean> {
      const existing = notifications.get(id);
      if (!existing || existing.userId !== userId) return false;
      notifications.set(id, {
        ...existing,
        isRead: true,
        readAt: existing.readAt ?? new Date().toISOString(),
      });
      return true;
    },

    async markAllNotificationsRead(userId: string): Promise<number> {
      let count = 0;
      const now = new Date().toISOString();
      for (const [id, n] of notifications.entries()) {
        if (n.userId === userId && !n.isRead) {
          notifications.set(id, { ...n, isRead: true, readAt: n.readAt ?? now });
          count += 1;
        }
      }
      return count;
    },

    async listLearningPage(userId, afterId, limit) {
      const rows = [...learningEvents.values()].filter((row) => row.user_id === userId);
      const start = rows.findIndex((row) => row.id === afterId) + 1;
      return rows.slice(start, start + limit);
    },
    async learningActivity(userId) {
      const dates = new Set<string>(),
        reads = new Set<string>(),
        practices = new Set<string>(),
        passed = new Set<string>();
      for (const row of learningEvents.values()) {
        if (row.user_id !== userId) continue;
        const ms = Date.parse(row.created_at);
        const date = Number.isFinite(ms)
          ? new Date(ms + 7 * 3600000).toISOString().slice(0, 10)
          : null;
        if (date) dates.add(date);
        if (row.kind === 'read') reads.add(row.target);
        if (row.kind === 'practice' && date) practices.add(date + ':' + row.target);
        if (row.kind === 'check' && (row.score_pct ?? 0) >= 80) passed.add(row.target);
      }
      return { dates: [...dates].sort(), stars: reads.size + 2 * practices.size + 5 * passed.size };
    },
    async listLearningEvents(userId: string, grade?: number): Promise<LearningEventRow[]> {
      const hasGrade = typeof grade === 'number' && Number.isInteger(grade);
      return [...learningEvents.values()]
        .filter((row) => row.user_id === userId && (!hasGrade || row.grade === grade))
        .sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
    },

    async upsertLearningEvents(
      items: readonly LearningEventInsert[],
    ): Promise<{ inserted: number }> {
      let inserted = 0;
      for (const item of items) {
        const key = `${item.userId}::${item.id}`;
        if (learningEvents.has(key)) continue;
        learningEvents.set(key, {
          id: item.id,
          user_id: item.userId,
          grade: item.grade,
          target: item.target,
          kind: item.kind,
          score_pct: item.scorePct,
          payload_json: item.payloadJson,
          created_at: item.createdAt,
        });
        inserted += 1;
      }
      return { inserted };
    },

    async getLearningStreak(userId: string): Promise<LearningStreakRow | null> {
      return learningStreaks.get(userId) ?? null;
    },

    async upsertLearningStreak(streak: LearningStreakUpsert): Promise<LearningStreakRow> {
      const row: LearningStreakRow = {
        user_id: streak.userId,
        stars: streak.stars,
        current_streak: streak.currentStreak,
        best_streak: streak.bestStreak,
        last_active_date: streak.lastActiveDate,
        updated_at: streak.updatedAt,
      };
      learningStreaks.set(streak.userId, row);
      return row;
    },

    async startArenaSession(session) {
      for (const [id, item] of arenaSessions) {
        if (item.expires_ms <= session.started_ms) arenaSessions.delete(id);
      }
      arenaSessions.set(session.id, session);
    },
    async getArenaSession(id) {
      return arenaSessions.get(id) ?? null;
    },
    async insertArenaRun(run: ArenaRunInsert): Promise<ArenaRunRow | null> {
      if (!arenaSessions.delete(run.id)) return null;
      const row: ArenaRunRow = {
        id: run.id,
        user_id: run.userId,
        nickname: run.nickname,
        grade: run.grade,
        format: run.format,
        mode: run.mode,
        seed: run.seed,
        score: run.score,
        correct_count: run.correctCount,
        total_count: run.totalCount,
        best_combo: run.bestCombo,
        duration_seconds: run.durationSeconds,
        created_at: run.createdAt,
      };
      arenaRuns.push(row);
      return row;
    },

    async listArenaLeaderboard(grade: string, format: string, limit = 20): Promise<ArenaRunRow[]> {
      const safeLimit = Math.max(1, Math.min(50, Math.floor(limit)));
      return arenaRuns
        .filter((r) => r.grade === grade && r.format === format)
        .sort(
          (a, b) =>
            b.score - a.score ||
            b.correct_count - a.correct_count ||
            a.duration_seconds - b.duration_seconds,
        )
        .slice(0, safeLimit);
    },

    async createArenaRoom(room: ArenaRoomInsert): Promise<ArenaRoomRow> {
      const row: ArenaRoomRow = {
        id: room.id,
        pin_code: room.pinCode,
        host_user_id: room.hostUserId,
        title: room.title,
        grade: room.grade,
        format: room.format,
        questions_json: room.questionsJson,
        status: room.status,
        current_index: room.currentIndex,
        question_started_at: room.questionStartedAt,
        created_at: room.createdAt,
        expires_at: room.expiresAt,
      };
      arenaRooms.set(room.pinCode, row);
      return row;
    },

    async getArenaRoomByPin(pinCode: string): Promise<ArenaRoomRow | null> {
      return arenaRooms.get(pinCode) ?? null;
    },

    async updateArenaRoomState(
      pinCode: string,
      patch: { status?: ArenaRoomStatus; currentIndex?: number; questionStartedAt?: string | null },
    ): Promise<ArenaRoomRow | null> {
      const current = arenaRooms.get(pinCode);
      if (!current) return null;
      const updated: ArenaRoomRow = {
        ...current,
        status: patch.status ?? current.status,
        current_index: patch.currentIndex ?? current.current_index,
        question_started_at:
          patch.questionStartedAt !== undefined
            ? patch.questionStartedAt
            : current.question_started_at,
      };
      arenaRooms.set(pinCode, updated);
      return updated;
    },

    async insertArenaRoomPlayer(player: ArenaRoomPlayerInsert): Promise<ArenaRoomPlayerRow> {
      const row: ArenaRoomPlayerRow = {
        id: player.id,
        room_id: player.roomId,
        nickname: player.nickname,
        avatar: player.avatar,
        score: 0,
        combo: 0,
        last_answered_idx: -1,
        joined_at: player.joinedAt,
      };
      arenaRoomPlayers.set(player.id, row);
      return row;
    },

    async listArenaRoomPlayers(roomId: string): Promise<ArenaRoomPlayerRow[]> {
      return [...arenaRoomPlayers.values()]
        .filter((p) => p.room_id === roomId)
        .sort((a, b) => b.score - a.score || a.joined_at.localeCompare(b.joined_at));
    },

    async getArenaRoomPlayerById(playerId: string): Promise<ArenaRoomPlayerRow | null> {
      return arenaRoomPlayers.get(playerId) ?? null;
    },

    async recordArenaPlayerAnswer(
      playerId: string,
      questionIdx: number,
      pointsDelta: number,
      isCorrect: boolean,
    ): Promise<{ ok: boolean; player: ArenaRoomPlayerRow | null }> {
      const existing = arenaRoomPlayers.get(playerId);
      if (!existing || existing.last_answered_idx >= questionIdx) {
        return { ok: false, player: existing ?? null };
      }
      const updated: ArenaRoomPlayerRow = {
        ...existing,
        score: existing.score + pointsDelta,
        combo: isCorrect ? existing.combo + 1 : 0,
        last_answered_idx: questionIdx,
      };
      arenaRoomPlayers.set(playerId, updated);
      return { ok: true, player: updated };
    },

    async listCommunityPosts(options: CommunityPostListOptions) {
      let filtered = [...communityPosts.values()];

      if (options.postType) {
        filtered = filtered.filter((p) => p.post_type === options.postType);
      }
      if (options.grade) {
        filtered = filtered.filter((p) => p.grade === options.grade);
      }
      if (options.authorRole === 'staff') {
        filtered = filtered.filter((p) => p.author_role === 'admin' || p.author_role === 'teacher');
      } else if (options.authorRole) {
        filtered = filtered.filter((p) => p.author_role === options.authorRole);
      }
      if (options.solved !== undefined) {
        const expected = options.solved ? 1 : 0;
        filtered = filtered.filter((p) => p.is_solved === expected);
      }
      if (options.tag) {
        const wanted = options.tag.toLowerCase();
        filtered = filtered.filter((p) => {
          try {
            const tags = JSON.parse(p.tags_json) as unknown;
            return Array.isArray(tags) && tags.some((t) => String(t).toLowerCase() === wanted);
          } catch {
            return false;
          }
        });
      }
      if (options.search) {
        const q = options.search.toLowerCase();
        filtered = filtered.filter(
          (p) =>
            p.title.toLowerCase().includes(q) ||
            p.body_md.toLowerCase().includes(q) ||
            p.topic.toLowerCase().includes(q),
        );
      }
      if (options.contextType) {
        filtered = filtered.filter((p) => p.context_type === options.contextType);
      }
      if (options.contextRef) {
        filtered = filtered.filter((p) => p.context_ref === options.contextRef);
      }

      filtered.sort((a, b) => {
        if (b.is_pinned !== a.is_pinned) return b.is_pinned - a.is_pinned;
        if (options.sort === 'top' && b.upvote_count !== a.upvote_count) {
          return b.upvote_count - a.upvote_count;
        }
        if (options.sort === 'discussed' && b.comment_count !== a.comment_count) {
          return b.comment_count - a.comment_count;
        }
        return b.created_at.localeCompare(a.created_at);
      });

      const total = filtered.length;
      const offset = (options.page - 1) * options.pageSize;
      const rows = filtered.slice(offset, offset + options.pageSize);
      const upvotedPostIds = options.viewerUserId
        ? rows
            .filter((r) => communityPostVotes.has(postVoteKey(r.id, options.viewerUserId!)))
            .map((r) => r.id)
        : [];

      return { rows, total, upvotedPostIds };
    },

    async getCommunityPostBySlugOrId(slugOrId: string, viewerUserId?: string | null) {
      let matched: CommunityPostRow | undefined = communityPosts.get(slugOrId);
      if (!matched) {
        for (const row of communityPosts.values()) {
          if (row.slug === slugOrId) {
            matched = row;
            break;
          }
        }
      }
      if (!matched) return null;
      const viewerUpvoted = viewerUserId
        ? communityPostVotes.has(postVoteKey(matched.id, viewerUserId))
        : false;
      return { row: matched, viewerUpvoted };
    },

    async incrementCommunityPostViewCount(id: string) {
      const existing = communityPosts.get(id);
      if (!existing) return;
      communityPosts.set(id, { ...existing, view_count: existing.view_count + 1 });
    },

    async insertCommunityPost(post: CommunityPostInsert): Promise<CommunityPostRow> {
      const now = new Date().toISOString();
      const row: CommunityPostRow = {
        id: post.id,
        slug: post.slug,
        post_type: post.postType,
        title: post.title,
        body_md: post.bodyMd,
        hint_md: post.hintMd,
        solution_md: post.solutionMd,
        grade: post.grade,
        topic: post.topic,
        difficulty: post.difficulty,
        tags_json: post.tagsJson,
        image_url: post.imageUrl,
        context_type: post.contextType,
        context_ref: post.contextRef,
        context_title: post.contextTitle,
        author_id: post.authorId,
        author_name: post.authorName,
        author_role: post.authorRole,
        author_class: post.authorClass,
        is_pinned: post.isPinned,
        is_locked: 0,
        is_solved: 0,
        accepted_comment_id: null,
        upvote_count: 0,
        comment_count: 0,
        view_count: 0,
        created_at: now,
        updated_at: now,
      };
      communityPosts.set(row.id, row);
      return row;
    },

    async updateCommunityPost(id: string, patch: CommunityPostUpdate) {
      const existing = communityPosts.get(id);
      if (!existing) return null;
      const updated: CommunityPostRow = {
        ...existing,
        post_type: patch.postType ?? existing.post_type,
        title: patch.title ?? existing.title,
        body_md: patch.bodyMd ?? existing.body_md,
        hint_md: patch.hintMd ?? existing.hint_md,
        solution_md: patch.solutionMd ?? existing.solution_md,
        grade: patch.grade ?? existing.grade,
        topic: patch.topic ?? existing.topic,
        difficulty: patch.difficulty ?? existing.difficulty,
        tags_json: patch.tagsJson ?? existing.tags_json,
        image_url: patch.imageUrl !== undefined ? patch.imageUrl : existing.image_url,
        is_pinned: patch.isPinned ?? existing.is_pinned,
        is_locked: patch.isLocked ?? existing.is_locked,
        updated_at: new Date().toISOString(),
      };
      communityPosts.set(id, updated);
      return updated;
    },

    async deleteCommunityPost(id: string) {
      const existed = communityPosts.delete(id);
      if (!existed) return false;

      for (const key of [...communityPostVotes]) {
        if (key.startsWith(`${id}::`)) communityPostVotes.delete(key);
      }
      for (const [commentId, c] of [...communityComments.entries()]) {
        if (c.post_id === id) {
          communityComments.delete(commentId);
          for (const key of [...communityCommentVotes]) {
            if (key.startsWith(`${commentId}::`)) communityCommentVotes.delete(key);
          }
        }
      }
      return true;
    },

    async toggleCommunityPostVote(postId: string, userId: string) {
      const post = communityPosts.get(postId);
      if (!post) return null;
      const key = postVoteKey(postId, userId);
      let upvoted: boolean;
      if (communityPostVotes.has(key)) {
        communityPostVotes.delete(key);
        upvoted = false;
      } else {
        communityPostVotes.add(key);
        upvoted = true;
      }
      let upvoteCount = 0;
      for (const vote of communityPostVotes) {
        if (vote.startsWith(`${postId}::`)) upvoteCount += 1;
      }
      communityPosts.set(postId, { ...post, upvote_count: upvoteCount });
      return { upvoted, upvoteCount };
    },

    async listCommunityComments(postId: string, viewerUserId?: string | null) {
      const rows = [...communityComments.values()]
        .filter((c) => c.post_id === postId)
        .sort((a, b) => a.created_at.localeCompare(b.created_at));
      const upvotedCommentIds = viewerUserId
        ? rows
            .filter((c) => communityCommentVotes.has(commentVoteKey(c.id, viewerUserId)))
            .map((c) => c.id)
        : [];
      return { rows, upvotedCommentIds };
    },

    async getCommunityCommentById(id: string) {
      return communityComments.get(id) ?? null;
    },

    async insertCommunityComment(comment: CommunityCommentInsert): Promise<CommunityCommentRow> {
      const now = new Date().toISOString();
      const row: CommunityCommentRow = {
        id: comment.id,
        post_id: comment.postId,
        parent_id: comment.parentId,
        comment_type: comment.commentType,
        body_md: comment.bodyMd,
        image_url: comment.imageUrl,
        is_spoiler: comment.isSpoiler,
        is_accepted: 0,
        author_id: comment.authorId,
        author_name: comment.authorName,
        author_role: comment.authorRole,
        author_class: comment.authorClass,
        upvote_count: 0,
        created_at: now,
        updated_at: now,
      };
      communityComments.set(row.id, row);

      const post = communityPosts.get(comment.postId);
      if (post) {
        const count = [...communityComments.values()].filter((c) => c.post_id === post.id).length;
        communityPosts.set(post.id, { ...post, comment_count: count, updated_at: now });
      }
      return row;
    },

    async updateCommunityComment(id: string, patch: CommunityCommentUpdate) {
      const existing = communityComments.get(id);
      if (!existing) return null;
      const updated: CommunityCommentRow = {
        ...existing,
        comment_type: patch.commentType ?? existing.comment_type,
        body_md: patch.bodyMd ?? existing.body_md,
        image_url: patch.imageUrl !== undefined ? patch.imageUrl : existing.image_url,
        is_spoiler: patch.isSpoiler ?? existing.is_spoiler,
        updated_at: new Date().toISOString(),
      };
      communityComments.set(id, updated);
      return updated;
    },

    async deleteCommunityComment(id: string) {
      const existing = communityComments.get(id);
      if (!existing) return { deleted: false, postId: null };

      const toDelete = new Set<string>([id]);
      for (const c of communityComments.values()) {
        if (c.parent_id === id) toDelete.add(c.id);
      }

      for (const cid of toDelete) {
        communityComments.delete(cid);
        for (const key of [...communityCommentVotes]) {
          if (key.startsWith(`${cid}::`)) communityCommentVotes.delete(key);
        }
      }

      const post = communityPosts.get(existing.post_id);
      if (post) {
        const count = [...communityComments.values()].filter((c) => c.post_id === post.id).length;
        const acceptedStillExists =
          post.accepted_comment_id !== null && communityComments.has(post.accepted_comment_id);
        communityPosts.set(post.id, {
          ...post,
          comment_count: count,
          is_solved: acceptedStillExists ? post.is_solved : 0,
          accepted_comment_id: acceptedStillExists ? post.accepted_comment_id : null,
        });
      }

      return { deleted: true, postId: existing.post_id };
    },

    async toggleCommunityCommentVote(commentId: string, userId: string) {
      const comment = communityComments.get(commentId);
      if (!comment) return null;
      const key = commentVoteKey(commentId, userId);
      let upvoted: boolean;
      if (communityCommentVotes.has(key)) {
        communityCommentVotes.delete(key);
        upvoted = false;
      } else {
        communityCommentVotes.add(key);
        upvoted = true;
      }
      let upvoteCount = 0;
      for (const vote of communityCommentVotes) {
        if (vote.startsWith(`${commentId}::`)) upvoteCount += 1;
      }
      communityComments.set(commentId, { ...comment, upvote_count: upvoteCount });
      return { upvoted, upvoteCount };
    },

    async setCommunityAcceptedComment(postId: string, commentId: string | null) {
      const post = communityPosts.get(postId);
      if (!post) return { post: null, comment: null };

      for (const [cid, c] of [...communityComments.entries()]) {
        if (c.post_id === postId && c.is_accepted !== 0) {
          communityComments.set(cid, { ...c, is_accepted: 0 });
        }
      }

      let acceptedComment: CommunityCommentRow | null = null;
      if (commentId) {
        const target = communityComments.get(commentId);
        if (!target || target.post_id !== postId) {
          return { post, comment: null };
        }
        acceptedComment = { ...target, is_accepted: 1 };
        communityComments.set(commentId, acceptedComment);
      }

      const now = new Date().toISOString();
      const updatedPost: CommunityPostRow = {
        ...post,
        accepted_comment_id: commentId,
        is_solved: commentId ? 1 : 0,
        updated_at: now,
      };
      communityPosts.set(postId, updatedPost);
      return { post: updatedPost, comment: acceptedComment };
    },

    async listDiscoveryMedia(grade?: number): Promise<DiscoveryMediaRow[]> {
      const items = [...discoveryMedia.values()];
      const filtered = grade !== undefined ? items.filter((r) => r.grade === grade) : items;
      return filtered.sort((a, b) => a.grade - b.grade || a.slug.localeCompare(b.slug));
    },

    async upsertDiscoveryMedia(item: DiscoveryMediaUpsert): Promise<DiscoveryMediaRow> {
      const row: DiscoveryMediaRow = {
        slug: item.slug,
        kind: item.kind,
        grade: item.grade,
        provider: item.provider,
        source_id: item.sourceId,
        poster_url: item.posterUrl,
        captions_url: item.captionsUrl,
        updated_by: item.updatedBy,
        updated_at: new Date().toISOString(),
      };
      discoveryMedia.set(item.slug, row);
      return row;
    },

    async deleteDiscoveryMedia(slug: string): Promise<boolean> {
      return discoveryMedia.delete(slug);
    },

    async listSolveHistory(
      userId: string,
      options: { favoritesOnly?: boolean; limit?: number } = {},
    ): Promise<SolveHistoryRow[]> {
      const limit = Math.max(1, Math.min(200, options.limit ?? 100));
      return [...solveHistory.values()]
        .filter((r) => r.user_id === userId && (!options.favoritesOnly || r.is_favorite === 1))
        .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
        .slice(0, limit);
    },

    async upsertSolveHistory(item: SolveHistoryUpsert): Promise<SolveHistoryRow> {
      const now = new Date().toISOString();
      const existing = solveHistory.get(item.id);
      // Không ghi đè bản ghi của người dùng khác nếu trùng ID.
      if (existing && existing.user_id !== item.userId) {
        return {
          id: item.id,
          user_id: item.userId,
          query: item.query,
          interpreted_as: item.interpretedAs,
          result_value: item.resultValue,
          result_latex: item.resultLatex,
          topic: item.topic,
          is_favorite: item.isFavorite,
          created_at: item.createdAt || now,
          updated_at: item.updatedAt || now,
        };
      }
      const row: SolveHistoryRow = {
        id: item.id,
        user_id: item.userId,
        query: item.query,
        interpreted_as: item.interpretedAs,
        result_value: item.resultValue,
        result_latex: item.resultLatex,
        topic: item.topic,
        is_favorite: item.isFavorite,
        created_at: existing?.created_at ?? item.createdAt ?? now,
        updated_at: item.updatedAt ?? now,
      };
      solveHistory.set(item.id, row);
      return row;
    },

    async toggleSolveHistoryFavorite(
      id: string,
      userId: string,
      isFavorite: boolean,
    ): Promise<SolveHistoryRow | null> {
      const existing = solveHistory.get(id);
      if (!existing || existing.user_id !== userId) return null;
      const updated: SolveHistoryRow = {
        ...existing,
        is_favorite: isFavorite ? 1 : 0,
        updated_at: new Date().toISOString(),
      };
      solveHistory.set(id, updated);
      return updated;
    },

    async deleteSolveHistoryItem(id: string, userId: string): Promise<boolean> {
      const existing = solveHistory.get(id);
      if (!existing || existing.user_id !== userId) return false;
      return solveHistory.delete(id);
    },
  };
}
