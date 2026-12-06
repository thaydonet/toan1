import { describe, expect, it } from 'vitest';
import {
  advanceRound,
  clearGameProgress,
  computeAccuracy,
  createGameSession,
  readGameProgress,
  recordRoundAnswer,
  resetGameSession,
  saveGameRun,
  startGameSession,
} from './index.js';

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

describe('@toan1/game-engine', () => {
  it('manages game session rounds, hint scoring, accuracy, and completion', () => {
    const idle = createGameSession(3);
    expect(idle.status).toBe('idle');

    let session = startGameSession(3);
    expect(session.status).toBe('playing');

    const r1 = recordRoundAnswer(session, { correct: true, usedHint: false });
    expect(r1.pointsEarned).toBe(100);
    session = advanceRound(r1.next);
    expect(session.currentRound).toBe(1);

    const r2 = recordRoundAnswer(session, { correct: true, usedHint: true });
    expect(r2.pointsEarned).toBe(70);
    session = advanceRound(r2.next);
    expect(session.currentRound).toBe(2);

    const r3 = recordRoundAnswer(session, { correct: false });
    expect(r3.pointsEarned).toBe(0);
    session = advanceRound(r3.next);

    expect(session.status).toBe('completed');
    expect(session.score).toBe(170);
    expect(computeAccuracy(session)).toBe(67);

    const restarted = resetGameSession(3);
    expect(restarted.status).toBe('playing');
    expect(restarted.score).toBe(0);
  });

  it('persists local game progress cleanly and degrades gracefully if storage throws', () => {
    const store = createMemoryStorage();
    expect(readGameProgress('logic-puzzle', store)).toBeNull();

    const first = saveGameRun('logic-puzzle', { score: 270, accuracy: 80 }, store);
    expect(first.bestScore).toBe(270);
    expect(first.runsCompleted).toBe(1);

    const second = saveGameRun('logic-puzzle', { score: 150, accuracy: 60 }, store);
    expect(second.bestScore).toBe(270);
    expect(second.lastScore).toBe(150);
    expect(second.runsCompleted).toBe(2);

    clearGameProgress('logic-puzzle', store);
    expect(readGameProgress('logic-puzzle', store)).toBeNull();

    const brokenStore: Storage = {
      ...createMemoryStorage(),
      getItem() {
        throw new Error('Blocked');
      },
      setItem() {
        throw new Error('QuotaExceeded');
      },
    };
    expect(() =>
      saveGameRun('logic-puzzle', { score: 100, accuracy: 100 }, brokenStore),
    ).not.toThrow();
  });
});
