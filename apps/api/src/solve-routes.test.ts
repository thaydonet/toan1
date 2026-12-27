import { describe, expect, it, vi } from 'vitest';
import { createApiHandler, type Env } from './index.js';
import { InMemoryRateLimiter } from './middleware/rate-limit.js';
import { createMemoryRepository } from './repositories/memory-repository.js';

function makeApp(options: { aiApiKey?: string; fetchFn?: typeof fetch } = {}) {
  const repo = createMemoryRepository();
  const rateLimiter = new InMemoryRateLimiter();
  const appFetch = createApiHandler({ repo, rateLimiter, fetchFn: options.fetchFn });
  const env: Env = {
    APP_ENV: 'test',
    ALLOWED_ORIGIN: 'http://localhost:4321',
    AI_API_KEY: options.aiApiKey,
  };
  return { appFetch, env };
}

function post(fetch: ReturnType<typeof createApiHandler>, env: Env, body: unknown, ip = '1.2.3.4') {
  return fetch(
    new Request('https://api.test/api/v1/giai-toan/translate', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'cf-connecting-ip': ip,
      },
      body: JSON.stringify(body),
    }),
    env,
  );
}

describe('POST /api/v1/giai-toan/translate', () => {
  it('trả 400 khi thiếu cả text và image', async () => {
    const { appFetch, env } = makeApp({ aiApiKey: 'test-key' });
    const res = await post(appFetch, env, {});
    expect(res.status).toBe(400);
  });

  it('trả 400 khi mimeType ảnh không hợp lệ', async () => {
    const { appFetch, env } = makeApp({ aiApiKey: 'test-key' });
    const res = await post(appFetch, env, {
      image: { mimeType: 'image/gif', data: 'AAAA' },
    });
    expect(res.status).toBe(400);
  });

  it('trả 400 khi text dài hơn 1000 ký tự', async () => {
    const { appFetch, env } = makeApp({ aiApiKey: 'test-key' });
    const res = await post(appFetch, env, { text: 'a'.repeat(1001) });
    expect(res.status).toBe(400);
  });

  it('trả 503 khi chưa cấu hình AI_API_KEY', async () => {
    const { appFetch, env } = makeApp({ aiApiKey: undefined });
    const res = await post(appFetch, env, { text: 'tổng hai số bằng 10' });
    expect(res.status).toBe(503);
  });

  it('trả 429 khi vượt quá rate-limit 15 lần / phút', async () => {
    const mockFetch = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [
                    {
                      text: JSON.stringify({
                        supported: true,
                        command: 'solve(x-1=0, x)',
                        extractedText: 'x-1=0',
                        note: '',
                      }),
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        ),
    ) as unknown as typeof fetch;

    const { appFetch, env } = makeApp({ aiApiKey: 'test-key', fetchFn: mockFetch });
    for (let i = 0; i < 15; i++) {
      const ok = await post(appFetch, env, { text: 'tìm x biết x - 1 = 0' }, '9.9.9.9');
      expect(ok.status).toBe(200);
    }
    const blocked = await post(appFetch, env, { text: 'tìm x biết x - 1 = 0' }, '9.9.9.9');
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get('retry-after')).toBeTruthy();
  });

  it('dịch văn bản thành công qua Gemini mock', async () => {
    const mockFetch = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [
                    {
                      text: JSON.stringify({
                        supported: true,
                        command: 'hệ x+y=10, x-y=2',
                        extractedText: 'Tổng hai số là 10, hiệu là 2',
                        note: 'Gọi hai số là x và y',
                      }),
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        ),
    ) as unknown as typeof fetch;

    const { appFetch, env } = makeApp({ aiApiKey: 'test-key', fetchFn: mockFetch });
    const res = await post(appFetch, env, {
      text: 'Tổng hai số bằng 10, hiệu bằng 2. Tìm hai số.',
    });
    expect(res.status).toBe(200);
    const json = (await res.json()) as Record<string, unknown>;
    expect(json.supported).toBe(true);
    expect(json.command).toBe('hệ x+y=10, x-y=2');
  });

  it('OCR ảnh thành công khi Gemini bọc JSON trong markdown fence', async () => {
    const mockFetch = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [
                    {
                      text: '```json\n{"supported": true, "command": "solve(x^2-5x+6=0, x)", "extractedText": "x^2 - 5x + 6 = 0", "note": "Ảnh rõ nét"}\n```',
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        ),
    ) as unknown as typeof fetch;

    const { appFetch, env } = makeApp({ aiApiKey: 'test-key', fetchFn: mockFetch });
    const res = await post(appFetch, env, {
      image: { mimeType: 'image/jpeg', data: 'iVBORw0KGgo=' },
    });
    expect(res.status).toBe(200);
    const json = (await res.json()) as Record<string, unknown>;
    expect(json.supported).toBe(true);
    expect(json.extractedText).toBe('x^2 - 5x + 6 = 0');
    expect(json.command).toBe('solve(x^2-5x+6=0, x)');
  });
});
