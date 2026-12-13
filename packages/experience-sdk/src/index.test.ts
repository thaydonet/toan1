import { describe, expect, it } from 'vitest';
import {
  EXPERIENCE_SCHEMA_VERSION,
  ExperienceRegistryError,
  buildExperienceSeo,
  createExperienceRegistry,
  getExperiencePath,
  validateExperienceManifest,
  type ExperienceManifest,
} from './index.js';

function makeValidManifest(overrides: Partial<ExperienceManifest> = {}): ExperienceManifest {
  return {
    id: 'harmonic-wave-fixture',
    slug: 'harmonic-wave-fixture',
    title: 'Harmonic Wave Fixture',
    summary: 'Fixture kiểm chứng trải nghiệm Explore.',
    type: 'explore',
    level: 'school',
    topics: ['trigonometry', 'wave'],
    estimatedMinutes: 3,
    component: 'harmonic-wave-fixture',
    engine: ['svg'],
    thumbnail: '/images/harmonic-wave.svg',
    featured: true,
    status: 'published',
    schemaVersion: EXPERIENCE_SCHEMA_VERSION,
    seo: {
      title: 'Harmonic Wave Fixture | TOAN1.COM',
      description: 'Khám phá sóng điều hòa trên mặt phẳng tọa độ.',
      keywords: ['hàm sin', 'sóng'],
    },
    instructions: 'Kéo thanh trượt để thay đổi biên độ và tần số.',
    accessibleDescription: 'Đồ thị hàm số sin với thanh trượt điều khiển tham số.',
    requirements: ['svg'],
    ...overrides,
  };
}

describe('@toan1/experience-sdk', () => {
  it('validates a well-formed ExperienceManifest', () => {
    const result = validateExperienceManifest(makeValidManifest());
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.id).toBe('harmonic-wave-fixture');
      expect(result.data.schemaVersion).toBe(1);
    }
  });

  it('accepts and validates optional discovery links', () => {
    const result = validateExperienceManifest(
      makeValidManifest({
        grades: [1, 5],
        previewSvg: '<svg />',
        relatedLessonSlugs: ['lesson-one'],
        relatedVideoIds: ['video-one'],
        relatedGameIds: ['game-one'],
      }),
    );
    expect(result.ok).toBe(true);
  });

  it('rejects discovery grades outside 1-12', () => {
    const result = validateExperienceManifest(makeValidManifest({ grades: [0, 13] }));
    expect(result.ok).toBe(false);
  });
  it('rejects invalid manifest fields clearly', () => {
    const result = validateExperienceManifest({
      id: 'Invalid ID!',
      slug: '',
      title: '',
      summary: 'ok',
      type: 'unknown-type',
      level: 'school',
      topics: [],
      component: '',
      engine: [],
      thumbnail: '',
      status: 'published',
      schemaVersion: 99,
      seo: { title: '', description: '' },
      instructions: '',
      accessibleDescription: '',
      requirements: ['flash'],
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.length).toBeGreaterThanOrEqual(8);
    }
  });

  it('maps all five experience types to canonical routes and builds JSON-LD SEO', () => {
    expect(getExperiencePath('explore', 'a')).toBe('/kham-pha/a/');
    expect(getExperiencePath('game', 'b')).toBe('/games/b/');
    expect(getExperiencePath('studio', 'c')).toBe('/kham-pha/c/');
    expect(getExperiencePath('solver', 'd')).toBe('/giai-toan/d/');
    expect(getExperiencePath('lesson', 'e')).toBe('/hoc-toan/e/');

    const seo = buildExperienceSeo(makeValidManifest(), 'https://toan1.com');
    expect(seo.canonicalPath).toBe('/kham-pha/harmonic-wave-fixture/');
    expect(seo.canonicalUrl).toBe('https://toan1.com/kham-pha/harmonic-wave-fixture/');
    expect(seo.jsonLd['@type']).toBe('LearningResource');
    expect(seo.jsonLd.isAccessibleForFree).toBe(true);
  });

  it('enforces unique id and unique slug in createExperienceRegistry', () => {
    const first = makeValidManifest();
    const dupId = makeValidManifest({ slug: 'another-slug' });
    expect(() => createExperienceRegistry([first, dupId])).toThrow(ExperienceRegistryError);

    const dupSlug = makeValidManifest({ id: 'another-id' });
    expect(() => createExperienceRegistry([first, dupSlug])).toThrow(ExperienceRegistryError);
  });

  it('filters registry items and excludes drafts from getStaticRoutes by default', () => {
    const registry = createExperienceRegistry([
      makeValidManifest(),
      makeValidManifest({
        id: 'number-balance-fixture',
        slug: 'number-balance-fixture',
        type: 'game',
        level: 'beginner',
        topics: ['algebra'],
        featured: false,
      }),
      makeValidManifest({
        id: 'draft-lesson',
        slug: 'draft-lesson',
        type: 'lesson',
        status: 'draft',
      }),
    ]);

    expect(registry.size).toBe(3);
    expect(registry.list({ status: 'published' })).toHaveLength(2);
    expect(registry.list({ type: 'game' })).toHaveLength(1);
    expect(registry.getByRoute('game', 'number-balance-fixture')?.id).toBe(
      'number-balance-fixture',
    );
    expect(registry.getByRoute('explore', 'number-balance-fixture')).toBeUndefined();

    expect(registry.getStaticRoutes()).toHaveLength(2);
    expect(registry.getStaticRoutes('lesson')).toHaveLength(0);
    expect(registry.getStaticRoutes('lesson', true)).toHaveLength(1);
  });
});
