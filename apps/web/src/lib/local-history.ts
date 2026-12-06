export interface ExplorationEntry {
  id: string;
  title: string;
  href: string;
  visitedAt: string;
}

export interface DailyAnswerRecord {
  dateKey: string;
  challengeId: string;
  selectedIndex: number;
  isCorrect: boolean;
}

const HISTORY_KEY = 'toan1:exploration-history:v1';
const DAILY_ANSWER_KEY = 'toan1:daily-answer:v1';
export const HISTORY_UPDATED_EVENT = 'toan1:history-updated';

function getSafeStorage(storage?: Storage): Storage | null {
  if (storage) return storage;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readHistory(storage?: Storage): ExplorationEntry[] {
  const store = getSafeStorage(storage);
  if (!store) return [];

  try {
    const raw = store.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ExplorationEntry =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as ExplorationEntry).id === 'string' &&
        typeof (item as ExplorationEntry).title === 'string' &&
        typeof (item as ExplorationEntry).href === 'string' &&
        typeof (item as ExplorationEntry).visitedAt === 'string',
    );
  } catch {
    return [];
  }
}

export function recordActivity(
  entry: Omit<ExplorationEntry, 'visitedAt'>,
  storage?: Storage,
  now: Date = new Date(),
): ExplorationEntry[] {
  const store = getSafeStorage(storage);
  const current = readHistory(store ?? undefined);
  const next: ExplorationEntry[] = [
    { ...entry, visitedAt: now.toISOString() },
    ...current.filter((item) => item.id !== entry.id),
  ].slice(0, 4);

  if (store) {
    try {
      store.setItem(HISTORY_KEY, JSON.stringify(next));
      if (typeof window !== 'undefined' && !storage) {
        window.dispatchEvent(new CustomEvent(HISTORY_UPDATED_EVENT));
      }
    } catch {
      // Ignore quota / privacy mode storage failures cleanly.
    }
  }

  return next;
}

export function clearHistory(storage?: Storage): void {
  const store = getSafeStorage(storage);
  if (!store) return;

  try {
    store.removeItem(HISTORY_KEY);
    if (typeof window !== 'undefined' && !storage) {
      window.dispatchEvent(new CustomEvent(HISTORY_UPDATED_EVENT));
    }
  } catch {
    // Ignore storage removal errors.
  }
}

export function readDailyAnswer(dateKey: string, storage?: Storage): DailyAnswerRecord | null {
  const store = getSafeStorage(storage);
  if (!store) return null;

  try {
    const raw = store.getItem(DAILY_ANSWER_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      (parsed as DailyAnswerRecord).dateKey === dateKey &&
      typeof (parsed as DailyAnswerRecord).challengeId === 'string' &&
      typeof (parsed as DailyAnswerRecord).selectedIndex === 'number' &&
      typeof (parsed as DailyAnswerRecord).isCorrect === 'boolean'
    ) {
      return parsed as DailyAnswerRecord;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveDailyAnswer(record: DailyAnswerRecord, storage?: Storage): void {
  const store = getSafeStorage(storage);
  if (!store) return;

  try {
    store.setItem(DAILY_ANSWER_KEY, JSON.stringify(record));
  } catch {
    // Ignore storage write errors.
  }
}
