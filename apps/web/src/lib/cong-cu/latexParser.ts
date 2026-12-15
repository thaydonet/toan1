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

// Kroki biên dịch bằng pdflatex. Font OT1 mặc định (không khai báo fontenc) không có
// \dj và pdflatex không dựng được ký tự tiếng Việt tiền hợp (ế, ệ, ồ, ...). Font T1 (EC)
// có đủ dấu mũ/bề/gốc/ngang/nặng và \dj, nên mọi ký tự tiếng Việt được đổi sẵn thành
// tổ hợp dấu TeX (\d{\^{e}} cho ệ, \`{\u{a}} cho ằ, ...) trước khi gửi. Chỉ có dấu hỏi
// (U+0309) và dấu sừng (U+031B) là không có sẵn trong T1, nên hai dấu này được giả lập
// bằng dấu nháy xoay 180 độ (đã kiểm chứng trực quan trên Kroki).
const VN_HOOK_MACRO = String.raw`\newsavebox{\toanVnBox}\providecommand{\toanVnHook}[1]{\sbox{\toanVnBox}{#1}\copy\toanVnBox\kern-\wd\toanVnBox\kern.22em\rlap{\raisebox{1.35ex}{\rotatebox{180}{\textquotesingle}}}\kern\wd\toanVnBox\kern-.22em}`;
const VN_HORN_MACRO = String.raw`\providecommand{\toanVnHorn}[1]{#1\kern-.30em\raisebox{1.05ex}{\scalebox{.85}{\rotatebox{180}{\textquotesingle}}}}`;

type VnMarkKind = 'shape' | 'horn' | 'tone' | 'below';

const COMBINING_MARKS: Record<string, { tex: string; kind: VnMarkKind }> = {
  '\u0300': { tex: '\\`', kind: 'tone' },
  '\u0301': { tex: "\\'", kind: 'tone' },
  '\u0302': { tex: '\\^', kind: 'shape' },
  '\u0303': { tex: '\\~', kind: 'tone' },
  '\u0304': { tex: '\\=', kind: 'shape' },
  '\u0306': { tex: '\\u', kind: 'shape' },
  '\u0308': { tex: '\\"', kind: 'shape' },
  '\u0309': { tex: '\\toanVnHook', kind: 'tone' },
  '\u030A': { tex: '\\r', kind: 'shape' },
  '\u031B': { tex: '\\toanVnHorn', kind: 'horn' },
  '\u0323': { tex: '\\d', kind: 'below' },
  '\u0327': { tex: '\\c', kind: 'below' },
};
const VN_MARK_ORDER: VnMarkKind[] = ['shape', 'horn', 'tone', 'below'];
const textPunctuationToTex: Record<string, string> = {
  '\u2013': '--',
  '\u2014': '---',
  '\u201C': '``',
  '\u201D': "''",
  '\u2018': '`',
  '\u2019': "'",
  '\u2026': '\\ldots{}',
  '\u00A0': '~',
  '\u2011': '-',
  '\u2212': '\\textminus{}',
  '\u00D7': '\\texttimes{}',
};

interface VnConversionState {
  needsHookHorn: boolean;
}

function convertTextSegmentToTex(text: string, state: VnConversionState): string {
  const chars = [...text];
  let out = '';
  let i = 0;
  while (i < chars.length) {
    const ch = chars[i] ?? '';
    if (COMBINING_MARKS[ch]) {
      i += 1;
      continue;
    }
    let j = i + 1;
    const following: string[] = [];
    while (j < chars.length && COMBINING_MARKS[chars[j] ?? '']) {
      following.push(chars[j] ?? '');
      j += 1;
    }
    const decomposed = [...ch.normalize('NFD')];
    const base = decomposed[0] ?? ch;
    const decomposedMarks = decomposed.slice(1);
    const isDStroke = base === 'đ' || base === 'Đ';
    const isLatinBase = /^[A-Za-z]$/.test(base) || isDStroke;
    const allMarks = [...decomposedMarks, ...following];
    const marksKnown = allMarks.every((m) => COMBINING_MARKS[m]);

    if (isLatinBase && marksKnown) {
      if (allMarks.length === 0 && !isDStroke) {
        out += ch;
      } else {
        let expr = isDStroke ? (base === 'Đ' ? '\\DJ{}' : '\\dj{}') : base;
        for (const kind of VN_MARK_ORDER) {
          for (const mark of allMarks) {
            const info = COMBINING_MARKS[mark];
            if (!info || info.kind !== kind) continue;
            if (info.tex === '\\toanVnHook' || info.tex === '\\toanVnHorn') {
              state.needsHookHorn = true;
            }
            expr = `${info.tex}{${expr}}`;
          }
        }
        out += expr;
      }
      i = j;
      continue;
    }

    if (following.length === 0 && decomposedMarks.length === 0) {
      out += textPunctuationToTex[ch] ?? ch;
      i += 1;
      continue;
    }

    // Không chuyển được cụm này (dấu kết hợp lạ): giữ nguyên để pdflatex báo lỗi rõ ràng.
    out += chars.slice(i, j).join('');
    i = j;
  }
  return out;
}

const TEXT_GROUP_COMMANDS = [
  '\\text',
  '\\textrm',
  '\\textsf',
  '\\texttt',
  '\\textit',
  '\\textbf',
  '\\emph',
  '\\mbox',
  '\\hbox',
];

function convertMathSegmentToTex(segment: string, state: VnConversionState): string {
  let out = '';
  let i = 0;
  while (i < segment.length) {
    const cmd = TEXT_GROUP_COMMANDS.find((c) => segment.startsWith(c, i));
    if (!cmd) {
      out += segment[i];
      i += 1;
      continue;
    }
    let p = i + cmd.length;
    if (segment[p] === '*') p += 1;
    while (p < segment.length && /\s/.test(segment[p] ?? '')) p += 1;
    if (segment[p] !== '{') {
      out += segment[i];
      i += 1;
      continue;
    }
    const { content, endPos } = extractBraced(segment, p);
    out += `${segment.slice(i, p)}{${convertTextSegmentToTex(content, state)}}`;
    i = endPos;
  }
  return out;
}

/**
 * Đổi mọi ký tự tiếng Việt tiền hợp trong code TikZ thành tổ hợp dấu TeX mà
 * pdflatex + font T1 render được. Chỉ xử lý phần text; trong công thức toán chỉ
 * xử lý nội dung của \text{...}/\textbf{...}/\mbox{...}.
 */
export function convertVietnameseToTex(code: string): {
  code: string;
  needsHookHorn: boolean;
} {
  const state: VnConversionState = { needsHookHorn: false };
  let out = '';
  let textBuffer = '';
  const flushText = () => {
    out += convertTextSegmentToTex(textBuffer, state);
    textBuffer = '';
  };
  let i = 0;
  while (i < code.length) {
    const pair = code.slice(i, i + 2);
    let closer: string | null = null;
    let openerLength = 0;
    if (pair === '$$') {
      closer = '$$';
      openerLength = 2;
    } else if (code[i] === '$' && code[i - 1] !== '\\') {
      closer = '$';
      openerLength = 1;
    } else if (pair === '\\(') {
      closer = '\\)';
      openerLength = 2;
    } else if (pair === '\\[') {
      closer = '\\]';
      openerLength = 2;
    }
    if (!closer) {
      textBuffer += code[i];
      i += 1;
      continue;
    }
    const end = code.indexOf(closer, i + openerLength);
    if (end === -1) {
      textBuffer += code.slice(i);
      break;
    }
    flushText();
    const mathInner = code.slice(i + openerLength, end);
    out += code.slice(i, i + openerLength) + convertMathSegmentToTex(mathInner, state) + closer;
    i = end + closer.length;
  }
  flushText();
  return { code: out, needsHookHorn: state.needsHookHorn };
}

export function buildTikzDocument(tikzCode: string): { doc: string; needsHookHorn: boolean } {
  const { code: converted, needsHookHorn } = convertVietnameseToTex(tikzCode);
  const hookHornPreamble = needsHookHorn
    ? ['\\usepackage{graphicx}', VN_HOOK_MACRO, VN_HORN_MACRO]
    : [];

  if (!/\\documentclass\s*(?:\[[^\]]*\]\s*)?\{/.test(converted)) {
    return {
      doc: [
        '\\documentclass[tikz,border=2mm]{standalone}',
        '\\usepackage[utf8]{inputenc}',
        '\\usepackage[T1]{fontenc}',
        '\\usepackage{amsmath,amssymb}',
        ...hookHornPreamble,
        '\\usepackage{tikz}',
        '\\usepackage{tkz-tab}',
        '\\usepackage{tkz-euclide}',
        '\\usepackage{pgfplots}',
        '\\pgfplotsset{compat=1.18}',
        '\\usetikzlibrary{arrows,arrows.meta,calc,decorations.pathmorphing,patterns,shapes,shapes.geometric,intersections,through,angles,quotes,positioning,3d,fit,matrix}',
        '\\begin{document}',
        converted,
        '\\end{document}',
      ].join('\n'),
      needsHookHorn,
    };
  }

  // Tài liệu đầy đủ: chỉ chèn thêm phần còn thiếu ngay sau \documentclass.
  const injections: string[] = [...hookHornPreamble];
  if (!/\\usepackage[^}]*\{(?:[^}]*,)?[\s]*(?:fontenc|fontspec)/.test(converted)) {
    injections.unshift('\\usepackage[T1]{fontenc}');
  }
  if (injections.length === 0) return { doc: converted, needsHookHorn };
  const match = /\\documentclass(\[[^\]]*\])?\s*\{[^}]*\}/.exec(converted);
  if (!match) return { doc: converted, needsHookHorn };
  const at = match.index + match[0].length;
  return {
    doc: converted.slice(0, at) + '\n' + injections.join('\n') + '\n' + converted.slice(at),
    needsHookHorn,
  };
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) =>
      String.fromCodePoint(Number.parseInt(hex, 16)),
    )
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(Number.parseInt(dec, 10)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');
}

/**
 * Kroki trả lỗi TeX dưới dạng một ảnh SVG (HTTP 400, chữ lỗi nằm trong các thẻ
 * <tspan>). Phải trích text trong SVG ra, không được hiển thị nguyên XML.
 */
export function parseKrokiError(body: string, status: number): string {
  const tspans = [...body.matchAll(/<tspan[^>]*>([\s\S]*?)<\/tspan>/g)].map((m) =>
    decodeHtmlEntities((m[1] ?? '').replace(/<[^>]+>/g, '')).trim(),
  );
  const lines = (tspans.length ? tspans : [body.replace(/<[^>]+>/g, ' ')])
    .map((l) => decodeHtmlEntities(l).replace(/\s+/g, ' ').trim())
    .filter((l) => l && !l.startsWith('latex: Not reading') && !/\(exit code \d+\)/.test(l));
  let message = lines
    .join(' ')
    .replace(/^Error \d+:\s*/, '')
    .replace(/\s*\(exit code \d+\).*$/, '')
    .trim();
  if (message.length > 400) {
    const cut = message.slice(0, 400);
    message = cut.slice(0, cut.lastIndexOf(' ')).trim() + '…';
  }
  return message ? `Kroki: ${message}` : `Kroki: HTTP ${status} (không đọc được chi tiết lỗi)`;
}

export async function renderTikzToSvg(
  tikzCode: string,
): Promise<{ svg: string | null; error?: string }> {
  const { doc } = buildTikzDocument(tikzCode);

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
      return { svg: null, error: parseKrokiError(errText, res.status) };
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
