/**
 * Chuẩn hóa cú pháp tập số thực R \ { ... } bị lỗi dấu ngoặc nhọn trong chuỗi LaTeX.
 */
export function fixDomainSetminus(str: string): string {
  if (!str) return str;
  return str
    .replace(
      /((\\mathbb\{R\}|\\mathbf\{R\}|\\mathrm\{R\}|\\mathbb\s+R|ℝ|\bR))\s*(?:\\{1,2}(?:setminus|backslash|smallsetminus)|\\|∖)?\s*(\\{1,2})left\s*\\{1,2}\{\s*([\s\S]*?)\s*\\{1,2}right\s*\\{1,2}\}/g,
      (_match, rSym: string, _g2: string, slash: string, inner: string) => {
        const bs = slash.length === 2 ? '\\\\' : '\\';
        return `${rSym}${bs}setminus${bs}{${inner.trim()}${bs}}`;
      },
    )
    .replace(
      /((\\mathbb\{R\}|\\mathbf\{R\}|\\mathrm\{R\}|\\mathbb\s+R|ℝ|\bR))\s*(?:(\\{1,2})(?:setminus|backslash|smallsetminus)|\\|∖)?\s*(\\{1,2})\{\s*([^{}\n]+?)\s*\\{1,2}\}/g,
      (_match, rSym: string, _g2: string, opSlash: string, braceSlash: string, inner: string) => {
        const slash = braceSlash || opSlash || '\\';
        const bs = slash.length === 2 ? '\\\\' : '\\';
        return `${rSym}${bs}setminus${bs}{${inner.trim()}${bs}}`;
      },
    );
}

/**
 * Tải Blob xuống máy người dùng không cần thư viện ngoài.
 */
export function downloadBlob(blob: Blob, filename: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Giải mã HTML entities và gạch chéo LaTeX từ WordPress Shortcode về text chuẩn.
 */
export function decodeFromWordPressShortcode(rawText?: string): string {
  if (!rawText) return '';
  let text = String(rawText);

  text = text
    .replace(/&#91;/g, '[')
    .replace(/&#93;/g, ']')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#37;/g, '%')
    .replace(/&le;/g, '≤')
    .replace(/&ge;/g, '≥')
    .replace(/&ne;/g, '≠')
    .replace(/&plusmn;/g, '±')
    .replace(/&times;/g, '×')
    .replace(/&divide;/g, '÷')
    .replace(/&deg;/g, '°')
    .replace(/&pi;/g, 'π')
    .replace(/&infin;/g, '∞')
    .replace(/&radic;/g, '√')
    .replace(/&asymp;/g, '≈')
    .replace(/&isin;/g, '∈')
    .replace(/&notin;/g, '∉')
    .replace(/&sub;/g, '⊂')
    .replace(/&sube;/g, '⊆')
    .replace(/&empty;/g, '∅')
    .replace(/&rarr;/g, '→')
    .replace(/&rArr;/g, '⇒')
    .replace(/&hArr;/g, '⇔')
    .replace(/&hellip;/g, '…')
    .replace(/&middot;/g, '·')
    .replace(/&bull;/g, '•')
    .replace(/&amp;/g, '&');

  text = text.replace(/\\\\(?=[a-zA-Z;,.!%_{}()[\]\s])/g, '\\');

  return text;
}
