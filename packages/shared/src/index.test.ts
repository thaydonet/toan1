import { describe, expect, it } from 'vitest';
import { PILLAR_IDS, createHealthPayload } from './index.js';

describe('@toan1/shared', () => {
  it('defines the five product pillars in expected order', () => {
    expect(PILLAR_IDS).toEqual(['explore', 'play', 'create', 'solve', 'learn']);
  });

  it('creates a valid health payload with ISO timestamp', () => {
    const fixedDate = new Date('2026-12-04T08:00:00.000Z');
    const payload = createHealthPayload('toan1-api', '0.1.0', fixedDate);

    expect(payload).toEqual({
      status: 'ok',
      service: 'toan1-api',
      version: '0.1.0',
      timestamp: '2026-12-04T08:00:00.000Z',
    });
  });
});
