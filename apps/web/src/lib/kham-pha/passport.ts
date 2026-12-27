import { awardGameReward } from '../games/rewards';
import type { DiscoveryFormat } from './schema';

export const DISCOVERY_PROGRESS_KEY = 'toan1:kham-pha-progress:v1';
export const DISCOVERY_PROGRESS_EVENT = 'toan1:kham-pha-progress-updated';
export const LAST_GRADE_KEY = 'toan1:kham-pha-last-grade:v1';

const ALL_FORMATS: readonly DiscoveryFormat[] = ['visual', 'video', 'lab', 'game'];

export interface DiscoveryProgress {
  completed: string[];
  visualHotspots: Record<string, string[]>;
  gradeFormats: Record<string, DiscoveryFormat[]>;
  badges: string[];
}

const empty = (): DiscoveryProgress => ({
  completed: [],
  visualHotspots: {},
  gradeFormats: {},
  badges: [],
});

function getSafeStorage(storage?: Storage): Storage | null {
  if (storage) return storage;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function dispatchDiscoveryUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(DISCOVERY_PROGRESS_EVENT));
  }
}

function isDiscoveryFormat(value: unknown): value is DiscoveryFormat {
  return value === 'visual' || value === 'video' || value === 'lab' || value === 'game';
}

export function normalizeDiscoveryKey(format: DiscoveryFormat, itemId: string): string {
  const prefix = `${format}:`;
  return itemId.startsWith(prefix) ? itemId : `${prefix}${itemId}`;
}

export function readDiscoveryProgress(storage?: Storage): DiscoveryProgress {
  const store = getSafeStorage(storage);
  if (!store) return empty();
  try {
    const value = JSON.parse(
      store.getItem(DISCOVERY_PROGRESS_KEY) ?? 'null',
    ) as Partial<DiscoveryProgress> | null;
    if (!value || !Array.isArray(value.completed)) {
      return empty();
    }
    const gradeFormats: Record<string, DiscoveryFormat[]> = {};
    if (value.gradeFormats && typeof value.gradeFormats === 'object') {
      for (const [gradeKey, formats] of Object.entries(value.gradeFormats)) {
        if (Array.isArray(formats)) {
          gradeFormats[gradeKey] = [...new Set(formats.filter(isDiscoveryFormat))];
        }
      }
    }
    const visualHotspots: Record<string, string[]> = {};
    if (value.visualHotspots && typeof value.visualHotspots === 'object') {
      for (const [key, list] of Object.entries(value.visualHotspots)) {
        if (Array.isArray(list)) {
          visualHotspots[key] = list.filter((id): id is string => typeof id === 'string');
        }
      }
    }
    return {
      completed: value.completed.filter((id): id is string => typeof id === 'string'),
      visualHotspots,
      gradeFormats,
      badges: value.badges?.filter((id): id is string => typeof id === 'string') ?? [],
    };
  } catch {
    return empty();
  }
}

function save(progress: DiscoveryProgress, storage?: Storage): void {
  const store = getSafeStorage(storage);
  if (!store) return;
  try {
    store.setItem(DISCOVERY_PROGRESS_KEY, JSON.stringify(progress));
    dispatchDiscoveryUpdated();
  } catch {
    // Ignore storage quota and privacy-mode failures.
  }
}

function applyCompletion(
  progress: DiscoveryProgress,
  normalizedId: string,
  reward: { stars: number; coins: number },
  grade?: number,
  format?: DiscoveryFormat,
  storage?: Storage,
): DiscoveryProgress {
  let changed = false;
  let newlyUnlockedBadge: string | undefined;

  if (!progress.completed.includes(normalizedId)) {
    progress.completed.push(normalizedId);
    changed = true;
  }

  if (grade !== undefined && format) {
    const gradeKey = String(grade);
    const currentFormats = progress.gradeFormats[gradeKey] ?? [];
    if (!currentFormats.includes(format)) {
      progress.gradeFormats[gradeKey] = [...currentFormats, format];
      changed = true;
    }
    if (ALL_FORMATS.every((f) => progress.gradeFormats[gradeKey]?.includes(f))) {
      const badgeId = `kham-pha-lop-${grade}`;
      if (!progress.badges.includes(badgeId)) {
        progress.badges.push(badgeId);
        newlyUnlockedBadge = badgeId;
        changed = true;
      }
    }
  }

  if (changed) {
    save(progress, storage);
    awardGameReward(
      {
        category: 'edu',
        gameId: `discovery:${normalizedId}`,
        points: reward.stars * 10,
        coins: reward.coins,
        stars: reward.stars,
        ...(newlyUnlockedBadge ? { badgeTriggers: [newlyUnlockedBadge] } : {}),
      },
      storage,
    );
  }

  return progress;
}

export function completeDiscovery(
  id: string,
  reward: { stars: number; coins: number },
  storage?: Storage,
): DiscoveryProgress {
  const progress = readDiscoveryProgress(storage);
  return applyCompletion(progress, id, reward, undefined, undefined, storage);
}

export function completeDiscoveryFormat(
  grade: number,
  format: DiscoveryFormat,
  itemId: string,
  reward: { stars: number; coins: number },
  storage?: Storage,
): DiscoveryProgress {
  const progress = readDiscoveryProgress(storage);
  const normalizedId = normalizeDiscoveryKey(format, itemId);
  return applyCompletion(progress, normalizedId, reward, grade, format, storage);
}

export function markHotspot(
  itemId: string,
  hotspotId: string,
  total: number,
  storage?: Storage,
  grade?: number,
): DiscoveryProgress {
  const progress = readDiscoveryProgress(storage);
  const seen = progress.visualHotspots[itemId] ?? [];
  if (!seen.includes(hotspotId)) {
    seen.push(hotspotId);
  }
  progress.visualHotspots[itemId] = seen;
  save(progress, storage);
  if (total > 0 && seen.length >= total) {
    const normalizedId = normalizeDiscoveryKey('visual', itemId);
    return applyCompletion(
      progress,
      normalizedId,
      { stars: 1, coins: 5 },
      grade,
      'visual',
      storage,
    );
  }
  return progress;
}

export function isDiscoveryCompleted(
  progress: DiscoveryProgress,
  format: DiscoveryFormat,
  itemId: string,
): boolean {
  const normalized = normalizeDiscoveryKey(format, itemId);
  return progress.completed.includes(normalized) || progress.completed.includes(itemId);
}

export function getGradeFormatStatus(
  progress: DiscoveryProgress,
  grade: number,
): Record<DiscoveryFormat, boolean> {
  const list = progress.gradeFormats[String(grade)] ?? [];
  return {
    visual: list.includes('visual'),
    video: list.includes('video'),
    lab: list.includes('lab'),
    game: list.includes('game'),
  };
}

export function replaceDiscoveryProgress(progress: DiscoveryProgress, storage?: Storage): void {
  save(progress, storage);
}

export function readLastVisitedGrade(storage?: Storage): number | null {
  const store = getSafeStorage(storage);
  if (!store) return null;
  try {
    const raw = store.getItem(LAST_GRADE_KEY);
    if (!raw) return null;
    const parsed = Number(raw);
    if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 12) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function writeLastVisitedGrade(grade: number, storage?: Storage): void {
  if (!Number.isInteger(grade) || grade < 1 || grade > 12) return;
  const store = getSafeStorage(storage);
  if (!store) return;
  try {
    store.setItem(LAST_GRADE_KEY, String(grade));
  } catch {
    // Ignore storage quota and privacy-mode failures.
  }
}

export function markSelfQuizCompleted(
  itemId: string,
  grade: number,
  storage?: Storage,
): DiscoveryProgress {
  const progress = readDiscoveryProgress(storage);
  const key = `selfquiz:${itemId}`;
  return applyCompletion(progress, key, { stars: 1, coins: 5 }, grade, 'visual', storage);
}
