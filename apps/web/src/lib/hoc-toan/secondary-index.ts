import { curriculumData } from './thcs/curriculum';
import { navigation } from './thpt/navigation';
import type { ExternalChapterLink, ExternalGradeCatalog } from './catalog-helpers';

export interface SecondarySearchEntry {
  grade: number;
  level: 'thcs' | 'thpt';
  chapterTitle: string;
  number: number;
  title: string;
  url: string;
}

function parseLessonNumberAndTitle(
  rawTitle: string,
  fallback: number,
): {
  number: number;
  title: string;
  isReview: boolean;
} {
  const clean = rawTitle.replace(/\s*\(Demo\)\s*/g, '').trim();
  const isReview = /^Ôn\s+(tập\s+)?chương/i.test(clean);
  const m = clean.match(/^(?:CĐ\d+\s*-\s*)?Bài\s+(\d+)\s*[:.]\s*(.+)$/i);
  if (m) {
    return {
      number: Number.parseInt(m[1]!, 10),
      title: m[2]!.trim(),
      isReview,
    };
  }
  return { number: fallback, title: clean, isReview };
}

function buildThcsCatalogs(): ExternalGradeCatalog[] {
  const grades: Array<6 | 7 | 8 | 9> = [6, 7, 8, 9];
  return grades.map((grade) => {
    const cur = curriculumData[`lop${grade}`]!;
    const chapters: ExternalChapterLink[] = [];
    let chCounter = 0;

    cur.volumes.forEach((vol, volIdx) => {
      const volume = (volIdx === 0 ? 1 : 2) as 1 | 2;
      for (const ch of vol.chapters) {
        chCounter += 1;
        const lessons: ExternalChapterLink['lessons'] = [];
        let reviewTitle: string | undefined;
        let reviewUrl: string | undefined;

        ch.lessons.forEach((l, lIdx) => {
          const parsed = parseLessonNumberAndTitle(l.title, lIdx + 1);
          if (parsed.isReview) {
            reviewTitle = parsed.title;
            reviewUrl = l.href;
          } else {
            lessons.push({
              number: parsed.number,
              title: parsed.title,
              url: l.href,
            });
          }
        });

        chapters.push({
          slug: `lop-${grade}-chuong-${chCounter}`,
          number: chCounter,
          title: ch.title.replace(/^Chương\s+[IVX\d]+\s*:\s*/i, '').trim(),
          volume,
          unitLabel: 'Chương',
          lessons,
          ...(reviewTitle && reviewUrl ? { reviewTitle, reviewUrl } : {}),
        });
      }
    });

    return {
      grade,
      title: `Toán ${grade}`,
      textbook: 'Kết nối tri thức với cuộc sống',
      sourceLabel: 'toan1.com',
      portalUrl: '/hoc-toan/?cap=thcs',
      gradeUrl: `/hoc-toan/lop-${grade}/`,
      chapters,
    };
  });
}

function buildThptCatalogs(): ExternalGradeCatalog[] {
  const sorted = [...navigation].sort((a, b) => a.grade - b.grade);
  return sorted.map((nav) => {
    const grade = nav.grade;
    const chapters: ExternalChapterLink[] = [];
    const regularTotal = nav.chapters.filter((ch) => !ch.title.includes('Chuyên đề')).length;
    const splitVol1 = Math.ceil(regularTotal / 2);
    let regIdx = 0;
    let specIdx = 0;

    for (const ch of nav.chapters) {
      const isSpecial = ch.title.includes('Chuyên đề');
      let volume: 1 | 2 | 3;
      let number: number;
      let unitLabel: string;

      if (isSpecial) {
        specIdx += 1;
        volume = 3;
        number = specIdx;
        unitLabel = 'Chuyên đề';
      } else {
        regIdx += 1;
        volume = regIdx <= splitVol1 ? 1 : 2;
        number = regIdx;
        unitLabel = 'Chương';
      }

      const lessons: ExternalChapterLink['lessons'] = [];
      let reviewTitle: string | undefined;
      let reviewUrl: string | undefined;

      ch.lessons.forEach((l, lIdx) => {
        const href = `${nav.basePath}/${l.slug}/`;
        const parsed = parseLessonNumberAndTitle(l.title, lIdx + 1);
        if (parsed.isReview) {
          reviewTitle = parsed.title;
          reviewUrl = href;
        } else {
          lessons.push({
            number: parsed.number,
            title: parsed.title,
            url: href,
          });
        }
      });

      chapters.push({
        slug: isSpecial ? `lop-${grade}-chuyen-de-${number}` : `lop-${grade}-chuong-${number}`,
        number,
        title: ch.title
          .replace(/^📚\s*/, '')
          .replace(/^(?:Chương\s+[IVX\d]+|Chuyên đề\s+\d+)\s*:\s*/i, '')
          .trim(),
        volume,
        unitLabel,
        lessons,
        ...(reviewTitle && reviewUrl ? { reviewTitle, reviewUrl } : {}),
      });
    }

    return {
      grade,
      title: `Toán ${grade}`,
      textbook: 'Kết nối tri thức với cuộc sống',
      sourceLabel: 'toan1.com',
      portalUrl: '/hoc-toan/?cap=thpt',
      gradeUrl: `/hoc-toan/lop-${grade}/`,
      chapters,
    };
  });
}

export const thcsGradeCatalogs: ExternalGradeCatalog[] = buildThcsCatalogs();
export const thptGradeCatalogs: ExternalGradeCatalog[] = buildThptCatalogs();
export const secondaryGradeCatalogs: ExternalGradeCatalog[] = [
  ...thcsGradeCatalogs,
  ...thptGradeCatalogs,
];

export const secondarySearchEntries: SecondarySearchEntry[] = secondaryGradeCatalogs.flatMap(
  (cat) =>
    cat.chapters.flatMap((ch) => [
      ...ch.lessons.map((l) => ({
        grade: cat.grade,
        level: (cat.grade <= 9 ? 'thcs' : 'thpt') as 'thcs' | 'thpt',
        chapterTitle: ch.title,
        number: l.number,
        title: l.title,
        url: l.url,
      })),
      ...(ch.reviewUrl && ch.reviewTitle
        ? [
            {
              grade: cat.grade,
              level: (cat.grade <= 9 ? 'thcs' : 'thpt') as 'thcs' | 'thpt',
              chapterTitle: ch.title,
              number: 0,
              title: ch.reviewTitle,
              url: ch.reviewUrl,
            },
          ]
        : []),
    ]),
);

export const SECONDARY_PROGRESS_STORAGE_KEY = 'toan1:hoc-toan-secondary-progress:v1';
