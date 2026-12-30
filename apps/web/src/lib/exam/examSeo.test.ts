import type { PublicExamSummary } from '@toan1/shared';
import { describe, expect, it } from 'vitest';
import {
  EXAM_INDEX_ROBOTS,
  EXAM_NOINDEX_ROBOTS,
  applyExamSeoToDocument,
  buildExamCanonicalUrl,
  buildExamSeoMeta,
  shouldIndexExam,
  type SeoDocumentLike,
  type SeoElementLike,
} from './examSeo';

function makeExam(overrides: Partial<PublicExamSummary> = {}): PublicExamSummary {
  return {
    id: 'exam-1',
    slug: 'de-luyen-tap-toan-9',
    title: 'Đề luyện tập Toán 9',
    description: 'Ôn tập chương trình Toán 9.',
    grade: 'Lớp 9',
    subject: 'Toán',
    sourceType: 'bank',
    questionCount: 20,
    mcqCount: 20,
    msqCount: 0,
    saCount: 0,
    tlCount: 0,
    timeLimitMinutes: 45,
    maxAttempts: 0,
    shuffleQuestions: false,
    shuffleOptions: false,
    showResultsMode: 'immediate',
    showCorrectAnswers: true,
    isOfficialExam: false,
    hasPassword: false,
    status: 'published',
    isPublic: true,
    createdByName: 'Giáo viên',
    viewCount: 0,
    createdAt: '2026-12-30T00:00:00.000Z',
    updatedAt: '2026-12-30T00:00:00.000Z',
    ...overrides,
  };
}

interface MockEl extends SeoElementLike {
  tagName: string;
  attrs: Map<string, string>;
}

function createMockDocument() {
  const elements: MockEl[] = [];

  const createElement = (tagName: string): MockEl => {
    const attrs = new Map<string, string>();
    return {
      tagName: tagName.toLowerCase(),
      attrs,
      setAttribute(name: string, value: string) {
        attrs.set(name.toLowerCase(), value);
      },
    };
  };

  const querySelector = (selector: string): SeoElementLike | null => {
    const match = /^([a-z]+)\[([a-z]+)="([^"]+)"\]$/i.exec(selector);
    if (!match) return null;
    const [, tag, attr, val] = match;
    return (
      elements.find(
        (el) => el.tagName === tag!.toLowerCase() && el.attrs.get(attr!.toLowerCase()) === val,
      ) ?? null
    );
  };

  const doc: SeoDocumentLike = {
    title: 'Initial Title',
    head: {
      appendChild(node: SeoElementLike) {
        elements.push(node as MockEl);
        return node;
      },
    },
    querySelector,
    createElement,
  };

  const getAttr = (selector: string, attr: string): string | undefined => {
    const el = querySelector(selector) as MockEl | null;
    return el?.attrs.get(attr.toLowerCase());
  };

  return { doc, elements, getAttr };
}

describe('examSeo helpers', () => {
  it('determines indexability strictly from published practice exams', () => {
    expect(shouldIndexExam({ isOfficialExam: false, status: 'published' })).toBe(true);
    expect(shouldIndexExam({ isOfficialExam: true, status: 'published' })).toBe(false);
    expect(shouldIndexExam({ isOfficialExam: false, status: 'draft' })).toBe(false);
    expect(shouldIndexExam({ isOfficialExam: false, status: 'archived' })).toBe(false);
    expect(shouldIndexExam(null)).toBe(false);
    expect(shouldIndexExam(undefined)).toBe(false);
  });

  it('builds canonical URLs for D1 and periodic primary exams', () => {
    expect(buildExamCanonicalUrl('de-toan-12')).toBe(
      'https://toan1.com/thi-toan/lam-bai/?slug=de-toan-12',
    );
    expect(buildExamCanonicalUrl('lop-5-cuoi-nam', { isPeriodic: true })).toBe(
      'https://toan1.com/thi-toan/lam-bai/?slug=lop-5-cuoi-nam&source=periodic',
    );
    expect(buildExamCanonicalUrl('de co dau', { origin: 'https://toan1.com/' })).toBe(
      'https://toan1.com/thi-toan/lam-bai/?slug=de%20co%20dau',
    );
  });

  it('builds indexable metadata for practice and periodic exams and noindex for official exams', () => {
    const practiceMeta = buildExamSeoMeta(makeExam());
    expect(practiceMeta).toEqual({
      indexable: true,
      robots: EXAM_INDEX_ROBOTS,
      title: 'Đề luyện tập Toán 9 | Thi Toán Online | TOAN1.COM',
      description: 'Ôn tập chương trình Toán 9.',
      canonicalUrl: 'https://toan1.com/thi-toan/lam-bai/?slug=de-luyen-tap-toan-9',
    });

    const periodicMeta = buildExamSeoMeta(
      makeExam({ slug: 'lop-4-cuoi-nam', description: undefined, timeLimitMinutes: 0 }),
      { isPeriodic: true },
    );
    expect(periodicMeta.indexable).toBe(true);
    expect(periodicMeta.robots).toBe(EXAM_INDEX_ROBOTS);
    expect(periodicMeta.canonicalUrl).toBe(
      'https://toan1.com/thi-toan/lam-bai/?slug=lop-4-cuoi-nam&source=periodic',
    );
    expect(periodicMeta.description).toBe(
      'Làm bài Đề luyện tập Toán 9 (Lớp 9, 20 câu, tự do) trực tuyến miễn phí trên TOAN1.COM.',
    );

    const officialMeta = buildExamSeoMeta(
      makeExam({ slug: 'ca-thi-chinh-thuc', isOfficialExam: true }),
    );
    expect(officialMeta.indexable).toBe(false);
    expect(officialMeta.robots).toBe(EXAM_NOINDEX_ROBOTS);
  });

  it('applies SEO metadata and noindex state to a document mock', () => {
    const { doc, getAttr } = createMockDocument();

    const practiceMeta = buildExamSeoMeta(makeExam());
    applyExamSeoToDocument(doc, practiceMeta);
    expect(doc.title).toBe(practiceMeta.title);
    expect(getAttr('meta[name="robots"]', 'content')).toBe(EXAM_INDEX_ROBOTS);
    expect(getAttr('meta[name="description"]', 'content')).toBe(practiceMeta.description);
    expect(getAttr('link[rel="canonical"]', 'href')).toBe(practiceMeta.canonicalUrl);
    expect(getAttr('meta[property="og:title"]', 'content')).toBe(practiceMeta.title);
    expect(getAttr('meta[property="og:description"]', 'content')).toBe(practiceMeta.description);
    expect(getAttr('meta[property="og:url"]', 'content')).toBe(practiceMeta.canonicalUrl);
    expect(getAttr('meta[name="twitter:title"]', 'content')).toBe(practiceMeta.title);
    expect(getAttr('meta[name="twitter:description"]', 'content')).toBe(practiceMeta.description);

    const officialMeta = buildExamSeoMeta(
      makeExam({ title: 'Ca thi HK1', slug: 'ca-thi-hk1', isOfficialExam: true }),
    );
    applyExamSeoToDocument(doc, officialMeta);
    expect(doc.title).toBe('Ca thi HK1 | Thi Toán Online | TOAN1.COM');
    expect(getAttr('meta[name="robots"]', 'content')).toBe(EXAM_NOINDEX_ROBOTS);

    const { doc: errDoc, getAttr: getErrAttr } = createMockDocument();
    applyExamSeoToDocument(errDoc, null);
    expect(getErrAttr('meta[name="robots"]', 'content')).toBe(EXAM_NOINDEX_ROBOTS);
  });
});
