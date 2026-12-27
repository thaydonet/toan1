import { describe, expect, it } from 'vitest';
import {
  EDUCATION_LEVELS,
  allLearningLessons,
  getExternalGradeCatalog,
  getLearningCatalog,
  getLessonQuizQuestions,
  getLevelForGrade,
  gradeLearningEvent,
  learningCatalogs,
  lessonPath,
  mergeLearningEvents,
  primaryLearningCatalogs,
  questionsForTarget,
  summarizeLearning,
  thcsExternalCatalogs,
  thptExternalCatalogs,
  type LearningEvent,
} from './service.js';

describe('hoc-toan service', () => {
  it('loads all 5 Primary catalogs (Grades 1–5) and configures all 3 levels as local', () => {
    expect(EDUCATION_LEVELS.map((l) => l.id)).toEqual(['tieu-hoc', 'thcs', 'thpt']);
    expect(EDUCATION_LEVELS[0]?.mode).toBe('local');
    expect(EDUCATION_LEVELS[1]?.mode).toBe('local');
    expect(EDUCATION_LEVELS[2]?.mode).toBe('local');

    expect(primaryLearningCatalogs).toHaveLength(5);
    expect(learningCatalogs).toHaveLength(5);

    const g1 = getLearningCatalog(1);
    const g2 = getLearningCatalog(2);
    const g3 = getLearningCatalog(3);
    const g4 = getLearningCatalog(4);
    const g5 = getLearningCatalog(5);

    expect(g1?.chapters.flatMap((c) => c.lessons)).toHaveLength(41);
    expect(g2?.chapters.flatMap((c) => c.lessons)).toHaveLength(75);
    expect(g3?.chapters.flatMap((c) => c.lessons)).toHaveLength(81);
    expect(g4?.chapters.flatMap((c) => c.lessons)).toHaveLength(73);
    expect(g5?.chapters.flatMap((c) => c.lessons)).toHaveLength(75);
    expect(allLearningLessons).toHaveLength(345);
  });

  it('provides at least 5 valid quiz questions per lesson and 10 per chapter across all local grades', () => {
    const seenLessonSlugs = new Set<string>();
    const seenQuestionIds = new Set<string>();

    for (const catalog of learningCatalogs) {
      let expectedNum = 1;
      for (const chapter of catalog.chapters) {
        const chapterPool = questionsForTarget(`chuong-${chapter.slug}`);
        expect(chapterPool.length).toBeGreaterThanOrEqual(10);

        for (const lesson of chapter.lessons) {
          expect(lesson.number).toBe(expectedNum);
          expectedNum += 1;

          expect(seenLessonSlugs.has(lesson.slug)).toBe(false);
          seenLessonSlugs.add(lesson.slug);

          const pool = getLessonQuizQuestions(lesson);
          expect(pool.length).toBeGreaterThanOrEqual(5);

          for (const q of pool) {
            expect(seenQuestionIds.has(q.id)).toBe(false);
            seenQuestionIds.add(q.id);
            expect(q.options.length).toBeGreaterThanOrEqual(2);
            expect(new Set(q.options).size).toBe(q.options.length);
            expect(q.correct).toBeGreaterThanOrEqual(0);
            expect(q.correct).toBeLessThan(q.options.length);
          }
        }
      }
    }
  });

  it('loads THCS (6–9) and THPT (10–12) as local /hoc-toan/ catalogs on toan1.com', () => {
    expect(thcsExternalCatalogs.map((c) => c.grade)).toEqual([6, 7, 8, 9]);
    expect(thptExternalCatalogs.map((c) => c.grade)).toEqual([10, 11, 12]);

    for (const g of [6, 7, 8, 9]) {
      expect(getLearningCatalog(g)).toBeUndefined();
      expect(getLevelForGrade(g)).toBe('thcs');
    }
    for (const g of [10, 11, 12]) {
      expect(getLearningCatalog(g)).toBeUndefined();
      expect(getLevelForGrade(g)).toBe('thpt');
    }

    expect(
      getExternalGradeCatalog(6)?.chapters.flatMap((c) => c.lessons).length,
    ).toBeGreaterThanOrEqual(40);
    expect(
      getExternalGradeCatalog(7)?.chapters.flatMap((c) => c.lessons).length,
    ).toBeGreaterThanOrEqual(35);
    expect(
      getExternalGradeCatalog(8)?.chapters.flatMap((c) => c.lessons).length,
    ).toBeGreaterThanOrEqual(35);
    expect(
      getExternalGradeCatalog(9)?.chapters.flatMap((c) => c.lessons).length,
    ).toBeGreaterThanOrEqual(30);

    expect(
      getExternalGradeCatalog(10)?.chapters.flatMap((c) => c.lessons).length,
    ).toBeGreaterThanOrEqual(30);
    expect(
      getExternalGradeCatalog(11)?.chapters.flatMap((c) => c.lessons).length,
    ).toBeGreaterThanOrEqual(40);
    expect(
      getExternalGradeCatalog(12)?.chapters.flatMap((c) => c.lessons).length,
    ).toBeGreaterThanOrEqual(25);

    for (const cat of thcsExternalCatalogs) {
      expect(cat.portalUrl).toBe('/hoc-toan/?cap=thcs');
      expect(cat.gradeUrl).toBe(`/hoc-toan/lop-${cat.grade}/`);
      for (const ch of cat.chapters) {
        if (ch.reviewUrl) {
          expect(ch.reviewUrl.startsWith(`/hoc-toan/lop-${cat.grade}/`)).toBe(true);
          expect(ch.reviewUrl.endsWith('/')).toBe(true);
        }
        for (const lesson of ch.lessons) {
          expect(lesson.url.startsWith(`/hoc-toan/lop-${cat.grade}/`)).toBe(true);
          expect(lesson.url.endsWith('/')).toBe(true);
        }
      }
    }

    for (const cat of thptExternalCatalogs) {
      expect(cat.portalUrl).toBe('/hoc-toan/?cap=thpt');
      expect(cat.gradeUrl).toBe(`/hoc-toan/lop-${cat.grade}/`);
      expect(cat.chapters.some((c) => c.volume === 1)).toBe(true);
      expect(cat.chapters.some((c) => c.volume === 2)).toBe(true);
      expect(cat.chapters.some((c) => c.volume === 3)).toBe(true);
      for (const ch of cat.chapters) {
        if (ch.reviewUrl) {
          expect(ch.reviewUrl.startsWith(`/hoc-toan/lop-${cat.grade}/`)).toBe(true);
          expect(ch.reviewUrl.endsWith('/')).toBe(true);
        }
        for (const lesson of ch.lessons) {
          expect(lesson.url.startsWith(`/hoc-toan/lop-${cat.grade}/`)).toBe(true);
          expect(lesson.url.endsWith('/')).toBe(true);
        }
      }
    }
  });

  it('resolves lesson and chapter paths under /hoc-toan/ for Primary grades', () => {
    const g1Ch = getLearningCatalog(1)!.chapters[0]!;
    const g1First = g1Ch.lessons[0]!;
    const g5First = getLearningCatalog(5)!.chapters[0]!.lessons[0]!;
    expect(lessonPath(g1First.slug)).toBe(`/hoc-toan/lop-1/${g1First.slug}/`);
    expect(lessonPath(`chuong-${g1Ch.slug}`)).toBe(`/hoc-toan/lop-1/chuong-${g1Ch.slug}/`);
    expect(lessonPath(g5First.slug)).toBe(`/hoc-toan/lop-5/${g5First.slug}/`);
  });

  it('grades events, filters malformed entries, and summarizes lesson progress', () => {
    const lesson = allLearningLessons[0];
    expect(lesson).toBeDefined();
    if (!lesson) return;

    const pool = getLessonQuizQuestions(lesson);
    const allCorrectAnswers = Object.fromEntries(pool.map((q) => [q.id, q.correct]));
    const wrongAnswers = Object.fromEntries(
      pool.map((q) => [q.id, (q.correct + 1) % q.options.length]),
    );

    const readEvent: LearningEvent = {
      id: 'evt-read',
      target: lesson.slug,
      kind: 'read',
      createdAt: '2026-12-01T10:00:00.000Z',
    };
    const lowCheckEvent: LearningEvent = {
      id: 'evt-check-low',
      target: lesson.slug,
      kind: 'check',
      createdAt: '2026-12-01T10:05:00.000Z',
      questionIds: pool.map((q) => q.id),
      answers: wrongAnswers,
    };
    const passCheckEvent: LearningEvent = {
      id: 'evt-check-pass',
      target: lesson.slug,
      kind: 'check',
      createdAt: '2026-12-01T10:10:00.000Z',
      questionIds: pool.map((q) => q.id),
      answers: allCorrectAnswers,
    };
    const malformedEvent = {
      id: 'evt-bad',
      target: 'non-existent-lesson',
      kind: 'check',
      createdAt: '2026-12-01T10:12:00.000Z',
      questionIds: ['missing'],
      answers: {},
    } as LearningEvent;

    const gradedPass = gradeLearningEvent(passCheckEvent);
    expect(gradedPass.percentage).toBe(100);
    expect(gradedPass.correct).toBe(pool.length);

    const merged = mergeLearningEvents(
      [passCheckEvent, malformedEvent],
      [readEvent, lowCheckEvent],
    );
    expect(merged.map((e) => e.id)).toEqual(['evt-read', 'evt-check-low', 'evt-check-pass']);

    const lowSummary = summarizeLearning([readEvent, lowCheckEvent], lesson.slug);
    expect(lowSummary.read).toBe(true);
    expect(lowSummary.completed).toBe(false);
    expect(lowSummary.needsReview).toBe(true);
    expect(lowSummary.latest).toBe(0);

    const passSummary = summarizeLearning(merged, lesson.slug);
    expect(passSummary.completed).toBe(true);
    expect(passSummary.needsReview).toBe(false);
    expect(passSummary.best).toBe(100);
  });

  it('allows completing a lesson by submitting only role=check questions and grading practice', () => {
    const lesson = allLearningLessons[0]!;
    const pool = getLessonQuizQuestions(lesson);
    const practiceQs = pool.filter((q) => q.role === 'practice');
    const checkQs = pool.filter((q) => (q.role ?? 'both') !== 'practice');

    expect(practiceQs.length).toBeGreaterThanOrEqual(1);
    expect(checkQs.length).toBeGreaterThanOrEqual(5);

    const practiceEvent: LearningEvent = {
      id: 'evt-prac-1',
      target: lesson.slug,
      kind: 'practice',
      createdAt: '2026-12-13T08:00:00.000Z',
      questionIds: practiceQs.map((q) => q.id),
      answers: Object.fromEntries(practiceQs.map((q) => [q.id, q.correct])),
    };
    expect(gradeLearningEvent(practiceEvent).percentage).toBe(100);

    const readEvent: LearningEvent = {
      id: 'evt-read-1',
      target: lesson.slug,
      kind: 'read',
      createdAt: '2026-12-13T08:01:00.000Z',
    };
    const checkEvent: LearningEvent = {
      id: 'evt-check-1',
      target: lesson.slug,
      kind: 'check',
      createdAt: '2026-12-13T08:02:00.000Z',
      questionIds: checkQs.map((q) => q.id),
      answers: Object.fromEntries(checkQs.map((q) => [q.id, q.correct])),
    };

    const summary = summarizeLearning([readEvent, practiceEvent, checkEvent], lesson.slug);
    expect(summary.completed).toBe(true);
    expect(summary.best).toBe(100);
  });
});
