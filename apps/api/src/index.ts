import { InMemoryRateLimiter, type RateLimiter } from './middleware/rate-limit.js';
import { createD1Repository } from './repositories/d1-repository.js';
import { createMemoryRepository } from './repositories/memory-repository.js';
import type { Toan1Repository } from './repositories/types.js';
import { routeRequest } from './routes/router.js';

export interface Env {
  APP_ENV?: string;
  ALLOWED_ORIGIN?: string;
  ADMIN_EMAILS?: string;
  AI_API_KEY?: string;
  AI_MODEL?: string;
  DB?: D1Database;
}

export interface ApiHandlerOptions {
  repo?: Toan1Repository;
  rateLimiter?: RateLimiter;
}

const defaultRateLimiter = new InMemoryRateLimiter();

export function createApiHandler(options: ApiHandlerOptions = {}) {
  return async (request: Request, env: Env = {}): Promise<Response> => {
    const repo = options.repo ?? (env.DB ? createD1Repository(env.DB) : createMemoryRepository());
    const rateLimiter = options.rateLimiter ?? defaultRateLimiter;

    return routeRequest(request, {
      repo,
      rateLimiter,
      allowedOrigin: env.ALLOWED_ORIGIN,
      adminEmails: env.ADMIN_EMAILS,
      aiApiKey: env.AI_API_KEY,
      aiModel: env.AI_MODEL,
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
