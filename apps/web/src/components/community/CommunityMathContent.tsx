import { useMemo, type KeyboardEvent, type MouseEvent } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

interface CommunityMathContentProps {
  content: string;
  className?: string;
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

function renderSafeMarkdownSegment(text: string): string {
  let html = escapeHtml(text);
  const codeTokens: string[] = [];

  html = html.replace(/`([^`\n]+)`/g, (_match, value: string) => {
    const token = `\u0000CMCODE${codeTokens.length}\u0000`;
    codeTokens.push(`<code class="cm-inline-code">${value}</code>`);
    return token;
  });

  // Inline spoilers ||...||
  html = html.replace(/\|\|([^|\n]+?)\|\|/g, (_match, secret: string) => {
    return `<span role="button" tabindex="0" class="cm-inline-spoiler" data-revealed="0" title="Bấm để xem nội dung ẩn">${secret}</span>`;
  });

  // Bold & italic
  html = html.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');

  // Blockquotes & bullet lines (process line by line after inline escapes)
  const lines = html.split('\n');
  const renderedLines = lines.map((line) => {
    if (line.startsWith('&gt; ')) {
      return `<blockquote class="cm-blockquote">${line.slice(5)}</blockquote>`;
    }
    if (line.startsWith('- ')) {
      return `<div class="cm-list-item"><span class="cm-list-dot" aria-hidden="true">•</span><span>${line.slice(2)}</span></div>`;
    }
    return line;
  });

  html = renderedLines.join('<br>');
  html = html.replace(/(<\/blockquote>|<\/div>)<br>/g, '$1');

  return html.replace(
    // NUL bytes are internal sentinel delimiters for inline-code tokens, not user input.
    // eslint-disable-next-line no-control-regex
    /\u0000CMCODE(\d+)\u0000/g,
    (_match, idx: string) => codeTokens[Number(idx)] ?? '',
  );
}

/**
 * Parses plain user-authored text with LaTeX delimiters ($$...$$, \[...\], \(...\), $...$)
 * and a safe Markdown + inline spoiler (||...||) subset into sanitized HTML.
 */
export function renderCommunityMathHtml(text: string): string {
  if (!text) return '';

  const mathTokens: string[] = [];
  let remaining = text;
  let masked = '';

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

    if (matched === null || earliestIdx === -1) {
      masked += remaining;
      break;
    }

    masked += remaining.slice(0, earliestIdx);
    remaining = remaining.slice(earliestIdx + matched.left.length);

    const closeIdx = remaining.indexOf(matched.right);
    if (closeIdx === -1) {
      masked += matched.left + remaining;
      break;
    }

    const mathBody = remaining.slice(0, closeIdx);
    remaining = remaining.slice(closeIdx + matched.right.length);

    let katexHtml: string;
    try {
      katexHtml = katex.renderToString(mathBody, {
        displayMode: matched.display,
        throwOnError: false,
        strict: false,
        trust: false,
      });
    } catch {
      katexHtml = escapeHtml(matched.left + mathBody + matched.right);
    }

    const token = `\u0000CMMATH${mathTokens.length}\u0000`;
    mathTokens.push(katexHtml);
    masked += token;
  }

  const mdHtml = renderSafeMarkdownSegment(masked);
  return mdHtml.replace(
    // NUL bytes are internal sentinel delimiters for KaTeX placeholders, not user input.
    // eslint-disable-next-line no-control-regex
    /\u0000CMMATH(\d+)\u0000/g,
    (_match, idx: string) => mathTokens[Number(idx)] ?? '',
  );
}

function toggleSpoilerTarget(target: EventTarget | null) {
  if (!(target instanceof Element)) return;
  const spoiler = target.closest('.cm-inline-spoiler');
  if (!spoiler) return;
  const revealed = spoiler.getAttribute('data-revealed') === '1';
  spoiler.setAttribute('data-revealed', revealed ? '0' : '1');
}

export default function CommunityMathContent({
  content,
  className = '',
}: CommunityMathContentProps) {
  const html = useMemo(() => renderCommunityMathHtml(content || ''), [content]);

  const handleClick = (e: MouseEvent<HTMLDivElement>) => {
    toggleSpoilerTarget(e.target);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      const target = e.target;
      if (target instanceof Element && target.closest('.cm-inline-spoiler')) {
        e.preventDefault();
        toggleSpoilerTarget(target);
      }
    }
  };

  return (
    <div
      className={`cm-math-content ${className}`.trim()}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
