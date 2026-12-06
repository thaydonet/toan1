import type { APIRoute } from 'astro';
import { buildSitemapXml, getSitemapEntries } from '../lib/seo';

export const prerender = true;

export const GET: APIRoute = () => {
  const xml = buildSitemapXml(getSitemapEntries());
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};
