import { readJsonBodyWithLimit } from '../middleware/body-limit.js';
import { getClientRateKey } from '../middleware/rate-limit.js';
import { jsonResponse, type RouterContext } from './helpers.js';

const DEFAULT_QUIZBANK_API_URL = 'https://api.hoc.io.vn';
const UPSTREAM_TIMEOUT_MS = 12_000;

function clampPositiveInt(raw: string | null, fallback: number, min: number, max: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(min, Math.min(max, parsed));
}

function appendNumericParam(target: URLSearchParams, source: URLSearchParams, key: string): void {
  const raw = source.get(key);
  if (raw && /^\d+$/.test(raw.trim())) {
    target.set(key, raw.trim());
  }
}

async function forwardQuizBankRequest(
  upstreamUrl: string,
  ctx: RouterContext,
  init: RequestInit = {},
  cacheControl = 'no-store',
): Promise<Response> {
  const fetcher = ctx.fetchFn ?? fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  try {
    const headers = new Headers(init.headers);
    headers.set('accept', 'application/json');

    const upstreamRes = await fetcher(upstreamUrl, {
      ...init,
      headers,
      signal: controller.signal,
    });

    let payload: unknown;
    try {
      payload = await upstreamRes.json();
    } catch {
      return jsonResponse(
        { error: 'Máy chủ Ngân hàng câu hỏi trả về dữ liệu không hợp lệ.' },
        502,
      );
    }

    return jsonResponse(payload, upstreamRes.status, {
      'cache-control': upstreamRes.ok ? cacheControl : 'no-store',
    });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return jsonResponse(
        { error: 'Kết nối tới Ngân hàng câu hỏi (api.hoc.io.vn) quá thời gian chờ.' },
        504,
      );
    }
    return jsonResponse(
      { error: 'Không thể kết nối tới Ngân hàng câu hỏi (api.hoc.io.vn).' },
      502,
    );
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Proxies read-only hierarchy, stats, search, and random-pick requests to the
 * external MySQL-PHP quiz bank API (`api.hoc.io.vn`) to avoid browser CORS blocks.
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

  const rate = ctx.rateLimiter.check(getClientRateKey(request, 'quizbank'), 120, 60_000);
  if (!rate.allowed) {
    return jsonResponse(
      { error: 'Quá nhiều lượt truy vấn Ngân hàng câu hỏi. Vui lòng thử lại sau.' },
      429,
      { 'retry-after': String(rate.retryAfterSeconds) },
    );
  }

  const baseUrl = (ctx.quizBankApiUrl || DEFAULT_QUIZBANK_API_URL).replace(/\/+$/, '');
  const method = request.method;

  if (method === 'GET' && path === '/api/v1/quizbank/subjects') {
    return forwardQuizBankRequest(`${baseUrl}/subjects`, ctx, {}, 'public, max-age=120');
  }

  const subjectChaptersMatch = /^\/api\/v1\/quizbank\/subjects\/(\d+)\/chapters$/.exec(path);
  if (method === 'GET' && subjectChaptersMatch) {
    return forwardQuizBankRequest(
      `${baseUrl}/subjects/${subjectChaptersMatch[1]}/chapters`,
      ctx,
      {},
      'public, max-age=120',
    );
  }

  const chapterLessonsMatch = /^\/api\/v1\/quizbank\/chapters\/(\d+)\/lessons$/.exec(path);
  if (method === 'GET' && chapterLessonsMatch) {
    return forwardQuizBankRequest(
      `${baseUrl}/chapters/${chapterLessonsMatch[1]}/lessons`,
      ctx,
      {},
      'public, max-age=120',
    );
  }

  const lessonTypesMatch = /^\/api\/v1\/quizbank\/lessons\/(\d+)\/question-types$/.exec(path);
  if (method === 'GET' && lessonTypesMatch) {
    return forwardQuizBankRequest(
      `${baseUrl}/lessons/${lessonTypesMatch[1]}/question-types`,
      ctx,
      {},
      'public, max-age=120',
    );
  }

  if (method === 'GET' && path === '/api/v1/quizbank/hierarchy') {
    return forwardQuizBankRequest(`${baseUrl}/hierarchy`, ctx, {}, 'public, max-age=120');
  }

  if (method === 'GET' && path === '/api/v1/quizbank/questions/stats') {
    return forwardQuizBankRequest(`${baseUrl}/questions/stats`, ctx, {}, 'public, max-age=60');
  }

  const typeQuestionsMatch = /^\/api\/v1\/quizbank\/question-types\/(\d+)\/questions$/.exec(path);
  if (method === 'GET' && typeQuestionsMatch) {
    const query = new URLSearchParams();
    query.set('page', String(clampPositiveInt(url.searchParams.get('page'), 1, 1, 10_000)));
    query.set('per_page', String(clampPositiveInt(url.searchParams.get('per_page'), 50, 1, 100)));
    return forwardQuizBankRequest(
      `${baseUrl}/question-types/${typeQuestionsMatch[1]}/questions?${query.toString()}`,
      ctx,
    );
  }

  if (method === 'GET' && path === '/api/v1/quizbank/questions/search') {
    const query = new URLSearchParams();
    const q = url.searchParams.get('q');
    if (q !== null && q.trim() !== '') {
      query.set('q', q.trim().slice(0, 200));
    }
    appendNumericParam(query, url.searchParams, 'subject_id');
    appendNumericParam(query, url.searchParams, 'chapter_id');
    appendNumericParam(query, url.searchParams, 'lesson_id');
    appendNumericParam(query, url.searchParams, 'question_type_id');

    const difficulty = url.searchParams.get('difficulty');
    if (difficulty === 'easy' || difficulty === 'medium' || difficulty === 'hard') {
      query.set('difficulty', difficulty);
    }

    const isDynamic = url.searchParams.get('is_dynamic');
    if (isDynamic === 'true' || isDynamic === '1' || isDynamic === 'false' || isDynamic === '0') {
      query.set('is_dynamic', isDynamic);
    }

    query.set('page', String(clampPositiveInt(url.searchParams.get('page'), 1, 1, 10_000)));
    query.set('per_page', String(clampPositiveInt(url.searchParams.get('per_page'), 50, 1, 100)));

    return forwardQuizBankRequest(`${baseUrl}/questions/search?${query.toString()}`, ctx);
  }

  const singleQuestionMatch = /^\/api\/v1\/quizbank\/questions\/(\d+)$/.exec(path);
  if (method === 'GET' && singleQuestionMatch) {
    return forwardQuizBankRequest(`${baseUrl}/questions/${singleQuestionMatch[1]}`, ctx);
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

    const payload: Record<string, unknown> = {
      question_type_ids: questionTypeIds,
      count,
      ...(difficulty ? { difficulty } : {}),
    };

    return forwardQuizBankRequest(`${baseUrl}/questions/random`, ctx, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
  }

  return jsonResponse({ error: 'Not Found', path }, 404);
}
