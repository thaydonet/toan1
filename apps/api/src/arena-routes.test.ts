import { describe, expect, it } from 'vitest';
import { createApiHandler, type Env } from './index.js';
import { InMemoryRateLimiter } from './middleware/rate-limit.js';
import { createMemoryRepository } from './repositories/memory-repository.js';
import { hashPassword, sha256Hex } from './services/auth-service.js';
import { createRankedQuestions } from './services/ranked-arena.js';

async function makeArenaTestApp() {
  const repo = createMemoryRepository();
  const rateLimiter = new InMemoryRateLimiter();
  const fetch = createApiHandler({ repo, rateLimiter });
  const env: Env = {
    APP_ENV: 'test',
    ALLOWED_ORIGIN: 'http://localhost:4321',
    ADMIN_EMAILS: 'admin@toan1.com',
  };

  const teacher = await repo.insertUser({
    id: 'teacher-1',
    email: 'teacher@toan1.com',
    fullName: 'Cô Lan',
    passwordHash: await hashPassword('password123'),
    role: 'teacher',
    studentClass: '',
    studentCode: '',
    emailVerified: 1,
  });

  const teacherToken = 'teacher-token-123';
  await repo.insertSession({
    id: 'sess-t1',
    userId: teacher.id,
    tokenHash: await sha256Hex(teacherToken),
    expiresAt: new Date(Date.now() + 3600_000).toISOString(),
  });

  return { repo, fetch, env, rateLimiter, teacherToken };
}

describe('arena game show API routes', () => {
  it('grades only server-issued questions and binds submissions to the session owner', async () => {
    const { fetch, env, teacherToken } = await makeArenaTestApp();
    const post = (path: string, body: unknown, token = teacherToken) =>
      fetch(
        new Request('https://example.local/api/v1/arena/' + path, {
          method: 'POST',
          headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token },
          body: JSON.stringify(body),
        }),
        env,
      );
    expect((await post('runs', { score: 100 })).status).toBe(400);
    for (const mistakes of [3, 0]) {
      const start = await post('sessions', { grade: 'lop-1' });
      expect(start.status).toBe(201);
      const { sessionId, durationMs, questions } = (await start.json()) as {
        sessionId: string;
        durationMs: number;
        questions: { prompt: string; options: number[] }[];
      };
      expect(durationMs).toBe(300_000);
      expect(questions).toHaveLength(10);
      const answers = questions.map(({ prompt, options }, i) => {
        const sum = prompt.split(' + ').reduce((acc, n) => acc + Number(n), 0);
        expect(new Set(options).size).toBe(4);
        expect(options).toContain(sum);
        return (options.indexOf(sum) + (i < mistakes ? 1 : 0)) % 4;
      });
      expect(questions[0]).not.toHaveProperty('answer');
      const body = { sessionId, answers };
      expect((await post('runs', body, 'other')).status).toBe(409);
      expect((await post('runs', { ...body, score: 999 })).status).toBe(400);
      expect((await post('runs', { ...body, answers: answers.slice(1) })).status).toBe(400);
      expect((await post('runs', body)).status).toBe(201);
      expect((await post('runs', body)).status).toBe(409);
    }
    const res = await fetch(new Request('https://example.local/api/v1/arena/leaderboard'), env);
    const { items } = (await res.json()) as { items: { score: number }[] };
    expect(items.map((r) => r.score)).toEqual([100, 70]);
    expect(items[1]).toMatchObject({ correct_count: 7, best_combo: 7 });
    expect(items[0]).not.toHaveProperty('user_id');
  });

  it('generates balanced distractors below and above negative grade 8 answers', () => {
    let negativeCount = 0;
    let hasLowerDistractor = false;
    for (let run = 0; run < 40; run += 1) {
      for (const q of createRankedQuestions(8)) {
        expect(q.options).toHaveLength(4);
        expect(new Set(q.options).size).toBe(4);
        expect(q.options.every((opt) => Number.isInteger(opt))).toBe(true);
        const correct = q.options[q.answer]!;
        if (correct < 0) {
          negativeCount += 1;
          if (q.options.some((opt) => opt < correct)) {
            hasLowerDistractor = true;
          }
        }
      }
    }
    expect(negativeCount).toBeGreaterThan(0);
    expect(hasLowerDistractor).toBe(true);
  });

  it('creates 6-digit PIN room, supports join/next/answer, and prevents duplicate answers', async () => {
    const { fetch, env, teacherToken } = await makeArenaTestApp();

    // Unauthenticated room creation fails
    const unauth = await fetch(
      new Request('https://example.local/api/v1/arena/rooms', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ grade: 'lop-6', questions: [] }),
      }),
      env,
    );
    expect(unauth.status).toBe(401);

    // Teacher creates room with 2 questions
    const createRes = await fetch(
      new Request('https://example.local/api/v1/arena/rooms', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${teacherToken}`,
        },
        body: JSON.stringify({
          title: 'Kiểm tra nhanh Lớp 6',
          grade: 'lop-6',
          format: 'golden-bell',
          questions: [
            {
              id: 'q1',
              prompt: '2^3 = ?',
              options: ['6', '8', '9', '12'],
              answerIndex: 1,
              explanation: '2^3 = 8',
            },
            {
              id: 'q2',
              prompt: '-5 + 9 = ?',
              options: ['-4', '4', '14', '-14'],
              answerIndex: 1,
            },
          ],
        }),
      }),
      env,
    );
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as { room: { pinCode: string; status: string } };
    expect(created.room.pinCode).toMatch(/^\d{6}$/);
    const pin = created.room.pinCode;

    // 2 students join
    const j1 = await fetch(
      new Request(`https://example.local/api/v1/arena/rooms/${pin}/join`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ nickname: 'Hà', avatar: '🦊' }),
      }),
      env,
    );
    expect(j1.status).toBe(201);
    const p1 = ((await j1.json()) as { playerId: string }).playerId;

    const j2 = await fetch(
      new Request(`https://example.local/api/v1/arena/rooms/${pin}/join`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ nickname: 'Bình', avatar: '🦁' }),
      }),
      env,
    );
    expect(j2.status).toBe(201);

    // Answer before room starts -> 409
    const earlyAns = await fetch(
      new Request(`https://example.local/api/v1/arena/rooms/${pin}/answer`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ playerId: p1, optionIndex: 1 }),
      }),
      env,
    );
    expect(earlyAns.status).toBe(409);

    // Host starts room (waiting -> playing)
    const startRes = await fetch(
      new Request(`https://example.local/api/v1/arena/rooms/${pin}/next`, {
        method: 'POST',
        headers: { authorization: `Bearer ${teacherToken}` },
      }),
      env,
    );
    expect(startRes.status).toBe(200);

    // State hides answerIndex while playing
    const stateRes = await fetch(
      new Request(`https://example.local/api/v1/arena/rooms/${pin}/state`),
      env,
    );
    const stateBody = (await stateRes.json()) as {
      room: { status: string; currentIndex: number };
      currentQuestion: { prompt: string; answerIndex?: number };
      players: Array<{ nickname: string }>;
    };
    expect(stateBody.room.status).toBe('playing');
    expect(stateBody.currentQuestion.answerIndex).toBeUndefined();
    expect(stateBody.players).toHaveLength(2);

    // Student 1 answers Q1 correctly
    const ans1 = await fetch(
      new Request(`https://example.local/api/v1/arena/rooms/${pin}/answer`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ playerId: p1, optionIndex: 1 }),
      }),
      env,
    );
    expect(ans1.status).toBe(200);
    const ans1Data = (await ans1.json()) as { isCorrect: boolean; pointsDelta: number };
    expect(ans1Data.isCorrect).toBe(true);
    expect(ans1Data.pointsDelta).toBeGreaterThanOrEqual(20);

    // Duplicate answer on Q1 -> 409
    const dupAns = await fetch(
      new Request(`https://example.local/api/v1/arena/rooms/${pin}/answer`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ playerId: p1, optionIndex: 1 }),
      }),
      env,
    );
    expect(dupAns.status).toBe(409);

    // Host advances to Q2, then finishes
    await fetch(
      new Request(`https://example.local/api/v1/arena/rooms/${pin}/next`, {
        method: 'POST',
        headers: { authorization: `Bearer ${teacherToken}` },
      }),
      env,
    );
    const finishRes = await fetch(
      new Request(`https://example.local/api/v1/arena/rooms/${pin}/next`, {
        method: 'POST',
        headers: { authorization: `Bearer ${teacherToken}` },
      }),
      env,
    );
    const finishData = (await finishRes.json()) as { room: { status: string } };
    expect(finishData.room.status).toBe('finished');
  });

  it('rejects expired rooms with 410 and enforces rate limit 429', async () => {
    const { repo, fetch, env } = await makeArenaTestApp();

    await repo.createArenaRoom({
      id: 'exp-room',
      pinCode: '999888',
      hostUserId: 'teacher-1',
      title: 'Expired Room',
      grade: 'lop-4',
      format: 'speed60',
      questionsJson: JSON.stringify([
        { id: 'q1', prompt: '1+1=?', options: ['1', '2', '3', '4'], answerIndex: 1 },
      ]),
      status: 'waiting',
      currentIndex: 0,
      questionStartedAt: null,
      createdAt: new Date(Date.now() - 10_000_000).toISOString(),
      expiresAt: new Date(Date.now() - 1_000).toISOString(),
    });

    const expRes = await fetch(
      new Request('https://example.local/api/v1/arena/rooms/999888/state'),
      env,
    );
    expect(expRes.status).toBe(410);

    // Trigger rate limit (>30 requests to /api/v1/arena/runs from same IP)
    let hit429 = false;
    for (let i = 0; i < 32; i += 1) {
      const res = await fetch(
        new Request('https://example.local/api/v1/arena/runs', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'cf-connecting-ip': '198.51.100.7' },
          body: JSON.stringify({
            grade: 'lop-1',
            format: 'speed60',
            score: 10,
            correctCount: 1,
            totalCount: 1,
          }),
        }),
        env,
      );
      if (res.status === 429) {
        hit429 = true;
        break;
      }
    }
    expect(hit429).toBe(true);
  });
});
