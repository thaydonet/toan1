import { describe, expect, it } from 'vitest';
import { buildExportFilename, buildSolutionLatex, extractAnswerLatex } from './export';

describe('export helpers', () => {
  it('extractAnswerLatex ưu tiên latex rồi fallback value', () => {
    expect(extractAnswerLatex({ value: 'x = 2', latex: 'x = \\frac{4}{2}' })).toBe(
      'x = \\frac{4}{2}',
    );
    expect(extractAnswerLatex({ value: '42' })).toBe('42');
  });

  it('buildSolutionLatex tạo Markdown + LaTeX gồm đề bài, từng bước và kết quả', () => {
    const md = buildSolutionLatex('solve(2x + 3 = 7, x)', {
      value: 'x = 2',
      latex: 'x = 2',
      steps: [
        {
          title: 'Chuyển vế',
          explanation: 'Trừ 3 hai vế.',
          latex: '2x = 4',
        },
        {
          title: 'Chia cho 2',
          latex: 'x = 2',
        },
      ],
    });
    expect(md).toContain('**Đề bài:** `solve(2x + 3 = 7, x)`');
    expect(md).toContain('**Bước 1: Chuyển vế**');
    expect(md).toContain('Trừ 3 hai vế.');
    expect(md).toContain('$$2x = 4$$');
    expect(md).toContain('**Bước 2: Chia cho 2**');
    expect(md).toContain('**Kết quả:**');
    expect(md).toContain('$$x = 2$$');
  });

  it('buildExportFilename tạo slug an toàn, bỏ dấu tiếng Việt và cắt ≤ 40 ký tự', () => {
    expect(buildExportFilename('solve(x^2 - 5x + 6 = 0, x)', 'png')).toBe(
      'giai-toan-solve-x-2-5x-6-0-x.png',
    );
    expect(buildExportFilename('đạo hàm x^3 + 2x^2', 'pdf')).toBe('giai-toan-dao-ham-x-3-2x-2.pdf');
    const long = buildExportFilename('a'.repeat(80), 'png');
    expect(long.length).toBeLessThanOrEqual('giai-toan-'.length + 40 + '.png'.length);
    expect(buildExportFilename('!!!', 'png')).toBe('giai-toan-bai-toan.png');
  });
});
