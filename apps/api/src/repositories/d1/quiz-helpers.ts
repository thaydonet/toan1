import { type ExamDifficulty, type ExamQuestionType } from '@toan1/shared';
import type {
  QuizBankHierarchySubjectRow,
  QuizBankQuestionItemRow,
  QuizBankQuestionTypeRow,
  QuizBankSourceSummaryRow,
  QuizBankStatsRow,
  QuizBankTypeCountsRow,
} from '../types.js';

const DYNAMIC_QUESTION_RE = /\{tinh:|iff\(|![a-zA-Z_][a-zA-Z0-9_]*(?::[^!]+|\([^!)]+\))?!/;

export function slugifySegment(text: string, fallback: string): string {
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

export function isDynamicQuestionText(fields: readonly string[]): number {
  return DYNAMIC_QUESTION_RE.test(fields.join(' ')) ? 1 : 0;
}

export interface ResolvedQuestionTypeLocation {
  id: number;
  questionType: string;
  subjectId: number;
  chapterId: number;
  lessonId: number;
}

const QUIZBANK_META_CACHE_KEY = 'quizbank_v1';
const QUIZBANK_META_MEM_TTL_MS = 5 * 60 * 1000;

interface QuizBankQtInfo {
  subject_id: number;
  chapter_id: number;
  lesson_id: number;
  subject_name: string;
  chapter_name: string;
  lesson_name: string;
  question_type_name: string;
}

interface QuizBankMetaSnapshot {
  stats: QuizBankStatsRow;
  hierarchy: QuizBankHierarchySubjectRow[];
  nodeTypeCounts: {
    all: QuizBankTypeCountsRow;
    subject: Record<string, QuizBankTypeCountsRow>;
    chapter: Record<string, QuizBankTypeCountsRow>;
    lesson: Record<string, QuizBankTypeCountsRow>;
    qt: Record<string, QuizBankTypeCountsRow>;
  };
  qtInfoById: Record<string, QuizBankQtInfo>;
  sources: QuizBankSourceSummaryRow[];
}

let metaMemCache: { data: QuizBankMetaSnapshot; expiresAt: number } | null = null;

export function emptyTypeCounts(): QuizBankTypeCountsRow {
  return { mcq: 0, msq: 0, sa: 0, tl: 0 };
}

function addTypeCount(target: QuizBankTypeCountsRow, type: ExamQuestionType, cnt: number): void {
  target[type] += cnt;
}

function normalizeQuestionType(raw: string | null | undefined): ExamQuestionType {
  if (raw === 'tf' || raw === 'msq') return 'msq';
  if (raw === 'sa' || raw === 'tl') return raw;
  return 'mcq';
}

function normalizeDifficultyValue(raw: string | null | undefined): ExamDifficulty {
  if (raw === 'easy' || raw === 'hard') return raw;
  return 'medium';
}

export async function invalidateQuizBankMetaCache(db: D1Database): Promise<void> {
  metaMemCache = null;
  try {
    await db
      .prepare(`DELETE FROM quizbank_meta_cache WHERE cache_key = ?`)
      .bind(QUIZBANK_META_CACHE_KEY)
      .run();
  } catch {
    /* non-fatal if table does not exist yet during rolling deploy */
  }
}

export async function isAuthorTeacher(db: D1Database, userId: string | null): Promise<boolean> {
  if (!userId) return false;
  const row = await db
    .prepare(`SELECT role FROM users WHERE id = ? LIMIT 1`)
    .bind(userId)
    .first<{ role: string }>();
  return row?.role === 'teacher';
}

async function buildQuizBankMetaSnapshot(db: D1Database): Promise<QuizBankMetaSnapshot> {
  const [countsRes, sourcesRes, subjectsRes, chaptersRes, lessonsRes, qtypesRes] =
    await Promise.all([
      db
        .prepare(
          `SELECT question_type_id, type, COALESCE(difficulty, 'medium') AS difficulty, COUNT(*) AS cnt
         FROM questions
         WHERE is_shared = 1
         GROUP BY question_type_id, type, COALESCE(difficulty, 'medium')`,
        )
        .all<{ question_type_id: number; type: string; difficulty: string; cnt: number }>(),
      db
        .prepare(
          `SELECT TRIM(source) AS source, COUNT(*) AS cnt
         FROM questions
         WHERE is_shared = 1 AND source IS NOT NULL AND TRIM(source) <> ''
         GROUP BY TRIM(source)
         ORDER BY cnt DESC, source ASC`,
        )
        .all<{ source: string; cnt: number }>(),
      db
        .prepare(
          `SELECT id, name, slug, description, grade, COALESCE(display_order, 0) AS display_order, is_active
         FROM subjects
         WHERE is_active = 1
         ORDER BY COALESCE(display_order, 0) ASC, id ASC`,
        )
        .all<{
          id: number;
          name: string;
          slug: string;
          description: string | null;
          grade: number | null;
          display_order: number;
          is_active: number;
        }>(),
      db
        .prepare(
          `SELECT id, subject_id, name, slug, description, COALESCE(display_order, 0) AS display_order,
                COALESCE(order_index, 0) AS order_index, is_active
         FROM chapters
         WHERE is_active = 1
         ORDER BY COALESCE(display_order, 0) ASC, COALESCE(order_index, 0) ASC, id ASC`,
        )
        .all<{
          id: number;
          subject_id: number;
          name: string;
          slug: string;
          description: string | null;
          display_order: number;
          order_index: number;
          is_active: number;
        }>(),
      db
        .prepare(
          `SELECT id, chapter_id, name, slug, description, COALESCE(display_order, 0) AS display_order,
                COALESCE(order_index, 0) AS order_index, is_active
         FROM lessons
         WHERE is_active = 1
         ORDER BY COALESCE(display_order, 0) ASC, COALESCE(order_index, 0) ASC, id ASC`,
        )
        .all<{
          id: number;
          chapter_id: number;
          name: string;
          slug: string;
          description: string | null;
          display_order: number;
          order_index: number;
          is_active: number;
        }>(),
      db
        .prepare(
          `SELECT id, lesson_id, name, slug, description, COALESCE(difficulty_level, 'medium') AS difficulty_level,
                COALESCE(display_order, 0) AS display_order, COALESCE(order_index, 0) AS order_index, is_active
         FROM question_types
         WHERE is_active = 1
         ORDER BY COALESCE(display_order, 0) ASC, COALESCE(order_index, 0) ASC, id ASC`,
        )
        .all<{
          id: number;
          lesson_id: number;
          name: string;
          slug: string;
          description: string | null;
          difficulty_level: string;
          display_order: number;
          order_index: number;
          is_active: number;
        }>(),
    ]);

  const subjectById = new Map((subjectsRes.results ?? []).map((s) => [Number(s.id), s]));
  const chapterById = new Map((chaptersRes.results ?? []).map((c) => [Number(c.id), c]));
  const lessonById = new Map((lessonsRes.results ?? []).map((l) => [Number(l.id), l]));
  const qtById = new Map((qtypesRes.results ?? []).map((qt) => [Number(qt.id), qt]));

  const allCounts = emptyTypeCounts();
  const subjectCounts: Record<string, QuizBankTypeCountsRow> = {};
  const chapterCounts: Record<string, QuizBankTypeCountsRow> = {};
  const lessonCounts: Record<string, QuizBankTypeCountsRow> = {};
  const qtCounts: Record<string, QuizBankTypeCountsRow> = {};
  const byDifficulty: Record<string, number> = { easy: 0, medium: 0, hard: 0 };
  const qtInfoById: Record<string, QuizBankQtInfo> = {};

  let totalQuestions = 0;

  for (const row of countsRes.results ?? []) {
    const qtId = Number(row.question_type_id);
    const cnt = Number(row.cnt ?? 0);
    if (cnt <= 0) continue;

    const qType = normalizeQuestionType(row.type);
    const diff = normalizeDifficultyValue(row.difficulty);

    totalQuestions += cnt;
    addTypeCount(allCounts, qType, cnt);
    byDifficulty[diff] = (byDifficulty[diff] ?? 0) + cnt;

    const qt = qtById.get(qtId);
    const les = qt ? lessonById.get(Number(qt.lesson_id)) : undefined;
    const chap = les ? chapterById.get(Number(les.chapter_id)) : undefined;
    const subj = chap ? subjectById.get(Number(chap.subject_id)) : undefined;

    if (!qt || !les || !chap || !subj) continue;

    const sId = Number(subj.id);
    const cId = Number(chap.id);
    const lId = Number(les.id);

    const sKey = String(sId);
    const cKey = String(cId);
    const lKey = String(lId);
    const qKey = String(qtId);

    if (!qtCounts[qKey]) qtCounts[qKey] = emptyTypeCounts();
    if (!lessonCounts[lKey]) lessonCounts[lKey] = emptyTypeCounts();
    if (!chapterCounts[cKey]) chapterCounts[cKey] = emptyTypeCounts();
    if (!subjectCounts[sKey]) subjectCounts[sKey] = emptyTypeCounts();

    addTypeCount(qtCounts[qKey], qType, cnt);
    addTypeCount(lessonCounts[lKey], qType, cnt);
    addTypeCount(chapterCounts[cKey], qType, cnt);
    addTypeCount(subjectCounts[sKey], qType, cnt);

    if (!qtInfoById[qKey]) {
      qtInfoById[qKey] = {
        subject_id: sId,
        chapter_id: cId,
        lesson_id: lId,
        subject_name: subj.name,
        chapter_name: chap.name,
        lesson_name: les.name,
        question_type_name: qt.name,
      };
    }
  }

  const sumCounts = (c: QuizBankTypeCountsRow | undefined): number =>
    c ? c.mcq + c.msq + c.sa + c.tl : 0;

  // Build active-only hierarchy containing at least 1 shared question per node
  const qtsByLesson = new Map<number, QuizBankQuestionTypeRow[]>();
  for (const qt of qtypesRes.results ?? []) {
    const qtId = Number(qt.id);
    const qCnt = sumCounts(qtCounts[String(qtId)]);
    if (qCnt <= 0) continue;
    const lesId = Number(qt.lesson_id);
    const arr = qtsByLesson.get(lesId) ?? [];
    arr.push({
      id: qtId,
      lesson_id: lesId,
      name: qt.name,
      slug: qt.slug,
      description: qt.description,
      difficulty_level: qt.difficulty_level || 'medium',
      display_order: Number(qt.display_order ?? 0),
      is_active: Number(qt.is_active),
      question_count: qCnt,
    });
    qtsByLesson.set(lesId, arr);
  }

  const lessonsByChapter = new Map<
    number,
    QuizBankHierarchySubjectRow['chapters'][number]['lessons']
  >();
  for (const les of lessonsRes.results ?? []) {
    const lesId = Number(les.id);
    const qts = qtsByLesson.get(lesId);
    if (!qts || qts.length === 0) continue;
    const chId = Number(les.chapter_id);
    const arr = lessonsByChapter.get(chId) ?? [];
    arr.push({
      id: lesId,
      chapter_id: chId,
      name: les.name,
      slug: les.slug,
      description: les.description,
      display_order: Number(les.display_order ?? 0),
      is_active: Number(les.is_active),
      question_count: sumCounts(lessonCounts[String(lesId)]),
      question_types: qts,
    });
    lessonsByChapter.set(chId, arr);
  }

  const chaptersBySubject = new Map<number, QuizBankHierarchySubjectRow['chapters']>();
  for (const ch of chaptersRes.results ?? []) {
    const chId = Number(ch.id);
    const lessons = lessonsByChapter.get(chId);
    if (!lessons || lessons.length === 0) continue;
    const sId = Number(ch.subject_id);
    const arr = chaptersBySubject.get(sId) ?? [];
    arr.push({
      id: chId,
      subject_id: sId,
      name: ch.name,
      slug: ch.slug,
      description: ch.description,
      display_order: Number(ch.display_order ?? 0),
      is_active: Number(ch.is_active),
      question_count: sumCounts(chapterCounts[String(chId)]),
      lessons,
    });
    chaptersBySubject.set(sId, arr);
  }

  const hierarchy: QuizBankHierarchySubjectRow[] = [];
  const bySubject: QuizBankStatsRow['by_subject'] = [];
  for (const s of subjectsRes.results ?? []) {
    const sId = Number(s.id);
    const chapters = chaptersBySubject.get(sId);
    if (!chapters || chapters.length === 0) continue;
    const sCounts = subjectCounts[String(sId)] ?? emptyTypeCounts();
    const sTotal = sumCounts(sCounts);
    hierarchy.push({
      id: sId,
      name: s.name,
      slug: s.slug,
      description: s.description,
      grade: s.grade === null ? null : Number(s.grade),
      display_order: Number(s.display_order ?? 0),
      is_active: Number(s.is_active),
      chapter_count: chapters.length,
      question_count: sTotal,
      chapters,
    });
    bySubject.push({
      id: sId,
      name: s.name,
      count: sTotal,
      by_type: sCounts,
    });
  }

  return {
    stats: {
      total_questions: totalQuestions,
      by_type: allCounts,
      by_difficulty: byDifficulty,
      by_subject: bySubject,
    },
    hierarchy,
    nodeTypeCounts: {
      all: allCounts,
      subject: subjectCounts,
      chapter: chapterCounts,
      lesson: lessonCounts,
      qt: qtCounts,
    },
    qtInfoById,
    sources: (sourcesRes.results ?? [])
      .map((r) => ({
        source: String(r.source ?? '').trim(),
        count: Number(r.cnt ?? 0),
      }))
      .filter((r) => r.source.length > 0 && r.count > 0),
  };
}

export async function getQuizBankMeta(db: D1Database): Promise<QuizBankMetaSnapshot> {
  const nowMs = Date.now();
  if (metaMemCache && metaMemCache.expiresAt > nowMs) {
    return metaMemCache.data;
  }

  try {
    const cached = await db
      .prepare(`SELECT payload_json FROM quizbank_meta_cache WHERE cache_key = ? LIMIT 1`)
      .bind(QUIZBANK_META_CACHE_KEY)
      .first<{ payload_json: string }>();
    if (cached?.payload_json) {
      const parsed = JSON.parse(cached.payload_json) as QuizBankMetaSnapshot;
      if (
        parsed &&
        parsed.stats &&
        parsed.nodeTypeCounts &&
        parsed.qtInfoById &&
        Array.isArray(parsed.sources)
      ) {
        metaMemCache = { data: parsed, expiresAt: nowMs + QUIZBANK_META_MEM_TTL_MS };
        return parsed;
      }
    }
  } catch {
    /* cache miss or corrupt JSON -> rebuild */
  }

  const snapshot = await buildQuizBankMetaSnapshot(db);
  metaMemCache = { data: snapshot, expiresAt: nowMs + QUIZBANK_META_MEM_TTL_MS };

  try {
    await db
      .prepare(
        `INSERT OR REPLACE INTO quizbank_meta_cache (cache_key, payload_json, updated_at)
         VALUES (?, ?, ?)`,
      )
      .bind(QUIZBANK_META_CACHE_KEY, JSON.stringify(snapshot), new Date(nowMs).toISOString())
      .run();
  } catch {
    /* non-fatal cache write error */
  }

  return snapshot;
}

export interface RawQuestionCoreRow {
  id: number;
  question_type_id: number;
  type: string;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_option: string;
  explanation: string | null;
  difficulty: string;
  is_dynamic: number;
  source: string | null;
  tags: string | null;
  view_count: number;
  use_count: number;
  is_active: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export const QUESTION_CORE_COLS = `
  id, question_type_id,
  CASE WHEN type = 'tf' THEN 'msq' ELSE COALESCE(type, 'mcq') END AS type,
  question_text, option_a, option_b, option_c, option_d,
  correct_option, explanation,
  COALESCE(difficulty, 'medium') AS difficulty,
  COALESCE(is_dynamic, 0) AS is_dynamic,
  source, tags,
  COALESCE(view_count, 0) AS view_count,
  COALESCE(use_count, 0) AS use_count,
  is_active, created_by, created_at, updated_at
`;

export function enrichQuestionRow(
  r: RawQuestionCoreRow,
  qtInfoById: Record<string, QuizBankQtInfo>,
): QuizBankQuestionItemRow {
  const info = qtInfoById[String(r.question_type_id)];
  return {
    ...r,
    id: Number(r.id),
    question_type_id: Number(r.question_type_id),
    type: normalizeQuestionType(r.type),
    difficulty: normalizeDifficultyValue(r.difficulty),
    is_dynamic: Number(r.is_dynamic ?? 0),
    view_count: Number(r.view_count ?? 0),
    use_count: Number(r.use_count ?? 0),
    is_active: Number(r.is_active ?? 1),
    subject_name: info?.subject_name ?? 'Khác',
    chapter_name: info?.chapter_name ?? '',
    lesson_name: info?.lesson_name ?? '',
    question_type_name: info?.question_type_name ?? '',
  };
}

export async function ensureQuestionTypeId(
  db: D1Database,
  params: {
    subjectId?: number;
    chapterId?: number;
    lessonId?: number;
    questionTypeId?: number;
    grade: string;
    chapter: string;
    lesson: string;
    questionType?: string;
    createdBy: string | null;
    now: string;
  },
): Promise<ResolvedQuestionTypeLocation> {
  const fallbackQType = (params.questionType ?? '').trim() || 'Mặc định';

  if (params.questionTypeId && params.questionTypeId > 0) {
    const existingQt = await db
      .prepare(
        `SELECT qt.id, qt.name, l.id AS lesson_id, c.id AS chapter_id, c.subject_id
         FROM question_types qt
         INNER JOIN lessons l ON l.id = qt.lesson_id
         INNER JOIN chapters c ON c.id = l.chapter_id
         WHERE qt.id = ?
         LIMIT 1`,
      )
      .bind(params.questionTypeId)
      .first<{
        id: number;
        name: string;
        lesson_id: number;
        chapter_id: number;
        subject_id: number;
      }>();
    if (existingQt) {
      return {
        id: Number(existingQt.id),
        questionType: existingQt.name,
        subjectId: Number(existingQt.subject_id),
        chapterId: Number(existingQt.chapter_id),
        lessonId: Number(existingQt.lesson_id),
      };
    }
  }

  const subjectName = params.grade.trim() || 'Toán 12';
  const subjectSlug = slugifySegment(subjectName, 'toan');
  const gradeNum = extractGradeNumber(subjectName);
  let existingSub: { id: number; is_active: number } | null = null;

  if (params.subjectId && params.subjectId > 0) {
    existingSub = await db
      .prepare(`SELECT id, is_active FROM subjects WHERE id = ? LIMIT 1`)
      .bind(params.subjectId)
      .first<{ id: number; is_active: number }>();
  }

  if (!existingSub) {
    existingSub = await db
      .prepare(
        `SELECT id, is_active FROM subjects
         WHERE slug = ? OR LOWER(TRIM(name)) = LOWER(?)
         ORDER BY is_active DESC, id ASC
         LIMIT 1`,
      )
      .bind(subjectSlug, subjectName)
      .first<{ id: number; is_active: number }>();
  }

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
  let existingChap: { id: number; is_active: number } | null = null;

  if (params.chapterId && params.chapterId > 0) {
    existingChap = await db
      .prepare(`SELECT id, is_active FROM chapters WHERE id = ? AND subject_id = ? LIMIT 1`)
      .bind(params.chapterId, subjectId)
      .first<{ id: number; is_active: number }>();
  }

  if (!existingChap) {
    existingChap = await db
      .prepare(
        `SELECT id, is_active FROM chapters
         WHERE subject_id = ? AND (slug = ? OR LOWER(TRIM(name)) = LOWER(?))
         ORDER BY is_active DESC, id ASC
         LIMIT 1`,
      )
      .bind(subjectId, chapterSlug, chapterName)
      .first<{ id: number; is_active: number }>();
  }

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
  let existingLesson: { id: number; is_active: number } | null = null;

  if (params.lessonId && params.lessonId > 0) {
    existingLesson = await db
      .prepare(`SELECT id, is_active FROM lessons WHERE id = ? AND chapter_id = ? LIMIT 1`)
      .bind(params.lessonId, chapterId)
      .first<{ id: number; is_active: number }>();
  }

  if (!existingLesson) {
    existingLesson = await db
      .prepare(
        `SELECT id, is_active FROM lessons
         WHERE chapter_id = ? AND (slug = ? OR LOWER(TRIM(name)) = LOWER(?))
         ORDER BY is_active DESC, id ASC
         LIMIT 1`,
      )
      .bind(chapterId, lessonSlug, lessonName)
      .first<{ id: number; is_active: number }>();
  }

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
    .prepare(
      `SELECT id, is_active FROM question_types
       WHERE lesson_id = ? AND (slug = ? OR LOWER(TRIM(name)) = LOWER(?))
       ORDER BY is_active DESC, id ASC
       LIMIT 1`,
    )
    .bind(lessonId, qTypeSlug, fallbackQType)
    .first<{ id: number; is_active: number }>();

  if (existingQType) {
    const qtId = Number(existingQType.id);
    if (Number(existingQType.is_active) === 0) {
      await db
        .prepare(`UPDATE question_types SET is_active = 1, updated_at = ? WHERE id = ?`)
        .bind(params.now, qtId)
        .run();
    }
    return { id: qtId, questionType: fallbackQType, subjectId, chapterId, lessonId };
  }

  const res = await db
    .prepare(
      `INSERT INTO question_types (lesson_id, name, slug, is_active, created_at, updated_at, code)
       VALUES (?, ?, ?, 1, ?, ?, '')`,
    )
    .bind(lessonId, fallbackQType, qTypeSlug, params.now, params.now)
    .run();
  return {
    id: Number(res.meta.last_row_id),
    questionType: fallbackQType,
    subjectId,
    chapterId,
    lessonId,
  };
}

export async function resolveNonCollidingSlug(
  db: D1Database,
  table: 'subjects' | 'chapters' | 'lessons' | 'question_types',
  parentCol: 'subject_id' | 'chapter_id' | 'lesson_id' | null,
  parentId: number | null,
  desiredSlug: string,
  excludeId: number,
): Promise<string> {
  const check = async (candidate: string): Promise<boolean> => {
    const row = parentCol
      ? await db
          .prepare(
            `SELECT id FROM ${table} WHERE ${parentCol} = ? AND slug = ? AND id <> ? LIMIT 1`,
          )
          .bind(parentId, candidate, excludeId)
          .first<{ id: number }>()
      : await db
          .prepare(`SELECT id FROM ${table} WHERE slug = ? AND id <> ? LIMIT 1`)
          .bind(candidate, excludeId)
          .first<{ id: number }>();
    return Boolean(row);
  };

  if (!(await check(desiredSlug))) return desiredSlug;
  const withId = `${desiredSlug.slice(0, 70)}-${excludeId}`;
  if (!(await check(withId))) return withId;
  return `${desiredSlug.slice(0, 62)}-${excludeId}-${Date.now().toString(36)}`;
}

export async function resolveNonCollidingCode(
  db: D1Database,
  table: 'chapters' | 'lessons' | 'question_types',
  parentCol: 'subject_id' | 'chapter_id' | 'lesson_id',
  parentId: number,
  code: string | null | undefined,
  excludeId: number,
): Promise<string> {
  const trimmed = (code ?? '').trim();
  if (!trimmed) return '';
  const row = await db
    .prepare(`SELECT id FROM ${table} WHERE ${parentCol} = ? AND code = ? AND id <> ? LIMIT 1`)
    .bind(parentId, trimmed, excludeId)
    .first<{ id: number }>();
  return row ? '' : trimmed;
}

export async function mergeQuestionTypeD1(
  db: D1Database,
  srcId: number,
  tgtId: number,
): Promise<void> {
  const tgt = await db
    .prepare(
      `SELECT qt.id, l.id AS lesson_id, c.id AS chapter_id, c.subject_id
       FROM question_types qt
       INNER JOIN lessons l ON l.id = qt.lesson_id
       INNER JOIN chapters c ON c.id = l.chapter_id
       WHERE qt.id = ?
       LIMIT 1`,
    )
    .bind(tgtId)
    .first<{ id: number; lesson_id: number; chapter_id: number; subject_id: number }>();
  if (!tgt) return;

  await db
    .prepare(
      `UPDATE questions
       SET question_type_id = ?, lesson_id = ?, chapter_id = ?, subject_id = ?
       WHERE question_type_id = ?`,
    )
    .bind(tgtId, Number(tgt.lesson_id), Number(tgt.chapter_id), Number(tgt.subject_id), srcId)
    .run();

  await db.prepare(`DELETE FROM question_types WHERE id = ?`).bind(srcId).run();
}

export async function mergeLessonD1(
  db: D1Database,
  srcId: number,
  tgtId: number,
  now: string,
): Promise<void> {
  const tgt = await db
    .prepare(
      `SELECT l.id, l.chapter_id, c.subject_id
       FROM lessons l
       INNER JOIN chapters c ON c.id = l.chapter_id
       WHERE l.id = ?
       LIMIT 1`,
    )
    .bind(tgtId)
    .first<{ id: number; chapter_id: number; subject_id: number }>();
  if (!tgt) return;

  const tgtChapterId = Number(tgt.chapter_id);
  const tgtSubjectId = Number(tgt.subject_id);

  const [srcQtsRes, tgtQtsRes] = await Promise.all([
    db
      .prepare(`SELECT id, name, slug, code FROM question_types WHERE lesson_id = ?`)
      .bind(srcId)
      .all<{ id: number; name: string; slug: string; code: string }>(),
    db
      .prepare(`SELECT id, name, slug, code FROM question_types WHERE lesson_id = ?`)
      .bind(tgtId)
      .all<{ id: number; name: string; slug: string; code: string }>(),
  ]);

  const tgtBySlug = new Map<string, number>();
  const tgtByName = new Map<string, number>();
  for (const qt of tgtQtsRes.results ?? []) {
    tgtBySlug.set(qt.slug, Number(qt.id));
    tgtByName.set(qt.name.trim().toLowerCase(), Number(qt.id));
  }

  for (const srcQt of srcQtsRes.results ?? []) {
    const srcQtId = Number(srcQt.id);
    const matchId = tgtBySlug.get(srcQt.slug) ?? tgtByName.get(srcQt.name.trim().toLowerCase());
    if (matchId !== undefined && matchId !== srcQtId) {
      await mergeQuestionTypeD1(db, srcQtId, matchId);
    } else {
      const nextSlug = await resolveNonCollidingSlug(
        db,
        'question_types',
        'lesson_id',
        tgtId,
        srcQt.slug,
        srcQtId,
      );
      const nextCode = await resolveNonCollidingCode(
        db,
        'question_types',
        'lesson_id',
        tgtId,
        srcQt.code,
        srcQtId,
      );
      await db
        .prepare(
          `UPDATE question_types SET lesson_id = ?, slug = ?, code = ?, updated_at = ? WHERE id = ?`,
        )
        .bind(tgtId, nextSlug, nextCode, now, srcQtId)
        .run();
      await db
        .prepare(
          `UPDATE questions SET lesson_id = ?, chapter_id = ?, subject_id = ? WHERE question_type_id = ?`,
        )
        .bind(tgtId, tgtChapterId, tgtSubjectId, srcQtId)
        .run();
      tgtBySlug.set(nextSlug, srcQtId);
      tgtByName.set(srcQt.name.trim().toLowerCase(), srcQtId);
    }
  }

  await db
    .prepare(
      `UPDATE questions SET lesson_id = ?, chapter_id = ?, subject_id = ? WHERE lesson_id = ?`,
    )
    .bind(tgtId, tgtChapterId, tgtSubjectId, srcId)
    .run();

  await db.prepare(`DELETE FROM lessons WHERE id = ?`).bind(srcId).run();
}

export async function mergeChapterD1(
  db: D1Database,
  srcId: number,
  tgtId: number,
  now: string,
): Promise<void> {
  const tgt = await db
    .prepare(`SELECT id, subject_id FROM chapters WHERE id = ? LIMIT 1`)
    .bind(tgtId)
    .first<{ id: number; subject_id: number }>();
  if (!tgt) return;

  const tgtSubjectId = Number(tgt.subject_id);

  const [srcLessonsRes, tgtLessonsRes] = await Promise.all([
    db
      .prepare(`SELECT id, name, slug, code FROM lessons WHERE chapter_id = ?`)
      .bind(srcId)
      .all<{ id: number; name: string; slug: string; code: string }>(),
    db
      .prepare(`SELECT id, name, slug, code FROM lessons WHERE chapter_id = ?`)
      .bind(tgtId)
      .all<{ id: number; name: string; slug: string; code: string }>(),
  ]);

  const tgtBySlug = new Map<string, number>();
  const tgtByName = new Map<string, number>();
  for (const les of tgtLessonsRes.results ?? []) {
    tgtBySlug.set(les.slug, Number(les.id));
    tgtByName.set(les.name.trim().toLowerCase(), Number(les.id));
  }

  for (const srcLes of srcLessonsRes.results ?? []) {
    const srcLesId = Number(srcLes.id);
    const matchId = tgtBySlug.get(srcLes.slug) ?? tgtByName.get(srcLes.name.trim().toLowerCase());
    if (matchId !== undefined && matchId !== srcLesId) {
      await mergeLessonD1(db, srcLesId, matchId, now);
    } else {
      const nextSlug = await resolveNonCollidingSlug(
        db,
        'lessons',
        'chapter_id',
        tgtId,
        srcLes.slug,
        srcLesId,
      );
      const nextCode = await resolveNonCollidingCode(
        db,
        'lessons',
        'chapter_id',
        tgtId,
        srcLes.code,
        srcLesId,
      );
      await db
        .prepare(
          `UPDATE lessons SET chapter_id = ?, slug = ?, code = ?, updated_at = ? WHERE id = ?`,
        )
        .bind(tgtId, nextSlug, nextCode, now, srcLesId)
        .run();
      await db
        .prepare(`UPDATE questions SET chapter_id = ?, subject_id = ? WHERE lesson_id = ?`)
        .bind(tgtId, tgtSubjectId, srcLesId)
        .run();
      tgtBySlug.set(nextSlug, srcLesId);
      tgtByName.set(srcLes.name.trim().toLowerCase(), srcLesId);
    }
  }

  await db
    .prepare(`UPDATE questions SET chapter_id = ?, subject_id = ? WHERE chapter_id = ?`)
    .bind(tgtId, tgtSubjectId, srcId)
    .run();

  await db.prepare(`DELETE FROM chapters WHERE id = ?`).bind(srcId).run();
}

export async function mergeSubjectD1(
  db: D1Database,
  srcId: number,
  tgtId: number,
  now: string,
): Promise<void> {
  const [srcChaptersRes, tgtChaptersRes] = await Promise.all([
    db
      .prepare(`SELECT id, name, slug, code FROM chapters WHERE subject_id = ?`)
      .bind(srcId)
      .all<{ id: number; name: string; slug: string; code: string }>(),
    db
      .prepare(`SELECT id, name, slug, code FROM chapters WHERE subject_id = ?`)
      .bind(tgtId)
      .all<{ id: number; name: string; slug: string; code: string }>(),
  ]);

  const tgtBySlug = new Map<string, number>();
  const tgtByName = new Map<string, number>();
  for (const ch of tgtChaptersRes.results ?? []) {
    tgtBySlug.set(ch.slug, Number(ch.id));
    tgtByName.set(ch.name.trim().toLowerCase(), Number(ch.id));
  }

  for (const srcCh of srcChaptersRes.results ?? []) {
    const srcChId = Number(srcCh.id);
    const matchId = tgtBySlug.get(srcCh.slug) ?? tgtByName.get(srcCh.name.trim().toLowerCase());
    if (matchId !== undefined && matchId !== srcChId) {
      await mergeChapterD1(db, srcChId, matchId, now);
    } else {
      const nextSlug = await resolveNonCollidingSlug(
        db,
        'chapters',
        'subject_id',
        tgtId,
        srcCh.slug,
        srcChId,
      );
      const nextCode = await resolveNonCollidingCode(
        db,
        'chapters',
        'subject_id',
        tgtId,
        srcCh.code,
        srcChId,
      );
      await db
        .prepare(
          `UPDATE chapters SET subject_id = ?, slug = ?, code = ?, updated_at = ? WHERE id = ?`,
        )
        .bind(tgtId, nextSlug, nextCode, now, srcChId)
        .run();
      await db
        .prepare(`UPDATE questions SET subject_id = ? WHERE chapter_id = ?`)
        .bind(tgtId, srcChId)
        .run();
      tgtBySlug.set(nextSlug, srcChId);
      tgtByName.set(srcCh.name.trim().toLowerCase(), srcChId);
    }
  }

  await db
    .prepare(`UPDATE questions SET subject_id = ? WHERE subject_id = ?`)
    .bind(tgtId, srcId)
    .run();

  await db.prepare(`DELETE FROM subjects WHERE id = ?`).bind(srcId).run();
}
