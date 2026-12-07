import DOMPurify from 'dompurify';

const SVG_TAGS = [
  'svg',
  'g',
  'path',
  'line',
  'polyline',
  'polygon',
  'rect',
  'circle',
  'ellipse',
  'use',
  'symbol',
  'text',
  'tspan',
  'defs',
  'marker',
  'clippath',
  'title',
  'desc',
];

const SVG_ATTRS = [
  'xmlns',
  'viewBox',
  'preserveAspectRatio',
  'x',
  'y',
  'x1',
  'y1',
  'x2',
  'y2',
  'cx',
  'cy',
  'r',
  'rx',
  'ry',
  'd',
  'points',
  'fill',
  'fill-rule',
  'stroke',
  'stroke-width',
  'stroke-dasharray',
  'stroke-linecap',
  'stroke-linejoin',
  'transform',
  'opacity',
  'id',
  'font-size',
  'font-family',
  'font-weight',
  'font-style',
  'text-anchor',
  'dominant-baseline',
  'dx',
  'dy',
  'marker-start',
  'marker-mid',
  'marker-end',
  'markerWidth',
  'markerHeight',
  'refX',
  'refY',
  'orient',
  'markerUnits',
  'clip-path',
  'href',
  'xlink:href',
  'fill-opacity',
  'stroke-opacity',
];

function sanitizeMarkup(html: string, tags: string[], attrs: string[]): string {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return html.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '');
  }

  const cleanedHtml = String(
    DOMPurify.sanitize(html, {
      ALLOWED_TAGS: tags,
      ALLOWED_ATTR: attrs,
      ALLOW_DATA_ATTR: false,
    }),
  );

  const container = document.createElement('div');
  container.innerHTML = cleanedHtml;

  const svgNodes = Array.from(container.querySelectorAll('svg, svg *'));
  for (const element of svgNodes) {
    const attrList = Array.from(element.attributes);
    for (const attr of attrList) {
      if (
        (['href', 'xlink:href'].includes(attr.name) && !/^#[\w:.-]+$/.test(attr.value)) ||
        (/url\s*\(/i.test(attr.value) && !/^url\(\s*['"]?#[\w:.-]+['"]?\s*\)$/i.test(attr.value))
      ) {
        element.removeAttribute(attr.name);
      }
    }
  }

  return container.innerHTML;
}

export function sanitizeInlineSvg(svg: string): string {
  const cleaned = sanitizeMarkup(svg, SVG_TAGS, [...SVG_ATTRS, 'width', 'height']).trim();
  if (!/^<svg[\s>]/i.test(cleaned) || !/<\/svg>$/i.test(cleaned)) {
    throw new Error('SVG không hợp lệ.');
  }
  return cleaned;
}

export function sanitizeQuestionHtml(html: string): string {
  return sanitizeMarkup(
    html,
    [
      'p',
      'br',
      'span',
      'div',
      'b',
      'strong',
      'i',
      'em',
      'u',
      's',
      'sub',
      'sup',
      'ul',
      'ol',
      'li',
      'table',
      'thead',
      'tbody',
      'tr',
      'th',
      'td',
      'img',
      'blockquote',
      'pre',
      'code',
      ...SVG_TAGS,
    ],
    [
      'src',
      'alt',
      'title',
      'width',
      'height',
      'colspan',
      'rowspan',
      'border',
      'cellspacing',
      'cellpadding',
      'align',
      'valign',
      'style',
      'color',
      'bgcolor',
      ...SVG_ATTRS,
    ],
  );
}
