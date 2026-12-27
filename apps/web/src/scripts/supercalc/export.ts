import type { ComputeResult } from './types';
import { escHtml } from './format';

/**
 * Lấy chuỗi LaTeX gọn nhất đại diện cho đáp án cuối cùng.
 */
export function extractAnswerLatex(result: ComputeResult): string {
  return (result.latex || result.value || '').trim();
}

/**
 * Tạo văn bản Markdown + LaTeX đầy đủ gồm đề bài, từng bước và đáp án cuối.
 */
export function buildSolutionLatex(query: string, result: ComputeResult): string {
  const lines: string[] = [];
  const q = query.trim();
  if (q) {
    lines.push(`**Đề bài:** \`${q}\``);
    lines.push('');
  }
  if (Array.isArray(result.steps) && result.steps.length > 0) {
    result.steps.forEach((step, idx) => {
      lines.push(`**Bước ${idx + 1}: ${step.title}**`);
      if (step.explanation) {
        lines.push(step.explanation);
      }
      if (step.latex) {
        lines.push(`$$${step.latex}$$`);
      }
      lines.push('');
    });
  }
  const ans = extractAnswerLatex(result);
  if (ans) {
    lines.push(`**Kết quả:**`);
    lines.push(`$$${ans}$$`);
  }
  return lines.join('\n').trim();
}

/**
 * Tạo tên file an toàn cho ảnh PNG hoặc PDF xuất ra.
 */
export function buildExportFilename(query: string, ext: 'png' | 'pdf'): string {
  const slug = query
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/g, '');
  return `giai-toan-${slug || 'bai-toan'}.${ext}`;
}

/**
 * Sao chép khối kết quả thành thẻ xuất bản sạch:
 * - Bỏ thanh nút hành động `.sc-actions`.
 * - Mở toàn bộ `<details>` để hiển thị đầy đủ các bước.
 * - Thêm header thương hiệu và footer nguồn.
 */
export function cloneForExport(resultEl: HTMLElement, query: string): HTMLElement {
  const card = document.createElement('div');
  card.className = 'sc-export-card';

  const header = document.createElement('div');
  header.className = 'sc-export-card__head';
  header.innerHTML = `
    <div class="sc-export-card__brand">✦ TOAN1.COM · Giải Toán</div>
    <div class="sc-export-card__query">${escHtml(query.trim())}</div>
  `;

  const body = resultEl.cloneNode(true) as HTMLElement;
  body.classList.remove('is-hint-locked');
  body
    .querySelectorAll(
      '.sc-actions, .sc-platform-links, .sc-hint-box, .sc-tutor-drawer, .sc-graph-controls, .sc-graph-tooltip, .sc-steps-toggle-all, .sc-copy-btn',
    )
    .forEach((el) => {
      el.remove();
    });
  body.querySelectorAll('details').forEach((d) => {
    d.setAttribute('open', '');
  });

  const footer = document.createElement('div');
  footer.className = 'sc-export-card__foot';
  footer.textContent = 'Nguồn: toan1.com/giai-toan/';

  card.appendChild(header);
  card.appendChild(body);
  card.appendChild(footer);
  return card;
}

/**
 * Xuất thẻ lời giải thành ảnh PNG sắc nét (lazy-load `html-to-image`).
 */
export async function exportSolutionToPng(resultEl: HTMLElement, query: string): Promise<void> {
  const { toPng } = await import('html-to-image');
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const bgColor = isDark ? '#1b1c1e' : '#ffffff';

  const wrapper = document.createElement('div');
  wrapper.className = 'sc-export-stage';
  wrapper.style.position = 'fixed';
  wrapper.style.left = '-9999px';
  wrapper.style.top = '0';
  wrapper.style.width = '720px';
  wrapper.style.pointerEvents = 'none';
  wrapper.style.zIndex = '-1';
  wrapper.style.background = bgColor;
  wrapper.style.color = isDark ? '#e3e3e3' : '#1f1f1f';
  wrapper.style.padding = '24px';

  const card = cloneForExport(resultEl, query);
  wrapper.appendChild(card);
  document.body.appendChild(wrapper);

  try {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
    const dataUrl = await toPng(wrapper, {
      pixelRatio: 2,
      backgroundColor: bgColor,
      cacheBust: false,
    });
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = buildExportFilename(query, 'png');
    document.body.appendChild(a);
    a.click();
    a.remove();
  } finally {
    wrapper.remove();
  }
}

/**
 * Xuất thẻ lời giải thành PDF vector thông qua iframe ẩn (không bị chặn popup).
 */
export function exportSolutionToPdf(resultEl: HTMLElement, query: string): void {
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument;
  const win = iframe.contentWindow;
  if (!doc || !win) {
    iframe.remove();
    return;
  }

  const headStyles = Array.from(document.head.querySelectorAll('link[rel="stylesheet"], style'))
    .map((el) => el.outerHTML)
    .join('\n');

  const card = cloneForExport(resultEl, query);
  const title = buildExportFilename(query, 'pdf').replace(/\.pdf$/, '');

  doc.open();
  doc.write(`<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <title>${escHtml(title)}</title>
  ${headStyles}
  <style>
    @page { size: A4; margin: 16mm; }
    html, body {
      background: #ffffff !important;
      color: #1f1f1f !important;
      font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      margin: 0;
      padding: 0;
    }
    .sc-export-card {
      background: #ffffff !important;
      color: #1f1f1f !important;
      border: 1px solid #d7dfe9 !important;
      border-radius: 12px;
      padding: 20px 24px;
    }
    .sc-export-card__head { border-bottom: 1px solid #e1e7ef; padding-bottom: 10px; margin-bottom: 14px; }
    .sc-export-card__brand { font-weight: 800; color: #1a73e8; font-size: 13px; margin-bottom: 4px; }
    .sc-export-card__query { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 14px; color: #1f1f1f; }
    .sc-export-card__foot { margin-top: 14px; padding-top: 8px; border-top: 1px dashed #d7dfe9; font-size: 11px; color: #5f6368; text-align: right; }
    .sc-step, .sc-result-value, .sc-result-detail { break-inside: avoid; page-break-inside: avoid; }
    .sc-step { border-color: #d7dfe9 !important; background: #f8fafd !important; color: #1f1f1f !important; }
    .sc-step summary { list-style: none; }
    .sc-steps-panel { border-color: #d7dfe9 !important; background: #ffffff !important; }
    .sc-steps-summary { background: #f0f4f9 !important; color: #1f1f1f !important; }
    .sc-result-detail { background: #f8fafd !important; color: #3c4043 !important; border-color: #d7dfe9 !important; }
    .sc-step-explanation { color: #3c4043 !important; }
    .sc-step-math, .sc-result-value { color: #1f1f1f !important; overflow: visible !important; }
  </style>
</head>
<body></body>
</html>`);
  doc.close();
  doc.body.appendChild(doc.importNode(card, true));

  const cleanup = () => {
    setTimeout(() => iframe.remove(), 250);
  };

  let printed = false;
  const triggerPrint = () => {
    if (printed) return;
    printed = true;
    try {
      win.focus();
      win.addEventListener('afterprint', cleanup, { once: true });
      win.print();
    } finally {
      setTimeout(() => {
        if (iframe.parentNode) iframe.remove();
      }, 60_000);
    }
  };

  if (doc.fonts?.ready) {
    doc.fonts.ready.then(triggerPrint).catch(triggerPrint);
    setTimeout(triggerPrint, 300);
  } else {
    setTimeout(triggerPrint, 300);
  }
}
