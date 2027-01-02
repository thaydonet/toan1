import { TEACHER_PRIVATE_BANK_SOURCE } from '@toan1/shared';
import type {
  BankQuestionInsert,
  BankQuestionRow,
  BankQuestionUpdate,
  ListBankQuestionsOptions,
  Toan1Repository,
} from '../types.js';
import {
  isDynamicQuestionText,
  type ResolvedQuestionTypeLocation,
  invalidateQuizBankMetaCache,
  isAuthorTeacher,
  ensureQuestionTypeId,
} from './quiz-helpers.js';

export function createBankRepository(
  db: D1Database,
): Pick<
  Toan1Repository,
  | 'listBankQuestions'
  | 'getBankQuestionById'
  | 'insertBankQuestions'
  | 'updateBankQuestion'
  | 'deleteBankQuestion'
> {
  return {
    async listBankQuestions(options: ListBankQuestionsOptions = {}): Promise<BankQuestionRow[]> {
      const { grade: gradeFilter, type: typeFilter, scope = 'd1', ownerId } = options;
      const conditions: string[] = [`q.is_active = 1`];
      const bindings: unknown[] = [];

      if (scope === 'teacher') {
        if (!ownerId) return [];
        conditions.push(`(q.is_shared = 0 OR q.source = ?)`);
        bindings.push(TEACHER_PRIVATE_BANK_SOURCE);
        conditions.push(`q.created_by = ?`);
        bindings.push(ownerId);
      } else {
        conditions.push(`q.is_shared = 1`);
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
          q.is_shared,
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
             q.is_shared,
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
      const qtCache = new Map<string, ResolvedQuestionTypeLocation>();
      const teacherRoleCache = new Map<string, boolean>();
      let touchedShared = false;

      const preparedItems: Array<{
        item: BankQuestionInsert;
        resolved: ResolvedQuestionTypeLocation;
        isDynamic: number;
        source: string | null;
        isShared: number;
        stmt: D1PreparedStatement;
      }> = [];

      for (const item of items) {
        const cacheKey = `${item.subjectId ?? ''}|${item.chapterId ?? ''}|${item.lessonId ?? ''}|${item.questionTypeId ?? ''}|${item.grade}|${item.chapter}|${item.lesson}|${item.questionType ?? ''}`;
        let resolved = qtCache.get(cacheKey);
        if (!resolved) {
          resolved = await ensureQuestionTypeId(db, {
            subjectId: item.subjectId,
            chapterId: item.chapterId,
            lessonId: item.lessonId,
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

        let authorIsTeacher = false;
        if (item.createdBy) {
          const cachedRole = teacherRoleCache.get(item.createdBy);
          if (cachedRole !== undefined) {
            authorIsTeacher = cachedRole;
          } else {
            authorIsTeacher = await isAuthorTeacher(db, item.createdBy);
            teacherRoleCache.set(item.createdBy, authorIsTeacher);
          }
        }
        const isShared =
          item.isShared === false || source === TEACHER_PRIVATE_BANK_SOURCE || authorIsTeacher
            ? 0
            : 1;
        if (isShared === 1) touchedShared = true;

        const stmt = db
          .prepare(
            `INSERT INTO questions (
               question_type_id, subject_id, chapter_id, lesson_id,
               type, question_text,
               option_a, option_b, option_c, option_d,
               correct_option, explanation, difficulty, is_dynamic, source,
               is_shared, is_active, created_by, created_at, updated_at
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`,
          )
          .bind(
            resolved.id,
            resolved.subjectId,
            resolved.chapterId,
            resolved.lessonId,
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
            isShared,
            item.createdBy,
            now,
            now,
          );

        preparedItems.push({ item, resolved, isDynamic, source, isShared, stmt });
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
            is_shared: entry.isShared,
            created_by: entry.item.createdBy,
            created_at: now,
            updated_at: now,
          });
        }
      }

      if (touchedShared) {
        await invalidateQuizBankMetaCache(db);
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
          `SELECT id, source, created_by, created_at, is_shared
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
          is_shared: number;
        }>();

      if (!existing) {
        return null;
      }

      const now = new Date().toISOString();
      const resolved = await ensureQuestionTypeId(db, {
        subjectId: patch.subjectId,
        chapterId: patch.chapterId,
        lessonId: patch.lessonId,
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

      const authorIsTeacher = await isAuthorTeacher(db, existing.created_by);
      const isShared =
        existing.is_shared === 0 ||
        existing.source === TEACHER_PRIVATE_BANK_SOURCE ||
        authorIsTeacher
          ? 0
          : 1;

      await db
        .prepare(
          `UPDATE questions
           SET question_type_id = ?, subject_id = ?, chapter_id = ?, lesson_id = ?,
               type = ?, question_text = ?,
               option_a = ?, option_b = ?, option_c = ?, option_d = ?,
               correct_option = ?, explanation = ?, difficulty = ?,
               is_dynamic = ?, is_shared = ?, updated_at = ?
           WHERE id = ?`,
        )
        .bind(
          resolved.id,
          resolved.subjectId,
          resolved.chapterId,
          resolved.lessonId,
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
          isShared,
          now,
          numId,
        )
        .run();

      if (existing.is_shared === 1 || isShared === 1) {
        await invalidateQuizBankMetaCache(db);
      }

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
        is_shared: isShared,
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
      const existing = await db
        .prepare(`SELECT is_shared FROM questions WHERE id = ? LIMIT 1`)
        .bind(numId)
        .first<{ is_shared: number }>();
      const res = await db.prepare(`DELETE FROM questions WHERE id = ?`).bind(numId).run();
      const deleted = (res.meta.changes ?? 0) > 0;
      if (deleted && existing?.is_shared === 1) {
        await invalidateQuizBankMetaCache(db);
      }
      return deleted;
    },
  };
}
