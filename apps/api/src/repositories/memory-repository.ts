import {
  TEACHER_PRIVATE_BANK_SOURCE,
  type AdminOverviewStats,
  type AdminSubmissionSummary,
  type AssignmentRecipientSummary,
  type AssignmentStatus,
  type AssignmentType,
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
  const arenaRuns: ArenaRunRow[] = [];
  const arenaRooms = new Map<string, ArenaRoomRow>();
  const arenaRoomPlayers = new Map<string, ArenaRoomPlayerRow>();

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
        .map(({ questions_json: _q, ...summary }) => summary);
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

    async listLinkedExamIdsByBankQuestion(sourceBank: 'hoc_io_vn' | 'd1', bankQuestionId: number) {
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

    async countAttemptsForExamActor(examId: string, userId: string | null, studentEmail: string) {
      let count = 0;
      const normalizedEmail = studentEmail.trim().toLowerCase();
      for (const attempt of examAttempts.values()) {
        if (attempt.exam_id !== examId || attempt.status !== 'submitted') continue;
        if (userId && attempt.user_id === userId) {
          count += 1;
        } else if (
          !userId &&
          normalizedEmail &&
          attempt.student_email.toLowerCase() === normalizedEmail
        ) {
          count += 1;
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
            if (!ownerId || q.source !== TEACHER_PRIVATE_BANK_SOURCE || q.created_by !== ownerId) {
              return false;
            }
          } else if (q.source === TEACHER_PRIVATE_BANK_SOURCE) {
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

      const sharedBankCount = [...bankQuestions.values()].filter(
        (q) => q.source !== TEACHER_PRIVATE_BANK_SOURCE,
      ).length;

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

    async insertArenaRun(run: ArenaRunInsert): Promise<ArenaRunRow> {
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
  };
}
