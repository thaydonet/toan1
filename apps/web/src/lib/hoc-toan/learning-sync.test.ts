import { expect, it } from 'vitest';
import { syncPages } from './learning-sync';
import { fromSyncedEvent, toSyncedEvent } from './useLearningProgress';
import type { LearningEvent } from './catalog-helpers';

const local: LearningEvent[] = Array.from({ length: 523 }, (_, i) => ({
  id: 'evt-' + i,
  kind: 'read',
  target: 'lop-1-bai-1',
  createdAt: '2026-01-01T00:00:00Z',
}));
const streak = { stars: 1, currentStreak: 1, bestStreak: 1, lastActiveDate: null, updatedAt: '' };
it('resumes after failure without losing offline events or resending acknowledged batches', async () => {
  let checkpoint: { cursor: string | null; known: string[] } = { cursor: null, known: [] };
  const sent: string[] = [];
  let fail = true;
  const run = () =>
    syncPages({
      local,
      checkpoint,
      encode: toSyncedEvent,
      stale: () => false,
      request: async (cursor, events) => {
        if (fail && cursor) throw new Error('offline');
        sent.push(...events.map((e) => e.id));
        return {
          cursor: events.at(-1)?.id ?? cursor,
          events,
          streak,
          syncedCount: events.length,
          hasMore: false,
        };
      },
      save: (_, next) => {
        checkpoint = next;
      },
    });
  await expect(run()).rejects.toThrow('offline');
  expect(checkpoint.known).toHaveLength(100);
  fail = false;
  await run();
  await run();
  expect(sent).toEqual(local.map((e) => e.id));
});
it('drops a response after an account switch', async () => {
  let stale = false;
  await syncPages({
    local: [],
    checkpoint: { cursor: null, known: [] },
    encode: toSyncedEvent,
    stale: () => stale,
    request: async () => {
      stale = true;
      return { cursor: null, events: [], streak, syncedCount: 0, hasMore: false };
    },
    save: () => {
      throw new Error('saved wrong user');
    },
  });
});

it('keeps the cursor when save drops filtered events from checkpoint.known', async () => {
  const dropped = {
    id: 'dropped-evt',
    grade: 1,
    target: 'lop-1-invalid',
    kind: 'read' as const,
    scorePct: null,
    createdAt: '2026-01-01T00:00:00Z',
  };
  let retained: LearningEvent[] = [];
  let checkpoint: { cursor: string | null; known: string[] } = { cursor: null, known: [] };
  const cursors: Array<string | null> = [];
  const run = () =>
    syncPages({
      local: retained,
      checkpoint,
      encode: toSyncedEvent,
      stale: () => false,
      request: async (cursor) => {
        cursors.push(cursor);
        return {
          cursor: cursor ?? 'dropped-evt',
          events: cursor ? [] : [dropped],
          streak,
          syncedCount: 0,
          hasMore: false,
        };
      },
      save: (page, next) => {
        retained = page.events.map(fromSyncedEvent).filter((event) => event.id !== dropped.id);
        const keptIds = new Set(retained.map((event) => event.id));
        checkpoint = { ...next, known: next.known.filter((id) => keptIds.has(id)) };
      },
    });
  await run();
  expect(checkpoint).toEqual({ cursor: 'dropped-evt', known: [] });
  await run();
  expect(cursors).toEqual([null, 'dropped-evt']);
});
