import type { ExamDifficulty, ExamQuestion, ExamQuestionType } from '@toan1/shared';

export const AI_CONTENT_FIELDS = [
  'question',
  'option_a',
  'option_b',
  'option_c',
  'option_d',
  'explanation',
] as const;

export interface AIFigure {
  id: string;
  field: (typeof AI_CONTENT_FIELDS)[number];
  format: 'tikz' | 'svg' | 'none';
  delivery?: 'inline' | 'cloudinary';
  code?: string;
  status?: 'pending' | 'success' | 'inline' | 'error' | 'missing';
  url?: string;
  error?: string;
  markup?: string;
}

export interface AIQuestion extends ExamQuestion {
  source_page?: number;
  figures?: AIFigure[];
}

export interface AIQuiz {
  title: string;
  description?: string;
  time_limit_minutes?: number;
  questions: AIQuestion[];
  warnings?: string[];
}

export function stripOptionLabel(text: string, letter: string): string {
  const label = new RegExp(`^\\s*(?:${letter}[.)．:]|\\(${letter}\\)|\\[${letter}\\])\\s*`, 'i');
  let result = text;
  while (label.test(result)) result = result.replace(label, '');
  return result.trim();
}

export function parseAIQuiz(json: string): AIQuiz {
  const data = JSON.parse(json) as {
    error?: string;
    title?: unknown;
    description?: unknown;
    time_limit_minutes?: unknown;
    questions?: unknown;
    warnings?: unknown;
  };

  if (data?.error) throw new Error(String(data.error));
  if (
    !data ||
    typeof data.title !== 'string' ||
    data.title.trim().length < 3 ||
    !Array.isArray(data.questions) ||
    data.questions.length === 0
  ) {
    throw new Error('JSON cần có title (>= 3 ký tự) và danh sách questions không rỗng.');
  }
  if (data.questions.length > 300) throw new Error('Tối đa 300 câu hỏi mỗi lần xử lý.');

  const questions: AIQuestion[] = data.questions.map((raw, i) => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      throw new Error(`Câu ${i + 1}: dữ liệu không phải đối tượng.`);
    }
    const item = raw as Record<string, unknown>;
    const typeRaw = String(item.type ?? 'mcq')
      .toLowerCase()
      .trim();
    const type: ExamQuestionType = (typeRaw === 'tf' ? 'msq' : typeRaw) as ExamQuestionType;
    if (!['mcq', 'msq', 'sa', 'tl'].includes(type) || typeof item.question !== 'string') {
      throw new Error(`Câu ${i + 1}: cần type là mcq/msq/sa/tl và question là chuỗi.`);
    }

    const diffRaw = String(item.difficulty ?? 'medium').toLowerCase();
    const difficulty: ExamDifficulty =
      diffRaw === 'easy' || diffRaw === 'hard' ? diffRaw : 'medium';

    const safe: AIQuestion = {
      id: `ai_${Date.now()}_${i + 1}`,
      type,
      question: item.question,
      difficulty,
      ...(typeof item.option_a === 'string'
        ? { option_a: stripOptionLabel(item.option_a, 'a') }
        : {}),
      ...(typeof item.option_b === 'string'
        ? { option_b: stripOptionLabel(item.option_b, 'b') }
        : {}),
      ...(typeof item.option_c === 'string'
        ? { option_c: stripOptionLabel(item.option_c, 'c') }
        : {}),
      ...(typeof item.option_d === 'string'
        ? { option_d: stripOptionLabel(item.option_d, 'd') }
        : {}),
      ...(typeof item.correct_option === 'string'
        ? { correct_option: item.correct_option }
        : item.correct_option === null
          ? { correct_option: '' }
          : {}),
      ...(typeof item.explanation === 'string' ? { explanation: item.explanation } : {}),
      ...(typeof item.needs_review === 'boolean' ? { needs_review: item.needs_review } : {}),
      ...(typeof item.review_notes === 'string' ? { review_notes: item.review_notes } : {}),
      ...(typeof item.source_page === 'number' ? { source_page: item.source_page } : {}),
      ...(Array.isArray(item.figures) ? { figures: item.figures as AIFigure[] } : {}),
    };

    return safe;
  });

  return {
    title: data.title.trim(),
    ...(typeof data.description === 'string' ? { description: data.description } : {}),
    ...(typeof data.time_limit_minutes === 'number'
      ? { time_limit_minutes: data.time_limit_minutes }
      : {}),
    questions,
    warnings: Array.isArray(data.warnings)
      ? data.warnings.filter((w): w is string => typeof w === 'string')
      : [],
  };
}

export function aiQuestionErrors(q: AIQuestion): string[] {
  const errors: string[] = [];
  if (!q.question.trim()) errors.push('Thiếu nội dung.');
  if (q.needs_review) errors.push(q.review_notes || 'Cần đối chiếu đề gốc.');
  if (q.figures?.some((f) => f.status !== 'success' && f.status !== 'inline')) {
    errors.push('Cần render hoặc bổ sung hình/đồ thị.');
  }
  if (q.type === 'mcq' || q.type === 'msq') {
    if ([q.option_a, q.option_b, q.option_c, q.option_d].some((s) => !s?.trim())) {
      errors.push('Cần đủ 4 phương án A, B, C, D.');
    }
  }
  const answer = (q.correct_option ?? '').trim();
  if (q.type === 'mcq' && !/^[ABCD]$/i.test(answer)) {
    errors.push('Đáp án MCQ phải là A/B/C/D.');
  }
  if (q.type === 'sa' && !answer) {
    errors.push('Thiếu đáp án trả lời ngắn.');
  }
  return errors;
}

export type ExamMode = 'extract' | 'similar';

export function buildSourceExamPrompt(
  mode: ExamMode,
  text: string,
  use2025: boolean,
  solveMissingAnswers = false,
): string {
  const task =
    mode === 'extract'
      ? `CHUYỂN NGUYÊN ĐỀ TOÁN sang JSON. Giữ nguyên nội dung, số liệu, thứ tự, phương án và số câu trong tài liệu. Không tự bịa thêm câu.
${
  solveMissingAnswers
    ? 'Nếu tài liệu thiếu đáp án, hãy giải và điền correct_option + explanation, đồng thời đánh dấu needs_review: true, review_notes: "Đáp án do AI suy ra, cần giáo viên kiểm tra".'
    : 'Chỉ chép đáp án/lời giải có sẵn trong nguồn; nếu thiếu, để correct_option: "" và needs_review: true.'
}`
      : `TẠO ĐỀ TOÁN TƯƠNG TỰ: cùng dạng, cùng mức độ nhưng đổi số liệu/tình huống; giải và kiểm tra đáp án cho từng câu.
${use2025 ? 'Bắt buộc đúng 12 mcq + 4 msq (mỗi câu 4 ý) + 6 sa.' : 'Giữ số lượng và dạng câu tương ứng đề mẫu.'}`;

  return `${task}
Chỉ xử lý môn Toán. Nếu tài liệu không phải đề Toán, trả {"error":"Tài liệu không phải đề môn Toán"}.
Tất cả công thức dùng LaTeX trong $...$ hoặc $$...$$ và escape đúng JSON. option_a..option_d chỉ chứa nội dung phương án, KHÔNG thêm nhãn A., B., C., D.
Với hình vẽ / đồ thị đơn giản: dùng TikZ (\\begin{tikzpicture}...\\end{tikzpicture}) hoặc SVG tĩnh inline cùng placeholder [[FIGURE:h1]] và mảng figures.
${text.trim() ? `\nNỘI DUNG NGUỒN:\n${text.trim()}` : ''}`;
}
