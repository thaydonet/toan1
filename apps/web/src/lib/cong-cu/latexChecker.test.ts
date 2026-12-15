import { describe, expect, it } from 'vitest';
import { LATEX_PRESETS, renderLatexPreview } from './latexChecker.js';

describe('LATEX_PRESETS', () => {
  it('có các nút công thức phổ thông và mỗi nút KaTeX render không lỗi', () => {
    expect(LATEX_PRESETS.length).toBeGreaterThanOrEqual(12);
    for (const preset of LATEX_PRESETS) {
      // Preset chèn vào ô soạn chỉ dùng một dấu $, không dùng $$.
      expect(preset.code, preset.id).not.toContain('$$');
      const result = renderLatexPreview(preset.code);
      expect(result.error, preset.id).toBeNull();
      expect(result.html).toContain('katex');
      expect(result.formulaCount).toBeGreaterThan(0);
    }
    expect(LATEX_PRESETS.find((p) => p.id === 'cong-thuc-nghiem')?.code).toBe(
      String.raw`$x_{1,2} = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}$`,
    );
  });
});

describe('renderLatexPreview', () => {
  it('tự động render công thức không có dấu $ thành dạng hiển thị', () => {
    const result = renderLatexPreview(String.raw`\frac{1}{2} + \sqrt{x}`);
    expect(result.error).toBeNull();
    expect(result.html).toContain('katex-display');
    expect(result.formulaCount).toBe(1);
  });

  it('render văn bản lẫn công thức inline và hiển thị', () => {
    const result = renderLatexPreview('Hàm $y=x^2$ và $$\\int_0^1 x\\,dx = \\frac{1}{2}$$');
    expect(result.error).toBeNull();
    expect(result.formulaCount).toBe(2);
    expect(result.html).toContain('Hàm');
  });

  it('báo lỗi khi công thức sai cú pháp thay vì nuốt lỗi', () => {
    const result = renderLatexPreview(String.raw`$$\frac{1}{$$`);
    expect(result.error).not.toBeNull();
    expect(result.formulaCount).toBe(0);
  });

  it('báo lỗi khi thiếu dấu đóng', () => {
    const result = renderLatexPreview('$y = x^2');
    expect(result.error).toContain('Thiếu dấu đóng');
  });

  it('chế độ inline ép toàn bộ thành một công thức', () => {
    const result = renderLatexPreview('x^2 + 1', 'inline');
    expect(result.error).toBeNull();
    expect(result.html).toContain('katex');
    expect(result.html).not.toContain('katex-display');
  });

  it('nội dung rỗng cho kết quả rỗng không lỗi', () => {
    expect(renderLatexPreview('  ')).toEqual({ html: '', error: null, formulaCount: 0 });
  });
});
