import { createHealthPayload } from '@toan1/shared';
import { readJsonBodyWithLimit } from '../middleware/body-limit.js';
import { handleCorsPreflight, withSecurityHeaders } from '../middleware/cors.js';
import { getClientRateKey } from '../middleware/rate-limit.js';
import { gradeChallengeAttempt, toPublicChallenge } from '../services/challenge-service.js';
import {
  isValidExperienceTypeFilter,
  validateAttemptPayload,
  validateFeedbackPayload,
  validateProjectPayload,
} from '../validators/schemas.js';
import { handleAdminRoutes } from './admin-routes.js';
import { handleArenaRoutes } from './arena-routes.js';
import { handleAuthRoutes } from './auth-routes.js';
import { handleCommunityRoutes } from './community-routes.js';
import { handleDiscoveryRoutes } from './discovery-routes.js';
import { handleExamRoutes } from './exam-routes.js';
import { handleLearningRoutes } from './learning-routes.js';
import { handleQuizBankRoutes } from './quizbank-routes.js';
import { handleRssRoutes } from './rss-routes.js';
import { handleSolveRoutes } from './solve-routes.js';
import { createId, jsonResponse, type RouterContext } from './helpers.js';

export type RouterDependencies = RouterContext;

export async function routeRequest(request: Request, deps: RouterDependencies): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return handleCorsPreflight(request, deps.allowedOrigin);
  }

  const respond = (res: Response): Response =>
    withSecurityHeaders(res, request, deps.allowedOrigin);

  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;

  try {
    const authRes = await handleAuthRoutes(request, path, deps);
    if (authRes) return respond(authRes);

    const discoveryRes = await handleDiscoveryRoutes(request, path, url, deps);
    if (discoveryRes) return respond(discoveryRes);

    const examRes = await handleExamRoutes(request, path, url, deps);
    if (examRes) return respond(examRes);

    const adminRes = await handleAdminRoutes(request, path, url, deps);
    if (adminRes) return respond(adminRes);

    const quizBankRes = await handleQuizBankRoutes(request, path, url, deps);
    if (quizBankRes) return respond(quizBankRes);

    const learningRes = await handleLearningRoutes(request, path, url, deps);
    if (learningRes) return respond(learningRes);

    const arenaRes = await handleArenaRoutes(request, path, url, deps);
    if (arenaRes) return respond(arenaRes);

    const communityRes = await handleCommunityRoutes(request, path, url, deps);
    if (communityRes) return respond(communityRes);

    const solveRes = await handleSolveRoutes(request, path, deps);
    if (solveRes) return respond(solveRes);

    const rssRes = await handleRssRoutes(request, path, url, deps);
    if (rssRes) return respond(rssRes);

    if (method === 'GET' && path === '/api/v1/health') {
      return respond(
        jsonResponse(createHealthPayload('toan1-api', deps.apiVersion ?? '0.1.0'), 200),
      );
    }

    if (method === 'GET' && path === '/api/v1/experiences') {
      const rawType = url.searchParams.get('type');
      if (rawType !== null && !isValidExperienceTypeFilter(rawType)) {
        return respond(jsonResponse({ error: 'Invalid experience type filter.' }, 400));
      }
      const items = await deps.repo.listPublishedExperiences(rawType ?? undefined);
      return respond(jsonResponse({ items }, 200));
    }

    if (method === 'GET' && path === '/api/v1/challenges/today') {
      const challenge = await deps.repo.getTodayChallenge();
      if (!challenge) {
        return respond(jsonResponse({ error: 'No active challenge found.' }, 404));
      }
      return respond(jsonResponse({ challenge: toPublicChallenge(challenge) }, 200));
    }

    const attemptMatch = /^\/api\/v1\/challenges\/([a-zA-Z0-9_-]{1,64})\/attempts$/.exec(path);
    if (method === 'POST' && attemptMatch) {
      const rate = deps.rateLimiter.check(getClientRateKey(request, 'attempts'), 30, 60_000);
      if (!rate.allowed) {
        return respond(
          jsonResponse({ error: 'Rate limit exceeded. Please try again later.' }, 429, {
            'retry-after': String(rate.retryAfterSeconds),
          }),
        );
      }

      const parsedBody = await readJsonBodyWithLimit(request);
      if (!parsedBody.ok) {
        return respond(jsonResponse({ error: parsedBody.error }, parsedBody.status));
      }

      const validation = validateAttemptPayload(parsedBody.data);
      if (!validation.ok) {
        return respond(
          jsonResponse({ error: 'Validation failed', details: validation.errors }, 400),
        );
      }

      const challengeId = attemptMatch[1]!;
      const challenge = await deps.repo.getChallengeById(challengeId);
      if (!challenge) {
        return respond(jsonResponse({ error: 'Challenge not found.' }, 404));
      }

      const graded = gradeChallengeAttempt(challenge, validation.data.selectedIndex);
      if (!graded) {
        return respond(jsonResponse({ error: 'Selected option index is out of bounds.' }, 400));
      }

      const attemptId = createId();
      await deps.repo.insertAttempt({
        id: attemptId,
        challengeId: challenge.id,
        anonymousSessionId: validation.data.anonymousSessionId ?? null,
        answerJson: JSON.stringify({ selectedIndex: validation.data.selectedIndex }),
        isCorrect: graded.isCorrect ? 1 : 0,
        score: graded.score,
        durationMs: validation.data.durationMs ?? null,
      });

      return respond(
        jsonResponse(
          {
            attemptId,
            challengeId: challenge.id,
            isCorrect: graded.isCorrect,
            score: graded.score,
            explanation: graded.explanation,
          },
          201,
        ),
      );
    }

    if (method === 'POST' && path === '/api/v1/projects') {
      const rate = deps.rateLimiter.check(getClientRateKey(request, 'projects'), 20, 60_000);
      if (!rate.allowed) {
        return respond(
          jsonResponse({ error: 'Rate limit exceeded. Please try again later.' }, 429, {
            'retry-after': String(rate.retryAfterSeconds),
          }),
        );
      }

      const parsedBody = await readJsonBodyWithLimit(request);
      if (!parsedBody.ok) {
        return respond(jsonResponse({ error: parsedBody.error }, parsedBody.status));
      }

      const validation = validateProjectPayload(parsedBody.data);
      if (!validation.ok) {
        return respond(
          jsonResponse({ error: 'Validation failed', details: validation.errors }, 400),
        );
      }

      const id = createId();
      const created = await deps.repo.insertProject({
        id,
        anonymousSessionId: validation.data.anonymousSessionId ?? null,
        slug: null,
        title: validation.data.title,
        projectType: validation.data.projectType,
        configJson: JSON.stringify(validation.data.config),
        visibility: validation.data.visibility,
        schemaVersion: validation.data.schemaVersion,
      });

      return respond(
        jsonResponse(
          {
            project: {
              id: created.id,
              title: created.title,
              projectType: created.project_type,
              visibility: created.visibility,
              schemaVersion: created.schema_version,
              createdAt: created.created_at,
            },
          },
          201,
        ),
      );
    }

    const projectGetMatch = /^\/api\/v1\/projects\/([a-zA-Z0-9_-]{1,64})$/.exec(path);
    if (method === 'GET' && projectGetMatch) {
      const project = await deps.repo.getShareableProjectById(projectGetMatch[1]!);
      if (!project) {
        return respond(jsonResponse({ error: 'Project not found.' }, 404));
      }
      return respond(
        jsonResponse(
          {
            project: {
              id: project.id,
              title: project.title,
              projectType: project.project_type,
              config: JSON.parse(project.config_json) as unknown,
              visibility: project.visibility,
              schemaVersion: project.schema_version,
              createdAt: project.created_at,
            },
          },
          200,
        ),
      );
    }

    if (method === 'POST' && path === '/api/v1/feedback') {
      const rate = deps.rateLimiter.check(getClientRateKey(request, 'feedback'), 10, 60_000);
      if (!rate.allowed) {
        return respond(
          jsonResponse({ error: 'Rate limit exceeded. Please try again later.' }, 429, {
            'retry-after': String(rate.retryAfterSeconds),
          }),
        );
      }

      const parsedBody = await readJsonBodyWithLimit(request);
      if (!parsedBody.ok) {
        return respond(jsonResponse({ error: parsedBody.error }, parsedBody.status));
      }

      const validation = validateFeedbackPayload(parsedBody.data);
      if (!validation.ok) {
        return respond(
          jsonResponse({ error: 'Validation failed', details: validation.errors }, 400),
        );
      }

      if (validation.data.experienceId) {
        const exists = await deps.repo.experienceExists(validation.data.experienceId);
        if (!exists) {
          return respond(jsonResponse({ error: 'Referenced experienceId does not exist.' }, 400));
        }
      }

      const feedbackId = createId();
      await deps.repo.insertFeedback({
        id: feedbackId,
        experienceId: validation.data.experienceId ?? null,
        category: validation.data.category,
        message: validation.data.message,
        contact: validation.data.contact ?? null,
      });

      return respond(jsonResponse({ feedbackId, received: true }, 201));
    }

    return respond(jsonResponse({ error: 'Not Found', path }, 404));
  } catch (err) {
    console.error('[toan1-api] unhandled error:', err);
    return respond(jsonResponse({ error: 'Lỗi máy chủ D1. Vui lòng thử lại sau.' }, 500));
  }
}
