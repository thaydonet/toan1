import type { GameScoreRecord } from './types.js';

const STORAGE_PREFIX = 'toan1:game-progress:v1:';

function getSafeStorage(storage?: Storage): Storage | null {
  if (storage) return storage;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readGameProgress(gameId: string, storage?: Storage): GameScoreRecord | null {
  const store = getSafeStorage(storage);
  if (!store) return null;

  try {
    const raw = store.getItem(`${STORAGE_PREFIX}${gameId}`);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      typeof (parsed as GameScoreRecord).gameId === 'string' &&
      typeof (parsed as GameScoreRecord).bestScore === 'number' &&
      typeof (parsed as GameScoreRecord).lastScore === 'number' &&
      typeof (parsed as GameScoreRecord).bestAccuracy === 'number' &&
      typeof (parsed as GameScoreRecord).runsCompleted === 'number' &&
      typeof (parsed as GameScoreRecord).updatedAt === 'string'
    ) {
      return parsed as GameScoreRecord;
    }
    return null;
  } catch {
    return null;
  }
}

export interface SaveGameRunInput {
  score: number;
  accuracy: number;
}

export function saveGameRun(
  gameId: string,
  run: SaveGameRunInput,
  storage?: Storage,
  now: Date = new Date(),
): GameScoreRecord {
  const previous = readGameProgress(gameId, storage);
  const next: GameScoreRecord = {
    gameId,
    bestScore: previous ? Math.max(previous.bestScore, run.score) : run.score,
    lastScore: run.score,
    bestAccuracy: previous ? Math.max(previous.bestAccuracy, run.accuracy) : run.accuracy,
    runsCompleted: (previous?.runsCompleted ?? 0) + 1,
    updatedAt: now.toISOString(),
  };

  const store = getSafeStorage(storage);
  if (store) {
    try {
      store.setItem(`${STORAGE_PREFIX}${gameId}`, JSON.stringify(next));
    } catch {
      // Ignore storage quota or private-mode restrictions cleanly.
    }
  }

  return next;
}

export function clearGameProgress(gameId: string, storage?: Storage): void {
  const store = getSafeStorage(storage);
  if (!store) return;

  try {
    store.removeItem(`${STORAGE_PREFIX}${gameId}`);
  } catch {
    // Ignore storage removal errors cleanly.
  }
}
