import { beforeAll, describe, expect, it } from 'vitest';
import { loadCore } from './libs';
import { buildProgressiveHints, checkStudentAnswer, parseTutorResponse } from './tutor';

beforeAll(async () => {
  await loadCore();
});

describe('tutor: buildProgressiveHints', () => {
  it('sinh đủ 3 cấp gợi ý tăng dần từ result.steps và cấp 1 không lộ đáp số trần', () => {
    const hints = buildProgressiveHints('solve(x^2 - 5x + 6 = 0, x)', {
      value: 'x = 2, x = 3',
      latex: '\\left[ \\begin{aligned} x &= 2 \\\\ x &= 3 \\end{aligned} \\right.',
      steps: [
        {
          title: 'Đưa về dạng chuẩn',
          explanation: 'Xác định a=1, b=-5, c=6.',
          latex: 'x^2-5x+6=0',
        },
        { title: 'Tính biệt thức Δ', explanation: 'Thay a, b, c.', latex: '\\Delta = 1' },
        { title: 'Tìm hai nghiệm', explanation: 'Áp dụng công thức.', latex: 'x=2, x=3' },
      ],
    });
    expect(hints).toHaveLength(3);
    expect(hints.map((h) => h.level)).toEqual([1, 2, 3]);
    expect(hints[0]?.text).not.toContain('x = 2');
    expect(hints[1]?.latex).toContain('\\Delta');
  });

  it('vẫn sinh đủ 3 cấp gợi ý khi không có steps', () => {
    const hints = buildProgressiveHints('2 + 3 * 4', { value: '14' });
    expect(hints).toHaveLength(3);
    expect(hints[0]?.text).not.toContain('14');
  });
});

describe('tutor: checkStudentAnswer', () => {
  it('khớp số đơn, phân số và kết quả tích phân', () => {
    expect(checkStudentAnswer('9', { value: '∫[0 → 3] x^2 dx = 9' }).correct).toBe(true);
    expect(checkStudentAnswer('1/3', { value: 'x = 0.3333333333' }).correct).toBe(true);
    expect(checkStudentAnswer('8', { value: '∫[0 → 3] x^2 dx = 9' }).correct).toBe(false);
  });

  it('khớp tập nhiều nghiệm không phụ thuộc thứ tự', () => {
    expect(checkStudentAnswer('3, 2', { value: 'x = 2, x = 3' }).correct).toBe(true);
    expect(checkStudentAnswer('x=3; x=2', { value: 'x = 2, x = 3' }).correct).toBe(true);
    expect(checkStudentAnswer('2, 4', { value: 'x = 2, x = 3' }).correct).toBe(false);
  });

  it('khớp biểu thức đại số 1 biến tương đương', () => {
    expect(checkStudentAnswer('x^2 - 4x + 4', { value: 'x^2 - 4*x + 4' }).correct).toBe(true);
    expect(checkStudentAnswer('(x - 2)^2', { value: 'x^2 - 4*x + 4' }).correct).toBe(true);
    expect(checkStudentAnswer('x^2 + 4', { value: 'x^2 - 4*x + 4' }).correct).toBe(false);
  });
});

describe('tutor: parseTutorResponse', () => {
  it('parse JSON thuần và JSON bọc trong markdown code fence', () => {
    const r1 = parseTutorResponse(
      JSON.stringify({
        reply: 'Em cần tính biệt thức $\\Delta$.',
        guidingQuestion: 'Giá trị của b là bao nhiêu?',
        revealedAnswer: false,
      }),
    );
    expect(r1.reply).toContain('\\Delta');
    expect(r1.guidingQuestion).toBe('Giá trị của b là bao nhiêu?');
    expect(r1.revealedAnswer).toBe(false);

    const r2 = parseTutorResponse(
      '```json\n{"reply":"Rất tốt!","guidingQuestion":"Bước tiếp theo?","revealedAnswer":true}\n```',
    );
    expect(r2.reply).toBe('Rất tốt!');
    expect(r2.revealedAnswer).toBe(true);
  });

  it('fallback an toàn khi LLM trả văn bản lỗi JSON', () => {
    const r = parseTutorResponse('Em thử tính delta trước nhé.');
    expect(r.reply).toContain('delta');
    expect(r.revealedAnswer).toBe(false);
  });
});
