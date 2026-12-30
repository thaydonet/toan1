import type { ExamSummaryRow } from '../repositories/types.js';
import type { RouterContext } from './helpers.js';

const DEFAULT_RSS_LIMIT = 50;
const MAX_RSS_LIMIT = 100;
const RSS_CACHE_CONTROL = 'public, max-age=300, s-maxage=300';

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function toRssPubDate(raw: string | null | undefined, fallback = new Date()): string {
  if (!raw) return fallback.toUTCString();
  const trimmed = raw.trim();
  if (!trimmed) return fallback.toUTCString();
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(\.\d+)?$/.test(trimmed)
    ? `${trimmed.replace(' ', 'T')}Z`
    : trimmed;
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? fallback.toUTCString() : parsed.toUTCString();
}

function buildExamRssDescription(exam: ExamSummaryRow): string {
  const parts: string[] = [];
  const desc = exam.description?.trim();
  if (desc) {
    parts.push(desc);
  }

  const breakdown: string[] = [];
  if (exam.mcq_count > 0) breakdown.push(`TN: ${exam.mcq_count}`);
  if (exam.msq_count > 0) breakdown.push(`Đ/S: ${exam.msq_count}`);
  if (exam.sa_count > 0) breakdown.push(`TLN: ${exam.sa_count}`);
  if (exam.tl_count > 0) breakdown.push(`TL: ${exam.tl_count}`);

  const metaParts: string[] = [];
  if (exam.grade) metaParts.push(exam.grade);
  const countText =
    breakdown.length > 0
      ? `${exam.question_count} câu (${breakdown.join(', ')})`
      : `${exam.question_count} câu`;
  metaParts.push(countText);
  metaParts.push(
    `Thời gian: ${exam.time_limit_minutes > 0 ? `${exam.time_limit_minutes} phút` : 'Tự do'}`,
  );
  const author = exam.created_by_name?.trim();
  if (author) {
    metaParts.push(`Tác giả: ${author}`);
  }

  parts.push(metaParts.join(' · '));
  return parts.join(' — ');
}

function parseLimit(raw: string | null): number {
  if (!raw) return DEFAULT_RSS_LIMIT;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return DEFAULT_RSS_LIMIT;
  return Math.min(parsed, MAX_RSS_LIMIT);
}

export function buildExamsRssXml(
  exams: readonly ExamSummaryRow[],
  options: { siteOrigin: string; selfUrl: string; grade?: string; now?: Date },
): string {
  const siteOrigin = options.siteOrigin.replace(/\/+$/, '');
  const now = options.now ?? new Date();
  const channelTitle = options.grade
    ? `Đề thi Toán ${options.grade} mới nhất | TOAN1.COM`
    : 'Đề thi Toán Online mới nhất | TOAN1.COM';
  const channelLink = `${siteOrigin}/thi-toan/`;
  const channelDescription =
    'Kho đề thi Toán trực tuyến miễn phí mới nhất (Trắc nghiệm, Đúng/Sai, Trả lời ngắn, Tự luận) cập nhật tự động trên TOAN1.COM.';
  const lastBuildDate = exams[0]
    ? toRssPubDate(exams[0].updated_at || exams[0].created_at, now)
    : now.toUTCString();

  const itemsXml = exams
    .map((exam) => {
      const link = `${siteOrigin}/thi-toan/lam-bai/?slug=${encodeURIComponent(exam.slug)}`;
      const description = buildExamRssDescription(exam);
      const gradeCategory = exam.grade?.trim() || 'Toán';
      const author = exam.created_by_name?.trim();
      const pubDate = toRssPubDate(exam.created_at, now);
      const creatorLine = author ? `      <dc:creator>${escapeXml(author)}</dc:creator>\n` : '';

      return (
        `    <item>\n` +
        `      <title>${escapeXml(exam.title)}</title>\n` +
        `      <link>${escapeXml(link)}</link>\n` +
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>\n` +
        `      <description>${escapeXml(description)}</description>\n` +
        `      <category>${escapeXml(gradeCategory)}</category>\n` +
        `      <category>Đề thi Toán</category>\n` +
        creatorLine +
        `      <pubDate>${escapeXml(pubDate)}</pubDate>\n` +
        `    </item>`
      );
    })
    .join('\n');

  const bodyBlock = itemsXml ? `\n${itemsXml}` : '';

  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">\n` +
    `  <channel>\n` +
    `    <title>${escapeXml(channelTitle)}</title>\n` +
    `    <link>${escapeXml(channelLink)}</link>\n` +
    `    <description>${escapeXml(channelDescription)}</description>\n` +
    `    <language>vi</language>\n` +
    `    <lastBuildDate>${escapeXml(lastBuildDate)}</lastBuildDate>\n` +
    `    <atom:link href="${escapeXml(options.selfUrl)}" rel="self" type="application/rss+xml" />` +
    `${bodyBlock}\n` +
    `  </channel>\n` +
    `</rss>\n`
  );
}

export async function handleRssRoutes(
  request: Request,
  path: string,
  url: URL,
  ctx: RouterContext,
): Promise<Response | null> {
  if (
    (request.method !== 'GET' && request.method !== 'HEAD') ||
    (path !== '/api/v1/rss/exams.xml' && path !== '/thi-toan/rss.xml')
  ) {
    return null;
  }

  const rawGrade = url.searchParams.get('grade')?.trim();
  const grade = rawGrade && rawGrade !== 'all' ? rawGrade : undefined;
  const limit = parseLimit(url.searchParams.get('limit'));

  const rows = await ctx.repo.listPublicExams(grade);
  const indexableExams = rows.filter((row) => row.is_official_exam === 0).slice(0, limit);

  const siteOrigin = (ctx.publicSiteUrl || 'https://toan1.com').replace(/\/+$/, '');
  const selfUrl =
    path === '/thi-toan/rss.xml'
      ? `${siteOrigin}/thi-toan/rss.xml${url.search}`
      : `${url.origin}${url.pathname}${url.search}`;

  const xml = buildExamsRssXml(indexableExams, { siteOrigin, selfUrl, grade });

  return new Response(request.method === 'HEAD' ? null : xml, {
    status: 200,
    headers: {
      'content-type': 'application/rss+xml; charset=utf-8',
      'cache-control': RSS_CACHE_CONTROL,
    },
  });
}
