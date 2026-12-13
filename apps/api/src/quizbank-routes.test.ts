import { describe, expect, it, vi } from 'vitest';
import { InMemoryRateLimiter } from './middleware/rate-limit.js';
import { createMemoryRepository } from './repositories/memory-repository.js';
import { createApiHandler, type Env } from './index.js';

function makeQuizBankTestApp(fetchFn: typeof fetch) {
  const repo = createMemoryRepository();
  const rateLimiter = new InMemoryRateLimiter();
  const handler = createApiHandler({ repo, rateLimiter, fetchFn });
  const env: Env = {
    APP_ENV: 'test',
    ALLOWED_ORIGIN: 'http://localhost:4321',
    QUIZBANK_API_URL: 'https://api.hoc.io.vn',
  };
  return { handler, env };
}

describe('QuizBank MySQL-PHP proxy routes', () => {
  it('proxies hierarchy endpoints and stats with cache headers', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/subjects')) {
        return new Response(JSON.stringify({ success: true, data: [{ id: 3, name: 'Toán 12' }] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      if (url.endsWith('/subjects/3/chapters')) {
        return new Response(
          JSON.stringify({ success: true, data: [{ id: 10, name: 'Chương 1' }] }),
          {
            status: 200,
            headers: { 'content-type': 'application/json' },
          },
        );
      }
      if (url.endsWith('/chapters/10/lessons')) {
        return new Response(JSON.stringify({ success: true, data: [{ id: 20, name: 'Bài 1' }] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      if (url.endsWith('/lessons/20/question-types')) {
        return new Response(JSON.stringify({ success: true, data: [{ id: 30, name: 'Dạng 1' }] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      if (url.endsWith('/questions/stats')) {
        return new Response(
          JSON.stringify({ success: true, data: { total_questions: 8774, by_subject: [] } }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      return new Response(JSON.stringify({ error: 'unexpected' }), { status: 500 });
    });

    const { handler, env } = makeQuizBankTestApp(fetchMock as unknown as typeof fetch);

    const subjRes = await handler(
      new Request('https://example.local/api/v1/quizbank/subjects', {
        headers: { Origin: 'http://localhost:4321' },
      }),
      env,
    );
    expect(subjRes.status).toBe(200);
    expect(subjRes.headers.get('access-control-allow-origin')).toBe('http://localhost:4321');
    expect(subjRes.headers.get('cache-control')).toBe('public, max-age=120');
    expect(((await subjRes.json()) as { data: Array<{ name: string }> }).data[0]?.name).toBe(
      'Toán 12',
    );

    const chapRes = await handler(
      new Request('https://example.local/api/v1/quizbank/subjects/3/chapters'),
      env,
    );
    expect(chapRes.status).toBe(200);

    const lessonRes = await handler(
      new Request('https://example.local/api/v1/quizbank/chapters/10/lessons'),
      env,
    );
    expect(lessonRes.status).toBe(200);

    const qtRes = await handler(
      new Request('https://example.local/api/v1/quizbank/lessons/20/question-types'),
      env,
    );
    expect(qtRes.status).toBe(200);

    const statsRes = await handler(
      new Request('https://example.local/api/v1/quizbank/questions/stats'),
      env,
    );
    expect(statsRes.status).toBe(200);
    expect(statsRes.headers.get('cache-control')).toBe('public, max-age=60');
  });

  it('clamps search pagination, filters query params, and proxies question-type questions and random POST', async () => {
    const requestedUrls: string[] = [];
    let randomPostBody = '';

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      requestedUrls.push(url);
      if (init?.method === 'POST') {
        randomPostBody = String(init.body ?? '');
      }
      return new Response(JSON.stringify({ success: true, data: [], pagination: { total: 0 } }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    });

    const { handler, env } = makeQuizBankTestApp(fetchMock as unknown as typeof fetch);

    const searchRes = await handler(
      new Request(
        'https://example.local/api/v1/quizbank/questions/search?q=tich+phan&subject_id=3&difficulty=hard&is_dynamic=true&page=2&per_page=999&evil=1',
      ),
      env,
    );
    expect(searchRes.status).toBe(200);
    expect(requestedUrls[0]).toContain('https://api.hoc.io.vn/questions/search?');
    expect(requestedUrls[0]).toContain('q=tich+phan');
    expect(requestedUrls[0]).toContain('subject_id=3');
    expect(requestedUrls[0]).toContain('difficulty=hard');
    expect(requestedUrls[0]).toContain('is_dynamic=true');
    expect(requestedUrls[0]).toContain('page=2');
    expect(requestedUrls[0]).toContain('per_page=100');
    expect(requestedUrls[0]).not.toContain('evil=');

    const qtQuestionsRes = await handler(
      new Request(
        'https://example.local/api/v1/quizbank/question-types/194/questions?page=1&per_page=250',
      ),
      env,
    );
    expect(qtQuestionsRes.status).toBe(200);
    expect(requestedUrls[1]).toBe(
      'https://api.hoc.io.vn/question-types/194/questions?page=1&per_page=100',
    );

    const randomRes = await handler(
      new Request('https://example.local/api/v1/quizbank/questions/random', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          question_type_ids: [194, 'bad', -2, 200],
          difficulty: 'medium',
          count: 500,
        }),
      }),
      env,
    );
    expect(randomRes.status).toBe(200);
    expect(JSON.parse(randomPostBody)).toEqual({
      question_type_ids: [194, 200],
      count: 100,
      difficulty: 'medium',
    });
  });

  it('rejects non-numeric IDs with 404 and handles upstream errors cleanly', async () => {
    const fetchMock = vi.fn(async () => {
      throw new Error('ECONNREFUSED');
    });
    const { handler, env } = makeQuizBankTestApp(fetchMock as unknown as typeof fetch);

    const badIdRes = await handler(
      new Request('https://example.local/api/v1/quizbank/subjects/abc/chapters'),
      env,
    );
    expect(badIdRes.status).toBe(404);
    expect(fetchMock).not.toHaveBeenCalled();

    const downRes = await handler(
      new Request('https://example.local/api/v1/quizbank/subjects'),
      env,
    );
    expect(downRes.status).toBe(502);
  });
});
