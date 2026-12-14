import { describe, expect, it } from 'vitest';
import { renderCommunityMathHtml } from './CommunityMathContent.js';

describe('CommunityMathContent renderer', () => {
  it('escapes raw HTML tags and scripts safely', () => {
    const html = renderCommunityMathHtml(
      '<script>alert(1)</script><img src=x onerror="alert(2)"> **an toàn**',
    );
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('<strong>an toàn</strong>');
  });

  it('renders inline and block LaTeX formulas via KaTeX', () => {
    const html = renderCommunityMathHtml('Giải $x^2 + 1$ và $$\\frac{1}{2}$$');
    expect(html).toContain('class="katex"');
    expect(html).toContain('class="katex-display"');
  });

  it('renders inline spoilers ||...|| and preserves math inside spoilers', () => {
    const html = renderCommunityMathHtml('Đáp án là ||$x = 5$|| nhé.');
    expect(html).toContain('class="cm-inline-spoiler"');
    expect(html).toContain('data-revealed="0"');
    expect(html).toContain('class="katex"');
  });
});
