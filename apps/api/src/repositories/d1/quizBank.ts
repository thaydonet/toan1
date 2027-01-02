import { type ExamDifficulty } from '@toan1/shared';
import type {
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
  Toan1Repository,
} from '../types.js';
import {
  slugifySegment,
  emptyTypeCounts,
  invalidateQuizBankMetaCache,
  getQuizBankMeta,
  type RawQuestionCoreRow,
  QUESTION_CORE_COLS,
  enrichQuestionRow,
  resolveNonCollidingSlug,
  resolveNonCollidingCode,
  mergeQuestionTypeD1,
  mergeLessonD1,
  mergeChapterD1,
  mergeSubjectD1,
} from './quiz-helpers.js';
import { escapeSqlLike } from './sql.js';

export function createQuizBankRepository(
  db: D1Database,
): Pick<
  Toan1Repository,
  | 'listQuizBankSubjects'
  | 'listQuizBankChapters'
  | 'listQuizBankLessons'
  | 'listQuizBankQuestionTypes'
  | 'getQuizBankHierarchy'
  | 'getQuizBankStats'
  | 'listQuizBankSources'
  | 'searchQuizBankQuestions'
  | 'getQuizBankQuestionById'
  | 'getRandomQuizBankQuestions'
  | 'renameQuizBankNode'
  | 'reorderQuizBankNodes'
  | 'moveQuizBankNode'
  | 'mergeQuizBankNodes'
> {
  return {
    async listQuizBankSubjects(): Promise<QuizBankSubjectRow[]> {
      const meta = await getQuizBankMeta(db);
      return meta.hierarchy.map((s) => ({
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
      const meta = await getQuizBankMeta(db);
      const subj = meta.hierarchy.find((s) => s.id === subjectId);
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
      const meta = await getQuizBankMeta(db);
      for (const s of meta.hierarchy) {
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
      const meta = await getQuizBankMeta(db);
      for (const s of meta.hierarchy) {
        for (const c of s.chapters) {
          const les = c.lessons.find((l) => l.id === lessonId);
          if (les) return les.question_types;
        }
      }
      return [];
    },

    async getQuizBankHierarchy(): Promise<QuizBankHierarchySubjectRow[]> {
      const meta = await getQuizBankMeta(db);
      return meta.hierarchy;
    },

    async getQuizBankStats(): Promise<QuizBankStatsRow> {
      const meta = await getQuizBankMeta(db);
      return meta.stats;
    },

    async listQuizBankSources(): Promise<QuizBankSourceSummaryRow[]> {
      const meta = await getQuizBankMeta(db);
      return meta.sources;
    },

    async searchQuizBankQuestions(options: QuizBankSearchOptions): Promise<QuizBankSearchResult> {
      const meta = await getQuizBankMeta(db);
      const safePerPage = Math.max(1, Math.min(100, options.perPage));
      const safePage = Math.max(1, options.page);
      const offset = (safePage - 1) * safePerPage;

      const trimmedQ = options.q?.trim() ?? '';
      const trimmedSource = options.source?.trim() ?? '';
      const hasDynamicFilters =
        Boolean(trimmedQ) ||
        Boolean(trimmedSource) ||
        Boolean(options.difficulty) ||
        options.isDynamic !== undefined;

      // Build single-table conditions (zero 4-table JOINs!)
      const conditions: string[] = [`is_shared = 1`];
      const bindings: unknown[] = [];

      if (options.questionTypeId) {
        conditions.push(`question_type_id = ?`);
        bindings.push(options.questionTypeId);
      } else if (options.lessonId) {
        conditions.push(`lesson_id = ?`);
        bindings.push(options.lessonId);
      } else if (options.chapterId) {
        conditions.push(`chapter_id = ?`);
        bindings.push(options.chapterId);
      } else if (options.subjectId) {
        conditions.push(`subject_id = ?`);
        bindings.push(options.subjectId);
      }

      // Fast path: browsing tree / pagination / type-tab filter without text/difficulty/dynamic
      if (!hasDynamicFilters) {
        let cachedCounts: QuizBankTypeCountsRow;
        if (options.questionTypeId) {
          cachedCounts =
            meta.nodeTypeCounts.qt[String(options.questionTypeId)] ?? emptyTypeCounts();
        } else if (options.lessonId) {
          cachedCounts = meta.nodeTypeCounts.lesson[String(options.lessonId)] ?? emptyTypeCounts();
        } else if (options.chapterId) {
          cachedCounts =
            meta.nodeTypeCounts.chapter[String(options.chapterId)] ?? emptyTypeCounts();
        } else if (options.subjectId) {
          cachedCounts =
            meta.nodeTypeCounts.subject[String(options.subjectId)] ?? emptyTypeCounts();
        } else {
          cachedCounts = meta.nodeTypeCounts.all;
        }

        const byType: QuizBankTypeCountsRow = { ...cachedCounts };
        let filteredTotal = byType.mcq + byType.msq + byType.sa + byType.tl;

        const itemConditions = [...conditions];
        const itemBindings = [...bindings];
        if (options.type) {
          if (options.type === 'msq') {
            itemConditions.push(`type IN ('msq', 'tf')`);
            filteredTotal = byType.msq;
          } else {
            itemConditions.push(`type = ?`);
            itemBindings.push(options.type);
            filteredTotal = byType[options.type];
          }
        }

        if (filteredTotal === 0 || offset >= filteredTotal) {
          return { items: [], total: filteredTotal, page: safePage, perPage: safePerPage, byType };
        }

        const itemsRes = await db
          .prepare(
            `SELECT ${QUESTION_CORE_COLS}
             FROM questions
             WHERE ${itemConditions.join(' AND ')}
             ORDER BY id DESC
             LIMIT ? OFFSET ?`,
          )
          .bind(...itemBindings, safePerPage, offset)
          .all<RawQuestionCoreRow>();

        return {
          items: (itemsRes.results ?? []).map((r) => enrichQuestionRow(r, meta.qtInfoById)),
          total: filteredTotal,
          page: safePage,
          perPage: safePerPage,
          byType,
        };
      }

      if (trimmedSource) {
        conditions.push(`TRIM(COALESCE(source, '')) = ?`);
        bindings.push(trimmedSource);
      }
      if (options.difficulty) {
        conditions.push(`difficulty = ?`);
        bindings.push(options.difficulty);
      }
      if (options.isDynamic !== undefined) {
        conditions.push(`COALESCE(is_dynamic, 0) = ?`);
        bindings.push(options.isDynamic ? 1 : 0);
      }

      if (trimmedQ) {
        const isPureInt = /^\d+$/.test(trimmedQ);
        if (isPureInt) {
          const idNum = Number.parseInt(trimmedQ, 10);
          const pkRow = await db
            .prepare(
              `SELECT ${QUESTION_CORE_COLS}
               FROM questions
               WHERE id = ? AND ${conditions.join(' AND ')}
               LIMIT 1`,
            )
            .bind(idNum, ...bindings)
            .first<RawQuestionCoreRow>();
          if (pkRow) {
            const enriched = enrichQuestionRow(pkRow, meta.qtInfoById);
            const byType = emptyTypeCounts();
            byType[enriched.type] = 1;
            const matchesType = !options.type || enriched.type === options.type;
            return {
              items: matchesType && safePage === 1 ? [enriched] : [],
              total: matchesType ? 1 : 0,
              page: safePage,
              perPage: safePerPage,
              byType,
            };
          }
        }

        const lowerKw = trimmedQ.toLowerCase();
        const matchingQtIds: number[] = [];
        for (const [qtIdStr, info] of Object.entries(meta.qtInfoById)) {
          if (options.subjectId && info.subject_id !== options.subjectId) continue;
          if (options.chapterId && info.chapter_id !== options.chapterId) continue;
          if (options.lessonId && info.lesson_id !== options.lessonId) continue;
          if (options.questionTypeId && Number(qtIdStr) !== options.questionTypeId) continue;
          if (
            info.subject_name.toLowerCase().includes(lowerKw) ||
            info.chapter_name.toLowerCase().includes(lowerKw) ||
            info.lesson_name.toLowerCase().includes(lowerKw) ||
            info.question_type_name.toLowerCase().includes(lowerKw)
          ) {
            matchingQtIds.push(Number(qtIdStr));
          }
        }

        const pattern = `%${escapeSqlLike(trimmedQ)}%`;
        const searchClauses: string[] = [
          `question_text LIKE ? ESCAPE '\\'`,
          `source LIKE ? ESCAPE '\\'`,
        ];
        const searchBindings: unknown[] = [pattern, pattern];
        if (isPureInt) {
          searchClauses.unshift(`id = ?`);
          searchBindings.unshift(Number.parseInt(trimmedQ, 10));
        }
        if (matchingQtIds.length > 0 && matchingQtIds.length <= 80) {
          searchClauses.push(`question_type_id IN (${matchingQtIds.map(() => '?').join(', ')})`);
          searchBindings.push(...matchingQtIds);
        }
        conditions.push(`(${searchClauses.join(' OR ')})`);
        bindings.push(...searchBindings);
      }

      const baseWhere = conditions.join(' AND ');
      const countsRow = await db
        .prepare(
          `SELECT
             COUNT(*) AS total,
             SUM(CASE WHEN type = 'mcq' THEN 1 ELSE 0 END) AS mcq,
             SUM(CASE WHEN type IN ('msq', 'tf') THEN 1 ELSE 0 END) AS msq,
             SUM(CASE WHEN type = 'sa' THEN 1 ELSE 0 END) AS sa,
             SUM(CASE WHEN type = 'tl' THEN 1 ELSE 0 END) AS tl
           FROM questions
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
          itemConditions.push(`type IN ('msq', 'tf')`);
          filteredTotal = byType.msq;
        } else {
          itemConditions.push(`type = ?`);
          itemBindings.push(options.type);
          filteredTotal = byType[options.type];
        }
      }

      if (filteredTotal === 0 || offset >= filteredTotal) {
        return { items: [], total: filteredTotal, page: safePage, perPage: safePerPage, byType };
      }

      const itemsRes = await db
        .prepare(
          `SELECT ${QUESTION_CORE_COLS}
           FROM questions
           WHERE ${itemConditions.join(' AND ')}
           ORDER BY id DESC
           LIMIT ? OFFSET ?`,
        )
        .bind(...itemBindings, safePerPage, offset)
        .all<RawQuestionCoreRow>();

      return {
        items: (itemsRes.results ?? []).map((r) => enrichQuestionRow(r, meta.qtInfoById)),
        total: filteredTotal,
        page: safePage,
        perPage: safePerPage,
        byType,
      };
    },

    async getQuizBankQuestionById(id: number): Promise<QuizBankQuestionItemRow | null> {
      if (!Number.isInteger(id) || id <= 0) return null;
      const [row, meta] = await Promise.all([
        db
          .prepare(
            `SELECT ${QUESTION_CORE_COLS}
             FROM questions
             WHERE id = ? AND is_shared = 1
             LIMIT 1`,
          )
          .bind(id)
          .first<RawQuestionCoreRow>(),
        getQuizBankMeta(db),
      ]);
      if (!row) return null;
      return enrichQuestionRow(row, meta.qtInfoById);
    },

    async getRandomQuizBankQuestions(options: {
      questionTypeIds?: number[];
      difficulty?: ExamDifficulty;
      count: number;
    }): Promise<QuizBankQuestionItemRow[]> {
      const meta = await getQuizBankMeta(db);
      const limit = Math.max(1, Math.min(100, options.count));
      const ids = (options.questionTypeIds ?? []).filter((n) => Number.isInteger(n) && n > 0);

      // Fast path: unfiltered random pick uses a random OFFSET over indexed rows (reads ~limit rows)
      if (ids.length === 0 && !options.difficulty) {
        const total = meta.stats.total_questions;
        if (total <= 0) return [];
        const maxOffset = Math.max(0, total - limit);
        const randomOffset = Math.floor(Math.random() * (maxOffset + 1));
        const res = await db
          .prepare(
            `SELECT ${QUESTION_CORE_COLS}
             FROM questions
             WHERE is_shared = 1
             ORDER BY id DESC
             LIMIT ? OFFSET ?`,
          )
          .bind(limit, randomOffset)
          .all<RawQuestionCoreRow>();
        const rows = (res.results ?? []).map((r) => enrichQuestionRow(r, meta.qtInfoById));
        for (let i = rows.length - 1; i > 0; i -= 1) {
          const j = Math.floor(Math.random() * (i + 1));
          const tmp = rows[i]!;
          rows[i] = rows[j]!;
          rows[j] = tmp;
        }
        return rows;
      }

      const conditions: string[] = [`is_shared = 1`];
      const bindings: unknown[] = [];
      if (ids.length > 0) {
        conditions.push(`question_type_id IN (${ids.map(() => '?').join(', ')})`);
        bindings.push(...ids);
      }
      if (options.difficulty) {
        conditions.push(`difficulty = ?`);
        bindings.push(options.difficulty);
      }

      const res = await db
        .prepare(
          `SELECT ${QUESTION_CORE_COLS}
           FROM questions
           WHERE ${conditions.join(' AND ')}
           ORDER BY RANDOM()
           LIMIT ?`,
        )
        .bind(...bindings, limit)
        .all<RawQuestionCoreRow>();

      return (res.results ?? []).map((r) => enrichQuestionRow(r, meta.qtInfoById));
    },

    async renameQuizBankNode(
      level: TaxonomyNodeLevel,
      id: number,
      name: string,
    ): Promise<{ id: number; name: string; slug: string } | null> {
      const trimmed = name.trim();
      if (!trimmed || !Number.isInteger(id) || id <= 0) return null;
      const now = new Date().toISOString();

      if (level === 'subject') {
        const existing = await db
          .prepare(`SELECT id FROM subjects WHERE id = ? LIMIT 1`)
          .bind(id)
          .first<{ id: number }>();
        if (!existing) return null;
        const slug = await resolveNonCollidingSlug(
          db,
          'subjects',
          null,
          null,
          slugifySegment(trimmed, 'toan'),
          id,
        );
        await db
          .prepare(`UPDATE subjects SET name = ?, slug = ?, updated_at = ? WHERE id = ?`)
          .bind(trimmed, slug, now, id)
          .run();
        await invalidateQuizBankMetaCache(db);
        return { id, name: trimmed, slug };
      }

      const tableMap = {
        chapter: { table: 'chapters', parentCol: 'subject_id', fallback: 'chung' },
        lesson: { table: 'lessons', parentCol: 'chapter_id', fallback: 'chung' },
        question_type: { table: 'question_types', parentCol: 'lesson_id', fallback: 'mac-dinh' },
      } as const;
      const cfg = tableMap[level];
      const existing = await db
        .prepare(`SELECT id, ${cfg.parentCol} AS parent_id FROM ${cfg.table} WHERE id = ? LIMIT 1`)
        .bind(id)
        .first<{ id: number; parent_id: number }>();
      if (!existing) return null;

      const slug = await resolveNonCollidingSlug(
        db,
        cfg.table,
        cfg.parentCol,
        Number(existing.parent_id),
        slugifySegment(trimmed, cfg.fallback),
        id,
      );
      await db
        .prepare(`UPDATE ${cfg.table} SET name = ?, slug = ?, updated_at = ? WHERE id = ?`)
        .bind(trimmed, slug, now, id)
        .run();
      await invalidateQuizBankMetaCache(db);
      return { id, name: trimmed, slug };
    },

    async reorderQuizBankNodes(
      level: Exclude<TaxonomyNodeLevel, 'subject'>,
      parentId: number,
      orderedIds: readonly number[],
    ): Promise<boolean> {
      if (orderedIds.length === 0) return true;
      const now = new Date().toISOString();
      const tableMap = {
        chapter: { table: 'chapters', parentCol: 'subject_id' },
        lesson: { table: 'lessons', parentCol: 'chapter_id' },
        question_type: { table: 'question_types', parentCol: 'lesson_id' },
      } as const;
      const cfg = tableMap[level];

      const stmts = orderedIds.map((nodeId, idx) => {
        const order = (idx + 1) * 10;
        return db
          .prepare(
            `UPDATE ${cfg.table}
             SET display_order = ?, order_index = ?, updated_at = ?
             WHERE id = ? AND ${cfg.parentCol} = ?`,
          )
          .bind(order, order, now, nodeId, parentId);
      });

      const BATCH_SIZE = 40;
      for (let i = 0; i < stmts.length; i += BATCH_SIZE) {
        await db.batch(stmts.slice(i, i + BATCH_SIZE));
      }
      await invalidateQuizBankMetaCache(db);
      return true;
    },

    async moveQuizBankNode(
      level: Exclude<TaxonomyNodeLevel, 'subject'>,
      id: number,
      targetParentId: number,
    ): Promise<boolean> {
      const now = new Date().toISOString();

      if (level === 'chapter') {
        const [src, tgt] = await Promise.all([
          db
            .prepare(`SELECT id, subject_id, slug, code FROM chapters WHERE id = ? LIMIT 1`)
            .bind(id)
            .first<{ id: number; subject_id: number; slug: string; code: string }>(),
          db
            .prepare(`SELECT id FROM subjects WHERE id = ? LIMIT 1`)
            .bind(targetParentId)
            .first<{ id: number }>(),
        ]);
        if (!src || !tgt) return false;
        if (Number(src.subject_id) === targetParentId) return true;

        const nextSlug = await resolveNonCollidingSlug(
          db,
          'chapters',
          'subject_id',
          targetParentId,
          src.slug,
          id,
        );
        const nextCode = await resolveNonCollidingCode(
          db,
          'chapters',
          'subject_id',
          targetParentId,
          src.code,
          id,
        );
        await db
          .prepare(
            `UPDATE chapters SET subject_id = ?, slug = ?, code = ?, updated_at = ? WHERE id = ?`,
          )
          .bind(targetParentId, nextSlug, nextCode, now, id)
          .run();
        await db
          .prepare(`UPDATE questions SET subject_id = ? WHERE chapter_id = ?`)
          .bind(targetParentId, id)
          .run();
        await invalidateQuizBankMetaCache(db);
        return true;
      }

      if (level === 'lesson') {
        const [src, tgt] = await Promise.all([
          db
            .prepare(`SELECT id, chapter_id, slug, code FROM lessons WHERE id = ? LIMIT 1`)
            .bind(id)
            .first<{ id: number; chapter_id: number; slug: string; code: string }>(),
          db
            .prepare(`SELECT id, subject_id FROM chapters WHERE id = ? LIMIT 1`)
            .bind(targetParentId)
            .first<{ id: number; subject_id: number }>(),
        ]);
        if (!src || !tgt) return false;
        if (Number(src.chapter_id) === targetParentId) return true;

        const nextSlug = await resolveNonCollidingSlug(
          db,
          'lessons',
          'chapter_id',
          targetParentId,
          src.slug,
          id,
        );
        const nextCode = await resolveNonCollidingCode(
          db,
          'lessons',
          'chapter_id',
          targetParentId,
          src.code,
          id,
        );
        await db
          .prepare(
            `UPDATE lessons SET chapter_id = ?, slug = ?, code = ?, updated_at = ? WHERE id = ?`,
          )
          .bind(targetParentId, nextSlug, nextCode, now, id)
          .run();
        await db
          .prepare(`UPDATE questions SET chapter_id = ?, subject_id = ? WHERE lesson_id = ?`)
          .bind(targetParentId, Number(tgt.subject_id), id)
          .run();
        await invalidateQuizBankMetaCache(db);
        return true;
      }

      // question_type
      const [src, tgt] = await Promise.all([
        db
          .prepare(`SELECT id, lesson_id, slug, code FROM question_types WHERE id = ? LIMIT 1`)
          .bind(id)
          .first<{ id: number; lesson_id: number; slug: string; code: string }>(),
        db
          .prepare(
            `SELECT l.id, l.chapter_id, c.subject_id
             FROM lessons l
             INNER JOIN chapters c ON c.id = l.chapter_id
             WHERE l.id = ?
             LIMIT 1`,
          )
          .bind(targetParentId)
          .first<{ id: number; chapter_id: number; subject_id: number }>(),
      ]);
      if (!src || !tgt) return false;
      if (Number(src.lesson_id) === targetParentId) return true;

      const nextSlug = await resolveNonCollidingSlug(
        db,
        'question_types',
        'lesson_id',
        targetParentId,
        src.slug,
        id,
      );
      const nextCode = await resolveNonCollidingCode(
        db,
        'question_types',
        'lesson_id',
        targetParentId,
        src.code,
        id,
      );
      await db
        .prepare(
          `UPDATE question_types SET lesson_id = ?, slug = ?, code = ?, updated_at = ? WHERE id = ?`,
        )
        .bind(targetParentId, nextSlug, nextCode, now, id)
        .run();
      await db
        .prepare(
          `UPDATE questions SET lesson_id = ?, chapter_id = ?, subject_id = ? WHERE question_type_id = ?`,
        )
        .bind(targetParentId, Number(tgt.chapter_id), Number(tgt.subject_id), id)
        .run();
      await invalidateQuizBankMetaCache(db);
      return true;
    },

    async mergeQuizBankNodes(
      level: TaxonomyNodeLevel,
      sourceId: number,
      targetId: number,
    ): Promise<{ movedQuestions: number } | null> {
      if (sourceId === targetId) return null;
      const metaMap = {
        subject: { table: 'subjects', qCol: 'subject_id' },
        chapter: { table: 'chapters', qCol: 'chapter_id' },
        lesson: { table: 'lessons', qCol: 'lesson_id' },
        question_type: { table: 'question_types', qCol: 'question_type_id' },
      } as const;
      const cfg = metaMap[level];

      const [srcRow, tgtRow, countRow] = await Promise.all([
        db.prepare(`SELECT id FROM ${cfg.table} WHERE id = ? LIMIT 1`).bind(sourceId).first(),
        db.prepare(`SELECT id FROM ${cfg.table} WHERE id = ? LIMIT 1`).bind(targetId).first(),
        db
          .prepare(`SELECT COUNT(*) AS cnt FROM questions WHERE ${cfg.qCol} = ?`)
          .bind(sourceId)
          .first<{ cnt: number }>(),
      ]);
      if (!srcRow || !tgtRow) return null;

      const movedQuestions = Number(countRow?.cnt ?? 0);
      const now = new Date().toISOString();

      if (level === 'question_type') {
        await mergeQuestionTypeD1(db, sourceId, targetId);
      } else if (level === 'lesson') {
        await mergeLessonD1(db, sourceId, targetId, now);
      } else if (level === 'chapter') {
        await mergeChapterD1(db, sourceId, targetId, now);
      } else {
        await mergeSubjectD1(db, sourceId, targetId, now);
      }

      await invalidateQuizBankMetaCache(db);
      return { movedQuestions };
    },
  };
}
