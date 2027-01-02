import { type AdminSubmissionSummary } from '@toan1/shared';
import type {
  ExamAttemptComplete,
  ExamAttemptInsert,
  ExamAttemptRow,
  ExamBankQuestionLink,
  ExamInsert,
  ExamRow,
  ExamSummaryRow,
  ExamUpdate,
  Toan1Repository,
} from '../types.js';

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

const EXAM_SUMMARY_COLS_ALIASED = EXAM_SUMMARY_COLUMN_LIST.map((col) => `e.${col}`).join(', ');
const EXAM_SUMMARY_COLS_ALIASED_NO_VIEW = EXAM_SUMMARY_COLUMN_LIST.filter(
  (col) => col !== 'view_count',
)
  .map((col) => `e.${col}`)
  .join(', ');

export function createExamRepository(
  db: D1Database,
): Pick<
  Toan1Repository,
  | 'listPublicExams'
  | 'getExamBySlugOrId'
  | 'incrementExamViewCount'
  | 'listAdminExams'
  | 'insertExam'
  | 'updateExam'
  | 'updateExamQuestionsJson'
  | 'syncExamBankQuestions'
  | 'listExamBankQuestions'
  | 'listLinkedExamIdsByBankQuestion'
  | 'deleteExam'
  | 'examSlugExists'
  | 'countSubmittedAttemptsForExam'
  | 'countAttemptsForExamActor'
  | 'insertExamAttempt'
  | 'getExamAttemptById'
  | 'updateExamAttemptDraft'
  | 'completeExamAttempt'
  | 'listAdminSubmissions'
  | 'updateAttemptEssayGrades'
  | 'deleteExamAttempt'
> {
  return {
    async listPublicExams(gradeFilter?: string): Promise<ExamSummaryRow[]> {
      const selectCols = `${EXAM_SUMMARY_COLS_ALIASED_NO_VIEW},
        (e.view_count + (SELECT COUNT(*) FROM exam_attempts a WHERE a.exam_id = e.id)) AS view_count`;
      if (gradeFilter && gradeFilter !== 'all') {
        const res = await db
          .prepare(
            `SELECT ${selectCols}
             FROM exams e
             WHERE e.status = 'published' AND e.is_public = 1 AND e.grade = ?
             ORDER BY e.created_at DESC`,
          )
          .bind(gradeFilter)
          .all<ExamSummaryRow>();
        return res.results;
      }

      const res = await db
        .prepare(
          `SELECT ${selectCols}
           FROM exams e
           WHERE e.status = 'published' AND e.is_public = 1
           ORDER BY e.created_at DESC`,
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
  };
}
