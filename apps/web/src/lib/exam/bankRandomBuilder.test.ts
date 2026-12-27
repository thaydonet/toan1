import { describe, expect, it } from 'vitest';
import type { BankQuestionRecord, ExamQuestion } from '@toan1/shared';
import {
  computeTotalStats,
  getReplacementCandidates,
  groupD1BankQuestions,
  pickRandomQuestionsByMode,
  pickRandomReplacementQuestion,
  sortQuestionsByMode,
  validateSelectionConfig,
  type BankReplacementContext,
} from './bankRandomBuilder';

function makeSeededRng(seed = 12345): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

describe('bankRandomBuilder helpers', () => {
  it('computes total stats across multiple question types', () => {
    const stats = computeTotalStats({
      '10': { mcq: 4, msq: 2, sa: 1, tl: 0 },
      '20': { mcq: 3, msq: 1, sa: 2, tl: 1 },
      '30': { mcq: 0, msq: 0, sa: 0, tl: 0 },
    });

    expect(stats).toEqual({ mcq: 7, msq: 3, sa: 3, tl: 1, total: 14 });
  });

  it('validates selection counts against available counts', () => {
    const available = {
      '10': { mcq: 5, msq: 2, sa: 1, tl: 0 },
    };
    const names = { '10': 'Cực trị hàm số' };

    expect(
      validateSelectionConfig({ '10': { mcq: 5, msq: 2, sa: 1, tl: 0 } }, available, names),
    ).toBeNull();

    // Skips entries without cached availability or with zero selections
    expect(
      validateSelectionConfig(
        {
          '99': { mcq: 3, msq: 0, sa: 0, tl: 0 },
          '10': { mcq: 0, msq: 0, sa: 0, tl: 0 },
        },
        available,
        names,
      ),
    ).toBeNull();

    const errMcq = validateSelectionConfig(
      { '10': { mcq: 6, msq: 1, sa: 0, tl: 0 } },
      available,
      names,
    );
    expect(errMcq).toContain('Trắc nghiệm (MCQ)');
    expect(errMcq).toContain('Cực trị hàm số');
    expect(errMcq).toContain('5');

    const errTl = validateSelectionConfig(
      { '10': { mcq: 1, msq: 0, sa: 0, tl: 1 } },
      available,
      names,
    );
    expect(errTl).toContain('Tự luận (TL)');
    expect(errTl).toContain('0');
  });

  it('picks exact per-mode random questions without duplicates', () => {
    const pool = [
      { id: 1, type: 'mcq' as const },
      { id: 2, type: 'mcq' as const },
      { id: 3, type: 'mcq' as const },
      { id: 4, type: 'msq' as const },
      { id: 5, type: 'msq' as const },
      { id: 6, type: 'sa' as const },
      { id: 7, type: 'tl' as const },
    ];

    const picked1 = pickRandomQuestionsByMode(
      pool,
      { mcq: 2, msq: 1, sa: 1, tl: 0 },
      makeSeededRng(42),
    );
    const picked2 = pickRandomQuestionsByMode(
      pool,
      { mcq: 2, msq: 1, sa: 1, tl: 0 },
      makeSeededRng(42),
    );

    expect(picked1).toEqual(picked2);
    expect(picked1).toHaveLength(4);
    expect(picked1.filter((q) => q.type === 'mcq')).toHaveLength(2);
    expect(picked1.filter((q) => q.type === 'msq')).toHaveLength(1);
    expect(picked1.filter((q) => q.type === 'sa')).toHaveLength(1);
    expect(picked1.filter((q) => q.type === 'tl')).toHaveLength(0);
    expect(new Set(picked1.map((q) => q.id)).size).toBe(4);

    // Gracefully caps when wanted exceeds pool size
    const capped = pickRandomQuestionsByMode(
      pool,
      { mcq: 10, msq: 0, sa: 0, tl: 10 },
      makeSeededRng(99),
    );
    expect(capped.filter((q) => q.type === 'mcq')).toHaveLength(3);
    expect(capped.filter((q) => q.type === 'tl')).toHaveLength(1);
  });

  it('groups D1 bank questions by grade, term, lesson, and questionType with accurate counts', () => {
    const items: BankQuestionRecord[] = [
      {
        id: 'd1_1',
        grade: 'Toán 5',
        chapter: 'Học kỳ 1',
        lesson: 'Phân số',
        questionType: 'Cộng phân số',
        type: 'mcq',
        question: 'Q1',
        difficulty: 'easy',
        createdBy: 'u1',
        createdAt: '2026-01-01',
      },
      {
        id: 'd1_2',
        grade: 'Toán 5',
        chapter: 'Học kỳ 1',
        lesson: 'Phân số',
        questionType: 'Cộng phân số',
        type: 'sa',
        question: 'Q2',
        difficulty: 'medium',
        createdBy: 'u1',
        createdAt: '2026-01-01',
      },
      {
        id: 'd1_3',
        grade: 'Toán 5',
        chapter: 'Học kỳ 2',
        lesson: 'Hình hộp chữ nhật',
        type: 'tl',
        question: 'Q3',
        difficulty: 'hard',
        createdBy: 'u1',
        createdAt: '2026-01-01',
      },
      {
        id: 'd1_4',
        grade: 'Toán 8',
        chapter: 'Học kỳ 1',
        lesson: 'Hằng đẳng thức',
        type: 'msq',
        question: 'Q4',
        difficulty: 'medium',
        createdBy: 'u1',
        createdAt: '2026-01-01',
      },
    ];

    const grade5All = groupD1BankQuestions(items, { grade: 'Toán 5', term: 'all' });
    expect(grade5All).toHaveLength(2);
    expect(grade5All[0]?.title).toBe('Phân số — Cộng phân số');
    expect(grade5All[0]?.counts).toEqual({ mcq: 1, msq: 0, sa: 1, tl: 0 });
    expect(grade5All[1]?.title).toBe('Hình hộp chữ nhật');
    expect(grade5All[1]?.counts).toEqual({ mcq: 0, msq: 0, sa: 0, tl: 1 });

    const grade5Hk1 = groupD1BankQuestions(items, { grade: 'Toán 5', term: 'Học kỳ 1' });
    expect(grade5Hk1).toHaveLength(1);
    expect(grade5Hk1[0]?.items.map((i) => i.id)).toEqual(['d1_1', 'd1_2']);
  });

  it('picks a random replacement from the same group and same type without duplicating current questions', () => {
    const q1: ExamQuestion = { id: 'q1', type: 'mcq', question: 'MCQ 1' };
    const q2: ExamQuestion = { id: 'q2', type: 'mcq', question: 'MCQ 2' };
    const q3: ExamQuestion = { id: 'q3', type: 'mcq', question: 'MCQ 3' };
    const q4: ExamQuestion = { id: 'q4', type: 'msq', question: 'MSQ 1' };
    const q5: ExamQuestion = { id: 'q5', type: 'mcq', question: 'Other group MCQ' };

    const context: BankReplacementContext = {
      groupsByKey: {
        'd1:10': {
          key: 'd1:10',
          label: 'Cực trị hàm số',
          items: [q1, q2, q3, q4],
        },
        'd1:20': {
          key: 'd1:20',
          label: 'Tiệm cận',
          items: [q5],
        },
      },
      questionGroupById: {
        q1: 'd1:10',
        q2: 'd1:10',
        q4: 'd1:10',
        q5: 'd1:20',
      },
    };

    const currentExam = [q1, q2, q4, q5];

    // Only q3 is an unused MCQ in group d1:10
    const info = getReplacementCandidates(q1, currentExam, context);
    expect(info).toEqual({
      groupKey: 'd1:10',
      groupLabel: 'Cực trị hàm số',
      candidates: [q3],
    });

    const picked = pickRandomReplacementQuestion(q1, currentExam, context, makeSeededRng(7));
    expect(picked).toEqual({
      groupKey: 'd1:10',
      groupLabel: 'Cực trị hàm số',
      replacement: q3,
    });

    // q4 is the only MSQ in group d1:10 -> no alternatives
    expect(getReplacementCandidates(q4, currentExam, context)?.candidates).toEqual([]);
    expect(pickRandomReplacementQuestion(q4, currentExam, context)).toBeNull();

    // Unknown question (not from bank random) -> returns null
    const manualQ: ExamQuestion = { id: 'manual_1', type: 'mcq', question: 'Manual' };
    expect(getReplacementCandidates(manualQ, [...currentExam, manualQ], context)).toBeNull();
    expect(pickRandomReplacementQuestion(manualQ, [...currentExam, manualQ], context)).toBeNull();
  });

  it('sorts questions stably in order mcq -> msq -> sa -> tl', () => {
    const mixed: ExamQuestion[] = [
      { id: 'tl1', type: 'tl', question: 'TL 1' },
      { id: 'sa1', type: 'sa', question: 'SA 1' },
      { id: 'mcq1', type: 'mcq', question: 'MCQ 1' },
      { id: 'msq1', type: 'msq', question: 'MSQ 1' },
      { id: 'tl2', type: 'tl', question: 'TL 2' },
      { id: 'mcq2', type: 'mcq', question: 'MCQ 2' },
      { id: 'sa2', type: 'sa', question: 'SA 2' },
      { id: 'msq2', type: 'msq', question: 'MSQ 2' },
    ];

    expect(sortQuestionsByMode(mixed).map((q) => q.id)).toEqual([
      'mcq1',
      'mcq2',
      'msq1',
      'msq2',
      'sa1',
      'sa2',
      'tl1',
      'tl2',
    ]);
  });
});
