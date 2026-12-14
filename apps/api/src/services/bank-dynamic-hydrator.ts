import {
  hasDynamicTemplateTokens,
  normalizeMsqCorrectOption,
  type ExamQuestion,
} from '@toan1/shared';
import type { ExamBankQuestionLink } from '../repositories/types.js';

const DEFAULT_QUIZBANK_API_URL = 'https://api.hoc.io.vn';
const HYDRATE_TIMEOUT_MS = 5_000;

interface RawHocBankQuestion {
  id?: number | string;
  question_text?: string | null;
  question?: string | null;
  option_a?: string | null;
  option_b?: string | null;
  option_c?: string | null;
  option_d?: string | null;
  correct_option?: string | null;
  explanation?: string | null;
  is_dynamic?: boolean | 0 | 1 | '0' | '1' | 'false' | 'true' | null;
}

export function extractHocBankQuestionId(
  q: Pick<ExamQuestion, 'id' | 'source' | 'source_bank' | 'bank_question_id'>,
): number | null {
  if (q.source_bank === 'd1') return null;
  if (
    typeof q.bank_question_id === 'number' &&
    Number.isInteger(q.bank_question_id) &&
    q.bank_question_id > 0
  ) {
    return q.bank_question_id;
  }
  const match = /^qb_(\d+)$/.exec(q.id || '');
  if (!match?.[1]) return null;
  if (q.source_bank === 'hoc_io_vn' || (q.source ?? '').includes('api.hoc.io.vn')) {
    const parsed = Number.parseInt(match[1], 10);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  }
  return null;
}

export function extractD1BankQuestionId(
  q: Pick<ExamQuestion, 'id' | 'source_bank' | 'bank_question_id'>,
): number | null {
  if (q.source_bank !== 'd1') return null;
  if (
    typeof q.bank_question_id === 'number' &&
    Number.isInteger(q.bank_question_id) &&
    q.bank_question_id > 0
  ) {
    return q.bank_question_id;
  }
  const match = /^(?:d1_)?(\d+)$/.exec((q.id || '').trim());
  if (!match?.[1]) return null;
  const parsed = Number.parseInt(match[1], 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export function extractExamBankLinks(
  examId: string,
  questions: readonly ExamQuestion[],
): ExamBankQuestionLink[] {
  const links: ExamBankQuestionLink[] = [];
  questions.forEach((q, idx) => {
    if (q.source_bank === 'd1') {
      const d1Id = extractD1BankQuestionId(q);
      if (!d1Id) return;
      links.push({
        id: `${examId}:${idx + 1}:d1:${d1Id}`,
        examId,
        questionOrder: idx + 1,
        questionUid: q.id,
        sourceBank: 'd1',
        bankQuestionId: d1Id,
        isDynamic: q.is_dynamic === true || hasDynamicTemplateTokens(q),
      });
      return;
    }

    const bankQuestionId = extractHocBankQuestionId(q);
    if (!bankQuestionId) return;
    links.push({
      id: `${examId}:${idx + 1}:${bankQuestionId}`,
      examId,
      questionOrder: idx + 1,
      questionUid: q.id,
      sourceBank: 'hoc_io_vn',
      bankQuestionId,
      isDynamic: q.is_dynamic === true || hasDynamicTemplateTokens(q),
    });
  });
  return links;
}

async function fetchHocBankQuestion(
  baseUrl: string,
  bankId: number,
  fetcher: typeof fetch,
): Promise<RawHocBankQuestion | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), HYDRATE_TIMEOUT_MS);
  try {
    const res = await fetcher(`${baseUrl}/questions/${bankId}`, {
      headers: { accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const body = (await res.json()) as { data?: RawHocBankQuestion } | RawHocBankQuestion | null;
    if (!body || typeof body !== 'object') return null;
    if ('data' in body && body.data && typeof body.data === 'object') {
      return body.data;
    }
    return body as RawHocBankQuestion;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function hydrateBankQuestionsIfNeeded(
  questions: readonly ExamQuestion[],
  ctx: { quizBankApiUrl?: string; fetchFn?: typeof fetch },
): Promise<{ questions: ExamQuestion[]; changed: boolean }> {
  const idsToFetch = new Set<number>();

  for (const q of questions) {
    const hocId = extractHocBankQuestionId(q);
    if (!hocId) continue;
    const needsMetadata =
      q.is_dynamic === undefined || q.bank_question_id === undefined || q.source_bank === undefined;
    const needsRawTemplate = q.is_dynamic === true && !hasDynamicTemplateTokens(q);
    if (needsMetadata || needsRawTemplate) {
      idsToFetch.add(hocId);
    }
  }

  if (idsToFetch.size === 0) {
    return { questions: [...questions], changed: false };
  }

  const baseUrl = (ctx.quizBankApiUrl || DEFAULT_QUIZBANK_API_URL).replace(/\/+$/, '');
  const fetcher = ctx.fetchFn ?? fetch;

  const fetchedMap = new Map<number, RawHocBankQuestion>();
  await Promise.all(
    Array.from(idsToFetch).map(async (bankId) => {
      const raw = await fetchHocBankQuestion(baseUrl, bankId, fetcher);
      if (raw) {
        fetchedMap.set(bankId, raw);
      }
    }),
  );

  let changed = false;
  const hydrated = questions.map((q) => {
    const hocId = extractHocBankQuestionId(q);
    if (!hocId) return q;

    const raw = fetchedMap.get(hocId);
    if (!raw) {
      // At least normalize metadata fields if tokens already reveal dynamism
      const tokenDyn = hasDynamicTemplateTokens(q);
      if (
        q.bank_question_id === undefined ||
        q.source_bank === undefined ||
        (tokenDyn && q.is_dynamic !== true)
      ) {
        changed = true;
        return {
          ...q,
          source_bank: 'hoc_io_vn' as const,
          bank_question_id: hocId,
          is_dynamic: q.is_dynamic ?? tokenDyn,
        };
      }
      return q;
    }

    const upstreamQuestion = raw.question_text ?? raw.question ?? '';
    const upstreamTemplate = {
      question: upstreamQuestion,
      option_a: raw.option_a ?? '',
      option_b: raw.option_b ?? '',
      option_c: raw.option_c ?? '',
      option_d: raw.option_d ?? '',
      correct_option: raw.correct_option ?? '',
      explanation: raw.explanation ?? '',
    };

    const hasUpstreamTokens = hasDynamicTemplateTokens(upstreamTemplate);
    const isDynamicFlag =
      raw.is_dynamic === 1 ||
      raw.is_dynamic === true ||
      raw.is_dynamic === '1' ||
      raw.is_dynamic === 'true' ||
      hasUpstreamTokens;

    let next: ExamQuestion = {
      ...q,
      source_bank: 'hoc_io_vn',
      bank_question_id: hocId,
      is_dynamic: isDynamicFlag,
    };

    if (isDynamicFlag && hasUpstreamTokens && upstreamQuestion.trim()) {
      let correctOpt = upstreamTemplate.correct_option.trim();
      const hasExpr = hasDynamicTemplateTokens({ correct_option: correctOpt });
      if (!hasExpr) {
        if (q.type === 'msq') {
          correctOpt = normalizeMsqCorrectOption(correctOpt);
        } else if (q.type === 'mcq') {
          correctOpt = correctOpt.toUpperCase().slice(0, 1) || 'A';
        }
      }

      next = {
        ...next,
        question: upstreamQuestion,
        ...(q.type === 'mcq' || q.type === 'msq'
          ? {
              option_a: upstreamTemplate.option_a,
              option_b: upstreamTemplate.option_b,
              option_c: upstreamTemplate.option_c,
              option_d: upstreamTemplate.option_d,
            }
          : {}),
        correct_option: correctOpt,
        explanation: upstreamTemplate.explanation,
      };
    }

    if (
      next.source_bank !== q.source_bank ||
      next.bank_question_id !== q.bank_question_id ||
      next.is_dynamic !== q.is_dynamic ||
      next.question !== q.question ||
      next.correct_option !== q.correct_option
    ) {
      changed = true;
    }

    return next;
  });

  return { questions: hydrated, changed };
}
