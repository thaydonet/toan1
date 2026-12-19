import {
  hasDynamicTemplateTokens,
  normalizeMsqCorrectOption,
  type ExamQuestion,
} from '@toan1/shared';
import type { ExamBankQuestionLink, Toan1Repository } from '../repositories/types.js';

export function extractD1BankQuestionId(
  q: Pick<ExamQuestion, 'id' | 'source_bank' | 'bank_question_id'>,
): number | null {
  if (
    typeof q.bank_question_id === 'number' &&
    Number.isInteger(q.bank_question_id) &&
    q.bank_question_id > 0
  ) {
    return q.bank_question_id;
  }
  if (q.source_bank !== 'd1') return null;
  const match = /^(?:d1_|qb_)?(\d+)$/.exec((q.id || '').trim());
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
  });
  return links;
}

export async function hydrateBankQuestionsIfNeeded(
  questions: readonly ExamQuestion[],
  ctx: { repo: Toan1Repository },
): Promise<{ questions: ExamQuestion[]; changed: boolean }> {
  const idsToFetch = new Set<number>();

  for (const q of questions) {
    const d1Id = extractD1BankQuestionId(q);
    if (!d1Id) continue;
    const needsMetadata =
      q.is_dynamic === undefined || q.bank_question_id === undefined || q.source_bank === undefined;
    const needsRawTemplate = q.is_dynamic === true && !hasDynamicTemplateTokens(q);
    if (needsMetadata || needsRawTemplate) {
      idsToFetch.add(d1Id);
    }
  }

  if (idsToFetch.size === 0) {
    return { questions: [...questions], changed: false };
  }

  const fetchedMap = new Map<
    number,
    Awaited<ReturnType<Toan1Repository['getBankQuestionById']>>
  >();
  await Promise.all(
    Array.from(idsToFetch).map(async (bankId) => {
      const row = await ctx.repo.getBankQuestionById(String(bankId));
      if (row) {
        fetchedMap.set(bankId, row);
      }
    }),
  );

  let changed = false;
  const hydrated = questions.map((q) => {
    const d1Id = extractD1BankQuestionId(q);
    if (!d1Id) return q;

    const raw = fetchedMap.get(d1Id);
    if (!raw) {
      const tokenDyn = hasDynamicTemplateTokens(q);
      if (
        q.bank_question_id === undefined ||
        q.source_bank === undefined ||
        (tokenDyn && q.is_dynamic !== true)
      ) {
        changed = true;
        return {
          ...q,
          source_bank: 'd1' as const,
          bank_question_id: d1Id,
          is_dynamic: q.is_dynamic ?? tokenDyn,
        };
      }
      return q;
    }

    const upstreamTemplate = {
      question: raw.question ?? '',
      option_a: raw.option_a ?? '',
      option_b: raw.option_b ?? '',
      option_c: raw.option_c ?? '',
      option_d: raw.option_d ?? '',
      correct_option: raw.correct_option ?? '',
      explanation: raw.explanation ?? '',
    };

    const hasUpstreamTokens = hasDynamicTemplateTokens(upstreamTemplate);
    const isDynamicFlag = raw.is_dynamic === 1 || hasUpstreamTokens;

    let next: ExamQuestion = {
      ...q,
      source_bank: 'd1',
      bank_question_id: d1Id,
      is_dynamic: isDynamicFlag,
    };

    if (isDynamicFlag && hasUpstreamTokens && upstreamTemplate.question.trim()) {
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
        question: upstreamTemplate.question,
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
