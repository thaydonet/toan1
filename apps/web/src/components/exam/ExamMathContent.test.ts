import { describe, expect, it } from 'vitest';
import { normalizeInlineLimitOperators } from '../../lib/katexHelpers';
import { renderRichMathHtml } from './ExamMathContent';

describe('ExamMathContent inline limit rendering', () => {
  it('places subscripts underneath lim in inline exam math', () => {
    const html = renderRichMathHtml(
      'Cho $\\lim_{x \\to x_0} f(x) = 5$ và $\\lim_{x \\to x_0} g(x) = -3$. Khi đó $\\lim_{x \\to x_0}[f(x) - 2g(x)]$ bằng',
    );
    expect(html).toContain('op-limits');
    expect(html).toContain('<munder>');
    expect(html).not.toContain('<msub><mrow><mi>lim');
  });

  it('normalizes lim/limsup/liminf with subscripts only when needed', () => {
    expect(normalizeInlineLimitOperators('\\lim _{n \\to +\\infty} u_n')).toBe(
      '\\lim\\limits _{n \\to +\\infty} u_n',
    );
    expect(normalizeInlineLimitOperators('\\lim_n a_n')).toBe('\\lim\\limits_n a_n');
    expect(normalizeInlineLimitOperators('\\limsup_{n \\to \\infty} x_n')).toBe(
      '\\limsup\\limits_{n \\to \\infty} x_n',
    );
    expect(normalizeInlineLimitOperators('\\liminf_{n \\to \\infty} x_n')).toBe(
      '\\liminf\\limits_{n \\to \\infty} x_n',
    );
    expect(normalizeInlineLimitOperators('\\lim\\limits_{x \\to 0} f(x)')).toBe(
      '\\lim\\limits_{x \\to 0} f(x)',
    );
    expect(normalizeInlineLimitOperators('\\lim\\nolimits_{x \\to 0} f(x)')).toBe(
      '\\lim\\nolimits_{x \\to 0} f(x)',
    );
    expect(normalizeInlineLimitOperators('\\lim u_n')).toBe('\\lim u_n');
    expect(normalizeInlineLimitOperators('\\lim_{x \\to 0} f(x)', true)).toBe(
      '\\lim_{x \\to 0} f(x)',
    );
  });

  it('does not inject <br /> tags inside multiline inline SVG tables', () => {
    const raw = [
      'Một vườn thú ghi lại tuổi thọ:<br/><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 68" width="540" height="68">',
      '<rect x="1" y="1" width="538" height="66" fill="#ffffff"/>',
      '<text x="75" y="23" font-size="14">Tuổi thọ (năm)</text>',
      '</svg><br/>Câu hỏi phía sau',
      'Dòng tiếp theo',
    ].join('\n');

    const html = renderRichMathHtml(raw);
    const svgMatch = /<svg[\s\S]*?<\/svg>/i.exec(html);
    expect(svgMatch).not.toBeNull();
    expect(svgMatch?.[0]).not.toContain('<br');
    expect(svgMatch?.[0]).toContain('<rect');
    expect(svgMatch?.[0]).toContain('Tuổi thọ (năm)');
    expect(html).toContain('Câu hỏi phía sau<br />Dòng tiếp theo');
  });
});
