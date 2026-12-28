import type { ExamDifficulty, ExamQuestion, ExamQuestionType } from '@toan1/shared';
import { apiRequest } from '../api-client';
import {
  hasDynamicTemplateTokens,
  isDynamicQuestionTemplate,
  normalizeMsqCorrectOption,
  processDynamicQuestion,
} from './dynamicQuestionEngine';

export { normalizeMsqCorrectOption };

export interface QuizBankSubject {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  grade?: number | null;
  display_order?: number;
  chapter_count?: number;
  is_active?: number | boolean;
}

export interface QuizBankChapter {
  id: number;
  subject_id: number;
  name: string;
  slug: string;
  description?: string | null;
  display_order?: number;
  is_active?: number | boolean;
}

export interface QuizBankLesson {
  id: number;
  chapter_id: number;
  name: string;
  slug: string;
  description?: string | null;
  display_order?: number;
  is_active?: number | boolean;
}

export interface QuizBankQuestionType {
  id: number;
  lesson_id: number;
  name: string;
  slug: string;
  description?: string | null;
  difficulty?: ExamDifficulty;
  difficulty_level?: string;
  display_order?: number;
  is_active?: number | boolean;
}

export interface QuizBankHierarchyLesson extends QuizBankLesson {
  question_types: QuizBankQuestionType[];
}

export interface QuizBankHierarchyChapter extends QuizBankChapter {
  lessons: QuizBankHierarchyLesson[];
}

export interface QuizBankHierarchySubject extends QuizBankSubject {
  chapters: QuizBankHierarchyChapter[];
}

export type QuizBankTypeCounts = Record<ExamQuestionType, number>;

export interface QuizBankSourceSummary {
  source: string;
  count: number;
}

export interface QuizBankStats {
  total_questions: number;
  by_difficulty: Record<string, number>;
  by_type?: QuizBankTypeCounts;
  by_subject: Array<{
    name: string;
    count: number;
    by_type?: QuizBankTypeCounts;
  }>;
}

export interface ApiRawQuizBankQuestion {
  id: number;
  question_type_id: number;
  type?: 'mcq' | 'msq' | 'sa' | 'tf' | 'tl';
  question_text: string;
  option_a?: string | null;
  option_b?: string | null;
  option_c?: string | null;
  option_d?: string | null;
  correct_option?: string | null;
  explanation?: string | null;
  difficulty?: ExamDifficulty | string | null;
  is_dynamic?: boolean | 0 | 1 | '0' | '1' | 'false' | 'true' | null;
  tags?: string[] | string | null;
  source?: string | null;
  created_at?: string;
  updated_at?: string;
  subject_name?: string;
  chapter_name?: string;
  lesson_name?: string;
  question_type_name?: string;
}

export interface QuizBankQuestion {
  id: number;
  question_type_id: number;
  type: ExamQuestionType;
  question: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_option: string;
  explanation: string;
  difficulty: ExamDifficulty;
  isDynamic: boolean;
  tags: string[];
  subjectName?: string;
  chapterName?: string;
  lessonName?: string;
  questionTypeName?: string;
  source?: string;
  sourceBank?: 'd1' | 'teacher';
  rawId?: string;
  createdAt?: string;
}

export interface QuizBankPaginatedResult {
  data: QuizBankQuestion[];
  total: number;
  page: number;
  perPage: number;
  byType: QuizBankTypeCounts | null;
}

export interface QuizBankSearchScope {
  subject_id?: number;
  chapter_id?: number;
  lesson_id?: number;
}

interface ApiEnvelope<T> {
  success?: boolean;
  data?: T;
  by_type?: QuizBankTypeCounts;
  pagination?: {
    total?: number;
    per_page?: number;
    current_page?: number;
    last_page?: number;
  };
}

let subjectsCache: QuizBankSubject[] | null = null;
let hierarchyCache: QuizBankHierarchySubject[] | null = null;
let statsCache: QuizBankStats | null = null;
let sourcesCache: QuizBankSourceSummary[] | null = null;
let cacheBypassVersion = 0;
const chaptersCache = new Map<number, QuizBankChapter[]>();
const lessonsCache = new Map<number, QuizBankLesson[]>();
const questionTypesCache = new Map<number, QuizBankQuestionType[]>();
const typeCountsCache = new Map<number, QuizBankTypeCounts>();

function withMetaCacheQuery(path: string, forceRefresh = false): string {
  if (!forceRefresh && cacheBypassVersion === 0) return path;
  const sep = path.includes('?') ? '&' : '?';
  return `${path}${sep}nocache=1&_v=${cacheBypassVersion}`;
}

export function clearQuizBankTypeCountsCache(): void {
  typeCountsCache.clear();
}

export function clearQuizBankCache(): void {
  cacheBypassVersion += 1;
  subjectsCache = null;
  hierarchyCache = null;
  statsCache = null;
  sourcesCache = null;
  chaptersCache.clear();
  lessonsCache.clear();
  questionTypesCache.clear();
  typeCountsCache.clear();
}

function parseTags(raw: unknown): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.map((item) => String(item));
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (Array.isArray(parsed)) return parsed.map((item) => String(item));
      return [String(parsed)];
    } catch {
      return trimmed
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }
  return [];
}

function normalizeDifficulty(raw: unknown): ExamDifficulty {
  if (raw === 'easy' || raw === 'medium' || raw === 'hard') return raw;
  return 'medium';
}

export function mapApiQuestionToQuizBankQuestion(raw: ApiRawQuizBankQuestion): QuizBankQuestion {
  let type: ExamQuestionType;
  if (raw.type === 'tf' || raw.type === 'msq') {
    type = 'msq';
  } else if (raw.type === 'mcq' || raw.type === 'sa' || raw.type === 'tl') {
    type = raw.type;
  } else if (!raw.option_a && !raw.option_b) {
    type = 'sa';
  } else if (raw.correct_option && raw.correct_option.trim().length > 1) {
    type = 'msq';
  } else {
    type = 'mcq';
  }

  const question = raw.question_text ?? '';
  const option_a = raw.option_a ?? '';
  const option_b = raw.option_b ?? '';
  const option_c = raw.option_c ?? '';
  const option_d = raw.option_d ?? '';
  const correct_option = raw.correct_option ?? '';
  const explanation = raw.explanation ?? '';

  const isDynamic = isDynamicQuestionTemplate({
    question,
    option_a,
    option_b,
    option_c,
    option_d,
    correct_option,
    explanation,
    is_dynamic: raw.is_dynamic,
  });

  const source =
    typeof raw.source === 'string' && raw.source.trim() ? raw.source.trim() : undefined;

  return {
    id: Number(raw.id),
    question_type_id: Number(raw.question_type_id),
    type,
    question,
    option_a,
    option_b,
    option_c,
    option_d,
    correct_option,
    explanation,
    difficulty: normalizeDifficulty(raw.difficulty),
    isDynamic,
    tags: parseTags(raw.tags),
    ...(raw.subject_name ? { subjectName: raw.subject_name } : {}),
    ...(raw.chapter_name ? { chapterName: raw.chapter_name } : {}),
    ...(raw.lesson_name ? { lessonName: raw.lesson_name } : {}),
    ...(raw.question_type_name ? { questionTypeName: raw.question_type_name } : {}),
    ...(source ? { source } : {}),
    sourceBank: 'd1',
    rawId: String(raw.id),
    ...(raw.created_at ? { createdAt: raw.created_at } : {}),
  };
}

export function toExamQuestion(
  q: QuizBankQuestion,
  options: { materializeDynamic?: boolean } = {},
): ExamQuestion {
  const materialize = options.materializeDynamic !== false;
  let question = q.question;
  let option_a = q.option_a;
  let option_b = q.option_b;
  let option_c = q.option_c;
  let option_d = q.option_d;
  let correct_option = q.correct_option;
  let explanation = q.explanation;

  if (materialize && q.isDynamic) {
    const processed = processDynamicQuestion({
      question: q.question,
      option_a: q.option_a,
      option_b: q.option_b,
      option_c: q.option_c,
      option_d: q.option_d,
      correct_option: q.correct_option,
      explanation: q.explanation,
      isDynamic: q.isDynamic,
    });
    question = processed.question;
    option_a = processed.option_a ?? option_a;
    option_b = processed.option_b ?? option_b;
    option_c = processed.option_c ?? option_c;
    option_d = processed.option_d ?? option_d;
    correct_option = processed.correct_option;
    explanation = processed.explanation;
  }

  const hasDynAnswerExpr =
    !materialize && q.isDynamic && hasDynamicTemplateTokens({ correct_option });
  if (!hasDynAnswerExpr) {
    if (q.type === 'msq') {
      correct_option = normalizeMsqCorrectOption(correct_option);
    } else if (q.type === 'mcq') {
      correct_option = correct_option.trim().toUpperCase().slice(0, 1) || 'A';
    }
  }

  const sourceParts = [q.subjectName, q.chapterName, q.lessonName].filter(Boolean);
  const isTeacherBank = q.sourceBank === 'teacher';
  const localBankLabel = isTeacherBank ? 'Ngân hàng GV' : 'Ngân hàng D1';
  const resolvedBankQuestionId = /^\d+$/.test(q.rawId ?? '')
    ? Number.parseInt(q.rawId!, 10)
    : q.id > 0
      ? q.id
      : undefined;

  return {
    id: q.rawId || String(q.id),
    type: q.type,
    question,
    ...(q.type === 'mcq' || q.type === 'msq'
      ? {
          option_a,
          option_b,
          option_c,
          option_d,
        }
      : {}),
    correct_option,
    explanation,
    difficulty: q.difficulty,
    source_bank: 'd1',
    ...(resolvedBankQuestionId !== undefined ? { bank_question_id: resolvedBankQuestionId } : {}),
    is_dynamic: q.isDynamic,
    source:
      sourceParts.length > 0 ? `${localBankLabel} · ${sourceParts.join(' › ')}` : localBankLabel,
  };
}

export function sortQuizBankSubjects(subjects: readonly QuizBankSubject[]): QuizBankSubject[] {
  const rank = (s: QuizBankSubject): number => {
    const name = s.name.toLowerCase();
    const isKntt = /kết nối tri thức|kntt|chân trời|cánh diều/.test(name);
    if (isKntt) {
      const m = /\b(1[0-2]|[1-9])\b/.exec(name);
      return 50 + (m?.[1] ? 20 - Number.parseInt(m[1], 10) : 20);
    }
    if (/toán\s*12\b/.test(name)) return 1;
    if (/toán\s*11\b/.test(name)) return 2;
    if (/toán\s*10\b/.test(name)) return 3;
    if (/thpt/.test(name)) return 4;
    const numMatch = /\b(\d+)\b/.exec(name);
    if (numMatch?.[1]) return 10 + (20 - Number.parseInt(numMatch[1], 10));
    return 100;
  };
  return [...subjects].sort((a, b) => rank(a) - rank(b) || a.id - b.id);
}

export function detectGradeFromSubjectName(name: string): string {
  const match = /\b(1[0-2]|[1-9])\b/.exec(name);
  if (match?.[1]) return `Lớp ${match[1]}`;
  if (/thpt/i.test(name)) return 'Lớp 12';
  return 'Khác';
}

export async function fetchQuizBankSubjects(forceRefresh = false): Promise<QuizBankSubject[]> {
  if (subjectsCache && !forceRefresh) return subjectsCache;
  const endpoint = withMetaCacheQuery('/api/v1/quizbank/subjects', forceRefresh);
  const res = await apiRequest<ApiEnvelope<QuizBankSubject[]>>(endpoint, {
    token: null,
  });
  const sorted = sortQuizBankSubjects(res.data ?? []);
  subjectsCache = sorted;
  return sorted;
}

export async function fetchQuizBankHierarchy(
  forceRefresh = false,
): Promise<QuizBankHierarchySubject[]> {
  if (hierarchyCache && !forceRefresh) return hierarchyCache;
  const endpoint = withMetaCacheQuery('/api/v1/quizbank/hierarchy', forceRefresh);
  const res = await apiRequest<ApiEnvelope<QuizBankHierarchySubject[]>>(endpoint, {
    token: null,
  });
  const sorted = sortQuizBankSubjects(res.data ?? []) as QuizBankHierarchySubject[];
  hierarchyCache = sorted;
  return sorted;
}

export async function fetchQuizBankChapters(subjectId: number): Promise<QuizBankChapter[]> {
  const cached = chaptersCache.get(subjectId);
  if (cached) return cached;
  const res = await apiRequest<ApiEnvelope<QuizBankChapter[]>>(
    withMetaCacheQuery(`/api/v1/quizbank/subjects/${subjectId}/chapters`),
    { token: null },
  );
  const items = res.data ?? [];
  chaptersCache.set(subjectId, items);
  return items;
}

export async function fetchQuizBankLessons(chapterId: number): Promise<QuizBankLesson[]> {
  const cached = lessonsCache.get(chapterId);
  if (cached) return cached;
  const res = await apiRequest<ApiEnvelope<QuizBankLesson[]>>(
    withMetaCacheQuery(`/api/v1/quizbank/chapters/${chapterId}/lessons`),
    { token: null },
  );
  const items = res.data ?? [];
  lessonsCache.set(chapterId, items);
  return items;
}

export async function fetchQuizBankQuestionTypes(
  lessonId: number,
): Promise<QuizBankQuestionType[]> {
  const cached = questionTypesCache.get(lessonId);
  if (cached) return cached;
  const res = await apiRequest<ApiEnvelope<QuizBankQuestionType[]>>(
    withMetaCacheQuery(`/api/v1/quizbank/lessons/${lessonId}/question-types`),
    { token: null },
  );
  const items = res.data ?? [];
  questionTypesCache.set(lessonId, items);
  return items;
}

export async function fetchQuizBankStats(forceRefresh = false): Promise<QuizBankStats> {
  if (statsCache && !forceRefresh) return statsCache;
  const endpoint = withMetaCacheQuery('/api/v1/quizbank/questions/stats', forceRefresh);
  const res = await apiRequest<ApiEnvelope<QuizBankStats>>(endpoint, {
    token: null,
  });
  if (!res.data) {
    throw new Error('Không tải được thống kê ngân hàng câu hỏi.');
  }
  statsCache = res.data;
  return res.data;
}

export async function fetchQuizBankQuestionsByType(
  questionTypeId: number,
  options: { page?: number; perPage?: number; type?: ExamQuestionType } = {},
): Promise<QuizBankPaginatedResult> {
  const page = options.page ?? 1;
  const perPage = options.perPage ?? 50;
  const query = new URLSearchParams({
    page: String(page),
    per_page: String(perPage),
    ...(options.type ? { type: options.type } : {}),
  });
  const res = await apiRequest<ApiEnvelope<ApiRawQuizBankQuestion[]>>(
    `/api/v1/quizbank/question-types/${questionTypeId}/questions?${query.toString()}`,
    { token: null },
  );
  const rawList = res.data ?? [];
  return {
    data: rawList.map(mapApiQuestionToQuizBankQuestion),
    total: res.pagination?.total ?? rawList.length,
    page: res.pagination?.current_page ?? page,
    perPage: res.pagination?.per_page ?? perPage,
    byType: res.by_type ?? null,
  };
}

export async function fetchAllQuizBankQuestionsByType(
  questionTypeId: number,
  maxQuestions = 500,
): Promise<QuizBankQuestion[]> {
  const PAGE_LIMIT = 100;
  const first = await fetchQuizBankQuestionsByType(questionTypeId, {
    page: 1,
    perPage: PAGE_LIMIT,
  });

  const cappedTotal = Math.min(first.total, maxQuestions);
  const totalPages = Math.max(1, Math.ceil(cappedTotal / PAGE_LIMIT));
  if (totalPages <= 1 || first.data.length === 0) {
    return first.data.slice(0, maxQuestions);
  }

  const pageNumbers: number[] = [];
  for (let p = 2; p <= totalPages; p += 1) {
    pageNumbers.push(p);
  }

  const rest = await Promise.all(
    pageNumbers.map((page) =>
      fetchQuizBankQuestionsByType(questionTypeId, { page, perPage: PAGE_LIMIT }),
    ),
  );

  const combined = [...first.data];
  for (const res of rest) {
    combined.push(...res.data);
  }
  return combined.slice(0, maxQuestions);
}

export async function fetchQuizBankTypeCounts(
  questionTypeId: number,
  forceRefresh = false,
): Promise<QuizBankTypeCounts> {
  if (!forceRefresh) {
    const cached = typeCountsCache.get(questionTypeId);
    if (cached) return cached;
  }

  const res = await fetchQuizBankQuestionsByType(questionTypeId, { page: 1, perPage: 1 });
  if (res.byType) {
    const normalized: QuizBankTypeCounts = {
      mcq: Number(res.byType.mcq) || 0,
      msq: Number(res.byType.msq) || 0,
      sa: Number(res.byType.sa) || 0,
      tl: Number(res.byType.tl) || 0,
    };
    typeCountsCache.set(questionTypeId, normalized);
    return normalized;
  }

  if (res.total === 0) {
    const empty: QuizBankTypeCounts = { mcq: 0, msq: 0, sa: 0, tl: 0 };
    typeCountsCache.set(questionTypeId, empty);
    return empty;
  }

  const allQuestions = await fetchAllQuizBankQuestionsByType(questionTypeId, 500);
  const counts: QuizBankTypeCounts = { mcq: 0, msq: 0, sa: 0, tl: 0 };
  for (const q of allQuestions) {
    counts[q.type] += 1;
  }
  typeCountsCache.set(questionTypeId, counts);
  return counts;
}

export async function fetchQuizBankSources(
  forceRefresh = false,
): Promise<QuizBankSourceSummary[]> {
  if (sourcesCache && !forceRefresh) return sourcesCache;
  const endpoint = withMetaCacheQuery('/api/v1/quizbank/questions/sources', forceRefresh);
  const res = await apiRequest<ApiEnvelope<QuizBankSourceSummary[]>>(endpoint, {
    token: null,
  });
  const items = res.data ?? [];
  sourcesCache = items;
  return items;
}

export async function searchQuizBankQuestions(
  params: {
    q?: string;
    source?: string;
    subjectId?: number;
    chapterId?: number;
    lessonId?: number;
    questionTypeId?: number;
    type?: ExamQuestionType;
    difficulty?: ExamDifficulty;
    isDynamic?: boolean;
    page?: number;
    perPage?: number;
  } = {},
): Promise<QuizBankPaginatedResult> {
  const query = new URLSearchParams();
  if (params.q?.trim()) query.set('q', params.q.trim());
  if (params.source?.trim()) query.set('source', params.source.trim());
  if (params.subjectId) query.set('subject_id', String(params.subjectId));
  if (params.chapterId) query.set('chapter_id', String(params.chapterId));
  if (params.lessonId) query.set('lesson_id', String(params.lessonId));
  if (params.questionTypeId) query.set('question_type_id', String(params.questionTypeId));
  if (params.type) query.set('type', params.type);
  if (params.difficulty) query.set('difficulty', params.difficulty);
  if (params.isDynamic !== undefined) query.set('is_dynamic', String(params.isDynamic));
  query.set('page', String(params.page ?? 1));
  query.set('per_page', String(params.perPage ?? 50));

  const res = await apiRequest<ApiEnvelope<ApiRawQuizBankQuestion[]>>(
    `/api/v1/quizbank/questions/search?${query.toString()}`,
    { token: null },
  );
  const rawList = res.data ?? [];
  return {
    data: rawList.map(mapApiQuestionToQuizBankQuestion),
    total: res.pagination?.total ?? rawList.length,
    page: res.pagination?.current_page ?? params.page ?? 1,
    perPage: res.pagination?.per_page ?? params.perPage ?? 50,
    byType: res.by_type ?? null,
  };
}

export async function fetchRandomQuizBankQuestions(params: {
  questionTypeIds?: number[];
  difficulty?: ExamDifficulty;
  count?: number;
}): Promise<QuizBankQuestion[]> {
  const res = await apiRequest<ApiEnvelope<ApiRawQuizBankQuestion[]>>(
    '/api/v1/quizbank/questions/random',
    {
      method: 'POST',
      token: null,
      body: {
        question_type_ids: params.questionTypeIds ?? [],
        ...(params.difficulty ? { difficulty: params.difficulty } : {}),
        count: params.count ?? 10,
      },
    },
  );
  return (res.data ?? []).map(mapApiQuestionToQuizBankQuestion);
}

function shuffleInPlace<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const a = items[i]!;
    const b = items[j]!;
    items[i] = b;
    items[j] = a;
  }
  return items;
}

export async function fetchQuizBankQuestionsByGrade(
  grade: 10 | 11 | 12,
  options: {
    chapterId?: number;
    lessonId?: number;
    difficulty?: ExamDifficulty;
    onlyMcq?: boolean;
    count?: number;
  } = {},
): Promise<{ subject: QuizBankSubject | null; questions: ExamQuestion[] }> {
  const count = options.count ?? 10;
  const subjects = await fetchQuizBankSubjects();
  const subject =
    subjects.find((s) => s.grade === grade) ??
    subjects.find((s) => new RegExp(`toán\\s*${grade}\\b`, 'i').test(s.name)) ??
    null;

  if (!subject) {
    return { subject: null, questions: [] };
  }

  const perPage = Math.min(40, Math.max(20, count * 2));
  const result = await searchQuizBankQuestions({
    subjectId: subject.id,
    chapterId: options.chapterId,
    lessonId: options.lessonId,
    type: options.onlyMcq ? 'mcq' : undefined,
    difficulty: options.difficulty,
    page: 1,
    perPage,
  });

  let pool = result.data;
  if (options.onlyMcq) {
    pool = pool.filter(
      (q) =>
        q.type === 'mcq' &&
        Boolean(q.option_a.trim()) &&
        Boolean(q.option_b.trim()) &&
        Boolean(q.option_c.trim()) &&
        Boolean(q.option_d.trim()),
    );
  }

  const picked = shuffleInPlace([...pool]).slice(0, count);
  return {
    subject,
    questions: picked.map((q) => toExamQuestion(q, { materializeDynamic: true })),
  };
}

export function exportQuizBankJson(questions: readonly QuizBankQuestion[], title: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const materialized = questions.map((q) => toExamQuestion(q, { materializeDynamic: true }));
  const payload = {
    title,
    source: 'Ngân hàng D1',
    created_at: new Date().toISOString(),
    questions: materialized,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-|-$/g, '') || 'de-thi'
  }.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function escapeHtmlText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function shuffleMcqOptionsForExport(q: ExamQuestion): ExamQuestion {
  if (q.type !== 'mcq') return q;
  const pairs = [
    { key: 'A', val: q.option_a ?? '' },
    { key: 'B', val: q.option_b ?? '' },
    { key: 'C', val: q.option_c ?? '' },
    { key: 'D', val: q.option_d ?? '' },
  ];
  const origCorrect = (q.correct_option ?? 'A').trim().toUpperCase();
  const shuffled = shuffleInPlace([...pairs]);
  const letters = ['A', 'B', 'C', 'D'] as const;
  let nextCorrect = origCorrect;
  shuffled.forEach((p, idx) => {
    if (p.key === origCorrect) nextCorrect = letters[idx] ?? 'A';
  });
  return {
    ...q,
    option_a: shuffled[0]?.val ?? '',
    option_b: shuffled[1]?.val ?? '',
    option_c: shuffled[2]?.val ?? '',
    option_d: shuffled[3]?.val ?? '',
    correct_option: nextCorrect,
  };
}

export interface PrintableHtmlExportOptions {
  examName: string;
  examCount: number;
  startCode: number;
  shuffleQuestions: boolean;
  shuffleMcqOptions: boolean;
  headerLeftTop: string;
  headerLeftBottom: string;
  headerRightTop: string;
  headerRightBottom: string;
}

export function exportQuizBankPrintableHtml(
  questions: readonly QuizBankQuestion[],
  options: PrintableHtmlExportOptions,
): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const totalCodes = Math.max(1, Math.min(10, options.examCount));
  const sectionsHtml: string[] = [];

  for (let idx = 0; idx < totalCodes; idx += 1) {
    const code = options.startCode + idx;
    let examQuestions = questions.map((q) => toExamQuestion(q, { materializeDynamic: true }));
    if (options.shuffleQuestions) {
      examQuestions = shuffleInPlace(examQuestions);
    }
    if (options.shuffleMcqOptions) {
      examQuestions = examQuestions.map(shuffleMcqOptionsForExport);
    }

    const groups: Array<{ title: string; items: ExamQuestion[] }> = [
      {
        title: 'PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn',
        items: examQuestions.filter((q) => q.type === 'mcq'),
      },
      {
        title: 'PHẦN II. Câu trắc nghiệm đúng sai',
        items: examQuestions.filter((q) => q.type === 'msq'),
      },
      {
        title: 'PHẦN III. Câu trắc nghiệm trả lời ngắn',
        items: examQuestions.filter((q) => q.type === 'sa'),
      },
      {
        title: 'PHẦN IV. Tự luận',
        items: examQuestions.filter((q) => q.type === 'tl'),
      },
    ].filter((g) => g.items.length > 0);

    let qNum = 1;
    const answerRows: Array<{ num: number; ans: string }> = [];
    const bodyHtml = groups
      .map((group) => {
        const itemsHtml = group.items
          .map((q) => {
            const num = qNum;
            qNum += 1;
            answerRows.push({ num, ans: q.correct_option || 'Tự luận' });
            const optsHtml =
              q.type === 'mcq'
                ? `<div class="opts">${(['A', 'B', 'C', 'D'] as const)
                    .map((l) => {
                      const val =
                        l === 'A'
                          ? q.option_a
                          : l === 'B'
                            ? q.option_b
                            : l === 'C'
                              ? q.option_c
                              : q.option_d;
                      return val ? `<div><strong>${l}.</strong> ${val}</div>` : '';
                    })
                    .join('')}</div>`
                : q.type === 'msq'
                  ? `<div class="opts">${(['a', 'b', 'c', 'd'] as const)
                      .map((l) => {
                        const val =
                          l === 'a'
                            ? q.option_a
                            : l === 'b'
                              ? q.option_b
                              : l === 'c'
                                ? q.option_c
                                : q.option_d;
                        return val ? `<div><strong>${l})</strong> ${val}</div>` : '';
                      })
                      .join('')}</div>`
                  : '';

            return `<article class="q-item"><div class="q-stem"><strong>Câu ${num}:</strong> ${q.question}</div>${optsHtml}</article>`;
          })
          .join('');
        return `<section class="part"><h3>${escapeHtmlText(group.title)}</h3>${itemsHtml}</section>`;
      })
      .join('');

    const keyHtml = `<section class="answer-key"><h4>ĐÁP ÁN MÃ ĐỀ ${code}</h4><div class="key-grid">${answerRows
      .map((r) => `<span><strong>Câu ${r.num}:</strong> ${escapeHtmlText(r.ans)}</span>`)
      .join('')}</div></section>`;

    sectionsHtml.push(`
      <div class="exam-page">
        <header class="exam-head">
          <div>
            <div>${escapeHtmlText(options.headerLeftTop)}</div>
            <strong>${escapeHtmlText(options.headerLeftBottom)}</strong>
          </div>
          <div style="text-align:center">
            <strong>${escapeHtmlText(options.headerRightTop || options.examName)}</strong>
            <div>${escapeHtmlText(options.headerRightBottom)}</div>
            <div class="exam-code">Mã đề: ${code}</div>
          </div>
        </header>
        ${bodyHtml}
        ${keyHtml}
      </div>
    `);
  }

  const fullHtml = `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtmlText(options.examName)}</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css" />
  <script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js"></script>
  <script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/contrib/auto-render.min.js" onload="renderMathInElement(document.body,{delimiters:[{left:'$$',right:'$$',display:true},{left:'\\\\[',right:'\\\\]',display:true},{left:'$',right:'$',display:false},{left:'\\\\(',right:'\\\\)',display:false}],throwOnError:false});"></script>
  <style>
    body { font-family: 'Times New Roman', serif; max-width: 860px; margin: 0 auto; padding: 24px; color: #111; line-height: 1.5; }
    .exam-page { page-break-after: always; padding-bottom: 32px; }
    .exam-page:last-child { page-break-after: auto; }
    .exam-head { display: flex; justify-content: space-between; border-bottom: 2px solid #222; padding-bottom: 10px; margin-bottom: 16px; gap: 16px; }
    .exam-code { display: inline-block; margin-top: 4px; padding: 2px 10px; border: 1px solid #222; font-weight: bold; }
    .part h3 { margin: 16px 0 8px; font-size: 15px; text-transform: uppercase; }
    .q-item { margin-bottom: 12px; }
    .opts { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px 16px; margin-top: 4px; padding-left: 16px; }
    .answer-key { margin-top: 20px; border-top: 1px dashed #666; padding-top: 10px; }
    .key-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px; font-size: 13px; }
    @media print { .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="no-print" style="margin-bottom:16px;padding:10px;background:#f0fdf4;border:1px solid #86efac;border-radius:8px;font-family:sans-serif;">
    <button onclick="window.print()" style="padding:8px 16px;background:#00b06f;color:#fff;border:0;border-radius:6px;cursor:pointer;font-weight:bold;">🖨️ In đề thi / Lưu PDF</button>
  </div>
  ${sectionsHtml.join('\n')}
</body>
</html>`;

  const blob = new Blob([fullHtml], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${
    options.examName
      .toLowerCase()
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-|-$/g, '') || 'de-thi'
  }.html`;
  a.click();
  URL.revokeObjectURL(url);
}
