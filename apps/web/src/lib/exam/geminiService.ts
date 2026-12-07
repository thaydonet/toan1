import { apiRequest } from '../api-client';
import { parseGeminiResponse } from './geminiResponse';

export const GEMINI_CONFIG_KEY = 'toan1:gemini-config';
export const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';

export const GEMINI_MODELS = [
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.5-pro',
  'gemini-2.0-flash',
] as const;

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
    return {
      apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey.trim() : '',
      model: typeof parsed.model === 'string' && parsed.model ? parsed.model : DEFAULT_GEMINI_MODEL,
    };
  } catch {
    return { apiKey: '', model: DEFAULT_GEMINI_MODEL };
  }
}

export function saveGeminiUserConfig(config: GeminiUserConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      GEMINI_CONFIG_KEY,
      JSON.stringify({
        apiKey: config.apiKey.trim(),
        model: config.model || DEFAULT_GEMINI_MODEL,
      }),
    );
  } catch {
    /* ignore storage errors */
  }
}

export async function generateQuizWithGemini(
  prompt: string,
  files: Array<{ mimeType: string; data: string }> = [],
): Promise<string> {
  const cfg = getGeminiUserConfig();

  if (cfg.apiKey) {
    const modelsToTry = Array.from(new Set([cfg.model, ...GEMINI_MODELS]));
    let lastError: Error | null = null;

    for (const model of modelsToTry) {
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
                temperature: 0.25,
              },
            }),
          },
        );

        const data = (await res.json()) as { error?: { message?: string } };
        if (!res.ok) {
          const msg = data?.error?.message || `Gemini HTTP ${res.status}`;
          if (res.status === 429 || res.status === 503 || res.status === 404) {
            lastError = new Error(msg);
            continue;
          }
          throw new Error(msg);
        }

        return parseGeminiResponse(data);
      } catch (err) {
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
      model: cfg.model,
    },
  });

  return parseGeminiResponse(proxyRes.data);
}
