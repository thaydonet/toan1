import { describe, expect, it } from 'vitest';
import type { ExamQuestion } from '@toan1/shared';
import { answerState, groupExamQuestions } from './examPresentation';
import { parseLenientQuizJson, validateQuestionIssues } from './lenientQuizParser';
import { buildMatrixPrompt, defaultMatrix, MATH_GRADES } from './aiMatrix';
import { parseAIQuiz, stripOptionLabel } from './aiQuiz';
import { loadBuiltInBankForGrade } from './questionBankCatalog';

describe('exam utilities', () => {
  it('groups exam questions into MOET sections and computes answer states', () => {
    const questions: ExamQuestion[] = [
      {
        id: 'q1',
        type: 'mcq',
        question: '1 + 1 = ?',
        option_a: '1',
        option_b: '2',
        option_c: '3',
        option_d: '4',
      },
      {
        id: 'q2',
        type: 'msq',
        question: 'Đúng sai',
        option_a: 'A',
        option_b: 'B',
        option_c: 'C',
        option_d: 'D',
      },
      { id: 'q3', type: 'sa', question: 'Điền số' },
    ];

    const groups = groupExamQuestions(questions);
    expect(groups).toHaveLength(3);
    expect(groups[0]?.questions[0]?.number).toBe(1);
    expect(groups[1]?.questions[0]?.number).toBe(2);
    expect(groups[2]?.questions[0]?.number).toBe(3);

    expect(answerState(questions[0]!, '')).toBe('empty');
    expect(answerState(questions[0]!, 'B')).toBe('complete');
    expect(answerState(questions[1]!, 'a:true,b:false')).toBe('partial');
    expect(answerState(questions[1]!, 'a:true,b:false,c:true,d:false')).toBe('complete');
  });

  it('recovers lenient quiz JSON and detects missing fields', () => {
    const malformed = `{
      "title": "Đề thử nghiệm",
      "questions": [
        {
          "type": "mcq",
          "question": "Tính $\\frac{1}{2}$",
          "option_a": "0.5",
          "option_b": "1",
          "option_c": "2",
          "option_d": "3",
          "correct_option": "A",
        }
      ]
    }`;
    const parsed = parseLenientQuizJson(malformed);
    expect(parsed.questions).toHaveLength(1);
    expect(parsed.questions[0]?.correct_option).toBe('A');
    expect(validateQuestionIssues(parsed.questions[0]!)).toHaveLength(0);

    const broken: ExamQuestion = {
      id: 'b1',
      type: 'mcq',
      question: 'Câu $x',
      option_a: '1',
      correct_option: '',
    };
    const issues = validateQuestionIssues(broken);
    expect(issues.some((i) => i.severity === 'error')).toBe(true);
    expect(issues.some((i) => i.severity === 'warning')).toBe(true);
  });

  it('builds AI matrices across grades 1-12 and parses AI quiz JSON', () => {
    expect(MATH_GRADES).toHaveLength(12);
    const primaryMatrix = defaultMatrix('midterm', '3', '1');
    expect(primaryMatrix).toContain('Toán 3');
    const prompt = buildMatrixPrompt(
      'thpt2026',
      '12',
      '1',
      defaultMatrix('thpt2026', '12', '1'),
      '',
      '',
    );
    expect(prompt).toContain('12 mcq + 4 msq');

    expect(stripOptionLabel('A. $x = 1$', 'a')).toBe('$x = 1$');
    const aiQuiz = parseAIQuiz(
      JSON.stringify({
        title: 'Đề AI Toán 12',
        questions: [
          {
            type: 'mcq',
            question: 'Câu 1',
            option_a: 'A. 1',
            option_b: 'B. 2',
            option_c: 'C. 3',
            option_d: 'D. 4',
            correct_option: 'B',
          },
        ],
      }),
    );
    expect(aiQuiz.questions[0]?.option_a).toBe('1');
  });

  it('loads built-in question banks for primary (1-5) and THPT (10-12)', async () => {
    const grade1 = await loadBuiltInBankForGrade(1);
    const grade12 = await loadBuiltInBankForGrade(12);
    expect(grade1.length).toBeGreaterThan(20);
    expect(grade12.length).toBeGreaterThan(20);
    expect(grade1[0]?.question.type).toBe('mcq');
  });
});
