import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_GEMINI_MODEL,
  GEMINI_CONFIG_KEY,
  fetchAvailableGeminiModels,
  generateQuizWithGemini,
  getGeminiUserConfig,
  normalizeGeminiModel,
} from './geminiService';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    removeItem: (key: string) => {
      map.delete(key);
    },
    clear: () => {
      map.clear();
    },
  };
}

describe('normalizeGeminiModel', () => {
  it('migrates legacy and retired model IDs to active Free-Tier models', () => {
    expect(normalizeGeminiModel('gemini-2.5-flash')).toBe('gemini-3.5-flash-lite');
    expect(normalizeGeminiModel('gemini-2.5-pro')).toBe('gemini-3.8-flash');
    expect(normalizeGeminiModel('gemini-2.0-flash')).toBe('gemini-3.5-flash-lite');
    expect(normalizeGeminiModel('gemini-3.1-flash-lite-preview')).toBe('gemini-3.1-flash-lite');
    expect(normalizeGeminiModel('models/gemini-2.5-pro')).toBe('gemini-3.8-flash');
  });

  it('defaults when empty and keeps active or custom models', () => {
    expect(normalizeGeminiModel('')).toBe(DEFAULT_GEMINI_MODEL);
    expect(normalizeGeminiModel(undefined)).toBe(DEFAULT_GEMINI_MODEL);
    expect(normalizeGeminiModel('gemini-4-hydrogen')).toBe('gemini-4-hydrogen');
    expect(normalizeGeminiModel('models/gemini-3.8-flash')).toBe('gemini-3.8-flash');
  });
});

describe('geminiService API integration', () => {
  let storage: ReturnType<typeof createMemoryStorage>;

  beforeEach(() => {
    storage = createMemoryStorage();
    vi.stubGlobal('window', {
      localStorage: storage,
      dispatchEvent: vi.fn(),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('migrates stored legacy config when reading getGeminiUserConfig', () => {
    storage.setItem(
      GEMINI_CONFIG_KEY,
      JSON.stringify({ apiKey: ' AIzaTest123 ', model: 'gemini-2.5-pro' }),
    );
    const cfg = getGeminiUserConfig();
    expect(cfg).toEqual({ apiKey: 'AIzaTest123', model: 'gemini-3.8-flash' });
    expect(JSON.parse(storage.getItem(GEMINI_CONFIG_KEY)!)).toEqual({
      apiKey: 'AIzaTest123',
      model: 'gemini-3.8-flash',
    });
  });

  it('fails immediately without retrying other models on invalid API key', async () => {
    storage.setItem(
      GEMINI_CONFIG_KEY,
      JSON.stringify({ apiKey: 'AIzaInvalidKey', model: 'gemini-3.8-flash' }),
    );
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({ error: { message: 'API key not valid. Please pass a valid API key.' } }),
        {
          status: 400,
          headers: { 'content-type': 'application/json' },
        },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(generateQuizWithGemini('Tạo đề Toán')).rejects.toThrow(
      'API Key Gemini không hợp lệ',
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('falls back to next Free-Tier model on 429 and omits forced temperature', async () => {
    storage.setItem(
      GEMINI_CONFIG_KEY,
      JSON.stringify({ apiKey: 'AIzaValidKey', model: 'gemini-3.8-flash' }),
    );

    const payloadJson = JSON.stringify({
      title: 'Đề mẫu',
      questions: [],
    });

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: { message: 'Quota exceeded for model' } }), {
          status: 429,
          headers: { 'content-type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            candidates: [
              {
                finishReason: 'STOP',
                content: { parts: [{ text: payloadJson }] },
              },
            ],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        ),
      );
    vi.stubGlobal('fetch', fetchMock);

    const statuses: string[] = [];
    const result = await generateQuizWithGemini('Tạo đề Toán', [], {
      onStatus: (msg) => statuses.push(msg),
    });

    expect(result).toBe(payloadJson);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain(
      '/models/gemini-3.8-flash:generateContent',
    );
    expect(String(fetchMock.mock.calls[1]?.[0])).toContain(
      '/models/gemini-3.5-flash-lite:generateContent',
    );

    const firstBody = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(firstBody.generationConfig).toEqual({ responseMimeType: 'application/json' });
    expect(firstBody.generationConfig.temperature).toBeUndefined();
    expect(statuses.some((s) => s.includes('gemini-3.5-flash-lite'))).toBe(true);
  });

  it('filters out deprecated and non-exam models in fetchAvailableGeminiModels', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          models: [
            {
              name: 'models/gemini-3.5-flash-lite',
              supportedGenerationMethods: ['generateContent'],
            },
            { name: 'models/gemini-4-hydrogen', supportedGenerationMethods: ['generateContent'] },
            { name: 'models/gemini-3.8-flash', supportedGenerationMethods: ['generateContent'] },
            { name: 'models/gemini-2.5-flash', supportedGenerationMethods: ['generateContent'] },
            { name: 'models/gemini-embedding-001', supportedGenerationMethods: ['embedContent'] },
            {
              name: 'models/gemini-2.5-flash-preview-tts',
              supportedGenerationMethods: ['generateContent'],
            },
            {
              name: 'models/gemini-3.1-flash-image-preview',
              supportedGenerationMethods: ['generateContent'],
            },
            { name: 'models/gemini-4-argon', supportedGenerationMethods: ['generateContent'] },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const models = await fetchAvailableGeminiModels('AIzaValidKey');
    expect(models).toEqual([
      'gemini-3.8-flash',
      'gemini-3.5-flash-lite',
      'gemini-4-hydrogen',
      'gemini-4-argon',
    ]);
  });
});
