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

function parseSvgDimension(raw: string | null): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const match = /^(\d+(?:\.\d+)?)\s*(px|pt)?$/i.exec(trimmed);
  if (!match?.[1]) return null;
  const value = Number.parseFloat(match[1]);
  if (!Number.isFinite(value) || value <= 0) return null;
  return match[2]?.toLowerCase() === 'pt' ? value * (96 / 72) : value;
}

function resolveSvgDimensions(svgEl: Element): { width: number | null; height: number | null } {
  const vb = svgEl.getAttribute('viewBox');
  if (vb) {
    const parts = vb
      .trim()
      .split(/[\s,]+/)
      .map((n) => Number.parseFloat(n));
    if (parts.length === 4 && Number.isFinite(parts[2]) && Number.isFinite(parts[3])) {
      const vbW = parts[2]!;
      const vbH = parts[3]!;
      const attrW = parseSvgDimension(svgEl.getAttribute('width'));
      const attrH = parseSvgDimension(svgEl.getAttribute('height'));
      return {
        width: attrW ?? (vbW > 0 ? vbW : null),
        height: attrH ?? (vbH > 0 ? vbH : null),
      };
    }
  }
  return {
    width: parseSvgDimension(svgEl.getAttribute('width')),
    height: parseSvgDimension(svgEl.getAttribute('height')),
  };
}

function sanitizeMarkup(
  html: string,
  tags: string[],
  attrs: string[],
  enhanceResponsiveMedia = false,
): string {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    const basic = html.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '');
    if (!enhanceResponsiveMedia) return basic;
    return basic.replace(
      /<table\b[\s\S]*?<\/table>/gi,
      (tbl) => `<div class="exam-table-scroll">${tbl}</div>`,
    );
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

  if (enhanceResponsiveMedia) {
    const tables = Array.from(container.querySelectorAll('table'));
    for (const table of tables) {
      if (table.closest('.exam-table-scroll')) continue;
      if (table.parentElement?.closest('table')) continue;
      const wrapper = document.createElement('div');
      wrapper.className = 'exam-table-scroll';
      table.parentNode?.insertBefore(wrapper, table);
      wrapper.appendChild(table);
    }

    const rootSvgs = Array.from(container.querySelectorAll('svg')).filter(
      (svg) => !svg.parentElement?.closest('svg'),
    );
    for (const svg of rootSvgs) {
      if (!svg.getAttribute('viewBox')) {
        const attrW = parseSvgDimension(svg.getAttribute('width'));
        const attrH = parseSvgDimension(svg.getAttribute('height'));
        if (attrW && attrH) {
          svg.setAttribute('viewBox', `0 0 ${attrW} ${attrH}`);
        }
      }
      const { width, height } = resolveSvgDimensions(svg);
      const isWideTableSvg =
        width !== null && height !== null && height > 0 && width >= 380 && width / height >= 2.2;
      if (isWideTableSvg && !svg.closest('.exam-table-scroll')) {
        const displayWidth = Math.min(Math.round(width), 720);
        svg.classList.add('exam-svg-table');
        svg.setAttribute(
          'style',
          `display:block;min-width:${displayWidth}px;width:${displayWidth}px;height:auto;margin:0 auto;`,
        );
        const wrapper = document.createElement('div');
        wrapper.className = 'exam-table-scroll exam-table-scroll--svg';
        svg.parentNode?.insertBefore(wrapper, svg);
        wrapper.appendChild(svg);
      } else {
        svg.classList.add('exam-svg-figure');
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
    true,
  );
}
