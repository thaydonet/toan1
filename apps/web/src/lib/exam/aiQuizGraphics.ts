import { renderAndUploadTikz, uploadSvgToCloudinary } from '../cong-cu/latexParser';
import { AI_CONTENT_FIELDS, parseAIQuiz, type AIFigure, type AIQuiz } from './aiQuiz';
import { sanitizeInlineSvg } from './sanitizeQuestionHtml';

const MAX_FIGURES = 60;
const MAX_CODE_LENGTH = 30000;

type GraphicResult = {
  markup: string;
  status: AIFigure['status'];
  url?: string;
  error?: string;
};

const comment = (id: string) => `<!--AI-FIGURE:${id}-->`;
const imageTag = (url: string) =>
  `<img src="${url}" alt="Hình minh họa" style="max-width:100%;height:auto" />`;

function safeImageUrl(url: string): string {
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:') throw new Error('Link ảnh phải dùng HTTPS.');
  return parsed.href.replace(/"/g, '%22');
}

async function renderFigure(figure: AIFigure): Promise<GraphicResult> {
  if (!figure.code?.trim() || figure.format === 'none') {
    return { markup: comment(figure.id), status: 'missing', error: 'Hình cần bổ sung thủ công.' };
  }
  if (figure.code.length > MAX_CODE_LENGTH) {
    return { markup: comment(figure.id), status: 'error', error: 'Mã hình quá dài.' };
  }
  try {
    if (figure.format === 'svg') {
      const svg = sanitizeInlineSvg(figure.code);
      if (figure.delivery === 'inline') return { markup: svg, status: 'inline' };
      const url = await uploadSvgToCloudinary(svg, `ai-${figure.id}`);
      return url
        ? { markup: imageTag(safeImageUrl(url)), status: 'success', url: safeImageUrl(url) }
        : { markup: svg, status: 'inline', error: 'Dùng SVG inline.' };
    }

    const code = figure.code.trim();
    if (
      !code.startsWith('\\begin{tikzpicture}') ||
      !code.endsWith('\\end{tikzpicture}') ||
      /\\(?:documentclass|usepackage|input|include|write|read|openout|openin|catcode|directlua|csname)\b/.test(
        code,
      )
    ) {
      throw new Error('Chỉ hỗ trợ đoạn tikzpicture độc lập.');
    }
    const result = await renderAndUploadTikz(code);
    if (result.url) {
      const url = safeImageUrl(result.url);
      return { markup: imageTag(url), status: 'success', url };
    }
    if (result.svg) {
      return {
        markup: sanitizeInlineSvg(result.svg),
        status: 'inline',
        error: result.error || 'Dùng SVG inline.',
      };
    }
    return {
      markup: comment(figure.id),
      status: 'error',
      error: result.error || 'Không render được TikZ.',
    };
  } catch (e) {
    return {
      markup: comment(figure.id),
      status: 'error',
      error: e instanceof Error ? e.message : 'Lỗi dựng hình.',
    };
  }
}

export async function prepareAIQuizGraphics(
  json: string,
  onProgress: (message: string) => void = () => {},
): Promise<AIQuiz> {
  const quiz = parseAIQuiz(json);

  for (const q of quiz.questions) {
    const figures: AIFigure[] = (q.figures || []).map((f) => ({
      ...f,
      status: 'pending' as const,
      url: undefined,
      error: undefined,
      markup: undefined,
    }));

    for (const field of AI_CONTENT_FIELDS) {
      const val = q[field];
      if (typeof val !== 'string') continue;
      const existing = new Set(figures.map((f) => f.id));

      let nextVal = val.replace(
        /\\begin\{tikzpicture\}[\s\S]*?\\end\{tikzpicture\}|<svg\b[^>]*>[\s\S]*?<\/svg>/gi,
        (code: string) => {
          let n = figures.length + 1;
          while (existing.has(`auto-${n}`)) n += 1;
          const id = `auto-${n}`;
          existing.add(id);
          figures.push({
            id,
            field,
            code,
            format: code.startsWith('<') ? 'svg' : 'tikz',
            status: 'pending',
          });
          return `[[FIGURE:${id}]]`;
        },
      );

      nextVal = nextVal.replace(
        /\[\[FIGURE:([a-zA-Z0-9_-]{1,80})\]\]/g,
        (placeholder, id: string) => {
          if (figures.some((f) => f.id === id && f.field === field)) return placeholder;
          const other = figures.find((f) => f.id === id);
          let newId = id;
          let n = figures.length + 1;
          while (existing.has(newId)) newId = `auto-${n++}`;
          existing.add(newId);
          figures.push(
            other
              ? { ...other, id: newId, field }
              : { id: newId, field, format: 'none', status: 'pending' },
          );
          return `[[FIGURE:${newId}]]`;
        },
      );

      q[field] = nextVal;
    }

    if (figures.length > 0) q.figures = figures;
  }

  const total = quiz.questions.reduce(
    (n, q) =>
      n + (q.figures?.filter((f) => f.status !== 'success' && f.status !== 'inline').length || 0),
    0,
  );
  if (total > MAX_FIGURES) {
    throw new Error(`Đề có quá nhiều hình (${total}). Tối đa ${MAX_FIGURES} hình mỗi lượt.`);
  }

  const cache = new Map<string, Promise<GraphicResult>>();
  let done = 0;

  for (let i = 0; i < quiz.questions.length; i += 1) {
    const q = quiz.questions[i]!;
    for (const figure of q.figures || []) {
      if (figure.status === 'success' || figure.status === 'inline') continue;
      onProgress(`Đang xử lý hình minh họa ${done + 1}/${total} (câu ${i + 1})...`);
      const key = `${figure.format}:${figure.delivery || 'cloudinary'}:${figure.code ?? ''}`;
      if (!cache.has(key)) cache.set(key, renderFigure(figure));
      const cached = await cache.get(key)!;
      const result =
        cached.status === 'missing' || cached.status === 'error'
          ? { ...cached, markup: comment(figure.id) }
          : cached;

      const placeholder = `[[FIGURE:${figure.id}]]`;
      const old = q[figure.field] || '';
      const hasPlaceholder = old.includes(placeholder) || old.includes(comment(figure.id));
      q[figure.field] = hasPlaceholder
        ? old.split(placeholder).join(result.markup).split(comment(figure.id)).join(result.markup)
        : `${old}\n${result.markup}`;

      figure.status = result.status;
      figure.url = result.url;
      figure.error = result.error;
      figure.markup = result.markup;

      if (result.status === 'missing' || result.status === 'error') {
        q.needs_review = true;
        const note = `Hình ${figure.id}: ${result.error}`;
        if (!q.review_notes?.includes(note)) {
          q.review_notes = [q.review_notes, note].filter(Boolean).join('\n');
        }
      }
      done += 1;
    }
  }

  return quiz;
}
