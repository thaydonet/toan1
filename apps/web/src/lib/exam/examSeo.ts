import type { PublicExamSummary } from '@toan1/shared';
import { SITE_ORIGIN } from '../seo';

export const EXAM_INDEX_ROBOTS = 'index, follow, max-image-preview:large, max-snippet:-1';
export const EXAM_NOINDEX_ROBOTS = 'noindex, follow';

export interface ExamSeoMeta {
  indexable: boolean;
  robots: string;
  title: string;
  description: string;
  canonicalUrl: string;
}

export interface SeoElementLike {
  setAttribute(name: string, value: string): void;
}

export interface SeoHeadLike {
  appendChild(node: SeoElementLike): unknown;
}

export interface SeoDocumentLike {
  title: string;
  head?: SeoHeadLike | null;
  querySelector(selector: string): SeoElementLike | null;
  createElement(tagName: string): SeoElementLike;
}

function isDomDocument(doc: Document | SeoDocumentLike): doc is Document {
  return typeof Document !== 'undefined' && doc instanceof Document;
}

export function shouldIndexExam(
  exam: Pick<PublicExamSummary, 'isOfficialExam' | 'status'> | null | undefined,
): boolean {
  return Boolean(exam && exam.status === 'published' && exam.isOfficialExam === false);
}

export function buildExamCanonicalUrl(
  slug: string,
  options?: { isPeriodic?: boolean; origin?: string },
): string {
  const origin = (options?.origin ?? SITE_ORIGIN).replace(/\/+$/, '');
  const encoded = encodeURIComponent(slug.trim());
  const suffix = options?.isPeriodic ? '&source=periodic' : '';
  return `${origin}/thi-toan/lam-bai/?slug=${encoded}${suffix}`;
}

export function buildExamSeoMeta(
  exam: PublicExamSummary,
  options?: { isPeriodic?: boolean; origin?: string },
): ExamSeoMeta {
  const indexable = shouldIndexExam(exam);
  const robots = indexable ? EXAM_INDEX_ROBOTS : EXAM_NOINDEX_ROBOTS;
  const title = `${exam.title} | Thi Toán Online | TOAN1.COM`;
  const trimmedDesc = exam.description?.trim();
  const timeText = exam.timeLimitMinutes > 0 ? `${exam.timeLimitMinutes} phút` : 'tự do';
  const description =
    trimmedDesc && trimmedDesc.length > 0
      ? trimmedDesc
      : `Làm bài ${exam.title} (${exam.grade}, ${exam.questionCount} câu, ${timeText}) trực tuyến miễn phí trên TOAN1.COM.`;
  const canonicalUrl = buildExamCanonicalUrl(exam.slug, options);

  return {
    indexable,
    robots,
    title,
    description,
    canonicalUrl,
  };
}

function upsertMeta(
  doc: Document | SeoDocumentLike,
  selector: string,
  attrName: 'name' | 'property',
  attrValue: string,
  content: string,
): void {
  const existing = doc.querySelector(selector);
  if (existing) {
    existing.setAttribute('content', content);
    return;
  }
  if (!doc.head) return;
  if (isDomDocument(doc)) {
    const el = doc.createElement('meta');
    el.setAttribute(attrName, attrValue);
    el.setAttribute('content', content);
    doc.head.appendChild(el);
  } else {
    const el = doc.createElement('meta');
    el.setAttribute(attrName, attrValue);
    el.setAttribute('content', content);
    doc.head.appendChild(el);
  }
}

function upsertCanonical(doc: Document | SeoDocumentLike, href: string): void {
  const existing = doc.querySelector('link[rel="canonical"]');
  if (existing) {
    existing.setAttribute('href', href);
    return;
  }
  if (!doc.head) return;
  if (isDomDocument(doc)) {
    const el = doc.createElement('link');
    el.setAttribute('rel', 'canonical');
    el.setAttribute('href', href);
    doc.head.appendChild(el);
  } else {
    const el = doc.createElement('link');
    el.setAttribute('rel', 'canonical');
    el.setAttribute('href', href);
    doc.head.appendChild(el);
  }
}

export function applyExamSeoToDocument(
  doc: Document | SeoDocumentLike,
  meta: ExamSeoMeta | null,
): void {
  if (meta === null) {
    upsertMeta(doc, 'meta[name="robots"]', 'name', 'robots', EXAM_NOINDEX_ROBOTS);
    return;
  }

  doc.title = meta.title;
  upsertMeta(doc, 'meta[name="robots"]', 'name', 'robots', meta.robots);
  upsertMeta(doc, 'meta[name="description"]', 'name', 'description', meta.description);
  upsertCanonical(doc, meta.canonicalUrl);
  upsertMeta(doc, 'meta[property="og:title"]', 'property', 'og:title', meta.title);
  upsertMeta(
    doc,
    'meta[property="og:description"]',
    'property',
    'og:description',
    meta.description,
  );
  upsertMeta(doc, 'meta[property="og:url"]', 'property', 'og:url', meta.canonicalUrl);
  upsertMeta(doc, 'meta[name="twitter:title"]', 'name', 'twitter:title', meta.title);
  upsertMeta(
    doc,
    'meta[name="twitter:description"]',
    'name',
    'twitter:description',
    meta.description,
  );
}
