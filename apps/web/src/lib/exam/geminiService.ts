import { apiRequest } from '../api-client';
import { parseGeminiResponse } from './geminiResponse';

export const GEMINI_CONFIG_KEY = 'toan1:gemini-config';
export const DEFAULT_GEMINI_MODEL = 'gemini-3.8-flash';

export interface GeminiModelOption {
  id: string;
  label: string;
  tier: 'free';
  note: string;
}

export const GEMINI_MODEL_OPTIONS: readonly GeminiModelOption[] = [
  {
    id: 'gemini-3.8-flash',
    label: 'Gemini 3.8 Flash (Khuyên dùng · Free Tier)',
    tier: 'free',
    note: 'Thay thế gemini-2.5-pro. Mạnh về suy luận Toán học, đọc PDF scan và dựng JSON chuẩn.',
  },
  {
    id: 'gemini-3.5-flash-lite',
    label: 'Gemini 3.5 Flash-Lite (Nhanh · Hạn mức Free cao)',
    tier: 'free',
    note: 'Thay thế gemini-2.5-flash. Tốc độ rất nhanh, tối ưu trích xuất tài liệu PDF nhiều trang.',
  },
  {
    id: 'gemini-4-hydrogen',
    label: 'Gemini 4 Hydrogen (Thế hệ 4 · Free Tier)',
    tier: 'free',
    note: 'Model Gemini 4 đa phương thức hỗ trợ Free Tier trên Google AI Studio (context 1M).',
  },
  {
    id: 'gemini-3.1-flash-lite',
    label: 'Gemini 3.1 Flash-Lite (Nhẹ · Ổn định)',
    tier: 'free',
    note: 'Phiên bản ổn định thay thế bản preview, phù hợp tách câu hỏi nhanh và ít lỗi quota.',
  },
  {
    id: 'gemini-2.5-flash-lite',
    label: 'Gemini 2.5 Flash-Lite (Dự phòng đời cũ)',
    tier: 'free',
    note: 'Model dự phòng khi các model mới tạm quá tải trên tài khoản Free Tier.',
  },
] as const;

export const GEMINI_MODELS: readonly string[] = GEMINI_MODEL_OPTIONS.map((m) => m.id);

export const LEGACY_GEMINI_MODEL_MAP: Record<string, string> = {
  'gemini-2.0-flash': 'gemini-3.5-flash-lite',
  'gemini-2.0-flash-lite': 'gemini-3.5-flash-lite',
  'gemini-2.0-flash-exp': 'gemini-3.5-flash-lite',
  'gemini-2.5-flash': 'gemini-3.5-flash-lite',
  'gemini-2.5-pro': 'gemini-3.8-flash',
  'gemini-1.5-flash': 'gemini-3.5-flash-lite',
  'gemini-1.5-pro': 'gemini-3.8-flash',
  'gemini-3.1-flash-lite-preview': 'gemini-3.1-flash-lite',
  'gemini-3-flash-preview': 'gemini-3.8-flash',
};

const EXCLUDED_MODEL_SUBSTRINGS = [
  'image',
  'tts',
  'audio',
  'embedding',
  'robotics',
  'computer-use',
  'veo',
  'imagen',
  'aqa',
  'lyria',
  'live',
  'native-audio',
];

export function normalizeGeminiModel(model?: string): string {
  const raw = typeof model === 'string' ? model.trim().replace(/^models\//i, '') : '';
  if (!raw) return DEFAULT_GEMINI_MODEL;
  return LEGACY_GEMINI_MODEL_MAP[raw] ?? raw;
}

export const SYSTEM_PROMPT = `Bạn là Chuyên gia Khảo thí và Giáo viên Toán phổ thông tại Việt Nam.
Nhiệm vụ: Xử lý đề thi / câu hỏi môn Toán bằng tiếng Việt theo yêu cầu cụ thể. Không xử lý môn khác.
BẮT BUỘC TRẢ VỀ ĐỊNH DẠNG JSON THUẦN TÚY (không kèm lời dẫn, không markdown block \`\`\`json).

QUY CÁCH DỮ LIỆU TỪNG DẠNG CÂU HỎI TRONG JSON:
1. "mcq": { "type":"mcq", "question":"...", "option_a":"...", "option_b":"...", "option_c":"...", "option_d":"...", "correct_option":"A", "explanation":"...", "difficulty":"easy|medium|hard" }
2. "msq": { "type":"msq", "question":"...", "option_a":"...", "option_b":"...", "option_c":"...", "option_d":"...", "correct_option":"A,C", "explanation":"...", "difficulty":"easy|medium|hard" }
3. "sa": { "type":"sa", "question":"...", "correct_option":"12", "explanation":"...", "difficulty":"easy|medium|hard" }
4. "tl": { "type":"tl", "question":"...", "correct_option":"...", "explanation":"...", "difficulty":"easy|medium|hard" }

Tất cả công thức toán bọc trong $...$ hoặc $$...$$ và escape dấu gạch chéo trong JSON thành \\\\.
Cấu trúc JSON đầu ra:
{
  "title": "Tiêu đề đề thi",
  "description": "Mô tả ngắn",
  "time_limit_minutes": 45,
  "questions": [ ... ]
}`;

export interface GeminiUserConfig {
  apiKey: string;
  model: string;
}

export function getGeminiUserConfig(): GeminiUserConfig {
  if (typeof window === 'undefined') {
    return { apiKey: '', model: DEFAULT_GEMINI_MODEL };
  }
  try {
    const raw = window.localStorage.getItem(GEMINI_CONFIG_KEY);
    if (!raw) return { apiKey: '', model: DEFAULT_GEMINI_MODEL };
    const parsed = JSON.parse(raw) as Partial<GeminiUserConfig>;
    const apiKey = typeof parsed.apiKey === 'string' ? parsed.apiKey.trim() : '';
    const normalizedModel = normalizeGeminiModel(parsed.model);
    if (
      typeof parsed.model === 'string' &&
      parsed.model.trim() &&
      parsed.model !== normalizedModel
    ) {
      window.localStorage.setItem(
        GEMINI_CONFIG_KEY,
        JSON.stringify({ apiKey, model: normalizedModel }),
      );
    }
    return { apiKey, model: normalizedModel };
  } catch {
    return { apiKey: '', model: DEFAULT_GEMINI_MODEL };
  }
}

export function saveGeminiUserConfig(
  config: GeminiUserConfig,
  options?: { notify?: boolean },
): void {
  if (typeof window === 'undefined') return;
  try {
    const next: GeminiUserConfig = {
      apiKey: config.apiKey.trim(),
      model: normalizeGeminiModel(config.model),
    };
    window.localStorage.setItem(GEMINI_CONFIG_KEY, JSON.stringify(next));
    if (options?.notify !== false) {
      window.dispatchEvent(new Event('toan1:gemini-config-updated'));
    }
  } catch {
    /* ignore storage errors */
  }
}

class FatalGeminiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FatalGeminiError';
  }
}

function isInvalidApiKeyError(status: number, message: string): boolean {
  const lower = message.toLowerCase();
  if (status === 401) return true;
  if (
    (status === 400 || status === 403) &&
    (lower.includes('api key') || lower.includes('api_key_invalid'))
  ) {
    return true;
  }
  return false;
}

function isRetriableModelStatus(status: number, message: string): boolean {
  if (status === 404 || status === 429 || status === 503) return true;
  if ((status === 400 || status === 403) && !isInvalidApiKeyError(status, message)) {
    const lower = message.toLowerCase();
    return (
      lower.includes('model') ||
      lower.includes('not found') ||
      lower.includes('not supported') ||
      lower.includes('quota') ||
      lower.includes('tier')
    );
  }
  return false;
}

interface GeminiListedModel {
  name?: string;
  supportedGenerationMethods?: string[];
}

export async function fetchAvailableGeminiModels(apiKey: string): Promise<string[]> {
  const key = apiKey.trim();
  if (!key) {
    throw new Error('Vui lòng nhập Gemini API Key trước khi kiểm tra.');
  }

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}&pageSize=100`,
  );
  const data = (await res.json()) as {
    models?: GeminiListedModel[];
    error?: { message?: string };
  };

  if (!res.ok) {
    const msg = data?.error?.message || `Gemini HTTP ${res.status}`;
    if (isInvalidApiKeyError(res.status, msg)) {
      throw new Error(
        'API Key Gemini không hợp lệ. Vui lòng kiểm tra lại key tại Google AI Studio.',
      );
    }
    throw new Error(msg);
  }

  const liveIds = (data.models ?? [])
    .filter((entry) => entry.supportedGenerationMethods?.includes('generateContent'))
    .map((entry) => (entry.name ?? '').trim().replace(/^models\//i, ''))
    .filter((id) => {
      if (!id.startsWith('gemini-')) return false;
      if (id in LEGACY_GEMINI_MODEL_MAP) return false;
      const lower = id.toLowerCase();
      return !EXCLUDED_MODEL_SUBSTRINGS.some((token) => lower.includes(token));
    });

  const liveSet = new Set(liveIds);
  const prioritized = GEMINI_MODELS.filter((id) => liveSet.has(id));
  const extras = liveIds.filter((id) => !GEMINI_MODELS.includes(id));

  return Array.from(new Set([...prioritized, ...extras]));
}

export async function generateQuizWithGemini(
  prompt: string,
  files: Array<{ mimeType: string; data: string }> = [],
  options?: { onStatus?: (message: string) => void },
): Promise<string> {
  const cfg = getGeminiUserConfig();

  if (cfg.apiKey) {
    const modelsToTry = Array.from(new Set([normalizeGeminiModel(cfg.model), ...GEMINI_MODELS]));
    let lastError: Error | null = null;

    for (let i = 0; i < modelsToTry.length; i += 1) {
      const model = modelsToTry[i]!;
      options?.onStatus?.(`Đang gửi yêu cầu tới Gemini (${model})...`);
      try {
        const parts: Array<Record<string, unknown>> = [{ text: prompt }];
        for (const f of files) {
          parts.push({ inlineData: { mimeType: f.mimeType, data: f.data } });
        }

        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`,
          {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
              contents: [{ role: 'user', parts }],
              generationConfig: {
                responseMimeType: 'application/json',
              },
            }),
          },
        );

        const data = (await res.json()) as { error?: { message?: string } };
        if (!res.ok) {
          const msg = data?.error?.message || `Gemini HTTP ${res.status}`;
          if (isInvalidApiKeyError(res.status, msg)) {
            throw new FatalGeminiError(
              'API Key Gemini không hợp lệ. Vui lòng kiểm tra lại key tại Google AI Studio.',
            );
          }
          if (isRetriableModelStatus(res.status, msg)) {
            lastError = new Error(`${model}: ${msg}`);
            const nextModel = modelsToTry[i + 1];
            if (nextModel) {
              options?.onStatus?.(
                `Model ${model} đang giới hạn hoặc không khả dụng, tự động chuyển sang ${nextModel}...`,
              );
            }
            continue;
          }
          throw new FatalGeminiError(msg);
        }

        return parseGeminiResponse(data);
      } catch (err) {
        if (err instanceof FatalGeminiError) {
          throw err;
        }
        lastError = err instanceof Error ? err : new Error(String(err));
      }
    }

    throw lastError ?? new Error('Không thể gọi Gemini API.');
  }

  // Fallback to D1 Worker AI proxy when user hasn't entered a personal key
  const proxyRes = await apiRequest<{ data: unknown }>('/api/v1/admin/ai/generate', {
    method: 'POST',
    body: {
      prompt,
      systemPrompt: SYSTEM_PROMPT,
      files,
      model: normalizeGeminiModel(cfg.model),
    },
  });

  return parseGeminiResponse(proxyRes.data);
}
