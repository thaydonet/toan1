import { describe, expect, it } from 'vitest';
import { readGamesRewards } from '../games/rewards';
import { readKidsProgress } from '../math-arena';
import {
  awardLearningAction,
  computeLocalLearningSummary,
} from './rewards-bridge';
import { mathTextToVietnamese } from './useVietnameseSpeech';

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (key) => map.get(key) ?? null,
    key: (index) => [...map.keys()][index] ?? null,
    removeItem: (key) => {
      map.delete(key);
    },
    setItem: (key, value) => {
      map.set(key, value);
    },
  };
}

describe('hoc-toan rewards-bridge & speech helpers', () => {
  it('awards stars and coins without duplicating same-day or first-time rewards', () => {
    const storage = createMemoryStorage();

    const readReward = awardLearningAction(
      { kind: 'read', target: 'lop-1-bai-1', grade: 1, createdAt: '2026-12-13T08:00:00Z' },
      storage,
    );
    expect(readReward?.stars).toBe(1);
    expect(readReward?.coins).toBe(5);

    // Duplicate read on same lesson grants nothing
    const dupRead = awardLearningAction(
      { kind: 'read', target: 'lop-1-bai-1', grade: 1, createdAt: '2026-12-13T08:05:00Z' },
      storage,
    );
    expect(dupRead).toBeNull();

    // Practice once per day grants +2 stars, +10 coins
    const practiceReward = awardLearningAction(
      { kind: 'practice', target: 'lop-1-bai-1', grade: 1, createdAt: '2026-12-13T08:10:00Z' },
      storage,
    );
    expect(practiceReward?.stars).toBe(2);
    expect(practiceReward?.coins).toBe(10);

    // Passing check + completing chapter grants 5 + 15 = 20 stars, 25 + 50 = 75 coins
    const passReward = awardLearningAction(
      {
        kind: 'check',
        target: 'lop-1-bai-1',
        grade: 1,
        scorePct: 90,
        chapterSlug: 'lop-1-cd-1',
        chapterCompleted: true,
        createdAt: '2026-12-13T08:15:00Z',
      },
      storage,
    );
    expect(passReward?.stars).toBe(20);
    expect(passReward?.coins).toBe(75);

    const rewardsState = readGamesRewards(storage);
    expect(rewardsState.stars).toBe(23);
    expect(rewardsState.coins).toBe(40 + 5 + 10 + 75);
    expect(readKidsProgress()).toBeDefined();
  });

  it('computes Vietnam-timezone streak correctly', () => {
    const summary = computeLocalLearningSummary([
      { id: '1', target: 'a', kind: 'read', createdAt: '2026-12-11T08:00:00Z' },
      { id: '2', target: 'b', kind: 'practice', createdAt: '2026-12-12T08:00:00Z' },
      { id: '3', target: 'c', kind: 'read', createdAt: '2026-12-13T08:00:00Z' },
    ]);
    expect(summary.currentStreak).toBe(3);
    expect(summary.bestStreak).toBe(3);
    expect(summary.stars).toBe(4);
  });

  it('converts math notation and LaTeX into natural Vietnamese speech text', () => {
    expect(mathTextToVietnamese('12 + 5 = ?')).toBe('12 cộng 5 bằng bao nhiêu?');
    expect(mathTextToVietnamese('Tính $\\frac{3}{4}$ m²')).toBe('Tính 3 phần 4 mét vuông');
  });
});
