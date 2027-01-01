import { describe, expect, it } from 'vitest';
import type { AdminSubmissionSummary } from '@toan1/shared';
import {
  buildResultsCsv,
  buildResultsCsvFilename,
  formatDurationMinSec,
  formatVietnamDateTime,
  fromVietnamDateTimeLocalInput,
  toVietnamDateTimeLocalInput,
} from './formatters.js';

describe('exam formatters & CSV export', () => {
  it('formats timestamps strictly in Vietnam UTC+7 as dd/mm/yyyy:hh:mm:ss', () => {
    expect(formatVietnamDateTime('2026-12-11T07:50:55.000Z')).toBe('11/12/2026:14:50:55');
    // Day rollover from UTC 18:05:09 on Dec 11 -> Dec 12 01:05:09 +07
    expect(formatVietnamDateTime('2026-12-11T18:05:09.000Z')).toBe('12/12/2026:01:05:09');
    expect(formatVietnamDateTime('')).toBe('—');
    expect(formatVietnamDateTime(null)).toBe('—');
  });

  it('round-trips datetime-local values in Vietnam UTC+7', () => {
    const iso = fromVietnamDateTimeLocalInput('2026-12-11T14:30');
    expect(iso).toBe('2026-12-11T07:30:00.000Z');
    expect(toVietnamDateTimeLocalInput(iso)).toBe('2026-12-11T14:30');
  });

  it('formats duration in minutes and seconds', () => {
    expect(formatDurationMinSec(0)).toBe('0 phút 00 giây');
    expect(formatDurationMinSec(45)).toBe('0 phút 45 giây');
    expect(formatDurationMinSec(125)).toBe('2 phút 05 giây');
  });

  it('exports CSV with Số báo danh (STT) in the first column, min/sec duration, and VN timestamp', () => {
    const sample: AdminSubmissionSummary = {
      id: 'sub-1',
      examId: 'ex-1',
      examTitle: 'Đề thi học kỳ 1',
      examSlug: 'de-thi-hk1',
      userId: 'u-1',
      studentName: 'Nguyễn Văn An',
      studentEmail: 'an@toan1.com',
      studentClass: '12A1',
      studentCode: '024',
      tabSwitchCount: 1,
      score: 8.5,
      totalPoints: 10,
      percentage: 85,
      correctCount: 17,
      wrongCount: 3,
      unansweredCount: 0,
      totalQuestions: 20,
      status: 'submitted',
      gradingStatus: 'graded',
      attemptNumber: 1,
      timeSpentSeconds: 785,
      startedAt: 1796975455,
      submittedAt: '2026-12-11T07:50:55.000Z',
      createdAt: '2026-12-11T07:50:55.000Z',
    };

    const csv = buildResultsCsv([sample]);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    const lines = csv.slice(1).split('\n');
    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatch(/^"Số báo danh \(STT\)"/);
    expect(lines[1]).toMatch(/^"024","Nguyễn Văn An","12A1"/);
    expect(lines[1]).toContain('"13 phút 05 giây"');
    expect(lines[1]).toContain('"11/12/2026:14:50:55"');
  });

  it('builds CSV filenames from exam title with safe cross-platform sanitization', () => {
    const base: AdminSubmissionSummary = {
      id: 'sub-1',
      examId: 'ex-1',
      examTitle: 'Đề HK1 Toán 12',
      examSlug: 'de-hk1-toan-12',
      userId: 'u-1',
      studentName: 'A',
      studentEmail: 'a@toan1.com',
      studentClass: '12A1',
      studentCode: '001',
      tabSwitchCount: 0,
      score: 9,
      totalPoints: 10,
      percentage: 90,
      correctCount: 9,
      wrongCount: 1,
      unansweredCount: 0,
      totalQuestions: 10,
      status: 'submitted',
      gradingStatus: 'graded',
      attemptNumber: 1,
      timeSpentSeconds: 600,
      startedAt: 1796975455,
      submittedAt: '2026-12-11T07:50:55.000Z',
      createdAt: '2026-12-11T07:50:55.000Z',
    };
    const fixedDate = new Date('2026-12-31T18:00:00.000Z'); // 2027-01-01 in UTC+7

    expect(
      buildResultsCsvFilename({
        selectedExamTitle: '  Đề kiểm tra: Toán 11 / CHK1?  ',
        rows: [],
        date: fixedDate,
      }),
    ).toBe('Đề kiểm tra- Toán 11 - CHK1-.csv'.replace('-.csv', '.csv'));

    expect(
      buildResultsCsvFilename({
        selectedExamTitle: undefined,
        rows: [base, { ...base, id: 'sub-2' }],
        date: fixedDate,
      }),
    ).toBe('Đề HK1 Toán 12.csv');

    expect(
      buildResultsCsvFilename({
        selectedExamTitle: undefined,
        rows: [base, { ...base, id: 'sub-2', examId: 'ex-2', examTitle: 'Đề khác' }],
        date: fixedDate,
      }),
    ).toBe('ket-qua-thi-2027-01-01.csv');

    expect(
      buildResultsCsvFilename({
        selectedExamTitle: '///:::***',
        rows: [],
        date: fixedDate,
      }),
    ).toBe('ket-qua-thi-2027-01-01.csv');
  });
});
