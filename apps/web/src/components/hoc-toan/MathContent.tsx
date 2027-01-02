import { useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { normalizeInlineLimitOperators } from '../../lib/katexHelpers';

interface MathContentProps {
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

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Formats the small Markdown subset used by lesson content after escaping it. */
function renderInlineMarkdown(text: string): string {
  let html = escapeHtml(text);
  const code: string[] = [];
  html = html.replace(/`([^`\n]+)`/g, (_match, value: string) => {
    const token = `\u0000CODE${code.length}\u0000`;
    code.push(`<code>${value}</code>`);
    return token;
  });
  html = html.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
  html = html.replace(/\n/g, '<br>');
  return html.replace(
    // NUL bytes are internal sentinel delimiters for inline-code tokens, not user input.
    // eslint-disable-next-line no-control-regex
    /\u0000CODE(\d+)\u0000/g,
    (_match, index: string) => code[Number(index)] ?? '',
  );
}

/**
 * Parses plain text with LaTeX delimiters ($$...$$, \[...\], \(...\), $...$)
 * into safe HTML with server/client-identical KaTeX markup.
 */
export function renderMathHtml(text: string): string {
  if (!text) return '';

  let result = '';
  let remaining = text;

  while (remaining.length > 0) {
    let earliestIndex = -1;
    let matchedDelim: (typeof DELIMITERS)[number] | null = null;

    for (const delim of DELIMITERS) {
      const idx = remaining.indexOf(delim.left);
      if (idx !== -1 && (earliestIndex === -1 || idx < earliestIndex)) {
        earliestIndex = idx;
        matchedDelim = delim;
      }
    }

    if (matchedDelim === null || earliestIndex === -1) {
      result += renderInlineMarkdown(remaining);
      break;
    }

    result += renderInlineMarkdown(remaining.slice(0, earliestIndex));
    remaining = remaining.slice(earliestIndex + matchedDelim.left.length);

    const closeIdx = remaining.indexOf(matchedDelim.right);
    if (closeIdx === -1) {
      result += escapeHtml(matchedDelim.left + remaining);
      break;
    }

    const mathContent = remaining.slice(0, closeIdx);
    remaining = remaining.slice(closeIdx + matchedDelim.right.length);

    try {
      result += katex.renderToString(
        normalizeInlineLimitOperators(mathContent, matchedDelim.display),
        {
          displayMode: matchedDelim.display,
          throwOnError: false,
          strict: false,
          trust: false,
        },
      );
    } catch {
      result += escapeHtml(matchedDelim.left + mathContent + matchedDelim.right);
    }
  }

  return result;
}

export default function MathContent({ content, className = '', inline = false }: MathContentProps) {
  const html = useMemo(() => renderMathHtml(content || ''), [content]);
  const combinedClassName = inline
    ? `inline-math ${className}`.trim()
    : `math-content ${className}`.trim();

  if (inline) {
    return <span className={combinedClassName} dangerouslySetInnerHTML={{ __html: html }} />;
  }

  return <div className={combinedClassName} dangerouslySetInnerHTML={{ __html: html }} />;
}
