import { fixDomainSetminus } from './textHelpers';

export interface RawQuizQuestion {
  type?: string;
  question?: string;
  option_a?: string;
  option_b?: string;
  option_c?: string;
  option_d?: string;
  optionA?: string;
  optionB?: string;
  optionC?: string;
  optionD?: string;
  correct_option?: string;
  correct?: string;
  explanation?: string;
}

export interface QuizJsonValidationResult {
  isValid: boolean;
  type: 'success' | 'warning' | 'error';
  message: string;
  details?: string[];
  stats?: { total: number; mcq: number; msq: number; sa: number; tl: number };
  start?: number;
  end?: number;
  parsed?: unknown;
  errorLine?: number;
  errorColumn?: number;
  errorSnippet?: string;
  suggestion?: string;
}

function asString(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return '';
}

export function validateJsonContent(jsonStr: string): QuizJsonValidationResult {
  if (!jsonStr.trim()) {
    return {
      isValid: false,
      type: 'error',
      message: 'Dữ liệu JSON đang trống. Vui lòng tải file hoặc dán JSON.',
      start: 0,
      end: 0,
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonStr);
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Lỗi cú pháp JSON';
    let errorLine: number | undefined;
    let errorColumn: number | undefined;
    let errorSnippet: string | undefined;
    let suggestion: string | undefined;

    const posMatch = errorMsg.match(/position\s+(\d+)/i);
    const lineColMatch = errorMsg.match(/line\s+(\d+)\s+column\s+(\d+)/i);

    if (lineColMatch?.[1] && lineColMatch[2]) {
      errorLine = parseInt(lineColMatch[1], 10);
      errorColumn = parseInt(lineColMatch[2], 10);
    } else if (posMatch?.[1]) {
      const pos = parseInt(posMatch[1], 10);
      const textBefore = jsonStr.slice(0, pos);
      const lines = textBefore.split('\n');
      errorLine = lines.length;
      errorColumn = (lines[lines.length - 1] ?? '').length + 1;
    }

    let start = 0;
    let end = 10;
    if (posMatch?.[1]) {
      const pos = parseInt(posMatch[1], 10);
      start = Math.max(0, pos - 1);
      end = Math.min(jsonStr.length, pos + 8);
    } else if (errorLine !== undefined) {
      const allLines = jsonStr.split('\n');
      let charPos = 0;
      for (let i = 0; i < errorLine - 1 && i < allLines.length; i += 1) {
        charPos += (allLines[i] ?? '').length + 1;
      }
      charPos += Math.max(0, (errorColumn ?? 1) - 1);
      start = Math.max(0, charPos - 1);
      end = Math.min(jsonStr.length, charPos + 8);
    }

    if (errorLine !== undefined) {
      const allLines = jsonStr.split('\n');
      const startLine = Math.max(0, errorLine - 3);
      const endLine = Math.min(allLines.length, errorLine + 2);
      errorSnippet = allLines
        .slice(startLine, endLine)
        .map((l, i) => {
          const currentLineNum = startLine + i + 1;
          const marker = currentLineNum === errorLine ? '👉 ' : '   ';
          return `${marker}${currentLineNum}: ${l}`;
        })
        .join('\n');
    }

    if (errorMsg.includes('Bad escaped character') || /\\(?!["\\/bfnrtu])/.test(jsonStr)) {
      suggestion =
        '💡 Phát hiện ký tự escape không hợp lệ: Trong chuỗi JSON, các lệnh LaTeX bắt buộc phải dùng 2 dấu gạch chéo (ví dụ: \\\\frac{1}{2}, \\\\sqrt{x}, \\\\; thay vì \\frac, \\sqrt).';
    } else if (errorMsg.includes('Unexpected token ,') || errorMsg.includes('trailing comma')) {
      suggestion =
        '💡 Lỗi dấu phẩy thừa: JSON không cho phép dấu phẩy ở phần tử cuối cùng trước dấu ngoặc đóng } hoặc ].';
    } else if (errorMsg.includes("Unexpected token '")) {
      suggestion =
        '💡 Lỗi dấu nháy đơn: JSON chỉ chấp nhận dấu ngoặc kép ", không được dùng dấu ngoặc đơn \'.';
    } else if (errorMsg.includes('Unexpected end of JSON input')) {
      suggestion =
        '💡 JSON bị thiếu đóng ngoặc: Vui lòng kiểm tra các cặp dấu ngoặc { } hoặc [ ] xem đã đóng đầy đủ chưa.';
    }

    return {
      isValid: false,
      type: 'error',
      message: `Lỗi cú pháp JSON: ${errorMsg}`,
      start,
      end,
      errorLine,
      errorColumn,
      errorSnippet,
      suggestion,
    };
  }

  let questions: RawQuizQuestion[];
  if (Array.isArray(parsed)) {
    questions = parsed as RawQuizQuestion[];
  } else if (
    parsed &&
    typeof parsed === 'object' &&
    Array.isArray((parsed as { questions?: unknown }).questions)
  ) {
    questions = (parsed as { questions: RawQuizQuestion[] }).questions;
  } else {
    return {
      isValid: false,
      type: 'warning',
      message: 'Cú pháp JSON hợp lệ, nhưng không tìm thấy mảng "questions".',
      details: [
        'Cấu trúc mẫu chuẩn: { "title": "Tên đề thi", "questions": [...] }',
        'Hoặc mảng câu hỏi trực tiếp: [ { "type": "mcq", "question": "..." } ]',
      ],
      start: 0,
      end: Math.min(20, jsonStr.length),
    };
  }

  if (questions.length === 0) {
    const qArrIdx = jsonStr.indexOf('"questions"');
    return {
      isValid: false,
      type: 'warning',
      message: 'JSON hợp lệ nhưng danh sách câu hỏi rỗng (0 câu hỏi).',
      start: qArrIdx >= 0 ? qArrIdx : 0,
      end: qArrIdx >= 0 ? qArrIdx + 15 : 10,
    };
  }

  const findFieldLoc = (qIndex: number, fieldName: string, snippet: string) => {
    let qPos = -1;
    if (snippet && snippet.length > 5) {
      const rawSnippet = snippet.slice(0, 30).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
      qPos = jsonStr.indexOf(rawSnippet);
      if (qPos === -1) {
        qPos = jsonStr.indexOf(snippet.slice(0, 20));
      }
    }
    if (qPos === -1) {
      const qArrStart = jsonStr.indexOf('"questions"');
      let currPos = qArrStart >= 0 ? qArrStart : 0;
      for (let k = 0; k <= qIndex; k += 1) {
        const nextQ = jsonStr.indexOf('"question"', currPos + 1);
        const nextType = jsonStr.indexOf('"type"', currPos + 1);
        let candidate = -1;
        if (nextQ !== -1 && nextType !== -1) {
          candidate = Math.min(nextQ, nextType);
        } else if (nextQ !== -1) {
          candidate = nextQ;
        } else if (nextType !== -1) {
          candidate = nextType;
        }
        if (candidate === -1) break;
        currPos = candidate;
      }
      qPos = currPos;
    }
    if (qPos !== -1 && fieldName) {
      const searchStart = Math.max(0, qPos - 80);
      const searchEnd = Math.min(jsonStr.length, qPos + 2500);
      const slice = jsonStr.slice(searchStart, searchEnd);
      const fOffset = slice.indexOf(`"${fieldName}"`);
      if (fOffset !== -1) {
        const fIdx = searchStart + fOffset;
        const lineEnd = jsonStr.indexOf('\n', fIdx);
        return {
          start: fIdx,
          end: lineEnd !== -1 ? lineEnd : fIdx + fieldName.length + 15,
        };
      }
    }
    if (qPos !== -1) {
      const lineEnd = jsonStr.indexOf('\n', qPos);
      return {
        start: qPos,
        end: lineEnd !== -1 ? lineEnd : qPos + 35,
      };
    }
    return {
      start: 0,
      end: Math.min(20, jsonStr.length),
    };
  };

  const stats = { total: questions.length, mcq: 0, msq: 0, sa: 0, tl: 0 };
  const warnings: string[] = [];
  let firstErrorLoc: { qIndex: number; fieldName: string; snippet?: string } | null = null;

  questions.forEach((q, idx) => {
    const num = idx + 1;
    const type = (q.type || 'mcq').toLowerCase();
    if (type === 'mcq') stats.mcq += 1;
    else if (type === 'msq') stats.msq += 1;
    else if (type === 'sa') stats.sa += 1;
    else if (type === 'tl') stats.tl += 1;
    else {
      stats.mcq += 1;
      warnings.push(`Câu ${num}: Loại câu hỏi "${q.type}" chưa xác định (mặc định coi là mcq).`);
      if (!firstErrorLoc) firstErrorLoc = { qIndex: idx, fieldName: 'type', snippet: q.question };
    }

    if (!q.question || !String(q.question).trim()) {
      warnings.push(`Câu ${num}: Thiếu nội dung câu hỏi ("question").`);
      if (!firstErrorLoc) firstErrorLoc = { qIndex: idx, fieldName: 'question' };
    }

    if (
      q.question &&
      (q.question.includes('[[TIKZ') || q.question.includes('[ẢNH CHƯA CÓ LINK]'))
    ) {
      warnings.push(
        `Câu ${num}: Vẫn còn hình ảnh TikZ chưa được render hoặc chưa có link Cloudinary! Vui lòng hoàn tất render hoặc dán link ảnh.`,
      );
      if (!firstErrorLoc)
        firstErrorLoc = { qIndex: idx, fieldName: 'question', snippet: q.question };
    }

    if (
      q.explanation &&
      (q.explanation.includes('[[TIKZ') || q.explanation.includes('[ẢNH CHƯA CÓ LINK]'))
    ) {
      warnings.push(`Câu ${num} (Lời giải): Còn hình ảnh TikZ chưa có link ảnh!`);
      if (!firstErrorLoc) {
        firstErrorLoc = { qIndex: idx, fieldName: 'explanation', snippet: q.explanation };
      }
    }

    if (q.question) q.question = fixDomainSetminus(q.question);
    if (q.option_a) q.option_a = fixDomainSetminus(q.option_a);
    if (q.option_b) q.option_b = fixDomainSetminus(q.option_b);
    if (q.option_c) q.option_c = fixDomainSetminus(q.option_c);
    if (q.option_d) q.option_d = fixDomainSetminus(q.option_d);
    if (q.explanation) q.explanation = fixDomainSetminus(q.explanation);

    if (type === 'mcq') {
      const missingOpts: string[] = [];
      const optA = asString(q.option_a ?? q.optionA).trim();
      const optB = asString(q.option_b ?? q.optionB).trim();
      const optC = asString(q.option_c ?? q.optionC).trim();
      const optD = asString(q.option_d ?? q.optionD).trim();

      if (!optA) missingOpts.push('A (option_a)');
      if (!optB) missingOpts.push('B (option_b)');
      if (!optC) missingOpts.push('C (option_c)');
      if (!optD) missingOpts.push('D (option_d)');

      if (missingOpts.length > 0) {
        warnings.push(
          `Câu ${num} (Trắc nghiệm - MCQ): Bắt buộc phải có đủ 4 phương án A, B, C, D (thiếu: ${missingOpts.join(', ')}).`,
        );
        if (!firstErrorLoc) {
          const firstMissingKey = !optA
            ? 'option_a'
            : !optB
              ? 'option_b'
              : !optC
                ? 'option_c'
                : 'option_d';
          firstErrorLoc = { qIndex: idx, fieldName: firstMissingKey, snippet: q.question };
        }
      }

      const corr = asString(q.correct_option ?? q.correct)
        .trim()
        .toUpperCase();
      if (!corr) {
        warnings.push(
          `Câu ${num} (Trắc nghiệm - MCQ): Thiếu đáp án đúng ("correct_option" hoặc "correct").`,
        );
        if (!firstErrorLoc) {
          firstErrorLoc = {
            qIndex: idx,
            fieldName: q.correct_option !== undefined ? 'correct_option' : 'correct',
            snippet: q.question,
          };
        }
      } else if (!['A', 'B', 'C', 'D'].includes(corr)) {
        warnings.push(
          `Câu ${num} (Trắc nghiệm - MCQ): Đáp án đúng ("${corr}") không hợp lệ (phải là A, B, C hoặc D).`,
        );
        if (!firstErrorLoc) {
          firstErrorLoc = {
            qIndex: idx,
            fieldName: q.correct_option !== undefined ? 'correct_option' : 'correct',
            snippet: q.question,
          };
        }
      } else {
        q.correct_option = corr;
      }
    } else if (type === 'msq') {
      const optA = asString(q.option_a ?? q.optionA).trim();
      const optB = asString(q.option_b ?? q.optionB).trim();
      const optC = asString(q.option_c ?? q.optionC).trim();
      const optD = asString(q.option_d ?? q.optionD).trim();
      const optsList = [optA, optB, optC, optD].filter((o) => o !== '');
      if (optsList.length < 2) {
        warnings.push(`Câu ${num} (Đúng/Sai - MSQ): Cần ít nhất 2 phương án lựa chọn.`);
        if (!firstErrorLoc)
          firstErrorLoc = { qIndex: idx, fieldName: 'option_a', snippet: q.question };
      }

      const corr = asString(q.correct_option ?? q.correct)
        .trim()
        .toUpperCase();
      if (!corr) {
        warnings.push(
          `Câu ${num} (Đúng/Sai - MSQ): Thiếu đáp án đúng ("correct_option" hoặc "correct").`,
        );
        if (!firstErrorLoc) {
          firstErrorLoc = {
            qIndex: idx,
            fieldName: q.correct_option !== undefined ? 'correct_option' : 'correct',
            snippet: q.question,
          };
        }
      } else {
        q.correct_option = corr;
      }
    } else if (type === 'sa') {
      const corr = asString(q.correct_option ?? q.correct).trim();
      if (!corr) {
        warnings.push(
          `Câu ${num} (Điền ngắn - SA): Thiếu đáp án ("correct_option" hoặc "correct").`,
        );
        if (!firstErrorLoc) {
          firstErrorLoc = {
            qIndex: idx,
            fieldName: q.correct_option !== undefined ? 'correct_option' : 'correct',
            snippet: q.question,
          };
        }
      } else {
        q.correct_option = corr;
      }
    }
  });

  if (warnings.length > 0) {
    const loc = firstErrorLoc
      ? findFieldLoc(
          (firstErrorLoc as { qIndex: number; fieldName: string; snippet?: string }).qIndex,
          (firstErrorLoc as { qIndex: number; fieldName: string; snippet?: string }).fieldName,
          (firstErrorLoc as { qIndex: number; fieldName: string; snippet?: string }).snippet ?? '',
        )
      : { start: 0, end: 10 };

    return {
      isValid: false,
      type: 'warning',
      message: `Cú pháp JSON hợp lệ, nhưng phát hiện ${warnings.length} lưu ý/lỗi cấu trúc:`,
      details: warnings,
      stats,
      start: loc.start,
      end: loc.end,
      parsed,
    };
  }

  const typeBreakdown = [
    stats.mcq > 0 ? `${stats.mcq} trắc nghiệm` : '',
    stats.msq > 0 ? `${stats.msq} đúng/sai` : '',
    stats.sa > 0 ? `${stats.sa} điền ngắn` : '',
    stats.tl > 0 ? `${stats.tl} tự luận` : '',
  ]
    .filter(Boolean)
    .join(', ');

  return {
    isValid: true,
    type: 'success',
    message: `JSON hoàn toàn hợp lệ! Phát hiện ${stats.total} câu hỏi (${typeBreakdown}). Tất cả nội dung câu hỏi, lựa chọn và đáp án đều đầy đủ.`,
    stats,
    parsed,
  };
}
