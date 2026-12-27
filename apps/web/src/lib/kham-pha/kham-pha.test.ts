import { describe, expect, it } from 'vitest';
import { SUPPORTED_VISUAL_PRESETS } from '../../components/kham-pha/visual-presets';
import { experienceRegistry } from '../../experiences/registry';
import { readGamesRewards } from '../games/rewards';
import { learningCatalogs } from '../hoc-toan/service';
import { gradeCatalogs } from './catalog';
import { discoveryIndex } from './discovery-index';
import { GRADE_GAME_ROUTES } from './grade-games';
import { GRADE_MANIPULATIVES } from './manipulatives';
import {
  completeDiscovery,
  completeDiscoveryFormat,
  getGradeFormatStatus,
  markHotspot,
  markSelfQuizCompleted,
  readDiscoveryProgress,
  readLastVisitedGrade,
  writeLastVisitedGrade,
} from './passport';

function memoryStorage(): Storage {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => void values.set(key, value),
    removeItem: (key) => void values.delete(key),
    clear: () => values.clear(),
    key: (index) => [...values.keys()][index] ?? null,
    get length() {
      return values.size;
    },
  };
}

describe('kham-pha discovery catalog', () => {
  it('contains valid catalogues for all 12 grades matching targets and discoveryIndex', () => {
    expect(gradeCatalogs).toHaveLength(12);
    expect(discoveryIndex.map((entry) => entry.grade)).toEqual(
      [...Array(12)].map((_, index) => index + 1),
    );

    const allVisuals = gradeCatalogs.flatMap((c) => c.visuals);
    const allVideos = gradeCatalogs.flatMap((c) => c.videos);
    const allGames = gradeCatalogs.flatMap((c) => c.games);

    expect(allVisuals.length).toBeGreaterThanOrEqual(72);
    expect(allVideos.length).toBeGreaterThanOrEqual(60);
    expect(allGames.length).toBeGreaterThanOrEqual(36);

    const uniqueIds = new Set([...allVisuals, ...allVideos, ...allGames].map((item) => item.id));
    expect(uniqueIds.size).toBe(allVisuals.length + allVideos.length + allGames.length);

    expect(new Set(allVisuals.map((v) => v.slug)).size).toBe(allVisuals.length);
    expect(new Set(allVideos.map((v) => v.slug)).size).toBe(allVideos.length);

    for (const catalog of gradeCatalogs) {
      const idxEntry = discoveryIndex.find((e) => e.grade === catalog.grade);
      expect(idxEntry).toBeDefined();
      expect(idxEntry?.counts.visual).toBe(catalog.visuals.length);
      expect(idxEntry?.counts.video).toBe(catalog.videos.length);
      expect(idxEntry?.counts.lab).toBe(catalog.labIds.length);
      expect(idxEntry?.counts.game).toBe(catalog.games.length);

      for (const labId of catalog.labIds) {
        const exp = experienceRegistry.getById(labId);
        expect(exp).toBeDefined();
        expect(exp?.status).toBe('published');
        expect(catalog.labChapters?.[labId]).toBeTruthy();
        expect(catalog.chapters).toContain(catalog.labChapters?.[labId]);
      }

      const presetSet = new Set<string>(SUPPORTED_VISUAL_PRESETS);
      for (const v of catalog.visuals) {
        if (v.svgPreset) {
          expect(presetSet.has(v.svgPreset)).toBe(true);
        }
        for (const h of v.hotspots) {
          expect(h.xPct).toBeGreaterThanOrEqual(0);
          expect(h.xPct).toBeLessThanOrEqual(100);
          expect(h.yPct).toBeGreaterThanOrEqual(0);
          expect(h.yPct).toBeLessThanOrEqual(100);
        }
      }

      for (const vid of catalog.videos) {
        expect(vid.sourceId).not.toBe('demo');
        expect(vid.chapters.length).toBeGreaterThanOrEqual(2);
        for (const q of vid.checkpoints) {
          expect(q.correct).toBeGreaterThanOrEqual(0);
          expect(q.correct).toBeLessThan(q.options.length);
        }
      }

      if (catalog.grade <= 5) {
        const primary = learningCatalogs.find((l) => l.grade === catalog.grade);
        const lessonSlugs = new Set(
          primary?.chapters.flatMap((ch) => ch.lessons.map((l) => l.slug)) ?? [],
        );
        for (const v of catalog.visuals) {
          expect(v.relatedLessonSlug).toBeTruthy();
          expect(lessonSlugs.has(v.relatedLessonSlug!)).toBe(true);
        }
        for (const vid of catalog.videos) {
          expect(vid.relatedLessonSlug).toBeTruthy();
          expect(lessonSlugs.has(vid.relatedLessonSlug!)).toBe(true);
        }
      }
    }
  });

  it('provides at least 36 playable game routes across all 12 grades and primary manipulatives', () => {
    expect(GRADE_GAME_ROUTES.length).toBeGreaterThanOrEqual(36);
    expect(new Set(GRADE_GAME_ROUTES.map((game) => game.grade)).size).toBe(12);
    const hrefs = GRADE_GAME_ROUTES.map((game) => game.href);
    for (const href of hrefs) {
      expect(href).toMatch(/^\/(games|play|dau-truong-toan|kham-pha\/tro-choi)\//);
    }
    expect(hrefs).toContain('/games/math-match/');
    expect(hrefs).toContain('/games/number-match/');
    expect(hrefs).toContain('/games/ran-san-moi/');
    expect(hrefs).toContain('/kham-pha/tro-choi/ban-cung-goc-do/');
    expect(hrefs).toContain('/kham-pha/tro-choi/cat-banh-phan-so/');
    expect(hrefs).toContain('/kham-pha/tro-choi/lai-tau-toa-do/');
    expect(hrefs).toContain('/kham-pha/tro-choi/ban-bong-parabol/');
    expect(hrefs).toContain('/kham-pha/tro-choi/chien-thuat-vector/');
    expect(hrefs).toContain('/kham-pha/tro-choi/san-tiep-tuyen/');
    expect(GRADE_MANIPULATIVES.length).toBeGreaterThanOrEqual(12);
  });

  it('awards a discovery completion only once and avoids double-prefixing hotspots', () => {
    const storage = memoryStorage();
    completeDiscovery('game:test', { stars: 2, coins: 20 }, storage);
    completeDiscovery('game:test', { stars: 2, coins: 20 }, storage);
    expect(readDiscoveryProgress(storage).completed).toEqual(['game:test']);

    markHotspot('visual:test', 'one', 2, storage, 1);
    expect(readDiscoveryProgress(storage).completed).toEqual(['game:test']);
    markHotspot('visual:test', 'two', 2, storage, 1);
    expect(readDiscoveryProgress(storage).completed).toEqual(['game:test', 'visual:test']);
  });

  it('unlocks Explorer badge for a grade after completing all 4 formats', () => {
    const storage = memoryStorage();
    completeDiscoveryFormat(5, 'visual', 'g5-vis-1', { stars: 1, coins: 5 }, storage);
    completeDiscoveryFormat(5, 'video', 'g5-vid-1', { stars: 3, coins: 15 }, storage);
    completeDiscoveryFormat(5, 'lab', 'geometry-studio', { stars: 3, coins: 15 }, storage);
    expect(getGradeFormatStatus(readDiscoveryProgress(storage), 5)).toEqual({
      visual: true,
      video: true,
      lab: true,
      game: false,
    });
    expect(readDiscoveryProgress(storage).badges).toEqual([]);

    completeDiscoveryFormat(5, 'game', 'g5-decimal', { stars: 3, coins: 20 }, storage);
    expect(readDiscoveryProgress(storage).badges).toEqual(['kham-pha-lop-5']);
    expect(readGamesRewards(storage).unlockedBadges).toContain('kham-pha-lop-5');
  });

  it('persists last visited grade safely and awards self-quiz completion only once', () => {
    const storage = memoryStorage();
    expect(readLastVisitedGrade(storage)).toBeNull();
    writeLastVisitedGrade(8, storage);
    expect(readLastVisitedGrade(storage)).toBe(8);
    writeLastVisitedGrade(99, storage);
    expect(readLastVisitedGrade(storage)).toBe(8);

    markSelfQuizCompleted('g8-vis-1', 8, storage);
    const afterFirst = readDiscoveryProgress(storage);
    expect(afterFirst.completed).toContain('selfquiz:g8-vis-1');
    const coinsAfterFirst = readGamesRewards(storage).coins;

    markSelfQuizCompleted('g8-vis-1', 8, storage);
    expect(readGamesRewards(storage).coins).toBe(coinsAfterFirst);
  });
});
