import { describe, expect, it } from 'vitest';
import { buildTikzDocument, convertVietnameseToTex, parseKrokiError } from './latexParser';

const hasNonAscii = (s: string) => [...s].some((c) => (c.codePointAt(0) ?? 0) > 127);

describe('convertVietnameseToTex', () => {
  it('chuyển tiếng Việt thường gặp thành tổ hợp dấu T1', () => {
    const { code, needsHookHorn } = convertVietnameseToTex('Điểm đồ thị hàm số');
    expect(hasNonAscii(code)).toBe(false);
    expect(code).toContain('\\DJ{}i');
    expect(code).toContain('\\toanVnHook{\\^{e}}'); // ể = ê + dấu hỏi
    expect(code).toContain("\\'{\\^{o}}"); // ố
    expect(code).toContain('h\\`{a}m'); // hàm
    expect(needsHookHorn).toBe(true); // do chữ ể trong điểm
  });

  it('mã hoá đúng từng dấu chồng', () => {
    expect(convertVietnameseToTex('ệ').code).toBe('\\d{\\^{e}}');
    expect(convertVietnameseToTex('ộ').code).toBe('\\d{\\^{o}}');
    expect(convertVietnameseToTex('ắ').code).toBe("\\'{\\u{a}}");
    expect(convertVietnameseToTex('ằ').code).toBe('\\`{\\u{a}}');
    expect(convertVietnameseToTex('Đ').code).toBe('\\DJ{}');
  });

  it('dấu hỏi và dấu sừng dùng macro giả lập và báo needsHookHorn', () => {
    const duong = convertVietnameseToTex('đường');
    expect(duong.code).toBe('\\dj{}\\toanVnHorn{u}\\`{\\toanVnHorn{o}}ng');
    expect(duong.needsHookHorn).toBe(true);

    const cua = convertVietnameseToTex('của hỏi ở ợ ỡ');
    expect(cua.code).toContain('\\toanVnHook{u}');
    expect(cua.code).toContain('\\toanVnHook{o}');
    expect(cua.code).toContain('\\toanVnHook{\\toanVnHorn{o}}'); // ở = ơ + hỏi
    expect(cua.code).toContain('\\d{\\toanVnHorn{o}}'); // ợ = ơ + nặng
    expect(cua.code).toContain('\\~{\\toanVnHorn{o}}'); // ỡ = ơ + ngã
    expect(cua.needsHookHorn).toBe(true);
  });

  it('không đụng vào công thức toán, chỉ chuyển trong \\text{}', () => {
    const input = String.raw`$\alpha + \text{điểm } x_1$ đồng quy`;
    const { code } = convertVietnameseToTex(input);
    expect(code).toContain(String.raw`$\alpha + \text{\dj{}i\toanVnHook{\^{e}}m }`);
    expect(code).toContain(String.raw`x_1$ \dj{}\`{\^{o}}ng quy`);
    expect(hasNonAscii(code)).toBe(false);
  });

  it('giữ nguyên code thuần ASCII', () => {
    const input = String.raw`\draw[->] (-1,0) -- (4,0) node[right] {$x$};`;
    expect(convertVietnameseToTex(input).code).toBe(input);
  });

  it('chấp nhận cả đầu vào dạng ký tự kết hợp (NFD)', () => {
    const nfd = 'điểm'; // đi + ê + dấu hỏi tổ hợp
    const { code } = convertVietnameseToTex(nfd);
    expect(code).toContain('\\toanVnHook{\\^{e}}');
  });
});

describe('buildTikzDocument', () => {
  it('đoạn tikzpicture: thêm fontenc T1, chỉ thêm graphicx khi có dấu hỏi/sừng', () => {
    const plain = buildTikzDocument(
      String.raw`\begin{tikzpicture}\node {góc vuông đều};\end{tikzpicture}`,
    );
    expect(plain.doc).toContain('\\usepackage[T1]{fontenc}');
    expect(plain.doc).not.toContain('graphicx');
    expect(plain.needsHookHorn).toBe(false);

    const horn = buildTikzDocument(
      String.raw`\begin{tikzpicture}\node {đường thẳng};\end{tikzpicture}`,
    );
    expect(horn.doc).toContain('\\usepackage{graphicx}');
    expect(horn.doc).toContain('\\toanVnHook');
    expect(horn.doc).toContain('\\toanVnHorn');
    expect(hasNonAscii(horn.doc)).toBe(false);
  });

  it('tài liệu đầy đủ: chèn T1 sau \\documentclass khi chưa có fontenc/fontspec', () => {
    const full = buildTikzDocument(
      '\\documentclass{standalone}\n\\usepackage{tikz}\n\\begin{document}\n\\begin{tikzpicture}\\node {góc vuông};\\end{tikzpicture}\n\\end{document}',
    );
    expect(full.doc).toContain('\\documentclass{standalone}\n\\usepackage[T1]{fontenc}');
    expect(full.doc).not.toContain('góc');
  });
});

describe('parseKrokiError', () => {
  const krokiErrorSvg = `<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<svg xmlns="http://www.w3.org/2000/svg" width="804" height="141" viewBox="0 0 804 141" version="1.1">
<rect fill="#fff5f7" width="804" height="141"/>
<text id="text" xml:space="preserve" font-weight="bold" fill="#cd0930" font-size="16px" x="0" y="5" dy="0">
<tspan x="10" dy="16">Error 400: ! LaTeX Error: Command \\dj unavailable in encoding OT1.</tspan>
<tspan x="10" dy="16"></tspan>
<tspan x="10" dy="16">See the LaTeX manual or LaTeX Companion for explanation.</tspan>
<tspan x="10" dy="16">Type  H &lt;return&gt;  for immediate help.</tspan>
<tspan x="10" dy="16">l.6 ...[align=center] at (0,0) {Hình tam giác đ</tspan>
<tspan x="10" dy="16">latex: Not reading from /dev/null.tex (openin_any = p; no extended check).</tspan>
<tspan x="10" dy="16">latex: Not reading from /dev/null.tex (openin_any = p; no extended check). (exit code 1)</tspan>
</text>
<rect fill="#ff3860" width="3" height="141"/>
</svg>`;

  it('trích được message thật từ SVG lỗi của Kroki, không lộ XML', () => {
    const msg = parseKrokiError(krokiErrorSvg, 400);
    expect(msg).toContain('Kroki: ! LaTeX Error: Command \\dj unavailable in encoding OT1.');
    expect(msg).toContain('Type H <return> for immediate help.');
    expect(msg).not.toContain('<?xml');
    expect(msg).not.toContain('<svg');
    expect(msg).not.toContain('Not reading from /dev/null');
    expect(msg).not.toContain('exit code');
  });

  it('fallback HTTP status khi body rỗng', () => {
    expect(parseKrokiError('', 500)).toBe('Kroki: HTTP 500 (không đọc được chi tiết lỗi)');
  });
});
