import type { PillarId } from '@toan1/shared';

export interface AttemptPayloadInput {
  selectedIndex: number;
  anonymousSessionId?: string;
  durationMs?: number;
}

export interface FeedbackPayloadInput {
  experienceId?: string;
  category: 'bug' | 'suggestion' | 'content' | 'other';
  message: string;
  contact?: string;
}

export interface ProjectPayloadInput {
  title: string;
  projectType: 'graph-studio' | 'geometry-studio';
  config: Record<string, unknown>;
  visibility: 'private' | 'unlisted' | 'public';
  schemaVersion: number;
  anonymousSessionId?: string;
}

export type ValidationResult<T> = { ok: true; data: T } | { ok: false; errors: string[] };

const FEEDBACK_CATEGORIES = ['bug', 'suggestion', 'content', 'other'] as const;
const PROJECT_TYPES = ['graph-studio', 'geometry-studio'] as const;
const VISIBILITIES = ['private', 'unlisted', 'public'] as const;
const PILLARS: readonly PillarId[] = ['explore', 'play', 'create', 'solve', 'learn'];
const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,64}$/;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isValidExperienceTypeFilter(
  value: string | null,
): value is 'explore' | 'game' | 'studio' | 'solver' | 'lesson' | PillarId {
  if (!value) return false;
  return (
    ['explore', 'game', 'studio', 'solver', 'lesson'].includes(value) ||
    PILLARS.includes(value as PillarId)
  );
}

export function validateAttemptPayload(input: unknown): ValidationResult<AttemptPayloadInput> {
  if (!isPlainObject(input)) {
    return { ok: false, errors: ['Body must be a JSON object.'] };
  }

  const errors: string[] = [];

  if (
    typeof input.selectedIndex !== 'number' ||
    !Number.isInteger(input.selectedIndex) ||
    input.selectedIndex < 0 ||
    input.selectedIndex > 10
  ) {
    errors.push('Field "selectedIndex" must be an integer between 0 and 10.');
  }

  if (
    input.anonymousSessionId !== undefined &&
    (typeof input.anonymousSessionId !== 'string' || !SAFE_ID_RE.test(input.anonymousSessionId))
  ) {
    errors.push('Field "anonymousSessionId" must be 1-64 safe alphanumeric/dash/underscore chars.');
  }

  if (
    input.durationMs !== undefined &&
    (typeof input.durationMs !== 'number' ||
      !Number.isInteger(input.durationMs) ||
      input.durationMs < 0 ||
      input.durationMs > 86_400_000)
  ) {
    errors.push('Field "durationMs" must be a non-negative integer.');
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    data: {
      selectedIndex: input.selectedIndex as number,
      ...(typeof input.anonymousSessionId === 'string'
        ? { anonymousSessionId: input.anonymousSessionId }
        : {}),
      ...(typeof input.durationMs === 'number' ? { durationMs: input.durationMs } : {}),
    },
  };
}

export function validateFeedbackPayload(input: unknown): ValidationResult<FeedbackPayloadInput> {
  if (!isPlainObject(input)) {
    return { ok: false, errors: ['Body must be a JSON object.'] };
  }

  const errors: string[] = [];

  if (
    typeof input.category !== 'string' ||
    !(FEEDBACK_CATEGORIES as readonly string[]).includes(input.category)
  ) {
    errors.push(`Field "category" must be one of: ${FEEDBACK_CATEGORIES.join(', ')}.`);
  }

  if (
    typeof input.message !== 'string' ||
    input.message.trim().length < 3 ||
    input.message.trim().length > 1000
  ) {
    errors.push('Field "message" must be between 3 and 1000 characters.');
  }

  if (
    input.experienceId !== undefined &&
    (typeof input.experienceId !== 'string' || !SAFE_ID_RE.test(input.experienceId))
  ) {
    errors.push('Field "experienceId" must be a valid experience ID.');
  }

  if (
    input.contact !== undefined &&
    (typeof input.contact !== 'string' || input.contact.trim().length > 120)
  ) {
    errors.push('Field "contact" must be at most 120 characters.');
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    data: {
      category: input.category as FeedbackPayloadInput['category'],
      message: (input.message as string).trim(),
      ...(typeof input.experienceId === 'string' ? { experienceId: input.experienceId } : {}),
      ...(typeof input.contact === 'string' && input.contact.trim()
        ? { contact: input.contact.trim() }
        : {}),
    },
  };
}

export function validateProjectPayload(input: unknown): ValidationResult<ProjectPayloadInput> {
  if (!isPlainObject(input)) {
    return { ok: false, errors: ['Body must be a JSON object.'] };
  }

  const errors: string[] = [];

  if (
    typeof input.title !== 'string' ||
    input.title.trim().length < 1 ||
    input.title.trim().length > 120
  ) {
    errors.push('Field "title" must be between 1 and 120 characters.');
  }

  if (
    typeof input.projectType !== 'string' ||
    !(PROJECT_TYPES as readonly string[]).includes(input.projectType)
  ) {
    errors.push(`Field "projectType" must be one of: ${PROJECT_TYPES.join(', ')}.`);
  }

  if (!isPlainObject(input.config)) {
    errors.push('Field "config" must be a JSON object.');
  }

  const visibility = input.visibility ?? 'unlisted';
  if (typeof visibility !== 'string' || !(VISIBILITIES as readonly string[]).includes(visibility)) {
    errors.push(`Field "visibility" must be one of: ${VISIBILITIES.join(', ')}.`);
  }

  const schemaVersion = input.schemaVersion ?? 1;
  if (schemaVersion !== 1) {
    errors.push('Field "schemaVersion" must equal 1.');
  }

  if (
    input.anonymousSessionId !== undefined &&
    (typeof input.anonymousSessionId !== 'string' || !SAFE_ID_RE.test(input.anonymousSessionId))
  ) {
    errors.push('Field "anonymousSessionId" must be 1-64 safe chars.');
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    data: {
      title: (input.title as string).trim(),
      projectType: input.projectType as ProjectPayloadInput['projectType'],
      config: input.config as Record<string, unknown>,
      visibility: visibility as ProjectPayloadInput['visibility'],
      schemaVersion: 1,
      ...(typeof input.anonymousSessionId === 'string'
        ? { anonymousSessionId: input.anonymousSessionId }
        : {}),
    },
  };
}
