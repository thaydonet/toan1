import { describe, expect, it, vi } from 'vitest';
import { createRssEdgeHandler, mergeRssItemsIntoFeed, type AssetsBinding } from './rss-edge-worker';

const STATIC_RSS = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>TOAN1.COM</title>
    <link>https://toan1.com/</link>
    <lastBuildDate>Mon, 01 Dec 2026 00:00:00 GMT</lastBuildDate>
    <item>
      <title>Static Item</title>
      <link>https://toan1.com/thi-toan/</link>
      <pubDate>Mon, 01 Dec 2026 00:00:00 GMT</pubDate>
    </item>
  </channel>
</rss>
`;

const LIVE_EXAM_RSS = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Đề thi Toán Online mới nhất | TOAN1.COM</title>
    <link>https://toan1.com/thi-toan/</link>
    <lastBuildDate>Wed, 30 Dec 2026 10:00:00 GMT</lastBuildDate>
    <item>
      <title>Đề mới Lớp 12</title>
      <link>https://toan1.com/thi-toan/lam-bai/?slug=de-moi-12</link>
      <pubDate>Wed, 30 Dec 2026 10:00:00 GMT</pubDate>
    </item>
    <item>
      <title>Duplicate Static Item</title>
      <link>https://toan1.com/thi-toan/</link>
      <pubDate>Mon, 01 Dec 2026 00:00:00 GMT</pubDate>
    </item>
  </channel>
</rss>
`;

function createAssets(body = STATIC_RSS, status = 200): AssetsBinding {
  return {
    fetch: vi.fn(async () => {
      return new Response(body, {
        status,
        headers: { 'content-type': 'application/rss+xml; charset=utf-8' },
      });
    }),
  };
}

describe('rss-edge-worker', () => {
  it('prepends unique live exam items and updates lastBuildDate when merging RSS feeds', () => {
    const merged = mergeRssItemsIntoFeed(STATIC_RSS, LIVE_EXAM_RSS);
    const livePos = merged.indexOf('Đề mới Lớp 12');
    const staticPos = merged.indexOf('Static Item');
    expect(livePos).toBeGreaterThan(-1);
    expect(staticPos).toBeGreaterThan(livePos);
    expect(merged).not.toContain('Duplicate Static Item');
    expect(merged).toContain('<lastBuildDate>Wed, 30 Dec 2026 10:00:00 GMT</lastBuildDate>');

    expect(mergeRssItemsIntoFeed(STATIC_RSS, '<rss><channel></channel></rss>')).toBe(STATIC_RSS);
  });

  it('proxies /thi-toan/rss.xml with query string to live API', async () => {
    const fetchMock = vi.fn(async () => {
      return new Response(LIVE_EXAM_RSS, {
        status: 200,
        headers: { 'content-type': 'application/rss+xml; charset=utf-8' },
      });
    });
    const assets = createAssets('<rss><channel><title>Fallback</title></channel></rss>');
    const handler = createRssEdgeHandler(fetchMock as unknown as typeof fetch);

    const res = await handler(
      new Request('https://toan1.com/thi-toan/rss.xml?grade=L%E1%BB%9Bp%209'),
      { ASSETS: assets, API_BASE_URL: 'https://api.example.com/' },
    );

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.example.com/thi-toan/rss.xml?grade=L%E1%BB%9Bp%209',
      expect.any(Object),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('application/rss+xml; charset=utf-8');
    expect(res.headers.get('cache-control')).toBe('public, max-age=300, s-maxage=300');
    expect(await res.text()).toContain('Đề mới Lớp 12');
    expect(assets.fetch).not.toHaveBeenCalled();
  });

  it('falls back to static asset when live API fails for /thi-toan/rss.xml', async () => {
    const fetchMock = vi.fn(async () => {
      return new Response('err', { status: 500 });
    });
    const assets = createAssets('<rss><channel><title>Fallback</title></channel></rss>');
    const handler = createRssEdgeHandler(fetchMock as unknown as typeof fetch);

    const res = await handler(new Request('https://toan1.com/thi-toan/rss.xml'), {
      ASSETS: assets,
    });
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('Fallback');
    expect(assets.fetch).toHaveBeenCalledTimes(1);
  });

  it('merges live exam items into /rss.xml and degrades cleanly on API failure', async () => {
    const okFetch = vi.fn(async () => new Response(LIVE_EXAM_RSS, { status: 200 }));
    const handlerOk = createRssEdgeHandler(okFetch as unknown as typeof fetch);
    const resOk = await handlerOk(new Request('https://toan1.com/rss.xml'), {
      ASSETS: createAssets(),
    });
    const xmlOk = await resOk.text();
    expect(resOk.status).toBe(200);
    expect(xmlOk).toContain('Đề mới Lớp 12');
    expect(xmlOk).toContain('Static Item');

    const failFetch = vi.fn(async () => {
      throw new Error('network down');
    });
    const handlerFail = createRssEdgeHandler(failFetch as unknown as typeof fetch);
    const resFail = await handlerFail(new Request('https://toan1.com/rss.xml'), {
      ASSETS: createAssets(),
    });
    const xmlFail = await resFail.text();
    expect(resFail.status).toBe(200);
    expect(xmlFail).toContain('Static Item');
    expect(xmlFail).not.toContain('Đề mới Lớp 12');
  });

  it('handles HEAD /thi-toan/rss.xml with empty body and passes non-RSS paths straight through', async () => {
    const fetchMock = vi.fn(async () => new Response(LIVE_EXAM_RSS, { status: 200 }));
    const assets = createAssets('<html>ok</html>');
    const handler = createRssEdgeHandler(fetchMock as unknown as typeof fetch);

    const headRes = await handler(
      new Request('https://toan1.com/thi-toan/rss.xml', { method: 'HEAD' }),
      { ASSETS: assets },
    );
    expect(headRes.status).toBe(200);
    expect(headRes.headers.get('content-type')).toBe('application/rss+xml; charset=utf-8');
    expect(await headRes.text()).toBe('');

    const otherRes = await handler(new Request('https://toan1.com/thi-toan/'), {
      ASSETS: assets,
    });
    expect(otherRes.status).toBe(200);
    expect(await otherRes.text()).toBe('<html>ok</html>');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
