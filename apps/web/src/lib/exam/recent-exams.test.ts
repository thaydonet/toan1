import { describe, expect, it } from 'vitest';
import type { PublicExamSummary } from '@toan1/shared';
import { DEFAULT_RECENT_EXAMS_LIMIT, selectRecentExams } from './recent-exams.js';

function makeExam(index: number, overrides: Partial<PublicExamSummary> = {}): PublicExamSummary {
  const day = String(index).padStart(2, '0');
  return {
    id: `exam-${index}`,
    slug: `exam-${index}`,
    title: `Đề kiểm tra số ${index}`,
    description: `Mô tả đề ${index}`,
    grade: index % 2 === 0 ? 'Lớp 12' : 'Lớp 9',
    subject: 'Toán',
    sourceType: 'bank',
    questionCount: 20,
    mcqCount: 12,
    msqCount: 4,
    saCount: 4,
    tlCount: 0,
    timeLimitMinutes: 45,
    maxAttempts: 3,
    shuffleQuestions: true,
    shuffleOptions: true,
    showResultsMode: 'immediate',
    showCorrectAnswers: true,
    isOfficialExam: true,
    hasPassword: false,
    status: 'published',
    isPublic: true,
    createdBy: 'teacher-1',
    createdByName: 'Thầy Minh',
    viewCount: 0,
    createdAt: `2026-12-${day}T10:00:00.000Z`,
    updatedAt: `2026-12-${day}T10:00:00.000Z`,
    ...overrides,
  };
}

describe('selectRecentExams', () => {
  it('sorts newest-first by createdAt and caps to 10 items by default', () => {
    const exams = [
      makeExam(1),
      makeExam(14),
      makeExam(5),
      makeExam(12),
      makeExam(3),
      makeExam(11),
      makeExam(8),
      makeExam(2),
      makeExam(13),
      makeExam(7),
      makeExam(4),
      makeExam(9),
      makeExam(6),
      makeExam(10),
    ];

    const result = selectRecentExams(exams);
    expect(DEFAULT_RECENT_EXAMS_LIMIT).toBe(10);
    expect(result.totalMatched).toBe(14);
    expect(result.items).toHaveLength(10);
    expect(result.items.map((e) => e.id)).toEqual([
      'exam-14',
      'exam-13',
      'exam-12',
      'exam-11',
      'exam-10',
      'exam-9',
      'exam-8',
      'exam-7',
      'exam-6',
      'exam-5',
    ]);
  });

  it('returns all matched items when showAll is true', () => {
    const exams = Array.from({ length: 13 }, (_, idx) => makeExam(idx + 1));
    const result = selectRecentExams(exams, { showAll: true });
    expect(result.totalMatched).toBe(13);
    expect(result.items).toHaveLength(13);
    expect(result.items[0]?.id).toBe('exam-13');
    expect(result.items[12]?.id).toBe('exam-1');
  });

  it('combines gradeFilter and search query across title, description, grade, and author', () => {
    const exams = [
      makeExam(1, { title: 'Đề giữa kỳ 1', grade: 'Lớp 9', createdByName: 'Cô Lan' }),
      makeExam(2, { title: 'Đề ôn tập hàm số', grade: 'Lớp 12', createdByName: 'Thầy Minh' }),
      makeExam(3, {
        title: 'Đề hình học không gian',
        description: 'Chuyên đề khối đa diện',
        grade: 'Lớp 12',
        createdByName: 'Thầy Hùng',
      }),
      makeExam(4, { title: 'Đề cuối kỳ 1', grade: 'Lớp 12', createdByName: 'Cô Lan' }),
    ];

    const byGradeAndTitle = selectRecentExams(exams, {
      gradeFilter: 'Lớp 12',
      search: 'đa diện',
    });
    expect(byGradeAndTitle.totalMatched).toBe(1);
    expect(byGradeAndTitle.items[0]?.id).toBe('exam-3');

    const byAuthor = selectRecentExams(exams, {
      gradeFilter: 'Lớp 12',
      search: 'cô lan',
    });
    expect(byAuthor.totalMatched).toBe(1);
    expect(byAuthor.items[0]?.id).toBe('exam-4');
  });
});
