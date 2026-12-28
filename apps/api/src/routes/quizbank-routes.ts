import type { ExamDifficulty, ExamQuestionType } from '@toan1/shared';
import { readJsonBodyWithLimit } from '../middleware/body-limit.js';
import { getClientRateKey } from '../middleware/rate-limit.js';
import { jsonResponse, type RouterContext } from './helpers.js';

function clampPositiveInt(raw: string | null, fallback: number, min: number, max: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(min, Math.min(max, parsed));
}

function parseOptionalPositiveInt(raw: string | null): number | undefined {
  if (!raw || !/^\d+$/.test(raw.trim())) return undefined;
  const parsed = Number.parseInt(raw.trim(), 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
}

function parseOptionalType(raw: string | null): ExamQuestionType | undefined {
  if (raw === 'tf' || raw === 'msq') return 'msq';
  if (raw === 'mcq' || raw === 'sa' || raw === 'tl') return raw;
  return undefined;
}

function parseOptionalDifficulty(raw: string | null): ExamDifficulty | undefined {
  if (raw === 'easy' || raw === 'medium' || raw === 'hard') return raw;
  return undefined;
}

function parseOptionalBoolean(raw: string | null): boolean | undefined {
  if (raw === 'true' || raw === '1') return true;
  if (raw === 'false' || raw === '0') return false;
  return undefined;
}

function quizBankJson(
  payload: unknown,
  status = 200,
  cacheControl = 'no-store',
): Response {
  return jsonResponse(payload, status, {
    'cache-control': cacheControl,
  });
}

/**
 * Serves the shared D1 question bank hierarchy, stats, paginated search,
 * single-question lookup, and random-pick endpoints directly from Cloudflare D1.
 */
export async function handleQuizBankRoutes(
  request: Request,
  path: string,
  url: URL,
  ctx: RouterContext,
): Promise<Response | null> {
  if (!path.startsWith('/api/v1/quizbank')) {
    return null;
  }

  const rate = ctx.rateLimiter.check(getClientRateKey(request, 'quizbank'), 180, 60_000);
  if (!rate.allowed) {
    return jsonResponse(
      { error: 'Quá nhiều lượt truy vấn Ngân hàng câu hỏi. Vui lòng thử lại sau.' },
      429,
      { 'retry-after': String(rate.retryAfterSeconds) },
    );
  }

  const method = request.method;
  const noCache = url.searchParams.get('nocache') === '1';
  const metaCacheControl = noCache ? 'no-store' : 'public, max-age=120, s-maxage=300';

  if (method === 'GET' && path === '/api/v1/quizbank/subjects') {
    const data = await ctx.repo.listQuizBankSubjects();
    return quizBankJson({ success: true, data }, 200, metaCacheControl);
  }

  const subjectChaptersMatch = /^\/api\/v1\/quizbank\/subjects\/(\d+)\/chapters$/.exec(path);
  if (method === 'GET' && subjectChaptersMatch) {
    const subjectId = Number.parseInt(subjectChaptersMatch[1]!, 10);
    const data = await ctx.repo.listQuizBankChapters(subjectId);
    return quizBankJson({ success: true, data }, 200, metaCacheControl);
  }

  const chapterLessonsMatch = /^\/api\/v1\/quizbank\/chapters\/(\d+)\/lessons$/.exec(path);
  if (method === 'GET' && chapterLessonsMatch) {
    const chapterId = Number.parseInt(chapterLessonsMatch[1]!, 10);
    const data = await ctx.repo.listQuizBankLessons(chapterId);
    return quizBankJson({ success: true, data }, 200, metaCacheControl);
  }

  const lessonTypesMatch = /^\/api\/v1\/quizbank\/lessons\/(\d+)\/question-types$/.exec(path);
  if (method === 'GET' && lessonTypesMatch) {
    const lessonId = Number.parseInt(lessonTypesMatch[1]!, 10);
    const data = await ctx.repo.listQuizBankQuestionTypes(lessonId);
    return quizBankJson({ success: true, data }, 200, metaCacheControl);
  }

  if (method === 'GET' && path === '/api/v1/quizbank/hierarchy') {
    const data = await ctx.repo.getQuizBankHierarchy();
    return quizBankJson({ success: true, data }, 200, metaCacheControl);
  }

  if (method === 'GET' && path === '/api/v1/quizbank/questions/stats') {
    const data = await ctx.repo.getQuizBankStats();
    return quizBankJson({ success: true, data }, 200, metaCacheControl);
  }

  if (method === 'GET' && path === '/api/v1/quizbank/questions/sources') {
    const data = await ctx.repo.listQuizBankSources();
    return quizBankJson({ success: true, data }, 200, metaCacheControl);
  }

  const typeQuestionsMatch = /^\/api\/v1\/quizbank\/question-types\/(\d+)\/questions$/.exec(path);
  if (method === 'GET' && typeQuestionsMatch) {
    const questionTypeId = Number.parseInt(typeQuestionsMatch[1]!, 10);
    const page = clampPositiveInt(url.searchParams.get('page'), 1, 1, 10_000);
    const perPage = clampPositiveInt(url.searchParams.get('per_page'), 50, 1, 100);
    const type = parseOptionalType(url.searchParams.get('type'));
    const result = await ctx.repo.searchQuizBankQuestions({
      questionTypeId,
      type,
      page,
      perPage,
    });
    const lastPage = Math.max(1, Math.ceil(result.total / result.perPage));
    const cacheCtrl =
      !noCache && page === 1 && perPage === 1 && !type
        ? 'public, max-age=60, s-maxage=120'
        : 'no-store';
    return quizBankJson(
      {
        success: true,
        data: result.items,
        by_type: result.byType,
        pagination: {
          total: result.total,
          per_page: result.perPage,
          current_page: result.page,
          last_page: lastPage,
        },
      },
      200,
      cacheCtrl,
    );
  }

  if (method === 'GET' && path === '/api/v1/quizbank/questions/search') {
    const q = url.searchParams.get('q')?.trim().slice(0, 200) || undefined;
    const source = url.searchParams.get('source')?.trim().slice(0, 200) || undefined;
    const subjectId = parseOptionalPositiveInt(url.searchParams.get('subject_id'));
    const chapterId = parseOptionalPositiveInt(url.searchParams.get('chapter_id'));
    const lessonId = parseOptionalPositiveInt(url.searchParams.get('lesson_id'));
    const questionTypeId = parseOptionalPositiveInt(url.searchParams.get('question_type_id'));
    const type = parseOptionalType(url.searchParams.get('type'));
    const difficulty = parseOptionalDifficulty(url.searchParams.get('difficulty'));
    const isDynamic = parseOptionalBoolean(url.searchParams.get('is_dynamic'));
    const page = clampPositiveInt(url.searchParams.get('page'), 1, 1, 10_000);
    const perPage = clampPositiveInt(url.searchParams.get('per_page'), 50, 1, 100);

    const result = await ctx.repo.searchQuizBankQuestions({
      q,
      source,
      subjectId,
      chapterId,
      lessonId,
      questionTypeId,
      type,
      difficulty,
      isDynamic,
      page,
      perPage,
    });
    const lastPage = Math.max(1, Math.ceil(result.total / result.perPage));
    return quizBankJson({
      success: true,
      data: result.items,
      by_type: result.byType,
      pagination: {
        total: result.total,
        per_page: result.perPage,
        current_page: result.page,
        last_page: lastPage,
      },
    });
  }

  const singleQuestionMatch = /^\/api\/v1\/quizbank\/questions\/(\d+)$/.exec(path);
  if (method === 'GET' && singleQuestionMatch) {
    const id = Number.parseInt(singleQuestionMatch[1]!, 10);
    const item = await ctx.repo.getQuizBankQuestionById(id);
    if (!item) {
      return quizBankJson({ error: 'Không tìm thấy câu hỏi trong Ngân hàng D1.' }, 404);
    }
    return quizBankJson({ success: true, data: item });
  }

  if (method === 'POST' && path === '/api/v1/quizbank/questions/random') {
    const parsedBody = await readJsonBodyWithLimit(request);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }

    const body =
      parsedBody.data && typeof parsedBody.data === 'object'
        ? (parsedBody.data as Record<string, unknown>)
        : {};

    const questionTypeIds = Array.isArray(body.question_type_ids)
      ? body.question_type_ids
          .map((item) => Number(item))
          .filter((n) => Number.isInteger(n) && n > 0)
          .slice(0, 100)
      : [];

    const difficulty =
      body.difficulty === 'easy' || body.difficulty === 'medium' || body.difficulty === 'hard'
        ? body.difficulty
        : undefined;

    const rawCount = typeof body.count === 'number' ? Math.trunc(body.count) : 10;
    const count = Math.max(1, Math.min(100, Number.isFinite(rawCount) ? rawCount : 10));

    const data = await ctx.repo.getRandomQuizBankQuestions({
      questionTypeIds,
      difficulty,
      count,
    });
    return quizBankJson({ success: true, data });
  }

  return jsonResponse({ error: 'Not Found', path }, 404);
}
