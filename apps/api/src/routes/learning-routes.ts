import type {
  LearningEventKind,
  LearningProgressGradeSummary,
  LearningProgressResponse,
  LearningProgressSummary,
  LearningProgressSyncResponse,
  LearningSyncPage,
  LearningStreakSummary,
  SyncedLearningEvent,
} from '@toan1/shared';
import { readJsonBodyWithLimit } from '../middleware/body-limit.js';
import { getClientRateKey } from '../middleware/rate-limit.js';
import type {
  LearningEventInsert,
  LearningEventRow,
  LearningStreakRow,
} from '../repositories/types.js';
import {
  LARGE_JSON_BODY_BYTES,
  authenticateRequest,
  jsonResponse,
  type RouterContext,
} from './helpers.js';

const EVENT_ID_RE = /^[a-zA-Z0-9._:-]+$/;
const VALID_KINDS = new Set<LearningEventKind>(['read', 'practice', 'check']);
const MAX_SYNC_EVENTS = 500;
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toVietnamDateKey(isoTimestamp: string): string | null {
  const ms = Date.parse(isoTimestamp);
  if (!Number.isFinite(ms)) return null;
  const vn = new Date(ms + VN_OFFSET_MS);
  const year = vn.getUTCFullYear();
  const month = String(vn.getUTCMonth() + 1).padStart(2, '0');
  const day = String(vn.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function dayDiff(dateA: string, dateB: string): number {
  const a = Date.parse(`${dateA}T00:00:00Z`);
  const b = Date.parse(`${dateB}T00:00:00Z`);
  return Math.round((b - a) / DAY_MS);
}

function rowToSyncedEvent(row: LearningEventRow): SyncedLearningEvent {
  let questionIds: string[] | undefined;
  let answers: Record<string, unknown> | undefined;
  try {
    const parsed = JSON.parse(row.payload_json) as unknown;
    if (isPlainObject(parsed)) {
      if (Array.isArray(parsed.questionIds)) {
        questionIds = parsed.questionIds.filter((q): q is string => typeof q === 'string');
      }
      if (isPlainObject(parsed.answers)) {
        answers = parsed.answers;
      }
    }
  } catch {
    // Keep empty optional fields if payload_json cannot be parsed.
  }

  return {
    id: row.id,
    grade: row.grade,
    target: row.target,
    kind: row.kind,
    scorePct: row.score_pct,
    createdAt: row.created_at,
    ...(questionIds !== undefined ? { questionIds } : {}),
    ...(answers !== undefined ? { answers } : {}),
  };
}

function computeProgressSummary(events: readonly SyncedLearningEvent[]): LearningProgressSummary {
  let readCount = 0;
  let practiceCount = 0;
  let checkCount = 0;
  let passedChecks = 0;
  const byGrade: Record<number, LearningProgressGradeSummary> = {};

  for (const ev of events) {
    const bucket = (byGrade[ev.grade] ??= { events: 0, reads: 0, passedChecks: 0 });
    bucket.events += 1;
    if (ev.kind === 'read') {
      readCount += 1;
      bucket.reads += 1;
    } else if (ev.kind === 'practice') {
      practiceCount += 1;
    } else if (ev.kind === 'check') {
      checkCount += 1;
      if ((ev.scorePct ?? 0) >= 80) {
        passedChecks += 1;
        bucket.passedChecks += 1;
      }
    }
  }

  return {
    totalEvents: events.length,
    readCount,
    practiceCount,
    checkCount,
    passedChecks,
    byGrade,
  };
}

function computeStreakAndStars(
  events: readonly SyncedLearningEvent[],
  existing: LearningStreakRow | null,
): { stars: number; currentStreak: number; bestStreak: number; lastActiveDate: string | null } {
  const readTargets = new Set<string>();
  const practiceTargetDays = new Set<string>();
  const passedCheckTargets = new Set<string>();
  const activeDates = new Set<string>();

  for (const ev of events) {
    const vnDate = toVietnamDateKey(ev.createdAt);
    if (vnDate) activeDates.add(vnDate);

    if (ev.kind === 'read') {
      readTargets.add(ev.target);
    } else if (ev.kind === 'practice') {
      if (vnDate) practiceTargetDays.add(`${ev.target}::${vnDate}`);
    } else if (ev.kind === 'check' && (ev.scorePct ?? 0) >= 80) {
      passedCheckTargets.add(ev.target);
    }
  }

  const computedStars =
    readTargets.size * 1 + practiceTargetDays.size * 2 + passedCheckTargets.size * 5;
  const stars = Math.max(existing?.stars ?? 0, computedStars);

  return summarizeDays([...activeDates].sort(), stars, existing);
}

function summarizeDays(sortedDates: string[], stars: number, existing: LearningStreakRow | null) {
  let longestRun = 0;
  let trailingRun = 0;

  for (let i = 0; i < sortedDates.length; i += 1) {
    if (i === 0 || dayDiff(sortedDates[i - 1]!, sortedDates[i]!) !== 1) {
      trailingRun = 1;
    } else {
      trailingRun += 1;
    }
    if (trailingRun > longestRun) longestRun = trailingRun;
  }

  const latestDate = sortedDates.length > 0 ? sortedDates[sortedDates.length - 1]! : null;
  return {
    stars,
    currentStreak: trailingRun,
    bestStreak: Math.max(existing?.best_streak ?? 0, longestRun),
    lastActiveDate: latestDate ?? existing?.last_active_date ?? null,
  };
}

function toStreakSummary(row: LearningStreakRow | null): LearningStreakSummary {
  if (!row) {
    return {
      stars: 0,
      currentStreak: 0,
      bestStreak: 0,
      lastActiveDate: null,
      updatedAt: new Date(0).toISOString(),
    };
  }
  return {
    stars: row.stars,
    currentStreak: row.current_streak,
    bestStreak: row.best_streak,
    lastActiveDate: row.last_active_date,
    updatedAt: row.updated_at,
  };
}

function validateSyncBody(
  body: unknown,
  userId: string,
): { ok: true; items: LearningEventInsert[] } | { ok: false; details: string[] } {
  if (!isPlainObject(body) || !Array.isArray(body.events)) {
    return { ok: false, details: ['events must be an array.'] };
  }
  if (body.events.length > MAX_SYNC_EVENTS) {
    return {
      ok: false,
      details: [`events cannot exceed ${MAX_SYNC_EVENTS} items per sync request.`],
    };
  }

  const details: string[] = [];
  const items: LearningEventInsert[] = [];

  for (let i = 0; i < body.events.length; i += 1) {
    const raw = body.events[i];
    const prefix = `events[${i}]`;
    if (!isPlainObject(raw)) {
      details.push(`${prefix} must be an object.`);
      continue;
    }

    const id = typeof raw.id === 'string' ? raw.id.trim() : '';
    if (!id || id.length > 128 || !EVENT_ID_RE.test(id)) {
      details.push(`${prefix}.id must be 1-128 characters matching [a-zA-Z0-9._:-].`);
    }

    const grade = raw.grade;
    if (typeof grade !== 'number' || !Number.isInteger(grade) || grade < 1 || grade > 12) {
      details.push(`${prefix}.grade must be an integer between 1 and 12.`);
    }

    const target = typeof raw.target === 'string' ? raw.target.trim() : '';
    if (!target || target.length > 160) {
      details.push(`${prefix}.target must be a non-empty string (<= 160 chars).`);
    }

    const kind = raw.kind as LearningEventKind;
    if (typeof kind !== 'string' || !VALID_KINDS.has(kind)) {
      details.push(`${prefix}.kind must be one of read, practice, check.`);
    }

    const createdAtRaw = typeof raw.createdAt === 'string' ? raw.createdAt.trim() : '';
    const parsedTime = Date.parse(createdAtRaw);
    if (!createdAtRaw || !Number.isFinite(parsedTime)) {
      details.push(`${prefix}.createdAt must be a valid ISO timestamp.`);
    }

    let scorePct: number | null = null;
    if (raw.scorePct !== undefined && raw.scorePct !== null) {
      if (
        typeof raw.scorePct !== 'number' ||
        !Number.isInteger(raw.scorePct) ||
        raw.scorePct < 0 ||
        raw.scorePct > 100
      ) {
        details.push(`${prefix}.scorePct must be null or an integer between 0 and 100.`);
      } else {
        scorePct = raw.scorePct;
      }
    }

    let questionIds: string[] | undefined;
    if (raw.questionIds !== undefined) {
      if (!Array.isArray(raw.questionIds) || raw.questionIds.length > 100) {
        details.push(`${prefix}.questionIds must be an array of at most 100 strings.`);
      } else {
        const cleaned: string[] = [];
        const seen = new Set<string>();
        let invalidQuestionId = false;
        for (const qId of raw.questionIds) {
          if (typeof qId !== 'string' || !qId.trim()) {
            invalidQuestionId = true;
            break;
          }
          if (seen.has(qId)) {
            details.push(`${prefix}.questionIds cannot contain duplicates.`);
            invalidQuestionId = true;
            break;
          }
          seen.add(qId);
          cleaned.push(qId);
        }
        if (invalidQuestionId && !details.some((d) => d.startsWith(`${prefix}.questionIds`))) {
          details.push(`${prefix}.questionIds must contain non-empty strings.`);
        } else if (!invalidQuestionId) {
          questionIds = cleaned;
        }
      }
    }

    let answers: Record<string, unknown> | undefined;
    if (raw.answers !== undefined) {
      if (!isPlainObject(raw.answers)) {
        details.push(`${prefix}.answers must be a plain object.`);
      } else {
        answers = raw.answers;
      }
    }

    if (details.length === 0) {
      const payload: Record<string, unknown> = {};
      if (questionIds !== undefined) payload.questionIds = questionIds;
      if (answers !== undefined) payload.answers = answers;

      items.push({
        id,
        userId,
        grade: grade as number,
        target,
        kind,
        scorePct,
        payloadJson: JSON.stringify(payload),
        createdAt: new Date(parsedTime).toISOString(),
      });
    }
  }

  return details.length > 0 ? { ok: false, details } : { ok: true, items };
}

export async function handleLearningRoutes(
  request: Request,
  path: string,
  url: URL,
  deps: RouterContext,
): Promise<Response | null> {
  if (request.method === 'GET' && path === '/api/v1/learning/progress') {
    const auth = await authenticateRequest(request, deps.repo);
    if (!auth) {
      return jsonResponse({ error: 'Yêu cầu đăng nhập để xem tiến độ đám mây.' }, 401);
    }

    const gradeParam = url.searchParams.get('grade');
    let gradeFilter: number | undefined;
    if (gradeParam !== null && gradeParam !== '') {
      const parsed = Number(gradeParam);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 12) {
        return jsonResponse({ error: 'Tham số grade phải là số nguyên từ 1 đến 12.' }, 400);
      }
      gradeFilter = parsed;
    }

    const [allRows, streakRow] = await Promise.all([
      deps.repo.listLearningEvents(auth.user.id),
      deps.repo.getLearningStreak(auth.user.id),
    ]);
    const allEvents = allRows.map(rowToSyncedEvent);
    const filteredEvents =
      gradeFilter !== undefined ? allEvents.filter((ev) => ev.grade === gradeFilter) : allEvents;

    const payload: LearningProgressResponse = {
      events: filteredEvents,
      streak: toStreakSummary(streakRow),
      summary: computeProgressSummary(allEvents),
    };
    return jsonResponse(payload, 200);
  }

  if (request.method === 'POST' && path === '/api/v1/learning/progress/sync') {
    const auth = await authenticateRequest(request, deps.repo);
    if (!auth) {
      return jsonResponse({ error: 'Yêu cầu đăng nhập để đồng bộ tiến độ.' }, 401);
    }

    const rate = deps.rateLimiter.check(getClientRateKey(request, 'learning-sync'), 60, 60_000);
    if (!rate.allowed) {
      return jsonResponse({ error: 'Rate limit exceeded. Please try again later.' }, 429, {
        'retry-after': String(rate.retryAfterSeconds),
      });
    }

    const parsedBody = await readJsonBodyWithLimit(request, LARGE_JSON_BODY_BYTES);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }

    const body = parsedBody.data;
    if (isPlainObject(body) && body.ownerId !== undefined && body.ownerId !== auth.user.id) {
      return jsonResponse({ error: 'Tài khoản đã thay đổi. Vui lòng tải lại trang.' }, 409);
    }
    const validation = validateSyncBody(parsedBody.data, auth.user.id);
    if (!validation.ok) {
      return jsonResponse({ error: 'Validation failed', details: validation.details }, 400);
    }

    const paged = isPlainObject(body) && 'cursor' in body;
    const cursor = paged ? body.cursor : null;
    if (
      cursor !== null &&
      (typeof cursor !== 'string' || !EVENT_ID_RE.test(cursor) || cursor.length > 128)
    ) {
      return jsonResponse({ error: 'Invalid cursor' }, 400);
    }
    const { inserted } = await deps.repo.upsertLearningEvents(validation.items);
    if (paged) {
      const userId = auth.user.id;
      const limit = 100;
      const [rows, previous] = await Promise.all([
        deps.repo.listLearningPage(userId, cursor, limit + 1),
        deps.repo.getLearningStreak(userId),
      ]);
      let streak = previous;
      // A retry can follow a completed insert but a failed streak update.
      if (validation.items.length || (!previous && rows.length)) {
        const activity = await deps.repo.learningActivity(userId);
        const computed = summarizeDays(
          activity.dates,
          Math.max(previous?.stars ?? 0, activity.stars),
          previous,
        );
        streak = await deps.repo.upsertLearningStreak({
          userId,
          ...computed,
          updatedAt: new Date().toISOString(),
        });
      }
      const events = rows.slice(0, limit).map(rowToSyncedEvent);
      const payload: LearningSyncPage = {
        syncedCount: inserted,
        events,
        hasMore: rows.length > limit,
        cursor: events.at(-1)?.id ?? cursor,
        streak: toStreakSummary(streak),
      };
      return jsonResponse(payload, 200);
    }
    const [allRows, existingStreak] = await Promise.all([
      deps.repo.listLearningEvents(auth.user.id),
      deps.repo.getLearningStreak(auth.user.id),
    ]);

    const allEvents = allRows.map(rowToSyncedEvent);
    const computed = computeStreakAndStars(allEvents, existingStreak);
    const savedStreak = await deps.repo.upsertLearningStreak({
      userId: auth.user.id,
      stars: computed.stars,
      currentStreak: computed.currentStreak,
      bestStreak: computed.bestStreak,
      lastActiveDate: computed.lastActiveDate,
      updatedAt: new Date().toISOString(),
    });

    const payload: LearningProgressSyncResponse = {
      syncedCount: inserted,
      totalEvents: allEvents.length,
      events: allEvents,
      streak: toStreakSummary(savedStreak),
      summary: computeProgressSummary(allEvents),
    };
    return jsonResponse(payload, 200);
  }

  return null;
}
