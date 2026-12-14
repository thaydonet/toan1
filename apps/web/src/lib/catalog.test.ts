import { describe, expect, it } from 'vitest';
import { PILLAR_IDS } from '@toan1/shared';
import {
  DAILY_CHALLENGES,
  DESKTOP_NAV_ITEMS,
  DISCOVERIES,
  MOBILE_TAB_ITEMS,
  PORTALS,
  getDailyChallenge,
  normalizeVietnamese,
  searchCatalog,
} from './catalog.js';

describe('catalog', () => {
  it('maps all 5 pillars from @toan1/shared with valid routes', () => {
    expect(PORTALS.map((p) => p.id)).toEqual([...PILLAR_IDS]);
    for (const portal of PORTALS) {
      expect(portal.href.startsWith('/')).toBe(true);
      expect(portal.href.endsWith('/')).toBe(true);
    }

    const toolsPortal = PORTALS.find((p) => p.id === 'create');
    expect(toolsPortal?.label).toBe('Công cụ');
    expect(toolsPortal?.href).toBe('/cong-cu/');

    const desktopTools = DESKTOP_NAV_ITEMS.find((i) => i.id === 'tools');
    expect(desktopTools?.href).toBe('/cong-cu/');
    const mobileTools = MOBILE_TAB_ITEMS.find((i) => i.id === 'tools');
    expect(mobileTools?.href).toBe('/cong-cu/');

    const learnPortal = PORTALS.find((p) => p.id === 'learn');
    expect(learnPortal?.label).toBe('Học Toán');
    expect(learnPortal?.href).toBe('/hoc-toan/');

    const playPortal = PORTALS.find((p) => p.id === 'play');
    expect(playPortal?.href).toBe('/games/');
    expect(DESKTOP_NAV_ITEMS.find((i) => i.id === 'play')?.href).toBe('/games/');
    expect(MOBILE_TAB_ITEMS.find((i) => i.id === 'play')?.href).toBe('/games/');

    expect(DESKTOP_NAV_ITEMS).toHaveLength(7);
    expect(DESKTOP_NAV_ITEMS).toContainEqual({
      id: 'learn',
      label: 'Học Toán',
      href: '/hoc-toan/',
      icon: '📚',
    });
    expect(DESKTOP_NAV_ITEMS).toContainEqual({
      id: 'community',
      label: 'Thảo luận',
      href: '/thao-luan/',
      icon: '💬',
    });
    expect(MOBILE_TAB_ITEMS).toHaveLength(5);
  });

  it('has valid daily challenges and deterministic date selection', () => {
    expect(DAILY_CHALLENGES.length).toBeGreaterThanOrEqual(5);
    for (const item of DAILY_CHALLENGES) {
      expect(item.options.length).toBeGreaterThanOrEqual(2);
      expect(item.correctIndex).toBeGreaterThanOrEqual(0);
      expect(item.correctIndex).toBeLessThan(item.options.length);
    }

    const d1 = new Date('2026-12-04T10:00:00Z');
    const d2 = new Date('2026-12-04T23:59:00Z');
    expect(getDailyChallenge(d1).id).toBe(getDailyChallenge(d2).id);
  });

  it('normalizes Vietnamese diacritics and searches discoveries & portals', () => {
    expect(normalizeVietnamese('Đạo hàm & Đồ thị')).toBe('dao ham & do thi');

    const byAscii = searchCatalog('dao ham');
    expect(byAscii.some((m) => m.id === 'tangent-derivative')).toBe(true);

    const byPortal = searchCatalog('Explore');
    expect(byPortal.some((m) => m.id === 'portal-explore')).toBe(true);

    const byThiToan = searchCatalog('thi toan');
    expect(byThiToan.some((m) => m.id === 'thi-toan')).toBe(true);

    const byHocToan = searchCatalog('hoc toan');
    expect(byHocToan.some((m) => m.id === 'hoc-toan')).toBe(true);

    const byChess = searchCatalog('co vua');
    expect(byChess.some((m) => m.id === 'co-vua')).toBe(true);

    const bySudoku = searchCatalog('sudoku');
    expect(bySudoku.some((m) => m.id === 'sudoku')).toBe(true);

    const allDefault = searchCatalog('');
    expect(allDefault.length).toBe(DISCOVERIES.length);
  });
});
