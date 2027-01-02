(function (ns) {
  'use strict';

  const VALID_TYPES = ['mcq', 'msq', 'sa', 'tl'];
  const VALID_MCQ_OPTS = new Set(['A', 'B', 'C', 'D']);

  function offsetToLineCol(text, offset) {
    const safeOffset = Math.max(0, Math.min(offset, text.length));
    const before = text.slice(0, safeOffset);
    const lines = before.split('\n');
    return {
      line: lines.length,
      col: lines[lines.length - 1].length + 1,
    };
  }

  function parseWithLocation(rawText) {
    const text = String(rawText || '');
    if (!text.trim()) {
      return {
        ok: false,
        syntaxError: {
          message: 'Nội dung JSON đang trống.',
          line: 1,
          col: 1,
        },
      };
    }

    try {
      const parsed = JSON.parse(text);
      return { ok: true, parsed };
    } catch (err) {
      const msg = err && err.message ? err.message : 'Cú pháp JSON không hợp lệ.';
      let line = 1;
      let col = 1;

      const lineColMatch = msg.match(/line\s+(\d+)\s+column\s+(\d+)/i);
      const posMatch = msg.match(/position\s+(\d+)/i);

      if (lineColMatch) {
        line = parseInt(lineColMatch[1], 10);
        col = parseInt(lineColMatch[2], 10);
      } else if (posMatch) {
        const pos = parseInt(posMatch[1], 10);
        const loc = offsetToLineCol(text, pos);
        line = loc.line;
        col = loc.col;
      }

      return {
        ok: false,
        syntaxError: {
          message: msg,
          line,
          col,
        },
      };
    }
  }

  function findQuestionLineNumbers(formattedText) {
    const lines = String(formattedText || '').split('\n');
    const result = [];
    let inQuestions = false;
    let depth = 0;

    for (let i = 0; i < lines.length; i++) {
      const trimmed = lines[i].trim();
      if (!inQuestions) {
        if (trimmed.startsWith('[') || /"questions"\s*:\s*\[/.test(trimmed)) {
          inQuestions = true;
          depth = 1;
        }
        continue;
      }

      for (let c = 0; c < trimmed.length; c++) {
        const ch = trimmed[c];
        if (ch === '{') {
          if (depth === 1) result.push(i + 1);
          depth++;
        } else if (ch === '}') {
          depth--;
        } else if (ch === '[') {
          depth++;
        } else if (ch === ']') {
          depth--;
          if (depth <= 0) return result;
        }
      }
    }
    return result;
  }

  function isNonEmpty(val) {
    return val !== undefined && val !== null && String(val).trim() !== '';
  }

  function validateExamJson(rawText) {
    const parsedRes = parseWithLocation(rawText);
    if (!parsedRes.ok) {
      return {
        ok: false,
        syntaxError: parsedRes.syntaxError,
        data: null,
        formatted: null,
        errors: [],
        warnings: [],
        counts: { total: 0, mcq: 0, msq: 0, sa: 0, tl: 0 },
      };
    }

    const rawObj = parsedRes.parsed;
    const formatted = JSON.stringify(rawObj, null, 2);
    const data = Array.isArray(rawObj) ? { questions: rawObj } : rawObj;
    const errors = [];
    const warnings = [];
    const counts = { total: 0, mcq: 0, msq: 0, sa: 0, tl: 0 };

    if (!data || typeof data !== 'object' || !Array.isArray(data.questions)) {
      errors.push({
        line: 1,
        text: 'Thiếu mảng "questions" ở cấp gốc (JSON phải là mảng câu hỏi hoặc object có trường "questions": [...]).',
      });
      return { ok: false, syntaxError: null, data: null, formatted, errors, warnings, counts };
    }

    if (data.questions.length === 0) {
      errors.push({
        line: 1,
        text: 'Mảng "questions" đang rỗng (cần ít nhất 1 câu hỏi).',
      });
      return { ok: false, syntaxError: null, data, formatted, errors, warnings, counts };
    }

    const qLines = findQuestionLineNumbers(formatted);
    counts.total = data.questions.length;

    data.questions.forEach((q, idx) => {
      const qLabel = `Câu ${idx + 1}`;
      const line = qLines[idx] || 1;

      if (!q || typeof q !== 'object' || Array.isArray(q)) {
        errors.push({ line, text: `${qLabel}: Phần tử không phải là object câu hỏi hợp lệ.` });
        return;
      }

      const rawType = isNonEmpty(q.type) ? String(q.type).trim().toLowerCase() : '';
      if (!rawType) {
        errors.push({
          line,
          text: `${qLabel}: Thiếu trường bắt buộc "type" (cần: mcq, msq, sa hoặc tl).`,
        });
      } else if (!VALID_TYPES.includes(rawType)) {
        errors.push({
          line,
          text: `${qLabel}: Giá trị "type": "${q.type}" không hợp lệ (chỉ chấp nhận: mcq, msq, sa, tl).`,
        });
      } else {
        counts[rawType]++;
      }

      if (!isNonEmpty(q.question)) {
        errors.push({
          line,
          text: `${qLabel}${rawType ? ` [${rawType}]` : ''}: Thiếu nội dung câu hỏi ("question").`,
        });
      }

      if (rawType === 'mcq') {
        const missingOpts = ['option_a', 'option_b', 'option_c', 'option_d'].filter(
          (k) => !isNonEmpty(q[k]),
        );
        if (missingOpts.length) {
          errors.push({
            line,
            text: `${qLabel} [mcq]: Thiếu nội dung phương án: ${missingOpts.join(', ')}.`,
          });
        }
        const corr = isNonEmpty(q.correct_option)
          ? String(q.correct_option).trim().toUpperCase()
          : '';
        if (!corr) {
          errors.push({
            line,
            text: `${qLabel} [mcq]: Thiếu đáp án đúng ("correct_option": A/B/C/D).`,
          });
        } else if (!VALID_MCQ_OPTS.has(corr)) {
          errors.push({
            line,
            text: `${qLabel} [mcq]: "correct_option": "${q.correct_option}" không hợp lệ (chỉ nhận A, B, C hoặc D).`,
          });
        }
      } else if (rawType === 'msq') {
        const missingOpts = ['option_a', 'option_b', 'option_c', 'option_d'].filter(
          (k) => !isNonEmpty(q[k]),
        );
        if (missingOpts.length) {
          errors.push({
            line,
            text: `${qLabel} [msq]: Thiếu nội dung mệnh đề: ${missingOpts.join(', ')}.`,
          });
        }
        if (!isNonEmpty(q.correct_option)) {
          warnings.push({
            line,
            text: `${qLabel} [msq]: Chưa khai báo "correct_option" (ví dụ: "A,C,D").`,
          });
        } else {
          const tokens = String(q.correct_option)
            .toUpperCase()
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
          const invalid = tokens.filter((t) => !VALID_MCQ_OPTS.has(t));
          if (invalid.length) {
            errors.push({
              line,
              text: `${qLabel} [msq]: "correct_option" chứa ký tự không hợp lệ (${invalid.join(', ')}; chỉ nhận A, B, C, D).`,
            });
          }
        }
      } else if (rawType === 'sa') {
        if (!isNonEmpty(q.correct_option)) {
          errors.push({
            line,
            text: `${qLabel} [sa]: Thiếu đáp số trả lời ngắn ("correct_option").`,
          });
        }
      }
    });

    return {
      ok: errors.length === 0,
      syntaxError: null,
      data,
      formatted,
      errors,
      warnings,
      counts,
    };
  }

  ns.validator = {
    parseWithLocation,
    validateExamJson,
  };
})((window.ExamPDF = window.ExamPDF || {}));
