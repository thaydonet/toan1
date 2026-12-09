import type { ExperienceManifest, ExperienceType } from './schema.js';

export const EXPERIENCE_ROUTE_PREFIX: Record<ExperienceType, string> = {
  explore: '/kham-pha',
  game: '/games',
  studio: '/kham-pha',
  solver: '/giai-toan',
  lesson: '/hoc-toan',
};

export interface ExperienceSeoPayload {
  title: string;
  description: string;
  canonicalPath: string;
  canonicalUrl?: string;
  ogType: 'article' | 'website';
  jsonLd: Record<string, unknown>;
}

/**
 * Builds the canonical URL path for a given experience type and slug.
 */
export function getExperiencePath(
  manifestOrType: Pick<ExperienceManifest, 'type' | 'slug'> | ExperienceType,
  slug?: string,
): string {
  const type = typeof manifestOrType === 'string' ? manifestOrType : manifestOrType.type;
  const resolvedSlug = typeof manifestOrType === 'string' ? slug : manifestOrType.slug;

  if (!resolvedSlug) {
    throw new Error('Cannot build experience path without a slug.');
  }

  return `${EXPERIENCE_ROUTE_PREFIX[type]}/${resolvedSlug}/`;
}

/**
 * Generates normalized SEO metadata and structured data for an experience page.
 */
export function buildExperienceSeo(
  manifest: ExperienceManifest,
  siteOrigin?: string,
): ExperienceSeoPayload {
  const canonicalPath = getExperiencePath(manifest);
  const normalizedOrigin = siteOrigin ? siteOrigin.replace(/\/+$/, '') : undefined;
  const canonicalUrl = normalizedOrigin ? `${normalizedOrigin}${canonicalPath}` : undefined;

  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'LearningResource',
    name: manifest.title,
    description: manifest.seo.description,
    educationalLevel: manifest.level,
    learningResourceType: manifest.type,
    isAccessibleForFree: true,
    inLanguage: 'vi',
    keywords: manifest.topics.join(', '),
  };

  if (canonicalUrl) {
    jsonLd.url = canonicalUrl;
  }

  return {
    title: manifest.seo.title,
    description: manifest.seo.description,
    canonicalPath,
    ...(canonicalUrl ? { canonicalUrl } : {}),
    ogType: manifest.type === 'lesson' ? 'article' : 'website',
    jsonLd,
  };
}
