import type { APIRoute } from 'astro';
import { buildRssXml, getRssItems } from '../lib/seo';

export const prerender = true;

export const GET: APIRoute = () => {
  const buildDate = new Date();
  const xml = buildRssXml(getRssItems(undefined, buildDate), buildDate);
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
    },
  });
};
