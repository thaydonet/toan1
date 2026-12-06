import {
  latexToQuizJson,
  renderAndUploadTikz,
  type LatexQuestion,
  type LatexQuizJson,
  type ProgressCallback,
} from './latexParser';

const FIELDS = ['question', 'option_a', 'option_b', 'option_c', 'option_d', 'explanation'] as const;
const LETTERS = ['A', 'B', 'C', 'D'] as const;
const PLACEHOLDER = /\[\[TIKZ:([^\]]+)\]\]/g;

export interface ExTexQuiz extends LatexQuizJson {
  ex_tex?: { tikz: Record<string, string>; images: Record<string, string> };
}

export function readExTexJson(input: string): ExTexQuiz {
  let quiz: ExTexQuiz;
  try {
    quiz = JSON.parse(input.replace(/^\uFEFF/, '')) as ExTexQuiz;
  } catch {
    throw new Error(
      'JSON không hợp lệ. Kiểm tra dấu ngoặc, dấu phẩy và dùng \\\\ cho lệnh LaTeX trong chuỗi JSON.',
    );
  }
  if (
    !quiz ||
    typeof quiz.title !== 'string' ||
    !Array.isArray(quiz.questions) ||
    !quiz.questions.length
  ) {
    throw new Error('JSON cần có title và mảng questions không rỗng.');
  }
  quiz.questions.forEach((q, index) => {
    const fail = (message: string): never => {
      throw new Error(`Câu ${index + 1}: ${message}`);
    };
    if (!q || !['mcq', 'msq', 'sa', 'tl'].includes(q.type)) {
      fail('type phải là mcq, msq, sa hoặc tl.');
    }
    if (typeof q.question !== 'string' || !q.question.trim()) {
      fail('thiếu nội dung question.');
    }
    for (const field of FIELDS) {
      if (q[field] != null && typeof q[field] !== 'string') {
        fail(`${field} phải là chuỗi.`);
      }
    }
    if (q.correct_option != null && typeof q.correct_option !== 'string') {
      fail('correct_option phải là chuỗi.');
    }
    if (q.type === 'mcq' || q.type === 'msq') {
      if (
        LETTERS.some(
          (letter) =>
            typeof q[`option_${letter.toLowerCase()}` as keyof LatexQuestion] !== 'string',
        )
      ) {
        fail('cần đủ option_a, option_b, option_c, option_d.');
      }
      const answer = (q.correct_option || '').trim().toUpperCase();
      if (q.type === 'mcq' && !/^[ABCD]$/.test(answer)) {
        fail('đáp án trắc nghiệm phải là A, B, C hoặc D.');
      }
      if (q.type === 'msq' && answer && !/^[ABCD](?:\s*,\s*[ABCD])*$/.test(answer)) {
        fail('đáp án đúng/sai dùng dạng A,C,D (để trống nếu tất cả sai).');
      }
    }
  });
  return quiz;
}

function restoreImageMarkers(tex: string): string {
  return tex.replace(
    /% Ex_TeX-image: ([^\r\n]+)\r?\n\\includegraphics(?:\[[^\]]*\])?\{[^}]+\}/g,
    (_, encoded: string) => {
      try {
        return decodeURIComponent(encoded);
      } catch {
        return '';
      }
    },
  );
}

export async function texToExJson(
  tex: string,
  title: string,
  renderImages = true,
  progress: ProgressCallback = () => {},
): Promise<{ quiz: ExTexQuiz; warnings: string[] }> {
  const source = restoreImageMarkers(tex.replace(/^\uFEFF/, ''));
  const starts = (source.match(/\\begin\{ex\}/g) ?? []).length;
  const ends = (source.match(/\\end\{ex\}/g) ?? []).length;
  if (!starts || starts !== ends) {
    throw new Error('TeX cần có các khối \\begin{ex}…\\end{ex} đóng đủ.');
  }
  const { rawJson, tikzBlocks } = await latexToQuizJson(
    source,
    title.trim() || 'Toán 12',
    progress,
  );
  if (rawJson.questions.length !== starts) {
    throw new Error('Không đọc được đầy đủ câu hỏi. Vui lòng kiểm tra cấu trúc Ex_TeX.');
  }
  const quiz: ExTexQuiz = rawJson;
  const sourceBlocks = [...source.matchAll(/\\begin\{ex\}([\s\S]*?)\\end\{ex\}/g)];
  sourceBlocks.forEach((block, index) => {
    const inner = block[1];
    if (!inner) return;
    const data = /% Ex_TeX-data: ([^\r\n]+)/.exec(inner);
    if (!data?.[1]) return;
    try {
      const extras = JSON.parse(decodeURIComponent(data[1])) as {
        difficulty_level?: LatexQuestion['difficulty_level'];
        is_dynamic?: boolean;
        correct_option?: string;
      };
      const q = quiz.questions[index];
      if (!q) return;
      if (extras.difficulty_level && ['easy', 'medium', 'hard'].includes(extras.difficulty_level)) {
        q.difficulty_level = extras.difficulty_level;
      }
      if (typeof extras.is_dynamic === 'boolean') q.is_dynamic = extras.is_dynamic;
      if (q.type === 'tl' && typeof extras.correct_option === 'string') {
        q.correct_option = extras.correct_option;
      }
    } catch {
      throw new Error(`Câu ${index + 1}: metadata Ex_TeX không hợp lệ.`);
    }
  });

  readExTexJson(JSON.stringify(quiz));
  const warnings: string[] = [];
  const metadata = {
    tikz: Object.fromEntries(tikzBlocks.map((block) => [block.id, block.code])),
    images: {} as Record<string, string>,
  };
  if (tikzBlocks.length) quiz.ex_tex = metadata;

  if (renderImages) {
    for (let i = 0; i < tikzBlocks.length; i += 2) {
      await Promise.all(
        tikzBlocks.slice(i, i + 2).map(async (block, offset) => {
          progress(
            `Đang render và upload hình ${i + offset + 1}/${tikzBlocks.length}…`,
            i,
            tikzBlocks.length,
          );
          const result = await renderAndUploadTikz(block.code);
          if (result.url) metadata.images[block.id] = result.url;
          else {
            warnings.push(
              `Hình ${i + offset + 1}: ${
                result.error ?? 'Không thể upload ảnh.'
              } Mã TikZ gốc vẫn được giữ trong ex_tex.`,
            );
          }
        }),
      );
    }
  }

  for (const q of quiz.questions) {
    for (const field of FIELDS) {
      const currentValue = q[field];
      if (currentValue) {
        q[field] = currentValue.replace(PLACEHOLDER, (marker, id: string) => {
          const url = metadata.images[id];
          return url ? `<img src="${url}" data-tikz-id="${id}" alt="Hình TikZ" />` : marker;
        });
      }
    }
  }

  progress(
    `Đã chuyển ${quiz.questions.length} câu sang JSON.`,
    tikzBlocks.length,
    tikzBlocks.length,
  );
  return { quiz, warnings };
}

export async function withReferenceTikz(input: string, reference: string): Promise<ExTexQuiz> {
  const quiz = readExTexJson(input);
  const { quiz: parsed } = await texToExJson(reference, quiz.title, false);
  if (quiz.questions.length !== parsed.questions.length) {
    throw new Error('Số câu của JSON và TeX tham chiếu không khớp.');
  }
  quiz.ex_tex = parsed.ex_tex;

  for (let i = 0; i < quiz.questions.length; i += 1) {
    const targetQ = quiz.questions[i];
    const parsedQ = parsed.questions[i];
    if (!targetQ || !parsedQ) continue;

    for (const field of FIELDS) {
      const parsedVal = parsedQ[field] ?? '';
      const ids = [...parsedVal.matchAll(PLACEHOLDER)]
        .map((match) => match[1])
        .filter((id): id is string => Boolean(id));
      const targetVal = targetQ[field] ?? '';
      const images = [...targetVal.matchAll(/<img\b[^>]*>/gi)];

      if (ids.length > images.length) {
        targetQ[field] =
          targetVal +
          '\n' +
          ids
            .slice(images.length)
            .map((id) => `[[TIKZ:${id}]]`)
            .join('\n');
      }
      if (images.length > ids.length) continue;

      let position = 0;
      const updatedVal = targetQ[field];
      if (images.length && updatedVal) {
        targetQ[field] = updatedVal.replace(/<img\b[^>]*>/gi, (tag) => {
          const id = ids[position++];
          if (!id) return tag;
          const url = /\bsrc\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1];
          if (url && quiz.ex_tex) quiz.ex_tex.images[id] = url;
          return tag.replace(/\s*\/?\s*>$/, ` data-tikz-id="${id}" />`);
        });
      }
    }
  }
  return quiz;
}

export function jsonToExTex(input: string): { tex: string; title: string; warnings: string[] } {
  const quiz = readExTexJson(input);
  const warnings: string[] = [];
  let imageIndex = 0;

  const decode = (text: string) =>
    text
      .replace(/&nbsp;/g, ' ')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&amp;/g, '&');

  const toTex = (value = ''): string => {
    let text = value.replace(PLACEHOLDER, (marker, id: string) => {
      const code = quiz.ex_tex?.tikz?.[id];
      if (!code) throw new Error(`Thiếu mã TikZ gốc cho ${marker}.`);
      return code;
    });
    text = text.replace(/<img\b[^>]*>/gi, (tag) => {
      const id = /\bdata-tikz-id\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1];
      const url = /\bsrc\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1];
      const code = id ? quiz.ex_tex?.tikz?.[id] : undefined;
      if (code) return code;
      if (url) {
        const savedId = Object.entries(quiz.ex_tex?.images ?? {}).find(
          ([, src]) => src === url,
        )?.[0];
        const savedCode = savedId ? quiz.ex_tex?.tikz?.[savedId] : undefined;
        if (savedCode) return savedCode;
      }
      imageIndex += 1;
      const filename = `images/hinh-${imageIndex}.pdf`;
      warnings.push(
        `${filename}: tải ảnh ${
          url ?? '(không có URL)'
        } và lưu/đổi sang PDF tại đường dẫn này để biên dịch.`,
      );
      return `% Ex_TeX-image: ${encodeURIComponent(tag)}\n\\includegraphics[width=0.7\\linewidth]{${filename}}`;
    });
    text = text.replace(/<table\b[^>]*>([\s\S]*?)<\/table>/gi, (_, body: string) => {
      const rows = [...body.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map((row) =>
        [...(row[1] ?? '').matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((cell) =>
          toTex(cell[1] ?? ''),
        ),
      );
      const columns = Math.max(0, ...rows.map((row) => row.length));
      return columns
        ? `\\begin{center}\n\\begin{tabular}{|${'c|'.repeat(columns)}}\n\\hline\n${rows
            .map(
              (row) =>
                [...row, ...Array<string>(columns - row.length).fill('')].join(' & ') +
                ' \\\\ \\hline',
            )
            .join('\n')}\n\\end{tabular}\n\\end{center}`
        : '';
    });
    text = text
      .replace(/<(?:strong|b)\b[^>]*>([\s\S]*?)<\/(?:strong|b)>/gi, '\\textbf{$1}')
      .replace(/<(?:em|i)\b[^>]*>([\s\S]*?)<\/(?:em|i)>/gi, '\\textit{$1}')
      .replace(/<br\s*\/?\s*>/gi, '\\\\\n')
      .replace(/<\/(?:p|div)>/gi, '\n\n')
      .replace(/<\/?[a-z][^>]*>/gi, '');
    return decode(text).trim();
  };

  const blocks: string[] = [
    `% Ex_TeX — ${quiz.title.replace(/[\r\n]/g, ' ')}`,
    '% Dùng trong tài liệu đã nạp ex_test, amsmath, tikz, tkz-tab, tkz-euclide, pgfplots, graphicx.',
  ];
  let previousType = '';
  quiz.questions.forEach((q, index) => {
    if (q.type !== previousType) {
      blocks.push(
        q.type === 'mcq'
          ? '\\phanI'
          : q.type === 'msq'
            ? '\\phanII'
            : q.type === 'sa'
              ? '\\phanIII'
              : '% Tự luận',
      );
      previousType = q.type;
    }
    const extras = {
      difficulty_level: q.difficulty_level,
      is_dynamic: q.is_dynamic,
      ...(q.type === 'tl' ? { correct_option: q.correct_option } : {}),
    };
    const lines = [
      `\\begin{ex}% Câu ${index + 1}`,
      `% Ex_TeX-data: ${encodeURIComponent(JSON.stringify(extras))}`,
      toTex(q.question),
    ];
    if (q.type === 'mcq' || q.type === 'msq') {
      lines.push(q.type === 'mcq' ? '\\choice' : '\\choiceTF');
      const correct = (q.correct_option || '')
        .toUpperCase()
        .split(',')
        .map((answer) => answer.trim());
      for (const letter of LETTERS) {
        const optValue = q[`option_${letter.toLowerCase()}` as keyof LatexQuestion];
        lines.push(
          `{${correct.includes(letter) ? '\\True ' : ''}${toTex(
            typeof optValue === 'string' ? optValue : '',
          )}}`,
        );
      }
    } else if (q.type === 'sa') {
      lines.push(`\\shortans{${q.correct_option || ''}}`);
    }
    lines.push(`\\loigiai{\n${toTex(q.explanation)}\n}`, '\\end{ex}');
    blocks.push(lines.join('\n'));
  });

  return { tex: `${blocks.join('\n\n')}\n`, title: quiz.title, warnings };
}
