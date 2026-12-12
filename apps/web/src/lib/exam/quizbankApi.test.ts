import { describe, expect, it } from 'vitest';
import {
  detectGradeFromSubjectName,
  mapApiQuestionToQuizBankQuestion,
  normalizeMsqCorrectOption,
  sortQuizBankSubjects,
  toExamQuestion,
} from './quizbankApi';

describe('quizbankApi helpers', () => {
  it('maps MySQL question records and normalizes MSQ/tf types', () => {
    const tfMapped = mapApiQuestionToQuizBankQuestion({
      id: 9112,
      question_type_id: 194,
      type: 'tf',
      question_text: 'Xét tính đúng sai:',
      option_a: 'Ý a',
      option_b: 'Ý b',
      option_c: 'Ý c',
      option_d: 'Ý d',
      correct_option: 'AB',
      difficulty: 'medium',
      is_dynamic: 0,
      tags: '["thongke","toan12"]',
    });

    expect(tfMapped.type).toBe('msq');
    expect(tfMapped.tags).toEqual(['thongke', 'toan12']);
    expect(tfMapped.isDynamic).toBe(false);

    const examQ = toExamQuestion(tfMapped);
    expect(examQ.id).toBe('qb_9112');
    expect(examQ.type).toBe('msq');
    expect(examQ.correct_option).toBe('a,b');
  });

  it('normalizes MSQ correct_option formats consistently', () => {
    expect(normalizeMsqCorrectOption('AB')).toBe('a,b');
    expect(normalizeMsqCorrectOption('A, C, D')).toBe('a,c,d');
    expect(normalizeMsqCorrectOption('d,b')).toBe('b,d');
    expect(normalizeMsqCorrectOption('')).toBe('');
  });

  it('materializes dynamic questions when converting to ExamQuestion', () => {
    const raw = mapApiQuestionToQuizBankQuestion({
      id: 9104,
      question_type_id: 194,
      type: 'mcq',
      question_text: 'Mẫu có $!k(4,5,6)!$ nhóm với $n = {tinh: 2*!k(4,5,6)!}$.',
      option_a: 'A1',
      option_b: 'B1',
      option_c: 'C1',
      option_d: 'D1',
      correct_option: 'b',
      explanation: 'Giải với $k = !k!$.',
      is_dynamic: 1,
      subject_name: 'Toán 12',
    });

    expect(raw.isDynamic).toBe(true);
    const examQ = toExamQuestion(raw, { materializeDynamic: true });
    expect(examQ.question).not.toContain('!k');
    expect(examQ.question).not.toContain('{tinh:');
    expect(examQ.correct_option).toBe('B');
    expect(examQ.source).toContain('Toán 12');
    expect(examQ.bank_question_id).toBe(9104);
    expect(examQ.source_bank).toBe('hoc_io_vn');
    expect(examQ.is_dynamic).toBe(true);

    const rawTemplateQ = toExamQuestion(raw, { materializeDynamic: false });
    expect(rawTemplateQ.question).toContain('!k(4,5,6)!');
    expect(rawTemplateQ.question).toContain('{tinh: 2*!k(4,5,6)!}');
    expect(rawTemplateQ.bank_question_id).toBe(9104);
    expect(rawTemplateQ.source_bank).toBe('hoc_io_vn');
    expect(rawTemplateQ.is_dynamic).toBe(true);
  });

  it('sorts subjects Toán 12 -> Toán 11 -> Toán 10 -> Đề Toán TN THPT and detects grade', () => {
    const sorted = sortQuizBankSubjects([
      { id: 8, name: 'Đề Toán TN THPT', slug: 'de-toan-tn-thpt' },
      { id: 1, name: 'Toán 10', slug: 'toan-10' },
      { id: 3, name: 'Toán 12', slug: 'toan-12' },
      { id: 2, name: 'Toán 11', slug: 'toan-11' },
    ]);

    expect(sorted.map((s) => s.name)).toEqual(['Toán 12', 'Toán 11', 'Toán 10', 'Đề Toán TN THPT']);
    expect(detectGradeFromSubjectName('Toán 11')).toBe('Lớp 11');
    expect(detectGradeFromSubjectName('Đề Toán TN THPT')).toBe('Lớp 12');
  });
});
