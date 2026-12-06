export const MAX_JSON_BODY_BYTES = 16_384;

export type BodyParseResult =
  { ok: true; data: unknown } | { ok: false; status: 400 | 413; error: string };

export async function readJsonBodyWithLimit(
  request: Request,
  maxBytes = MAX_JSON_BODY_BYTES,
): Promise<BodyParseResult> {
  const contentLengthHeader = request.headers.get('content-length');
  if (contentLengthHeader) {
    const declaredLength = Number(contentLengthHeader);
    if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
      return {
        ok: false,
        status: 413,
        error: `Payload exceeds maximum size of ${maxBytes} bytes.`,
      };
    }
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return { ok: false, status: 400, error: 'Unable to read request body.' };
  }

  const byteLength = new TextEncoder().encode(rawText).byteLength;
  if (byteLength > maxBytes) {
    return {
      ok: false,
      status: 413,
      error: `Payload exceeds maximum size of ${maxBytes} bytes.`,
    };
  }

  if (rawText.trim().length === 0) {
    return { ok: false, status: 400, error: 'Request JSON body cannot be empty.' };
  }

  try {
    return { ok: true, data: JSON.parse(rawText) };
  } catch {
    return { ok: false, status: 400, error: 'Invalid JSON payload.' };
  }
}
