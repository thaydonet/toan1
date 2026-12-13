export const EXPERIENCE_SCHEMA_VERSION = 1 as const;

export const EXPERIENCE_TYPES = ['explore', 'game', 'studio', 'solver', 'lesson'] as const;
export type ExperienceType = (typeof EXPERIENCE_TYPES)[number];

export const EXPERIENCE_LEVELS = ['beginner', 'school', 'advanced'] as const;
export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number];

export const EXPERIENCE_STATUSES = ['draft', 'published'] as const;
export type ExperienceStatus = (typeof EXPERIENCE_STATUSES)[number];

export const EXPERIENCE_REQUIREMENTS = ['svg', 'canvas2d', 'webgl'] as const;
export type ExperienceRequirement = (typeof EXPERIENCE_REQUIREMENTS)[number];

export interface ExperienceSeoMeta {
  title: string;
  description: string;
  keywords?: readonly string[];
}

export interface ExperienceManifest {
  id: string;
  slug: string;
  title: string;
  summary: string;
  type: ExperienceType;
  level: ExperienceLevel;
  topics: readonly string[];
  estimatedMinutes?: number;
  component: string;
  engine: readonly string[];
  thumbnail: string;
  featured?: boolean;
  status: ExperienceStatus;
  schemaVersion: typeof EXPERIENCE_SCHEMA_VERSION;
  seo: ExperienceSeoMeta;
  instructions: string;
  accessibleDescription: string;
  requirements?: readonly ExperienceRequirement[];
  /** Optional links used by the grade-specific discovery catalogue. */
  grades?: readonly number[];
  previewSvg?: string;
  relatedLessonSlugs?: readonly string[];
  relatedVideoIds?: readonly string[];
  relatedGameIds?: readonly string[];
}

export type ManifestValidationResult =
  { ok: true; data: ExperienceManifest } | { ok: false; errors: string[] };

const KEBAB_CASE_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isStringArray(value: unknown, minLength = 1): value is string[] {
  return (
    Array.isArray(value) &&
    value.length >= minLength &&
    value.every((item) => isNonEmptyString(item))
  );
}

function isOneOf<T extends string>(value: unknown, allowed: readonly T[]): value is T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value);
}

/**
 * Validates an untrusted object against the ExperienceManifest v1 contract.
 */
export function validateExperienceManifest(input: unknown): ManifestValidationResult {
  if (!isPlainObject(input)) {
    return { ok: false, errors: ['Manifest must be a plain object.'] };
  }

  const errors: string[] = [];

  if (!isNonEmptyString(input.id) || !KEBAB_CASE_RE.test(input.id)) {
    errors.push('Field "id" must be a non-empty kebab-case string.');
  }

  if (!isNonEmptyString(input.slug) || !KEBAB_CASE_RE.test(input.slug)) {
    errors.push('Field "slug" must be a non-empty kebab-case string.');
  }

  if (!isNonEmptyString(input.title)) {
    errors.push('Field "title" must be a non-empty string.');
  }

  if (!isNonEmptyString(input.summary)) {
    errors.push('Field "summary" must be a non-empty string.');
  }

  if (!isOneOf(input.type, EXPERIENCE_TYPES)) {
    errors.push(`Field "type" must be one of: ${EXPERIENCE_TYPES.join(', ')}.`);
  }

  if (!isOneOf(input.level, EXPERIENCE_LEVELS)) {
    errors.push(`Field "level" must be one of: ${EXPERIENCE_LEVELS.join(', ')}.`);
  }

  if (!isStringArray(input.topics, 1)) {
    errors.push('Field "topics" must be a non-empty array of strings.');
  }

  if (
    input.estimatedMinutes !== undefined &&
    (typeof input.estimatedMinutes !== 'number' ||
      !Number.isFinite(input.estimatedMinutes) ||
      input.estimatedMinutes <= 0)
  ) {
    errors.push('Field "estimatedMinutes" must be a positive finite number when provided.');
  }

  if (!isNonEmptyString(input.component)) {
    errors.push('Field "component" must be a non-empty component key string.');
  }

  if (!isStringArray(input.engine, 1)) {
    errors.push('Field "engine" must be a non-empty array of engine identifiers.');
  }

  if (!isNonEmptyString(input.thumbnail)) {
    errors.push('Field "thumbnail" must be a non-empty string.');
  }

  if (input.featured !== undefined && typeof input.featured !== 'boolean') {
    errors.push('Field "featured" must be a boolean when provided.');
  }

  if (!isOneOf(input.status, EXPERIENCE_STATUSES)) {
    errors.push(`Field "status" must be one of: ${EXPERIENCE_STATUSES.join(', ')}.`);
  }

  if (input.schemaVersion !== EXPERIENCE_SCHEMA_VERSION) {
    errors.push(`Field "schemaVersion" must equal ${EXPERIENCE_SCHEMA_VERSION}.`);
  }

  if (!isPlainObject(input.seo)) {
    errors.push('Field "seo" must be an object with title and description.');
  } else {
    if (!isNonEmptyString(input.seo.title)) {
      errors.push('Field "seo.title" must be a non-empty string.');
    }
    if (!isNonEmptyString(input.seo.description)) {
      errors.push('Field "seo.description" must be a non-empty string.');
    }
    if (input.seo.keywords !== undefined && !isStringArray(input.seo.keywords, 0)) {
      errors.push('Field "seo.keywords" must be an array of non-empty strings when provided.');
    }
  }

  if (!isNonEmptyString(input.instructions)) {
    errors.push('Field "instructions" must be a non-empty string.');
  }

  if (!isNonEmptyString(input.accessibleDescription)) {
    errors.push('Field "accessibleDescription" must be a non-empty string.');
  }

  if (input.requirements !== undefined) {
    if (
      !Array.isArray(input.requirements) ||
      !input.requirements.every((req) => isOneOf(req, EXPERIENCE_REQUIREMENTS))
    ) {
      errors.push(`Field "requirements" must contain only: ${EXPERIENCE_REQUIREMENTS.join(', ')}.`);
    }
  }

  if (
    input.grades !== undefined &&
    (!Array.isArray(input.grades) ||
      !input.grades.every((grade) => Number.isInteger(grade) && grade >= 1 && grade <= 12))
  ) {
    errors.push('Field "grades" must contain integer grades from 1 to 12 when provided.');
  }
  for (const field of ['relatedLessonSlugs', 'relatedVideoIds', 'relatedGameIds'] as const) {
    if (input[field] !== undefined && !isStringArray(input[field], 0)) {
      errors.push(`Field "${field}" must be an array of non-empty strings when provided.`);
    }
  }
  if (input.previewSvg !== undefined && typeof input.previewSvg !== 'string') {
    errors.push('Field "previewSvg" must be a string when provided.');
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return { ok: true, data: input as unknown as ExperienceManifest };
}
