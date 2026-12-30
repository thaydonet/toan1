import { getExperiencePath } from '@toan1/experience-sdk';
import { experienceRegistry } from '../experiences/registry.js';
import { GIAI_TOAN_TOPICS } from '../data/giai-toan/topics.js';
import { getExperienceTypeLabel } from './catalog.js';
import { listAllPeriodicExams, periodicExamRunnerUrl } from './hoc-toan/periodic-exams.js';
import { learningCatalogs, learningTitle } from './hoc-toan/service.js';
import { secondaryGradeCatalogs } from './hoc-toan/secondary-index.js';
import { thcsQuizIndex } from './hoc-toan/thcs/quiz-index.js';
import { gradeCatalogs } from './kham-pha/catalog.js';
import { discoveryIndex } from './kham-pha/discovery-index.js';
import { DISCOVERY_MINI_GAMES } from './kham-pha/mini-games-engine.js';

export const SITE_ORIGIN = 'https://toan1.com';
export const SITE_NAME = 'TOAN1.COM';
export const SITE_TITLE_DEFAULT =
  'Học Toán Tiểu học - Trung học cơ sở và Trung học phổ thông & Thi Toán Online | TOAN1.COM';
export const SITE_DESCRIPTION_DEFAULT =
  'Học Toán Tiểu học - Trung học cơ sở và Trung học phổ thông & Thi Toán Online miễn phí tại TOAN1.COM: bài học trực quan theo sách Kết nối tri thức, bài tập có lời giải, trò chơi Toán tư duy và kho công cụ Toán học.';
export const DEFAULT_OG_IMAGE_PATH = '/og-image.svg';

export interface SitemapEntry {
  loc: string;
  lastmod: string;
  changefreq: 'daily' | 'weekly' | 'monthly';
  priority: string;
}

export interface RssFeedItem {
  title: string;
  link: string;
  description: string;
  category: string;
  pubDate: string;
}

function normalizeOrigin(origin: string): string {
  return origin.replace(/\/+$/, '');
}

export function toAbsoluteUrl(pathOrUrl: string, origin = SITE_ORIGIN): string {
  if (/^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl;
  }
  const normalizedOrigin = normalizeOrigin(origin);
  const normalizedPath = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${normalizedOrigin}${normalizedPath}`;
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function getSitemapEntries(
  origin = SITE_ORIGIN,
  lastmod = new Date().toISOString().slice(0, 10),
): SitemapEntry[] {
  const entries: SitemapEntry[] = [];
  const seen = new Set<string>();

  const push = (path: string, changefreq: SitemapEntry['changefreq'], priority: string) => {
    const loc = toAbsoluteUrl(path, origin);
    if (seen.has(loc)) return;
    seen.add(loc);
    entries.push({ loc, lastmod, changefreq, priority });
  };

  push('/', 'daily', '1.0');

  const coreHubs = [
    '/hoc-toan/',
    '/cong-cu/',
    '/thi-toan/',
    '/dau-truong-toan/',
    '/games/',
    '/kham-pha/',
    '/giai-toan/',
    '/thao-luan/',
  ];
  for (const hub of coreHubs) {
    push(hub, 'weekly', '0.9');
  }

  const infoPages = ['/gioi-thieu/', '/huong-dan/', '/sitemap/', '/quy-dinh/', '/lien-he/'];
  for (const page of infoPages) {
    push(page, 'monthly', '0.7');
  }

  const gamePages = [
    '/games/caro/',
    '/games/co-vua/',
    '/games/sudoku/',
    '/games/2048/',
    '/games/math-match/',
    '/games/number-match/',
    '/games/ran-san-moi/',
  ];
  for (const page of gamePages) {
    push(page, 'monthly', '0.8');
  }

  const congCuPages = [
    '/cong-cu/ve-do-thi/',
    '/cong-cu/ve-hinh-hoc-3d/',
    '/cong-cu/khao-sat-ham-bac-ba/',
    '/cong-cu/khao-sat-ham-trung-phuong/',
    '/cong-cu/khao-sat-ham-nhat-bien/',
    '/cong-cu/khao-sat-ham-bac-2-bac-1/',
    '/cong-cu/bo-chuyen-doi/',
    '/cong-cu/tikz2svg/',
    '/cong-cu/sua-html/',
    '/cong-cu/latex/',
  ];
  for (const page of congCuPages) {
    push(page, 'monthly', '0.8');
  }

  const publishedExperiences = experienceRegistry
    .list({ status: 'published' })
    .filter((item) => !item.id.endsWith('-fixture'));
  for (const item of publishedExperiences) {
    push(getExperiencePath(item), 'monthly', '0.8');
  }

  for (const catalog of learningCatalogs) {
    push(`/hoc-toan/lop-${catalog.grade}/`, 'weekly', '0.85');
  }

  for (const catalog of learningCatalogs) {
    for (const chapter of catalog.chapters) {
      push(`/hoc-toan/lop-${catalog.grade}/chuong-${chapter.slug}/`, 'monthly', '0.75');
      for (const lesson of chapter.lessons) {
        push(`/hoc-toan/lop-${catalog.grade}/${lesson.slug}/`, 'monthly', '0.75');
      }
    }
  }

  for (const catalog of secondaryGradeCatalogs) {
    push(`/hoc-toan/lop-${catalog.grade}/`, 'weekly', '0.85');
    for (const chapter of catalog.chapters) {
      for (const lesson of chapter.lessons) {
        push(lesson.url, 'monthly', '0.8');
      }
      if (chapter.reviewUrl) {
        push(chapter.reviewUrl, 'monthly', '0.75');
      }
    }
  }

  push('/hoc-toan/cong-cu-thcs/', 'monthly', '0.8');
  push('/hoc-toan/trac-nghiem-thcs/', 'weekly', '0.85');
  push('/hoc-toan/trac-nghiem-thcs/tao-de/', 'monthly', '0.8');
  for (const g of [6, 7, 8, 9]) {
    push(`/hoc-toan/trac-nghiem-thcs/lop-${g}/`, 'weekly', '0.8');
  }
  for (const quiz of thcsQuizIndex) {
    push(quiz.url, 'monthly', '0.75');
  }

  for (let grade = 1; grade <= 12; grade += 1) {
    push(`/dau-truong-toan/lop-${grade}/`, 'weekly', '0.85');
  }

  for (const entry of discoveryIndex) {
    push(`/kham-pha/lop-${entry.grade}/`, 'weekly', '0.85');
  }

  for (const catalog of gradeCatalogs) {
    for (const visual of catalog.visuals) {
      push(`/kham-pha/hinh-minh-hoa/${visual.slug}/`, 'monthly', '0.75');
    }
    for (const video of catalog.videos) {
      push(`/kham-pha/video/${video.slug}/`, 'monthly', '0.75');
    }
  }

  for (const game of DISCOVERY_MINI_GAMES) {
    push(`/kham-pha/tro-choi/${game.slug}/`, 'monthly', '0.8');
  }

  for (const topic of GIAI_TOAN_TOPICS) {
    push(`/giai-toan/${topic.slug}/`, 'monthly', '0.85');
  }

  return entries;
}

export function buildSitemapXml(entries: readonly SitemapEntry[]): string {
  const rows = entries
    .map(
      (entry) =>
        `  <url>\n` +
        `    <loc>${escapeXml(entry.loc)}</loc>\n` +
        `    <lastmod>${escapeXml(entry.lastmod)}</lastmod>\n` +
        `    <changefreq>${entry.changefreq}</changefreq>\n` +
        `    <priority>${entry.priority}</priority>\n` +
        `  </url>`,
    )
    .join('\n');

  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    `${rows}\n` +
    `</urlset>\n`
  );
}

export function getRssItems(origin = SITE_ORIGIN, buildDate = new Date()): RssFeedItem[] {
  const pubDate = buildDate.toUTCString();
  const items: RssFeedItem[] = [
    {
      title: 'Đấu trường Thi Toán Online — Luyện tính nhẩm theo lớp',
      link: toAbsoluteUrl('/thi-toan/', origin),
      description:
        'Thi tính nhẩm Toán tiểu học theo lớp (Lớp 1–6) với chế độ 60 giây hoặc đề 10 câu, nhận sao và huy chương.',
      category: 'Thi Toán',
      pubDate,
    },
    {
      title: 'Kho Công cụ Toán học Trực tuyến — Ex_TeX, TikZ, Casio 580 & Word',
      link: toAbsoluteUrl('/cong-cu/', origin),
      description:
        'Chuyển đổi LaTeX Ex_TeX, TikZ sang SVG, kiểm tra JSON, Shortcode, sửa HTML đề Toán và bộ công cụ từ tool.lop12.com.',
      category: 'Công cụ',
      pubDate,
    },
    {
      title: 'Học Toán Lớp 1–12 — Tiểu học, THCS & THPT',
      link: toAbsoluteUrl('/hoc-toan/', origin),
      description:
        'Lộ trình Học Toán 3 cấp trực tiếp trên TOAN1.COM theo sách Kết nối tri thức: Toán 1–5 kèm học cụ tương tác, Toán 6–9 kèm 179 bộ đề trắc nghiệm động và Toán 10–12 kèm đồ thị JSXGraph.',
      category: 'Học Toán',
      pubDate,
    },
  ];

  const publishedExperiences = experienceRegistry
    .list({ status: 'published' })
    .filter((item) => !item.id.endsWith('-fixture'));
  for (const exp of publishedExperiences) {
    items.push({
      title: exp.title,
      link: toAbsoluteUrl(getExperiencePath(exp), origin),
      description: exp.summary,
      category: getExperienceTypeLabel(exp.type),
      pubDate,
    });
  }

  for (const catalog of learningCatalogs) {
    for (const chapter of catalog.chapters) {
      for (const lesson of chapter.lessons) {
        items.push({
          title: `Toán ${catalog.grade} — ${learningTitle(lesson)}`,
          link: toAbsoluteUrl(`/hoc-toan/lop-${catalog.grade}/${lesson.slug}/`, origin),
          description:
            lesson.objectives.join(' ') ||
            `Lý thuyết, ví dụ và câu hỏi tự luyện ${learningTitle(lesson)} (Toán ${catalog.grade}).`,
          category: `Toán ${catalog.grade} · ${chapter.title}`,
          pubDate,
        });
      }
    }
  }

  return items;
}

export function getPeriodicExamRssItems(
  origin = SITE_ORIGIN,
  buildDate = new Date(),
): RssFeedItem[] {
  const pubDate = buildDate.toUTCString();
  return listAllPeriodicExams().map((entry) => ({
    title: entry.fullTitle,
    link: toAbsoluteUrl(periodicExamRunnerUrl(entry.slug), origin),
    description: `${entry.scope} (${entry.questions.length} câu, ${entry.duration} phút).`,
    category: `Lớp ${entry.grade}`,
    pubDate,
  }));
}

export function buildExamRssXml(
  items: readonly RssFeedItem[],
  buildDate = new Date(),
  origin = SITE_ORIGIN,
): string {
  const normalizedOrigin = normalizeOrigin(origin);
  const lastBuildDate = buildDate.toUTCString();
  const feedUrl = `${normalizedOrigin}/thi-toan/rss.xml`;
  const listUrl = `${normalizedOrigin}/thi-toan/`;

  const renderedItems = items
    .map(
      (item) =>
        `    <item>\n` +
        `      <title>${escapeXml(item.title)}</title>\n` +
        `      <link>${escapeXml(item.link)}</link>\n` +
        `      <guid isPermaLink="true">${escapeXml(item.link)}</guid>\n` +
        `      <description>${escapeXml(item.description)}</description>\n` +
        `      <category>${escapeXml(item.category)}</category>\n` +
        `      <pubDate>${escapeXml(item.pubDate)}</pubDate>\n` +
        `    </item>`,
    )
    .join('\n');

  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n` +
    `  <channel>\n` +
    `    <title>${escapeXml('Đề thi Toán Online mới nhất | TOAN1.COM')}</title>\n` +
    `    <link>${escapeXml(listUrl)}</link>\n` +
    `    <description>${escapeXml('Kho đề thi Toán trực tuyến miễn phí mới nhất trên TOAN1.COM.')}</description>\n` +
    `    <language>vi</language>\n` +
    `    <lastBuildDate>${escapeXml(lastBuildDate)}</lastBuildDate>\n` +
    `    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />\n` +
    `${renderedItems}\n` +
    `  </channel>\n` +
    `</rss>\n`
  );
}

export function buildRssXml(
  items: readonly RssFeedItem[],
  buildDate = new Date(),
  origin = SITE_ORIGIN,
): string {
  const normalizedOrigin = normalizeOrigin(origin);
  const lastBuildDate = buildDate.toUTCString();
  const feedUrl = `${normalizedOrigin}/rss.xml`;
  const homeUrl = `${normalizedOrigin}/`;

  const renderedItems = items
    .map(
      (item) =>
        `    <item>\n` +
        `      <title>${escapeXml(item.title)}</title>\n` +
        `      <link>${escapeXml(item.link)}</link>\n` +
        `      <guid isPermaLink="true">${escapeXml(item.link)}</guid>\n` +
        `      <description>${escapeXml(item.description)}</description>\n` +
        `      <category>${escapeXml(item.category)}</category>\n` +
        `      <pubDate>${escapeXml(item.pubDate)}</pubDate>\n` +
        `    </item>`,
    )
    .join('\n');

  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n` +
    `  <channel>\n` +
    `    <title>${escapeXml(SITE_TITLE_DEFAULT)}</title>\n` +
    `    <link>${escapeXml(homeUrl)}</link>\n` +
    `    <description>${escapeXml(SITE_DESCRIPTION_DEFAULT)}</description>\n` +
    `    <language>vi</language>\n` +
    `    <lastBuildDate>${escapeXml(lastBuildDate)}</lastBuildDate>\n` +
    `    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />\n` +
    `${renderedItems}\n` +
    `  </channel>\n` +
    `</rss>\n`
  );
}

export function buildBreadcrumbJsonLd(
  items: ReadonlyArray<{ name: string; path: string }>,
  origin = SITE_ORIGIN,
): Record<string, unknown> {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: toAbsoluteUrl(item.path, origin),
    })),
  };
}

export function buildFaqPageJsonLd(
  faqs: ReadonlyArray<{ question: string; answer: string }>,
): Record<string, unknown> {
  return {
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

export function buildHowToJsonLd(
  name: string,
  description: string,
  steps: ReadonlyArray<{ name: string; text: string }>,
): Record<string, unknown> {
  return {
    '@type': 'HowTo',
    name,
    description,
    step: steps.map((step, index) => ({
      '@type': 'HowToStep',
      position: index + 1,
      name: step.name,
      text: step.text,
    })),
  };
}
