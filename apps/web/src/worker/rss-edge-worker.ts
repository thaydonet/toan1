export interface AssetsBinding {
  fetch(input: Request | string): Promise<Response>;
}

export interface RssWorkerEnv {
  ASSETS: AssetsBinding;
  API_BASE_URL?: string;
}

export const DEFAULT_API_BASE_URL = 'https://toan1-api.toanhoc.workers.dev';
const RSS_CONTENT_TYPE = 'application/rss+xml; charset=utf-8';
const RSS_CACHE_CONTROL = 'public, max-age=300, s-maxage=300';
const FETCH_TIMEOUT_MS = 4_000;

function extractItemBlocks(xml: string): string[] {
  return [...xml.matchAll(/<item>[\s\S]*?<\/item>/gi)].map((match) => match[0]);
}

function extractItemLink(itemXml: string): string | null {
  const match = /<link>([^<]+)<\/link>/i.exec(itemXml);
  return match ? match[1]!.trim() : null;
}

function extractNewestDate(liveXml: string): string | null {
  const lastBuildMatch = /<lastBuildDate>([^<]+)<\/lastBuildDate>/i.exec(liveXml);
  if (lastBuildMatch?.[1]) {
    const parsed = new Date(lastBuildMatch[1].trim());
    if (!Number.isNaN(parsed.getTime())) return parsed.toUTCString();
  }
  const pubDateMatch = /<item>[\s\S]*?<pubDate>([^<]+)<\/pubDate>/i.exec(liveXml);
  if (pubDateMatch?.[1]) {
    const parsed = new Date(pubDateMatch[1].trim());
    if (!Number.isNaN(parsed.getTime())) return parsed.toUTCString();
  }
  return null;
}

export function mergeRssItemsIntoFeed(baseXml: string, liveItemsXml: string): string {
  const liveItems = extractItemBlocks(liveItemsXml);
  if (liveItems.length === 0) return baseXml;

  const existingLinks = new Set<string>();
  for (const item of extractItemBlocks(baseXml)) {
    const link = extractItemLink(item);
    if (link) existingLinks.add(link);
  }

  const uniqueLiveItems = liveItems.filter((item) => {
    const link = extractItemLink(item);
    return !link || !existingLinks.has(link);
  });
  if (uniqueLiveItems.length === 0) return baseXml;

  const formattedLive = uniqueLiveItems.map((item) => `    ${item.trim()}`).join('\n');
  let merged = baseXml;
  const firstItemIndex = merged.search(/<item>/i);
  if (firstItemIndex >= 0) {
    const lineStart = merged.lastIndexOf('\n', firstItemIndex);
    const insertAt = lineStart >= 0 ? lineStart + 1 : firstItemIndex;
    merged = `${merged.slice(0, insertAt)}${formattedLive}\n${merged.slice(insertAt)}`;
  } else {
    const channelCloseIndex = merged.search(/<\/channel>/i);
    if (channelCloseIndex >= 0) {
      merged = `${merged.slice(0, channelCloseIndex)}${formattedLive}\n${merged.slice(channelCloseIndex)}`;
    }
  }

  const liveDate = extractNewestDate(liveItemsXml);
  if (liveDate) {
    const baseDateMatch = /<lastBuildDate>([^<]+)<\/lastBuildDate>/i.exec(merged);
    if (baseDateMatch?.[1]) {
      const baseMs = Date.parse(baseDateMatch[1].trim());
      const liveMs = Date.parse(liveDate);
      if (Number.isNaN(baseMs) || liveMs > baseMs) {
        merged = merged.replace(
          /<lastBuildDate>[^<]+<\/lastBuildDate>/i,
          `<lastBuildDate>${liveDate}</lastBuildDate>`,
        );
      }
    }
  }

  return merged;
}

async function fetchWithTimeout(
  fetchFn: typeof fetch,
  targetUrl: string,
  timeoutMs = FETCH_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchFn(targetUrl, {
      method: 'GET',
      headers: { Accept: 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8' },
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

export function createRssEdgeHandler(fetchFn: typeof fetch = fetch) {
  return async (request: Request, env: RssWorkerEnv): Promise<Response> => {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return env.ASSETS.fetch(request);
    }

    const url = new URL(request.url);
    if (url.pathname !== '/thi-toan/rss.xml' && url.pathname !== '/rss.xml') {
      return env.ASSETS.fetch(request);
    }

    const apiBase = (env.API_BASE_URL || DEFAULT_API_BASE_URL).replace(/\/+$/, '');
    const isHead = request.method === 'HEAD';

    if (url.pathname === '/thi-toan/rss.xml') {
      try {
        const apiRes = await fetchWithTimeout(fetchFn, `${apiBase}/thi-toan/rss.xml${url.search}`);
        if (apiRes.ok) {
          const xml = await apiRes.text();
          if (xml.includes('<rss')) {
            return new Response(isHead ? null : xml, {
              status: 200,
              headers: {
                'content-type': RSS_CONTENT_TYPE,
                'cache-control': RSS_CACHE_CONTROL,
              },
            });
          }
        }
      } catch {
        /* fallback to static asset */
      }
      return env.ASSETS.fetch(request);
    }

    const [staticRes, liveXml] = await Promise.all([
      env.ASSETS.fetch(new Request(request.url, { method: 'GET', headers: request.headers })),
      fetchWithTimeout(fetchFn, `${apiBase}/api/v1/rss/exams.xml?limit=30`)
        .then(async (res) => {
          if (!res.ok) return null;
          const text = await res.text();
          return text.includes('<rss') ? text : null;
        })
        .catch(() => null),
    ]);

    if (!staticRes.ok) {
      return env.ASSETS.fetch(request);
    }

    const staticXml = await staticRes.text();
    const mergedXml = liveXml ? mergeRssItemsIntoFeed(staticXml, liveXml) : staticXml;

    return new Response(isHead ? null : mergedXml, {
      status: 200,
      headers: {
        'content-type': RSS_CONTENT_TYPE,
        'cache-control': RSS_CACHE_CONTROL,
      },
    });
  };
}

const worker = {
  fetch: createRssEdgeHandler(),
};

export default worker;
