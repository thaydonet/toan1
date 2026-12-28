import {
  hasDynamicTemplateTokens,
  type ExamDifficulty,
  type ExamQuestion,
  type ExamQuestionType,
} from '@toan1/shared';

export interface QuestionIssue {
  severity: 'error' | 'warning';
  message: string;
  field?:
    | 'question'
    | 'option_a'
    | 'option_b'
    | 'option_c'
    | 'option_d'
    | 'correct_option'
    | 'explanation'
    | 'image'
    | 'tikz'
    | 'type';
}

export interface LenientParseResult {
  title: string;
  questions: ExamQuestion[];
  rawParsedSuccessfully: boolean;
  warnings: string[];
}

export function hasBrokenImage(text?: string): boolean {
  if (!text) return false;
  return (
    text.includes('không upload được') ||
    text.includes('[ẢNH CHƯA CÓ LINK]') ||
    text.includes('⚠️ Hình ảnh') ||
    text.includes('cần làm lại')
  );
}

function normalizeQuestionType(raw: unknown): ExamQuestionType {
  const t = String(raw ?? 'mcq')
    .toLowerCase()
    .trim();
  if (t === 'tf' || t === 'msq') return 'msq';
  if (t === 'sa') return 'sa';
  if (t === 'tl') return 'tl';
  return 'mcq';
}

function normalizeDifficulty(raw: unknown): ExamDifficulty {
  const d = String(raw ?? 'medium')
    .toLowerCase()
    .trim();
  if (d === 'easy' || d === 'hard') return d;
  return 'medium';
}

function normalizeParsedQuiz(parsed: unknown): { title: string; questions: ExamQuestion[] } {
  let title = 'Đề thi Toán';
  let rawQuestions: unknown[] = [];

  if (Array.isArray(parsed)) {
    rawQuestions = parsed;
  } else if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    const rawTitle = obj.title ?? obj.Title;
    if (typeof rawTitle === 'string' && rawTitle.trim()) {
      title = rawTitle.trim();
    }
    if (Array.isArray(obj.questions)) {
      rawQuestions = obj.questions;
    } else if (obj.question) {
      rawQuestions = [obj];
    }
  }

  const questions: ExamQuestion[] = rawQuestions.map((raw, index) => {
    const q = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
    const type = normalizeQuestionType(q.type);
    const questionText = String(q.question ?? '');
    const option_a = String(q.option_a ?? q.optionA ?? '');
    const option_b = String(q.option_b ?? q.optionB ?? '');
    const option_c = String(q.option_c ?? q.optionC ?? '');
    const option_d = String(q.option_d ?? q.optionD ?? '');
    const correct_option = String(q.correct_option ?? q.correct ?? '').trim();
    const explanation = String(q.explanation ?? '');
    const rawIsDynamic = q.is_dynamic ?? q.isDynamic;
    const isDynamic =
      rawIsDynamic === true ||
      rawIsDynamic === 1 ||
      rawIsDynamic === '1' ||
      rawIsDynamic === 'true' ||
      hasDynamicTemplateTokens({
        question: questionText,
        option_a,
        option_b,
        option_c,
        option_d,
        correct_option,
        explanation,
      });
    const rawDangToan = q.dang_toan ?? q.questionType ?? q.question_type;
    const dang_toan = typeof rawDangToan === 'string' ? rawDangToan.trim() : '';
    const grade = typeof q.grade === 'string' ? q.grade.trim() : '';
    const chapter = typeof q.chapter === 'string' ? q.chapter.trim() : '';
    const lesson = typeof q.lesson === 'string' ? q.lesson.trim() : '';

    return {
      id: typeof q.id === 'string' && q.id.trim() ? q.id.trim() : `q_${Date.now()}_${index + 1}`,
      type,
      question: questionText,
      option_a,
      option_b,
      option_c,
      option_d,
      correct_option,
      explanation,
      difficulty: normalizeDifficulty(q.difficulty ?? q.difficulty_level),
      ...(isDynamic ? { is_dynamic: true } : {}),
      ...(dang_toan ? { dang_toan } : {}),
      ...(grade ? { grade } : {}),
      ...(chapter ? { chapter } : {}),
      ...(lesson ? { lesson } : {}),
      ...(typeof q.needs_review === 'boolean' ? { needs_review: q.needs_review } : {}),
      ...(typeof q.review_notes === 'string' ? { review_notes: q.review_notes } : {}),
    };
  });

  return { title, questions };
}

function extractQuestionFromBlock(block: string, index: number): ExamQuestion | null {
  const extractField = (fieldName: string): string => {
    const re = new RegExp(`"${fieldName}"\\s*:\\s*"((?:\\\\.|[^"\\\\])*)"`, 'i');
    const m = block.match(re);
    if (m?.[1] !== undefined) {
      try {
        return String(JSON.parse(`"${m[1]}"`));
      } catch {
        return m[1].replace(/\\"/g, '"').replace(/\\\\/g, '\\').replace(/\\n/g, '\n');
      }
    }
    const reSingle = new RegExp(`'${fieldName}'\\s*:\\s*'((?:\\\\.|[^'\\\\])*)'`, 'i');
    const mSingle = block.match(reSingle);
    if (mSingle?.[1] !== undefined) return mSingle[1];
    return '';
  };

  const question = extractField('question');
  const optA = extractField('option_a') || extractField('optionA');
  const optB = extractField('option_b') || extractField('optionB');
  const optC = extractField('option_c') || extractField('optionC');
  const optD = extractField('option_d') || extractField('optionD');
  const correct = extractField('correct_option') || extractField('correct');
  const explanation = extractField('explanation');
  const dangToan = extractField('dang_toan');
  const type = normalizeQuestionType(extractField('type'));

  if (!question && !optA && !optB && !optC && !optD) {
    return null;
  }

  return {
    id: `q_rec_${Date.now()}_${index + 1}`,
    type,
    question,
    option_a: optA,
    option_b: optB,
    option_c: optC,
    option_d: optD,
    correct_option: correct.trim(),
    explanation,
    difficulty: normalizeDifficulty(extractField('difficulty_level') || extractField('difficulty')),
    ...(dangToan ? { dang_toan: dangToan } : {}),
  };
}

/**
 * Parses Quiz JSON permissively, recovering from minor trailing commas or bad LaTeX escaping.
 */
export function parseLenientQuizJson(rawInput: string): LenientParseResult {
  const warnings: string[] = [];
  const trimmed = rawInput
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  if (!trimmed) {
    return {
      title: 'Đề thi mới',
      questions: [],
      rawParsedSuccessfully: false,
      warnings: ['Nội dung JSON đang trống.'],
    };
  }

  try {
    const parsed = JSON.parse(trimmed) as unknown;
    const norm = normalizeParsedQuiz(parsed);
    return { ...norm, rawParsedSuccessfully: true, warnings };
  } catch {
    /* attempt lenient repair */
  }

  try {
    const cleaned = trimmed.replace(/,\s*([}\]])/g, '$1').replace(/\\(?![\\"\\/bfnrtu])/g, '\\\\');
    const parsed = JSON.parse(cleaned) as unknown;
    const norm = normalizeParsedQuiz(parsed);
    warnings.push('Đã tự động sửa lỗi cú pháp JSON nhỏ (escape LaTeX hoặc dấu phẩy thừa).');
    return { ...norm, rawParsedSuccessfully: true, warnings };
  } catch {
    /* attempt block recovery */
  }

  const titleMatch = trimmed.match(/"title"\s*:\s*"((?:\\.|[^"\\])*)"/i);
  const title = titleMatch?.[1] ? titleMatch[1] : 'Đề thi (Khôi phục)';

  const questions: ExamQuestion[] = [];
  const objRegex = /\{[\s\S]*?"question"\s*:[\s\S]*?(?=\},\s*\{|\}\s*\]|\}\s*$)/gi;
  const matches = trimmed.match(objRegex);

  if (matches && matches.length > 0) {
    matches.forEach((block, idx) => {
      const q = extractQuestionFromBlock(`${block}}`, idx);
      if (q) questions.push(q);
    });
  } else {
    const splitBlocks = trimmed.split(/(?="type"\s*:)/i);
    splitBlocks.forEach((b, idx) => {
      if (b.includes('"question"')) {
        const q = extractQuestionFromBlock(b, idx);
        if (q) questions.push(q);
      }
    });
  }

  if (questions.length > 0) {
    warnings.push(
      `JSON có lỗi cú pháp, hệ thống đã phục hồi ${questions.length} câu hỏi để bạn kiểm tra và sửa lại.`,
    );
  } else {
    warnings.push('Không thể phân tích JSON. Vui lòng kiểm tra lại định dạng.');
  }

  return { title, questions, rawParsedSuccessfully: false, warnings };
}

export function validateQuestionIssues(q: ExamQuestion): QuestionIssue[] {
  const issues: QuestionIssue[] = [];
  const fields = [q.question, q.option_a, q.option_b, q.option_c, q.option_d, q.explanation];

  if (!q.question || !q.question.trim()) {
    issues.push({ severity: 'error', message: 'Thiếu nội dung câu hỏi.', field: 'question' });
  }

  if (q.needs_review) {
    issues.push({
      severity: 'warning',
      message: q.review_notes || 'Cần kiểm tra lại câu hỏi này.',
      field: 'question',
    });
  }

  for (const field of fields) {
    if (!field) continue;
    if (hasBrokenImage(field)) {
      issues.push({
        severity: 'error',
        message: 'Có hình ảnh chưa được tải lên thành công.',
        field: 'image',
      });
      break;
    }
    if (field.includes('[[TIKZ:') || field.includes('[[FIGURE:')) {
      issues.push({
        severity: 'warning',
        message: 'Có hình TikZ/SVG chưa render xong.',
        field: 'tikz',
      });
      break;
    }
  }

  for (const field of fields) {
    if (!field) continue;
    const unescaped = field.replace(/\\\$/g, '');
    const dollarCount = (unescaped.match(/\$/g) || []).length;
    if (dollarCount % 2 !== 0) {
      issues.push({
        severity: 'warning',
        message: 'Công thức toán bị lẻ dấu $ (có thể hiển thị sai LaTeX).',
        field: 'question',
      });
      break;
    }
  }

  const ans = (q.correct_option ?? '').trim();
  const hasDynAnswer = Boolean(q.is_dynamic) && hasDynamicTemplateTokens({ correct_option: ans });
  if (q.type === 'mcq') {
    if (!q.option_a?.trim() || !q.option_b?.trim() || !q.option_c?.trim() || !q.option_d?.trim()) {
      issues.push({
        severity: 'warning',
        message: 'MCQ nên có đủ 4 phương án A, B, C, D.',
        field: 'option_a',
      });
    }
    if (!/^[ABCD]$/i.test(ans) && !hasDynAnswer) {
      issues.push({
        severity: 'error',
        message: 'Chưa có đáp án đúng hợp lệ (A, B, C hoặc D).',
        field: 'correct_option',
      });
    }
  } else if (q.type === 'msq') {
    if (ans && !/^[A-Da-d](\s*,\s*[A-Da-d])*$/.test(ans) && !hasDynAnswer) {
      issues.push({
        severity: 'error',
        message: 'Đáp án Đúng/Sai phải dạng A,C (hoặc để trống nếu cả 4 ý sai).',
        field: 'correct_option',
      });
    }
  } else if (q.type === 'sa') {
    if (!ans) {
      issues.push({
        severity: 'error',
        message: 'Chưa có đáp án trả lời ngắn.',
        field: 'correct_option',
      });
    }
  }

  return issues;
}
