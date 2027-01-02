import { it, expect, vi } from 'vitest';
import { learningOwner, learningStorageKey } from './catalog-helpers';
import { readLearningEvents, writeLearningEvents } from './service';

it('keeps accounts, anonymous progress and the mixed legacy bucket separate', () => {
  const data = new Map<string, string>();
  vi.stubGlobal('window', {
    localStorage: {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => data.set(k, v),
    },
  });
  try {
    const owners = ['guest', learningOwner(), learningOwner('a'), learningOwner('b')];
    for (const owner of owners) {
      expect(
        writeLearningEvents(
          [{ id: owner, kind: 'read', target: 'lop-1-test', createdAt: '2026-10-01T00:00:00Z' }],
          owner,
        ),
      ).toBe(true);
    }
    expect(data.size).toBe(4);
    for (const owner of owners)
      expect(JSON.parse(data.get(learningStorageKey(owner))!)[0].id).toBe(owner);
    expect(readLearningEvents(learningOwner('new'))).toEqual([]);
  } finally {
    vi.unstubAllGlobals();
  }
});
