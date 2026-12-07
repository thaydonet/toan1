import { useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { sanitizeQuestionHtml } from '../../lib/exam/sanitizeQuestionHtml';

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
      rendered = katex.renderToString(mathBody, {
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

  let sanitized = sanitizeQuestionHtml(output.replace(/\n/g, '<br />'));
  for (let i = 0; i < placeholders.length; i += 1) {
    const replacement = placeholders[i] ?? '';
    sanitized = sanitized.replace(`TOAN1MATHPLACEHOLDER${i}END`, () => replacement);
  }
  return sanitized;
}

export default function ExamMathContent({
  content,
  className = '',
  inline = false,
}: ExamMathContentProps) {
  const html = useMemo(() => renderRichMathHtml(content || ''), [content]);
  const cls = inline ? `inline-math ${className}`.trim() : `math-content ${className}`.trim();

  if (inline) {
    return <span className={cls} dangerouslySetInnerHTML={{ __html: html }} />;
  }
  return <div className={cls} dangerouslySetInnerHTML={{ __html: html }} />;
}
