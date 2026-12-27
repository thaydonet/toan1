import { describe, expect, it } from 'vitest';
import { parseTranslationPayload, shouldTryAiFallback } from './ai-translate';

describe('ai-translate helpers', () => {
  it('shouldTryAiFallback chỉ kích hoạt khi lỗi và giống câu đề bằng lời', () => {
    expect(
      shouldTryAiFallback('tìm hai số biết tổng bằng 10 hiệu bằng 2', {
        value: 'err',
        error: true,
      }),
    ).toBe(true);
    expect(shouldTryAiFallback('tìm hai số biết tổng bằng 10', { value: 'ok', error: false })).toBe(
      false,
    );
    expect(shouldTryAiFallback('2+*', { value: 'err', error: true })).toBe(false);
    expect(shouldTryAiFallback('sqroot(16)', { value: 'err', error: true })).toBe(false);
  });

  it('parseTranslationPayload xử lý JSON thuần', () => {
    const res = parseTranslationPayload(
      JSON.stringify({
        supported: true,
        command: 'hệ x+y=10, x-y=2',
        extractedText: 'Tổng hai số là 10, hiệu là 2',
        note: 'Đặt hai số là x, y',
      }),
    );
    expect(res).toEqual({
      supported: true,
      command: 'hệ x+y=10, x-y=2',
      extractedText: 'Tổng hai số là 10, hiệu là 2',
      note: 'Đặt hai số là x, y',
    });
  });

  it('parseTranslationPayload gỡ markdown code fence', () => {
    const res = parseTranslationPayload(
      '```json\n{"supported": true, "command": "solve(x^2-4=0, x)", "extractedText": "x^2-4=0", "note": ""}\n```',
    );
    expect(res.supported).toBe(true);
    expect(res.command).toBe('solve(x^2-4=0, x)');
  });

  it('parseTranslationPayload trả supported=false khi JSON lỗi hoặc thiếu command', () => {
    expect(parseTranslationPayload('không phải json').supported).toBe(false);
    expect(parseTranslationPayload('{"supported": true, "command": "   "}').supported).toBe(false);
  });
});
