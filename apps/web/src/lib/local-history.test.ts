import { describe, expect, it } from 'vitest';
import {
  clearHistory,
  readDailyAnswer,
  readHistory,
  recordActivity,
  saveDailyAnswer,
} from './local-history.js';

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
  };
}

describe('local-history', () => {
  it('records, deduplicates, caps at 4 entries, and clears history', () => {
    const store = createMemoryStorage();
    expect(readHistory(store)).toEqual([]);

    recordActivity(
      { id: 'a', title: 'A', href: '/explore/' },
      store,
      new Date('2026-12-04T01:00:00Z'),
    );
    recordActivity(
      { id: 'b', title: 'B', href: '/games/' },
      store,
      new Date('2026-12-04T02:00:00Z'),
    );
    recordActivity(
      { id: 'a', title: 'A updated', href: '/explore/' },
      store,
      new Date('2026-12-04T03:00:00Z'),
    );
    recordActivity({ id: 'c', title: 'C', href: '/create/' }, store);
    recordActivity({ id: 'd', title: 'D', href: '/solve/' }, store);
    recordActivity({ id: 'e', title: 'E', href: '/hoc-toan/' }, store);

    const list = readHistory(store);
    expect(list).toHaveLength(4);
    expect(list.map((i) => i.id)).toEqual(['e', 'd', 'c', 'a']);

    clearHistory(store);
    expect(readHistory(store)).toEqual([]);
  });

  it('persists daily challenge answers scoped by dateKey and degrades safely when storage throws', () => {
    const store = createMemoryStorage();
    saveDailyAnswer(
      {
        dateKey: '2026-12-04',
        challengeId: 'daily-derivative-sin',
        selectedIndex: 2,
        isCorrect: true,
      },
      store,
    );

    expect(readDailyAnswer('2026-12-04', store)?.isCorrect).toBe(true);
    expect(readDailyAnswer('2026-12-05', store)).toBeNull();

    const brokenStore: Storage = {
      ...createMemoryStorage(),
      getItem() {
        throw new Error('Blocked');
      },
      setItem() {
        throw new Error('QuotaExceeded');
      },
    };

    expect(readHistory(brokenStore)).toEqual([]);
    expect(() => recordActivity({ id: 'x', title: 'X', href: '/' }, brokenStore)).not.toThrow();
  });
});
