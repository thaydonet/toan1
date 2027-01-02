import { describe, expect, it } from 'vitest';
import type {
  LearningProgressResponse,
  LearningProgressSyncResponse,
  PublicUser,
} from '@toan1/shared';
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

async function registerUser(
  fetch: ReturnType<typeof createApiHandler>,
  env: Env,
  email: string,
  fullName: string,
) {
  const res = await req(fetch, env, '/api/v1/auth/register', {
    method: 'POST',
    body: {
      email,
      password: 'password123',
      fullName,
      studentClass: '5A1',
      role: 'student',
    },
  });
  expect(res.status).toBe(201);
  return (await res.json()) as { token: string; user: PublicUser };
}

describe('Learning Progress D1 Sync API', () => {
  it('rejects unauthenticated requests with 401', async () => {
    const { fetch, env } = makeApp();

    const getRes = await req(fetch, env, '/api/v1/learning/progress');
    expect(getRes.status).toBe(401);

    const syncRes = await req(fetch, env, '/api/v1/learning/progress/sync', {
      method: 'POST',
      body: { events: [] },
    });
    expect(syncRes.status).toBe(401);
  });

  it('rejects progress intended for another signed-in account', async () => {
    const { fetch, env } = makeApp();
    const { token } = await registerUser(fetch, env, 'owner@test.com', 'Student');
    const res = await req(fetch, env, '/api/v1/learning/progress/sync', {
      method: 'POST',
      token,
      body: { ownerId: 'different-user', events: [] },
    });
    expect(res.status).toBe(409);
  });

  it('syncs events, computes stars and multi-day streaks, and summarizes by grade', async () => {
    const { fetch, env } = makeApp();
    const { token } = await registerUser(fetch, env, 'hocsinh1@toan1.com', 'Bé An');

    const syncRes = await req(fetch, env, '/api/v1/learning/progress/sync', {
      method: 'POST',
      token,
      body: {
        events: [
          {
            id: 'evt-1',
            grade: 5,
            target: 'lop-5-bai-1-on-tap-so-tu-nhien',
            kind: 'read',
            createdAt: '2026-12-10T02:00:00.000Z',
          },
          {
            id: 'evt-2',
            grade: 5,
            target: 'lop-5-bai-1-on-tap-so-tu-nhien',
            kind: 'practice',
            scorePct: 70,
            createdAt: '2026-12-11T03:00:00.000Z',
            questionIds: ['q1', 'q2', 'q3', 'q4', 'q5'],
            answers: { q1: 0, q2: 1 },
          },
          {
            id: 'evt-3',
            grade: 5,
            target: 'lop-5-bai-1-on-tap-so-tu-nhien',
            kind: 'check',
            scorePct: 90,
            createdAt: '2026-12-12T04:00:00.000Z',
            questionIds: ['q6', 'q7', 'q8', 'q9', 'q10'],
            answers: { q6: 2 },
          },
          {
            id: 'evt-4',
            grade: 4,
            target: 'lop-4-bai-1-on-tap',
            kind: 'check',
            scorePct: 60,
            createdAt: '2026-12-12T05:00:00.000Z',
          },
        ],
      },
    });

    expect(syncRes.status).toBe(200);
    const body = (await syncRes.json()) as LearningProgressSyncResponse;
    expect(body.syncedCount).toBe(4);
    expect(body.totalEvents).toBe(4);
    expect(body.streak.stars).toBe(8); // 1 (read) + 2 (practice) + 5 (check >= 80)
    expect(body.streak.currentStreak).toBe(3); // Dec 10, 11, 12 VN time
    expect(body.streak.bestStreak).toBe(3);
    expect(body.streak.lastActiveDate).toBe('2026-12-12');
    expect(body.summary).toEqual({
      totalEvents: 4,
      readCount: 1,
      practiceCount: 1,
      checkCount: 2,
      passedChecks: 1,
      byGrade: {
        4: { events: 1, reads: 0, passedChecks: 0 },
        5: { events: 3, reads: 1, passedChecks: 1 },
      },
    });
  });

  it('merges multi-device syncs without losing prior events or overwriting duplicate IDs', async () => {
    const { fetch, env } = makeApp();
    const { token } = await registerUser(fetch, env, 'hocsinh2@toan1.com', 'Minh Khôi');

    const firstSync = await req(fetch, env, '/api/v1/learning/progress/sync', {
      method: 'POST',
      token,
      body: {
        events: [
          {
            id: 'shared-evt-1',
            grade: 5,
            target: 'lop-5-bai-2-phan-so',
            kind: 'check',
            scorePct: 100,
            createdAt: '2026-12-11T08:00:00.000Z',
            questionIds: ['q1'],
            answers: { q1: 1 },
          },
        ],
      },
    });
    expect(firstSync.status).toBe(200);

    // Second device resends shared-evt-1 with tampered payload + adds a new event.
    const secondSync = await req(fetch, env, '/api/v1/learning/progress/sync', {
      method: 'POST',
      token,
      body: {
        events: [
          {
            id: 'shared-evt-1',
            grade: 5,
            target: 'lop-5-bai-2-phan-so',
            kind: 'check',
            scorePct: 20,
            createdAt: '2026-12-11T08:00:00.000Z',
            questionIds: ['q1'],
            answers: { q1: 0 },
          },
          {
            id: 'device-b-evt-2',
            grade: 5,
            target: 'lop-5-bai-3-hon-so',
            kind: 'read',
            createdAt: '2026-12-12T08:00:00.000Z',
          },
        ],
      },
    });

    expect(secondSync.status).toBe(200);
    const body = (await secondSync.json()) as LearningProgressSyncResponse;
    expect(body.syncedCount).toBe(1);
    expect(body.totalEvents).toBe(2);
    const original = body.events.find((e) => e.id === 'shared-evt-1');
    expect(original?.scorePct).toBe(100);
    expect(original?.answers).toEqual({ q1: 1 });
  });

  it('supports filtering by grade and rejects invalid grade parameter', async () => {
    const { fetch, env } = makeApp();
    const { token } = await registerUser(fetch, env, 'hocsinh3@toan1.com', 'Hà My');

    await req(fetch, env, '/api/v1/learning/progress/sync', {
      method: 'POST',
      token,
      body: {
        events: [
          {
            id: 'g3-1',
            grade: 3,
            target: 'lop-3-bai-1',
            kind: 'read',
            createdAt: '2026-12-12T01:00:00.000Z',
          },
          {
            id: 'g5-1',
            grade: 5,
            target: 'lop-5-bai-1',
            kind: 'read',
            createdAt: '2026-12-12T02:00:00.000Z',
          },
        ],
      },
    });

    const filteredRes = await req(fetch, env, '/api/v1/learning/progress?grade=5', { token });
    expect(filteredRes.status).toBe(200);
    const filteredBody = (await filteredRes.json()) as LearningProgressResponse;
    expect(filteredBody.events).toHaveLength(1);
    expect(filteredBody.events[0]?.id).toBe('g5-1');
    // Summary still reflects all grades
    expect(filteredBody.summary.totalEvents).toBe(2);

    const invalidRes = await req(fetch, env, '/api/v1/learning/progress?grade=99', { token });
    expect(invalidRes.status).toBe(400);
  });

  it('returns 400 with details for malformed sync payloads', async () => {
    const { fetch, env } = makeApp();
    const { token } = await registerUser(fetch, env, 'hocsinh4@toan1.com', 'Gia Huy');

    const badRes = await req(fetch, env, '/api/v1/learning/progress/sync', {
      method: 'POST',
      token,
      body: {
        events: [
          {
            id: '',
            grade: 13,
            target: '',
            kind: 'invalid_kind',
            scorePct: 120,
            createdAt: 'not-a-date',
            questionIds: ['q1', 'q1'],
            answers: ['not-an-object'],
          },
        ],
      },
    });

    expect(badRes.status).toBe(400);
    const badBody = (await badRes.json()) as { error: string; details: string[] };
    expect(badBody.error).toBe('Validation failed');
    expect(badBody.details.length).toBeGreaterThanOrEqual(6);
  });

  it('isolates progress strictly between users even with identical event IDs', async () => {
    const { fetch, env } = makeApp();
    const userA = await registerUser(fetch, env, 'usera@toan1.com', 'Bạn A');
    const userB = await registerUser(fetch, env, 'userb@toan1.com', 'Bạn B');

    await req(fetch, env, '/api/v1/learning/progress/sync', {
      method: 'POST',
      token: userA.token,
      body: {
        events: [
          {
            id: 'same-id-1',
            grade: 5,
            target: 'lop-5-bai-1',
            kind: 'check',
            scorePct: 95,
            createdAt: '2026-12-12T03:00:00.000Z',
          },
        ],
      },
    });

    const bGetEmpty = await req(fetch, env, '/api/v1/learning/progress', { token: userB.token });
    expect(bGetEmpty.status).toBe(200);
    const bBodyEmpty = (await bGetEmpty.json()) as LearningProgressResponse;
    expect(bBodyEmpty.events).toHaveLength(0);

    // User B syncs an event with the same ID 'same-id-1' -> must succeed independently
    const bSync = await req(fetch, env, '/api/v1/learning/progress/sync', {
      method: 'POST',
      token: userB.token,
      body: {
        events: [
          {
            id: 'same-id-1',
            grade: 2,
            target: 'lop-2-bai-1',
            kind: 'read',
            createdAt: '2026-12-12T04:00:00.000Z',
          },
        ],
      },
    });
    expect(bSync.status).toBe(200);
    const bBodySynced = (await bSync.json()) as LearningProgressSyncResponse;
    expect(bBodySynced.syncedCount).toBe(1);
    expect(bBodySynced.events[0]?.grade).toBe(2);

    // User A's record remains untouched
    const aGet = await req(fetch, env, '/api/v1/learning/progress', { token: userA.token });
    const aBody = (await aGet.json()) as LearningProgressResponse;
    expect(aBody.events).toHaveLength(1);
    expect(aBody.events[0]?.grade).toBe(5);
    expect(aBody.events[0]?.scorePct).toBe(95);
  });
});

it('syncs only new events after a cursor, including offline backfill', async () => {
  const { fetch, env } = makeApp();
  const { token, user } = await registerUser(fetch, env, 'sync-page@example.com', 'Student');
  const sync = async (cursor: string | null, events: unknown[]) => {
    const res = await req(fetch, env, '/api/v1/learning/progress/sync', {
      method: 'POST',
      token,
      body: { ownerId: user.id, cursor, events },
    });
    expect(res.status).toBe(200);
    return (await res.json()) as import('@toan1/shared').LearningSyncPage;
  };
  const events = Array.from({ length: 101 }, (_, i) => ({
    id: 'id-' + i,
    grade: 1,
    target: 'lesson',
    kind: 'read',
    createdAt: '2026-01-01T00:00:00Z',
  }));
  const first = await sync(null, events);
  expect(first).toMatchObject({ cursor: 'id-99', syncedCount: 101, hasMore: true });
  expect(first.events).toHaveLength(100);
  const second = await sync(first.cursor, events);
  expect(second).toMatchObject({
    cursor: 'id-100',
    syncedCount: 0,
    hasMore: false,
    events: [{ id: 'id-100' }],
  });
  const empty = await sync(second.cursor, []);
  expect(empty).toMatchObject({ events: [], cursor: 'id-100', streak: { stars: 1 } });
  expect(
    await sync(empty.cursor, [{ ...events[0], id: 'late', createdAt: '2025-12-31T00:00:00Z' }]),
  ).toMatchObject({ events: [{ id: 'late' }], streak: { stars: 1, currentStreak: 2 } });
});
