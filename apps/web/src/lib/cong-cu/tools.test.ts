import { describe, expect, it } from 'vitest';
import { CALCULATOR_TOOLS } from './calculatorTools.js';
import { jsonToExTex, readExTexJson, texToExJson } from './exTexConverter.js';
import { LOP12_TOOLS } from './lop12Tools.js';
import { validateJsonContent } from './quizJsonValidator.js';
import { fixDomainSetminus } from './textHelpers.js';
import { generateQuizShortcode, parseQuizShortcode } from './wordpressShortcode.js';

describe('cong-cu tools', () => {
  it('lists all 10 tool.lop12.com utilities with unique IDs and valid URLs', () => {
    expect(LOP12_TOOLS).toHaveLength(10);
    const ids = new Set(LOP12_TOOLS.map((t) => t.id));
    expect(ids.size).toBe(10);
    for (const tool of LOP12_TOOLS) {
      expect(tool.url.startsWith('https://tool.lop12.com/')).toBe(true);
    }
  });

  it('lists the 3 online calculators in CALCULATOR_TOOLS with expected URLs', () => {
    expect(CALCULATOR_TOOLS).toHaveLength(3);
    const ids = new Set(CALCULATOR_TOOLS.map((t) => t.id));
    expect(ids.size).toBe(3);
    expect(CALCULATOR_TOOLS.map((t) => ({ name: t.name, url: t.url }))).toEqual([
      { name: 'Casio 580 vnx', url: 'https://580.toan1.com/' },
      { name: 'Casio 888gpt', url: 'https://casio.toan1.com/' },
      { name: 'Vinacal 680', url: 'https://vinacal.toan1.com/' },
    ]);
  });

  it('normalizes domain setminus syntax with fixDomainSetminus', () => {
    expect(fixDomainSetminus('\\mathbb{R}\\{1\\}')).toBe('\\mathbb{R}\\setminus\\{1\\}');
    expect(fixDomainSetminus('R\\left\\{0\\right\\}')).toBe('R\\setminus\\{0\\}');
  });

  it('validates Quiz JSON and reports syntax line/column + suggestion on errors', () => {
    const valid = validateJsonContent(
      JSON.stringify({
        title: 'Đề kiểm tra',
        questions: [
          {
            type: 'mcq',
            question: 'Tính $1+1$?',
            option_a: '1',
            option_b: '2',
            option_c: '3',
            option_d: '4',
            correct_option: 'B',
          },
          {
            type: 'msq',
            question: 'Xét mệnh đề:',
            option_a: '$1<2$',
            option_b: '$2<1$',
            correct_option: 'A',
          },
          {
            type: 'sa',
            question: 'Giá trị $2^3$ là:',
            correct_option: '8',
          },
          {
            type: 'tl',
            question: 'Chứng minh bất đẳng thức.',
          },
        ],
      }),
    );
    expect(valid.isValid).toBe(true);
    expect(valid.type).toBe('success');
    expect(valid.stats).toEqual({ total: 4, mcq: 1, msq: 1, sa: 1, tl: 1 });

    const invalid = validateJsonContent(
      '{"title": "Test", "questions": [{"question": "\\sqrt{x}"}]}',
    );
    expect(invalid.isValid).toBe(false);
    expect(invalid.type).toBe('error');
    expect(invalid.errorLine).toBe(1);
    expect(invalid.suggestion).toContain('\\\\frac');
  });

  it('round-trips Quiz JSON <-> WordPress Shortcode preserving LaTeX', () => {
    const quiz = {
      title: 'Test',
      questions: [
        {
          type: 'mcq' as const,
          question: 'Tính $\\frac{1}{2} + \\frac{1}{2}$',
          option_a: '0',
          option_b: '1',
          option_c: '2',
          option_d: '3',
          correct_option: 'B',
          explanation: 'Tổng bằng $1$.',
        },
        {
          type: 'sa' as const,
          question: 'Nghiệm $x-3=0$ là:',
          correct_option: '3',
          explanation: '$x=3$.',
        },
      ],
    };

    const shortcode = generateQuizShortcode(quiz);
    expect(shortcode).toContain('[quiz_set');
    expect(shortcode).toContain('\\\\frac{1}{2}');

    const parsed = parseQuizShortcode(shortcode);
    expect(parsed.questions).toHaveLength(2);
    expect(parsed.questions[0]?.question).toContain('\\frac{1}{2}');
    expect(parsed.questions[0]?.correct_option).toBe('B');
    expect(parsed.questions[1]?.type).toBe('sa');
    expect(parsed.questions[1]?.correct_option).toBe('3');
  });

  it('round-trips Ex_TeX JSON <-> LaTeX offline', async () => {
    const sampleInput = JSON.stringify({
      title: 'Đề mẫu',
      questions: [
        {
          type: 'mcq',
          question: 'Hàm số $y=x^2$ đồng biến trên khoảng nào?',
          option_a: '$(0; +\\infty)$',
          option_b: '$(-\\infty; 0)$',
          option_c: '$\\mathbb{R}$',
          option_d: '$(-1; 1)$',
          correct_option: 'A',
          explanation: "$y'=2x > 0$ khi $x > 0$.",
          difficulty_level: 'easy',
          is_dynamic: false,
        },
      ],
    });

    const checked = readExTexJson(sampleInput);
    expect(checked.questions).toHaveLength(1);

    const { tex } = jsonToExTex(sampleInput);
    expect(tex).toContain('\\begin{ex}');
    expect(tex).toContain('\\choice');
    expect(tex).toContain('\\True $(0; +\\infty)$');

    const { quiz } = await texToExJson(tex, 'Đề mẫu', false);
    expect(quiz.questions).toHaveLength(1);
    expect(quiz.questions[0]?.correct_option).toBe('A');
    expect(quiz.questions[0]?.type).toBe('mcq');
  });
});
