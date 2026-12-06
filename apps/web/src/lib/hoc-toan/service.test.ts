import { describe, expect, it } from 'vitest';
import {
  allLearningLessons,
  getLearningCatalog,
  getLessonQuizQuestions,
  gradeLearningEvent,
  learningCatalogs,
  lessonPath,
  mergeLearningEvents,
  questionsForTarget,
  summarizeLearning,
  type LearningEvent,
} from './service.js';

describe('hoc-toan service', () => {
  it('loads all 3 THPT catalogs with expected chapter and lesson counts', () => {
    expect(learningCatalogs).toHaveLength(3);

    const g12 = getLearningCatalog(12);
    const g11 = getLearningCatalog(11);
    const g10 = getLearningCatalog(10);

    expect(g12?.chapters.flatMap((c) => c.lessons)).toHaveLength(19);
    expect(g11?.chapters.flatMap((c) => c.lessons)).toHaveLength(33);
    expect(g10?.chapters.flatMap((c) => c.lessons)).toHaveLength(27);
    expect(allLearningLessons).toHaveLength(79);
  });

  it('provides at least 5 quiz questions for every lesson and 10 for every chapter', () => {
    for (const catalog of learningCatalogs) {
      for (const chapter of catalog.chapters) {
        const chapterPool = questionsForTarget(`chuong-${chapter.slug}`);
        expect(chapterPool.length).toBeGreaterThanOrEqual(10);

        for (const lesson of chapter.lessons) {
          const pool = getLessonQuizQuestions(lesson);
          expect(pool.length).toBeGreaterThanOrEqual(5);
        }
      }
    }
  });

  it('resolves lesson, skill, chapter, and alias paths under /hoc-toan/', () => {
    expect(lessonPath('tinh-don-dieu')).toBe('/hoc-toan/lop-12/tinh-don-dieu/');
    expect(lessonPath('cuc-tri')).toBe('/hoc-toan/lop-12/tinh-don-dieu/');
    expect(lessonPath('cong-thuc-bayes')).toBe('/hoc-toan/lop-12/xac-suat-toan-phan/');
    expect(lessonPath('lop-11-day-so')).toBe('/hoc-toan/lop-11/lop-11-day-so/');
    expect(lessonPath('chuong-ung-dung-dao-ham')).toBe('/hoc-toan/lop-12/chuong-ung-dung-dao-ham/');
    expect(lessonPath('lop-10-menh-de')).toBe('/hoc-toan/lop-10/lop-10-menh-de/');
  });

  it('grades events, filters malformed entries, and summarizes lesson progress', () => {
    const lesson = allLearningLessons.find((l) => l.slug === 'vecto-khong-gian');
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
});
