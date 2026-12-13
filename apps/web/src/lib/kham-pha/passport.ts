import { awardGameReward } from '../games/rewards';

export const DISCOVERY_PROGRESS_KEY = 'toan1:kham-pha-progress:v1';
export interface DiscoveryProgress {
  completed: string[];
  visualHotspots: Record<string, string[]>;
  badges: string[];
}

const empty = (): DiscoveryProgress => ({ completed: [], visualHotspots: {}, badges: [] });

function getSafeStorage(storage?: Storage): Storage | null {
  if (storage) return storage;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readDiscoveryProgress(storage?: Storage): DiscoveryProgress {
  const store = getSafeStorage(storage);
  if (!store) return empty();
  try {
    const value = JSON.parse(store.getItem(DISCOVERY_PROGRESS_KEY) ?? 'null') as Partial<DiscoveryProgress> | null;
    return value && Array.isArray(value.completed)
      ? {
          completed: value.completed.filter((id): id is string => typeof id === 'string'),
          visualHotspots: value.visualHotspots ?? {},
          badges: value.badges?.filter((id): id is string => typeof id === 'string') ?? [],
        }
      : empty();
  } catch {
    return empty();
  }
}

function save(progress: DiscoveryProgress, storage?: Storage): void {
  const store = getSafeStorage(storage);
  if (!store) return;
  try {
    store.setItem(DISCOVERY_PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota and privacy-mode failures.
  }
}

export function completeDiscovery(
  id: string,
  reward: { stars: number; coins: number },
  storage?: Storage,
): DiscoveryProgress {
  const progress = readDiscoveryProgress(storage);
  if (!progress.completed.includes(id)) {
    progress.completed.push(id);
    save(progress, storage);
    awardGameReward(
      {
        category: 'edu',
        gameId: `discovery:${id}`,
        points: reward.stars * 10,
        coins: reward.coins,
        stars: reward.stars,
      },
      storage,
    );
  }
  return progress;
}

export function markHotspot(
  itemId: string,
  hotspotId: string,
  total: number,
  storage?: Storage,
): DiscoveryProgress {
  const progress = readDiscoveryProgress(storage);
  const seen = progress.visualHotspots[itemId] ?? [];
  if (!seen.includes(hotspotId)) seen.push(hotspotId);
  progress.visualHotspots[itemId] = seen;
  save(progress, storage);
  if (seen.length >= total) {
    completeDiscovery(`visual:${itemId}`, { stars: 1, coins: 5 }, storage);
  }
  return progress;
}
