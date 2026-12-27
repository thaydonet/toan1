import { readJsonBodyWithLimit } from '../middleware/body-limit.js';
import { getClientRateKey } from '../middleware/rate-limit.js';
import type { SolveHistoryRow } from '../repositories/types.js';
import {
  authenticateRequest,
  createId,
  jsonResponse,
  LARGE_JSON_BODY_BYTES,
  type RouterContext,
} from './helpers.js';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_TEXT_LENGTH = 1000;
const MAX_IMAGE_BASE64_LENGTH = 2_200_000;
const MAX_HISTORY_QUERY_LENGTH = 500;
const MAX_HISTORY_SYNC_ITEMS = 100;
const HISTORY_ID_RE = /^[a-zA-Z0-9._:-]{1,100}$/;

const TUTOR_BURST_LIMIT = 8;
const TUTOR_BURST_WINDOW_MS = 60_000;
const TUTOR_DAILY_GUEST_LIMIT = 10;
const TUTOR_DAILY_USER_LIMIT = 30;
const TUTOR_DAILY_WINDOW_MS = 24 * 60 * 60 * 1000;
const MAX_TUTOR_PROBLEM_LEN = 500;
const MAX_TUTOR_MSG_LEN = 600;
const MAX_TUTOR_HISTORY = 8;
const MAX_TUTOR_STEPS = 10;

export const SOCRATIC_TUTOR_SYSTEM_PROMPT = `Bạn là gia sư Toán THPT/THCS kiểu Socratic thân thiện trên TOAN1.COM.
NGUYÊN TẮC BẮT BUỘC:
1. Dùng "Đáp án chuẩn" và "Các bước chuẩn" do máy tính SuperCalc cung cấp làm NGUỒN ĐÚNG DUY NHẤT. Tuyệt đối không bịa hoặc mâu thuẫn với kết quả đó.
2. Trả lời bằng tiếng Việt ngắn gọn (3–5 câu), bọc công thức toán trong $...$ hoặc $$...$$.
3. Tuân thủ đúng mức gợi ý (hintLevel):
   - hintLevel = 1: CHỈ hỏi gợi mở định hướng, nhắc tên quy tắc/kiến thức cần dùng. KHÔNG tiết lộ phép biến đổi chi tiết hay đáp án cuối.
   - hintLevel = 2: Giải thích ý tưởng của bước học sinh đang kẹt và chỉ ra dấu hiệu cần kiểm tra. KHÔNG đưa thẳng đáp án cuối.
   - hintLevel = 3: Hướng dẫn chi tiết bước bị kẹt nhưng vẫn kết thúc bằng câu hỏi kiểm tra hiểu bài.
4. CHỈ trả về JSON thuần túy (không markdown block):
{
  "reply": "lời giải thích/gợi mở tiếng Việt",
  "guidingQuestion": "1 câu hỏi gợi mở ngắn để học sinh tự nghĩ bước tiếp theo",
  "revealedAnswer": true hoặc false
}`;

interface TutorQuotaPayload {
  dailyLimit: number;
  dailyRemaining: number;
  isAuthenticated: boolean;
}

function resolveTutorRateKeys(request: Request, userId?: string) {
  const isAuthenticated = Boolean(userId);
  const dailyLimit = isAuthenticated ? TUTOR_DAILY_USER_LIMIT : TUTOR_DAILY_GUEST_LIMIT;
  const burstKey = isAuthenticated
    ? `giai-toan-tutor-burst:user:${userId}`
    : getClientRateKey(request, 'giai-toan-tutor-burst');
  const dailyKey = isAuthenticated
    ? `giai-toan-tutor-daily:user:${userId}`
    : getClientRateKey(request, 'giai-toan-tutor-daily');
  return { isAuthenticated, dailyLimit, burstKey, dailyKey };
}

function parseTutorJson(raw: string): {
  reply: string;
  guidingQuestion: string;
  revealedAnswer: boolean;
} {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) {
    return {
      reply: cleaned.slice(0, 800) || 'Em thử kiểm tra lại bước hiện tại xem sao nhé.',
      guidingQuestion: 'Em đang vướng ở phép biến đổi nào trong bước này?',
      revealedAnswer: false,
    };
  }
  try {
    const parsed = JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>;
    const reply = typeof parsed.reply === 'string' ? parsed.reply.trim() : '';
    const guidingQuestion =
      typeof parsed.guidingQuestion === 'string' ? parsed.guidingQuestion.trim() : '';
    const revealedAnswer = Boolean(parsed.revealedAnswer);
    return {
      reply: reply || 'Em hãy thử suy nghĩ theo hướng ở bước này nhé.',
      guidingQuestion,
      revealedAnswer,
    };
  } catch {
    return {
      reply: 'Gia sư AI chưa đọc rõ phản hồi. Em thử hỏi lại ngắn gọn hơn nhé.',
      guidingQuestion: 'Em đang kẹt ở bước nào?',
      revealedAnswer: false,
    };
  }
}

function toPublicHistoryItem(row: SolveHistoryRow) {
  return {
    id: row.id,
    query: row.query,
    interpretedAs: row.interpreted_as,
    resultValue: row.result_value,
    resultLatex: row.result_latex,
    topic: row.topic,
    isFavorite: row.is_favorite === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function sanitizeHistoryInput(raw: unknown): {
  id: string;
  query: string;
  interpretedAs: string;
  resultValue: string;
  resultLatex: string;
  topic: string;
  isFavorite: number;
  createdAt?: string;
  updatedAt?: string;
} | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const query = typeof obj.query === 'string' ? obj.query.trim() : '';
  if (!query || query.length > MAX_HISTORY_QUERY_LENGTH) return null;
  const rawId = typeof obj.id === 'string' ? obj.id.trim() : '';
  const id = HISTORY_ID_RE.test(rawId) ? rawId : createId();
  const interpretedAs =
    typeof obj.interpretedAs === 'string' ? obj.interpretedAs.trim().slice(0, 500) : '';
  const resultValue =
    typeof obj.resultValue === 'string' ? obj.resultValue.trim().slice(0, 1000) : '';
  const resultLatex =
    typeof obj.resultLatex === 'string' ? obj.resultLatex.trim().slice(0, 2000) : '';
  const topic =
    typeof obj.topic === 'string' ? obj.topic.trim().slice(0, 64) || 'general' : 'general';
  const isFavorite = obj.isFavorite === true || obj.isFavorite === 1 ? 1 : 0;
  const createdAt =
    typeof obj.createdAt === 'string' && Number.isFinite(Date.parse(obj.createdAt))
      ? obj.createdAt
      : undefined;
  const updatedAt =
    typeof obj.updatedAt === 'string' && Number.isFinite(Date.parse(obj.updatedAt))
      ? obj.updatedAt
      : undefined;
  return {
    id,
    query,
    interpretedAs,
    resultValue,
    resultLatex,
    topic,
    isFavorite,
    createdAt,
    updatedAt,
  };
}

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
  // ---------- Lịch sử & Yêu thích (/api/v1/giai-toan/history*) ----------
  if (path === '/api/v1/giai-toan/history' && request.method === 'GET') {
    const auth = await authenticateRequest(request, ctx.repo);
    if (!auth) {
      return jsonResponse({ error: 'Vui lòng đăng nhập để xem lịch sử đã đồng bộ.' }, 401);
    }
    const url = new URL(request.url);
    const favoritesOnly = url.searchParams.get('favorites') === '1';
    const rawLimit = Number(url.searchParams.get('limit') ?? '100');
    const limit = Number.isFinite(rawLimit) ? Math.max(1, Math.min(200, rawLimit)) : 100;
    const rows = await ctx.repo.listSolveHistory(auth.user.id, { favoritesOnly, limit });
    return jsonResponse({ items: rows.map(toPublicHistoryItem) }, 200);
  }

  if (path === '/api/v1/giai-toan/history' && request.method === 'POST') {
    const auth = await authenticateRequest(request, ctx.repo);
    if (!auth) {
      return jsonResponse({ error: 'Vui lòng đăng nhập để lưu lịch sử.' }, 401);
    }
    const parsedBody = await readJsonBodyWithLimit(request);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }
    const item = sanitizeHistoryInput(parsedBody.data);
    if (!item) {
      return jsonResponse(
        {
          error: `Nội dung bài toán không hợp lệ hoặc vượt quá ${MAX_HISTORY_QUERY_LENGTH} ký tự.`,
        },
        400,
      );
    }
    const saved = await ctx.repo.upsertSolveHistory({ ...item, userId: auth.user.id });
    return jsonResponse({ item: toPublicHistoryItem(saved) }, 201);
  }

  if (path === '/api/v1/giai-toan/history/sync' && request.method === 'POST') {
    const auth = await authenticateRequest(request, ctx.repo);
    if (!auth) {
      return jsonResponse({ error: 'Vui lòng đăng nhập để đồng bộ lịch sử.' }, 401);
    }
    const parsedBody = await readJsonBodyWithLimit(request, LARGE_JSON_BODY_BYTES);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }
    const body = parsedBody.data as { items?: unknown };
    const rawItems = Array.isArray(body?.items) ? body.items.slice(0, MAX_HISTORY_SYNC_ITEMS) : [];
    let synced = 0;
    for (const rawItem of rawItems) {
      const clean = sanitizeHistoryInput(rawItem);
      if (!clean) continue;
      await ctx.repo.upsertSolveHistory({ ...clean, userId: auth.user.id });
      synced += 1;
    }
    const rows = await ctx.repo.listSolveHistory(auth.user.id, { limit: 100 });
    return jsonResponse({ items: rows.map(toPublicHistoryItem), synced }, 200);
  }

  const historyItemMatch = /^\/api\/v1\/giai-toan\/history\/([a-zA-Z0-9._:-]{1,100})$/.exec(path);
  if (historyItemMatch && historyItemMatch[1]) {
    const itemId = historyItemMatch[1];
    if (request.method === 'PATCH') {
      const auth = await authenticateRequest(request, ctx.repo);
      if (!auth) {
        return jsonResponse({ error: 'Vui lòng đăng nhập.' }, 401);
      }
      const parsedBody = await readJsonBodyWithLimit(request);
      if (!parsedBody.ok) {
        return jsonResponse({ error: parsedBody.error }, parsedBody.status);
      }
      const body = parsedBody.data as { isFavorite?: unknown };
      if (typeof body?.isFavorite !== 'boolean') {
        return jsonResponse({ error: 'Thiếu trường isFavorite (boolean).' }, 400);
      }
      const updated = await ctx.repo.toggleSolveHistoryFavorite(
        itemId,
        auth.user.id,
        body.isFavorite,
      );
      if (!updated) {
        return jsonResponse({ error: 'Không tìm thấy mục lịch sử.' }, 404);
      }
      return jsonResponse({ item: toPublicHistoryItem(updated) }, 200);
    }

    if (request.method === 'DELETE') {
      const auth = await authenticateRequest(request, ctx.repo);
      if (!auth) {
        return jsonResponse({ error: 'Vui lòng đăng nhập.' }, 401);
      }
      const deleted = await ctx.repo.deleteSolveHistoryItem(itemId, auth.user.id);
      if (!deleted) {
        return jsonResponse({ error: 'Không tìm thấy mục lịch sử.' }, 404);
      }
      return jsonResponse({ deleted: true }, 200);
    }
  }

  // ---------- AI Tutor Socratic & Quota (/api/v1/giai-toan/tutor*) ----------
  if (path === '/api/v1/giai-toan/tutor/quota' && request.method === 'GET') {
    const auth = await authenticateRequest(request, ctx.repo);
    const { isAuthenticated, dailyLimit, dailyKey } = resolveTutorRateKeys(request, auth?.user.id);
    const peeked = ctx.rateLimiter.peek?.(dailyKey, dailyLimit);
    const quota: TutorQuotaPayload = {
      dailyLimit,
      dailyRemaining: peeked ? peeked.remaining : dailyLimit,
      isAuthenticated,
    };
    return jsonResponse({ quota, aiConfigured: Boolean(ctx.aiApiKey) }, 200);
  }

  if (path === '/api/v1/giai-toan/tutor' && request.method === 'POST') {
    const auth = await authenticateRequest(request, ctx.repo);
    const { isAuthenticated, dailyLimit, burstKey, dailyKey } = resolveTutorRateKeys(
      request,
      auth?.user.id,
    );

    const parsedBody = await readJsonBodyWithLimit(request);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }

    const body = parsedBody.data as {
      problem?: unknown;
      verifiedAnswer?: unknown;
      studentMessage?: unknown;
      hintLevel?: unknown;
      stuckStepIndex?: unknown;
      verifiedSteps?: unknown;
      messages?: unknown;
    };

    const problem = typeof body?.problem === 'string' ? body.problem.trim() : '';
    const verifiedAnswer =
      typeof body?.verifiedAnswer === 'string' ? body.verifiedAnswer.trim() : '';
    const studentMessage =
      typeof body?.studentMessage === 'string' ? body.studentMessage.trim() : '';

    if (
      !problem ||
      problem.length > MAX_TUTOR_PROBLEM_LEN ||
      !verifiedAnswer ||
      verifiedAnswer.length > MAX_TUTOR_PROBLEM_LEN ||
      !studentMessage ||
      studentMessage.length > MAX_TUTOR_MSG_LEN
    ) {
      return jsonResponse(
        { error: 'Dữ liệu câu hỏi gia sư không hợp lệ hoặc vượt quá độ dài cho phép.' },
        400,
      );
    }

    const rawLevel = Number(body?.hintLevel ?? 1);
    const hintLevel: 1 | 2 | 3 = rawLevel === 3 ? 3 : rawLevel === 2 ? 2 : 1;

    const rawStepIdx = body?.stuckStepIndex;
    const stuckStepIndex =
      typeof rawStepIdx === 'number' &&
      Number.isInteger(rawStepIdx) &&
      rawStepIdx >= 1 &&
      rawStepIdx <= 20
        ? rawStepIdx
        : undefined;

    const verifiedSteps = Array.isArray(body?.verifiedSteps)
      ? body.verifiedSteps
          .slice(0, MAX_TUTOR_STEPS)
          .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
          .map((s) => ({
            title: typeof s.title === 'string' ? s.title.slice(0, 140) : '',
            explanation: typeof s.explanation === 'string' ? s.explanation.slice(0, 300) : '',
            latex: typeof s.latex === 'string' ? s.latex.slice(0, 400) : '',
          }))
      : [];

    const historyMsgs = Array.isArray(body?.messages)
      ? body.messages
          .slice(-MAX_TUTOR_HISTORY)
          .filter((m): m is Record<string, unknown> => Boolean(m && typeof m === 'object'))
          .map((m) => ({
            role: m.role === 'tutor' ? 'tutor' : 'user',
            text: typeof m.text === 'string' ? m.text.trim().slice(0, MAX_TUTOR_MSG_LEN) : '',
          }))
          .filter((m) => m.text.length > 0)
      : [];

    // Kiểm tra AI_API_KEY TRƯỚC khi trừ hạn mức để không lãng phí lượt của người dùng.
    if (!ctx.aiApiKey) {
      return jsonResponse(
        {
          error:
            'Máy chủ chưa cấu hình AI_API_KEY. Bạn có thể nhập Gemini API Key cá nhân ở nút ✨ AI.',
        },
        503,
      );
    }

    const burst = ctx.rateLimiter.check(burstKey, TUTOR_BURST_LIMIT, TUTOR_BURST_WINDOW_MS);
    if (!burst.allowed) {
      const peeked = ctx.rateLimiter.peek?.(dailyKey, dailyLimit);
      return jsonResponse(
        {
          error: 'Bạn gửi câu hỏi quá nhanh. Vui lòng chờ ít giây rồi hỏi tiếp.',
          quota: {
            dailyLimit,
            dailyRemaining: peeked ? peeked.remaining : dailyLimit,
            isAuthenticated,
          },
        },
        429,
        { 'retry-after': String(burst.retryAfterSeconds) },
      );
    }

    const daily = ctx.rateLimiter.check(dailyKey, dailyLimit, TUTOR_DAILY_WINDOW_MS);
    if (!daily.allowed) {
      return jsonResponse(
        {
          error: isAuthenticated
            ? `Bạn đã dùng hết ${dailyLimit} lượt Gia sư AI hôm nay. Hãy thử lại vào ngày mai hoặc dùng Key cá nhân.`
            : `Khách đã dùng hết ${dailyLimit} lượt Gia sư AI hôm nay. Đăng nhập để nhận ${TUTOR_DAILY_USER_LIMIT} lượt/ngày.`,
          quota: {
            dailyLimit,
            dailyRemaining: 0,
            isAuthenticated,
          },
        },
        429,
        { 'retry-after': String(daily.retryAfterSeconds) },
      );
    }

    const quota: TutorQuotaPayload = {
      dailyLimit,
      dailyRemaining: daily.remaining,
      isAuthenticated,
    };

    const stepsText = verifiedSteps
      .map(
        (s, i) =>
          `Bước ${i + 1}: ${s.title}${s.explanation ? ` — ${s.explanation}` : ''}${s.latex ? ` [${s.latex}]` : ''}`,
      )
      .join('\n');

    const convoText = historyMsgs
      .map((m) => `${m.role === 'tutor' ? 'Gia sư' : 'Học sinh'}: ${m.text}`)
      .join('\n');

    const prompt = [
      `Đề bài: ${problem}`,
      `Đáp án chuẩn (SuperCalc): ${verifiedAnswer}`,
      stepsText ? `Các bước chuẩn:\n${stepsText}` : '',
      `Mức gợi ý hiện tại (hintLevel): ${hintLevel}`,
      stuckStepIndex ? `Học sinh đang kẹt ở Bước ${stuckStepIndex}.` : '',
      convoText ? `Lịch sử trao đổi gần đây:\n${convoText}` : '',
      `Câu hỏi mới của học sinh: ${studentMessage}`,
    ]
      .filter(Boolean)
      .join('\n\n');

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
              systemInstruction: { parts: [{ text: SOCRATIC_TUTOR_SYSTEM_PROMPT }] },
              contents: [{ role: 'user', parts: [{ text: prompt }] }],
              generationConfig: {
                responseMimeType: 'application/json',
                temperature: 0.3,
                maxOutputTokens: 450,
              },
            }),
          },
        );
        if (geminiRes.ok) {
          const payload = await geminiRes.json();
          const parsed = parseTutorJson(extractGeminiText(payload));
          return jsonResponse({ ...parsed, quota }, 200);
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
      { error: 'Gia sư AI tạm thời không phản hồi. Vui lòng thử lại sau.', quota },
      lastStatus,
    );
  }

  // ---------- Dịch đề & OCR (/api/v1/giai-toan/translate) ----------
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
