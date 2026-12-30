import { describe, expect, it } from 'vitest';
import {
  SITE_ORIGIN,
  buildBreadcrumbJsonLd,
  buildExamRssXml,
  buildFaqPageJsonLd,
  buildHowToJsonLd,
  buildRssXml,
  buildSitemapXml,
  escapeXml,
  getPeriodicExamRssItems,
  getRssItems,
  getSitemapEntries,
  toAbsoluteUrl,
} from './seo.js';
import { GIAI_TOAN_TOPICS } from '../data/giai-toan/topics.js';

describe('seo, sitemap, and rss helpers', () => {
  it('builds absolute URLs anchored on https://toan1.com', () => {
    expect(toAbsoluteUrl('/')).toBe('https://toan1.com/');
    expect(toAbsoluteUrl('/hoc-toan/')).toBe('https://toan1.com/hoc-toan/');
    expect(toAbsoluteUrl('cong-cu/')).toBe('https://toan1.com/cong-cu/');
    expect(toAbsoluteUrl('https://tool.lop12.com/cham-thi')).toBe(
      'https://tool.lop12.com/cham-thi',
    );
  });

  it('generates deduplicated sitemap entries for Grades 1–12, THCS quizzes, THCS tools, and discovery pages, excluding fixtures, /create/, /explore/, and /tien-do/', () => {
    const entries = getSitemapEntries(SITE_ORIGIN, '2026-12-06');
    const locs = entries.map((e) => e.loc);
    expect(new Set(locs).size).toBe(entries.length);
    expect(entries.length).toBeGreaterThanOrEqual(619 + GIAI_TOAN_TOPICS.length + 500);
    expect(locs).toContain('https://toan1.com/');
    expect(locs).toContain('https://toan1.com/hoc-toan/');
    expect(locs).toContain('https://toan1.com/hoc-toan/lop-1/');
    expect(locs).toContain('https://toan1.com/hoc-toan/lop-5/');
    expect(locs).toContain('https://toan1.com/hoc-toan/lop-6/');
    expect(locs).toContain('https://toan1.com/hoc-toan/lop-9/');
    expect(locs).toContain('https://toan1.com/hoc-toan/lop-10/');
    expect(locs).toContain('https://toan1.com/hoc-toan/lop-12/');
    expect(locs).toContain('https://toan1.com/hoc-toan/lop-6/bai-1-tap-hop/');
    expect(locs).toContain('https://toan1.com/hoc-toan/lop-10/chuong-1/bai-1-menh-de/');
    expect(locs).toContain('https://toan1.com/hoc-toan/cong-cu-thcs/');
    expect(locs).toContain('https://toan1.com/hoc-toan/trac-nghiem-thcs/');
    expect(locs).toContain('https://toan1.com/hoc-toan/trac-nghiem-thcs/tao-de/');
    expect(locs).toContain('https://toan1.com/hoc-toan/trac-nghiem-thcs/lop-6/bai-1-tap-hop/');
    expect(locs).toContain('https://toan1.com/cong-cu/');
    expect(locs).toContain('https://toan1.com/cong-cu/ve-do-thi/');
    expect(locs).toContain('https://toan1.com/cong-cu/ve-hinh-hoc-3d/');
    expect(locs).toContain('https://toan1.com/cong-cu/khao-sat-ham-bac-ba/');
    expect(locs).toContain('https://toan1.com/cong-cu/khao-sat-ham-trung-phuong/');
    expect(locs).toContain('https://toan1.com/cong-cu/khao-sat-ham-nhat-bien/');
    expect(locs).toContain('https://toan1.com/cong-cu/khao-sat-ham-bac-2-bac-1/');
    expect(locs).toContain('https://toan1.com/cong-cu/bo-chuyen-doi/');
    expect(locs).toContain('https://toan1.com/cong-cu/tikz2svg/');
    expect(locs).toContain('https://toan1.com/cong-cu/sua-html/');
    expect(locs).toContain('https://toan1.com/cong-cu/latex/');
    expect(locs).toContain('https://toan1.com/thi-toan/');
    expect(locs).toContain('https://toan1.com/dau-truong-toan/');
    expect(locs).toContain('https://toan1.com/dau-truong-toan/lop-1/');
    expect(locs).toContain('https://toan1.com/dau-truong-toan/lop-12/');
    expect(locs).toContain('https://toan1.com/games/');
    expect(locs).toContain('https://toan1.com/games/caro/');
    expect(locs).toContain('https://toan1.com/games/co-vua/');
    expect(locs).toContain('https://toan1.com/games/sudoku/');
    expect(locs).toContain('https://toan1.com/games/2048/');
    expect(locs).toContain('https://toan1.com/games/math-match/');
    expect(locs).toContain('https://toan1.com/games/number-match/');
    expect(locs).toContain('https://toan1.com/games/ran-san-moi/');
    expect(locs).not.toContain('https://toan1.com/play/');
    expect(locs).toContain('https://toan1.com/kham-pha/');
    expect(locs).toContain('https://toan1.com/kham-pha/lop-1/');
    expect(locs).toContain('https://toan1.com/kham-pha/lop-12/');
    expect(locs).toContain('https://toan1.com/giai-toan/');
    expect(locs).toContain('https://toan1.com/giai-toan/giai-phuong-trinh-bac-2/');
    expect(locs).toContain('https://toan1.com/giai-toan/tinh-dao-ham/');
    expect(locs).toContain('https://toan1.com/giai-toan/khao-sat-ham-so/');
    expect(locs).toContain('https://toan1.com/thao-luan/');
    expect(locs).toContain('https://toan1.com/kham-pha/kham-pha-ham-so/');
    expect(locs).toContain('https://toan1.com/kham-pha/ve-do-thi-ham-so/');
    expect(locs).toContain('https://toan1.com/kham-pha/ve-hinh-hoc-2d/');
    expect(locs).toContain('https://toan1.com/kham-pha/phong-thi-nghiem-xac-suat/');
    expect(locs).toContain('https://toan1.com/kham-pha/sang-eratosthenes-va-truc-so-nguyen/');
    expect(locs).toContain('https://toan1.com/kham-pha/khong-gian-3d-oxyz/');
    expect(locs).toContain('https://toan1.com/kham-pha/hinh-minh-hoa/ngoi-nha-tach-gop-10/');
    expect(locs).toContain('https://toan1.com/kham-pha/video/vi-sao-so-0-quan-trong/');
    expect(locs).toContain('https://toan1.com/kham-pha/tro-choi/ban-cung-goc-do/');
    expect(locs).toContain('https://toan1.com/kham-pha/tro-choi/cat-banh-phan-so/');
    expect(locs).toContain('https://toan1.com/kham-pha/tro-choi/lai-tau-toa-do/');
    expect(locs).toContain('https://toan1.com/kham-pha/tro-choi/ban-bong-parabol/');
    expect(locs).toContain('https://toan1.com/kham-pha/tro-choi/chien-thuat-vector/');
    expect(locs).toContain('https://toan1.com/kham-pha/tro-choi/san-tiep-tuyen/');
    expect(locs).toContain('https://toan1.com/gioi-thieu/');
    expect(locs).toContain('https://toan1.com/huong-dan/');
    expect(locs).toContain('https://toan1.com/sitemap/');
    expect(locs).toContain('https://toan1.com/quy-dinh/');
    expect(locs).toContain('https://toan1.com/lien-he/');

    for (const loc of locs) {
      expect(loc.startsWith('https://toan1.com/')).toBe(true);
      expect(loc).not.toContain('-fixture');
      expect(loc).not.toContain('/tien-do/');
      expect(loc).not.toContain('/create/');
      expect(loc).not.toContain('/explore/');
      expect(loc).not.toContain('/solve/');
    }

    const xml = buildSitemapXml(entries);
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(xml).toContain('<loc>https://toan1.com/hoc-toan/lop-1/</loc>');
  });

  it('generates valid RSS 2.0 XML with escaped entities and absolute links', () => {
    expect(escapeXml('A & B < C > D "E" \'F\'')).toBe(
      'A &amp; B &lt; C &gt; D &quot;E&quot; &apos;F&apos;',
    );

    const buildDate = new Date('2026-12-06T10:00:00Z');
    const items = getRssItems(SITE_ORIGIN, buildDate);
    expect(items.length).toBe(364);

    const xml = buildRssXml(items, buildDate, SITE_ORIGIN);
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain('<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">');
    expect(xml).toContain(
      '<atom:link href="https://toan1.com/rss.xml" rel="self" type="application/rss+xml" />',
    );
    expect(xml).toContain('<language>vi</language>');
    expect(xml).toContain('<guid isPermaLink="true">https://toan1.com/hoc-toan/</guid>');
  });

  it('generates valid RSS 2.0 XML for periodic primary exams at /thi-toan/rss.xml', () => {
    const buildDate = new Date('2026-12-30T10:00:00Z');
    const items = getPeriodicExamRssItems(SITE_ORIGIN, buildDate);
    expect(items.length).toBe(20);
    expect(items[0]?.link).toContain('https://toan1.com/thi-toan/lam-bai/?slug=');
    expect(items[0]?.link).toContain('&source=periodic');

    const xml = buildExamRssXml(items, buildDate, SITE_ORIGIN);
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain(
      '<atom:link href="https://toan1.com/thi-toan/rss.xml" rel="self" type="application/rss+xml" />',
    );
    expect(xml).toContain('<link>https://toan1.com/thi-toan/</link>');
  });

  it('builds BreadcrumbList JSON-LD with absolute item URLs', () => {
    const ld = buildBreadcrumbJsonLd([
      { name: 'Trang chủ', path: '/' },
      { name: 'Học Toán', path: '/hoc-toan/' },
    ]);
    expect(ld['@type']).toBe('BreadcrumbList');
    const list = ld.itemListElement as Array<{ position: number; name: string; item: string }>;
    expect(list).toHaveLength(2);
    expect(list[1]?.item).toBe('https://toan1.com/hoc-toan/');
  });

  it('builds FAQPage and HowTo JSON-LD schemas', () => {
    const faqLd = buildFaqPageJsonLd([
      { question: 'Q1?', answer: 'A1.' },
      { question: 'Q2?', answer: 'A2.' },
    ]);
    expect(faqLd['@type']).toBe('FAQPage');
    expect(faqLd.mainEntity).toHaveLength(2);

    const howToLd = buildHowToJsonLd('Cách giải', 'Mô tả', [
      { name: 'Bước 1', text: 'Làm A' },
      { name: 'Bước 2', text: 'Làm B' },
    ]);
    expect(howToLd['@type']).toBe('HowTo');
    const steps = howToLd.step as Array<{ position: number; name: string }>;
    expect(steps[0]?.position).toBe(1);
    expect(steps[1]?.name).toBe('Bước 2');
  });
});
