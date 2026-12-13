import { describe, expect, it } from 'vitest';
import { gradeCatalogs } from './catalog';
import { discoveryIndex } from './discovery-index';
import { GRADE_GAME_ROUTES } from './grade-games';
import { completeDiscovery, markHotspot, readDiscoveryProgress } from './passport';

function memoryStorage(): Storage {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => void values.set(key, value),
    removeItem: (key) => void values.delete(key),
    clear: () => values.clear(),
    key: (index) => [...values.keys()][index] ?? null,
    get length() { return values.size; },
  };
}

describe('kham-pha discovery catalog', () => {
  it('contains one valid catalogue and index entry for each grade', () => {
    expect(gradeCatalogs).toHaveLength(12);
    expect(discoveryIndex.map((entry) => entry.grade)).toEqual([...Array(12)].map((_, index) => index + 1));
    expect(new Set(gradeCatalogs.flatMap((catalog) => [...catalog.visuals, ...catalog.videos, ...catalog.games].map((item) => item.id))).size).toBeGreaterThan(0);
  });

  it('provides a playable game route for every grade', () => {
    expect(GRADE_GAME_ROUTES).toHaveLength(12);
    expect(new Set(GRADE_GAME_ROUTES.map((game) => game.grade)).size).toBe(12);
    for (const game of GRADE_GAME_ROUTES) expect(game.href).toMatch(/^\/(games|play)\//);
  });

  it('awards a discovery completion only once', () => {
    const storage = memoryStorage();
    completeDiscovery('game:test', { stars: 2, coins: 20 }, storage);
    completeDiscovery('game:test', { stars: 2, coins: 20 }, storage);
    expect(readDiscoveryProgress(storage).completed).toEqual(['game:test']);
  });

  it('completes a visual after all hotspots are opened', () => {
    const storage = memoryStorage();
    markHotspot('visual:test', 'one', 2, storage);
    expect(readDiscoveryProgress(storage).completed).toEqual([]);
    markHotspot('visual:test', 'two', 2, storage);
    expect(readDiscoveryProgress(storage).completed).toEqual(['visual:visual:test']);
  });
});
