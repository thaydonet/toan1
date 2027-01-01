import { useMemo, type KeyboardEvent, type MouseEvent } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { normalizeInlineLimitOperators } from '../../lib/katexHelpers';

interface CommunityMathContentProps {
  content: string;
  className?: string;
}

export interface YouTubeEmbedInfo {
  videoId: string;
  startSeconds: number | null;
  embedUrl: string;
}

const DELIMITERS = [
  { left: '$$', right: '$$', display: true },
  { left: '\\[', right: '\\]', display: true },
  { left: '\\(', right: '\\)', display: false },
  { left: '$', right: '$', display: false },
] as const;

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
  'youtu.be',
]);
const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{11}$/;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function unescapeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

export function parseSafeHttpUrl(raw: string): URL | null {
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function parseYouTubeStartSeconds(raw: string | null): number | null {
  if (!raw) return null;
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned) return null;
  if (/^\d+s?$/.test(cleaned)) {
    const secs = Number.parseInt(cleaned.replace(/s$/, ''), 10);
    return Number.isFinite(secs) && secs > 0 ? secs : null;
  }
  const match = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(cleaned);
  if (!match) return null;
  const hours = match[1] ? Number.parseInt(match[1], 10) : 0;
  const minutes = match[2] ? Number.parseInt(match[2], 10) : 0;
  const seconds = match[3] ? Number.parseInt(match[3], 10) : 0;
  const total = hours * 3600 + minutes * 60 + seconds;
  return total > 0 ? total : null;
}

export function extractYouTubeEmbed(rawUrl: string): YouTubeEmbedInfo | null {
  const url = parseSafeHttpUrl(rawUrl);
  if (!url) return null;
  const host = url.hostname.toLowerCase();
  if (!YOUTUBE_HOSTS.has(host)) return null;

  const segments = url.pathname.split('/').filter(Boolean);
  let videoId = '';
  if (host === 'youtu.be') {
    videoId = segments[0] ?? '';
  } else if (segments[0] === 'watch' || url.pathname === '/') {
    videoId = url.searchParams.get('v') ?? '';
  } else if (
    segments[0] === 'shorts' ||
    segments[0] === 'embed' ||
    segments[0] === 'live' ||
    segments[0] === 'v'
  ) {
    videoId = segments[1] ?? '';
  }

  if (!YOUTUBE_ID_RE.test(videoId)) {
    return null;
  }

  const startSeconds =
    parseYouTubeStartSeconds(url.searchParams.get('t')) ??
    parseYouTubeStartSeconds(url.searchParams.get('start'));
  const embedUrl = startSeconds
    ? `https://www.youtube.com/embed/${videoId}?start=${startSeconds}`
    : `https://www.youtube.com/embed/${videoId}`;

  return { videoId, startSeconds, embedUrl };
}

function splitTrailingUrlPunctuation(raw: string): { url: string; trailing: string } {
  let url = raw;
  let trailing = '';
  while (url.length > 0) {
    const last = url[url.length - 1]!;
    if (
      last === '.' ||
      last === ',' ||
      last === ';' ||
      last === ':' ||
      last === '!' ||
      last === '?'
    ) {
      trailing = last + trailing;
      url = url.slice(0, -1);
      continue;
    }
    if (last === ')') {
      const openCount = (url.match(/\(/g) ?? []).length;
      const closeCount = (url.match(/\)/g) ?? []).length;
      if (closeCount > openCount) {
        trailing = last + trailing;
        url = url.slice(0, -1);
        continue;
      }
    }
    break;
  }
  return { url, trailing };
}

function stripMaskedSegmentsForUrlScan(text: string): string {
  // Remove inline code, LaTeX math, and inline spoilers so hidden spoiler videos aren't leaked.
  let cleaned = text.replace(/`[^`\n]+`/g, ' ');
  cleaned = cleaned.replace(/\|\|[^|\n]+?\|\|/g, ' ');
  cleaned = cleaned.replace(/\$\$[\s\S]*?\$\$/g, ' ');
  cleaned = cleaned.replace(/\\\[[\s\S]*?\\\]/g, ' ');
  cleaned = cleaned.replace(/\\\([\s\S]*?\\\)/g, ' ');
  cleaned = cleaned.replace(/\$[^$\n]+\$/g, ' ');
  return cleaned;
}

export function extractYouTubeEmbedsFromText(text: string, maxEmbeds = 3): YouTubeEmbedInfo[] {
  if (!text) return [];
  const cleaned = stripMaskedSegmentsForUrlScan(text);
  const urlMatches = cleaned.match(/https?:\/\/[^\s<>"'`|)\]]+(?:\)[^\s<>"'`|)\]]*)*/gi) ?? [];
  const seen = new Set<string>();
  const out: YouTubeEmbedInfo[] = [];

  for (const rawMatch of urlMatches) {
    const { url } = splitTrailingUrlPunctuation(rawMatch);
    const embed = extractYouTubeEmbed(url);
    if (!embed || seen.has(embed.videoId)) continue;
    seen.add(embed.videoId);
    out.push(embed);
    if (out.length >= maxEmbeds) break;
  }

  return out;
}

function renderSafeMarkdownSegment(text: string): string {
  let html = escapeHtml(text);
  const codeTokens: string[] = [];
  const imageTokens: string[] = [];
  const linkTokens: string[] = [];

  // 1. Protect inline code `...` first so URLs inside code stay literal.
  html = html.replace(/`([^`\n]+)`/g, (_match, value: string) => {
    const token = `\u0000CMCODE${codeTokens.length}\u0000`;
    codeTokens.push(`<code class="cm-inline-code">${value}</code>`);
    return token;
  });

  // 1b. Convert Markdown images ![alt](https://...) into safe lazy images.
  html = html.replace(
    /!\[([^\]]*)\]\((https:\/\/[^\s<>"')]+)\)/gi,
    (full, rawAlt: string, rawUrl: string) => {
      const safeUrl = parseSafeHttpUrl(unescapeHtmlEntities(rawUrl));
      if (!safeUrl || safeUrl.protocol !== 'https:') return full;
      const alt = rawAlt.trim() || 'Ảnh minh họa';
      const token = `\u0000CMIMG${imageTokens.length}\u0000`;
      imageTokens.push(
        `<a class="cm-inline-img-link" href="${escapeHtml(safeUrl.href)}" target="_blank" rel="noopener noreferrer"><img class="cm-inline-img" src="${escapeHtml(safeUrl.href)}" alt="${alt}" loading="lazy" /></a>`,
      );
      return token;
    },
  );

  // 2. Convert Markdown links [label](https?://...) into safe target="_blank" links.
  html = html.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s<>"')]+)\)/gi,
    (full, label: string, rawUrl: string) => {
      const safeUrl = parseSafeHttpUrl(unescapeHtmlEntities(rawUrl));
      if (!safeUrl) return full;
      const token = `\u0000CMLINK${linkTokens.length}\u0000`;
      linkTokens.push(
        `<a class="cm-link" href="${escapeHtml(safeUrl.href)}" target="_blank" rel="noopener noreferrer">${label}</a>`,
      );
      return token;
    },
  );

  // 3. Convert bare http(s)://... URLs into safe target="_blank" links before bold/italic formatting.
  html = html.replace(/https?:\/\/[^\s<>"'`|]+/gi, (rawMatch: string) => {
    const { url, trailing } = splitTrailingUrlPunctuation(rawMatch);
    const safeUrl = parseSafeHttpUrl(unescapeHtmlEntities(url));
    if (!safeUrl) return rawMatch;
    const token = `\u0000CMLINK${linkTokens.length}\u0000`;
    linkTokens.push(
      `<a class="cm-link" href="${escapeHtml(safeUrl.href)}" target="_blank" rel="noopener noreferrer">${url}</a>`,
    );
    return `${token}${trailing}`;
  });

  // 4. Inline spoilers ||...||
  html = html.replace(/\|\|([^|\n]+?)\|\|/g, (_match, secret: string) => {
    return `<span role="button" tabindex="0" class="cm-inline-spoiler" data-revealed="0" title="Bấm để xem nội dung ẩn">${secret}</span>`;
  });

  // 5. Bold & italic
  html = html.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');

  // 6. Blockquotes & bullet lines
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

  // 7. Restore image, link & inline-code tokens
  html = html.replace(
    // NUL bytes are internal sentinel delimiters for image tokens, not user input.
    // eslint-disable-next-line no-control-regex
    /\u0000CMIMG(\d+)\u0000/g,
    (_match, idx: string) => imageTokens[Number(idx)] ?? '',
  );
  html = html.replace(
    // NUL bytes are internal sentinel delimiters for link tokens, not user input.
    // eslint-disable-next-line no-control-regex
    /\u0000CMLINK(\d+)\u0000/g,
    (_match, idx: string) => linkTokens[Number(idx)] ?? '',
  );
  return html.replace(
    // NUL bytes are internal sentinel delimiters for inline-code tokens, not user input.
    // eslint-disable-next-line no-control-regex
    /\u0000CMCODE(\d+)\u0000/g,
    (_match, idx: string) => codeTokens[Number(idx)] ?? '',
  );
}

/**
 * Parses plain user-authored text with LaTeX delimiters ($$...$$, \[...\], \(...\), $...$),
 * safe Markdown + inline spoilers (||...||), and auto-linked URLs into sanitized HTML.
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
      katexHtml = katex.renderToString(normalizeInlineLimitOperators(mathBody, matched.display), {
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
  const youtubeEmbeds = useMemo(() => extractYouTubeEmbedsFromText(content || ''), [content]);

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
    <div className={`cm-math-wrap ${className}`.trim()}>
      <div
        className="cm-math-content"
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {youtubeEmbeds.length > 0 && (
        <div className="cm-yt-list">
          {youtubeEmbeds.map((item) => (
            <div key={item.videoId} className="cm-yt-embed">
              <iframe
                src={item.embedUrl}
                title={`Video YouTube ${item.videoId}`}
                loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
