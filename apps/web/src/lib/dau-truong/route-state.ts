import type { ArenaClassGrade } from '../math-arena.js';

export type ArenaRouteMode = 'don' | 'nhom';
export type ArenaRouteFormat = 'speed60' | 'exam10' | 'golden-bell' | 'millionaire' | 'olympia';

export interface ArenaRouteState {
  grade?: ArenaClassGrade;
  level?: 'tieu-hoc' | 'thcs' | 'thpt';
  mode: ArenaRouteMode;
  format: ArenaRouteFormat;
  challenge?: string;
  topic?: string;
}

const GRADE_RE = /^(?:lop-)?([1-9]|1[0-2])$/;
const FORMATS = new Set<ArenaRouteFormat>([
  'speed60',
  'exam10',
  'golden-bell',
  'millionaire',
  'olympia',
]);

function parseGrade(raw: string | null): ArenaClassGrade | undefined {
  if (!raw) return undefined;
  const match = GRADE_RE.exec(raw.trim().toLowerCase());
  if (!match?.[1]) return undefined;
  return `lop-${Number(match[1])}` as ArenaClassGrade;
}

function getLevel(grade: ArenaClassGrade): ArenaRouteState['level'] {
  const number = Number(grade.replace('lop-', ''));
  return number <= 5 ? 'tieu-hoc' : number <= 9 ? 'thcs' : 'thpt';
}

export function parseArenaRouteState(
  search: string | URLSearchParams,
  fallbackGrade?: ArenaClassGrade,
): ArenaRouteState {
  const params = typeof search === 'string' ? new URLSearchParams(search) : search;
  const grade = parseGrade(params.get('lop')) ?? fallbackGrade;
  const cap = params.get('cap');
  const mode = params.get('mode') === 'nhom' ? 'nhom' : 'don';
  const requestedFormat = params.get('format') ?? params.get('game');
  const format = FORMATS.has(requestedFormat as ArenaRouteFormat)
    ? (requestedFormat as ArenaRouteFormat)
    : params.get('mode') === 'speed60'
      ? 'speed60'
      : 'exam10';
  const level = grade
    ? getLevel(grade)
    : cap === 'thcs' || cap === 'thpt' || cap === 'tieu-hoc'
      ? cap
      : undefined;
  const challenge = params.get('challenge') || params.get('seed') || undefined;
  const topic = params.get('topic') || params.get('chuyen-de') || undefined;

  return {
    ...(grade ? { grade } : {}),
    ...(level ? { level } : {}),
    mode,
    format,
    ...(challenge ? { challenge } : {}),
    ...(topic ? { topic } : {}),
  };
}

export function arenaGradePath(grade: ArenaClassGrade): string {
  return `/dau-truong-toan/${grade}/`;
}

/**
 * Builds a seamless redirect URL when users visit legacy `/games/?tab=hoc-tap...` links.
 * Returns `null` for regular entertainment game URLs on `/games/`.
 */
export function buildArenaRedirectUrl(search: string | URLSearchParams): string | null {
  const params = typeof search === 'string' ? new URLSearchParams(search) : search;
  const tab = params.get('tab');
  const mode = params.get('mode');
  const lop = params.get('lop');
  const cap = params.get('cap');
  const challenge = params.get('challenge') || params.get('seed');

  const shouldRedirect =
    tab === 'hoc-tap' ||
    (tab !== 'giai-tri' &&
      Boolean(lop || cap || challenge || mode === 'don' || mode === 'nhom'));

  if (!shouldRedirect) {
    return null;
  }

  const grade = parseGrade(lop);
  const pathname = grade ? arenaGradePath(grade) : '/dau-truong-toan/';
  const nextParams = new URLSearchParams();

  for (const key of ['cap', 'lop', 'mode', 'format', 'challenge', 'seed', 'topic'] as const) {
    const val = params.get(key);
    if (val) nextParams.set(key, val);
  }

  const query = nextParams.toString();
  return query ? `${pathname}?${query}` : pathname;
}

export function buildArenaChallengeUrl(
  origin: string,
  opts: {
    grade: ArenaClassGrade;
    format: ArenaRouteFormat;
    mode?: ArenaRouteMode;
    seed: string;
    topic?: string;
  },
): string {
  const baseOrigin = origin.replace(/\/+$/, '');
  const params = new URLSearchParams();
  params.set('format', opts.format);
  params.set('mode', opts.mode ?? 'don');
  params.set('seed', opts.seed);
  if (opts.topic) {
    params.set('topic', opts.topic);
  }
  return `${baseOrigin}${arenaGradePath(opts.grade)}?${params.toString()}`;
}
