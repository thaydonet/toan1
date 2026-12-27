import { apiRequest } from '../../lib/api-client';
import {
  GEMINI_MODELS,
  getGeminiUserConfig,
  normalizeGeminiModel,
} from '../../lib/exam/geminiService';
import type { ComputeResult } from './types';

export interface AiTranslationResult {
  supported: boolean;
  command: string;
  extractedText: string;
  note: string;
}

const MAX_OCR_DIMENSION = 1600;
const MAX_OCR_BASE64_LENGTH = 2_200_000;

const CLIENT_TRANSLATOR_PROMPT = `Bạn là bộ chuyển đổi đề toán tiếng Việt / ảnh chụp đề toán sang lệnh cú pháp chuẩn của máy tính SuperCalc (TOAN1.COM).
TUYỆT ĐỐI KHÔNG tự tính đáp án hay viết lời giải. Chỉ trích xuất đề bài và chuyển thành đúng 1 lệnh SuperCalc chuẩn.

Cú pháp SuperCalc:
- Số học: 2*(3+4), sqrt(16), 2^10, gcd(12, 18), lcm(4, 6), 5!
- Khai triển: khai triển (x+1)^3
- Rút gọn: rút gọn (x^2-4)/(x-2)
- Phân tích nhân tử: phân tích x^2-5x+6
- Tính giá trị: tính x^2+1 tại x=2
- Phương trình / BPT 1 ẩn: solve(x^2-5x+6=0, x), solve(x^2-4<=0, x)
- Hệ PT tuyến tính: hệ x+y=5, x-y=1
- Đạo hàm: derivative('x^3+2x^2', 'x'), đạo hàm x^2+3x tại x=2, đạo hàm cấp 2 x^3
- Nguyên hàm: integrate(x^2+2x, x)
- Tích phân xác định: integrate(x^2, x, 0, 3)
- Giới hạn: lim sin(x)/x khi x->0, lim (2x^2+1)/(x^2-3) khi x->Infinity
- Khảo sát hàm số: tiệm cận (2x+1)/(x-1), đơn điệu x^3-3x, cực trị x^3-3x
- Vectơ / tọa độ: vecto A(1,2), B(3,4), trung điểm A(1,2), B(3,4), trọng tâm A(1,2), B(3,4), C(5,6)

CHỈ trả JSON thuần túy (không markdown block):
{ "supported": true, "command": "...", "extractedText": "...", "note": "..." }`;

/**
 * Gỡ markdown code fence và parse JSON phản hồi từ LLM thành cấu trúc an toàn.
 */
export function parseTranslationPayload(rawText: string): AiTranslationResult {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) {
    return {
      supported: false,
      command: '',
      extractedText: '',
      note: 'AI trả về định dạng chưa hợp lệ.',
    };
  }

  try {
    const parsed = JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>;
    const command = typeof parsed.command === 'string' ? parsed.command.trim() : '';
    const extractedText =
      typeof parsed.extractedText === 'string' ? parsed.extractedText.trim() : '';
    const note = typeof parsed.note === 'string' ? parsed.note.trim() : '';
    const supported = Boolean(parsed.supported) && command.length > 0;
    return { supported, command, extractedText, note };
  } catch {
    return {
      supported: false,
      command: '',
      extractedText: '',
      note: 'Không đọc được phản hồi JSON từ AI.',
    };
  }
}

/**
 * Chỉ tự động gọi AI fallback khi bộ giải cục bộ báo lỗi VÀ đầu vào giống một câu đề bằng lời
 * (dài ≥ 8 ký tự và có ít nhất 3 từ chữ cái). Tránh gọi AI cho lỗi gõ ngắn như `2+*` hay `sqroot(16)`.
 */
export function shouldTryAiFallback(raw: string, result: ComputeResult): boolean {
  if (!result.error) return false;
  const trimmed = raw.trim();
  if (trimmed.length < 8) return false;
  const words = trimmed.match(/\p{L}+/gu);
  return Array.isArray(words) && words.length >= 3;
}

export function hasPersonalAiKey(): boolean {
  return getGeminiUserConfig().apiKey.length > 0;
}

function extractGeminiText(payload: unknown): string {
  const data = payload as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const parts = data?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return '';
  return parts
    .map((p) => (typeof p?.text === 'string' ? p.text : ''))
    .join('\n')
    .trim();
}

export async function translateMathWithAI(input: {
  text?: string;
  image?: { mimeType: string; data: string };
}): Promise<AiTranslationResult> {
  const cfg = getGeminiUserConfig();

  // Nếu người dùng đã nhập Gemini API Key cá nhân -> gọi thẳng Gemini.
  if (cfg.apiKey) {
    const parts: Array<Record<string, unknown>> = [];
    if (input.text?.trim()) {
      parts.push({ text: `Đề bài cần chuyển sang lệnh SuperCalc:\n${input.text.trim()}` });
    } else {
      parts.push({
        text: 'Đọc đề toán trong ảnh và chuyển sang đúng 1 lệnh SuperCalc chuẩn. Trả JSON theo quy cách.',
      });
    }
    if (input.image) {
      parts.push({ inlineData: { mimeType: input.image.mimeType, data: input.image.data } });
    }

    const modelsToTry = Array.from(new Set([normalizeGeminiModel(cfg.model), ...GEMINI_MODELS]));
    let lastError: Error | null = null;

    for (const model of modelsToTry) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`,
          {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: CLIENT_TRANSLATOR_PROMPT }] },
              contents: [{ role: 'user', parts }],
              generationConfig: {
                responseMimeType: 'application/json',
                temperature: 0,
              },
            }),
          },
        );

        const data = (await res.json()) as { error?: { message?: string } };
        if (!res.ok) {
          const msg = data?.error?.message || `Gemini HTTP ${res.status}`;
          if (res.status === 401 || msg.toLowerCase().includes('api key')) {
            throw new Error('API Key Gemini không hợp lệ. Vui lòng kiểm tra lại ở nút ✨ AI.');
          }
          lastError = new Error(msg);
          if (res.status === 404 || res.status === 429 || res.status === 503) {
            continue;
          }
          throw lastError;
        }
        return parseTranslationPayload(extractGeminiText(data));
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
        if (lastError.message.includes('API Key Gemini không hợp lệ')) {
          throw lastError;
        }
      }
    }
    throw lastError ?? new Error('Không thể kết nối Gemini API.');
  }

  // Fallback qua API Worker có rate-limit của TOAN1.
  return apiRequest<AiTranslationResult>('/api/v1/giai-toan/translate', {
    method: 'POST',
    body: input,
  });
}

/**
 * Nén ảnh trên canvas (cạnh lớn nhất ≤ 1600px, JPEG 0.85) trước khi gửi OCR.
 */
export async function compressImageForOcr(file: Blob): Promise<{
  mimeType: 'image/jpeg';
  data: string;
  previewUrl: string;
}> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Không đọc được ảnh. Vui lòng chọn file ảnh khác.'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, MAX_OCR_DIMENSION / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Trình duyệt không hỗ trợ xử lý ảnh (Canvas).');
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    const commaIdx = dataUrl.indexOf(',');
    const data = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : '';
    if (!data || data.length > MAX_OCR_BASE64_LENGTH) {
      throw new Error('Ảnh sau khi nén vẫn quá lớn (tối đa ~1.6MB). Hãy chụp cận đề bài hơn.');
    }

    return {
      mimeType: 'image/jpeg',
      data,
      previewUrl: dataUrl,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
