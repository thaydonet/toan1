import { describe, expect, it } from 'vitest';
import {
  extractYouTubeEmbed,
  extractYouTubeEmbedsFromText,
  renderCommunityMathHtml,
} from './CommunityMathContent.js';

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

  it('auto-links bare http(s) URLs with target="_blank" and keeps trailing punctuation outside', () => {
    const html = renderCommunityMathHtml(
      'Xem tại https://toan1.com/hoc-toan/?lop=5&bai=1, hoặc (https://en.wikipedia.org/wiki/Function_(mathematics)).',
    );
    expect(html).toContain(
      '<a class="cm-link" href="https://toan1.com/hoc-toan/?lop=5&amp;bai=1" target="_blank" rel="noopener noreferrer">https://toan1.com/hoc-toan/?lop=5&amp;bai=1</a>,',
    );
    expect(html).toContain(
      '<a class="cm-link" href="https://en.wikipedia.org/wiki/Function_(mathematics)" target="_blank" rel="noopener noreferrer">https://en.wikipedia.org/wiki/Function_(mathematics)</a>).',
    );
  });

  it('converts Markdown links with target="_blank" and blocks unsafe protocols and inline code URLs', () => {
    const html = renderCommunityMathHtml(
      '[Trang chủ](https://toan1.com) và [XSS](javascript:alert(1)) và `https://example.com`',
    );
    expect(html).toContain(
      '<a class="cm-link" href="https://toan1.com/" target="_blank" rel="noopener noreferrer">Trang chủ</a>',
    );
    expect(html).not.toContain('href="javascript:');
    expect(html).toContain('[XSS](javascript:alert(1))');
    expect(html).toContain('<code class="cm-inline-code">https://example.com</code>');
  });

  it('extracts YouTube embeds for watch, youtu.be, shorts, live, timestamps, and ignores spoilered videos', () => {
    expect(extractYouTubeEmbed('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=1m30s')).toEqual({
      videoId: 'dQw4w9WgXcQ',
      startSeconds: 90,
      embedUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ?start=90',
    });
    expect(extractYouTubeEmbed('https://youtu.be/abcDEF12345')).toEqual({
      videoId: 'abcDEF12345',
      startSeconds: null,
      embedUrl: 'https://www.youtube.com/embed/abcDEF12345',
    });
    expect(extractYouTubeEmbed('https://youtube.com/shorts/xyz_9876543')).toEqual({
      videoId: 'xyz_9876543',
      startSeconds: null,
      embedUrl: 'https://www.youtube.com/embed/xyz_9876543',
    });
    expect(extractYouTubeEmbed('https://www.youtube.com/live/liveID12345?t=45')).toEqual({
      videoId: 'liveID12345',
      startSeconds: 45,
      embedUrl: 'https://www.youtube.com/embed/liveID12345?start=45',
    });

    const embeds = extractYouTubeEmbedsFromText(
      'Video 1: https://youtu.be/abcDEF12345\nTrùng: https://www.youtube.com/watch?v=abcDEF12345\nẨn: ||https://youtu.be/secret12345||',
    );
    expect(embeds).toHaveLength(1);
    expect(embeds[0]?.videoId).toBe('abcDEF12345');
  });

  it('renders HTTPS Markdown images safely and rejects http/javascript/data image URLs', () => {
    const html = renderCommunityMathHtml(
      [
        '![Đề bài](https://res.cloudinary.com/dzakf1xty/image/upload/v1/word2json/a.png)',
        '![HTTP](http://example.com/a.png)',
        '![JS](javascript:alert(1))',
        '![Data](data:image/png;base64,AAAA)',
      ].join('\n'),
    );
    expect(html).toContain(
      '<a class="cm-inline-img-link" href="https://res.cloudinary.com/dzakf1xty/image/upload/v1/word2json/a.png" target="_blank" rel="noopener noreferrer"><img class="cm-inline-img" src="https://res.cloudinary.com/dzakf1xty/image/upload/v1/word2json/a.png" alt="Đề bài" loading="lazy" /></a>',
    );
    expect(html).not.toContain('src="http://example.com/a.png"');
    expect(html).not.toContain('src="javascript:');
    expect(html).not.toContain('src="data:image/');
  });
});
