import { describe, expect, it } from 'vitest';
import { InMemoryRateLimiter } from './middleware/rate-limit.js';
import { createMemoryRepository } from './repositories/memory-repository.js';
import { createApiHandler, type Env } from './index.js';

function makeTestApp() {
  const repo = createMemoryRepository();
  const rateLimiter = new InMemoryRateLimiter();
  const fetch = createApiHandler({ repo, rateLimiter });
  const env: Env = { APP_ENV: 'test', ALLOWED_ORIGIN: 'http://localhost:4321' };
  return { repo, fetch, env };
}

describe('@toan1/api worker', () => {
  it('returns 200 JSON payload and security headers for GET /api/v1/health', async () => {
    const { fetch, env } = makeTestApp();
    const request = new Request('https://example.local/api/v1/health', {
      method: 'GET',
      headers: { Origin: 'http://localhost:4321' },
    });

    const response = await fetch(request, env);
    expect(response.status).toBe(200);
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(response.headers.get('access-control-allow-origin')).toBe('http://localhost:4321');

    const body = (await response.json()) as { status: string; service: string };
    expect(body.status).toBe('ok');
    expect(body.service).toBe('toan1-api');
  });

  it('handles CORS preflight cleanly and rejects disallowed origins', async () => {
    const { fetch, env } = makeTestApp();

    const okPreflight = await fetch(
      new Request('https://example.local/api/v1/feedback', {
        method: 'OPTIONS',
        headers: { Origin: 'http://localhost:4321' },
      }),
      env,
    );
    expect(okPreflight.status).toBe(204);

    const badPreflight = await fetch(
      new Request('https://example.local/api/v1/feedback', {
        method: 'OPTIONS',
        headers: { Origin: 'https://evil.example' },
      }),
      env,
    );
    expect(badPreflight.status).toBe(403);
  });

  it('lists published experiences and filters by type', async () => {
    const { fetch, env } = makeTestApp();

    const allRes = await fetch(new Request('https://example.local/api/v1/experiences'), env);
    expect(allRes.status).toBe(200);
    const allBody = (await allRes.json()) as { items: Array<{ id: string }> };
    expect(allBody.items.length).toBeGreaterThanOrEqual(2);

    const gameRes = await fetch(
      new Request('https://example.local/api/v1/experiences?type=game'),
      env,
    );
    expect(gameRes.status).toBe(200);
    const gameBody = (await gameRes.json()) as { items: Array<{ type: string }> };
    expect(gameBody.items.every((i) => i.type === 'game')).toBe(true);

    const badFilter = await fetch(
      new Request('https://example.local/api/v1/experiences?type=bad'),
      env,
    );
    expect(badFilter.status).toBe(400);
  });

  it('returns today challenge without leaking correctIndex and grades attempts', async () => {
    const { fetch, repo, env } = makeTestApp();

    const todayRes = await fetch(new Request('https://example.local/api/v1/challenges/today'), env);
    expect(todayRes.status).toBe(200);
    const todayBody = (await todayRes.json()) as {
      challenge: Record<string, unknown>;
    };
    expect(todayBody.challenge.id).toBe('daily-derivative-sin');
    expect(todayBody.challenge).not.toHaveProperty('correctIndex');
    expect(todayBody.challenge).not.toHaveProperty('answer_config_json');

    const correctRes = await fetch(
      new Request('https://example.local/api/v1/challenges/daily-derivative-sin/attempts', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ selectedIndex: 2, durationMs: 1200 }),
      }),
      env,
    );
    expect(correctRes.status).toBe(201);
    const correctBody = (await correctRes.json()) as { isCorrect: boolean; score: number };
    expect(correctBody.isCorrect).toBe(true);
    expect(correctBody.score).toBe(100);
    expect(repo.attempts).toHaveLength(1);

    const missingRes = await fetch(
      new Request('https://example.local/api/v1/challenges/unknown-id/attempts', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ selectedIndex: 0 }),
      }),
      env,
    );
    expect(missingRes.status).toBe(404);
  });

  it('validates feedback, enforces payload limit (413), and enforces rate limits (429)', async () => {
    const { fetch, repo, env } = makeTestApp();

    const badFeedback = await fetch(
      new Request('https://example.local/api/v1/feedback', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ category: 'invalid', message: 'hi' }),
      }),
      env,
    );
    expect(badFeedback.status).toBe(400);

    const oversized = await fetch(
      new Request('https://example.local/api/v1/feedback', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ category: 'bug', message: 'a'.repeat(20_000) }),
      }),
      env,
    );
    expect(oversized.status).toBe(413);

    for (let i = 0; i < 10; i += 1) {
      const ok = await fetch(
        new Request('https://example.local/api/v1/feedback', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'cf-connecting-ip': '198.51.100.1' },
          body: JSON.stringify({
            experienceId: 'function-explorer',
            category: 'suggestion',
            message: 'Giao diện rất mượt trên điện thoại.',
          }),
        }),
        env,
      );
      expect(ok.status).toBe(201);
    }

    expect(repo.feedbacks).toHaveLength(10);

    const limited = await fetch(
      new Request('https://example.local/api/v1/feedback', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '198.51.100.1' },
        body: JSON.stringify({
          category: 'suggestion',
          message: 'Một phản hồi thứ 11 trong phút.',
        }),
      }),
      env,
    );
    expect(limited.status).toBe(429);
    expect(limited.headers.get('retry-after')).toBeTruthy();
  });

  it('saves shareable projects and keeps private projects hidden', async () => {
    const { fetch, env } = makeTestApp();

    const createPublic = await fetch(
      new Request('https://example.local/api/v1/projects', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          title: 'Đồ thị sin',
          projectType: 'graph-studio',
          visibility: 'unlisted',
          schemaVersion: 1,
          config: { curves: [{ id: 'f1', expression: 'sin(x)' }] },
        }),
      }),
      env,
    );
    expect(createPublic.status).toBe(201);
    const createdBody = (await createPublic.json()) as { project: { id: string } };

    const getRes = await fetch(
      new Request(`https://example.local/api/v1/projects/${createdBody.project.id}`),
      env,
    );
    expect(getRes.status).toBe(200);

    const createPrivate = await fetch(
      new Request('https://example.local/api/v1/projects', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          title: 'Bản nháp riêng',
          projectType: 'geometry-studio',
          visibility: 'private',
          schemaVersion: 1,
          config: { points: [] },
        }),
      }),
      env,
    );
    const privateBody = (await createPrivate.json()) as { project: { id: string } };
    const getPrivate = await fetch(
      new Request(`https://example.local/api/v1/projects/${privateBody.project.id}`),
      env,
    );
    expect(getPrivate.status).toBe(404);
  });

  it('returns 404 JSON for unknown routes', async () => {
    const { fetch, env } = makeTestApp();
    const response = await fetch(new Request('https://example.local/api/v1/unknown'), env);
    expect(response.status).toBe(404);
  });

  it('returns 500 JSON with CORS headers when repository throws unexpectedly', async () => {
    const { repo, env } = makeTestApp();
    const rateLimiter = new InMemoryRateLimiter();
    const failingRepo = {
      ...repo,
      async getUserByEmail() {
        throw new Error('Simulated D1 SQLITE_ERROR');
      },
    };
    const fetchWithErr = createApiHandler({ repo: failingRepo, rateLimiter });

    const response = await fetchWithErr(
      new Request('https://example.local/api/v1/auth/login', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          Origin: 'http://localhost:4321',
        },
        body: JSON.stringify({ email: 'test@example.com', password: 'password123' }),
      }),
      env,
    );

    expect(response.status).toBe(500);
    expect(response.headers.get('access-control-allow-origin')).toBe('http://localhost:4321');
    const body = (await response.json()) as { error: string };
    expect(body.error).toContain('D1');
  });
});
