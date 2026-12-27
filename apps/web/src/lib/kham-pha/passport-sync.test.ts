import { describe, expect, it } from 'vitest';
import { extractYoutubeId } from './media-overrides';
import type { DiscoveryProgress } from './passport';
import { discoveryProgressToSyncedEvents, mergeRemoteDiscoveryEvents } from './passport-sync';

describe('kham-pha passport cloud sync & media helpers', () => {
  it('converts local DiscoveryProgress into valid SyncedLearningEvents', () => {
    const progress: DiscoveryProgress = {
      completed: ['visual:g1-vis-1', 'video:g8-vid-2', 'selfquiz:g4-vis-1'],
      visualHotspots: { 'g1-vis-1': ['h1', 'h2'] },
      gradeFormats: { '5': ['visual', 'video', 'lab'] },
      badges: [],
    };
    const events = discoveryProgressToSyncedEvents(progress);
    expect(events.length).toBeGreaterThanOrEqual(6);
    for (const ev of events) {
      expect(ev.id).toMatch(/^[a-zA-Z0-9._:-]+$/);
      expect(ev.id.length).toBeLessThanOrEqual(128);
      expect(ev.grade).toBeGreaterThanOrEqual(1);
      expect(ev.grade).toBeLessThanOrEqual(12);
      expect(ev.target.startsWith('kham-pha:')).toBe(true);
      expect(ev.kind).toBe('practice');
    }
  });

  it('merges remote discovery events without clobbering local hotspots and unlocks badges', () => {
    const local: DiscoveryProgress = {
      completed: ['visual:g5-vis-1'],
      visualHotspots: { 'g5-vis-1': ['p1'] },
      gradeFormats: { '5': ['visual', 'video', 'lab'] },
      badges: [],
    };
    const merged = mergeRemoteDiscoveryEvents(local, [
      {
        id: 'kp:g5:game:g5-decimal',
        grade: 5,
        target: 'kham-pha:game:g5-decimal',
        kind: 'practice',
        scorePct: 100,
        createdAt: '2026-12-27T00:00:00Z',
      },
      {
        id: 'ignore-lesson',
        grade: 5,
        target: 'lop-5-bai-1',
        kind: 'read',
        scorePct: null,
        createdAt: '2026-12-27T00:00:00Z',
      },
    ]);

    expect(merged.visualHotspots['g5-vis-1']).toEqual(['p1']);
    expect(merged.completed).toContain('visual:g5-vis-1');
    expect(merged.completed).toContain('game:g5-decimal');
    expect(merged.gradeFormats['5']).toEqual(['visual', 'video', 'lab', 'game']);
    expect(merged.badges).toContain('kham-pha-lop-5');
  });

  it('extracts YouTube video IDs from common URL formats', () => {
    expect(extractYoutubeId('dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(extractYoutubeId('https://youtu.be/dQw4w9WgXcQ?t=12')).toBe('dQw4w9WgXcQ');
    expect(extractYoutubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=abc')).toBe(
      'dQw4w9WgXcQ',
    );
    expect(extractYoutubeId('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ')).toBe(
      'dQw4w9WgXcQ',
    );
    expect(extractYoutubeId('https://www.youtube.com/shorts/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
  });
});
