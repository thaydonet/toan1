import { describe, expect, it } from 'vitest';
import { buildForumAskUrl, buildShareUrl, classifyMathTopic } from './platform-links';

describe('platform-links', () => {
  it('classifyMathTopic phân loại đúng lớp và chuyên mục luyện tập', () => {
    expect(classifyMathTopic('khảo sát x^3 - 3x').practiceUrl).toBe('/hoc-toan/lop-12/');
    expect(classifyMathTopic('integrate(x^2, x, 0, 3)').grade).toBe(12);
    expect(classifyMathTopic('lim sin(x)/x khi x->0').practiceUrl).toBe('/hoc-toan/lop-11/');
    expect(classifyMathTopic('vecto A(1,2), B(3,4)').practiceUrl).toBe('/hoc-toan/lop-10/');
    expect(classifyMathTopic('solve(x^2 - 5x + 6 = 0, x)').practiceUrl).toBe('/hoc-toan/lop-9/');
  });

  it('buildShareUrl mã hóa ?q= và thêm &mode=steps khi cần', () => {
    expect(buildShareUrl('solve(x^2 - 4 = 0, x)')).toBe(
      '/giai-toan/?q=solve%28x%5E2+-+4+%3D+0%2C+x%29',
    );
    expect(
      buildShareUrl('hệ x+y=5, x-y=1', { origin: 'https://toan1.com', stepsFirst: true }),
    ).toBe('https://toan1.com/giai-toan/?q=h%E1%BB%87+x%2By%3D5%2C+x-y%3D1&mode=steps');
  });

  it('buildForumAskUrl gắn đủ compose=1, prefillTitle, prefillBody và link Giải Toán', () => {
    const url = buildForumAskUrl(
      'khảo sát x^3 - 3x',
      { value: "y' = 3x^2 - 3", latex: "y' = 3x^2 - 3" },
      'https://toan1.com',
    );
    const sp = new URLSearchParams(url.split('?')[1]);
    expect(url.startsWith('/thao-luan/?')).toBe(true);
    expect(sp.get('compose')).toBe('1');
    expect(sp.get('type')).toBe('question');
    expect(sp.get('grade')).toBe('Lớp 12');
    expect(sp.get('prefillTitle')).toContain('khảo sát x^3 - 3x');
    expect(sp.get('prefillBody')).toContain('https://toan1.com/giai-toan/?q=');
  });
});
