import JSZip from 'jszip';
import type { ExamDifficulty, ExamQuestion, ExamQuestionType } from '@toan1/shared';
import { fixDomainSetminus } from '../cong-cu/textHelpers';

export const CLOUDINARY_CLOUD = 'dzakf1xty';
export const CLOUDINARY_PRESET = 'up2web';
export const CLOUDINARY_FOLDER = 'word2json';
export const CLOUDINARY_URL = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/image/upload`;

export const MAX_FILE_MB = 10;
export const MAX_QUESTIONS = 200;
export const MAX_IMAGES = 50;

export interface WordQuizJson {
  title: string;
  questions: ExamQuestion[];
}

interface ExtractedImageItem {
  name: string;
  blob: Blob;
  ext: string;
}

interface OmmlGlobal {
  docxToTextWithLatex?: (buf: ArrayBuffer) => Promise<{ text: string; zip: JSZip }>;
}

const CLOUD_CACHE_KEY = 'toan1_w2j_cloudinary_cache_v2';
const CLOUD_CACHE_MAX = 500;

function loadScriptOnce(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof document === 'undefined') {
      reject(new Error('Chỉ hỗ trợ chạy trên trình duyệt.'));
      return;
    }
    const existing = document.querySelector<HTMLScriptElement>(`script[data-word-lib="${src}"]`);
    if (existing?.dataset.loaded === 'true') {
      resolve();
      return;
    }
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error(`Không tải được ${src}`)), {
        once: true,
      });
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.dataset.wordLib = src;
    script.addEventListener(
      'load',
      () => {
        script.dataset.loaded = 'true';
        resolve();
      },
      { once: true },
    );
    script.addEventListener('error', () => reject(new Error(`Không tải được ${src}`)), {
      once: true,
    });
    document.head.appendChild(script);
  });
}

async function ensureWordLibsLoaded(): Promise<OmmlGlobal> {
  const win = window as unknown as Record<string, unknown>;
  win.JSZip = JSZip;
  await loadScriptOnce('/lib/word/mtef2latex.js');
  await loadScriptOnce('/lib/word/omml2latex.js');
  const omml = win.Omml2Latex as OmmlGlobal | undefined;
  if (!omml || typeof omml.docxToTextWithLatex !== 'function') {
    throw new Error('Thư viện chuyển đổi công thức Word (omml2latex) chưa sẵn sàng.');
  }
  return omml;
}

function loadCloudCache(): Map<string, string> {
  if (typeof window === 'undefined') return new Map();
  try {
    const raw = JSON.parse(window.localStorage.getItem(CLOUD_CACHE_KEY) || '{}') as Record<
      string,
      string
    >;
    return new Map(Object.entries(raw));
  } catch {
    return new Map();
  }
}

function saveCloudCache(map: Map<string, string>): void {
  if (typeof window === 'undefined') return;
  try {
    while (map.size > CLOUD_CACHE_MAX) {
      const firstKey = map.keys().next().value;
      if (!firstKey) break;
      map.delete(firstKey);
    }
    window.localStorage.setItem(CLOUD_CACHE_KEY, JSON.stringify(Object.fromEntries(map)));
  } catch {
    /* ignore storage errors */
  }
}

const cloudCache = loadCloudCache();

async function convertImageToPng(blob: Blob): Promise<Blob> {
  if (blob.type === 'image/png') return blob;
  const bmp = await createImageBitmap(blob);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = bmp.width;
    canvas.height = bmp.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Không thể khởi tạo Canvas.');
    ctx.drawImage(bmp, 0, 0);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((b) => {
        if (b?.type === 'image/png') resolve(b);
        else reject(new Error('Không thể chuyển ảnh sang PNG.'));
      }, 'image/png');
    });
  } finally {
    bmp.close();
  }
}

async function hashBlob(blob: Blob): Promise<string> {
  const buf = await blob.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Không đọc được dữ liệu ảnh.'));
    reader.readAsDataURL(blob);
  });
}

async function uploadToCloudinary(
  blob: Blob,
  filename = 'image',
  attempt = 1,
): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    const fd = new FormData();
    fd.append('file', blob, filename);
    fd.append('upload_preset', CLOUDINARY_PRESET);
    fd.append('folder', CLOUDINARY_FOLDER);
    const res = await fetch(CLOUDINARY_URL, {
      method: 'POST',
      body: fd,
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { secure_url?: string };
    return data.secure_url || null;
  } catch {
    if (attempt < 2) {
      await new Promise((r) => setTimeout(r, 1200));
      return uploadToCloudinary(blob, filename, attempt + 1);
    }
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function uploadImageWithFallback(blob: Blob, filename: string): Promise<string | null> {
  try {
    const hash = await hashBlob(blob);
    const cached = cloudCache.get(hash);
    if (cached) return cached;
    const url = await uploadToCloudinary(blob, filename);
    if (url) {
      cloudCache.set(hash, url);
      saveCloudCache(cloudCache);
      return url;
    }
  } catch {
    /* fallback below */
  }
  // Inline fallback for small images (< 80 KB) if Cloudinary is unreachable
  if (blob.size <= 80 * 1024) {
    try {
      return await blobToDataUrl(blob);
    } catch {
      return null;
    }
  }
  return null;
}

async function extractImagesFromDocx(zip: JSZip): Promise<ExtractedImageItem[]> {
  const images: ExtractedImageItem[] = [];
  const ALLOWED = /\.(png|jpe?g|gif|bmp|webp|tiff?)$/i;
  for (const [relPath, entry] of Object.entries(zip.files)) {
    if (entry.dir || !relPath.startsWith('word/media/')) continue;
    const name = relPath.split('/').pop() || '';
    if (!ALLOWED.test(name)) continue;
    try {
      const blob = await entry.async('blob');
      const ext = name.split('.').pop()?.toLowerCase() ?? 'png';
      images.push({ name, blob, ext });
    } catch {
      /* ignore corrupt media entry */
    }
  }
  images.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  return images;
}

const UL_START = String.fromCharCode(0x0001);
const UL_END = String.fromCharCode(0x0002);
const UL_RE = new RegExp(`[${UL_START}${UL_END}]`, 'g');

function stripUnderlineMarks(s: string): string {
  return (s || '').replace(UL_RE, '');
}

function normalizeWordMath(text: string): string {
  return text.replace(
    /\$\$[\s\S]*?\$\$|(?<!\\)\$(?:\\[\s\S]|[^$\\])*\$|\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]/g,
    (math) =>
      math
        .replace(
          /\\(?:left|right|[Bb]ig[glr]?|[Bb]igg[lr]?)\s*\\?[<>]|[ \t]*(?:\\?<|\\lt\b)[ \t]*/g,
          (token) => (/^\\(?:left|right|[Bb]ig)/.test(token) ? token : ' \\lt '),
        )
        .replace(/;\s*(?:\\,\s*)?/g, ';\\, '),
  );
}

const PAGE_MARK = /Trang\s+\d+\s*\/\s*\d+/i;
const END_MARK = /THE\s+END|HẾT|----------/i;
const Q_HEAD = /^(?:Question|Câu|Cau|Bài|Bai)\s*(\d+)\s*[.:)-]\s*(.*)$/i;
const OPT_LINE = /^\s*(\*?)\s*([A-Da-d])(\*?)\s*[.)]\s*(.*?)\s*$/i;
const ANSWER_LINE =
  /^(?:Đáp\s*án|Dap\s*an|Answer|Correct)\s*[:：]\s*([A-Da-d](?:\s*[,;/]\s*[A-Da-d])*)\s*$/i;
const SOLUTION_HEAD =
  /^(?:L[ờo]i\s*gi[ảa]i|Loi\s*giai|Solution|Gi[ảa]i|H[ưu][ớo]ng\s*d[ẫa]n\s*gi[ảa]i|H[ưu][ớo]ng\s*d[ẫa]n|HDG|HD)\s*[:.]?\s*(.*)$/i;
const DAPSO_LINE =
  /^\s*(?:Đáp\s*số|Dap\s*so|Trả\s*lời|Tra\s*loi|Đáp\s*án|Dap\s*an|Answer)\s*[:.]?\s*(.+?)\.?\s*$/i;

function cleanOptionText(s: string): string {
  return (s || '')
    .replace(/[ \t]+/g, ' ')
    .replace(/^[\s\u00a0]+|[\s\u00a0]+$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function detectUnderlinedLetters(rawLine: string): Set<string> {
  const letters = new Set<string>();
  if (!rawLine || rawLine.indexOf(UL_START) === -1) return letters;
  const boundary = `[\\s${UL_START}${UL_END}]`;
  const re = new RegExp(`(^|${boundary})([A-Da-d])[${UL_START}${UL_END}]*[.)]`, 'gi');
  const positions: Array<{ letter: string; matchStart: number }> = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(rawLine)) !== null) {
    if (m[2]) positions.push({ letter: m[2].toUpperCase(), matchStart: m.index });
  }
  for (let i = 0; i < positions.length; i += 1) {
    const pos = positions[i]!;
    const nextPos = positions[i + 1];
    const end = nextPos ? nextPos.matchStart : rawLine.length;
    if (rawLine.slice(pos.matchStart, end).indexOf(UL_START) !== -1) {
      letters.add(pos.letter);
    }
  }
  return letters;
}

function splitInlineOptions(
  text: string,
): { stem: string; options: Record<string, string>; asteriskLetters: string[] } | null {
  const src = text || '';
  const positions: Array<{
    letter: string;
    isAsterisk: boolean;
    start: number;
    contentStart: number;
  }> = [];
  const re2 = /(^|[\s])(\*?)\s*([A-Da-d])(\*?)\s*[.)]\s+/gi;
  let m2: RegExpExecArray | null;
  while ((m2 = re2.exec(src)) !== null) {
    const letter = m2[3]?.toUpperCase();
    if (!letter) continue;
    positions.push({
      letter,
      isAsterisk: Boolean(m2[2] || m2[4]),
      start: m2.index + (m2[1]?.length ?? 0),
      contentStart: m2.index + m2[0].length,
    });
  }
  if (positions.length < 2) return null;

  const seen = new Set<string>();
  const ordered: typeof positions = [];
  for (const p of positions) {
    if (seen.has(p.letter)) continue;
    seen.add(p.letter);
    ordered.push(p);
  }
  if (ordered.length < 2) return null;

  const options: Record<string, string> = {};
  const asteriskLetters: string[] = [];
  const first = ordered[0]!;
  const stem = src
    .slice(0, first.start)
    .trim()
    .replace(/[\s:–-]+$/, '')
    .trim();

  for (let i = 0; i < ordered.length; i += 1) {
    const item = ordered[i]!;
    if (item.isAsterisk) asteriskLetters.push(item.letter);
    const nextItem = ordered[i + 1];
    const end = nextItem ? nextItem.start : src.length;
    options[item.letter] = cleanOptionText(src.slice(item.contentStart, end));
  }

  return { stem, options, asteriskLetters };
}

function isNoiseLine(line: string): boolean {
  const t = line.trim();
  if (!t) return true;
  if (PAGE_MARK.test(t)) return true;
  if (END_MARK.test(t) && t.length < 80) return true;
  if (
    /^(?:Mã đề|Thí sinh không|Giám thị không|\(\s*Adapted from|KỲ THI|Môn thi:|Thời gian làm bài|Nếu có bất kỳ)/i.test(
      t,
    )
  ) {
    return true;
  }
  return false;
}

function buildQuestion(block: { num: number; lines: string[] }): ExamQuestion {
  const allLines = block.lines.map((l) => l.replace(/\s+$/g, ''));
  const problemRaw: string[] = [];
  const explanationRaw: string[] = [];
  let inSolution = false;

  for (const line of allLines) {
    const plain = stripUnderlineMarks(line).trim();
    if (!inSolution) {
      const solMatch = plain.match(SOLUTION_HEAD);
      if (solMatch) {
        inSolution = true;
        if (solMatch[1]) explanationRaw.push(solMatch[1].trim());
        continue;
      }
    }
    (inSolution ? explanationRaw : problemRaw).push(line);
  }

  const underlinedLetters = new Set<string>();
  for (const raw of problemRaw) {
    for (const l of detectUnderlinedLetters(raw)) underlinedLetters.add(l);
  }

  let answerLineCorrect = '';
  let dapso = '';
  const bodyLines: string[] = [];

  for (const raw of problemRaw) {
    const line = stripUnderlineMarks(raw);
    const ansMatch = line.trim().match(ANSWER_LINE);
    if (ansMatch?.[1]) {
      const parsedAns = ansMatch[1].toUpperCase().replace(/\s+/g, '').replace(/[;/]/g, ',');
      if (parsedAns && !answerLineCorrect) answerLineCorrect = parsedAns;
      continue;
    }
    const dm = line.trim().match(DAPSO_LINE);
    if (dm?.[1]) {
      const value = dm[1].trim();
      if (!/^[A-Da-d](\s*[,;/]\s*[A-Da-d])*$/i.test(value)) {
        if (!dapso) dapso = value.replace(/^\$|\$$/g, '').trim();
        continue;
      }
    }
    bodyLines.push(line);
  }

  const explanationLines: string[] = [];
  for (const raw of explanationRaw) {
    const line = stripUnderlineMarks(raw);
    const ansMatch = line.trim().match(ANSWER_LINE);
    if (ansMatch?.[1]) {
      const parsedAns = ansMatch[1].toUpperCase().replace(/\s+/g, '').replace(/[;/]/g, ',');
      if (parsedAns && !answerLineCorrect) answerLineCorrect = parsedAns;
      continue;
    }
    const dm = line.trim().match(DAPSO_LINE);
    if (dm?.[1]) {
      const value = dm[1].trim();
      if (!/^[A-Da-d](\s*[,;/]\s*[A-Da-d])*$/i.test(value)) {
        if (!dapso) dapso = value.replace(/^\$|\$$/g, '').trim();
        continue;
      }
    }
    explanationLines.push(line);
  }

  const explanation = explanationLines
    .join('\n')
    .replace(/\r\n|\r/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .replace(/\n/g, '<br>')
    .trim();

  const options: Record<string, string> = { A: '', B: '', C: '', D: '' };
  const asteriskLetters = new Set<string>();
  const stemParts: string[] = [];
  let collectingOpts = false;
  let lastOption: string | undefined;

  for (const line of bodyLines) {
    const t = line.trim();
    if (!t) {
      if (!collectingOpts) stemParts.push('');
      continue;
    }
    const ol = t.match(OPT_LINE);
    const inlineTry = splitInlineOptions(t);
    const isSingleOpt = ol && (!inlineTry || Object.keys(inlineTry.options).length <= 1);

    if (isSingleOpt && ol[2]) {
      collectingOpts = true;
      const optLetter = ol[2].toUpperCase();
      lastOption = optLetter;
      if (ol[1] || ol[3]) asteriskLetters.add(optLetter);
      options[optLetter] = cleanOptionText(ol[4] ?? '');
      continue;
    }

    if (inlineTry && Object.keys(inlineTry.options).length >= 2) {
      collectingOpts = true;
      if (inlineTry.stem) stemParts.push(inlineTry.stem);
      Object.assign(options, inlineTry.options);
      lastOption = Object.keys(inlineTry.options).at(-1);
      for (const l of inlineTry.asteriskLetters) asteriskLetters.add(l);
      continue;
    }

    if (!collectingOpts) {
      stemParts.push(t);
    } else if (lastOption && !/^[A-Da-d][.)]/i.test(t)) {
      options[lastOption] = cleanOptionText(`${options[lastOption] ?? ''} ${t}`);
    } else {
      stemParts.push(t);
    }
  }

  for (const L of ['A', 'B', 'C', 'D'] as const) {
    options[L] = fixDomainSetminus(
      stripUnderlineMarks(options[L] ?? '')
        .replace(/^\.\s*/, '')
        .trim(),
    );
  }

  const stem = fixDomainSetminus(
    stripUnderlineMarks(
      stemParts
        .join('\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim(),
    ),
  );
  const hasABCD = Boolean(options.A || options.B || options.C || options.D);
  const questionText = stem || `Câu ${block.num}`;

  let type: ExamQuestionType;
  let difficulty: ExamDifficulty = 'medium';
  let correct = '';
  const underlineCorrect = Array.from(underlinedLetters).sort().join(',');
  const asteriskCorrect = Array.from(asteriskLetters).sort().join(',');

  if (hasABCD) {
    const hasLowercase = bodyLines.some((line) => {
      const t = line.trim();
      return /^[a-d]\)/.test(t) || /\s[a-d]\)\s/.test(t);
    });
    type = hasLowercase ? 'msq' : 'mcq';

    if (type === 'msq') {
      const msqCorrectLetters = new Set<string>();
      const combinedText = [...problemRaw, ...explanationRaw].join('\n');
      const msqAnsRe = /([a-d])\s*[.)]\s*(đúng|sai|đ|s)(?:\s|<br>|$|[.,;:])/gi;
      let match: RegExpExecArray | null;
      let foundMSQPattern = false;
      while ((match = msqAnsRe.exec(combinedText)) !== null) {
        foundMSQPattern = true;
        const letter = match[1]?.toUpperCase();
        const val = match[2]?.toLowerCase();
        if (letter && (val === 'đúng' || val === 'đ')) {
          msqCorrectLetters.add(letter);
        }
      }
      if (underlineCorrect) correct = underlineCorrect;
      else if (foundMSQPattern) correct = Array.from(msqCorrectLetters).sort().join(',');
      else if (answerLineCorrect) correct = answerLineCorrect;
      else if (asteriskCorrect) correct = asteriskCorrect;
    } else {
      correct = underlineCorrect || answerLineCorrect || asteriskCorrect || '';
    }
  } else if (dapso) {
    type = 'sa';
    correct = dapso;
  } else {
    type = 'tl';
  }

  const hasComplexMath = (questionText.match(/\$/g) || []).length > 4;
  if (hasComplexMath || questionText.length > 300 || explanation.length > 100) difficulty = 'hard';
  else if (questionText.length < 100 && !hasComplexMath) difficulty = 'easy';

  const result: ExamQuestion = {
    id: `w_${Date.now()}_${block.num}`,
    type,
    question: questionText,
    correct_option: correct,
    explanation: fixDomainSetminus(explanation),
    difficulty,
  };
  if (type === 'mcq' || type === 'msq') {
    result.option_a = options.A ?? '';
    result.option_b = options.B ?? '';
    result.option_c = options.C ?? '';
    result.option_d = options.D ?? '';
  }
  return result;
}

function parseRichTextQuestions(lines: string[]): ExamQuestion[] {
  const textLines = lines.map((l) => l.replace(/\u00a0/g, ' ').replace(/\s+$/g, ''));
  const blocks: Array<{ kind: 'instr' | 'q'; num: number; lines: string[] }> = [];
  let currentQ: { kind: 'q'; num: number; lines: string[] } | null = null;
  let lastInstr = '';
  let instrBuf: string[] = [];

  for (const line of textLines) {
    if (isNoiseLine(line) && !Q_HEAD.test(line.trim())) continue;
    const trimmed = line.trim();
    const qMatch = trimmed.match(Q_HEAD);
    if (qMatch?.[1]) {
      if (instrBuf.some((l) => l.trim())) {
        lastInstr = instrBuf.join('\n').trim();
        instrBuf = [];
      }
      if (currentQ) blocks.push(currentQ);
      currentQ = {
        kind: 'q',
        num: Number.parseInt(qMatch[1], 10),
        lines: qMatch[2] ? [qMatch[2]] : [],
      };
      continue;
    }
    if (currentQ) {
      currentQ.lines.push(line);
    } else if (trimmed) {
      instrBuf.push(line);
    }
  }
  if (currentQ) blocks.push(currentQ);

  return blocks.map((b) => {
    const q = buildQuestion({ num: b.num, lines: b.lines });
    if (!q.question && lastInstr) {
      q.question = `${lastInstr}\n\n(Câu ${b.num})`;
    }
    return q;
  });
}

function imgErrorBadge(label: string): string {
  return `<span style="display:inline-flex;align-items:center;gap:6px;background:#fef2f2;border:1px solid #fca5a5;border-radius:8px;padding:4px 8px;color:#b91c1c;font-size:12px;font-weight:600;">⚠️ Hình ảnh ${label} chưa tải được</span>`;
}

function spliceImagesIntoText(text: string, urlMap: Map<string, string>): string {
  let result = text.replace(/⟦hình:([^⟧]+)⟧/g, (_match, name: string) => {
    const url = urlMap.get(name);
    return url
      ? `<img src='${url}' alt='hình' style='max-width:100%;height:auto' />`
      : imgErrorBadge(name);
  });

  let idx = 0;
  result = result.replace(/⟦hình⟧/g, () => imgErrorBadge(`#${++idx}`));
  result = result.replace(
    /⟦MathType⟧/g,
    ' <span style="color:#b91c1c;background:#fef2f2;border:1px solid #fca5a5;padding:2px 6px;border-radius:4px;font-size:12px;">[LỖI CÔNG THỨC]</span> ',
  );
  return result;
}

export async function docxToQuizJson(
  file: File,
  title?: string,
  onProgress?: (status: string) => void,
): Promise<WordQuizJson> {
  if (!file.name.toLowerCase().endsWith('.docx')) {
    throw new Error('Vui lòng chọn file .docx (Word).');
  }

  const fileMB = file.size / (1024 * 1024);
  if (fileMB > MAX_FILE_MB) {
    throw new Error(`File quá lớn (${fileMB.toFixed(1)} MB). Giới hạn tối đa ${MAX_FILE_MB} MB.`);
  }

  onProgress?.('Đang nạp trình chuyển đổi công thức Word...');
  const omml = await ensureWordLibsLoaded();
  const arrayBuffer = await file.arrayBuffer();

  onProgress?.('Đang đọc cấu trúc file Word & chuyển đổi OMML/MathType...');
  const { text: rawText, zip } = await omml.docxToTextWithLatex!(arrayBuffer);
  const text = normalizeWordMath(fixDomainSetminus(rawText));

  const namedRefs = new Set<string>();
  const refRe = /⟦hình:([^⟧]+)⟧/g;
  let m: RegExpExecArray | null;
  while ((m = refRe.exec(text)) !== null) {
    if (m[1]) namedRefs.add(m[1]);
  }

  let processedText: string;
  if (namedRefs.size > 0) {
    const allImages = await extractImagesFromDocx(zip);
    const imagesToUpload = allImages.filter((img) => namedRefs.has(img.name));
    if (imagesToUpload.length > MAX_IMAGES) {
      throw new Error(
        `File có quá nhiều hình ảnh (${imagesToUpload.length}). Tối đa ${MAX_IMAGES}.`,
      );
    }

    const urlMap = new Map<string, string>();
    for (let i = 0; i < imagesToUpload.length; i += 1) {
      const item = imagesToUpload[i]!;
      onProgress?.(`Đang xử lý hình ảnh (${i + 1}/${imagesToUpload.length})...`);
      try {
        const source =
          item.ext === 'png' ? new Blob([item.blob], { type: 'image/png' }) : item.blob;
        const png = await convertImageToPng(source);
        const pngFilename = item.name.replace(/\.[^.]+$/, '') + '.png';
        const url = await uploadImageWithFallback(png, pngFilename);
        if (url) urlMap.set(item.name, url);
      } catch {
        /* leave missing so error badge renders */
      }
    }
    processedText = spliceImagesIntoText(text, urlMap);
  } else {
    processedText = spliceImagesIntoText(text, new Map());
  }

  onProgress?.('Đang tách câu hỏi, đáp án và lời giải...');
  const questions = parseRichTextQuestions(processedText.split('\n'));
  if (questions.length === 0) {
    throw new Error('Không tìm thấy câu hỏi nào. Hãy dùng định dạng "Câu 1. ... A. ... B. ...".');
  }
  if (questions.length > MAX_QUESTIONS) {
    throw new Error(`File có quá nhiều câu hỏi (${questions.length}). Tối đa ${MAX_QUESTIONS}.`);
  }

  return {
    title: title?.trim() || file.name.replace(/\.docx$/i, ''),
    questions,
  };
}
