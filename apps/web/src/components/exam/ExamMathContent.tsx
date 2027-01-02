import { useEffect, useMemo, useRef } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { sanitizeQuestionHtml } from '../../lib/exam/sanitizeQuestionHtml';
import { normalizeInlineLimitOperators } from '../../lib/katexHelpers';
import './examMathContent.css';

interface ExamMathContentProps {
  content: string;
  className?: string;
  inline?: boolean;
}

const DELIMITERS = [
  { left: '$$', right: '$$', display: true },
  { left: '\\[', right: '\\]', display: true },
  { left: '\\(', right: '\\)', display: false },
  { left: '$', right: '$', display: false },
] as const;

const PROTECTED_NEWLINE_BLOCK_RE = /<(svg|table|pre)\b[\s\S]*?<\/\1>/gi;

function convertNewlinesToBreaks(html: string): string {
  if (!html.includes('\n')) return html;

  let result = '';
  let lastIndex = 0;
  PROTECTED_NEWLINE_BLOCK_RE.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = PROTECTED_NEWLINE_BLOCK_RE.exec(html)) !== null) {
    result += html.slice(lastIndex, match.index).replace(/\r?\n/g, '<br />');
    result += match[0];
    lastIndex = match.index + match[0].length;
  }

  result += html.slice(lastIndex).replace(/\r?\n/g, '<br />');
  return result;
}

export function renderRichMathHtml(rawText: string): string {
  if (!rawText) return '';

  const placeholders: string[] = [];
  let remaining = rawText;
  let output = '';

  while (remaining.length > 0) {
    let earliestIdx = -1;
    let matched: (typeof DELIMITERS)[number] | null = null;

    for (const delim of DELIMITERS) {
      const idx = remaining.indexOf(delim.left);
      if (idx !== -1 && (earliestIdx === -1 || idx < earliestIdx)) {
        earliestIdx = idx;
        matched = delim;
      }
    }

    if (!matched || earliestIdx === -1) {
      output += remaining;
      break;
    }

    output += remaining.slice(0, earliestIdx);
    remaining = remaining.slice(earliestIdx + matched.left.length);

    const closeIdx = remaining.indexOf(matched.right);
    if (closeIdx === -1) {
      output += matched.left + remaining;
      break;
    }

    const mathBody = remaining.slice(0, closeIdx);
    remaining = remaining.slice(closeIdx + matched.right.length);

    let rendered: string;
    try {
      rendered = katex.renderToString(normalizeInlineLimitOperators(mathBody, matched.display), {
        displayMode: matched.display,
        throwOnError: false,
        strict: false,
        trust: false,
      });
    } catch {
      rendered = `${matched.left}${mathBody}${matched.right}`;
    }

    const token = `TOAN1MATHPLACEHOLDER${placeholders.length}END`;
    placeholders.push(rendered);
    output += token;
  }

  let sanitized = sanitizeQuestionHtml(convertNewlinesToBreaks(output));
  for (let i = 0; i < placeholders.length; i += 1) {
    const replacement = placeholders[i] ?? '';
    sanitized = sanitized.replace(`TOAN1MATHPLACEHOLDER${i}END`, () => replacement);
  }
  return sanitized;
}

function wrapWideImageIfTable(img: HTMLImageElement): void {
  if (img.dataset.responsiveChecked === '1') return;
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  if (!w || !h) return;
  img.dataset.responsiveChecked = '1';

  // Wide landscape variation tables / wide statistical strips benefit from horizontal scroll on mobile
  if (w >= 360 && w / h >= 2.15 && !img.closest('.exam-table-scroll')) {
    const cappedWidth = Math.min(Math.round(w), 720);
    img.classList.add('exam-img-wide-table');
    img.style.setProperty('--img-natural-w', `${cappedWidth}px`);
    const wrapper = document.createElement('div');
    wrapper.className = 'exam-table-scroll exam-table-scroll--img';
    img.parentNode?.insertBefore(wrapper, img);
    wrapper.appendChild(img);
  }
}

export default function ExamMathContent({
  content,
  className = '',
  inline = false,
}: ExamMathContentProps) {
  const html = useMemo(() => renderRichMathHtml(content || ''), [content]);
  const containerRef = useRef<HTMLDivElement>(null);
  const cls = inline ? `inline-math ${className}`.trim() : `math-content ${className}`.trim();

  useEffect(() => {
    if (inline) return;
    const root = containerRef.current;
    if (!root) return;

    const cleanups: Array<() => void> = [];
    const imgs = Array.from(root.querySelectorAll('img'));
    for (const img of imgs) {
      if (img.complete && img.naturalWidth > 0) {
        wrapWideImageIfTable(img);
      } else {
        const onLoad = () => wrapWideImageIfTable(img);
        img.addEventListener('load', onLoad, { once: true });
        cleanups.push(() => img.removeEventListener('load', onLoad));
      }
    }

    return () => {
      for (const cleanup of cleanups) cleanup();
    };
  }, [html, inline]);

  if (inline) {
    return <span className={cls} dangerouslySetInnerHTML={{ __html: html }} />;
  }
  return <div ref={containerRef} className={cls} dangerouslySetInnerHTML={{ __html: html }} />;
}
