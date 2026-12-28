import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { BankQuestionRecord } from '@toan1/shared';
import {
  buildD1BankImportPayload,
  buildD1SidebarTree,
  d1RecordToQuizBankQuestion,
  detectGradeAndChapterFromText,
  formatDangToanToLessonName,
  parseD1BankImportJson,
} from './d1BankImport';
import { toExamQuestion } from './quizbankApi';

describe('d1BankImport helpers', () => {
  it('detects grade and term accurately without misclassifying Giữa học kỳ', () => {
    expect(detectGradeAndChapterFromText('Đề thi Toán 9 Cuối học kỳ I 2026')).toEqual({
      grade: 'Toán 9',
      chapter: 'Học kỳ 1',
    });
    expect(detectGradeAndChapterFromText('toan-9-ghk2-ham-so')).toEqual({
      grade: 'Toán 9',
      chapter: 'Giữa học kỳ 2',
    });
    expect(detectGradeAndChapterFromText('Đề Toán 7 Học kỳ II')).toEqual({
      grade: 'Toán 7',
      chapter: 'Học kỳ 2',
    });
  });

  it('parses d:\\toan1\\toan-9-hk1-2026.json with all topics, types, and normalized MSQ answers', () => {
    const samplePath = resolve(__dirname, '../../../../..', 'toan-9-hk1-2026.json');
    const raw = readFileSync(samplePath, 'utf8');
    const parsed = parseD1BankImportJson(raw);

    expect(parsed.title).toBe('Đề thi Toán 9 Cuối học kỳ I 2026');
    expect(parsed.suggestedGrade).toBe('Toán 9');
    expect(parsed.suggestedChapter).toBe('Học kỳ 1');
    expect(parsed.counts).toEqual({
      total: 22,
      mcq: 12,
      msq: 2,
      sa: 4,
      tl: 4,
      dynamic: 0,
    });
    expect(parsed.topicSummary).toHaveLength(6);

    const msqFirst = parsed.questions.find((q) => q.type === 'msq');
    expect(msqFirst?.correct_option).toBe('a,c');

    const payload = buildD1BankImportPayload(parsed, {
      grade: 'Toán 9',
      chapter: 'Học kỳ 1',
      lesson: '',
      questionType: '',
    });

    expect(payload.grade).toBe('Toán 9');
    expect(payload.chapter).toBe('Học kỳ 1');
    expect(payload.source).toBe('Đề thi Toán 9 Cuối học kỳ I 2026');
    expect(payload.questions).toHaveLength(22);
    expect(payload.questions[0]?.lesson).toBe('Phương trình quy về bậc nhất');
    expect(payload.questions[0]?.questionType).toBe('toan-9-hk1-phuong-trinh-quy-ve-bac-nhat');

    const payloadFromFile = buildD1BankImportPayload(parsed, {
      grade: 'Toán 9',
      chapter: 'Học kỳ 1',
      lesson: '',
      questionType: '',
      source: 'toan-9-hk1-2026.json',
    });
    expect(payloadFromFile.source).toBe('toan-9-hk1-2026.json');

    const parsedCapitalTitle = parseD1BankImportJson(
      JSON.stringify({
        Title: 'Đề kiểm tra giữa kỳ 2',
        questions: [{ type: 'sa', question: '1+1=?', correct_option: '2' }],
      }),
    );
    expect(parsedCapitalTitle.title).toBe('Đề kiểm tra giữa kỳ 2');
    expect(
      buildD1BankImportPayload(parsedCapitalTitle, {
        grade: 'Toán 6',
        chapter: 'Học kỳ 2',
        lesson: '',
        questionType: '',
      }).source,
    ).toBe('Đề kiểm tra giữa kỳ 2');
  });

  it('handles explicit is_dynamic and forceDynamicAll when building D1 import payload', () => {
    const parsed = parseD1BankImportJson(
      JSON.stringify({
        questions: [
          {
            type: 'mcq',
            question: 'Tính $!a:2:5! + 1$',
            option_a: '3',
            option_b: '4',
            option_c: '5',
            option_d: '6',
            correct_option: 'A',
            is_dynamic: false,
            dang_toan: 'toan-6-hk1-so-tu-nhien',
          },
          {
            type: 'sa',
            question: 'Số liền sau của $5$ là:',
            correct_option: '6',
            is_dynamic: true,
          },
        ],
      }),
    );

    expect(parsed.counts.dynamic).toBe(2);
    expect(formatDangToanToLessonName('toan-6-hk1-so-tu-nhien')).toBe('So tu nhien');

    const forced = buildD1BankImportPayload(parsed, {
      grade: 'Toán 6',
      chapter: 'Học kỳ 1',
      lesson: 'Số tự nhiên',
      questionType: '',
      forceDynamicAll: true,
    });
    expect(forced.questions.every((q) => q.is_dynamic)).toBe(true);
    expect(forced.questions[0]?.lesson).toBe('Số tự nhiên');
  });

  it('converts D1 records into QuizBankQuestion & ExamQuestion and builds 4-level sidebar tree', () => {
    const records: BankQuestionRecord[] = [
      {
        id: '101',
        grade: 'Toán 9',
        chapter: 'Học kỳ 1',
        lesson: 'Đường tròn',
        questionType: 'toan-9-hk1-duong-tron',
        questionTypeId: 5,
        type: 'mcq',
        question: 'Tâm đối xứng của đường tròn là?',
        option_a: 'A',
        option_b: 'B',
        option_c: 'C',
        option_d: 'D',
        correct_option: 'B',
        difficulty: 'easy',
        isDynamic: true,
        source: 'toan-9-hk1-2026.json',
        createdBy: 'u1',
        createdAt: '2026-01-01',
      },
      {
        id: '102',
        grade: 'Toán 2',
        chapter: 'Học kỳ 1',
        lesson: 'Phép cộng',
        type: 'sa',
        question: '1 + 2 = ?',
        correct_option: '3',
        difficulty: 'easy',
        createdBy: 'u1',
        createdAt: '2026-01-01',
      },
    ];

    const mapped = d1RecordToQuizBankQuestion(records[0]!, 0);
    expect(mapped.sourceBank).toBe('d1');
    expect(mapped.rawId).toBe('101');
    expect(mapped.isDynamic).toBe(true);
    expect(mapped.source).toBe('toan-9-hk1-2026.json');

    const examQ = toExamQuestion(mapped, { materializeDynamic: false });
    expect(examQ.id).toBe('101');
    expect(examQ.source_bank).toBe('d1');
    expect(examQ.bank_question_id).toBe(101);
    expect(examQ.source).toContain('Ngân hàng D1');

    const tree = buildD1SidebarTree(records);
    expect(tree.map((g) => g.name)).toEqual(['Toán 2', 'Toán 9']);
    expect(tree[1]?.chapters[0]?.lessons[0]?.questionTypes[0]?.name).toBe('toan-9-hk1-duong-tron');
  });

  it('maps private teacher bank records to sourceBank=teacher and Ngân hàng GV source label', () => {
    const teacherRecord: BankQuestionRecord = {
      id: '202',
      grade: 'Toán 10',
      chapter: 'Học kỳ 1',
      lesson: 'Mệnh đề',
      type: 'sa',
      question: 'Số tự nhiên nhỏ nhất là?',
      correct_option: '0',
      difficulty: 'easy',
      source: 'teacher_private',
      bankScope: 'teacher',
      createdBy: 'gv1',
      createdAt: '2026-01-01',
    };

    const mapped = d1RecordToQuizBankQuestion(teacherRecord, 0);
    expect(mapped.sourceBank).toBe('teacher');

    const examQ = toExamQuestion(mapped, { materializeDynamic: false });
    expect(examQ.id).toBe('202');
    expect(examQ.source_bank).toBe('d1');
    expect(examQ.bank_question_id).toBe(202);
    expect(examQ.source).toContain('Ngân hàng GV');
  });
});
