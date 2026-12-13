import { describe, expect, it } from 'vitest';
import {
  buildArenaChallengeUrl,
  buildArenaRedirectUrl,
  parseArenaRouteState,
} from './route-state.js';

describe('arena route state', () => {
  it('normalizes numeric grades and preserves challenge and topic links', () => {
    expect(
      parseArenaRouteState('?cap=thcs&lop=8&mode=don&challenge=abc&topic=pt-bac-nhat'),
    ).toEqual({
      grade: 'lop-8',
      level: 'thcs',
      mode: 'don',
      format: 'exam10',
      challenge: 'abc',
      topic: 'pt-bac-nhat',
    });
  });

  it('accepts a format and group mode', () => {
    expect(parseArenaRouteState('?lop=lop-5&mode=nhom&format=olympia').format).toBe('olympia');
    expect(parseArenaRouteState('?lop=5&mode=speed60').format).toBe('speed60');
  });

  it('redirects legacy /games/?tab=hoc-tap links to /dau-truong-toan/ preserving params', () => {
    expect(buildArenaRedirectUrl('?tab=hoc-tap&cap=tieu-hoc&lop=1&mode=don&challenge=xyz')).toBe(
      '/dau-truong-toan/lop-1/?cap=tieu-hoc&lop=1&mode=don&challenge=xyz',
    );

    expect(buildArenaRedirectUrl('?lop=5&mode=nhom&challenge=seed99')).toBe(
      '/dau-truong-toan/lop-5/?lop=5&mode=nhom&challenge=seed99',
    );

    expect(buildArenaRedirectUrl('?tab=hoc-tap')).toBe('/dau-truong-toan/');
    expect(buildArenaRedirectUrl('?tab=giai-tri&game=caro')).toBeNull();
    expect(buildArenaRedirectUrl('')).toBeNull();
  });

  it('builds shareable arena challenge URLs', () => {
    expect(
      buildArenaChallengeUrl('https://toan1.com', {
        grade: 'lop-4',
        format: 'olympia',
        mode: 'nhom',
        seed: 'toan4-1234',
        topic: 'phan-so',
      }),
    ).toBe(
      'https://toan1.com/dau-truong-toan/lop-4/?format=olympia&mode=nhom&seed=toan4-1234&topic=phan-so',
    );
  });
});
