export const ESSAY_MAX_CHARS = 10_000;
export const ESSAY_MAX_IMAGES = 10;
export const ESSAY_IMAGES_MARKER = '<!--essay-images-->';

export interface ParsedEssayAnswer {
  text: string;
  images: string[];
}

const HTTP_URL_RE = /^https?:\/\/[^\s"'<>]+$/i;
const IMG_TAG_RE = /<img\b[^>]*>/gi;
const IMG_SRC_HTTP_RE = /\bsrc\s*=\s*(?:"(https?:\/\/[^"]+)"|'(https?:\/\/[^']+)')/i;

function unescapeAttr(value: string): string {
  return value
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function extractImageUrls(html: string): string[] {
  const urls: string[] = [];
  const tags = html.match(IMG_TAG_RE);
  if (!tags) return urls;
  for (const tag of tags) {
    const match = IMG_SRC_HTTP_RE.exec(tag);
    const rawUrl = match?.[1] ?? match?.[2];
    if (!rawUrl) continue;
    const decoded = unescapeAttr(rawUrl).trim();
    if (HTTP_URL_RE.test(decoded)) {
      urls.push(decoded);
    }
  }
  return urls;
}

export function parseEssayAnswer(raw: string): ParsedEssayAnswer {
  if (!raw) {
    return { text: '', images: [] };
  }

  if (raw.startsWith(ESSAY_IMAGES_MARKER)) {
    return {
      text: '',
      images: extractImageUrls(raw.slice(ESSAY_IMAGES_MARKER.length)),
    };
  }

  const markerWithNewline = `\n${ESSAY_IMAGES_MARKER}`;
  const markerIdx = raw.lastIndexOf(markerWithNewline);
  if (markerIdx !== -1) {
    return {
      text: raw.slice(0, markerIdx),
      images: extractImageUrls(raw.slice(markerIdx + markerWithNewline.length)),
    };
  }

  const fallbackImages: string[] = [];
  const stripped = raw.replace(IMG_TAG_RE, (tag) => {
    const match = IMG_SRC_HTTP_RE.exec(tag);
    const rawUrl = match?.[1] ?? match?.[2];
    if (!rawUrl) return tag;
    const decoded = unescapeAttr(rawUrl).trim();
    if (!HTTP_URL_RE.test(decoded)) return tag;
    fallbackImages.push(decoded);
    return '';
  });

  if (fallbackImages.length === 0) {
    return { text: raw, images: [] };
  }

  return {
    text: stripped.trim().length === 0 ? '' : stripped,
    images: fallbackImages,
  };
}

export function serializeEssayAnswer(text: string, images: readonly string[]): string {
  const validImages = images
    .map((url) => url.trim())
    .filter((url) => HTTP_URL_RE.test(url));

  if (validImages.length === 0) {
    return text;
  }

  const imgTags = validImages
    .map(
      (url, idx) =>
        `<img src="${escapeAttr(url)}" alt="Ảnh bài làm ${idx + 1}" style="max-width:100%;height:auto" />`,
    )
    .join('\n');

  if (text.length === 0) {
    return `${ESSAY_IMAGES_MARKER}${imgTags}`;
  }

  return `${text}\n${ESSAY_IMAGES_MARKER}${imgTags}`;
}

export function maxTextLengthForEssay(
  images: readonly string[],
  maxTotalChars = ESSAY_MAX_CHARS,
): number {
  const validCount = images.filter((url) => HTTP_URL_RE.test(url.trim())).length;
  if (validCount === 0) {
    return maxTotalChars;
  }
  const overhead = serializeEssayAnswer('x', images).length - 1;
  return Math.max(0, maxTotalChars - overhead);
}
