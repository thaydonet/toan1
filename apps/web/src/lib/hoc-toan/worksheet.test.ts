import { describe, expect, it } from 'vitest';
import { primaryLearningCatalogs } from './service.js';
import { buildPrintableWorksheet } from './worksheet.js';

describe('buildPrintableWorksheet', () => {
  it('builds 10, 12, and 15 valid questions across all 5 primary grades', () => {
    for (const catalog of primaryLearningCatalogs) {
      for (const count of [10, 12, 15]) {
        const doc = buildPrintableWorksheet(catalog, {
          count,
          difficulty: 'mixed',
          seed: `test-g${catalog.grade}-n${count}`,
        });

        expect(doc.grade).toBe(catalog.grade);
        expect(doc.items).toHaveLength(count);

        const prompts = new Set<string>();
        for (const [idx, item] of doc.items.entries()) {
          expect(item.number).toBe(idx + 1);
          expect(item.prompt.trim().length).toBeGreaterThan(0);
          expect(item.correctAnswerText.trim().length).toBeGreaterThan(0);
          expect(item.correctIndex).toBeGreaterThanOrEqual(0);
          if (item.options.length > 0) {
            expect(item.correctIndex).toBeLessThan(item.options.length);
          }
          const normalized = item.prompt.trim().toLocaleLowerCase('vi');
          expect(prompts.has(normalized)).toBe(false);
          prompts.add(normalized);
        }
      }
    }
  });

  it('respects chapterSlug scope filtering and is deterministic by seed', () => {
    const grade5 = primaryLearningCatalogs[4]!;
    const targetChapter = grade5.chapters[1]!;

    const docA1 = buildPrintableWorksheet(grade5, {
      chapterSlug: targetChapter.slug,
      count: 10,
      difficulty: 'standard',
      seed: 'fixed-seed-1',
    });
    const docA2 = buildPrintableWorksheet(grade5, {
      chapterSlug: targetChapter.slug,
      count: 10,
      difficulty: 'standard',
      seed: 'fixed-seed-1',
    });
    const docB = buildPrintableWorksheet(grade5, {
      chapterSlug: targetChapter.slug,
      count: 10,
      difficulty: 'standard',
      seed: 'fixed-seed-2',
    });

    expect(docA1.scopeTitle).toBe(targetChapter.title);
    expect(docA1.items.map((i) => i.prompt)).toEqual(docA2.items.map((i) => i.prompt));
    expect(docA1.items).toHaveLength(10);
    expect(docB.items).toHaveLength(10);
    // Different seeds should produce a different order or set of questions
    expect(docA1.items.map((i) => i.id)).not.toEqual(docB.items.map((i) => i.id));
  });
});
