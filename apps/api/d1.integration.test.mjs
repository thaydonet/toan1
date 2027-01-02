import { createApiHandler } from './src/index.js';
import { readFileSync, readdirSync } from 'node:fs';
import { getPlatformProxy } from 'wrangler';
import { beforeAll, afterAll, it, expect } from 'vitest';
import { createD1Repository } from './src/repositories/d1-repository.js';

let platform, db, repo;
beforeAll(async () => {
  platform = await getPlatformProxy({ persist: false, configPath: 'wrangler.toml' });
  db = platform.env.DB;
  for (const file of readdirSync('migrations')
    .filter((f) => f.endsWith('.sql'))
    .sort()) {
    const statements = readFileSync('migrations/' + file, 'utf8')
      .replace(/--.*$/gm, '')
      .split(';')
      .map((s) => s.trim())
      .filter(Boolean);
    if (statements.length) await db.batch(statements.map((sql) => db.prepare(sql)));
  }
  repo = createD1Repository(db);
}, 30000);
afterAll(async () => {
  await platform?.dispose();
});
it('applies migrations to isolated local D1', async () => {
  expect(await repo.listArenaLeaderboard('lop-1', 'ranked')).toEqual([]);
});

it('isolates progress by owner and makes repeat sync idempotent', async () => {
  for (const id of ['a', 'b']) {
    await db
      .prepare('INSERT INTO users(id,email,full_name,password_hash) VALUES(?,?,?,?)')
      .bind(id, id + '@example.com', id, 'unused')
      .run();
    const row = {
      id: 'shared-event',
      userId: id,
      grade: 1,
      target: 'lesson-' + id,
      kind: 'read',
      scorePct: null,
      payloadJson: '{}',
      createdAt: new Date().toISOString(),
    };
    expect(await repo.upsertLearningEvents([row, row])).toEqual({ inserted: 1 });
  }
  for (const id of ['a', 'b']) {
    expect(await repo.listLearningEvents(id)).toMatchObject([{ target: 'lesson-' + id }]);
  }
});
it('excludes old scores and accepts only one concurrent submission on D1', async () => {
  await db
    .prepare(
      "INSERT INTO arena_runs(id,grade,format,score,created_at) VALUES('old','lop-1','ranked',999,'2025')",
    )
    .run();
  const handler = createApiHandler();
  const post = (path, body) =>
    handler(
      new globalThis.Request('https://test.local/api/v1/arena/' + path, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      }),
      { DB: db },
    );
  const { sessionId } = await (await post('sessions', { grade: 'lop-1' })).json();
  const send = () => post('runs', { sessionId, answers: Array(10).fill(0) });
  const results = await Promise.all([send(), send()]);
  expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
  const board = await repo.listArenaLeaderboard('lop-1', 'ranked');
  expect(board).toHaveLength(1);
  expect(board[0].score).toBeLessThanOrEqual(100);
  const expired = await (await post('sessions', { grade: 'lop-2' })).json();
  await db
    .prepare('UPDATE arena_sessions SET expires_ms = 1 WHERE id = ?')
    .bind(expired.sessionId)
    .run();
  expect(
    (await post('runs', { sessionId: expired.sessionId, answers: Array(10).fill(1) })).status,
  ).toBe(409);
});

it('batches 500 events and pages in insertion order even for a late offline upload', async () => {
  const userId = 'offline';
  await db
    .prepare('INSERT INTO users(id,email,full_name,password_hash) VALUES(?,?,?,?)')
    .bind(userId, 'offline@example.test', userId, 'unused')
    .run();
  const rows = Array.from({ length: 500 }, (_, i) => ({
    id: 'sync-' + i,
    userId,
    grade: 1,
    target: 'lesson',
    kind: i === 0 ? 'read' : i === 1 ? 'check' : 'practice',
    scorePct: i === 1 ? 80 : null,
    payloadJson: '{}',
    createdAt: '2026-01-02T17:00:00.000Z',
  }));
  expect(await repo.upsertLearningEvents(rows)).toEqual({ inserted: 500 });
  expect(await repo.upsertLearningEvents(rows)).toEqual({ inserted: 0 });
  expect(await repo.listLearningPage(userId, null, 101)).toHaveLength(101);
  expect((await repo.listLearningPage(userId, 'sync-498', 101)).map((r) => r.id)).toEqual([
    'sync-499',
  ]);
  await repo.upsertLearningEvents([
    { ...rows[2], id: 'late', createdAt: '2026-01-02T16:59:59.000Z' },
  ]);
  expect((await repo.listLearningPage(userId, 'sync-499', 101)).map((r) => r.id)).toEqual(['late']);
  expect(await repo.learningActivity(userId)).toEqual({
    dates: ['2026-01-02', '2026-01-03'],
    stars: 10,
  });
  expect(await repo.listLearningPage('a', 'sync-499', 100)).toMatchObject([{ target: 'lesson-a' }]);
}, 20000);

it('ignores null days from invalid created_at values in learningActivity', async () => {
  const userId = 'bad-date';
  await db
    .prepare('INSERT INTO users(id,email,full_name,password_hash) VALUES(?,?,?,?)')
    .bind(userId, 'bad-date@example.test', userId, 'unused')
    .run();
  await repo.upsertLearningEvents([
    {
      id: 'bad-date-read',
      userId,
      grade: 1,
      target: 'lesson-bad-date',
      kind: 'read',
      scorePct: null,
      payloadJson: '{}',
      createdAt: 'invalid-date',
    },
  ]);
  expect(await repo.learningActivity(userId)).toEqual({ dates: [], stars: 1 });
});
