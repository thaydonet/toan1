interface GeminiCandidatePart {
  thought?: boolean;
  text?: string;
}

interface GeminiResponsePayload {
  promptFeedback?: { blockReason?: string };
  candidates?: Array<{
    finishReason?: string;
    content?: {
      parts?: GeminiCandidatePart[];
    };
  }>;
}

export function parseGeminiResponse(data: unknown): string {
  const payload = (data && typeof data === 'object' ? data : {}) as GeminiResponsePayload;
  if (payload.promptFeedback?.blockReason) {
    throw new Error(`Gemini chặn tài liệu: ${payload.promptFeedback.blockReason}.`);
  }
  const candidate = payload.candidates?.[0];
  const reason = candidate?.finishReason;
  if (reason === 'MAX_TOKENS') {
    throw new Error('Kết quả bị cắt do vượt giới hạn độ dài. Hãy giảm số câu/trang rồi thử lại.');
  }
  if (reason && reason !== 'STOP') {
    throw new Error(`Gemini chưa hoàn tất nội dung (${reason}).`);
  }
  const text = (candidate?.content?.parts ?? [])
    .filter((part) => !part.thought && typeof part.text === 'string')
    .map((part) => part.text ?? '')
    .join('')
    .trim();

  if (!text) {
    throw new Error('Gemini không trả về nội dung.');
  }

  const cleaned = text
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    JSON.parse(cleaned);
    return cleaned;
  } catch {
    throw new Error('Gemini trả JSON không hợp lệ. Vui lòng thử giảm số câu hoặc thử lại.');
  }
}
