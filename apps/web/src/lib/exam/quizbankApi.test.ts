import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearQuizBankTypeCountsCache,
  detectGradeFromSubjectName,
  fetchAllQuizBankQuestionsByType,
  fetchQuizBankTypeCounts,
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
    expect(examQ.id).toBe('9112');
    expect(examQ.type).toBe('msq');
    expect(examQ.correct_option).toBe('a,b');
    expect(examQ.source_bank).toBe('d1');
    expect(examQ.source).toBe('Ngân hàng D1');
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
    expect(examQ.source).toContain('Ngân hàng D1 · Toán 12');
    expect(examQ.bank_question_id).toBe(9104);
    expect(examQ.source_bank).toBe('d1');
    expect(examQ.is_dynamic).toBe(true);

    const rawTemplateQ = toExamQuestion(raw, { materializeDynamic: false });
    expect(rawTemplateQ.question).toContain('!k(4,5,6)!');
    expect(rawTemplateQ.question).toContain('{tinh: 2*!k(4,5,6)!}');
    expect(rawTemplateQ.bank_question_id).toBe(9104);
    expect(rawTemplateQ.source_bank).toBe('d1');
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

describe('quizbankApi counts and pagination helpers', () => {
  afterEach(() => {
    clearQuizBankTypeCountsCache();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('uses by_type fast path with per_page=1 and caches result', async () => {
    const requestedUrls: string[] = [];
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      requestedUrls.push(String(input));
      return new Response(
        JSON.stringify({
          success: true,
          data: [{ id: 1, question_type_id: 77, type: 'mcq', question_text: 'Q1' }],
          by_type: { mcq: 12, msq: 3, sa: 2, tl: 1 },
          pagination: { total: 18, current_page: 1, per_page: 1 },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const first = await fetchQuizBankTypeCounts(77);
    const second = await fetchQuizBankTypeCounts(77);

    expect(first).toEqual({ mcq: 12, msq: 3, sa: 2, tl: 1 });
    expect(second).toEqual(first);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(requestedUrls[0]).toContain(
      '/api/v1/quizbank/question-types/77/questions?page=1&per_page=1',
    );
  });

  it('falls back to counting fetched questions when by_type is missing', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('per_page=1')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: [{ id: 1, question_type_id: 88, type: 'mcq', question_text: 'Q1' }],
            pagination: { total: 3, current_page: 1, per_page: 1 },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      return new Response(
        JSON.stringify({
          success: true,
          data: [
            { id: 1, question_type_id: 88, type: 'mcq', question_text: 'Q1' },
            { id: 2, question_type_id: 88, type: 'tf', question_text: 'Q2', correct_option: 'AB' },
            { id: 3, question_type_id: 88, type: 'sa', question_text: 'Q3' },
          ],
          pagination: { total: 3, current_page: 1, per_page: 100 },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const counts = await fetchQuizBankTypeCounts(88);
    expect(counts).toEqual({ mcq: 1, msq: 1, sa: 1, tl: 0 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('paginates multiple per_page=100 pages when total exceeds 100 and caps at maxQuestions', async () => {
    const makeRows = (startId: number, count: number) =>
      Array.from({ length: count }, (_, idx) => ({
        id: startId + idx,
        question_type_id: 99,
        type: 'mcq' as const,
        question_text: `Q${startId + idx}`,
      }));

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('page=1&')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: makeRows(1, 100),
            pagination: { total: 240, current_page: 1, per_page: 100 },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      if (url.includes('page=2&')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: makeRows(101, 100),
            pagination: { total: 240, current_page: 2, per_page: 100 },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        );
      }
      return new Response(
        JSON.stringify({
          success: true,
          data: makeRows(201, 40),
          pagination: { total: 240, current_page: 3, per_page: 100 },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const all = await fetchAllQuizBankQuestionsByType(99, 220);
    expect(all).toHaveLength(220);
    expect(all[0]?.id).toBe(1);
    expect(all[219]?.id).toBe(220);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});
