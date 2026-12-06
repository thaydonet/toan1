export type PillarId = 'explore' | 'play' | 'create' | 'solve' | 'learn';

export const PILLAR_IDS: readonly PillarId[] = [
  'explore',
  'play',
  'create',
  'solve',
  'learn',
] as const;

export interface HealthPayload {
  status: 'ok';
  service: string;
  version: string;
  timestamp: string;
}

/**
 * Builds a standardized health check payload for TOAN1 services.
 */
export function createHealthPayload(
  service: string,
  version: string,
  now: Date = new Date(),
): HealthPayload {
  return {
    status: 'ok',
    service,
    version,
    timestamp: now.toISOString(),
  };
}
