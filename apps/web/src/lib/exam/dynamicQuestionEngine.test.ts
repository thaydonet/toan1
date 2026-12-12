import { describe, expect, it } from 'vitest';
import {
  DynamicQuestionEngine,
  isDynamicQuestionTemplate,
  processDynamicQuestion,
} from './dynamicQuestionEngine';

describe('DynamicQuestionEngine', () => {
  it('detects explicit and implicit dynamic templates', () => {
    expect(isDynamicQuestionTemplate({ question: 'Tính $2 + 3$' })).toBe(false);
    expect(isDynamicQuestionTemplate({ question: 'Tính $2 + 3$', isDynamic: true })).toBe(true);
    expect(isDynamicQuestionTemplate({ question: 'Cho $a = !a:1:5!$' })).toBe(true);
    expect(isDynamicQuestionTemplate({ question: 'Kết quả ${tinh: 2 + 3}$' })).toBe(true);
    expect(isDynamicQuestionTemplate({ question: 'Dấu iff(!a! > 0, dương, âm)' })).toBe(true);
  });

  it('evaluates range, choice, exclusion, and HTML table dynamic questions from api.hoc.io.vn', () => {
    const template = {
      question:
        'Bảng thống kê sau ghi lại chiều cao:<table style="width:100%"><tr><th>$[!a:10:14!; {tinh: !a:10:14! + !d(2,3,4)!})$</th></tr></table>',
      option_a: '${tinh: 4*!d(2,3,4)!}$.',
      option_b: '${tinh: 5*!d(2,3,4)!}$.',
      option_c: '${tinh: 1.8*!d(4,6)!}$.',
      option_d: '${tinh: 6*!d(2,3,4)!}$.',
      correct_option: 'B',
      explanation:
        'Khoảng biến thiên là $R = {tinh: !a:10:14! + 5*!d(2,3,4)!} - !a:10:14! = {tinh: 5*!d(2,3,4)!}$.',
      isDynamic: true,
    };

    const result = processDynamicQuestion(template);
    const a = Number(result.variables.a);
    const d = Number(result.variables.d);

    expect(a).toBeGreaterThanOrEqual(10);
    expect(a).toBeLessThanOrEqual(14);
    expect([2, 3, 4]).toContain(d);
    expect(result.question).toContain(`$[${a}; ${a + d})$`);
    expect(result.question).toContain('<table style="width:100%">');
    expect(result.option_a).toBe(`$${4 * d}$.`);
    expect(result.option_b).toBe(`$${5 * d}$.`);
    expect(result.correct_option).toBe('B');
    expect(result.explanation).toContain(`= ${5 * d}$.`);
    expect(result.option_c).not.toContain('999999');
  });

  it('evaluates exclusions, frac(), latex(), iff(), and hidden assignments', () => {
    const engine = new DynamicQuestionEngine();
    const processed = engine.processQuestion({
      question:
        '!m={tinh: !a:2:4! + !b:2:5#!a!!}!Cho $!a:2:4!x + !b:2:5#!a!! = 0$. Tổng cố định ${tinh: latex(-3, 2)}$ và ${tinh: frac(-4, 2)}$, dạng iff(!m! > 4, lớn, nhỏ).',
      correct_option: '{tinh: frac(-!b!, !a!)}',
      explanation: 'Tổng $a+b = !m!$.',
    });

    const a = Number(processed.variables.a);
    const b = Number(processed.variables.b);
    const m = Number(processed.variables.m);

    expect(a).not.toBe(b);
    expect(m).toBe(a + b);
    expect(processed.question).not.toContain('!m=');
    expect(processed.question).toContain('-\\frac{3}{2}');
    expect(processed.question).toContain('-2');
    expect(processed.question).toContain(m > 4 ? 'lớn' : 'nhỏ');
    expect(processed.explanation).toContain(`= ${m}$.`);
  });

  it('produces identical output for identical seeds and varies across distinct seeds', () => {
    const template = {
      question:
        'Mẫu số liệu có khoảng $[!a:10:50!; {tinh: !a:10:50! + !d(2,3,5,7)!})$, nhân với !k:1:20!.',
      correct_option: '{tinh: !a! + !k!}',
      explanation: 'Giá trị $a=!a!, d=!d!, k=!k!$.',
      isDynamic: true,
    };

    const runA = processDynamicQuestion(template, { seed: 123456 });
    const runB = processDynamicQuestion(template, { seed: 123456 });
    expect(runA).toEqual(runB);

    const distinctOutputs = new Set<string>();
    for (let s = 1; s <= 10; s += 1) {
      distinctOutputs.add(processDynamicQuestion(template, { seed: s * 9973 }).question);
    }
    expect(distinctOutputs.size).toBeGreaterThan(1);
  });
});
