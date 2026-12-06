import { getExperiencePath } from './route.js';
import {
  validateExperienceManifest,
  type ExperienceLevel,
  type ExperienceManifest,
  type ExperienceStatus,
  type ExperienceType,
} from './schema.js';

export interface ExperienceFilter {
  type?: ExperienceType;
  level?: ExperienceLevel;
  status?: ExperienceStatus;
  featured?: boolean;
  topic?: string;
}

export interface ExperienceStaticRoute {
  params: { slug: string };
  props: { manifest: ExperienceManifest; path: string };
}

export class ExperienceRegistryError extends Error {
  readonly issues: readonly string[];

  constructor(message: string, issues: readonly string[] = []) {
    super(message);
    this.name = 'ExperienceRegistryError';
    this.issues = issues;
  }
}

export interface ExperienceRegistry {
  readonly size: number;
  list(filter?: ExperienceFilter): readonly ExperienceManifest[];
  getById(id: string): ExperienceManifest | undefined;
  getByRoute(type: ExperienceType, slug: string): ExperienceManifest | undefined;
  getStaticRoutes(type?: ExperienceType, includeDrafts?: boolean): ExperienceStaticRoute[];
}

/**
 * Validates and indexes all experience manifests while enforcing unique IDs and slugs.
 */
export function createExperienceRegistry(rawManifests: readonly unknown[]): ExperienceRegistry {
  const validated: ExperienceManifest[] = [];
  const byId = new Map<string, ExperienceManifest>();
  const bySlug = new Map<string, ExperienceManifest>();

  for (let index = 0; index < rawManifests.length; index += 1) {
    const raw = rawManifests[index];
    const result = validateExperienceManifest(raw);
    if (!result.ok) {
      throw new ExperienceRegistryError(
        `Invalid experience manifest at index ${index}: ${result.errors.join(' ')}`,
        result.errors,
      );
    }

    const manifest = result.data;

    if (byId.has(manifest.id)) {
      throw new ExperienceRegistryError(
        `Duplicate experience id "${manifest.id}" detected in registry.`,
      );
    }

    if (bySlug.has(manifest.slug)) {
      throw new ExperienceRegistryError(
        `Duplicate experience slug "${manifest.slug}" detected in registry.`,
      );
    }

    byId.set(manifest.id, manifest);
    bySlug.set(manifest.slug, manifest);
    validated.push(manifest);
  }

  return {
    get size() {
      return validated.length;
    },

    list(filter: ExperienceFilter = {}) {
      return validated.filter((item) => {
        if (filter.type !== undefined && item.type !== filter.type) return false;
        if (filter.level !== undefined && item.level !== filter.level) return false;
        if (filter.status !== undefined && item.status !== filter.status) return false;
        if (filter.featured !== undefined && Boolean(item.featured) !== filter.featured) {
          return false;
        }
        if (filter.topic !== undefined) {
          const target = filter.topic.toLowerCase();
          if (!item.topics.some((t) => t.toLowerCase() === target)) return false;
        }
        return true;
      });
    },

    getById(id: string) {
      return byId.get(id);
    },

    getByRoute(type: ExperienceType, slug: string) {
      const candidate = bySlug.get(slug);
      if (!candidate || candidate.type !== type) return undefined;
      return candidate;
    },

    getStaticRoutes(type?: ExperienceType, includeDrafts = false) {
      return validated
        .filter((item) => {
          if (type !== undefined && item.type !== type) return false;
          if (!includeDrafts && item.status !== 'published') return false;
          return true;
        })
        .map((manifest) => ({
          params: { slug: manifest.slug },
          props: {
            manifest,
            path: getExperiencePath(manifest),
          },
        }));
    },
  };
}
