export const CARD_THEME_KEYS = [
  'emerald',
  'sky',
  'amber',
  'violet',
  'rose',
  'teal',
  'indigo',
  'orange',
] as const;

export type CardThemeKey = (typeof CARD_THEME_KEYS)[number];

export const AUTHOR_TONE_KEYS = [
  'blue',
  'emerald',
  'purple',
  'orange',
  'rose',
  'teal',
  'indigo',
  'amber',
] as const;

export type AuthorToneKey = (typeof AUTHOR_TONE_KEYS)[number];

export const GRADE_TONE_KEYS = [
  'g1',
  'g2',
  'g3',
  'g4',
  'g5',
  'g6',
  'g7',
  'g8',
  'g9',
  'g10',
  'g11',
  'g12',
  'other',
] as const;

export type GradeToneKey = (typeof GRADE_TONE_KEYS)[number];

function hashString(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function getCardThemeKey(index: number): CardThemeKey {
  const safeIndex = Number.isFinite(index) ? Math.abs(Math.trunc(index)) : 0;
  return CARD_THEME_KEYS[safeIndex % CARD_THEME_KEYS.length]!;
}

export function getGradeToneKey(grade: string): GradeToneKey {
  const match = grade.match(/\b(1[0-2]|[1-9])\b/);
  if (match && match[1]) {
    return `g${match[1]}` as GradeToneKey;
  }
  return 'other';
}

export function getAuthorToneKey(authorName?: string | null): AuthorToneKey {
  const normalized = authorName?.trim().toLocaleLowerCase('vi') || 'toan1';
  return AUTHOR_TONE_KEYS[hashString(normalized) % AUTHOR_TONE_KEYS.length]!;
}
