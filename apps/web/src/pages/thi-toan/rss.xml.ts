import type { APIRoute } from 'astro';
import { buildExamRssXml, getPeriodicExamRssItems } from '../../lib/seo';

export const prerender = true;

export const GET: APIRoute = () => {
  const buildDate = new Date();
  const xml = buildExamRssXml(getPeriodicExamRssItems(undefined, buildDate), buildDate);
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
    },
  });
};
