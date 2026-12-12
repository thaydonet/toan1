import { InMemoryRateLimiter, type RateLimiter } from './middleware/rate-limit.js';
import { createD1Repository } from './repositories/d1-repository.js';
import { createMemoryRepository } from './repositories/memory-repository.js';
import type { Toan1Repository } from './repositories/types.js';
import { routeRequest } from './routes/router.js';
import { createResendEmailSender, type EmailSender } from './services/email-service.js';

export interface Env {
  APP_ENV?: string;
  ALLOWED_ORIGIN?: string;
  ADMIN_EMAILS?: string;
  AI_API_KEY?: string;
  AI_MODEL?: string;
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
  PUBLIC_SITE_URL?: string;
  QUIZBANK_API_URL?: string;
  DB?: D1Database;
}

export interface ApiHandlerOptions {
  repo?: Toan1Repository;
  rateLimiter?: RateLimiter;
  emailSender?: EmailSender;
  fetchFn?: typeof fetch;
}

const defaultRateLimiter = new InMemoryRateLimiter();

export function createApiHandler(options: ApiHandlerOptions = {}) {
  return async (request: Request, env: Env = {}): Promise<Response> => {
    const repo = options.repo ?? (env.DB ? createD1Repository(env.DB) : createMemoryRepository());
    const rateLimiter = options.rateLimiter ?? defaultRateLimiter;
    const emailSender =
      options.emailSender ??
      (env.RESEND_API_KEY
        ? createResendEmailSender(
            env.RESEND_API_KEY,
            env.EMAIL_FROM || 'TOAN1.COM <no-reply@toan1.com>',
          )
        : undefined);

    return routeRequest(request, {
      repo,
      rateLimiter,
      allowedOrigin: env.ALLOWED_ORIGIN,
      adminEmails: env.ADMIN_EMAILS,
      aiApiKey: env.AI_API_KEY,
      aiModel: env.AI_MODEL,
      publicSiteUrl: env.PUBLIC_SITE_URL,
      emailSender,
      quizBankApiUrl: env.QUIZBANK_API_URL,
      fetchFn: options.fetchFn,
    });
  };
}

const workerHandler = createApiHandler();

const worker = {
  fetch(request: Request, env: Env): Promise<Response> {
    return workerHandler(request, env);
  },
};

export default worker;
