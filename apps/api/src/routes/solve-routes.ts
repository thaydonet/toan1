import { readJsonBodyWithLimit } from '../middleware/body-limit.js';
import { getClientRateKey } from '../middleware/rate-limit.js';
import { jsonResponse, LARGE_JSON_BODY_BYTES, type RouterContext } from './helpers.js';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_TEXT_LENGTH = 1000;
const MAX_IMAGE_BASE64_LENGTH = 2_200_000;

const LEGACY_MODELS: Record<string, string> = {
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

const FALLBACK_MODELS = [
  'gemini-3.8-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-2.5-flash-lite',
] as const;

export const SOLVE_TRANSLATOR_SYSTEM_PROMPT = `Bạn là bộ chuyển đổi đề toán tiếng Việt / ảnh chụp đề toán sang lệnh cú pháp chuẩn của máy tính SuperCalc (TOAN1.COM).
TUYỆT ĐỐI KHÔNG tự tính đáp án hay viết lời giải. Chỉ trích xuất đề bài và chuyển thành đúng 1 lệnh SuperCalc chuẩn.

Cú pháp SuperCalc được hỗ trợ:
- Số học: 2*(3+4), sqrt(16), 2^10, gcd(12, 18), lcm(4, 6), 5!
- Khai triển: khai triển (x+1)^3
- Rút gọn: rút gọn (x^2-4)/(x-2)
- Phân tích nhân tử: phân tích x^2-5x+6
- Tính giá trị: tính x^2+1 tại x=2
- Phương trình / BPT 1 ẩn: solve(x^2-5x+6=0, x), solve(x^2-4<=0, x)
- Hệ PT tuyến tính: hệ x+y=5, x-y=1  (hoặc 3 ẩn: hệ x+y+z=6, 2x-y+z=3, x+2y-z=2)
- Đạo hàm: derivative('x^3+2x^2', 'x'), đạo hàm x^2+3x tại x=2, đạo hàm cấp 2 x^3
- Nguyên hàm: integrate(x^2+2x, x)
- Tích phân xác định: integrate(x^2, x, 0, 3)
- Giới hạn: lim sin(x)/x khi x->0, lim (2x^2+1)/(x^2-3) khi x->Infinity
- Tổng: tổng x^2 từ x=1 đến 10
- Khảo sát hàm số: tiệm cận (2x+1)/(x-1), đơn điệu x^3-3x, cực trị x^3-3x
- Vectơ / tọa độ: vecto A(1,2), B(3,4), trung điểm A(1,2), B(3,4), trọng tâm A(1,2), B(3,4), C(5,6), distance(A(1,2), B(4,6)), dot(u(1,2), v(3,4)), cross(u(1,0,0), v(0,1,0))
- Xác suất / thống kê: hoán vị 5, chỉnh hợp 5 chập 2, tổ hợp 5 chập 2, thống kê 2 3 4 tần số 2 4 6

BẮT BUỘC chỉ trả về JSON thuần túy (không markdown block):
{
  "supported": true hoặc false,
  "command": "lệnh SuperCalc chuẩn (để rỗng nếu supported=false)",
  "extractedText": "đề bài ngắn gọn đọc được từ văn bản hoặc ảnh",
  "note": "ghi chú ngắn bằng tiếng Việt (nếu có)"
}`;

interface GeminiPart {
  text?: string;
}

interface GeminiPayload {
  candidates?: Array<{
    content?: {
      parts?: GeminiPart[];
    };
  }>;
}

interface TranslationResult {
  supported: boolean;
  command: string;
  extractedText: string;
  note: string;
}

function parseTranslationJson(raw: string): TranslationResult {
  const cleaned = raw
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

function extractGeminiText(payload: unknown): string {
  const data = payload as GeminiPayload;
  const parts = data?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return '';
  return parts
    .map((p) => (typeof p?.text === 'string' ? p.text : ''))
    .join('\n')
    .trim();
}

export async function handleSolveRoutes(
  request: Request,
  path: string,
  ctx: RouterContext,
): Promise<Response | null> {
  if (request.method !== 'POST' || path !== '/api/v1/giai-toan/translate') {
    return null;
  }

  const rate = ctx.rateLimiter.check(getClientRateKey(request, 'giai-toan-translate'), 15, 60_000);
  if (!rate.allowed) {
    return jsonResponse({ error: 'Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.' }, 429, {
      'retry-after': String(rate.retryAfterSeconds),
    });
  }

  const parsedBody = await readJsonBodyWithLimit(request, LARGE_JSON_BODY_BYTES);
  if (!parsedBody.ok) {
    return jsonResponse({ error: parsedBody.error }, parsedBody.status);
  }

  const body = parsedBody.data as {
    text?: unknown;
    image?: { mimeType?: unknown; data?: unknown };
  };

  const text = typeof body?.text === 'string' ? body.text.trim() : '';
  if (text.length > MAX_TEXT_LENGTH) {
    return jsonResponse({ error: `Nội dung đề bài tối đa ${MAX_TEXT_LENGTH} ký tự.` }, 400);
  }

  let imageMime = '';
  let imageData = '';
  if (body?.image !== undefined) {
    imageMime = typeof body.image?.mimeType === 'string' ? body.image.mimeType.trim() : '';
    imageData = typeof body.image?.data === 'string' ? body.image.data.trim() : '';
    if (!ALLOWED_MIME_TYPES.has(imageMime)) {
      return jsonResponse(
        { error: 'Định dạng ảnh không hợp lệ. Chỉ hỗ trợ JPG, PNG hoặc WebP.' },
        400,
      );
    }
    if (!imageData || imageData.length > MAX_IMAGE_BASE64_LENGTH) {
      return jsonResponse({ error: 'Ảnh rỗng hoặc vượt quá dung lượng cho phép.' }, 400);
    }
  }

  if (!text && !imageData) {
    return jsonResponse({ error: 'Vui lòng gửi văn bản đề bài hoặc ảnh chụp đề.' }, 400);
  }

  if (!ctx.aiApiKey) {
    return jsonResponse(
      {
        error:
          'Máy chủ chưa cấu hình AI_API_KEY. Bạn có thể nhập Gemini API Key cá nhân ở nút ✨ AI.',
      },
      503,
    );
  }

  const parts: Array<Record<string, unknown>> = [];
  if (text) {
    parts.push({ text: `Đề bài cần chuyển sang lệnh SuperCalc:\n${text}` });
  } else {
    parts.push({
      text: 'Đọc đề toán trong ảnh và chuyển sang đúng 1 lệnh SuperCalc chuẩn. Trả JSON theo quy cách.',
    });
  }
  if (imageData) {
    parts.push({ inlineData: { mimeType: imageMime, data: imageData } });
  }

  const rawModel = (ctx.aiModel || 'gemini-3.8-flash').trim().replace(/^models\//i, '');
  const preferredModel = LEGACY_MODELS[rawModel] ?? (rawModel || 'gemini-3.8-flash');
  const modelsToTry = Array.from(new Set([preferredModel, ...FALLBACK_MODELS]));
  const fetcher = ctx.fetchFn ?? fetch;

  let lastStatus = 502;
  for (const model of modelsToTry) {
    try {
      const geminiRes = await fetcher(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(ctx.aiApiKey)}`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SOLVE_TRANSLATOR_SYSTEM_PROMPT }] },
            contents: [{ role: 'user', parts }],
            generationConfig: {
              responseMimeType: 'application/json',
              temperature: 0,
            },
          }),
        },
      );

      if (geminiRes.ok) {
        const payload = await geminiRes.json();
        const rawText = extractGeminiText(payload);
        const result = parseTranslationJson(rawText);
        return jsonResponse(result, 200);
      }

      lastStatus = geminiRes.status;
      if (geminiRes.status !== 404 && geminiRes.status !== 429 && geminiRes.status !== 503) {
        break;
      }
    } catch {
      lastStatus = 502;
    }
  }

  return jsonResponse(
    { error: 'Dịch vụ AI tạm thời không khả dụng. Vui lòng thử lại sau.' },
    lastStatus,
  );
}
