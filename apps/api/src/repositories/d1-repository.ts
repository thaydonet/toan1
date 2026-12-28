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

const EXAM_SUMMARY_COLS_ALIASED = EXAM_SUMMARY_COLUMN_LIST.map((col) => `e.${col}`).join(', ');
const EXAM_SUMMARY_COLS_ALIASED_NO_VIEW = EXAM_SUMMARY_COLUMN_LIST.filter(
  (col) => col !== 'view_count',
)
  .map((col) => `e.${col}`)
  .join(', ');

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

interface ResolvedQuestionTypeLocation {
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

function emptyTypeCounts(): QuizBankTypeCountsRow {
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

async function invalidateQuizBankMetaCache(db: D1Database): Promise<void> {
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

async function isAuthorTeacher(db: D1Database, userId: string | null): Promise<boolean> {
  if (!userId) return false;
  const row = await db
    .prepare(`SELECT role FROM users WHERE id = ? LIMIT 1`)
    .bind(userId)
    .first<{ role: string }>();
  return row?.role === 'teacher';
}

async function buildQuizBankMetaSnapshot(db: D1Database): Promise<QuizBankMetaSnapshot> {
  const [countsRes, sourcesRes, subjectsRes, chaptersRes, lessonsRes, qtypesRes] = await Promise.all([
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

async function getQuizBankMeta(db: D1Database): Promise<QuizBankMetaSnapshot> {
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

interface RawQuestionCoreRow {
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

const QUESTION_CORE_COLS = `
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

function enrichQuestionRow(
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

async function ensureQuestionTypeId(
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

async function resolveNonCollidingSlug(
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

async function resolveNonCollidingCode(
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

async function mergeQuestionTypeD1(db: D1Database, srcId: number, tgtId: number): Promise<void> {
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

async function mergeLessonD1(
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

async function mergeChapterD1(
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

async function mergeSubjectD1(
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

    async getAdminOverviewStats(creatorId?: string): Promise<AdminOverviewStats> {
      const [totalUsers, meta] = await Promise.all([this.countUsers(), getQuizBankMeta(db)]);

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
        totalBankQuestions: meta.stats.total_questions,
        averageScorePercent: Math.round((Number(subRow?.avg_pct ?? 0) + Number.EPSILON) * 10) / 10,
      };
    },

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

    async listDiscoveryMedia(grade?: number): Promise<DiscoveryMediaRow[]> {
      try {
        if (grade !== undefined) {
          const res = await db
            .prepare(
              `SELECT slug, kind, grade, provider, source_id, poster_url, captions_url, updated_by, updated_at
               FROM discovery_media
               WHERE grade = ?
               ORDER BY slug ASC`,
            )
            .bind(grade)
            .all<DiscoveryMediaRow>();
          return res.results ?? [];
        }
        const res = await db
          .prepare(
            `SELECT slug, kind, grade, provider, source_id, poster_url, captions_url, updated_by, updated_at
             FROM discovery_media
             ORDER BY grade ASC, slug ASC`,
          )
          .all<DiscoveryMediaRow>();
        return res.results ?? [];
      } catch (err) {
        if (String(err).includes('no such table')) return [];
        throw err;
      }
    },

    async upsertDiscoveryMedia(item: DiscoveryMediaUpsert): Promise<DiscoveryMediaRow> {
      const now = new Date().toISOString();
      await db
        .prepare(
          `INSERT INTO discovery_media (slug, kind, grade, provider, source_id, poster_url, captions_url, updated_by, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(slug) DO UPDATE SET
             kind = excluded.kind,
             grade = excluded.grade,
             provider = excluded.provider,
             source_id = excluded.source_id,
             poster_url = excluded.poster_url,
             captions_url = excluded.captions_url,
             updated_by = excluded.updated_by,
             updated_at = excluded.updated_at`,
        )
        .bind(
          item.slug,
          item.kind,
          item.grade,
          item.provider,
          item.sourceId,
          item.posterUrl,
          item.captionsUrl,
          item.updatedBy,
          now,
        )
        .run();
      return {
        slug: item.slug,
        kind: item.kind,
        grade: item.grade,
        provider: item.provider,
        source_id: item.sourceId,
        poster_url: item.posterUrl,
        captions_url: item.captionsUrl,
        updated_by: item.updatedBy,
        updated_at: now,
      };
    },

    async deleteDiscoveryMedia(slug: string): Promise<boolean> {
      const res = await db.prepare(`DELETE FROM discovery_media WHERE slug = ?`).bind(slug).run();
      return (res.meta?.changes ?? 0) > 0;
    },

    async listSolveHistory(
      userId: string,
      options: { favoritesOnly?: boolean; limit?: number } = {},
    ): Promise<SolveHistoryRow[]> {
      const limit = Math.max(1, Math.min(200, options.limit ?? 100));
      try {
        if (options.favoritesOnly) {
          const res = await db
            .prepare(
              `SELECT id, user_id, query, interpreted_as, result_value, result_latex, topic, is_favorite, created_at, updated_at
               FROM solve_history
               WHERE user_id = ? AND is_favorite = 1
               ORDER BY updated_at DESC
               LIMIT ?`,
            )
            .bind(userId, limit)
            .all<SolveHistoryRow>();
          return res.results ?? [];
        }
        const res = await db
          .prepare(
            `SELECT id, user_id, query, interpreted_as, result_value, result_latex, topic, is_favorite, created_at, updated_at
             FROM solve_history
             WHERE user_id = ?
             ORDER BY updated_at DESC
             LIMIT ?`,
          )
          .bind(userId, limit)
          .all<SolveHistoryRow>();
        return res.results ?? [];
      } catch (err) {
        if (String(err).includes('no such table')) return [];
        throw err;
      }
    },

    async upsertSolveHistory(item: SolveHistoryUpsert): Promise<SolveHistoryRow> {
      const now = new Date().toISOString();
      const createdAt = item.createdAt || now;
      const updatedAt = item.updatedAt || now;
      await db
        .prepare(
          `INSERT INTO solve_history (id, user_id, query, interpreted_as, result_value, result_latex, topic, is_favorite, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             query = excluded.query,
             interpreted_as = excluded.interpreted_as,
             result_value = excluded.result_value,
             result_latex = excluded.result_latex,
             topic = excluded.topic,
             is_favorite = excluded.is_favorite,
             updated_at = excluded.updated_at
           WHERE solve_history.user_id = excluded.user_id`,
        )
        .bind(
          item.id,
          item.userId,
          item.query,
          item.interpretedAs,
          item.resultValue,
          item.resultLatex,
          item.topic,
          item.isFavorite,
          createdAt,
          updatedAt,
        )
        .run();

      const existing = await db
        .prepare(
          `SELECT id, user_id, query, interpreted_as, result_value, result_latex, topic, is_favorite, created_at, updated_at
           FROM solve_history
           WHERE id = ? AND user_id = ?
           LIMIT 1`,
        )
        .bind(item.id, item.userId)
        .first<SolveHistoryRow>();

      return (
        existing ?? {
          id: item.id,
          user_id: item.userId,
          query: item.query,
          interpreted_as: item.interpretedAs,
          result_value: item.resultValue,
          result_latex: item.resultLatex,
          topic: item.topic,
          is_favorite: item.isFavorite,
          created_at: createdAt,
          updated_at: updatedAt,
        }
      );
    },

    async toggleSolveHistoryFavorite(
      id: string,
      userId: string,
      isFavorite: boolean,
    ): Promise<SolveHistoryRow | null> {
      const now = new Date().toISOString();
      const res = await db
        .prepare(
          `UPDATE solve_history
           SET is_favorite = ?, updated_at = ?
           WHERE id = ? AND user_id = ?`,
        )
        .bind(isFavorite ? 1 : 0, now, id, userId)
        .run();
      if ((res.meta?.changes ?? 0) === 0) return null;
      return db
        .prepare(
          `SELECT id, user_id, query, interpreted_as, result_value, result_latex, topic, is_favorite, created_at, updated_at
           FROM solve_history
           WHERE id = ? AND user_id = ?
           LIMIT 1`,
        )
        .bind(id, userId)
        .first<SolveHistoryRow>();
    },

    async deleteSolveHistoryItem(id: string, userId: string): Promise<boolean> {
      const res = await db
        .prepare(`DELETE FROM solve_history WHERE id = ? AND user_id = ?`)
        .bind(id, userId)
        .run();
      return (res.meta?.changes ?? 0) > 0;
    },
  };
}
