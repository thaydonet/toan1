import type { ArenaClassGrade } from '../math-arena.js';

export const ARENA_RECORDS_KEY = 'toan1:arena-records:v1';

export type ArenaShowFormat =
  | 'millionaire'
  | 'golden-bell'
  | 'speed60'
  | 'olympia'
  | 'classroom'
  | 'exam10';

export interface ArenaRecordEntry {
  bestScore: number;
  bestCorrect: number;
  bestCombo: number;
  gamesPlayed: number;
  updatedAt: string;
}

export type ArenaRecordsMap = Record<string, ArenaRecordEntry>;

function makeRecordKey(grade: ArenaClassGrade, format: ArenaShowFormat): string {
  return `${grade}:${format}`;
}

function getSafeStorage(storage?: Storage): Storage | null {
  if (storage) return storage;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readArenaRecords(storage?: Storage): ArenaRecordsMap {
  const store = getSafeStorage(storage);
  if (!store) return {};
  try {
    const raw = store.getItem(ARENA_RECORDS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as ArenaRecordsMap;
  } catch {
    return {};
  }
}

export function getArenaRecord(
  grade: ArenaClassGrade,
  format: ArenaShowFormat,
  storage?: Storage,
): ArenaRecordEntry | null {
  const all = readArenaRecords(storage);
  return all[makeRecordKey(grade, format)] ?? null;
}

export function recordArenaResult(
  grade: ArenaClassGrade,
  format: ArenaShowFormat,
  result: { score: number; correct: number; combo: number },
  storage?: Storage,
  now: Date = new Date(),
): { entry: ArenaRecordEntry; isNewBest: boolean } {
  const all = readArenaRecords(storage);
  const key = makeRecordKey(grade, format);
  const prev = all[key];
  const score = Math.max(0, Math.round(result.score));
  const correct = Math.max(0, Math.round(result.correct));
  const combo = Math.max(0, Math.round(result.combo));
  const isNewBest = !prev || score > prev.bestScore;

  const entry: ArenaRecordEntry = {
    bestScore: Math.max(prev?.bestScore ?? 0, score),
    bestCorrect: Math.max(prev?.bestCorrect ?? 0, correct),
    bestCombo: Math.max(prev?.bestCombo ?? 0, combo),
    gamesPlayed: (prev?.gamesPlayed ?? 0) + 1,
    updatedAt: now.toISOString(),
  };

  const next: ArenaRecordsMap = { ...all, [key]: entry };
  const store = getSafeStorage(storage);
  if (store) {
    try {
      store.setItem(ARENA_RECORDS_KEY, JSON.stringify(next));
    } catch {
      /* ignore storage errors */
    }
  }

  return { entry, isNewBest };
}
