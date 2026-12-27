import { apiRequest } from '../api-client';

export type DiscoveryMediaKind = 'video' | 'visual';
export type DiscoveryMediaProvider =
  | 'youtube-nocookie'
  | 'r2-mp4'
  | 'cloudflare-stream'
  | 'asset-url';

export interface DiscoveryMediaOverride {
  slug: string;
  kind: DiscoveryMediaKind;
  grade: number;
  provider: DiscoveryMediaProvider;
  sourceId: string;
  posterUrl: string;
  captionsUrl: string;
  updatedBy: string | null;
  updatedAt: string;
}

const YOUTUBE_ID_RE = /^[a-zA-Z0-9_-]{11}$/;

export function extractYoutubeId(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  if (YOUTUBE_ID_RE.test(trimmed)) return trimmed;

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
    if (host === 'youtu.be') {
      const seg = parsed.pathname.split('/').filter(Boolean)[0] ?? '';
      return YOUTUBE_ID_RE.test(seg) ? seg : trimmed;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const v = parsed.searchParams.get('v');
      if (v && YOUTUBE_ID_RE.test(v)) return v;
      const parts = parsed.pathname.split('/').filter(Boolean);
      const markerIdx = parts.findIndex((p) => p === 'embed' || p === 'shorts' || p === 'live');
      if (markerIdx !== -1 && parts[markerIdx + 1] && YOUTUBE_ID_RE.test(parts[markerIdx + 1]!)) {
        return parts[markerIdx + 1]!;
      }
    }
  } catch {
    // Fallback to raw trimmed string
  }
  return trimmed;
}

let cachedOverridesPromise: Promise<Map<string, DiscoveryMediaOverride>> | null = null;

export function clearDiscoveryMediaCache(): void {
  cachedOverridesPromise = null;
}

export async function fetchDiscoveryMediaOverrides(
  force = false,
): Promise<Map<string, DiscoveryMediaOverride>> {
  if (force || !cachedOverridesPromise) {
    cachedOverridesPromise = apiRequest<{ items: DiscoveryMediaOverride[] }>(
      '/api/v1/discovery/media',
    )
      .then((res) => {
        const map = new Map<string, DiscoveryMediaOverride>();
        for (const item of res.items ?? []) {
          map.set(item.slug, item);
        }
        return map;
      })
      .catch(() => new Map<string, DiscoveryMediaOverride>());
  }
  return cachedOverridesPromise;
}

export async function getDiscoveryMediaOverride(
  slug: string,
): Promise<DiscoveryMediaOverride | null> {
  const map = await fetchDiscoveryMediaOverrides(false);
  return map.get(slug) ?? null;
}
