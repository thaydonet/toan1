import { describe, expect, it } from 'vitest';
import { buildTikzDocument, convertVietnameseToTex } from './latexParser';
import { TIKZ_EXAMPLES } from './tikzExamples';

const hasNonAscii = (s: string) => [...s].some((c) => (c.codePointAt(0) ?? 0) > 127);

describe('TIKZ_EXAMPLES', () => {
  it('có đủ ví dụ bảng biến thiên, đồ thị bậc ba, chóp tam giác và hình hộp', () => {
    const ids = TIKZ_EXAMPLES.map((e) => e.id);
    expect(ids).toContain('bang-bien-thien-bac-ba');
    expect(ids).toContain('do-thi-bac-ba');
    expect(ids).toContain('hinh-chop-tam-giac');
    expect(ids).toContain('hinh-hop');
  });

  it('mỗi ví dụ là một tikzpicture độc lập', () => {
    for (const example of TIKZ_EXAMPLES) {
      expect(example.code.trim().startsWith('\\begin{tikzpicture}')).toBe(true);
      expect(example.code.trim().endsWith('\\end{tikzpicture}')).toBe(true);
    }
  });

  it('bảng biến thiên và đồ thị đúng hàm y = x^3 - 3x^2 + 1', () => {
    const bbt = TIKZ_EXAMPLES.find((e) => e.id === 'bang-bien-thien-bac-ba');
    expect(bbt?.code).toContain('$y=x^3-3x^2+1$');
    expect(bbt?.code).toContain(
      String.raw`\tkzTabVar{ -/ $-\infty$, +/ $1$, -/ $-3$, +/ $+\infty$}`,
    );
    const doThi = TIKZ_EXAMPLES.find((e) => e.id === 'do-thi-bac-ba');
    expect(doThi?.code).toContain('{x^3-3*x^2+1}');
    expect(doThi?.code).toContain('{(0,1) (2,-3)}');
  });

  it('sau khi chuyển tiếng Việt và bọc document, code gửi Kroki là ASCII thuần', () => {
    for (const example of TIKZ_EXAMPLES) {
      expect(hasNonAscii(convertVietnameseToTex(example.code).code)).toBe(false);
      expect(hasNonAscii(buildTikzDocument(example.code).doc)).toBe(false);
    }
  });
});
