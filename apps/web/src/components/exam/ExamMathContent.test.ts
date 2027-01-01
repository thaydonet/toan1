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
});
