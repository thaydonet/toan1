import { describe, expect, it } from 'vitest';
import { createApiHandler, type Env } from './index.js';
import { InMemoryRateLimiter } from './middleware/rate-limit.js';
import { createMemoryRepository } from './repositories/memory-repository.js';

function makeApp() {
  const repo = createMemoryRepository();
  const rateLimiter = new InMemoryRateLimiter();
  const fetch = createApiHandler({ repo, rateLimiter });
  const env: Env = {
    APP_ENV: 'test',
    ALLOWED_ORIGIN: 'http://localhost:4321',
    ADMIN_EMAILS: 'admin@toan1.com',
  };
  return { repo, fetch, env };
}

async function req(
  fetch: ReturnType<typeof createApiHandler>,
  env: Env,
  path: string,
  options: { method?: string; body?: unknown; token?: string } = {},
) {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers['content-type'] = 'application/json';
  }
  if (options.token) {
    headers['authorization'] = `Bearer ${options.token}`;
  }
  return fetch(
    new Request(`https://api.test${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    }),
    env,
  );
}

async function registerToken(
  fetch: ReturnType<typeof createApiHandler>,
  env: Env,
  email: string,
  role: 'student' | 'teacher',
) {
  const res = await req(fetch, env, '/api/v1/auth/register', {
    method: 'POST',
    body: {
      email,
      password: 'password123',
      fullName: email.split('@')[0],
      studentClass: '10A1',
      role,
    },
  });
  const data = (await res.json()) as { token?: string };
  return data.token ?? '';
}

describe('discovery media routes', () => {
  it('supports public listing and enforces teacher/admin permissions for mutations', async () => {
    const { fetch, env } = makeApp();
    const teacherToken = await registerToken(fetch, env, 'gv@toan1.com', 'teacher');
    const studentToken = await registerToken(fetch, env, 'hs@toan1.com', 'student');

    // Public list starts empty
    const emptyRes = await req(fetch, env, '/api/v1/discovery/media');
    expect(emptyRes.status).toBe(200);
    expect(await emptyRes.json()).toEqual({ items: [] });

    // Unauthenticated PUT -> 401
    const unauthPut = await req(
      fetch,
      env,
      '/api/v1/admin/discovery/media/vi-sao-so-0-quan-trong',
      {
        method: 'PUT',
        body: {
          kind: 'video',
          grade: 1,
          provider: 'youtube-nocookie',
          sourceId: 'dQw4w9WgXcQ',
        },
      },
    );
    expect(unauthPut.status).toBe(401);

    // Student PUT -> 403
    const studentPut = await req(
      fetch,
      env,
      '/api/v1/admin/discovery/media/vi-sao-so-0-quan-trong',
      {
        method: 'PUT',
        token: studentToken,
        body: {
          kind: 'video',
          grade: 1,
          provider: 'youtube-nocookie',
          sourceId: 'dQw4w9WgXcQ',
        },
      },
    );
    expect(studentPut.status).toBe(403);

    // Validation rejects javascript: URL
    const badPut = await req(fetch, env, '/api/v1/admin/discovery/media/vi-sao-so-0-quan-trong', {
      method: 'PUT',
      token: teacherToken,
      body: {
        kind: 'video',
        grade: 1,
        provider: 'youtube-nocookie',
        sourceId: 'javascript:alert(1)',
      },
    });
    expect(badPut.status).toBe(400);

    // Teacher PUT succeeds
    const putRes = await req(fetch, env, '/api/v1/admin/discovery/media/vi-sao-so-0-quan-trong', {
      method: 'PUT',
      token: teacherToken,
      body: {
        kind: 'video',
        grade: 1,
        provider: 'youtube-nocookie',
        sourceId: 'dQw4w9WgXcQ',
        posterUrl: 'https://media.toan1.com/posters/so-0.webp',
      },
    });
    expect(putRes.status).toBe(200);
    const putData = (await putRes.json()) as { item: { slug: string; sourceId: string } };
    expect(putData.item.slug).toBe('vi-sao-so-0-quan-trong');
    expect(putData.item.sourceId).toBe('dQw4w9WgXcQ');

    // Public list & grade filter return the override
    const g1List = await req(fetch, env, '/api/v1/discovery/media?grade=1');
    const g1Data = (await g1List.json()) as { items: Array<{ slug: string }> };
    expect(g1Data.items.map((i) => i.slug)).toEqual(['vi-sao-so-0-quan-trong']);

    const g5List = await req(fetch, env, '/api/v1/discovery/media?grade=5');
    const g5Data = (await g5List.json()) as { items: unknown[] };
    expect(g5Data.items).toEqual([]);

    // Teacher DELETE removes override
    const delRes = await req(fetch, env, '/api/v1/admin/discovery/media/vi-sao-so-0-quan-trong', {
      method: 'DELETE',
      token: teacherToken,
    });
    expect(delRes.status).toBe(200);

    const afterDel = await req(fetch, env, '/api/v1/discovery/media');
    expect(await afterDel.json()).toEqual({ items: [] });
  });
});
