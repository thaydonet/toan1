import type { ExamQuestion, ExamQuestionType, PublicExamQuestion } from '@toan1/shared';

type AnyQuestion = ExamQuestion | PublicExamQuestion;

export const examSections = [
  {
    type: 'mcq' as const,
    title: 'Trắc nghiệm nhiều lựa chọn',
    description: 'Chọn một đáp án đúng duy nhất cho mỗi câu hỏi.',
    short: 'TN',
  },
  {
    type: 'msq' as const,
    title: 'Trắc nghiệm Đúng / Sai',
    description: 'Chọn Đúng hoặc Sai cho từng ý a, b, c, d trong mỗi câu.',
    short: 'Đ/S',
  },
  {
    type: 'sa' as const,
    title: 'Trả lời ngắn',
    description: 'Điền đáp số ngắn gọn vào ô trả lời.',
    short: 'TLN',
  },
  {
    type: 'tl' as const,
    title: 'Tự luận',
    description: 'Trình bày lời giải chi tiết và kết luận.',
    short: 'TL',
  },
] as const;

export const optionKeys = ['a', 'b', 'c', 'd'] as const;

export function optionText(q: AnyQuestion, key: (typeof optionKeys)[number]): string {
  return q[`option_${key}`] ?? '';
}

export function questionKind(q: AnyQuestion): ExamQuestionType {
  return q.type;
}

export function answerState(q: AnyQuestion, answer = ''): 'empty' | 'partial' | 'complete' {
  if (!answer.trim()) return 'empty';
  if (questionKind(q) !== 'msq') return 'complete';

  const entries = new Map<string, string>();
  for (const part of answer.split(',')) {
    const [k, v] = part.split(':');
    if (k && v) entries.set(k.trim(), v.trim());
  }

  const keys = optionKeys.filter((key) => optionText(q, key).trim());
  if (keys.length === 0) return 'empty';
  return keys.every((key) => entries.get(key) === 'true' || entries.get(key) === 'false')
    ? 'complete'
    : 'partial';
}

export function groupExamQuestions<T extends AnyQuestion>(questions: readonly T[]) {
  let number = 0;
  return examSections
    .map((section) => ({
      ...section,
      questions: questions
        .filter((q) => questionKind(q) === section.type)
        .map((question) => ({ question, number: ++number })),
    }))
    .filter((section) => section.questions.length > 0);
}
