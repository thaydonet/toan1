import { describe, expect, it } from 'vitest';
import {
  AUTHOR_TONE_KEYS,
  CARD_THEME_KEYS,
  getAuthorToneKey,
  getCardThemeKey,
  getGradeToneKey,
} from './exam-card-theme.js';

describe('exam-card-theme', () => {
  it('maps grades 1-12 and non-numeric grades to expected grade tone keys', () => {
    expect(getGradeToneKey('Lớp 1')).toBe('g1');
    expect(getGradeToneKey('Lớp 12')).toBe('g12');
    expect(getGradeToneKey('Toán 7')).toBe('g7');
    expect(getGradeToneKey('Tổng hợp')).toBe('other');
  });

  it('returns deterministic author tones independent of casing and whitespace', () => {
    const toneA = getAuthorToneKey('  Thầy Nguyễn Văn A ');
    const toneB = getAuthorToneKey('thầy nguyễn văn a');
    expect(toneA).toBe(toneB);
    expect(AUTHOR_TONE_KEYS).toContain(toneA);

    const distinctTones = new Set([
      getAuthorToneKey('Cô Lan'),
      getAuthorToneKey('Thầy Minh'),
      getAuthorToneKey('Admin Toán 1'),
      getAuthorToneKey('Cô Hương'),
      getAuthorToneKey('Thầy Tuấn'),
      getAuthorToneKey('Ban Chuyên Môn'),
    ]);
    expect(distinctTones.size).toBeGreaterThan(1);
  });

  it('cycles through all 8 card theme keys cleanly', () => {
    const seen = new Set(CARD_THEME_KEYS.map((_, index) => getCardThemeKey(index)));
    expect(seen.size).toBe(CARD_THEME_KEYS.length);
    expect(getCardThemeKey(CARD_THEME_KEYS.length)).toBe(CARD_THEME_KEYS[0]);
    expect(getCardThemeKey(-3)).toBe(CARD_THEME_KEYS[3]);
  });
});
