import { apiRequest } from '../../lib/api-client';
import {
  GEMINI_MODELS,
  getGeminiUserConfig,
  normalizeGeminiModel,
} from '../../lib/exam/geminiService';
import { normalizeUnicodeMath } from './nlp';
import { classifyMathTopic } from './platform-links';
import type {
  ComputeResult,
  ProgressiveHint,
  SolutionStep,
  TutorMessage,
  TutorQuotaInfo,
} from './types';

const CLIENT_SOCRATIC_PROMPT = `Bạn là gia sư Toán THPT/THCS kiểu Socratic thân thiện trên TOAN1.COM.
NGUYÊN TẮC BẮT BUỘC:
1. Dùng "Đáp án chuẩn" và "Các bước chuẩn" do máy tính SuperCalc cung cấp làm NGUỒN ĐÚNG DUY NHẤT. Tuyệt đối không bịa đáp án khác.
2. Trả lời bằng tiếng Việt ngắn gọn (3–5 câu), bọc công thức toán trong $...$ hoặc $$...$$.
3. Tuân thủ đúng mức gợi ý (hintLevel):
   - hintLevel = 1: CHỈ hỏi gợi mở định hướng, KHÔNG tiết lộ phép biến đổi chi tiết hay đáp án cuối.
   - hintLevel = 2: Giải thích ý tưởng bước học sinh đang kẹt, KHÔNG đưa thẳng đáp án cuối.
   - hintLevel = 3: Hướng dẫn chi tiết bước bị kẹt nhưng vẫn kết thúc bằng câu hỏi kiểm tra hiểu bài.
4. CHỈ trả JSON thuần túy (không markdown block):
{ "reply": "...", "guidingQuestion": "...", "revealedAnswer": false }`;

/**
 * Sinh 3 cấp gợi ý tăng dần từ lời giải SuperCalc (chạy 100% offline, không tốn AI quota).
 */
export function buildProgressiveHints(query: string, result: ComputeResult): ProgressiveHint[] {
  const meta = classifyMathTopic(query, result);
  const steps = result.steps ?? [];

  if (steps.length >= 3) {
    const s1 = steps[0]!;
    const sMid = steps[Math.min(1, steps.length - 2)]!;
    const sLastPrev = steps[steps.length - 2]!;
    return [
      {
        level: 1,
        title: 'Định hướng',
        text: `Bài toán thuộc dạng ${meta.label}. Bước đầu tiên: ${s1.title}. Hãy thử viết lại biểu thức theo đúng dạng chuẩn trước khi tính.`,
      },
      {
        level: 2,
        title: 'Gợi ý bước trung gian',
        text: sMid.explanation || `Thực hiện bước: ${sMid.title}.`,
        latex: sMid.latex,
      },
      {
        level: 3,
        title: 'Gợi ý sát đích',
        text: `Tới bước "${sLastPrev.title}", em chỉ cần hoàn tất phép tính cuối cùng để ra kết quả.`,
        latex: sLastPrev.latex,
      },
    ];
  }

  if (steps.length > 0) {
    const s0 = steps[0]!;
    return [
      {
        level: 1,
        title: 'Định hướng',
        text: `Bài toán thuộc dạng ${meta.label}. Hãy bắt đầu bằng bước: ${s0.title}.`,
      },
      {
        level: 2,
        title: 'Gợi ý công thức',
        text: s0.explanation || 'Áp dụng công thức cơ bản tương ứng với dạng toán này.',
        latex: s0.latex,
      },
      {
        level: 3,
        title: 'Gợi ý chốt đáp án',
        text: 'Thay số hoặc rút gọn các hạng tử còn lại cẩn thận, chú ý dấu âm/dương rồi đối chiếu với đáp án.',
      },
    ];
  }

  return [
    {
      level: 1,
      title: 'Định hướng',
      text: `Bài toán thuộc dạng ${meta.label}. Em hãy xác định rõ yêu cầu chính và các công thức liên quan.`,
    },
    {
      level: 2,
      title: 'Gợi ý thực hiện',
      text: 'Chia bài toán thành các phép tính nhỏ (dấu ngoặc → lũy thừa → nhân/chia → cộng/trừ hoặc áp dụng quy tắc tương ứng).',
    },
    {
      level: 3,
      title: 'Kiểm tra lại trước khi chốt',
      text: 'Rà soát dấu, đơn vị và thử thay lại kết quả vào đề bài ban đầu để kiểm chứng.',
    },
  ];
}

function stripVarPrefix(s: string): string {
  return s.replace(/^[a-zA-Z]\s*=\s*/, '').trim();
}

function tryEvalNum(expr: string): number | null {
  try {
    const val = math.evaluate(expr);
    if (typeof val === 'number' && Number.isFinite(val)) return val;
    return null;
  } catch {
    return null;
  }
}

function extractExpectedNumbers(valueStr: string): number[] | null {
  const cleaned = valueStr.trim();
  // Tích phân xác định dạng: ∫[0 → 3] x^2 dx = 9
  const eqParts = cleaned.split('=');
  if (cleaned.startsWith('∫') && eqParts.length >= 2) {
    const rhs = eqParts[eqParts.length - 1]!.trim();
    const num = tryEvalNum(rhs);
    return num !== null ? [num] : null;
  }

  // Nhiều nghiệm: "x = 2, x = 3" hoặc "x = 3, y = 2"
  const parts = cleaned.split(/[,;]+/).map((p) => stripVarPrefix(p.trim()));
  if (parts.length > 0 && parts.every((p) => p.length > 0)) {
    const nums = parts.map(tryEvalNum);
    if (nums.every((n): n is number => n !== null)) {
      return nums;
    }
  }
  return null;
}

/**
 * Kiểm tra đáp án học sinh tự nhập (so khớp số, phân số, tập nghiệm không phụ thuộc thứ tự,
 * hoặc biểu thức 1 biến tại 3 điểm thử).
 */
export function checkStudentAnswer(
  studentInput: string,
  result: ComputeResult,
): { correct: boolean; feedback: string } {
  const rawUser = normalizeUnicodeMath(studentInput.trim());
  if (!rawUser) {
    return { correct: false, feedback: 'Em hãy nhập đáp án trước khi bấm Kiểm tra nhé.' };
  }

  const expectedVal = result.value.trim();
  const normUser = rawUser.toLowerCase().replace(/\s+/g, '');
  const normExp = normalizeUnicodeMath(expectedVal).toLowerCase().replace(/\s+/g, '');
  if (normUser === normExp || normUser === stripVarPrefix(normExp)) {
    return { correct: true, feedback: '🎉 Chính xác! Em làm rất tốt.' };
  }

  // So khớp số / tập nhiều nghiệm (bất kể thứ tự)
  const expNums = extractExpectedNumbers(expectedVal);
  if (expNums && expNums.length > 0) {
    const userParts = rawUser.split(/[,;]+/).map((p) => stripVarPrefix(p.trim()));
    const userNums = userParts.map(tryEvalNum);
    if (userNums.length === expNums.length && userNums.every((n): n is number => n !== null)) {
      const sortedU = [...userNums].sort((a, b) => a - b);
      const sortedE = [...expNums].sort((a, b) => a - b);
      const allMatch = sortedU.every((u, i) => Math.abs(u - (sortedE[i] ?? NaN)) < 1e-4);
      if (allMatch) {
        return { correct: true, feedback: '🎉 Chính xác! Em đã tìm đúng kết quả.' };
      }
      return {
        correct: false,
        feedback: 'Chưa khớp rồi. Em thử kiểm tra lại dấu hoặc mở thêm gợi ý nhé.',
      };
    }
  }

  // So khớp biểu thức đại số 1 biến (vd x^2 - 4x + 4 vs x^2 - 4*x + 4)
  try {
    const uExpr = stripVarPrefix(rawUser)
      .replace(/\+\s*c$/i, '')
      .trim();
    const eExpr = stripVarPrefix(normalizeUnicodeMath(expectedVal))
      .replace(/\+\s*c$/i, '')
      .trim();
    const fU = math.parse(uExpr).compile();
    const fE = math.parse(eExpr).compile();
    const testXs = [1.3, 2.7, -0.8];
    let ok = true;
    for (const x of testXs) {
      const yU = fU.evaluate({ x });
      const yE = fE.evaluate({ x });
      if (
        typeof yU !== 'number' ||
        typeof yE !== 'number' ||
        !Number.isFinite(yU) ||
        !Number.isFinite(yE) ||
        Math.abs(yU - yE) > 1e-4
      ) {
        ok = false;
        break;
      }
    }
    if (ok) {
      return { correct: true, feedback: '🎉 Chính xác! Biểu thức của em hoàn toàn tương đương.' };
    }
  } catch {
    // Bỏ qua nếu không parse được như biểu thức 1 biến
  }

  return {
    correct: false,
    feedback: 'Chưa đúng rồi. Em có thể mở thêm gợi ý hoặc hỏi Gia sư AI nhé.',
  };
}

export function parseTutorResponse(rawText: string): {
  reply: string;
  guidingQuestion: string;
  revealedAnswer: boolean;
} {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) {
    return {
      reply: cleaned.slice(0, 800) || 'Em thử xem lại bước hiện tại xem nhé.',
      guidingQuestion: 'Em đang vướng ở phép biến đổi nào?',
      revealedAnswer: false,
    };
  }
  try {
    const parsed = JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>;
    return {
      reply:
        typeof parsed.reply === 'string' && parsed.reply.trim()
          ? parsed.reply.trim()
          : 'Em hãy thử suy nghĩ theo bước hiện tại nhé.',
      guidingQuestion:
        typeof parsed.guidingQuestion === 'string' ? parsed.guidingQuestion.trim() : '',
      revealedAnswer: Boolean(parsed.revealedAnswer),
    };
  } catch {
    return {
      reply: 'Gia sư AI chưa đọc rõ phản hồi. Em thử hỏi lại ngắn gọn hơn nhé.',
      guidingQuestion: 'Em đang kẹt ở bước nào?',
      revealedAnswer: false,
    };
  }
}

export async function fetchTutorQuota(): Promise<{
  quota: TutorQuotaInfo;
  aiConfigured: boolean;
}> {
  if (getGeminiUserConfig().apiKey) {
    return {
      quota: {
        dailyLimit: 999,
        dailyRemaining: 999,
        isAuthenticated: true,
        usingPersonalKey: true,
      },
      aiConfigured: true,
    };
  }
  try {
    return await apiRequest<{ quota: TutorQuotaInfo; aiConfigured: boolean }>(
      '/api/v1/giai-toan/tutor/quota',
      { method: 'GET' },
    );
  } catch {
    return {
      quota: { dailyLimit: 10, dailyRemaining: 0, isAuthenticated: false },
      aiConfigured: false,
    };
  }
}

export async function askSocraticTutor(payload: {
  problem: string;
  verifiedAnswer: string;
  verifiedSteps: SolutionStep[];
  hintLevel: 1 | 2 | 3;
  stuckStepIndex?: number;
  messages: TutorMessage[];
  studentMessage: string;
}): Promise<{
  reply: string;
  guidingQuestion: string;
  revealedAnswer: boolean;
  quota: TutorQuotaInfo;
}> {
  const cfg = getGeminiUserConfig();

  // Nếu người dùng đã có Gemini API Key cá nhân -> gọi trực tiếp
  if (cfg.apiKey) {
    const stepsText = payload.verifiedSteps
      .slice(0, 10)
      .map(
        (s, i) =>
          `Bước ${i + 1}: ${s.title}${s.explanation ? ` — ${s.explanation}` : ''}${s.latex ? ` [${s.latex}]` : ''}`,
      )
      .join('\n');
    const convoText = payload.messages
      .slice(-8)
      .map((m) => `${m.role === 'tutor' ? 'Gia sư' : 'Học sinh'}: ${m.text}`)
      .join('\n');
    const prompt = [
      `Đề bài: ${payload.problem}`,
      `Đáp án chuẩn (SuperCalc): ${payload.verifiedAnswer}`,
      stepsText ? `Các bước chuẩn:\n${stepsText}` : '',
      `Mức gợi ý hiện tại (hintLevel): ${payload.hintLevel}`,
      payload.stuckStepIndex ? `Học sinh đang kẹt ở Bước ${payload.stuckStepIndex}.` : '',
      convoText ? `Lịch sử trao đổi gần đây:\n${convoText}` : '',
      `Câu hỏi mới của học sinh: ${payload.studentMessage}`,
    ]
      .filter(Boolean)
      .join('\n\n');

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
              systemInstruction: { parts: [{ text: CLIENT_SOCRATIC_PROMPT }] },
              contents: [{ role: 'user', parts: [{ text: prompt }] }],
              generationConfig: {
                responseMimeType: 'application/json',
                temperature: 0.3,
                maxOutputTokens: 450,
              },
            }),
          },
        );
        const data = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
          error?: { message?: string };
        };
        if (!res.ok) {
          const msg = data?.error?.message || `Gemini HTTP ${res.status}`;
          if (res.status === 401 || msg.toLowerCase().includes('api key')) {
            throw new Error('API Key Gemini không hợp lệ. Vui lòng kiểm tra lại ở nút ✨ AI.');
          }
          lastError = new Error(msg);
          if (res.status === 404 || res.status === 429 || res.status === 503) continue;
          throw lastError;
        }
        const text =
          data.candidates?.[0]?.content?.parts
            ?.map((p) => p.text ?? '')
            .join('\n')
            .trim() ?? '';
        const parsed = parseTutorResponse(text);
        return {
          ...parsed,
          quota: {
            dailyLimit: 999,
            dailyRemaining: 999,
            isAuthenticated: true,
            usingPersonalKey: true,
          },
        };
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
        if (lastError.message.includes('API Key Gemini không hợp lệ')) throw lastError;
      }
    }
    throw lastError ?? new Error('Không thể kết nối Gia sư AI.');
  }

  return apiRequest<{
    reply: string;
    guidingQuestion: string;
    revealedAnswer: boolean;
    quota: TutorQuotaInfo;
  }>('/api/v1/giai-toan/tutor', {
    method: 'POST',
    body: {
      problem: payload.problem,
      verifiedAnswer: payload.verifiedAnswer,
      verifiedSteps: payload.verifiedSteps.slice(0, 10),
      hintLevel: payload.hintLevel,
      stuckStepIndex: payload.stuckStepIndex,
      messages: payload.messages.slice(-8).map((m) => ({ role: m.role, text: m.text })),
      studentMessage: payload.studentMessage,
    },
  });
}
