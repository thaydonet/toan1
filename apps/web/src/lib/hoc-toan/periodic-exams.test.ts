import { describe, expect, it } from 'vitest';
import {
  buildLocalPeriodicAttempt,
  findPeriodicExamBySlug,
  getPeriodicExamsByGrade,
  gradeLocalPeriodicAttempt,
  hocToanPeriodicUrl,
  isPeriodicExamSlug,
  listAllPeriodicExams,
  periodicExamRunnerUrl,
  periodicExamToPublicSummary,
  thiToanPeriodicUrl,
} from './periodic-exams.js';

describe('periodic-exams bridge', () => {
  it('loads all 20 periodic exams across grades 1-5 with valid 4-option MCQs', () => {
    const all = listAllPeriodicExams();
    expect(all).toHaveLength(20);

    const slugs = new Set<string>();
    for (const grade of [1, 2, 3, 4, 5] as const) {
      const byGrade = all.filter((e) => e.grade === grade);
      expect(byGrade).toHaveLength(4);
      for (const exam of byGrade) {
        expect(isPeriodicExamSlug(exam.slug)).toBe(true);
        expect(slugs.has(exam.slug)).toBe(false);
        slugs.add(exam.slug);
        expect(exam.questions).toHaveLength(10);
        for (const q of exam.questions) {
          expect(q.type).toBe('mcq');
          expect(q.option_a?.trim().length).toBeGreaterThan(0);
          expect(q.option_b?.trim().length).toBeGreaterThan(0);
          expect(q.option_c?.trim().length).toBeGreaterThan(0);
          expect(q.option_d?.trim().length).toBeGreaterThan(0);
          expect(['A', 'B', 'C', 'D']).toContain(q.correct_option);
        }
        expect(findPeriodicExamBySlug(exam.slug)?.slug).toBe(exam.slug);
      }
    }
  });

  it('builds public summaries, attempts, URLs, and grades answers accurately', () => {
    const entry = findPeriodicExamBySlug('lop-5-cuoi-nam');
    expect(entry).toBeDefined();
    if (!entry) return;

    const summary = periodicExamToPublicSummary(entry);
    expect(summary.isOfficialExam).toBe(false);
    expect(summary.grade).toBe('Lớp 5');
    expect(summary.questionCount).toBe(10);

    const attempt = buildLocalPeriodicAttempt(entry);
    expect(attempt.practiceMode).toBe(true);
    expect(attempt.questions).toHaveLength(10);
    expect(attempt.deadlineAt).toBe(attempt.startedAt + entry.duration * 60);

    // All correct
    const allCorrectAnswers = Object.fromEntries(
      entry.questions.map((q) => [q.id, q.correct_option ?? 'A']),
    );
    const fullGrade = gradeLocalPeriodicAttempt(entry, allCorrectAnswers, attempt.startedAt - 60);
    expect(fullGrade.score).toBe(10);
    expect(fullGrade.percentage).toBe(100);
    expect(fullGrade.correctCount).toBe(10);
    expect(fullGrade.wrongCount).toBe(0);
    expect(fullGrade.unansweredCount).toBe(0);

    // Partial: 3 correct, 2 wrong, 5 blank
    const partialAnswers: Record<string, string> = {};
    entry.questions.slice(0, 3).forEach((q) => {
      partialAnswers[q.id] = q.correct_option ?? 'A';
    });
    entry.questions.slice(3, 5).forEach((q) => {
      partialAnswers[q.id] = q.correct_option === 'A' ? 'B' : 'A';
    });
    const partialGrade = gradeLocalPeriodicAttempt(entry, partialAnswers, attempt.startedAt - 30);
    expect(partialGrade.score).toBe(3);
    expect(partialGrade.percentage).toBe(30);
    expect(partialGrade.correctCount).toBe(3);
    expect(partialGrade.wrongCount).toBe(2);
    expect(partialGrade.unansweredCount).toBe(5);

    // Blank
    const blankGrade = gradeLocalPeriodicAttempt(entry, {}, attempt.startedAt);
    expect(blankGrade.score).toBe(0);
    expect(blankGrade.unansweredCount).toBe(10);

    expect(periodicExamRunnerUrl('lop-5-cuoi-nam')).toBe(
      '/thi-toan/lam-bai/?slug=lop-5-cuoi-nam&source=periodic',
    );
    expect(getPeriodicExamsByGrade(5)).toHaveLength(4);
    expect(getPeriodicExamsByGrade(6)).toHaveLength(0);
    expect(hocToanPeriodicUrl(5)).toBe('/hoc-toan/?lop=5#de-dinh-ki');
    expect(hocToanPeriodicUrl()).toBe('/hoc-toan/#de-dinh-ki');
    expect(thiToanPeriodicUrl(5)).toBe('/hoc-toan/?lop=5#de-dinh-ki');
  });
});
