import katex from 'katex';

export interface LatexPreset {
  id: string;
  label: string;
  code: string;
}

/** Các công thức LaTeX hay dùng trong chương trình phổ thông, chèn nhanh vào ô soạn. */
export const LATEX_PRESETS: readonly LatexPreset[] = [
  {
    id: 'ham-bac-ba',
    label: 'Hàm bậc ba & đạo hàm',
    code: String.raw`$y = x^3 - 3x^2 + 1, \qquad y' = 3x^2 - 6x$`,
  },
  {
    id: 'cong-thuc-nghiem',
    label: 'Công thức nghiệm',
    code: String.raw`$x_{1,2} = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}$`,
  },
  {
    id: 'dinh-nghia-dao-ham',
    label: 'Định nghĩa đạo hàm',
    code: String.raw`$f'(x_0) = \lim_{h \to 0} \frac{f(x_0 + h) - f(x_0)}{h}$`,
  },
  {
    id: 'tich-phan',
    label: 'Tích phân',
    code: String.raw`$\int_{a}^{b} f(x)\,dx = F(b) - F(a)$`,
  },
  {
    id: 'gioi-han',
    label: 'Giới hạn',
    code: String.raw`$\lim_{x \to x_0} f(x)$`,
  },
  {
    id: 'luong-giac',
    label: 'Lượng giác',
    code: String.raw`$\sin^2\alpha + \cos^2\alpha = 1, \qquad \tan\alpha = \frac{\sin\alpha}{\cos\alpha}$`,
  },
  {
    id: 'logarit-mu',
    label: 'Logarit & lũy thừa',
    code: String.raw`$\log_a(xy) = \log_a x + \log_a y, \qquad a^{m+n} = a^m \cdot a^n$`,
  },
  {
    id: 'cap-so-cong',
    label: 'Cấp số cộng',
    code: String.raw`$u_n = u_1 + (n-1)d, \qquad S_n = \frac{n}{2}(u_1 + u_n)$`,
  },
  {
    id: 'cap-so-nhan',
    label: 'Cấp số nhân',
    code: String.raw`$S_n = u_1 \cdot \frac{q^n - 1}{q - 1} \quad (q \neq 1)$`,
  },
  {
    id: 'tong-day-so',
    label: 'Tổng dãy số',
    code: String.raw`$\sum_{n=1}^{N} n = \frac{N(N+1)}{2}$`,
  },
  {
    id: 'to-hop-xac-suat',
    label: 'Tổ hợp & xác suất',
    code: String.raw`$C_n^k = \frac{n!}{k!(n-k)!}, \qquad P(A) = \frac{n(A)}{n(\Omega)}$`,
  },
  {
    id: 'vect',
    label: 'Vectơ & vuông góc',
    code: String.raw`$\vec{AB} + \vec{BC} = \vec{AC}, \qquad \overrightarrow{SA} \perp (ABC)$`,
  },
  {
    id: 'he-phuong-trinh',
    label: 'Hệ phương trình',
    code: String.raw`$\begin{cases} x + 2y = 5 \\ 2x - y = 1 \end{cases}$`,
  },
  {
    id: 'bat-dang-thuc',
    label: 'Bất đẳng thức',
    code: String.raw`$|x - 1| \le 2 \iff -1 \le x \le 3$`,
  },
  {
    id: 'so-phuc',
    label: 'Số phức',
    code: String.raw`$z = a + bi, \qquad |z| = \sqrt{a^2 + b^2}, \qquad \bar{z} = a - bi$`,
  },
  {
    id: 'van-ban-lan-cong-thuc',
    label: 'Văn bản lẫn công thức',
    code: String.raw`Hàm số $y = x^2$ đồng biến trên khoảng $(0; +\infty)$.`,
  },
];

export type LatexPreviewMode = 'auto' | 'inline' | 'display';

export interface LatexPreviewResult {
  html: string;
  error: string | null;
  formulaCount: number;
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

function renderOne(tex: string, display: boolean): { html: string; error: string | null } {
  try {
    return {
      html: katex.renderToString(tex, {
        displayMode: display,
        throwOnError: true,
        strict: false,
        trust: false,
      }),
      error: null,
    };
  } catch (err: unknown) {
    const raw = err instanceof Error ? err.message : String(err);
    const message = raw.length > 300 ? `${raw.slice(0, 297)}…` : raw;
    return { html: '', error: message };
  }
}

/**
 * Render phần xem trước bằng KaTeX, đồng thời báo lỗi cú pháp đầu tiên gặp được.
 * - `auto`: tôn trọng các dấu $...$, $$...$$, \(...\), \[...\] trong nội dung;
 *   nếu không có dấu nào thì coi toàn bộ là một công thức dạng hiển thị.
 * - `inline` / `display`: ép toàn bộ nội dung thành một công thức inline/hiển thị.
 */
export function renderLatexPreview(
  input: string,
  mode: LatexPreviewMode = 'auto',
): LatexPreviewResult {
  if (!input.trim()) return { html: '', error: null, formulaCount: 0 };

  if (mode === 'inline' || mode === 'display') {
    const rendered = renderOne(input, mode === 'display');
    if (rendered.error) {
      return { html: escapeHtml(input), error: rendered.error, formulaCount: 0 };
    }
    return { html: rendered.html, error: null, formulaCount: 1 };
  }

  const hasDelimiter = DELIMITERS.some((d) => input.includes(d.left));
  if (!hasDelimiter) {
    const rendered = renderOne(input, true);
    if (rendered.error) {
      return { html: escapeHtml(input), error: rendered.error, formulaCount: 0 };
    }
    return { html: rendered.html, error: null, formulaCount: 1 };
  }

  let html = '';
  let error: string | null = null;
  let formulaCount = 0;
  let remaining = input;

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
      html += escapeHtml(remaining);
      break;
    }

    html += escapeHtml(remaining.slice(0, earliestIndex));
    remaining = remaining.slice(earliestIndex + matchedDelim.left.length);

    const closeIdx = remaining.indexOf(matchedDelim.right);
    if (closeIdx === -1) {
      html += escapeHtml(matchedDelim.left + remaining);
      error ??= `Thiếu dấu đóng ${matchedDelim.right} cho công thức mở bằng ${matchedDelim.left}.`;
      break;
    }

    const tex = remaining.slice(0, closeIdx);
    remaining = remaining.slice(closeIdx + matchedDelim.right.length);

    const rendered = renderOne(tex, matchedDelim.display);
    if (rendered.error) {
      html += escapeHtml(matchedDelim.left + tex + matchedDelim.right);
      error ??= rendered.error;
    } else {
      html += rendered.html;
      formulaCount += 1;
    }
  }

  return { html, error, formulaCount };
}
