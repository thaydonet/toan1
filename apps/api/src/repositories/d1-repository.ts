import {
  TEACHER_PRIVATE_BANK_SOURCE,
  type AdminOverviewStats,
  type AdminSubmissionSummary,
  type AssignmentRecipientSummary,
  type AssignmentStatus,
  type AssignmentType,
  type ExamDifficulty,
  type ExamQuestionType,
  type NotificationType,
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
  CommunityCommentInsert,
  CommunityCommentRow,
  CommunityCommentUpdate,
  CommunityPostInsert,
  CommunityPostListOptions,
  CommunityPostRow,
  CommunityPostUpdate,
  ExamAttemptComplete,
  ExamAttemptInsert,
  ExamAttemptRow,
  ExamBankQuestionLink,
  ExamInsert,
  ExamRow,
  ExamSummaryRow,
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
  QuizBankStatsRow,
  QuizBankSubjectRow,
  QuizBankTypeCountsRow,
  SessionInsert,
  SessionWithUser,
  TeacherStudentRow,
  Toan1Repository,
  UserInsert,
  UserRow,
  UserUpdate,
} from './types.js';

const DYNAMIC_QUESTION_RE = /\{tinh:|iff\(|![a-zA-Z_][a-zA-Z0-9_]*(?::[^!]+|\([^!)]+\))?!/;

const EXAM_SUMMARY_COLUMN_LIST = [
  'id',
  'slug',
  'title',
  'description',
  'grade',
  'subject',
  'source_type',
  'question_count',
  'mcq_count',
  'msq_count',
  'sa_count',
  'tl_count',
  'time_limit_minutes',
  'max_attempts',
  'shuffle_questions',
  'shuffle_options',
  'show_results_mode',
  'show_correct_answers',
  'is_official_exam',
  'open_at',
  'close_at',
  'exam_config_json',
  'password_hash',
  'status',
  'is_public',
  'created_by',
  'created_by_name',
  'view_count',
  'created_at',
  'updated_at',
] as const;

const EXAM_SUMMARY_COLS = EXAM_SUMMARY_COLUMN_LIST.join(', ');
const EXAM_SUMMARY_COLS_ALIASED = EXAM_SUMMARY_COLUMN_LIST.map((col) => `e.${col}`).join(', ');

function slugifySegment(text: string, fallback: string): string {
  const slug = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return slug || fallback;
}

function extractGradeNumber(gradeLabel: string): number | null {
  const match = /\b(1[0-2]|[1-9])\b/.exec(gradeLabel);
  return match?.[1] ? Number(match[1]) : null;
}

function isDynamicQuestionText(fields: readonly string[]): number {
  return DYNAMIC_QUESTION_RE.test(fields.join(' ')) ? 1 : 0;
}

function normalizeCommunityPostRow(row: CommunityPostRow): CommunityPostRow {
  return {
    ...row,
    is_pinned: Number(row.is_pinned),
    is_locked: Number(row.is_locked),
    is_solved: Number(row.is_solved),
    upvote_count: Number(row.upvote_count),
    comment_count: Number(row.comment_count),
    view_count: Number(row.view_count),
  };
}

function normalizeCommunityCommentRow(row: CommunityCommentRow): CommunityCommentRow {
  return {
    ...row,
    is_spoiler: Number(row.is_spoiler),
    is_accepted: Number(row.is_accepted),
    upvote_count: Number(row.upvote_count),
  };
}

function escapeSqlLike(value: string): string {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

async function ensureQuestionTypeId(
  db: D1Database,
  params: {
    questionTypeId?: number;
    grade: string;
    chapter: string;
    lesson: string;
    questionType?: string;
    createdBy: string | null;
    now: string;
  },
): Promise<{ id: number; questionType: string }> {
  const fallbackQType = (params.questionType ?? '').trim() || 'Mặc định';

  if (params.questionTypeId && params.questionTypeId > 0) {
    const existingQt = await db
      .prepare(`SELECT id, name FROM question_types WHERE id = ? LIMIT 1`)
      .bind(params.questionTypeId)
      .first<{ id: number; name: string }>();
    if (existingQt) {
      return { id: Number(existingQt.id), questionType: existingQt.name };
    }
  }

  const subjectName = params.grade.trim() || 'Toán 12';
  const subjectSlug = slugifySegment(subjectName, 'toan');
  const gradeNum = extractGradeNumber(subjectName);
  let existingSub = await db
    .prepare(`SELECT id, is_active FROM subjects WHERE slug = ? LIMIT 1`)
    .bind(subjectSlug)
    .first<{ id: number; is_active: number }>();

  if (!existingSub && gradeNum !== null) {
    existingSub = await db
      .prepare(
        `SELECT id, is_active FROM subjects
         WHERE grade = ? AND is_active = 1
         ORDER BY display_order ASC, id ASC
         LIMIT 1`,
      )
      .bind(gradeNum)
      .first<{ id: number; is_active: number }>();
  }

  let subjectId: number;
  if (existingSub) {
    subjectId = Number(existingSub.id);
    if (Number(existingSub.is_active) === 0) {
      await db
        .prepare(`UPDATE subjects SET is_active = 1, updated_at = ? WHERE id = ?`)
        .bind(params.now, subjectId)
        .run();
    }
  } else {
    const res = await db
      .prepare(
        `INSERT INTO subjects (name, slug, grade, is_active, created_at, updated_at, code)
         VALUES (?, ?, ?, 1, ?, ?, '')`,
      )
      .bind(subjectName, subjectSlug, gradeNum, params.now, params.now)
      .run();
    subjectId = Number(res.meta.last_row_id);
  }

  const chapterName = params.chapter.trim() || 'Chung';
  const chapterSlug = slugifySegment(chapterName, 'chung');
  const existingChap = await db
    .prepare(`SELECT id, is_active FROM chapters WHERE subject_id = ? AND slug = ? LIMIT 1`)
    .bind(subjectId, chapterSlug)
    .first<{ id: number; is_active: number }>();

  let chapterId: number;
  if (existingChap) {
    chapterId = Number(existingChap.id);
    if (Number(existingChap.is_active) === 0) {
      await db
        .prepare(`UPDATE chapters SET is_active = 1, updated_at = ? WHERE id = ?`)
        .bind(params.now, chapterId)
        .run();
    }
  } else {
    const res = await db
      .prepare(
        `INSERT INTO chapters (subject_id, name, slug, is_active, created_at, updated_at, code)
         VALUES (?, ?, ?, 1, ?, ?, '')`,
      )
      .bind(subjectId, chapterName, chapterSlug, params.now, params.now)
      .run();
    chapterId = Number(res.meta.last_row_id);
  }

  const lessonName = params.lesson.trim() || 'Chung';
  const lessonSlug = slugifySegment(lessonName, 'chung');
  const existingLesson = await db
    .prepare(`SELECT id, is_active FROM lessons WHERE chapter_id = ? AND slug = ? LIMIT 1`)
    .bind(chapterId, lessonSlug)
    .first<{ id: number; is_active: number }>();

  let lessonId: number;
  if (existingLesson) {
    lessonId = Number(existingLesson.id);
    if (Number(existingLesson.is_active) === 0) {
      await db
        .prepare(`UPDATE lessons SET is_active = 1, updated_at = ? WHERE id = ?`)
        .bind(params.now, lessonId)
        .run();
    }
  } else {
    const res = await db
      .prepare(
        `INSERT INTO lessons (chapter_id, name, slug, is_active, created_at, updated_at, code, is_published, created_by)
         VALUES (?, ?, ?, 1, ?, ?, '', 1, ?)`,
      )
      .bind(chapterId, lessonName, lessonSlug, params.now, params.now, params.createdBy)
      .run();
    lessonId = Number(res.meta.last_row_id);
  }

  const qTypeSlug = slugifySegment(fallbackQType, 'mac-dinh');
  const existingQType = await db
    .prepare(`SELECT id, is_active FROM question_types WHERE lesson_id = ? AND slug = ? LIMIT 1`)
    .bind(lessonId, qTypeSlug)
    .first<{ id: number; is_active: number }>();

  if (existingQType) {
    const qtId = Number(existingQType.id);
    if (Number(existingQType.is_active) === 0) {
      await db
        .prepare(`UPDATE question_types SET is_active = 1, updated_at = ? WHERE id = ?`)
        .bind(params.now, qtId)
        .run();
    }
    return { id: qtId, questionType: fallbackQType };
  }

  const res = await db
    .prepare(
      `INSERT INTO question_types (lesson_id, name, slug, is_active, created_at, updated_at, code)
       VALUES (?, ?, ?, 1, ?, ?, '')`,
    )
    .bind(lessonId, fallbackQType, qTypeSlug, params.now, params.now)
    .run();
  return { id: Number(res.meta.last_row_id), questionType: fallbackQType };
}

export function createD1Repository(db: D1Database): Toan1Repository {
  return {
    async listPublishedExperiences(typeFilter?: string): Promise<ExperienceRow[]> {
      if (typeFilter) {
        const res = await db
          .prepare(
            `SELECT id, slug, title, summary, type, level, manifest_json, status
             FROM experiences
             WHERE status = 'published' AND type = ?
             ORDER BY title ASC`,
          )
          .bind(typeFilter)
          .all<ExperienceRow>();
        return res.results;
      }

      const res = await db
        .prepare(
          `SELECT id, slug, title, summary, type, level, manifest_json, status
           FROM experiences
           WHERE status = 'published'
           ORDER BY title ASC`,
        )
        .all<ExperienceRow>();
      return res.results;
    },

    async experienceExists(id: string): Promise<boolean> {
      const row = await db
        .prepare(`SELECT id FROM experiences WHERE id = ? LIMIT 1`)
        .bind(id)
        .first<{ id: string }>();
      return Boolean(row);
    },

    async getTodayChallenge(): Promise<ChallengeRow | null> {
      const row = await db
        .prepare(
          `SELECT id, slug, title, prompt_md, answer_config_json, difficulty, publish_at, status
           FROM challenges
           WHERE status = 'published'
           ORDER BY publish_at DESC, created_at DESC
           LIMIT 1`,
        )
        .first<ChallengeRow>();
      return row ?? null;
    },

    async getChallengeById(id: string): Promise<ChallengeRow | null> {
      const row = await db
        .prepare(
          `SELECT id, slug, title, prompt_md, answer_config_json, difficulty, publish_at, status
           FROM challenges
           WHERE id = ? AND status = 'published'
           LIMIT 1`,
        )
        .bind(id)
        .first<ChallengeRow>();
      return row ?? null;
    },

    async insertAttempt(attempt: AttemptInsert): Promise<void> {
      await db
        .prepare(
          `INSERT INTO attempts (id, challenge_id, anonymous_session_id, answer_json, is_correct, score, duration_ms)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          attempt.id,
          attempt.challengeId,
          attempt.anonymousSessionId,
          attempt.answerJson,
          attempt.isCorrect,
          attempt.score,
          attempt.durationMs,
        )
        .run();
    },

    async insertFeedback(feedback: FeedbackInsert): Promise<void> {
      await db
        .prepare(
          `INSERT INTO feedback (id, experience_id, category, message, contact)
           VALUES (?, ?, ?, ?, ?)`,
        )
        .bind(
          feedback.id,
          feedback.experienceId,
          feedback.category,
          feedback.message,
          feedback.contact,
        )
        .run();
    },

    async insertProject(project: ProjectInsert): Promise<ProjectRow> {
      await db
        .prepare(
          `INSERT INTO projects (id, anonymous_session_id, slug, title, project_type, config_json, visibility, schema_version)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          project.id,
          project.anonymousSessionId,
          project.slug,
          project.title,
          project.projectType,
          project.configJson,
          project.visibility,
          project.schemaVersion,
        )
        .run();

      return {
        id: project.id,
        slug: project.slug,
        title: project.title,
        project_type: project.projectType,
        config_json: project.configJson,
        visibility: project.visibility,
        schema_version: project.schemaVersion,
        created_at: new Date().toISOString(),
      };
    },

    async getShareableProjectById(id: string): Promise<ProjectRow | null> {
      const row = await db
        .prepare(
          `SELECT id, slug, title, project_type, config_json, visibility, schema_version, created_at
           FROM projects
           WHERE id = ? AND visibility IN ('unlisted', 'public')
           LIMIT 1`,
        )
        .bind(id)
        .first<ProjectRow>();
      return row ?? null;
    },

    async countUsers(): Promise<number> {
      const row = await db.prepare(`SELECT COUNT(*) AS cnt FROM users`).first<{ cnt: number }>();
      return Number(row?.cnt ?? 0);
    },

    async getUserByEmail(email: string): Promise<UserRow | null> {
      const row = await db
        .prepare(
          `SELECT id, email, full_name, password_hash, role, student_class, student_code, email_verified, is_active, created_at, updated_at
           FROM users
           WHERE lower(email) = lower(?)
           LIMIT 1`,
        )
        .bind(email.trim())
        .first<UserRow>();
      return row ?? null;
    },

    async getUserById(id: string): Promise<UserRow | null> {
      const row = await db
        .prepare(
          `SELECT id, email, full_name, password_hash, role, student_class, student_code, email_verified, is_active, created_at, updated_at
           FROM users
           WHERE id = ?
           LIMIT 1`,
        )
        .bind(id)
        .first<UserRow>();
      return row ?? null;
    },

    async insertUser(user: UserInsert): Promise<UserRow> {
      const now = new Date().toISOString();
      const emailVerified = user.emailVerified ?? 1;
      await db
        .prepare(
          `INSERT INTO users (id, email, full_name, password_hash, role, student_class, student_code, email_verified, is_active, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
        )
        .bind(
          user.id,
          user.email.trim().toLowerCase(),
          user.fullName,
          user.passwordHash,
          user.role,
          user.studentClass,
          user.studentCode,
          emailVerified,
          now,
          now,
        )
        .run();

      return {
        id: user.id,
        email: user.email.trim().toLowerCase(),
        full_name: user.fullName,
        password_hash: user.passwordHash,
        role: user.role,
        student_class: user.studentClass,
        student_code: user.studentCode,
        email_verified: emailVerified,
        is_active: 1,
        created_at: now,
        updated_at: now,
      };
    },

    async listUsers(): Promise<UserRow[]> {
      const res = await db
        .prepare(
          `SELECT id, email, full_name, password_hash, role, student_class, student_code, email_verified, is_active, created_at, updated_at
           FROM users
           ORDER BY created_at DESC`,
        )
        .all<UserRow>();
      return res.results;
    },

    async updateUser(id: string, patch: UserUpdate): Promise<UserRow | null> {
      const existing = await this.getUserById(id);
      if (!existing) return null;

      const now = new Date().toISOString();
      const fullName = patch.fullName ?? existing.full_name;
      const role = patch.role ?? existing.role;
      const studentClass = patch.studentClass ?? existing.student_class;
      const studentCode = patch.studentCode ?? existing.student_code;
      const emailVerified = patch.emailVerified ?? existing.email_verified ?? 1;
      const isActive = patch.isActive ?? existing.is_active;
      const passwordHash = patch.passwordHash ?? existing.password_hash;

      await db
        .prepare(
          `UPDATE users
           SET full_name = ?, role = ?, student_class = ?, student_code = ?, email_verified = ?, is_active = ?, password_hash = ?, updated_at = ?
           WHERE id = ?`,
        )
        .bind(
          fullName,
          role,
          studentClass,
          studentCode,
          emailVerified,
          isActive,
          passwordHash,
          now,
          id,
        )
        .run();

      return {
        ...existing,
        full_name: fullName,
        role,
        student_class: studentClass,
        student_code: studentCode,
        email_verified: emailVerified,
        is_active: isActive,
        password_hash: passwordHash,
        updated_at: now,
      };
    },

    async deleteUser(id: string): Promise<boolean> {
      const res = await db.prepare(`DELETE FROM users WHERE id = ?`).bind(id).run();
      return (res.meta.changes ?? 0) > 0;
    },

    async insertSession(session: SessionInsert): Promise<void> {
      await db
        .prepare(
          `INSERT INTO sessions (id, user_id, token_hash, expires_at)
           VALUES (?, ?, ?, ?)`,
        )
        .bind(session.id, session.userId, session.tokenHash, session.expiresAt)
        .run();
    },

    async getSessionWithUserByTokenHash(tokenHash: string): Promise<SessionWithUser | null> {
      const row = await db
        .prepare(
          `SELECT
             s.id AS session_id,
             s.expires_at AS session_expires_at,
             u.id,
             u.email,
             u.full_name,
             u.password_hash,
             u.role,
             u.student_class,
             u.student_code,
             u.email_verified,
             u.is_active,
             u.created_at,
             u.updated_at
           FROM sessions s
           INNER JOIN users u ON u.id = s.user_id
           WHERE s.token_hash = ?
           LIMIT 1`,
        )
        .bind(tokenHash)
        .first<
          UserRow & {
            session_id: string;
            session_expires_at: string;
          }
        >();

      if (!row) return null;
      return {
        sessionId: row.session_id,
        expiresAt: row.session_expires_at,
        user: {
          id: row.id,
          email: row.email,
          full_name: row.full_name,
          password_hash: row.password_hash,
          role: row.role,
          student_class: row.student_class,
          student_code: row.student_code ?? '',
          email_verified: row.email_verified ?? 1,
          is_active: row.is_active,
          created_at: row.created_at,
          updated_at: row.updated_at,
        },
      };
    },

    async deleteSessionByTokenHash(tokenHash: string): Promise<void> {
      await db.prepare(`DELETE FROM sessions WHERE token_hash = ?`).bind(tokenHash).run();
    },

    async deleteSessionsByUserId(userId: string): Promise<void> {
      await db.prepare(`DELETE FROM sessions WHERE user_id = ?`).bind(userId).run();
    },

    async insertAuthToken(token: AuthTokenInsert): Promise<void> {
      const now = new Date().toISOString();
      await db
        .prepare(
          `INSERT INTO auth_tokens (id, user_id, token_hash, purpose, expires_at, created_at)
           VALUES (?, ?, ?, ?, ?, ?)`,
        )
        .bind(token.id, token.userId, token.tokenHash, token.purpose, token.expiresAt, now)
        .run();
    },

    async getAuthTokenByHash(
      tokenHash: string,
      purpose: AuthTokenPurpose,
    ): Promise<AuthTokenRow | null> {
      const row = await db
        .prepare(
          `SELECT id, user_id, token_hash, purpose, expires_at, used_at, created_at
           FROM auth_tokens
           WHERE token_hash = ? AND purpose = ?
           LIMIT 1`,
        )
        .bind(tokenHash, purpose)
        .first<AuthTokenRow>();
      return row ?? null;
    },

    async markAuthTokenUsed(id: string, usedAt: string): Promise<void> {
      await db.prepare(`UPDATE auth_tokens SET used_at = ? WHERE id = ?`).bind(usedAt, id).run();
    },

    async invalidateAuthTokensForUser(userId: string, purpose: AuthTokenPurpose): Promise<void> {
      const now = new Date().toISOString();
      await db
        .prepare(
          `UPDATE auth_tokens
           SET used_at = ?
           WHERE user_id = ? AND purpose = ? AND used_at IS NULL`,
        )
        .bind(now, userId, purpose)
        .run();
    },

    async listPublicExams(gradeFilter?: string): Promise<ExamSummaryRow[]> {
      if (gradeFilter && gradeFilter !== 'all') {
        const res = await db
          .prepare(
            `SELECT ${EXAM_SUMMARY_COLS} FROM exams
             WHERE status = 'published' AND is_public = 1 AND grade = ?
             ORDER BY created_at DESC`,
          )
          .bind(gradeFilter)
          .all<ExamSummaryRow>();
        return res.results;
      }

      const res = await db
        .prepare(
          `SELECT ${EXAM_SUMMARY_COLS} FROM exams
           WHERE status = 'published' AND is_public = 1
           ORDER BY created_at DESC`,
        )
        .all<ExamSummaryRow>();
      return res.results;
    },

    async getExamBySlugOrId(slugOrId: string): Promise<ExamRow | null> {
      const row = await db
        .prepare(`SELECT * FROM exams WHERE slug = ? OR id = ? LIMIT 1`)
        .bind(slugOrId, slugOrId)
        .first<ExamRow>();
      return row ?? null;
    },

    async incrementExamViewCount(id: string): Promise<void> {
      await db.prepare(`UPDATE exams SET view_count = view_count + 1 WHERE id = ?`).bind(id).run();
    },

    async listAdminExams(
      creatorId?: string,
    ): Promise<Array<ExamSummaryRow & { submission_count: number }>> {
      if (creatorId) {
        const res = await db
          .prepare(
            `SELECT ${EXAM_SUMMARY_COLS_ALIASED},
              (SELECT COUNT(*) FROM exam_attempts a WHERE a.exam_id = e.id AND a.status = 'submitted') AS submission_count
             FROM exams e
             WHERE e.created_by = ?
             ORDER BY e.created_at DESC`,
          )
          .bind(creatorId)
          .all<ExamSummaryRow & { submission_count: number }>();
        return res.results;
      }

      const res = await db
        .prepare(
          `SELECT ${EXAM_SUMMARY_COLS_ALIASED},
            (SELECT COUNT(*) FROM exam_attempts a WHERE a.exam_id = e.id AND a.status = 'submitted') AS submission_count
           FROM exams e
           ORDER BY e.created_at DESC`,
        )
        .all<ExamSummaryRow & { submission_count: number }>();
      return res.results;
    },

    async insertExam(exam: ExamInsert): Promise<ExamRow> {
      const now = new Date().toISOString();
      await db
        .prepare(
          `INSERT INTO exams (
             id, slug, title, description, grade, subject, source_type, questions_json,
             question_count, mcq_count, msq_count, sa_count, tl_count,
             time_limit_minutes, max_attempts, shuffle_questions, shuffle_options,
             show_results_mode, show_correct_answers,
             is_official_exam, open_at, close_at, exam_config_json,
             password_hash, status, is_public,
             created_by, created_by_name, view_count, created_at, updated_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
        )
        .bind(
          exam.id,
          exam.slug,
          exam.title,
          exam.description,
          exam.grade,
          exam.subject,
          exam.sourceType,
          exam.questionsJson,
          exam.questionCount,
          exam.mcqCount,
          exam.msqCount,
          exam.saCount,
          exam.tlCount,
          exam.timeLimitMinutes,
          exam.maxAttempts,
          exam.shuffleQuestions,
          exam.shuffleOptions,
          exam.showResultsMode,
          exam.showCorrectAnswers,
          exam.isOfficialExam,
          exam.openAt,
          exam.closeAt,
          exam.examConfigJson,
          exam.passwordHash,
          exam.status,
          exam.isPublic,
          exam.createdBy,
          exam.createdByName,
          now,
          now,
        )
        .run();

      const created = await this.getExamBySlugOrId(exam.id);
      if (!created) {
        throw new Error('Failed to load inserted exam.');
      }
      return created;
    },

    async updateExam(id: string, patch: ExamUpdate): Promise<ExamRow | null> {
      const existing = await this.getExamBySlugOrId(id);
      if (!existing || existing.id !== id) return null;

      const now = new Date().toISOString();
      await db
        .prepare(
          `UPDATE exams SET
             title = ?, description = ?, grade = ?, subject = ?,
             questions_json = ?, question_count = ?, mcq_count = ?, msq_count = ?, sa_count = ?, tl_count = ?,
             time_limit_minutes = ?, max_attempts = ?, shuffle_questions = ?, shuffle_options = ?,
             show_results_mode = ?, show_correct_answers = ?,
             is_official_exam = ?, open_at = ?, close_at = ?, exam_config_json = ?,
             password_hash = ?, status = ?, is_public = ?, updated_at = ?
           WHERE id = ?`,
        )
        .bind(
          patch.title ?? existing.title,
          patch.description ?? existing.description,
          patch.grade ?? existing.grade,
          patch.subject ?? existing.subject,
          patch.questionsJson ?? existing.questions_json,
          patch.questionCount ?? existing.question_count,
          patch.mcqCount ?? existing.mcq_count,
          patch.msqCount ?? existing.msq_count,
          patch.saCount ?? existing.sa_count,
          patch.tlCount ?? existing.tl_count,
          patch.timeLimitMinutes ?? existing.time_limit_minutes,
          patch.maxAttempts ?? existing.max_attempts,
          patch.shuffleQuestions ?? existing.shuffle_questions,
          patch.shuffleOptions ?? existing.shuffle_options,
          patch.showResultsMode ?? existing.show_results_mode,
          patch.showCorrectAnswers ?? existing.show_correct_answers,
          patch.isOfficialExam ?? existing.is_official_exam,
          patch.openAt !== undefined ? patch.openAt : existing.open_at,
          patch.closeAt !== undefined ? patch.closeAt : existing.close_at,
          patch.examConfigJson ?? existing.exam_config_json,
          patch.passwordHash !== undefined ? patch.passwordHash : existing.password_hash,
          patch.status ?? existing.status,
          patch.isPublic ?? existing.is_public,
          now,
          id,
        )
        .run();

      return this.getExamBySlugOrId(id);
    },

    async updateExamQuestionsJson(examId: string, questionsJson: string): Promise<void> {
      const now = new Date().toISOString();
      await db
        .prepare(`UPDATE exams SET questions_json = ?, updated_at = ? WHERE id = ?`)
        .bind(questionsJson, now, examId)
        .run();
    },

    async syncExamBankQuestions(
      examId: string,
      links: readonly ExamBankQuestionLink[],
    ): Promise<void> {
      const statements = [
        db.prepare(`DELETE FROM exam_bank_questions WHERE exam_id = ?`).bind(examId),
        ...links.map((link) => {
          const rowId = link.id || `${examId}:${link.questionOrder}:${link.bankQuestionId}`;
          return db
            .prepare(
              `INSERT INTO exam_bank_questions (
                 id, exam_id, question_order, question_uid, source_bank, bank_question_id, is_dynamic
               ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
            )
            .bind(
              rowId,
              examId,
              link.questionOrder,
              link.questionUid,
              link.sourceBank,
              link.bankQuestionId,
              link.isDynamic ? 1 : 0,
            );
        }),
      ];
      await db.batch(statements);
    },

    async listExamBankQuestions(examId: string): Promise<ExamBankQuestionLink[]> {
      const result = await db
        .prepare(
          `SELECT id, exam_id, question_order, question_uid, source_bank, bank_question_id, is_dynamic
           FROM exam_bank_questions
           WHERE exam_id = ?
           ORDER BY question_order ASC`,
        )
        .bind(examId)
        .all<{
          id: string;
          exam_id: string;
          question_order: number;
          question_uid: string;
          source_bank: string;
          bank_question_id: number;
          is_dynamic: number;
        }>();
      return (result.results ?? []).map((row) => ({
        id: row.id,
        examId: row.exam_id,
        questionOrder: row.question_order,
        questionUid: row.question_uid,
        sourceBank: 'd1',
        bankQuestionId: row.bank_question_id,
        isDynamic: row.is_dynamic === 1,
      }));
    },

    async listLinkedExamIdsByBankQuestion(
      sourceBank: 'd1',
      bankQuestionId: number,
    ): Promise<string[]> {
      const res = await db
        .prepare(
          `SELECT DISTINCT exam_id FROM exam_bank_questions
           WHERE source_bank = ? AND bank_question_id = ?`,
        )
        .bind(sourceBank, bankQuestionId)
        .all<{ exam_id: string }>();
      return (res.results ?? []).map((r) => r.exam_id);
    },

    async deleteExam(id: string): Promise<boolean> {
      const res = await db.prepare(`DELETE FROM exams WHERE id = ?`).bind(id).run();
      return (res.meta.changes ?? 0) > 0;
    },

    async examSlugExists(slug: string): Promise<boolean> {
      const row = await db
        .prepare(`SELECT id FROM exams WHERE slug = ? LIMIT 1`)
        .bind(slug)
        .first<{ id: string }>();
      return Boolean(row);
    },

    async countSubmittedAttemptsForExam(examId: string): Promise<number> {
      const row = await db
        .prepare(
          `SELECT COUNT(*) AS cnt FROM exam_attempts WHERE exam_id = ? AND status = 'submitted'`,
        )
        .bind(examId)
        .first<{ cnt: number }>();
      return Number(row?.cnt ?? 0);
    },

    async countAttemptsForExamActor(
      examId: string,
      userId: string | null,
      studentEmail: string,
      studentCode?: string,
      studentClass?: string,
    ): Promise<number> {
      if (userId) {
        const row = await db
          .prepare(
            `SELECT COUNT(*) AS cnt FROM exam_attempts
             WHERE exam_id = ? AND user_id = ? AND status = 'submitted'`,
          )
          .bind(examId, userId)
          .first<{ cnt: number }>();
        return Number(row?.cnt ?? 0);
      }
      if (studentEmail.trim()) {
        const row = await db
          .prepare(
            `SELECT COUNT(*) AS cnt FROM exam_attempts
             WHERE exam_id = ? AND lower(student_email) = lower(?) AND status = 'submitted'`,
          )
          .bind(examId, studentEmail.trim())
          .first<{ cnt: number }>();
        return Number(row?.cnt ?? 0);
      }
      if (studentCode?.trim() && studentClass?.trim()) {
        const row = await db
          .prepare(
            `SELECT COUNT(*) AS cnt FROM exam_attempts
             WHERE exam_id = ? AND lower(COALESCE(student_code, '')) = lower(?)
               AND lower(student_class) = lower(?) AND status = 'submitted'`,
          )
          .bind(examId, studentCode.trim(), studentClass.trim())
          .first<{ cnt: number }>();
        return Number(row?.cnt ?? 0);
      }
      return 0;
    },

    async insertExamAttempt(attempt: ExamAttemptInsert): Promise<ExamAttemptRow> {
      const now = new Date().toISOString();
      await db
        .prepare(
          `INSERT INTO exam_attempts (
             id, exam_id, user_id, attempt_token_hash, student_name, student_email, student_class, student_code,
             tab_switch_count, snapshot_questions_json, answers_json, draft_revision, started_at, deadline_at,
             status, grading_status, total_points, attempt_number, created_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 0, ?, ?, 'in_progress', 'graded', ?, ?, ?)`,
        )
        .bind(
          attempt.id,
          attempt.examId,
          attempt.userId,
          attempt.attemptTokenHash,
          attempt.studentName,
          attempt.studentEmail,
          attempt.studentClass,
          attempt.studentCode,
          attempt.snapshotQuestionsJson,
          attempt.answersJson,
          attempt.startedAt,
          attempt.deadlineAt,
          attempt.totalPoints,
          attempt.attemptNumber,
          now,
        )
        .run();

      return {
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
        created_at: now,
      };
    },

    async getExamAttemptById(id: string): Promise<ExamAttemptRow | null> {
      const row = await db
        .prepare(`SELECT * FROM exam_attempts WHERE id = ? LIMIT 1`)
        .bind(id)
        .first<ExamAttemptRow>();
      return row ?? null;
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
    ): Promise<{ ok: boolean; revision: number }> {
      const incomingTabSwitch = tabSwitchCount ?? 0;
      const expectedRev = expectedRevision ?? null;
      const res = await db
        .prepare(
          `UPDATE exam_attempts
           SET answers_json = ?, student_name = ?, student_email = ?, student_class = ?, student_code = ?,
               tab_switch_count = CASE WHEN ? > COALESCE(tab_switch_count, 0) THEN ? ELSE COALESCE(tab_switch_count, 0) END,
               draft_revision = draft_revision + 1
           WHERE id = ? AND status = 'in_progress' AND (? IS NULL OR draft_revision = ?)`,
        )
        .bind(
          answersJson,
          studentName,
          studentEmail,
          studentClass,
          studentCode,
          incomingTabSwitch,
          incomingTabSwitch,
          id,
          expectedRev,
          expectedRev,
        )
        .run();

      if ((res.meta.changes ?? 0) > 0) {
        if (expectedRevision !== undefined) {
          return { ok: true, revision: expectedRevision + 1 };
        }
        const row = await db
          .prepare(`SELECT draft_revision FROM exam_attempts WHERE id = ? LIMIT 1`)
          .bind(id)
          .first<{ draft_revision: number }>();
        return { ok: true, revision: Number(row?.draft_revision ?? 0) };
      }

      const row = await db
        .prepare(`SELECT draft_revision FROM exam_attempts WHERE id = ? LIMIT 1`)
        .bind(id)
        .first<{ draft_revision: number }>();
      return { ok: false, revision: Number(row?.draft_revision ?? 0) };
    },

    async completeExamAttempt(id: string, completion: ExamAttemptComplete): Promise<void> {
      const incomingTabSwitch = completion.tabSwitchCount ?? 0;
      await db
        .prepare(
          `UPDATE exam_attempts SET
             answers_json = ?, student_name = ?, student_email = ?, student_class = ?, student_code = ?,
             tab_switch_count = CASE WHEN ? > COALESCE(tab_switch_count, 0) THEN ? ELSE COALESCE(tab_switch_count, 0) END,
             submitted_at = ?, time_spent_seconds = ?, status = 'submitted',
             grading_status = ?, score = ?, total_points = ?, percentage = ?,
             correct_count = ?, wrong_count = ?, unanswered_count = ?, result_details_json = ?
           WHERE id = ?`,
        )
        .bind(
          completion.answersJson,
          completion.studentName,
          completion.studentEmail,
          completion.studentClass,
          completion.studentCode,
          incomingTabSwitch,
          incomingTabSwitch,
          completion.submittedAt,
          completion.timeSpentSeconds,
          completion.gradingStatus,
          completion.score,
          completion.totalPoints,
          completion.percentage,
          completion.correctCount,
          completion.wrongCount,
          completion.unansweredCount,
          completion.resultDetailsJson,
          id,
        )
        .run();
    },

    async listAdminSubmissions(
      creatorId?: string,
      examId?: string,
      userId?: string,
    ): Promise<AdminSubmissionSummary[]> {
      const conditions: string[] = [`a.status = 'submitted'`];
      const bindings: unknown[] = [];

      if (creatorId) {
        conditions.push(`e.created_by = ?`);
        bindings.push(creatorId);
      }
      if (userId) {
        conditions.push(`a.user_id = ?`);
        bindings.push(userId);
      }
      if (examId && examId !== 'all') {
        conditions.push(`a.exam_id = ?`);
        bindings.push(examId);
      }

      const sql = `
        SELECT
          a.id,
          a.exam_id AS examId,
          e.title AS examTitle,
          e.slug AS examSlug,
          a.user_id AS userId,
          a.student_name AS studentName,
          a.student_email AS studentEmail,
          a.student_class AS studentClass,
          COALESCE(a.student_code, '') AS studentCode,
          COALESCE(a.tab_switch_count, 0) AS tabSwitchCount,
          a.score,
          a.total_points AS totalPoints,
          a.percentage,
          a.correct_count AS correctCount,
          a.wrong_count AS wrongCount,
          a.unanswered_count AS unansweredCount,
          e.question_count AS totalQuestions,
          a.status,
          a.grading_status AS gradingStatus,
          a.attempt_number AS attemptNumber,
          a.time_spent_seconds AS timeSpentSeconds,
          a.started_at AS startedAt,
          a.submitted_at AS submittedAt,
          a.created_at AS createdAt
        FROM exam_attempts a
        INNER JOIN exams e ON e.id = a.exam_id
        WHERE ${conditions.join(' AND ')}
        ORDER BY a.submitted_at DESC, a.created_at DESC
        LIMIT 500
      `;

      const stmt = db.prepare(sql);
      const res = await (
        bindings.length > 0 ? stmt.bind(...bindings) : stmt
      ).all<AdminSubmissionSummary>();
      return res.results;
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
    ): Promise<ExamAttemptRow | null> {
      await db
        .prepare(
          `UPDATE exam_attempts SET
             score = ?, total_points = ?, percentage = ?,
             correct_count = ?, wrong_count = ?, unanswered_count = ?,
             grading_status = ?, result_details_json = ?
           WHERE id = ?`,
        )
        .bind(
          score,
          totalPoints,
          percentage,
          correctCount,
          wrongCount,
          unansweredCount,
          gradingStatus,
          resultDetailsJson,
          id,
        )
        .run();

      return this.getExamAttemptById(id);
    },

    async deleteExamAttempt(id: string): Promise<boolean> {
      const res = await db.prepare(`DELETE FROM exam_attempts WHERE id = ?`).bind(id).run();
      return (res.meta.changes ?? 0) > 0;
    },

    async listBankQuestions(options: ListBankQuestionsOptions = {}): Promise<BankQuestionRow[]> {
      const { grade: gradeFilter, type: typeFilter, scope = 'd1', ownerId } = options;
      const conditions: string[] = [`q.is_active = 1`];
      const bindings: unknown[] = [];

      if (scope === 'teacher') {
        if (!ownerId) return [];
        conditions.push(`q.source = ?`);
        bindings.push(TEACHER_PRIVATE_BANK_SOURCE);
        conditions.push(`q.created_by = ?`);
        bindings.push(ownerId);
      } else {
        conditions.push(`COALESCE(q.source, '') <> ?`);
        bindings.push(TEACHER_PRIVATE_BANK_SOURCE);
        // Defense in depth: never expose questions authored by teachers in the shared bank.
        conditions.push(
          `(q.created_by IS NULL OR q.created_by NOT IN (SELECT id FROM users WHERE role = 'teacher'))`,
        );
      }

      if (gradeFilter && gradeFilter !== 'all') {
        conditions.push(
          `(s.name = ? OR ('Toán ' || CAST(s.grade AS TEXT)) = ? OR CAST(s.grade AS TEXT) = ?)`,
        );
        bindings.push(gradeFilter, gradeFilter, gradeFilter);
      }
      if (typeFilter && typeFilter !== 'all') {
        if (typeFilter === 'msq') {
          conditions.push(`q.type IN ('msq', 'tf')`);
        } else {
          conditions.push(`q.type = ?`);
          bindings.push(typeFilter);
        }
      }

      const sql = `
        SELECT
          CAST(q.id AS TEXT) AS id,
          COALESCE(s.name, 'Khác') AS grade,
          COALESCE(c.name, '') AS chapter,
          COALESCE(l.name, '') AS lesson,
          COALESCE(qt.name, '') AS question_type,
          q.question_type_id,
          CASE WHEN q.type = 'tf' THEN 'msq' ELSE COALESCE(q.type, 'mcq') END AS type,
          q.question_text AS question,
          q.option_a,
          q.option_b,
          q.option_c,
          q.option_d,
          q.correct_option,
          COALESCE(q.explanation, '') AS explanation,
          COALESCE(q.difficulty, 'medium') AS difficulty,
          q.is_dynamic,
          q.source,
          q.created_by,
          q.created_at,
          q.updated_at
        FROM questions q
        LEFT JOIN question_types qt ON qt.id = q.question_type_id
        LEFT JOIN lessons l ON l.id = qt.lesson_id
        LEFT JOIN chapters c ON c.id = l.chapter_id
        LEFT JOIN subjects s ON s.id = c.subject_id
        WHERE ${conditions.join(' AND ')}
        ORDER BY q.created_at DESC, q.id DESC
        LIMIT 2000
      `;
      const stmt = db.prepare(sql);
      const res = await (
        bindings.length > 0 ? stmt.bind(...bindings) : stmt
      ).all<BankQuestionRow>();
      return res.results;
    },

    async getBankQuestionById(id: string): Promise<BankQuestionRow | null> {
      const numId = Number(id);
      if (!Number.isInteger(numId) || numId <= 0) {
        return null;
      }

      const row = await db
        .prepare(
          `SELECT
             CAST(q.id AS TEXT) AS id,
             COALESCE(s.name, 'Khác') AS grade,
             COALESCE(c.name, '') AS chapter,
             COALESCE(l.name, '') AS lesson,
             COALESCE(qt.name, '') AS question_type,
             q.question_type_id,
             CASE WHEN q.type = 'tf' THEN 'msq' ELSE COALESCE(q.type, 'mcq') END AS type,
             q.question_text AS question,
             q.option_a,
             q.option_b,
             q.option_c,
             q.option_d,
             q.correct_option,
             COALESCE(q.explanation, '') AS explanation,
             COALESCE(q.difficulty, 'medium') AS difficulty,
             q.is_dynamic,
             q.source,
             q.created_by,
             q.created_at,
             q.updated_at
           FROM questions q
           LEFT JOIN question_types qt ON qt.id = q.question_type_id
           LEFT JOIN lessons l ON l.id = qt.lesson_id
           LEFT JOIN chapters c ON c.id = l.chapter_id
           LEFT JOIN subjects s ON s.id = c.subject_id
           WHERE q.id = ? AND q.is_active = 1
           LIMIT 1`,
        )
        .bind(numId)
        .first<BankQuestionRow>();
      return row ?? null;
    },

    async insertBankQuestions(items: readonly BankQuestionInsert[]): Promise<BankQuestionRow[]> {
      if (items.length === 0) return [];
      const now = new Date().toISOString();
      const inserted: BankQuestionRow[] = [];
      const qtCache = new Map<string, { id: number; questionType: string }>();

      const preparedItems: Array<{
        item: BankQuestionInsert;
        resolved: { id: number; questionType: string };
        isDynamic: number;
        source: string | null;
        stmt: D1PreparedStatement;
      }> = [];

      for (const item of items) {
        const cacheKey = `${item.questionTypeId ?? ''}|${item.grade}|${item.chapter}|${item.lesson}|${item.questionType ?? ''}`;
        let resolved = qtCache.get(cacheKey);
        if (!resolved) {
          resolved = await ensureQuestionTypeId(db, {
            questionTypeId: item.questionTypeId,
            grade: item.grade,
            chapter: item.chapter,
            lesson: item.lesson,
            questionType: item.questionType,
            createdBy: item.createdBy,
            now,
          });
          qtCache.set(cacheKey, resolved);
        }

        const isDynamic =
          item.isDynamic === true ||
          isDynamicQuestionText([
            item.question,
            item.optionA,
            item.optionB,
            item.optionC,
            item.optionD,
            item.correctOption,
            item.explanation,
          ]) === 1
            ? 1
            : 0;
        const source = item.source ?? null;

        const stmt = db
          .prepare(
            `INSERT INTO questions (
               question_type_id, type, question_text,
               option_a, option_b, option_c, option_d,
               correct_option, explanation, difficulty, is_dynamic, source,
               is_active, created_by, created_at, updated_at
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`,
          )
          .bind(
            resolved.id,
            item.type,
            item.question,
            item.optionA,
            item.optionB,
            item.optionC,
            item.optionD,
            item.correctOption,
            item.explanation,
            item.difficulty,
            isDynamic,
            source,
            item.createdBy,
            now,
            now,
          );

        preparedItems.push({ item, resolved, isDynamic, source, stmt });
      }

      const BATCH_SIZE = 40;
      for (let start = 0; start < preparedItems.length; start += BATCH_SIZE) {
        const chunk = preparedItems.slice(start, start + BATCH_SIZE);
        const results = await db.batch(chunk.map((entry) => entry.stmt));
        for (let idx = 0; idx < chunk.length; idx += 1) {
          const entry = chunk[idx]!;
          const res = results[idx];
          inserted.push({
            id: String(res?.meta?.last_row_id ?? ''),
            grade: entry.item.grade,
            chapter: entry.item.chapter,
            lesson: entry.item.lesson,
            question_type: entry.resolved.questionType,
            question_type_id: entry.resolved.id,
            type: entry.item.type,
            question: entry.item.question,
            option_a: entry.item.optionA,
            option_b: entry.item.optionB,
            option_c: entry.item.optionC,
            option_d: entry.item.optionD,
            correct_option: entry.item.correctOption,
            explanation: entry.item.explanation,
            difficulty: entry.item.difficulty,
            is_dynamic: entry.isDynamic,
            source: entry.source,
            created_by: entry.item.createdBy,
            created_at: now,
            updated_at: now,
          });
        }
      }
      return inserted;
    },

    async updateBankQuestion(
      id: string,
      patch: BankQuestionUpdate,
    ): Promise<BankQuestionRow | null> {
      const numId = Number(id);
      if (!Number.isInteger(numId) || numId <= 0) {
        return null;
      }

      const existing = await db
        .prepare(
          `SELECT id, source, created_by, created_at
           FROM questions
           WHERE id = ? AND is_active = 1
           LIMIT 1`,
        )
        .bind(numId)
        .first<{
          id: number;
          source: string | null;
          created_by: string | null;
          created_at: string;
        }>();

      if (!existing) {
        return null;
      }

      const now = new Date().toISOString();
      const resolved = await ensureQuestionTypeId(db, {
        questionTypeId: patch.questionTypeId,
        grade: patch.grade,
        chapter: patch.chapter,
        lesson: patch.lesson,
        questionType: patch.questionType,
        createdBy: existing.created_by ?? patch.updatedBy,
        now,
      });

      const isDynamic =
        patch.isDynamic === true ||
        isDynamicQuestionText([
          patch.question,
          patch.optionA,
          patch.optionB,
          patch.optionC,
          patch.optionD,
          patch.correctOption,
          patch.explanation,
        ]) === 1
          ? 1
          : 0;

      await db
        .prepare(
          `UPDATE questions
           SET question_type_id = ?, type = ?, question_text = ?,
               option_a = ?, option_b = ?, option_c = ?, option_d = ?,
               correct_option = ?, explanation = ?, difficulty = ?,
               is_dynamic = ?, updated_at = ?
           WHERE id = ?`,
        )
        .bind(
          resolved.id,
          patch.type,
          patch.question,
          patch.optionA,
          patch.optionB,
          patch.optionC,
          patch.optionD,
          patch.correctOption,
          patch.explanation,
          patch.difficulty,
          isDynamic,
          now,
          numId,
        )
        .run();

      return {
        id: String(numId),
        grade: patch.grade,
        chapter: patch.chapter,
        lesson: patch.lesson,
        question_type: resolved.questionType,
        question_type_id: resolved.id,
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
        source: existing.source,
        created_by: existing.created_by,
        created_at: existing.created_at,
        updated_at: now,
      };
    },

    async deleteBankQuestion(id: string): Promise<boolean> {
      const numId = Number(id);
      if (!Number.isInteger(numId) || numId <= 0) {
        return false;
      }
      const res = await db.prepare(`DELETE FROM questions WHERE id = ?`).bind(numId).run();
      return (res.meta.changes ?? 0) > 0;
    },

    async getAdminOverviewStats(creatorId?: string): Promise<AdminOverviewStats> {
      const totalUsers = await this.countUsers();
      const bankCountRow = await db
        .prepare(
          `SELECT COUNT(*) AS cnt FROM questions WHERE is_active = 1 AND COALESCE(source, '') <> ?
           AND (created_by IS NULL OR created_by NOT IN (SELECT id FROM users WHERE role = 'teacher'))`,
        )
        .bind(TEACHER_PRIVATE_BANK_SOURCE)
        .first<{ cnt: number }>();

      const examsQuery = creatorId
        ? db
            .prepare(
              `SELECT COUNT(*) AS total, SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) AS published
               FROM exams WHERE created_by = ?`,
            )
            .bind(creatorId)
        : db.prepare(
            `SELECT COUNT(*) AS total, SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) AS published
             FROM exams`,
          );

      const examsRow = await examsQuery.first<{ total: number; published: number | null }>();

      const subQuery = creatorId
        ? db
            .prepare(
              `SELECT
                 COUNT(*) AS total,
                 SUM(CASE WHEN a.grading_status = 'pending' THEN 1 ELSE 0 END) AS pending,
                 AVG(a.percentage) AS avg_pct
               FROM exam_attempts a
               INNER JOIN exams e ON e.id = a.exam_id
               WHERE a.status = 'submitted' AND e.created_by = ?`,
            )
            .bind(creatorId)
        : db.prepare(
            `SELECT
               COUNT(*) AS total,
               SUM(CASE WHEN grading_status = 'pending' THEN 1 ELSE 0 END) AS pending,
               AVG(percentage) AS avg_pct
             FROM exam_attempts
             WHERE status = 'submitted'`,
          );

      const subRow = await subQuery.first<{
        total: number;
        pending: number | null;
        avg_pct: number | null;
      }>();

      return {
        totalUsers,
        totalExams: Number(examsRow?.total ?? 0),
        publishedExams: Number(examsRow?.published ?? 0),
        totalSubmissions: Number(subRow?.total ?? 0),
        pendingEssays: Number(subRow?.pending ?? 0),
        totalBankQuestions: Number(bankCountRow?.cnt ?? 0),
        averageScorePercent: Math.round((Number(subRow?.avg_pct ?? 0) + Number.EPSILON) * 10) / 10,
      };
    },

    async listQuizBankSubjects(): Promise<QuizBankSubjectRow[]> {
      const res = await db
        .prepare(
          `SELECT
             s.id,
             s.name,
             s.slug,
             s.description,
             s.grade,
             COALESCE(s.display_order, 0) AS display_order,
             s.is_active,
             COUNT(DISTINCT c.id) AS chapter_count,
             COUNT(q.id) AS question_count
           FROM subjects s
           INNER JOIN chapters c ON c.subject_id = s.id AND c.is_active = 1
           INNER JOIN lessons l ON l.chapter_id = c.id AND l.is_active = 1
           INNER JOIN question_types qt ON qt.lesson_id = l.id AND qt.is_active = 1
           INNER JOIN questions q ON q.question_type_id = qt.id
             AND q.is_active = 1
             AND COALESCE(q.source, '') <> ?
             AND (q.created_by IS NULL OR q.created_by NOT IN (SELECT id FROM users WHERE role = 'teacher'))
           WHERE s.is_active = 1
           GROUP BY s.id
           HAVING COUNT(q.id) > 0
           ORDER BY COALESCE(s.display_order, 0) ASC, s.id ASC`,
        )
        .bind(TEACHER_PRIVATE_BANK_SOURCE)
        .all<QuizBankSubjectRow>();
      return (res.results ?? []).map((r) => ({
        ...r,
        id: Number(r.id),
        grade: r.grade === null ? null : Number(r.grade),
        display_order: Number(r.display_order ?? 0),
        is_active: Number(r.is_active),
        chapter_count: Number(r.chapter_count ?? 0),
        question_count: Number(r.question_count ?? 0),
      }));
    },

    async listQuizBankChapters(subjectId: number): Promise<QuizBankChapterRow[]> {
      const res = await db
        .prepare(
          `SELECT
             c.id,
             c.subject_id,
             c.name,
             c.slug,
             c.description,
             COALESCE(c.display_order, 0) AS display_order,
             c.is_active,
             COUNT(q.id) AS question_count
           FROM chapters c
           INNER JOIN lessons l ON l.chapter_id = c.id AND l.is_active = 1
           INNER JOIN question_types qt ON qt.lesson_id = l.id AND qt.is_active = 1
           INNER JOIN questions q ON q.question_type_id = qt.id
             AND q.is_active = 1
             AND COALESCE(q.source, '') <> ?
             AND (q.created_by IS NULL OR q.created_by NOT IN (SELECT id FROM users WHERE role = 'teacher'))
           WHERE c.subject_id = ? AND c.is_active = 1
           GROUP BY c.id
           HAVING COUNT(q.id) > 0
           ORDER BY COALESCE(c.display_order, 0) ASC, COALESCE(c.order_index, 0) ASC, c.id ASC`,
        )
        .bind(TEACHER_PRIVATE_BANK_SOURCE, subjectId)
        .all<QuizBankChapterRow>();
      return (res.results ?? []).map((r) => ({
        ...r,
        id: Number(r.id),
        subject_id: Number(r.subject_id),
        display_order: Number(r.display_order ?? 0),
        is_active: Number(r.is_active),
        question_count: Number(r.question_count ?? 0),
      }));
    },

    async listQuizBankLessons(chapterId: number): Promise<QuizBankLessonRow[]> {
      const res = await db
        .prepare(
          `SELECT
             l.id,
             l.chapter_id,
             l.name,
             l.slug,
             l.description,
             COALESCE(l.display_order, 0) AS display_order,
             l.is_active,
             COUNT(q.id) AS question_count
           FROM lessons l
           INNER JOIN question_types qt ON qt.lesson_id = l.id AND qt.is_active = 1
           INNER JOIN questions q ON q.question_type_id = qt.id
             AND q.is_active = 1
             AND COALESCE(q.source, '') <> ?
             AND (q.created_by IS NULL OR q.created_by NOT IN (SELECT id FROM users WHERE role = 'teacher'))
           WHERE l.chapter_id = ? AND l.is_active = 1
           GROUP BY l.id
           HAVING COUNT(q.id) > 0
           ORDER BY COALESCE(l.display_order, 0) ASC, COALESCE(l.order_index, 0) ASC, l.id ASC`,
        )
        .bind(TEACHER_PRIVATE_BANK_SOURCE, chapterId)
        .all<QuizBankLessonRow>();
      return (res.results ?? []).map((r) => ({
        ...r,
        id: Number(r.id),
        chapter_id: Number(r.chapter_id),
        display_order: Number(r.display_order ?? 0),
        is_active: Number(r.is_active),
        question_count: Number(r.question_count ?? 0),
      }));
    },

    async listQuizBankQuestionTypes(lessonId: number): Promise<QuizBankQuestionTypeRow[]> {
      const res = await db
        .prepare(
          `SELECT
             qt.id,
             qt.lesson_id,
             qt.name,
             qt.slug,
             qt.description,
             COALESCE(qt.difficulty_level, 'medium') AS difficulty_level,
             COALESCE(qt.display_order, 0) AS display_order,
             qt.is_active,
             COUNT(q.id) AS question_count
           FROM question_types qt
           INNER JOIN questions q ON q.question_type_id = qt.id
             AND q.is_active = 1
             AND COALESCE(q.source, '') <> ?
             AND (q.created_by IS NULL OR q.created_by NOT IN (SELECT id FROM users WHERE role = 'teacher'))
           WHERE qt.lesson_id = ? AND qt.is_active = 1
           GROUP BY qt.id
           HAVING COUNT(q.id) > 0
           ORDER BY COALESCE(qt.display_order, 0) ASC, COALESCE(qt.order_index, 0) ASC, qt.id ASC`,
        )
        .bind(TEACHER_PRIVATE_BANK_SOURCE, lessonId)
        .all<QuizBankQuestionTypeRow>();
      return (res.results ?? []).map((r) => ({
        ...r,
        id: Number(r.id),
        lesson_id: Number(r.lesson_id),
        display_order: Number(r.display_order ?? 0),
        is_active: Number(r.is_active),
        question_count: Number(r.question_count ?? 0),
      }));
    },

    async getQuizBankHierarchy(): Promise<QuizBankHierarchySubjectRow[]> {
      const res = await db
        .prepare(
          `SELECT
             s.id AS s_id, s.name AS s_name, s.slug AS s_slug, s.description AS s_desc,
             s.grade AS s_grade, COALESCE(s.display_order, 0) AS s_order, s.is_active AS s_active,
             c.id AS c_id, c.name AS c_name, c.slug AS c_slug, c.description AS c_desc,
             COALESCE(c.display_order, 0) AS c_order, c.is_active AS c_active,
             l.id AS l_id, l.name AS l_name, l.slug AS l_slug, l.description AS l_desc,
             COALESCE(l.display_order, 0) AS l_order, l.is_active AS l_active,
             qt.id AS qt_id, qt.name AS qt_name, qt.slug AS qt_slug, qt.description AS qt_desc,
             COALESCE(qt.difficulty_level, 'medium') AS qt_diff,
             COALESCE(qt.display_order, 0) AS qt_order, qt.is_active AS qt_active,
             COUNT(q.id) AS q_count
           FROM subjects s
           INNER JOIN chapters c ON c.subject_id = s.id AND c.is_active = 1
           INNER JOIN lessons l ON l.chapter_id = c.id AND l.is_active = 1
           INNER JOIN question_types qt ON qt.lesson_id = l.id AND qt.is_active = 1
           INNER JOIN questions q ON q.question_type_id = qt.id
             AND q.is_active = 1
             AND COALESCE(q.source, '') <> ?
             AND (q.created_by IS NULL OR q.created_by NOT IN (SELECT id FROM users WHERE role = 'teacher'))
           WHERE s.is_active = 1
           GROUP BY s.id, c.id, l.id, qt.id
           HAVING COUNT(q.id) > 0
           ORDER BY s_order ASC, s.id ASC, c_order ASC, c.id ASC, l_order ASC, l.id ASC, qt_order ASC, qt.id ASC`,
        )
        .bind(TEACHER_PRIVATE_BANK_SOURCE)
        .all<{
          s_id: number;
          s_name: string;
          s_slug: string;
          s_desc: string | null;
          s_grade: number | null;
          s_order: number;
          s_active: number;
          c_id: number;
          c_name: string;
          c_slug: string;
          c_desc: string | null;
          c_order: number;
          c_active: number;
          l_id: number;
          l_name: string;
          l_slug: string;
          l_desc: string | null;
          l_order: number;
          l_active: number;
          qt_id: number;
          qt_name: string;
          qt_slug: string;
          qt_desc: string | null;
          qt_diff: string;
          qt_order: number;
          qt_active: number;
          q_count: number;
        }>();

      const subjectsMap = new Map<number, QuizBankHierarchySubjectRow>();
      const chaptersMap = new Map<number, QuizBankHierarchySubjectRow['chapters'][number]>();
      const lessonsMap = new Map<
        number,
        QuizBankHierarchySubjectRow['chapters'][number]['lessons'][number]
      >();

      for (const r of res.results ?? []) {
        const sId = Number(r.s_id);
        const cId = Number(r.c_id);
        const lId = Number(r.l_id);
        const qCount = Number(r.q_count ?? 0);

        let subj = subjectsMap.get(sId);
        if (!subj) {
          subj = {
            id: sId,
            name: r.s_name,
            slug: r.s_slug,
            description: r.s_desc,
            grade: r.s_grade === null ? null : Number(r.s_grade),
            display_order: Number(r.s_order),
            is_active: Number(r.s_active),
            chapter_count: 0,
            question_count: 0,
            chapters: [],
          };
          subjectsMap.set(sId, subj);
        }

        let chap = chaptersMap.get(cId);
        if (!chap) {
          chap = {
            id: cId,
            subject_id: sId,
            name: r.c_name,
            slug: r.c_slug,
            description: r.c_desc,
            display_order: Number(r.c_order),
            is_active: Number(r.c_active),
            question_count: 0,
            lessons: [],
          };
          chaptersMap.set(cId, chap);
          subj.chapters.push(chap);
          subj.chapter_count = subj.chapters.length;
        }

        let les = lessonsMap.get(lId);
        if (!les) {
          les = {
            id: lId,
            chapter_id: cId,
            name: r.l_name,
            slug: r.l_slug,
            description: r.l_desc,
            display_order: Number(r.l_order),
            is_active: Number(r.l_active),
            question_count: 0,
            question_types: [],
          };
          lessonsMap.set(lId, les);
          chap.lessons.push(les);
        }

        les.question_types.push({
          id: Number(r.qt_id),
          lesson_id: lId,
          name: r.qt_name,
          slug: r.qt_slug,
          description: r.qt_desc,
          difficulty_level: r.qt_diff,
          display_order: Number(r.qt_order),
          is_active: Number(r.qt_active),
          question_count: qCount,
        });
        les.question_count += qCount;
        chap.question_count += qCount;
        subj.question_count += qCount;
      }

      return [...subjectsMap.values()];
    },

    async getQuizBankStats(): Promise<QuizBankStatsRow> {
      const [typeRow, diffRows, subjRows] = await Promise.all([
        db
          .prepare(
            `SELECT
               COUNT(*) AS total,
               SUM(CASE WHEN q.type = 'mcq' THEN 1 ELSE 0 END) AS mcq,
               SUM(CASE WHEN q.type IN ('msq', 'tf') THEN 1 ELSE 0 END) AS msq,
               SUM(CASE WHEN q.type = 'sa' THEN 1 ELSE 0 END) AS sa,
               SUM(CASE WHEN q.type = 'tl' THEN 1 ELSE 0 END) AS tl
             FROM questions q
             WHERE q.is_active = 1
               AND COALESCE(q.source, '') <> ?
               AND (q.created_by IS NULL OR q.created_by NOT IN (SELECT id FROM users WHERE role = 'teacher'))`,
          )
          .bind(TEACHER_PRIVATE_BANK_SOURCE)
          .first<{
            total: number;
            mcq: number | null;
            msq: number | null;
            sa: number | null;
            tl: number | null;
          }>(),
        db
          .prepare(
            `SELECT COALESCE(q.difficulty, 'medium') AS difficulty, COUNT(*) AS cnt
             FROM questions q
             WHERE q.is_active = 1
               AND COALESCE(q.source, '') <> ?
               AND (q.created_by IS NULL OR q.created_by NOT IN (SELECT id FROM users WHERE role = 'teacher'))
             GROUP BY COALESCE(q.difficulty, 'medium')`,
          )
          .bind(TEACHER_PRIVATE_BANK_SOURCE)
          .all<{ difficulty: string; cnt: number }>(),
        db
          .prepare(
            `SELECT
               s.id,
               s.name,
               COUNT(q.id) AS cnt,
               SUM(CASE WHEN q.type = 'mcq' THEN 1 ELSE 0 END) AS mcq,
               SUM(CASE WHEN q.type IN ('msq', 'tf') THEN 1 ELSE 0 END) AS msq,
               SUM(CASE WHEN q.type = 'sa' THEN 1 ELSE 0 END) AS sa,
               SUM(CASE WHEN q.type = 'tl' THEN 1 ELSE 0 END) AS tl
             FROM subjects s
             INNER JOIN chapters c ON c.subject_id = s.id AND c.is_active = 1
             INNER JOIN lessons l ON l.chapter_id = c.id AND l.is_active = 1
             INNER JOIN question_types qt ON qt.lesson_id = l.id AND qt.is_active = 1
             INNER JOIN questions q ON q.question_type_id = qt.id
               AND q.is_active = 1
               AND COALESCE(q.source, '') <> ?
               AND (q.created_by IS NULL OR q.created_by NOT IN (SELECT id FROM users WHERE role = 'teacher'))
             WHERE s.is_active = 1
             GROUP BY s.id
             HAVING COUNT(q.id) > 0
             ORDER BY COALESCE(s.display_order, 0) ASC, s.id ASC`,
          )
          .bind(TEACHER_PRIVATE_BANK_SOURCE)
          .all<{
            id: number;
            name: string;
            cnt: number;
            mcq: number | null;
            msq: number | null;
            sa: number | null;
            tl: number | null;
          }>(),
      ]);

      const byDifficulty: Record<string, number> = { easy: 0, medium: 0, hard: 0 };
      for (const r of diffRows.results ?? []) {
        byDifficulty[r.difficulty] = Number(r.cnt ?? 0);
      }

      return {
        total_questions: Number(typeRow?.total ?? 0),
        by_type: {
          mcq: Number(typeRow?.mcq ?? 0),
          msq: Number(typeRow?.msq ?? 0),
          sa: Number(typeRow?.sa ?? 0),
          tl: Number(typeRow?.tl ?? 0),
        },
        by_difficulty: byDifficulty,
        by_subject: (subjRows.results ?? []).map((r) => ({
          id: Number(r.id),
          name: r.name,
          count: Number(r.cnt ?? 0),
          by_type: {
            mcq: Number(r.mcq ?? 0),
            msq: Number(r.msq ?? 0),
            sa: Number(r.sa ?? 0),
            tl: Number(r.tl ?? 0),
          },
        })),
      };
    },

    async searchQuizBankQuestions(options: QuizBankSearchOptions): Promise<QuizBankSearchResult> {
      const conditions: string[] = [
        `q.is_active = 1`,
        `COALESCE(q.source, '') <> ?`,
        `(q.created_by IS NULL OR q.created_by NOT IN (SELECT id FROM users WHERE role = 'teacher'))`,
      ];
      const bindings: unknown[] = [TEACHER_PRIVATE_BANK_SOURCE];

      if (options.questionTypeId) {
        conditions.push(`q.question_type_id = ?`);
        bindings.push(options.questionTypeId);
      }
      if (options.lessonId) {
        conditions.push(`qt.lesson_id = ?`);
        bindings.push(options.lessonId);
      }
      if (options.chapterId) {
        conditions.push(`l.chapter_id = ?`);
        bindings.push(options.chapterId);
      }
      if (options.subjectId) {
        conditions.push(`c.subject_id = ?`);
        bindings.push(options.subjectId);
      }
      if (options.difficulty) {
        conditions.push(`q.difficulty = ?`);
        bindings.push(options.difficulty);
      }
      if (options.isDynamic !== undefined) {
        conditions.push(`COALESCE(q.is_dynamic, 0) = ?`);
        bindings.push(options.isDynamic ? 1 : 0);
      }

      const trimmedQ = options.q?.trim() ?? '';
      if (trimmedQ) {
        const pattern = `%${escapeSqlLike(trimmedQ)}%`;
        if (/^\d+$/.test(trimmedQ)) {
          conditions.push(
            `(q.id = ? OR q.question_text LIKE ? ESCAPE '\\' OR s.name LIKE ? ESCAPE '\\' OR c.name LIKE ? ESCAPE '\\' OR l.name LIKE ? ESCAPE '\\' OR qt.name LIKE ? ESCAPE '\\')`,
          );
          bindings.push(Number.parseInt(trimmedQ, 10), pattern, pattern, pattern, pattern, pattern);
        } else {
          conditions.push(
            `(q.question_text LIKE ? ESCAPE '\\' OR s.name LIKE ? ESCAPE '\\' OR c.name LIKE ? ESCAPE '\\' OR l.name LIKE ? ESCAPE '\\' OR qt.name LIKE ? ESCAPE '\\')`,
          );
          bindings.push(pattern, pattern, pattern, pattern, pattern);
        }
      }

      const baseFrom = `
        FROM questions q
        LEFT JOIN question_types qt ON qt.id = q.question_type_id
        LEFT JOIN lessons l ON l.id = qt.lesson_id
        LEFT JOIN chapters c ON c.id = l.chapter_id
        LEFT JOIN subjects s ON s.id = c.subject_id
      `;
      const baseWhere = conditions.join(' AND ');

      const countsRow = await db
        .prepare(
          `SELECT
             COUNT(*) AS total,
             SUM(CASE WHEN q.type = 'mcq' THEN 1 ELSE 0 END) AS mcq,
             SUM(CASE WHEN q.type IN ('msq', 'tf') THEN 1 ELSE 0 END) AS msq,
             SUM(CASE WHEN q.type = 'sa' THEN 1 ELSE 0 END) AS sa,
             SUM(CASE WHEN q.type = 'tl' THEN 1 ELSE 0 END) AS tl
           ${baseFrom}
           WHERE ${baseWhere}`,
        )
        .bind(...bindings)
        .first<{
          total: number;
          mcq: number | null;
          msq: number | null;
          sa: number | null;
          tl: number | null;
        }>();

      const byType: QuizBankTypeCountsRow = {
        mcq: Number(countsRow?.mcq ?? 0),
        msq: Number(countsRow?.msq ?? 0),
        sa: Number(countsRow?.sa ?? 0),
        tl: Number(countsRow?.tl ?? 0),
      };

      const itemConditions = [...conditions];
      const itemBindings = [...bindings];
      let filteredTotal = Number(countsRow?.total ?? 0);

      if (options.type) {
        if (options.type === 'msq') {
          itemConditions.push(`q.type IN ('msq', 'tf')`);
          filteredTotal = byType.msq;
        } else {
          itemConditions.push(`q.type = ?`);
          itemBindings.push(options.type);
          filteredTotal = byType[options.type];
        }
      }

      const safePerPage = Math.max(1, Math.min(100, options.perPage));
      const safePage = Math.max(1, options.page);
      const offset = (safePage - 1) * safePerPage;

      const itemsRes = await db
        .prepare(
          `SELECT
             q.id,
             q.question_type_id,
             CASE WHEN q.type = 'tf' THEN 'msq' ELSE COALESCE(q.type, 'mcq') END AS type,
             q.question_text,
             q.option_a,
             q.option_b,
             q.option_c,
             q.option_d,
             q.correct_option,
             q.explanation,
             COALESCE(q.difficulty, 'medium') AS difficulty,
             COALESCE(q.is_dynamic, 0) AS is_dynamic,
             q.source,
             q.tags,
             COALESCE(q.view_count, 0) AS view_count,
             COALESCE(q.use_count, 0) AS use_count,
             q.is_active,
             q.created_by,
             q.created_at,
             q.updated_at,
             COALESCE(s.name, 'Khác') AS subject_name,
             COALESCE(c.name, '') AS chapter_name,
             COALESCE(l.name, '') AS lesson_name,
             COALESCE(qt.name, '') AS question_type_name
           ${baseFrom}
           WHERE ${itemConditions.join(' AND ')}
           ORDER BY q.id DESC
           LIMIT ? OFFSET ?`,
        )
        .bind(...itemBindings, safePerPage, offset)
        .all<QuizBankQuestionItemRow>();

      return {
        items: (itemsRes.results ?? []).map((r) => ({
          ...r,
          id: Number(r.id),
          question_type_id: Number(r.question_type_id),
          type: (r.type === 'msq' || r.type === 'sa' || r.type === 'tl'
            ? r.type
            : 'mcq') as ExamQuestionType,
          difficulty: (r.difficulty === 'easy' || r.difficulty === 'hard'
            ? r.difficulty
            : 'medium') as ExamDifficulty,
          is_dynamic: Number(r.is_dynamic ?? 0),
          view_count: Number(r.view_count ?? 0),
          use_count: Number(r.use_count ?? 0),
          is_active: Number(r.is_active ?? 1),
        })),
        total: filteredTotal,
        page: safePage,
        perPage: safePerPage,
        byType,
      };
    },

    async getQuizBankQuestionById(id: number): Promise<QuizBankQuestionItemRow | null> {
      if (!Number.isInteger(id) || id <= 0) return null;
      const row = await db
        .prepare(
          `SELECT
             q.id,
             q.question_type_id,
             CASE WHEN q.type = 'tf' THEN 'msq' ELSE COALESCE(q.type, 'mcq') END AS type,
             q.question_text,
             q.option_a,
             q.option_b,
             q.option_c,
             q.option_d,
             q.correct_option,
             q.explanation,
             COALESCE(q.difficulty, 'medium') AS difficulty,
             COALESCE(q.is_dynamic, 0) AS is_dynamic,
             q.source,
             q.tags,
             COALESCE(q.view_count, 0) AS view_count,
             COALESCE(q.use_count, 0) AS use_count,
             q.is_active,
             q.created_by,
             q.created_at,
             q.updated_at,
             COALESCE(s.name, 'Khác') AS subject_name,
             COALESCE(c.name, '') AS chapter_name,
             COALESCE(l.name, '') AS lesson_name,
             COALESCE(qt.name, '') AS question_type_name
           FROM questions q
           LEFT JOIN question_types qt ON qt.id = q.question_type_id
           LEFT JOIN lessons l ON l.id = qt.lesson_id
           LEFT JOIN chapters c ON c.id = l.chapter_id
           LEFT JOIN subjects s ON s.id = c.subject_id
           WHERE q.id = ?
             AND q.is_active = 1
             AND COALESCE(q.source, '') <> ?
             AND (q.created_by IS NULL OR q.created_by NOT IN (SELECT id FROM users WHERE role = 'teacher'))
           LIMIT 1`,
        )
        .bind(id, TEACHER_PRIVATE_BANK_SOURCE)
        .first<QuizBankQuestionItemRow>();
      if (!row) return null;
      return {
        ...row,
        id: Number(row.id),
        question_type_id: Number(row.question_type_id),
        type: (row.type === 'msq' || row.type === 'sa' || row.type === 'tl'
          ? row.type
          : 'mcq') as ExamQuestionType,
        difficulty: (row.difficulty === 'easy' || row.difficulty === 'hard'
          ? row.difficulty
          : 'medium') as ExamDifficulty,
        is_dynamic: Number(row.is_dynamic ?? 0),
        view_count: Number(row.view_count ?? 0),
        use_count: Number(row.use_count ?? 0),
        is_active: Number(row.is_active ?? 1),
      };
    },

    async getRandomQuizBankQuestions(options: {
      questionTypeIds?: number[];
      difficulty?: ExamDifficulty;
      count: number;
    }): Promise<QuizBankQuestionItemRow[]> {
      const conditions: string[] = [
        `q.is_active = 1`,
        `COALESCE(q.source, '') <> ?`,
        `(q.created_by IS NULL OR q.created_by NOT IN (SELECT id FROM users WHERE role = 'teacher'))`,
      ];
      const bindings: unknown[] = [TEACHER_PRIVATE_BANK_SOURCE];

      const ids = (options.questionTypeIds ?? []).filter((n) => Number.isInteger(n) && n > 0);
      if (ids.length > 0) {
        conditions.push(`q.question_type_id IN (${ids.map(() => '?').join(', ')})`);
        bindings.push(...ids);
      }
      if (options.difficulty) {
        conditions.push(`q.difficulty = ?`);
        bindings.push(options.difficulty);
      }

      const limit = Math.max(1, Math.min(100, options.count));
      const res = await db
        .prepare(
          `SELECT
             q.id,
             q.question_type_id,
             CASE WHEN q.type = 'tf' THEN 'msq' ELSE COALESCE(q.type, 'mcq') END AS type,
             q.question_text,
             q.option_a,
             q.option_b,
             q.option_c,
             q.option_d,
             q.correct_option,
             q.explanation,
             COALESCE(q.difficulty, 'medium') AS difficulty,
             COALESCE(q.is_dynamic, 0) AS is_dynamic,
             q.source,
             q.tags,
             COALESCE(q.view_count, 0) AS view_count,
             COALESCE(q.use_count, 0) AS use_count,
             q.is_active,
             q.created_by,
             q.created_at,
             q.updated_at,
             COALESCE(s.name, 'Khác') AS subject_name,
             COALESCE(c.name, '') AS chapter_name,
             COALESCE(l.name, '') AS lesson_name,
             COALESCE(qt.name, '') AS question_type_name
           FROM questions q
           LEFT JOIN question_types qt ON qt.id = q.question_type_id
           LEFT JOIN lessons l ON l.id = qt.lesson_id
           LEFT JOIN chapters c ON c.id = l.chapter_id
           LEFT JOIN subjects s ON s.id = c.subject_id
           WHERE ${conditions.join(' AND ')}
           ORDER BY RANDOM()
           LIMIT ?`,
        )
        .bind(...bindings, limit)
        .all<QuizBankQuestionItemRow>();

      return (res.results ?? []).map((r) => ({
        ...r,
        id: Number(r.id),
        question_type_id: Number(r.question_type_id),
        type: (r.type === 'msq' || r.type === 'sa' || r.type === 'tl'
          ? r.type
          : 'mcq') as ExamQuestionType,
        difficulty: (r.difficulty === 'easy' || r.difficulty === 'hard'
          ? r.difficulty
          : 'medium') as ExamDifficulty,
        is_dynamic: Number(r.is_dynamic ?? 0),
        view_count: Number(r.view_count ?? 0),
        use_count: Number(r.use_count ?? 0),
        is_active: Number(r.is_active ?? 1),
      }));
    },

    async listTeacherRosterStudents(teacherId: string): Promise<TeacherStudentRow[]> {
      const res = await db
        .prepare(
          `SELECT
             ts.id AS roster_id,
             ts.teacher_id,
             ts.student_id,
             ts.class_name,
             ts.notes,
             ts.created_at,
             u.email,
             u.full_name,
             u.student_class,
             COALESCE(u.student_code, '') AS student_code,
             u.created_at AS user_created_at
           FROM teacher_students ts
           INNER JOIN users u ON u.id = ts.student_id
           WHERE ts.teacher_id = ?
           ORDER BY ts.created_at DESC`,
        )
        .bind(teacherId)
        .all<TeacherStudentRow>();
      return res.results;
    },

    async upsertTeacherStudent(input: {
      id: string;
      teacherId: string;
      studentId: string;
      className: string;
      notes: string;
    }): Promise<void> {
      const now = new Date().toISOString();
      await db
        .prepare(
          `INSERT INTO teacher_students (id, teacher_id, student_id, class_name, notes, created_at)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(teacher_id, student_id) DO UPDATE SET
             class_name = CASE WHEN excluded.class_name <> '' THEN excluded.class_name ELSE teacher_students.class_name END,
             notes = CASE WHEN excluded.notes <> '' THEN excluded.notes ELSE teacher_students.notes END`,
        )
        .bind(input.id, input.teacherId, input.studentId, input.className, input.notes, now)
        .run();
    },

    async deleteTeacherStudent(teacherId: string, studentId: string): Promise<boolean> {
      const res = await db
        .prepare(`DELETE FROM teacher_students WHERE teacher_id = ? AND student_id = ?`)
        .bind(teacherId, studentId)
        .run();
      return (res.meta.changes ?? 0) > 0;
    },

    async insertAssignmentWithRecipients(
      assignment: AssignmentInsert,
      recipients: Array<{ id: string; studentId: string }>,
    ): Promise<TeacherAssignment> {
      const now = new Date().toISOString();
      await db
        .prepare(
          `INSERT INTO assignments (
             id, teacher_id, teacher_name, assignment_type, title, description,
             exam_id, exam_slug, lesson_url, target_class, due_at, created_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          assignment.id,
          assignment.teacherId,
          assignment.teacherName,
          assignment.assignmentType,
          assignment.title,
          assignment.description,
          assignment.examId,
          assignment.examSlug,
          assignment.lessonUrl,
          assignment.targetClass,
          assignment.dueAt,
          now,
        )
        .run();

      for (const rec of recipients) {
        await db
          .prepare(
            `INSERT INTO assignment_recipients (id, assignment_id, student_id, status, created_at)
             VALUES (?, ?, ?, 'assigned', ?)
             ON CONFLICT(assignment_id, student_id) DO NOTHING`,
          )
          .bind(rec.id, assignment.id, rec.studentId, now)
          .run();
      }

      const list = await this.listTeacherAssignments(assignment.teacherId);
      const created = list.find((a) => a.id === assignment.id);
      if (created) return created;
      return {
        ...assignment,
        createdAt: now,
        recipients: [],
      };
    },

    async listTeacherAssignments(teacherId?: string): Promise<TeacherAssignment[]> {
      const baseQuery = teacherId
        ? db
            .prepare(
              `SELECT * FROM assignments WHERE teacher_id = ? ORDER BY created_at DESC LIMIT 200`,
            )
            .bind(teacherId)
        : db.prepare(`SELECT * FROM assignments ORDER BY created_at DESC LIMIT 200`);

      const assignmentsRes = await baseQuery.all<{
        id: string;
        teacher_id: string;
        teacher_name: string;
        assignment_type: AssignmentType;
        title: string;
        description: string;
        exam_id: string | null;
        exam_slug: string | null;
        lesson_url: string | null;
        target_class: string;
        due_at: string | null;
        created_at: string;
      }>();

      const assignmentRows = assignmentsRes.results;
      if (assignmentRows.length === 0) return [];

      const assignmentIds = assignmentRows.map((a) => a.id);
      const placeholders = assignmentIds.map(() => '?').join(', ');
      const recRes = await db
        .prepare(
          `SELECT
             ar.assignment_id,
             ar.student_id,
             ar.status,
             ar.completed_at,
             u.full_name,
             u.email,
             u.student_class,
             COALESCE(u.student_code, '') AS student_code
           FROM assignment_recipients ar
           INNER JOIN users u ON u.id = ar.student_id
           WHERE ar.assignment_id IN (${placeholders})
           ORDER BY u.full_name ASC`,
        )
        .bind(...assignmentIds)
        .all<{
          assignment_id: string;
          student_id: string;
          status: AssignmentStatus;
          completed_at: string | null;
          full_name: string;
          email: string;
          student_class: string;
          student_code: string;
        }>();

      // Lookup exam attempts for assigned exams so teacher sees live completion from D1 exam submissions
      const examIds = [
        ...new Set(assignmentRows.map((a) => a.exam_id).filter((id): id is string => Boolean(id))),
      ];
      const attemptStats = new Map<
        string,
        { count: number; bestPct: number; latestAt: string | null }
      >();
      if (examIds.length > 0) {
        const examPlaceholders = examIds.map(() => '?').join(', ');
        const attRes = await db
          .prepare(
            `SELECT
               exam_id,
               user_id,
               COUNT(*) AS cnt,
               MAX(percentage) AS best_pct,
               MAX(submitted_at) AS latest_at
             FROM exam_attempts
             WHERE status = 'submitted' AND user_id IS NOT NULL AND exam_id IN (${examPlaceholders})
             GROUP BY exam_id, user_id`,
          )
          .bind(...examIds)
          .all<{
            exam_id: string;
            user_id: string;
            cnt: number;
            best_pct: number | null;
            latest_at: string | null;
          }>();
        for (const r of attRes.results) {
          attemptStats.set(`${r.exam_id}::${r.user_id}`, {
            count: Number(r.cnt ?? 0),
            bestPct: Number(r.best_pct ?? 0),
            latestAt: r.latest_at ?? null,
          });
        }
      }

      const byAssignment = new Map<string, AssignmentRecipientSummary[]>();
      const examByAssignment = new Map(assignmentRows.map((a) => [a.id, a.exam_id]));

      for (const r of recRes.results) {
        const examId = examByAssignment.get(r.assignment_id) ?? null;
        const stat = examId ? attemptStats.get(`${examId}::${r.student_id}`) : undefined;
        const effectiveStatus: AssignmentStatus = stat && stat.count > 0 ? 'completed' : r.status;
        const summary: AssignmentRecipientSummary = {
          studentId: r.student_id,
          studentName: r.full_name,
          studentEmail: r.email,
          studentClass: r.student_class,
          studentCode: r.student_code,
          status: effectiveStatus,
          completedAt: r.completed_at ?? stat?.latestAt ?? null,
          examAttemptCount: stat?.count ?? 0,
          examBestPercentage: stat ? stat.bestPct : null,
        };
        const list = byAssignment.get(r.assignment_id) ?? [];
        list.push(summary);
        byAssignment.set(r.assignment_id, list);
      }

      return assignmentRows.map((a) => ({
        id: a.id,
        teacherId: a.teacher_id,
        teacherName: a.teacher_name,
        assignmentType: a.assignment_type,
        title: a.title,
        description: a.description,
        examId: a.exam_id,
        examSlug: a.exam_slug,
        lessonUrl: a.lesson_url,
        targetClass: a.target_class,
        dueAt: a.due_at,
        createdAt: a.created_at,
        recipients: byAssignment.get(a.id) ?? [],
      }));
    },

    async deleteAssignment(id: string, teacherId?: string): Promise<boolean> {
      const res = teacherId
        ? await db
            .prepare(`DELETE FROM assignments WHERE id = ? AND teacher_id = ?`)
            .bind(id, teacherId)
            .run()
        : await db.prepare(`DELETE FROM assignments WHERE id = ?`).bind(id).run();
      return (res.meta.changes ?? 0) > 0;
    },

    async listStudentAssignments(studentId: string): Promise<StudentAssignmentItem[]> {
      const res = await db
        .prepare(
          `SELECT
             a.id,
             ar.id AS recipient_id,
             a.teacher_id,
             a.teacher_name,
             a.assignment_type,
             a.title,
             a.description,
             a.exam_id,
             a.exam_slug,
             a.lesson_url,
             a.target_class,
             a.due_at,
             ar.status,
             ar.completed_at,
             a.created_at
           FROM assignment_recipients ar
           INNER JOIN assignments a ON a.id = ar.assignment_id
           WHERE ar.student_id = ?
           ORDER BY a.created_at DESC
           LIMIT 200`,
        )
        .bind(studentId)
        .all<{
          id: string;
          recipient_id: string;
          teacher_id: string;
          teacher_name: string;
          assignment_type: AssignmentType;
          title: string;
          description: string;
          exam_id: string | null;
          exam_slug: string | null;
          lesson_url: string | null;
          target_class: string;
          due_at: string | null;
          status: AssignmentStatus;
          completed_at: string | null;
          created_at: string;
        }>();

      const rows = res.results;
      if (rows.length === 0) return [];

      const examIds = [
        ...new Set(rows.map((r) => r.exam_id).filter((id): id is string => Boolean(id))),
      ];
      const bestAttempts = new Map<
        string,
        {
          id: string;
          score: number;
          totalPoints: number;
          percentage: number;
          submittedAt: string | null;
        }
      >();

      if (examIds.length > 0) {
        const placeholders = examIds.map(() => '?').join(', ');
        const attRes = await db
          .prepare(
            `SELECT id, exam_id, score, total_points, percentage, submitted_at
             FROM exam_attempts
             WHERE user_id = ? AND status = 'submitted' AND exam_id IN (${placeholders})
             ORDER BY percentage DESC, submitted_at DESC`,
          )
          .bind(studentId, ...examIds)
          .all<{
            id: string;
            exam_id: string;
            score: number;
            total_points: number;
            percentage: number;
            submitted_at: string | null;
          }>();
        for (const att of attRes.results) {
          if (!bestAttempts.has(att.exam_id)) {
            bestAttempts.set(att.exam_id, {
              id: att.id,
              score: Number(att.score),
              totalPoints: Number(att.total_points),
              percentage: Number(att.percentage),
              submittedAt: att.submitted_at,
            });
          }
        }
      }

      return rows.map((r) => {
        const best = r.exam_id ? bestAttempts.get(r.exam_id) : undefined;
        return {
          id: r.id,
          recipientId: r.recipient_id,
          teacherId: r.teacher_id,
          teacherName: r.teacher_name,
          assignmentType: r.assignment_type,
          title: r.title,
          description: r.description,
          examId: r.exam_id,
          examSlug: r.exam_slug,
          lessonUrl: r.lesson_url,
          targetClass: r.target_class,
          dueAt: r.due_at,
          status: best ? 'completed' : r.status,
          completedAt: r.completed_at ?? best?.submittedAt ?? null,
          createdAt: r.created_at,
          examAttemptId: best?.id ?? null,
          examBestScore: best?.score ?? null,
          examTotalPoints: best?.totalPoints ?? null,
          examBestPercentage: best?.percentage ?? null,
        };
      });
    },

    async updateStudentAssignmentStatus(
      assignmentId: string,
      studentId: string,
      status: AssignmentStatus,
    ): Promise<boolean> {
      const completedAt = status === 'completed' ? new Date().toISOString() : null;
      const res = await db
        .prepare(
          `UPDATE assignment_recipients
           SET status = ?, completed_at = ?
           WHERE assignment_id = ? AND student_id = ?`,
        )
        .bind(status, completedAt, assignmentId, studentId)
        .run();
      return (res.meta.changes ?? 0) > 0;
    },

    async insertNotifications(items: readonly NotificationInsert[]): Promise<UserNotification[]> {
      if (items.length === 0) return [];
      const now = new Date().toISOString();
      const inserted: UserNotification[] = [];
      for (const item of items) {
        await db
          .prepare(
            `INSERT INTO notifications (
               id, user_id, sender_id, sender_name, type, title, message, link_url, is_read, created_at
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
          )
          .bind(
            item.id,
            item.userId,
            item.senderId,
            item.senderName,
            item.type,
            item.title,
            item.message,
            item.linkUrl,
            now,
          )
          .run();

        inserted.push({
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
        });
      }
      return inserted;
    },

    async listUserNotifications(
      userId: string,
      limit = 30,
    ): Promise<{ items: UserNotification[]; unreadCount: number }> {
      const safeLimit = Math.max(1, Math.min(100, Math.floor(limit)));
      const [listRes, countRow] = await Promise.all([
        db
          .prepare(
            `SELECT * FROM notifications
             WHERE user_id = ?
             ORDER BY created_at DESC
             LIMIT ?`,
          )
          .bind(userId, safeLimit)
          .all<{
            id: string;
            user_id: string;
            sender_id: string | null;
            sender_name: string;
            type: NotificationType;
            title: string;
            message: string;
            link_url: string | null;
            is_read: number;
            read_at: string | null;
            created_at: string;
          }>(),
        db
          .prepare(`SELECT COUNT(*) AS cnt FROM notifications WHERE user_id = ? AND is_read = 0`)
          .bind(userId)
          .first<{ cnt: number }>(),
      ]);

      return {
        items: listRes.results.map((r) => ({
          id: r.id,
          userId: r.user_id,
          senderId: r.sender_id,
          senderName: r.sender_name,
          type: r.type,
          title: r.title,
          message: r.message,
          linkUrl: r.link_url,
          isRead: r.is_read === 1,
          readAt: r.read_at,
          createdAt: r.created_at,
        })),
        unreadCount: Number(countRow?.cnt ?? 0),
      };
    },

    async markNotificationRead(id: string, userId: string): Promise<boolean> {
      const now = new Date().toISOString();
      const res = await db
        .prepare(
          `UPDATE notifications
           SET is_read = 1, read_at = COALESCE(read_at, ?)
           WHERE id = ? AND user_id = ?`,
        )
        .bind(now, id, userId)
        .run();
      return (res.meta.changes ?? 0) > 0;
    },

    async markAllNotificationsRead(userId: string): Promise<number> {
      const now = new Date().toISOString();
      const res = await db
        .prepare(
          `UPDATE notifications
           SET is_read = 1, read_at = COALESCE(read_at, ?)
           WHERE user_id = ? AND is_read = 0`,
        )
        .bind(now, userId)
        .run();
      return Number(res.meta.changes ?? 0);
    },

    async listLearningEvents(userId: string, grade?: number): Promise<LearningEventRow[]> {
      const hasGrade = typeof grade === 'number' && Number.isInteger(grade);
      const sql = hasGrade
        ? `SELECT * FROM learning_events
           WHERE user_id = ? AND grade = ?
           ORDER BY created_at ASC, id ASC`
        : `SELECT * FROM learning_events
           WHERE user_id = ?
           ORDER BY created_at ASC, id ASC`;
      const stmt = hasGrade ? db.prepare(sql).bind(userId, grade) : db.prepare(sql).bind(userId);
      const { results } = await stmt.all<LearningEventRow>();
      return results.map((r) => ({
        ...r,
        grade: Number(r.grade),
        score_pct: r.score_pct === null || r.score_pct === undefined ? null : Number(r.score_pct),
      }));
    },

    async upsertLearningEvents(
      items: readonly LearningEventInsert[],
    ): Promise<{ inserted: number }> {
      let inserted = 0;
      for (const item of items) {
        const res = await db
          .prepare(
            `INSERT OR IGNORE INTO learning_events (
               id, user_id, grade, target, kind, score_pct, payload_json, created_at
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          )
          .bind(
            item.id,
            item.userId,
            item.grade,
            item.target,
            item.kind,
            item.scorePct,
            item.payloadJson,
            item.createdAt,
          )
          .run();
        inserted += Number(res.meta.changes ?? 0);
      }
      return { inserted };
    },

    async getLearningStreak(userId: string): Promise<LearningStreakRow | null> {
      const row = await db
        .prepare(`SELECT * FROM learning_streaks WHERE user_id = ? LIMIT 1`)
        .bind(userId)
        .first<LearningStreakRow>();
      if (!row) return null;
      return {
        ...row,
        stars: Number(row.stars),
        current_streak: Number(row.current_streak),
        best_streak: Number(row.best_streak),
      };
    },

    async upsertLearningStreak(streak: LearningStreakUpsert): Promise<LearningStreakRow> {
      await db
        .prepare(
          `INSERT INTO learning_streaks (
             user_id, stars, current_streak, best_streak, last_active_date, updated_at
           ) VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(user_id) DO UPDATE SET
             stars = excluded.stars,
             current_streak = excluded.current_streak,
             best_streak = excluded.best_streak,
             last_active_date = excluded.last_active_date,
             updated_at = excluded.updated_at`,
        )
        .bind(
          streak.userId,
          streak.stars,
          streak.currentStreak,
          streak.bestStreak,
          streak.lastActiveDate,
          streak.updatedAt,
        )
        .run();

      return {
        user_id: streak.userId,
        stars: streak.stars,
        current_streak: streak.currentStreak,
        best_streak: streak.bestStreak,
        last_active_date: streak.lastActiveDate,
        updated_at: streak.updatedAt,
      };
    },

    async insertArenaRun(run: ArenaRunInsert): Promise<ArenaRunRow> {
      await db
        .prepare(
          `INSERT INTO arena_runs (
             id, user_id, nickname, grade, format, mode, seed,
             score, correct_count, total_count, best_combo, duration_seconds, created_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          run.id,
          run.userId,
          run.nickname,
          run.grade,
          run.format,
          run.mode,
          run.seed,
          run.score,
          run.correctCount,
          run.totalCount,
          run.bestCombo,
          run.durationSeconds,
          run.createdAt,
        )
        .run();
      return {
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
    },

    async listArenaLeaderboard(grade: string, format: string, limit = 20): Promise<ArenaRunRow[]> {
      const safeLimit = Math.max(1, Math.min(50, Math.floor(limit)));
      const { results } = await db
        .prepare(
          `SELECT * FROM arena_runs
           WHERE grade = ? AND format = ?
           ORDER BY score DESC, correct_count DESC, duration_seconds ASC
           LIMIT ?`,
        )
        .bind(grade, format, safeLimit)
        .all<ArenaRunRow>();
      return results.map((r) => ({
        ...r,
        score: Number(r.score),
        correct_count: Number(r.correct_count),
        total_count: Number(r.total_count),
        best_combo: Number(r.best_combo),
        duration_seconds: Number(r.duration_seconds),
      }));
    },

    async createArenaRoom(room: ArenaRoomInsert): Promise<ArenaRoomRow> {
      await db
        .prepare(
          `INSERT INTO arena_rooms (
             id, pin_code, host_user_id, title, grade, format, questions_json,
             status, current_index, question_started_at, created_at, expires_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          room.id,
          room.pinCode,
          room.hostUserId,
          room.title,
          room.grade,
          room.format,
          room.questionsJson,
          room.status,
          room.currentIndex,
          room.questionStartedAt,
          room.createdAt,
          room.expiresAt,
        )
        .run();
      return {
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
    },

    async getArenaRoomByPin(pinCode: string): Promise<ArenaRoomRow | null> {
      const row = await db
        .prepare(`SELECT * FROM arena_rooms WHERE pin_code = ? LIMIT 1`)
        .bind(pinCode)
        .first<ArenaRoomRow>();
      if (!row) return null;
      return { ...row, current_index: Number(row.current_index) };
    },

    async updateArenaRoomState(
      pinCode: string,
      patch: { status?: ArenaRoomStatus; currentIndex?: number; questionStartedAt?: string | null },
    ): Promise<ArenaRoomRow | null> {
      const current = await this.getArenaRoomByPin(pinCode);
      if (!current) return null;
      const nextStatus = patch.status ?? current.status;
      const nextIdx = patch.currentIndex ?? current.current_index;
      const nextStarted =
        patch.questionStartedAt !== undefined
          ? patch.questionStartedAt
          : current.question_started_at;
      await db
        .prepare(
          `UPDATE arena_rooms
           SET status = ?, current_index = ?, question_started_at = ?
           WHERE pin_code = ?`,
        )
        .bind(nextStatus, nextIdx, nextStarted, pinCode)
        .run();
      return {
        ...current,
        status: nextStatus,
        current_index: nextIdx,
        question_started_at: nextStarted,
      };
    },

    async insertArenaRoomPlayer(player: ArenaRoomPlayerInsert): Promise<ArenaRoomPlayerRow> {
      await db
        .prepare(
          `INSERT INTO arena_room_players (
             id, room_id, nickname, avatar, score, combo, last_answered_idx, joined_at
           ) VALUES (?, ?, ?, ?, 0, 0, -1, ?)`,
        )
        .bind(player.id, player.roomId, player.nickname, player.avatar, player.joinedAt)
        .run();
      return {
        id: player.id,
        room_id: player.roomId,
        nickname: player.nickname,
        avatar: player.avatar,
        score: 0,
        combo: 0,
        last_answered_idx: -1,
        joined_at: player.joinedAt,
      };
    },

    async listArenaRoomPlayers(roomId: string): Promise<ArenaRoomPlayerRow[]> {
      const { results } = await db
        .prepare(
          `SELECT * FROM arena_room_players
           WHERE room_id = ?
           ORDER BY score DESC, joined_at ASC`,
        )
        .bind(roomId)
        .all<ArenaRoomPlayerRow>();
      return results.map((r) => ({
        ...r,
        score: Number(r.score),
        combo: Number(r.combo),
        last_answered_idx: Number(r.last_answered_idx),
      }));
    },

    async getArenaRoomPlayerById(playerId: string): Promise<ArenaRoomPlayerRow | null> {
      const row = await db
        .prepare(`SELECT * FROM arena_room_players WHERE id = ? LIMIT 1`)
        .bind(playerId)
        .first<ArenaRoomPlayerRow>();
      if (!row) return null;
      return {
        ...row,
        score: Number(row.score),
        combo: Number(row.combo),
        last_answered_idx: Number(row.last_answered_idx),
      };
    },

    async recordArenaPlayerAnswer(
      playerId: string,
      questionIdx: number,
      pointsDelta: number,
      isCorrect: boolean,
    ): Promise<{ ok: boolean; player: ArenaRoomPlayerRow | null }> {
      const res = await db
        .prepare(
          `UPDATE arena_room_players
           SET score = score + ?,
               combo = CASE WHEN ? = 1 THEN combo + 1 ELSE 0 END,
               last_answered_idx = ?
           WHERE id = ? AND last_answered_idx < ?`,
        )
        .bind(pointsDelta, isCorrect ? 1 : 0, questionIdx, playerId, questionIdx)
        .run();
      const updated = await this.getArenaRoomPlayerById(playerId);
      return { ok: Number(res.meta.changes ?? 0) > 0, player: updated };
    },

    async listCommunityPosts(options: CommunityPostListOptions) {
      const clauses: string[] = [];
      const params: unknown[] = [];

      if (options.postType) {
        clauses.push('post_type = ?');
        params.push(options.postType);
      }
      if (options.grade) {
        clauses.push('grade = ?');
        params.push(options.grade);
      }
      if (options.authorRole === 'staff') {
        clauses.push(`author_role IN ('admin', 'teacher')`);
      } else if (options.authorRole) {
        clauses.push('author_role = ?');
        params.push(options.authorRole);
      }
      if (options.solved !== undefined) {
        clauses.push('is_solved = ?');
        params.push(options.solved ? 1 : 0);
      }
      if (options.tag) {
        clauses.push(`LOWER(tags_json) LIKE ? ESCAPE '\\'`);
        params.push(`%"${escapeSqlLike(options.tag.toLowerCase())}"%`);
      }
      if (options.search) {
        const pattern = `%${escapeSqlLike(options.search.toLowerCase())}%`;
        clauses.push(
          `(LOWER(title) LIKE ? ESCAPE '\\' OR LOWER(body_md) LIKE ? ESCAPE '\\' OR LOWER(topic) LIKE ? ESCAPE '\\')`,
        );
        params.push(pattern, pattern, pattern);
      }
      if (options.contextType) {
        clauses.push('context_type = ?');
        params.push(options.contextType);
      }
      if (options.contextRef) {
        clauses.push('context_ref = ?');
        params.push(options.contextRef);
      }

      const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
      const orderBy =
        options.sort === 'top'
          ? 'is_pinned DESC, upvote_count DESC, created_at DESC'
          : options.sort === 'discussed'
            ? 'is_pinned DESC, comment_count DESC, created_at DESC'
            : 'is_pinned DESC, created_at DESC';

      const countRow = await db
        .prepare(`SELECT COUNT(*) AS total FROM community_posts ${whereSql}`)
        .bind(...params)
        .first<{ total: number }>();
      const total = Number(countRow?.total ?? 0);

      const offset = (options.page - 1) * options.pageSize;
      const { results } = await db
        .prepare(`SELECT * FROM community_posts ${whereSql} ORDER BY ${orderBy} LIMIT ? OFFSET ?`)
        .bind(...params, options.pageSize, offset)
        .all<CommunityPostRow>();
      const rows = results.map(normalizeCommunityPostRow);

      let upvotedPostIds: string[] = [];
      if (options.viewerUserId && rows.length > 0) {
        const placeholders = rows.map(() => '?').join(', ');
        const votesRes = await db
          .prepare(
            `SELECT post_id FROM community_post_votes WHERE user_id = ? AND post_id IN (${placeholders})`,
          )
          .bind(options.viewerUserId, ...rows.map((r) => r.id))
          .all<{ post_id: string }>();
        upvotedPostIds = votesRes.results.map((v) => v.post_id);
      }

      return { rows, total, upvotedPostIds };
    },

    async getCommunityPostBySlugOrId(slugOrId: string, viewerUserId?: string | null) {
      const row = await db
        .prepare(`SELECT * FROM community_posts WHERE slug = ? OR id = ? LIMIT 1`)
        .bind(slugOrId, slugOrId)
        .first<CommunityPostRow>();
      if (!row) return null;

      let viewerUpvoted = false;
      if (viewerUserId) {
        const vote = await db
          .prepare(
            `SELECT 1 AS hit FROM community_post_votes WHERE post_id = ? AND user_id = ? LIMIT 1`,
          )
          .bind(row.id, viewerUserId)
          .first<{ hit: number }>();
        viewerUpvoted = Boolean(vote);
      }
      return { row: normalizeCommunityPostRow(row), viewerUpvoted };
    },

    async incrementCommunityPostViewCount(id: string) {
      await db
        .prepare(`UPDATE community_posts SET view_count = view_count + 1 WHERE id = ?`)
        .bind(id)
        .run();
    },

    async insertCommunityPost(post: CommunityPostInsert): Promise<CommunityPostRow> {
      const now = new Date().toISOString();
      await db
        .prepare(
          `INSERT INTO community_posts (
             id, slug, post_type, title, body_md, hint_md, solution_md, grade, topic,
             difficulty, tags_json, image_url, context_type, context_ref, context_title,
             author_id, author_name, author_role, author_class, is_pinned, is_locked, is_solved,
             accepted_comment_id, upvote_count, comment_count, view_count, created_at, updated_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, NULL, 0, 0, 0, ?, ?)`,
        )
        .bind(
          post.id,
          post.slug,
          post.postType,
          post.title,
          post.bodyMd,
          post.hintMd,
          post.solutionMd,
          post.grade,
          post.topic,
          post.difficulty,
          post.tagsJson,
          post.imageUrl,
          post.contextType,
          post.contextRef,
          post.contextTitle,
          post.authorId,
          post.authorName,
          post.authorRole,
          post.authorClass,
          post.isPinned,
          now,
          now,
        )
        .run();

      return {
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
    },

    async updateCommunityPost(id: string, patch: CommunityPostUpdate) {
      const existing = await this.getCommunityPostBySlugOrId(id);
      if (!existing) return null;
      const cur = existing.row;
      const now = new Date().toISOString();

      const next: CommunityPostRow = {
        ...cur,
        post_type: patch.postType ?? cur.post_type,
        title: patch.title ?? cur.title,
        body_md: patch.bodyMd ?? cur.body_md,
        hint_md: patch.hintMd ?? cur.hint_md,
        solution_md: patch.solutionMd ?? cur.solution_md,
        grade: patch.grade ?? cur.grade,
        topic: patch.topic ?? cur.topic,
        difficulty: patch.difficulty ?? cur.difficulty,
        tags_json: patch.tagsJson ?? cur.tags_json,
        image_url: patch.imageUrl !== undefined ? patch.imageUrl : cur.image_url,
        is_pinned: patch.isPinned ?? cur.is_pinned,
        is_locked: patch.isLocked ?? cur.is_locked,
        updated_at: now,
      };

      await db
        .prepare(
          `UPDATE community_posts
           SET post_type = ?, title = ?, body_md = ?, hint_md = ?, solution_md = ?,
               grade = ?, topic = ?, difficulty = ?, tags_json = ?, image_url = ?,
               is_pinned = ?, is_locked = ?, updated_at = ?
           WHERE id = ?`,
        )
        .bind(
          next.post_type,
          next.title,
          next.body_md,
          next.hint_md,
          next.solution_md,
          next.grade,
          next.topic,
          next.difficulty,
          next.tags_json,
          next.image_url,
          next.is_pinned,
          next.is_locked,
          now,
          id,
        )
        .run();

      return next;
    },

    async deleteCommunityPost(id: string) {
      const res = await db.prepare(`DELETE FROM community_posts WHERE id = ?`).bind(id).run();
      return Number(res.meta.changes ?? 0) > 0;
    },

    async toggleCommunityPostVote(postId: string, userId: string) {
      const post = await db
        .prepare(`SELECT id FROM community_posts WHERE id = ? LIMIT 1`)
        .bind(postId)
        .first<{ id: string }>();
      if (!post) return null;

      const existing = await db
        .prepare(
          `SELECT 1 AS hit FROM community_post_votes WHERE post_id = ? AND user_id = ? LIMIT 1`,
        )
        .bind(postId, userId)
        .first<{ hit: number }>();

      let upvoted: boolean;
      if (existing) {
        await db
          .prepare(`DELETE FROM community_post_votes WHERE post_id = ? AND user_id = ?`)
          .bind(postId, userId)
          .run();
        upvoted = false;
      } else {
        await db
          .prepare(
            `INSERT INTO community_post_votes (post_id, user_id, created_at) VALUES (?, ?, ?)`,
          )
          .bind(postId, userId, new Date().toISOString())
          .run();
        upvoted = true;
      }

      const countRow = await db
        .prepare(`SELECT COUNT(*) AS cnt FROM community_post_votes WHERE post_id = ?`)
        .bind(postId)
        .first<{ cnt: number }>();
      const upvoteCount = Number(countRow?.cnt ?? 0);
      await db
        .prepare(`UPDATE community_posts SET upvote_count = ? WHERE id = ?`)
        .bind(upvoteCount, postId)
        .run();

      return { upvoted, upvoteCount };
    },

    async listCommunityComments(postId: string, viewerUserId?: string | null) {
      const { results } = await db
        .prepare(`SELECT * FROM community_comments WHERE post_id = ? ORDER BY created_at ASC`)
        .bind(postId)
        .all<CommunityCommentRow>();
      const rows = results.map(normalizeCommunityCommentRow);

      let upvotedCommentIds: string[] = [];
      if (viewerUserId && rows.length > 0) {
        const placeholders = rows.map(() => '?').join(', ');
        const votesRes = await db
          .prepare(
            `SELECT comment_id FROM community_comment_votes WHERE user_id = ? AND comment_id IN (${placeholders})`,
          )
          .bind(viewerUserId, ...rows.map((r) => r.id))
          .all<{ comment_id: string }>();
        upvotedCommentIds = votesRes.results.map((v) => v.comment_id);
      }

      return { rows, upvotedCommentIds };
    },

    async getCommunityCommentById(id: string) {
      const row = await db
        .prepare(`SELECT * FROM community_comments WHERE id = ? LIMIT 1`)
        .bind(id)
        .first<CommunityCommentRow>();
      return row ? normalizeCommunityCommentRow(row) : null;
    },

    async insertCommunityComment(comment: CommunityCommentInsert): Promise<CommunityCommentRow> {
      const now = new Date().toISOString();
      await db
        .prepare(
          `INSERT INTO community_comments (
             id, post_id, parent_id, comment_type, body_md, image_url, is_spoiler, is_accepted,
             author_id, author_name, author_role, author_class, upvote_count, created_at, updated_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, 0, ?, ?)`,
        )
        .bind(
          comment.id,
          comment.postId,
          comment.parentId,
          comment.commentType,
          comment.bodyMd,
          comment.imageUrl,
          comment.isSpoiler,
          comment.authorId,
          comment.authorName,
          comment.authorRole,
          comment.authorClass,
          now,
          now,
        )
        .run();

      await db
        .prepare(
          `UPDATE community_posts
           SET comment_count = (SELECT COUNT(*) FROM community_comments WHERE post_id = ?),
               updated_at = ?
           WHERE id = ?`,
        )
        .bind(comment.postId, now, comment.postId)
        .run();

      return {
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
    },

    async updateCommunityComment(id: string, patch: CommunityCommentUpdate) {
      const cur = await this.getCommunityCommentById(id);
      if (!cur) return null;
      const now = new Date().toISOString();
      const next: CommunityCommentRow = {
        ...cur,
        comment_type: patch.commentType ?? cur.comment_type,
        body_md: patch.bodyMd ?? cur.body_md,
        image_url: patch.imageUrl !== undefined ? patch.imageUrl : cur.image_url,
        is_spoiler: patch.isSpoiler ?? cur.is_spoiler,
        updated_at: now,
      };

      await db
        .prepare(
          `UPDATE community_comments
           SET comment_type = ?, body_md = ?, image_url = ?, is_spoiler = ?, updated_at = ?
           WHERE id = ?`,
        )
        .bind(next.comment_type, next.body_md, next.image_url, next.is_spoiler, now, id)
        .run();

      return next;
    },

    async deleteCommunityComment(id: string) {
      const existing = await this.getCommunityCommentById(id);
      if (!existing) return { deleted: false, postId: null };

      const res = await db.prepare(`DELETE FROM community_comments WHERE id = ?`).bind(id).run();
      const deleted = Number(res.meta.changes ?? 0) > 0;
      if (deleted) {
        const postId = existing.post_id;
        await db
          .prepare(
            `UPDATE community_posts
             SET comment_count = (SELECT COUNT(*) FROM community_comments WHERE post_id = ?),
                 is_solved = CASE
                   WHEN accepted_comment_id IS NOT NULL AND NOT EXISTS (
                     SELECT 1 FROM community_comments WHERE id = community_posts.accepted_comment_id
                   ) THEN 0
                   ELSE is_solved
                 END,
                 accepted_comment_id = CASE
                   WHEN accepted_comment_id IS NOT NULL AND NOT EXISTS (
                     SELECT 1 FROM community_comments WHERE id = community_posts.accepted_comment_id
                   ) THEN NULL
                   ELSE accepted_comment_id
                 END
             WHERE id = ?`,
          )
          .bind(postId, postId)
          .run();
        return { deleted: true, postId };
      }
      return { deleted: false, postId: null };
    },

    async toggleCommunityCommentVote(commentId: string, userId: string) {
      const comment = await db
        .prepare(`SELECT id FROM community_comments WHERE id = ? LIMIT 1`)
        .bind(commentId)
        .first<{ id: string }>();
      if (!comment) return null;

      const existing = await db
        .prepare(
          `SELECT 1 AS hit FROM community_comment_votes WHERE comment_id = ? AND user_id = ? LIMIT 1`,
        )
        .bind(commentId, userId)
        .first<{ hit: number }>();

      let upvoted: boolean;
      if (existing) {
        await db
          .prepare(`DELETE FROM community_comment_votes WHERE comment_id = ? AND user_id = ?`)
          .bind(commentId, userId)
          .run();
        upvoted = false;
      } else {
        await db
          .prepare(
            `INSERT INTO community_comment_votes (comment_id, user_id, created_at) VALUES (?, ?, ?)`,
          )
          .bind(commentId, userId, new Date().toISOString())
          .run();
        upvoted = true;
      }

      const countRow = await db
        .prepare(`SELECT COUNT(*) AS cnt FROM community_comment_votes WHERE comment_id = ?`)
        .bind(commentId)
        .first<{ cnt: number }>();
      const upvoteCount = Number(countRow?.cnt ?? 0);
      await db
        .prepare(`UPDATE community_comments SET upvote_count = ? WHERE id = ?`)
        .bind(upvoteCount, commentId)
        .run();

      return { upvoted, upvoteCount };
    },

    async setCommunityAcceptedComment(postId: string, commentId: string | null) {
      const postRes = await this.getCommunityPostBySlugOrId(postId);
      if (!postRes) return { post: null, comment: null };

      await db
        .prepare(`UPDATE community_comments SET is_accepted = 0 WHERE post_id = ?`)
        .bind(postId)
        .run();

      let acceptedComment: CommunityCommentRow | null = null;
      if (commentId) {
        const target = await this.getCommunityCommentById(commentId);
        if (!target || target.post_id !== postId) {
          return { post: postRes.row, comment: null };
        }
        await db
          .prepare(`UPDATE community_comments SET is_accepted = 1 WHERE id = ?`)
          .bind(commentId)
          .run();
        acceptedComment = { ...target, is_accepted: 1 };
      }

      const now = new Date().toISOString();
      await db
        .prepare(
          `UPDATE community_posts
           SET accepted_comment_id = ?, is_solved = ?, updated_at = ?
           WHERE id = ?`,
        )
        .bind(commentId, commentId ? 1 : 0, now, postId)
        .run();

      const updatedPost: CommunityPostRow = {
        ...postRes.row,
        accepted_comment_id: commentId,
        is_solved: commentId ? 1 : 0,
        updated_at: now,
      };
      return { post: updatedPost, comment: acceptedComment };
    },
  };
}
