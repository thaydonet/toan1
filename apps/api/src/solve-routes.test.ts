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

async function registerAndToken(
  appFetch: ReturnType<typeof createApiHandler>,
  env: Env,
  email: string,
  fullName: string,
): Promise<string> {
  const res = await appFetch(
    new Request('https://api.test/api/v1/auth/register', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email,
        password: 'Password123!',
        fullName,
        studentClass: '12A1',
        role: 'student',
      }),
    }),
    env,
  );
  const data = (await res.json()) as { token?: string };
  expect(res.status).toBe(201);
  expect(data.token).toBeTruthy();
  return data.token!;
}

function historyReq(
  appFetch: ReturnType<typeof createApiHandler>,
  env: Env,
  path: string,
  options: { method?: string; body?: unknown; token?: string } = {},
) {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers['content-type'] = 'application/json';
  if (options.token) headers['authorization'] = `Bearer ${options.token}`;
  return appFetch(
    new Request(`https://api.test${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    }),
    env,
  );
}

describe('/api/v1/giai-toan/history', () => {
  it('trả 401 khi chưa đăng nhập', async () => {
    const { appFetch, env } = makeApp();
    expect((await historyReq(appFetch, env, '/api/v1/giai-toan/history')).status).toBe(401);
    expect(
      (
        await historyReq(appFetch, env, '/api/v1/giai-toan/history', {
          method: 'POST',
          body: { query: '1+2' },
        })
      ).status,
    ).toBe(401);
  });

  it('hỗ trợ tạo, liệt kê, yêu thích, lọc, xóa và cô lập giữa 2 tài khoản', async () => {
    const { appFetch, env } = makeApp();
    const tokenA = await registerAndToken(appFetch, env, 'a@toan1.test', 'Học sinh A');
    const tokenB = await registerAndToken(appFetch, env, 'b@toan1.test', 'Học sinh B');

    const createRes = await historyReq(appFetch, env, '/api/v1/giai-toan/history', {
      method: 'POST',
      token: tokenA,
      body: {
        id: 'hist-1',
        query: 'solve(x^2-5x+6=0, x)',
        resultValue: 'x = 2, x = 3',
        topic: 'algebra9',
      },
    });
    expect(createRes.status).toBe(201);

    // User B không sửa/xóa được lịch sử của User A
    expect(
      (
        await historyReq(appFetch, env, '/api/v1/giai-toan/history/hist-1', {
          method: 'PATCH',
          token: tokenB,
          body: { isFavorite: true },
        })
      ).status,
    ).toBe(404);
    expect(
      (
        await historyReq(appFetch, env, '/api/v1/giai-toan/history/hist-1', {
          method: 'DELETE',
          token: tokenB,
        })
      ).status,
    ).toBe(404);

    // User A đánh dấu yêu thích và lọc
    const favRes = await historyReq(appFetch, env, '/api/v1/giai-toan/history/hist-1', {
      method: 'PATCH',
      token: tokenA,
      body: { isFavorite: true },
    });
    expect(favRes.status).toBe(200);
    const listFav = (await (
      await historyReq(appFetch, env, '/api/v1/giai-toan/history?favorites=1', { token: tokenA })
    ).json()) as { items: Array<{ id: string; isFavorite: boolean }> };
    expect(listFav.items).toHaveLength(1);
    expect(listFav.items[0]?.isFavorite).toBe(true);

    // User A xóa mục lịch sử
    expect(
      (
        await historyReq(appFetch, env, '/api/v1/giai-toan/history/hist-1', {
          method: 'DELETE',
          token: tokenA,
        })
      ).status,
    ).toBe(200);
    const afterDel = (await (
      await historyReq(appFetch, env, '/api/v1/giai-toan/history', { token: tokenA })
    ).json()) as { items: unknown[] };
    expect(afterDel.items).toHaveLength(0);
  });

  it('đồng bộ hàng loạt /history/sync', async () => {
    const { appFetch, env } = makeApp();
    const token = await registerAndToken(appFetch, env, 'sync@toan1.test', 'Học sinh Sync');
    const res = await historyReq(appFetch, env, '/api/v1/giai-toan/history/sync', {
      method: 'POST',
      token,
      body: {
        items: [
          { id: 's1', query: '1+2', resultValue: '3', topic: 'general' },
          {
            id: 's2',
            query: 'khảo sát x^3 - 3x',
            resultValue: "y' = 3x^2 - 3",
            topic: 'kshs',
            isFavorite: true,
          },
        ],
      },
    });
    expect(res.status).toBe(200);
    const data = (await res.json()) as { synced: number; items: Array<{ id: string }> };
    expect(data.synced).toBe(2);
    expect(data.items).toHaveLength(2);
  });
});

function makeTutorGeminiMock(reply = 'Em hãy tính biệt thức Δ trước nhé.') {
  return vi.fn(
    async () =>
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      reply,
                      guidingQuestion: 'Theo em hệ số a, b, c lần lượt là gì?',
                      revealedAnswer: false,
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
}

describe('/api/v1/giai-toan/tutor & /tutor/quota', () => {
  it('GET /tutor/quota trả 10 cho khách, 30 cho user đăng nhập và không trừ lượt', async () => {
    const { appFetch, env } = makeApp({ aiApiKey: 'test-key' });
    const guestRes = await historyReq(appFetch, env, '/api/v1/giai-toan/tutor/quota');
    expect(guestRes.status).toBe(200);
    const guestJson = (await guestRes.json()) as {
      quota: { dailyLimit: number; dailyRemaining: number; isAuthenticated: boolean };
      aiConfigured: boolean;
    };
    expect(guestJson.aiConfigured).toBe(true);
    expect(guestJson.quota).toEqual({
      dailyLimit: 10,
      dailyRemaining: 10,
      isAuthenticated: false,
    });

    // Gọi lại lần 2 không làm giảm remaining
    const guestJson2 = (await (
      await historyReq(appFetch, env, '/api/v1/giai-toan/tutor/quota')
    ).json()) as { quota: { dailyRemaining: number } };
    expect(guestJson2.quota.dailyRemaining).toBe(10);

    const token = await registerAndToken(appFetch, env, 'tutor@toan1.test', 'Học sinh Tutor');
    const userJson = (await (
      await historyReq(appFetch, env, '/api/v1/giai-toan/tutor/quota', { token })
    ).json()) as {
      quota: { dailyLimit: number; dailyRemaining: number; isAuthenticated: boolean };
    };
    expect(userJson.quota).toEqual({
      dailyLimit: 30,
      dailyRemaining: 30,
      isAuthenticated: true,
    });
  });

  it('trả 400 khi thiếu trường bắt buộc và 503 khi thiếu AI_API_KEY (không trừ lượt)', async () => {
    const { appFetch, env } = makeApp({ aiApiKey: undefined });
    const bad = await historyReq(appFetch, env, '/api/v1/giai-toan/tutor', {
      method: 'POST',
      body: { problem: 'x^2 - 4 = 0' },
    });
    expect(bad.status).toBe(400);

    const noKey = await historyReq(appFetch, env, '/api/v1/giai-toan/tutor', {
      method: 'POST',
      body: {
        problem: 'x^2 - 4 = 0',
        verifiedAnswer: 'x = -2, x = 2',
        studentMessage: 'Em bị kẹt ở bước 1',
      },
    });
    expect(noKey.status).toBe(503);

    const quotaJson = (await (
      await historyReq(appFetch, env, '/api/v1/giai-toan/tutor/quota')
    ).json()) as { quota: { dailyRemaining: number } };
    expect(quotaJson.quota.dailyRemaining).toBe(10);
  });

  it('trả 200 kèm reply/guidingQuestion và giảm đúng 1 lượt quota', async () => {
    const mockFetch = makeTutorGeminiMock();
    const { appFetch, env } = makeApp({ aiApiKey: 'test-key', fetchFn: mockFetch });
    const res = await appFetch(
      new Request('https://api.test/api/v1/giai-toan/tutor', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '5.5.5.5' },
        body: JSON.stringify({
          problem: 'solve(x^2 - 5x + 6 = 0, x)',
          verifiedAnswer: 'x = 2, x = 3',
          verifiedSteps: [{ title: 'Tính Δ', explanation: 'Δ = 1', latex: '\\Delta = 1' }],
          hintLevel: 1,
          stuckStepIndex: 1,
          studentMessage: 'Em chưa biết bắt đầu từ đâu ạ.',
        }),
      }),
      env,
    );
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      reply: string;
      guidingQuestion: string;
      revealedAnswer: boolean;
      quota: { dailyLimit: number; dailyRemaining: number; isAuthenticated: boolean };
    };
    expect(json.reply).toContain('Δ');
    expect(json.guidingQuestion).toBeTruthy();
    expect(json.revealedAnswer).toBe(false);
    expect(json.quota.dailyLimit).toBe(10);
    expect(json.quota.dailyRemaining).toBe(9);
  });

  it('trả 429 kèm retry-after khi vượt burst limit 8 lượt/phút', async () => {
    const mockFetch = makeTutorGeminiMock();
    const { appFetch, env } = makeApp({ aiApiKey: 'test-key', fetchFn: mockFetch });
    const body = {
      problem: '2x + 3 = 7',
      verifiedAnswer: 'x = 2',
      studentMessage: 'Gợi ý giúp em ạ.',
    };
    for (let i = 0; i < 8; i++) {
      const ok = await appFetch(
        new Request('https://api.test/api/v1/giai-toan/tutor', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'cf-connecting-ip': '7.7.7.7' },
          body: JSON.stringify(body),
        }),
        env,
      );
      expect(ok.status).toBe(200);
    }
    const blocked = await appFetch(
      new Request('https://api.test/api/v1/giai-toan/tutor', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '7.7.7.7' },
        body: JSON.stringify(body),
      }),
      env,
    );
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get('retry-after')).toBeTruthy();
  });

  it('trả 429 khi khách vượt hạn mức ngày (10 lượt)', async () => {
    const mockFetch = makeTutorGeminiMock();
    const repo = createMemoryRepository();
    const rateLimiter = new InMemoryRateLimiter();
    // Mô phỏng đã dùng hết 10 lượt trong ngày (nhưng chưa dính burst limit)
    for (let i = 0; i < 10; i++) {
      rateLimiter.check('giai-toan-tutor-daily:8.8.8.8', 10, 24 * 60 * 60 * 1000);
    }
    const appFetch = createApiHandler({ repo, rateLimiter, fetchFn: mockFetch });
    const env: Env = { APP_ENV: 'test', ALLOWED_ORIGIN: 'http://localhost:4321', AI_API_KEY: 'k' };

    const res = await appFetch(
      new Request('https://api.test/api/v1/giai-toan/tutor', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '8.8.8.8' },
        body: JSON.stringify({
          problem: 'x + 1 = 2',
          verifiedAnswer: 'x = 1',
          studentMessage: 'Gợi ý giúp em ạ.',
        }),
      }),
      env,
    );
    expect(res.status).toBe(429);
    const json = (await res.json()) as { quota: { dailyRemaining: number } };
    expect(json.quota.dailyRemaining).toBe(0);
  });
});
