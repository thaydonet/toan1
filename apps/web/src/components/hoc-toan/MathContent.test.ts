import { describe, expect, it } from 'vitest';
import { renderMathHtml } from './MathContent';

describe('MathContent renderMathHtml', () => {
  it('renders inline KaTeX formulas alongside Markdown formatting', () => {
    const html = renderMathHtml('Tính **diện tích** `S` = $\\frac{3}{4}$ và *chu vi*.\nDòng mới');
    expect(html).toContain('<strong>diện tích</strong>');
    expect(html).toContain('<code>S</code>');
    expect(html).toContain('<em>chu vi</em>');
    expect(html).toContain('<br>');
    expect(html).toContain('katex');
    expect(html).not.toContain('**');
    expect(html).not.toContain('`');
  });

  it('escapes raw HTML and blocks XSS payloads', () => {
    const html = renderMathHtml(
      'Kiểm tra <script>alert(1)</script> và <img src=x onerror="alert(2)"> với **an toàn**',
    );
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('<strong>an toàn</strong>');
  });
});
