/**
 * Client-side LaTeX -> Quiz JSON parser and Kroki TikZ -> SVG renderer.
 */

const CLOUDINARY_CLOUD = 'dzakf1xty';
const CLOUDINARY_PRESET = 'up2web';
const CLOUDINARY_FOLDER = 'word2json';
const CLOUDINARY_URL = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/image/upload`;
const KROKI_TIKZ_ENDPOINT = 'https://kroki.io/tikz/svg';

export interface LatexQuestion {
  type: 'mcq' | 'msq' | 'sa' | 'tl';
  question: string;
  option_a?: string;
  option_b?: string;
  option_c?: string;
  option_d?: string;
  correct_option: string;
  explanation: string;
  difficulty_level: 'easy' | 'medium' | 'hard';
  is_dynamic: boolean;
}

export interface TikzBlock {
  id: string;
  code: string;
  status: 'pending' | 'rendering' | 'success' | 'error';
  url?: string;
  error?: string;
  svg?: string;
}

export interface LatexQuizJson {
  title: string;
  questions: LatexQuestion[];
}

export interface ParseResult {
  rawJson: LatexQuizJson;
  tikzBlocks: TikzBlock[];
}

export type ProgressCallback = (msg: string, done?: number, total?: number) => void;

export async function uploadSvgToCloudinary(
  svgString: string,
  filename: string,
): Promise<string | null> {
  try {
    const blob = new Blob([svgString], { type: 'image/svg+xml' });
    const fd = new FormData();
    const svgFilename = filename.replace(/\.[^.]+$/, '') + '.svg';
    fd.append('file', blob, svgFilename);
    fd.append('upload_preset', CLOUDINARY_PRESET);
    fd.append('folder', CLOUDINARY_FOLDER);

    const res = await fetch(CLOUDINARY_URL, {
      method: 'POST',
      body: fd,
      signal: AbortSignal.timeout(30000),
    });
    const json = (await res.json()) as { secure_url?: string; error?: { message?: string } };
    if (!res.ok) {
      console.error('[Cloudinary] upload failed:', json.error?.message);
      return null;
    }
    return json.secure_url ?? null;
  } catch (err: unknown) {
    console.error('[Cloudinary] error:', err instanceof Error ? err.message : String(err));
    return null;
  }
}

async function hashFilename(content: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(content);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hex = hashArray
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 32);
  return `quiz-${hex}`;
}

export async function renderTikzToSvg(
  tikzCode: string,
): Promise<{ svg: string | null; error?: string }> {
  const doc = /\\documentclass\s*(?:\[[^\]]*\]\s*)?\{/.test(tikzCode)
    ? tikzCode
    : [
        '\\documentclass[tikz,border=2mm]{standalone}',
        '\\usepackage[utf8]{inputenc}',
        '\\usepackage{amsmath,amssymb}',
        '\\usepackage{tikz}',
        '\\usepackage{tkz-tab}',
        '\\usepackage{tkz-euclide}',
        '\\usepackage{pgfplots}',
        '\\pgfplotsset{compat=1.18}',
        '\\usetikzlibrary{arrows,arrows.meta,calc,decorations.pathmorphing,patterns,shapes,shapes.geometric,intersections,through,angles,quotes,positioning,3d,fit,matrix}',
        '\\begin{document}',
        tikzCode,
        '\\end{document}',
      ].join('\n');

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch(KROKI_TIKZ_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        Accept: 'image/svg+xml',
      },
      body: doc,
      signal: controller.signal,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      const cleanErr =
        errText
          .replace(/Error \d+:\s*/, '')
          .trim()
          .slice(0, 160) || `HTTP ${res.status}`;
      return { svg: null, error: `Kroki: ${cleanErr}` };
    }

    const svg = await res.text();
    if (svg && svg.includes('<svg')) {
      return { svg, error: undefined };
    }
    return { svg: null, error: 'Kết quả trả về không chứa thẻ SVG hợp lệ.' };
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') {
      return { svg: null, error: 'Quá thời gian render TikZ (timeout 20s).' };
    }
    return {
      svg: null,
      error: err instanceof Error ? err.message : 'Lỗi mạng khi kết nối Kroki TeX Engine.',
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

function replaceMacroRecursive(
  text: string,
  macroName: string,
  prefix: string,
  suffix: string,
): string {
  let pos = 0;
  let current = text;
  while (true) {
    const start = current.indexOf(macroName, pos);
    if (start === -1) break;
    const open = current.indexOf('{', start + macroName.length);
    if (open !== -1 && current.slice(start + macroName.length, open).trim() === '') {
      const { content, endPos } = extractBraced(current, open);
      const replaced = prefix + content + suffix;
      current = current.slice(0, start) + replaced + current.slice(endPos);
      pos = start + replaced.length;
    } else {
      pos = start + macroName.length;
    }
  }
  return current;
}

export function preprocessLatex(latex: string): string {
  let text = replaceMacroRecursive(
    latex,
    '\\hoac',
    '\\left[\\begin{aligned}',
    '\\end{aligned}\\right.',
  );
  text = replaceMacroRecursive(
    text,
    '\\heva',
    '\\left\\{\\begin{aligned}',
    '\\end{aligned}\\right.',
  );
  return text;
}

function extractExBlocks(latex: string): string[] {
  const blocks: string[] = [];
  let pos = 0;
  while (true) {
    const start = latex.indexOf('\\begin{ex}', pos);
    if (start === -1) break;
    const end = latex.indexOf('\\end{ex}', start);
    if (end === -1) break;
    blocks.push(latex.slice(start + '\\begin{ex}'.length, end).trim());
    pos = end + '\\end{ex}'.length;
  }
  return blocks;
}

function extractBraced(str: string, openPos: number): { content: string; endPos: number } {
  let depth = 1;
  let i = openPos + 1;
  while (i < str.length && depth > 0) {
    const ch = str[i];
    if (ch === '{' || ch === '}') {
      let backslashes = 0;
      let j = i - 1;
      while (j >= 0 && str[j] === '\\') {
        backslashes += 1;
        j -= 1;
      }
      if (backslashes % 2 === 0) {
        if (ch === '{') depth += 1;
        else if (ch === '}') depth -= 1;
      }
    }
    i += 1;
  }
  return { content: str.slice(openPos + 1, i - 1), endPos: i };
}

function parseOptions(str: string, startPos: number): { options: string[]; endPos: number } {
  const opts: string[] = [];
  let pos = startPos;
  while (pos < str.length && /\s/.test(str[pos] ?? '')) pos += 1;
  if (pos < str.length && str[pos] === '[') {
    const closeBracket = str.indexOf(']', pos);
    if (closeBracket !== -1) pos = closeBracket + 1;
  }
  while (opts.length < 4) {
    while (pos < str.length && /\s/.test(str[pos] ?? '')) pos += 1;
    let isTruePrefix = false;
    if (str.slice(pos).startsWith('\\True') || str.slice(pos).startsWith('\\true')) {
      isTruePrefix = true;
      pos += 5;
      while (pos < str.length && /\s/.test(str[pos] ?? '')) pos += 1;
    }
    if (pos >= str.length || str[pos] !== '{') break;
    const { content, endPos } = extractBraced(str, pos);
    opts.push((isTruePrefix ? '\\True ' : '') + content.trim());
    pos = endPos;
  }
  return { options: opts, endPos: pos };
}

function extractLoigiai(block: string): string {
  const idx = block.indexOf('\\loigiai');
  if (idx === -1) return '';
  const open = block.indexOf('{', idx);
  if (open === -1) return '';
  return extractBraced(block, open).content.trim();
}

function extractShortAns(block: string): string | null {
  const idx = block.indexOf('\\shortans');
  if (idx === -1) return null;
  let pos = idx + '\\shortans'.length;
  if (block[pos] === '[') {
    const end = block.indexOf(']', pos);
    pos = end === -1 ? pos : end + 1;
  }
  if (block[pos] !== '{') return null;
  const { content } = extractBraced(block, pos);
  return content.replace(/^\$+/, '').replace(/\$+$/, '').trim();
}

function hasTrue(opt: string): boolean {
  return /^\\True\b/i.test(opt.trimStart());
}

function stripTrue(opt: string): string {
  return opt
    .trimStart()
    .replace(/^\\True\b\s*/i, '')
    .trim();
}

function extractTikzBlocks(text: string): string[] {
  const result: string[] = [];
  let pos = 0;
  while (true) {
    const start = text.indexOf('\\begin{tikzpicture}', pos);
    if (start === -1) break;
    const end = text.indexOf('\\end{tikzpicture}', start);
    if (end === -1) break;
    result.push(text.slice(start, end + '\\end{tikzpicture}'.length));
    pos = end + '\\end{tikzpicture}'.length;
  }
  return result;
}

function convertTabular(match: string): string {
  const body = match
    .replace(/\\begin\{tabular\}\{[^}]*\}/g, '')
    .replace(/\\end\{tabular\}/g, '')
    .replace(/\\hline/g, '');
  const rows = body
    .split('\\\\')
    .map((r) => r.trim())
    .filter((r) => r.length > 0);
  const htmlRows = rows
    .map((row) => {
      const cells = row
        .split('&')
        .map((c) => {
          const content = c.trim().replace(/\\textbf\{([^}]*)\}/g, '<strong>$1</strong>');
          return `<td style="border: 1px solid #475569; padding: 6px 12px; text-align: center;">${content}</td>`;
        })
        .join('');
      return `<tr>${cells}</tr>`;
    })
    .join('');
  return `\n<table border="1" style="border-collapse: collapse; width: 100%; margin: 12px 0; border: 1px solid #475569; text-align: center;">${htmlRows}</table>\n`;
}

function stripImmini(text: string): string {
  let pos = 0;
  let current = text;
  while (true) {
    const idx = current.indexOf('\\immini', pos);
    if (idx === -1) break;
    let p = idx + 7;
    while (p < current.length && /\s/.test(current[p] ?? '')) p += 1;
    if (current[p] === '[') {
      const closeB = current.indexOf(']', p);
      if (closeB !== -1) p = closeB + 1;
    }
    while (p < current.length && /\s/.test(current[p] ?? '')) p += 1;
    if (current[p] !== '{') {
      pos = idx + 7;
      continue;
    }

    const arg1 = extractBraced(current, p);
    let p2 = arg1.endPos;
    while (p2 < current.length && /\s/.test(current[p2] ?? '')) p2 += 1;
    if (current[p2] !== '{') {
      const repl = arg1.content.trim();
      current = current.slice(0, idx) + repl + current.slice(arg1.endPos);
      pos = idx + repl.length;
      continue;
    }

    const arg2 = extractBraced(current, p2);
    const content = arg1.content.trim();
    const choice = content.search(/\\(?:choice(?:TF)?|shortans)\b/);
    const repl =
      choice < 0
        ? `${content}\n${arg2.content.trim()}`
        : `${content.slice(0, choice)}\n${arg2.content.trim()}\n${content.slice(choice)}`;
    current = current.slice(0, idx) + repl + current.slice(arg2.endPos);
    pos = idx + repl.length;
  }
  return current;
}

function extractStem(text: string): string {
  const stripped = text.replace(/(?<!\\)%[^\n]*/g, '');
  const candidates = [
    stripped.indexOf('\\choice'),
    stripped.indexOf('\\choiceTF'),
    stripped.indexOf('\\shortans'),
    stripped.indexOf('\\loigiai'),
  ].filter((x) => x >= 0);
  if (candidates.length === 0) return stripped.trim();
  const cutIdx = Math.min(...candidates);
  let stem = stripped.slice(0, cutIdx).trim();
  stem = stripImmini(stem);
  stem = stem.replace(/\\begin\{tikzpicture\}[\s\S]*?\\end\{tikzpicture\}/g, '[[TIKZ]]');
  stem = stem.replace(/\\begin\{tabular\}[\s\S]*?\\end\{tabular\}/g, convertTabular);
  stem = stem.replace(/\\begin\{center\}/g, '').replace(/\\end\{center\}/g, '');
  stem = stem.replace(/\\begin\{minipage\}\{[^}]*\}/g, '').replace(/\\end\{minipage\}/g, '');
  return stem
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/\t/g, ' ')
    .trim();
}

function cleanExplanation(text: string): string {
  const cleaned = stripImmini(
    text
      .replace(/\\begin\{itemchoice\}/g, '')
      .replace(/\\end\{itemchoice\}/g, '')
      .replace(/\\itemch\s*/g, '\n\n'),
  );

  return cleaned
    .replace(/\\begin\{tikzpicture\}[\s\S]*?\\end\{tikzpicture\}/g, '[[TIKZ]]')
    .replace(/\\begin\{tabular\}[\s\S]*?\\end\{tabular\}/g, convertTabular)
    .replace(/\\begin\{center\}/g, '')
    .replace(/\\end\{center\}/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function parseExBlock(
  rawBlock: string,
  allTikzBlocks: TikzBlock[],
): Promise<LatexQuestion | null> {
  const block = stripImmini(rawBlock.replace(/(?<!\\)%[^\n]*/g, ''));
  const hasCTF = block.includes('\\choiceTF');
  const hasC = !hasCTF && block.includes('\\choice');
  const hasSA = block.includes('\\shortans');
  const hasTikz = block.includes('\\begin{tikzpicture}');

  let type: LatexQuestion['type'] = 'tl';
  if (hasCTF) type = 'msq';
  else if (hasSA && !hasC) type = 'sa';
  else if (hasC) type = 'mcq';

  const stemPart = block.slice(
    0,
    Math.min(
      ...[
        block.indexOf('\\choice'),
        block.indexOf('\\choiceTF'),
        block.indexOf('\\shortans'),
        block.indexOf('\\loigiai'),
      ].filter((x) => x >= 0),
      block.length,
    ),
  );
  const stemTikz = hasTikz ? extractTikzBlocks(stemPart) : [];

  for (const code of stemTikz) {
    const cacheKey = await hashFilename(code);
    if (!allTikzBlocks.find((b) => b.id === cacheKey)) {
      allTikzBlocks.push({ id: cacheKey, code, status: 'pending' });
    }
  }

  let stem = extractStem(block);
  if (hasTikz) {
    for (const code of stemTikz) {
      const cacheKey = await hashFilename(code);
      stem = stem.replace('[[TIKZ]]', `[[TIKZ:${cacheKey}]]`);
    }
  }
  stem = stem.trim();

  let optionA = '';
  let optionB = '';
  let optionC = '';
  let optionD = '';
  let correctOption = '';

  const letters = ['A', 'B', 'C', 'D'] as const;

  if (type === 'mcq') {
    const choiceIdx = block.indexOf('\\choice');
    if (choiceIdx !== -1) {
      const { options } = parseOptions(block, choiceIdx + '\\choice'.length);
      if (options.length === 4) {
        for (let i = 0; i < 4; i += 1) {
          const opt = options[i];
          const letter = letters[i];
          if (opt && letter && hasTrue(opt)) {
            correctOption = letter;
            break;
          }
        }
        const stripped = options.map(stripTrue);
        optionA = stripped[0] ?? '';
        optionB = stripped[1] ?? '';
        optionC = stripped[2] ?? '';
        optionD = stripped[3] ?? '';
      }
    }
  } else if (type === 'msq') {
    const idx = block.indexOf('\\choiceTF');
    if (idx !== -1) {
      const { options } = parseOptions(block, idx + '\\choiceTF'.length);
      if (options.length === 4) {
        const trueLetters: string[] = [];
        for (let i = 0; i < 4; i += 1) {
          const opt = options[i];
          const letter = letters[i];
          if (opt && letter && hasTrue(opt)) {
            trueLetters.push(letter);
          }
        }
        correctOption = trueLetters.join(',');
        const stripped = options.map(stripTrue);
        optionA = stripped[0] ?? '';
        optionB = stripped[1] ?? '';
        optionC = stripped[2] ?? '';
        optionD = stripped[3] ?? '';
      }
    }
  } else if (type === 'sa') {
    correctOption = extractShortAns(block) ?? '';
  }

  const rawExplanation = extractLoigiai(block);
  let explanation = cleanExplanation(rawExplanation);

  const loigiaiStart = block.indexOf('\\loigiai');
  if (loigiaiStart !== -1 && hasTikz) {
    const open = block.indexOf('{', loigiaiStart);
    if (open !== -1) {
      const loigiaiContent = extractBraced(block, open).content;
      const expTikz = extractTikzBlocks(loigiaiContent);

      for (const code of expTikz) {
        const cacheKey = await hashFilename(code);
        if (!allTikzBlocks.find((b) => b.id === cacheKey)) {
          allTikzBlocks.push({ id: cacheKey, code, status: 'pending' });
        }
        explanation = explanation.replace('[[TIKZ]]', `[[TIKZ:${cacheKey}]]`);
      }
      explanation = explanation.trim();
    }
  }

  const hasDynamicSyntax = /![a-zA-Z][a-zA-Z0-9_]*(:[^!]+)?!|\{tinh:[^}]+\}|iff\([^)]+\)/.test(
    [stem, optionA, optionB, optionC, optionD, correctOption, explanation].join(' '),
  );

  const q: LatexQuestion = {
    type,
    question: stem,
    correct_option: correctOption,
    explanation,
    difficulty_level: 'easy',
    is_dynamic: hasDynamicSyntax,
  };

  if (type === 'mcq' || type === 'msq') {
    q.option_a = optionA;
    q.option_b = optionB;
    q.option_c = optionC;
    q.option_d = optionD;
  }

  return q;
}

export async function renderAndUploadTikz(
  code: string,
): Promise<{ url: string | null; error?: string; svg?: string }> {
  try {
    const { svg, error } = await renderTikzToSvg(code);
    if (!svg) return { url: null, error: error ?? 'Không thể render SVG qua Kroki TeX.' };
    const id = await hashFilename(code);
    const url = await uploadSvgToCloudinary(svg, id);
    if (!url) {
      return {
        url: null,
        svg,
        error: 'Đã render SVG thành công nhưng upload lên Cloudinary thất bại.',
      };
    }
    return { url, svg };
  } catch (err: unknown) {
    return { url: null, error: err instanceof Error ? err.message : String(err) };
  }
}

export async function latexToQuizJson(
  latexSource: string,
  title = 'Toán 12',
  onProgress: ProgressCallback = () => {},
): Promise<ParseResult> {
  const preprocessed = preprocessLatex(latexSource);
  const blocks = extractExBlocks(preprocessed);
  onProgress(`Tìm thấy ${blocks.length} câu hỏi. Bắt đầu xử lý...`, 0, blocks.length);

  const questions: LatexQuestion[] = [];
  const allTikzBlocks: TikzBlock[] = [];

  for (let i = 0; i < blocks.length; i += 1) {
    const block = blocks[i];
    if (!block) continue;
    onProgress(`Đang xử lý câu ${i + 1}/${blocks.length}...`, i, blocks.length);
    try {
      const q = await parseExBlock(block, allTikzBlocks);
      if (q) questions.push(q);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'unknown';
      console.error(`[latexParser] Error in Q${i + 1}:`, msg);
      onProgress(`⚠️ Lỗi câu ${i + 1}: ${msg}`);
    }
  }

  onProgress(
    `✅ Hoàn tất bóc tách! Bắt đầu render ${allTikzBlocks.length} ảnh TikZ...`,
    blocks.length,
    blocks.length,
  );
  return { rawJson: { title, questions }, tikzBlocks: allTikzBlocks };
}
