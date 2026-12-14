import type { ExamConfig, PublicExamSummary, UserRole } from '@toan1/shared';
import type { RateLimiter } from '../middleware/rate-limit.js';
import type { ExamSummaryRow, Toan1Repository, UserRow } from '../repositories/types.js';
import { extractBearerToken, sha256Hex } from '../services/auth-service.js';
import type { EmailSender } from '../services/email-service.js';

export const LARGE_JSON_BODY_BYTES = 2 * 1024 * 1024;

export interface RouterContext {
  repo: Toan1Repository;
  rateLimiter: RateLimiter;
  allowedOrigin?: string;
  apiVersion?: string;
  adminEmails?: string;
  aiApiKey?: string;
  aiModel?: string;
  publicSiteUrl?: string;
  emailSender?: EmailSender;
  quizBankApiUrl?: string;
  fetchFn?: typeof fetch;
}

export function jsonResponse(
  body: unknown,
  status = 200,
  extraHeaders?: Record<string, string>,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      ...extraHeaders,
    },
  });
}

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function authenticateRequest(
  request: Request,
  repo: Toan1Repository,
): Promise<{ user: UserRow; tokenHash: string } | null> {
  const token = extractBearerToken(request);
  if (!token) return null;
  const tokenHash = await sha256Hex(token);
  const session = await repo.getSessionWithUserByTokenHash(tokenHash);
  if (!session) return null;

  if (Date.parse(session.expiresAt) <= Date.now()) {
    await repo.deleteSessionByTokenHash(tokenHash);
    return null;
  }
  if (session.user.is_active !== 1) {
    return null;
  }
  return { user: session.user, tokenHash };
}

export function hasRole(user: UserRow, allowed: readonly UserRole[]): boolean {
  return allowed.includes(user.role);
}

export function parseExamConfigJson(raw?: string | null): ExamConfig {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as ExamConfig;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function resolveSiteOrigin(ctx: RouterContext): string {
  const configured = ctx.publicSiteUrl?.trim();
  if (configured) return configured.replace(/\/+$/, '');
  return 'https://toan1.com';
}

export function canRevealCorrectAnswers(
  showCorrectAnswers: number,
  showResultsMode: string,
  closeAt: string | null | undefined,
): boolean {
  if (showResultsMode === 'never' || showCorrectAnswers !== 1) return false;
  if (showResultsMode === 'after_deadline' && closeAt) {
    const closeMs = Date.parse(closeAt);
    if (Number.isFinite(closeMs) && Date.now() < closeMs) {
      return false;
    }
  }
  return true;
}

export function toPublicExamSummary(row: ExamSummaryRow): PublicExamSummary {
  const examConfig = parseExamConfigJson(row.exam_config_json);
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description || undefined,
    grade: row.grade,
    subject: row.subject,
    sourceType: row.source_type,
    questionCount: row.question_count,
    mcqCount: row.mcq_count,
    msqCount: row.msq_count,
    saCount: row.sa_count,
    tlCount: row.tl_count,
    timeLimitMinutes: row.time_limit_minutes,
    maxAttempts: row.max_attempts,
    shuffleQuestions: row.shuffle_questions === 1,
    shuffleOptions: row.shuffle_options === 1,
    showResultsMode: row.show_results_mode,
    showCorrectAnswers: row.show_correct_answers === 1,
    isOfficialExam: row.is_official_exam !== 0,
    openAt: row.open_at ?? null,
    closeAt: row.close_at ?? null,
    ...(Object.keys(examConfig).length > 0 ? { examConfig } : {}),
    hasPassword: Boolean(row.password_hash),
    status: row.status,
    isPublic: row.is_public === 1,
    createdBy: row.created_by,
    createdByName: row.created_by_name,
    viewCount: row.view_count,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
