import { createRankedQuestions, publicResult } from '../services/ranked-arena.js';
import type { ExamQuestion } from '@toan1/shared';
import { readJsonBodyWithLimit } from '../middleware/body-limit.js';
import { getClientRateKey } from '../middleware/rate-limit.js';
import type { ArenaRoomRow } from '../repositories/types.js';
import {
  LARGE_JSON_BODY_BYTES,
  authenticateRequest,
  createId,
  hasRole,
  jsonResponse,
  type RouterContext,
} from './helpers.js';

interface RoomQuestionItem {
  id: string;
  prompt: string;
  options: string[];
  answerIndex: number;
  explanation?: string;
}

const VALID_GRADES = new Set(Array.from({ length: 12 }, (_, i) => `lop-${i + 1}`));
const VALID_FORMATS = new Set([
  'millionaire',
  'golden-bell',
  'speed60',
  'olympia',
  'classroom',
  'exam10',
]);
const PIN_RE = /^\d{6}$/;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeRoomQuestions(raw: unknown): RoomQuestionItem[] {
  if (!Array.isArray(raw)) return [];
  const out: RoomQuestionItem[] = [];
  for (let i = 0; i < raw.length && out.length < 50; i += 1) {
    const item = raw[i];
    if (!isPlainObject(item)) continue;
    const prompt = typeof item.prompt === 'string' ? item.prompt.trim() : '';
    const opts = Array.isArray(item.options)
      ? item.options.map((o) => String(o ?? '').trim()).filter(Boolean)
      : [];
    const answerIndex =
      typeof item.answerIndex === 'number' && Number.isInteger(item.answerIndex)
        ? item.answerIndex
        : 0;
    if (!prompt || opts.length < 2 || answerIndex < 0 || answerIndex >= opts.length) {
      continue;
    }
    out.push({
      id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `rq-${i + 1}`,
      prompt,
      options: opts.slice(0, 4),
      answerIndex,
      ...(typeof item.explanation === 'string' && item.explanation.trim()
        ? { explanation: item.explanation.trim() }
        : {}),
    });
  }
  return out;
}

function examQuestionsToRoomQuestions(rawJson: string): RoomQuestionItem[] {
  try {
    const parsed = JSON.parse(rawJson) as ExamQuestion[];
    if (!Array.isArray(parsed)) return [];
    const letters = ['A', 'B', 'C', 'D'] as const;
    const out: RoomQuestionItem[] = [];
    for (const q of parsed) {
      if (q.type !== 'mcq') continue;
      const options = [q.option_a ?? '', q.option_b ?? '', q.option_c ?? '', q.option_d ?? ''].map(
        (s) => s.trim(),
      );
      if (options.some((s) => !s)) continue;
      const correctLetter = (q.correct_option ?? 'A').trim().toUpperCase();
      const idx = letters.indexOf(correctLetter as (typeof letters)[number]);
      out.push({
        id: q.id,
        prompt: q.question,
        options,
        answerIndex: idx >= 0 ? idx : 0,
        ...(q.explanation ? { explanation: q.explanation } : {}),
      });
    }
    return out;
  } catch {
    return [];
  }
}

function parseQuestionsJson(room: ArenaRoomRow): RoomQuestionItem[] {
  try {
    const parsed = JSON.parse(room.questions_json) as unknown;
    return Array.isArray(parsed) ? (parsed as RoomQuestionItem[]) : [];
  } catch {
    return [];
  }
}

function isRoomExpired(room: ArenaRoomRow): boolean {
  const expMs = Date.parse(room.expires_at);
  return Number.isFinite(expMs) && Date.now() >= expMs;
}

async function generateUniquePin(repo: RouterContext['repo']): Promise<string> {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const num = Math.floor(100_000 + Math.random() * 900_000);
    const pin = String(num);
    const existing = await repo.getArenaRoomByPin(pin);
    if (!existing) return pin;
  }
  return String(Math.floor(100_000 + (Date.now() % 900_000)));
}

export async function handleArenaRoutes(
  request: Request,
  path: string,
  url: URL,
  ctx: RouterContext,
): Promise<Response | null> {
  const method = request.method;

  const starting = path === '/api/v1/arena/sessions';
  if (method === 'POST' && (starting || path === '/api/v1/arena/runs')) {
    const rate = ctx.rateLimiter.check(
      getClientRateKey(request, starting ? 'arena-start' : 'arena-runs'),
      30,
      60_000,
    );
    if (!rate.allowed) return jsonResponse({ error: 'Vui lòng thử lại sau.' }, 429);
    const parsed = await readJsonBodyWithLimit(request);
    if (!parsed.ok) return jsonResponse({ error: parsed.error }, parsed.status);
    const body = parsed.data;
    if (!isPlainObject(body)) return jsonResponse({ error: 'Dữ liệu không hợp lệ.' }, 400);
    const auth = await authenticateRequest(request, ctx.repo);
    const userId = auth?.user.id ?? null;
    const now = Date.now();
    if (starting) {
      const grade = body.grade;
      if (typeof grade !== 'string' || !VALID_GRADES.has(grade))
        return jsonResponse({ error: 'Lớp không hợp lệ.' }, 400);
      const questions = createRankedQuestions(Number(grade.slice(4)));
      const sessionId = crypto.randomUUID();
      const durationMs = 300_000;
      const expiresAt = now + durationMs;
      await ctx.repo.startArenaSession({
        id: sessionId,
        user_id: userId,
        grade,
        started_ms: now,
        expires_ms: expiresAt,
        answers_json: JSON.stringify(questions.map((q) => q.answer)),
      });
      return jsonResponse(
        {
          sessionId,
          expiresAt,
          durationMs,
          questions: questions.map(({ prompt, options }) => ({ prompt, options })),
        },
        201,
      );
    }
    const { sessionId, answers } = body;
    if (
      typeof sessionId !== 'string' ||
      !Array.isArray(answers) ||
      answers.length !== 10 ||
      !answers.every((v) => Number.isInteger(v) && v >= 0 && v < 4) ||
      Object.keys(body).some((k) => !['sessionId', 'answers', 'nickname'].includes(k))
    ) {
      return jsonResponse({ error: 'Chỉ gửi mã lượt thi, biệt danh và 10 lựa chọn.' }, 400);
    }
    const session = await ctx.repo.getArenaSession(sessionId);
    if (!session || session.user_id !== userId || session.expires_ms <= now) {
      return jsonResponse({ error: 'Lượt thi đã kết thúc hoặc không hợp lệ.' }, 409);
    }
    const key: number[] = JSON.parse(session.answers_json);
    let correctCount = 0,
      combo = 0,
      bestCombo = 0;
    for (const [i, answer] of key.entries()) {
      if (answers[i] === answer) {
        correctCount++;
        combo++;
        bestCombo = Math.max(combo, bestCombo);
      } else combo = 0;
    }
    const run = await ctx.repo.insertArenaRun({
      id: session.id,
      userId,
      nickname:
        typeof body.nickname === 'string' && body.nickname.trim()
          ? body.nickname.trim().slice(0, 24)
          : 'Học sinh',
      grade: session.grade,
      format: 'ranked',
      mode: 'don',
      seed: null,
      score: correctCount * 10,
      correctCount,
      totalCount: key.length,
      bestCombo,
      durationSeconds: Math.max(1, Math.ceil((now - session.started_ms) / 1000)),
      createdAt: new Date(now).toISOString(),
    });
    if (!run) return jsonResponse({ error: 'Lượt thi đã được chấm.' }, 409);
    return jsonResponse({ run: publicResult(run) }, 201);
  }

  if (method === 'GET' && path === '/api/v1/arena/leaderboard') {
    const grade = url.searchParams.get('grade') ?? 'lop-1';
    const format = url.searchParams.get('format') ?? 'ranked';
    if (!VALID_GRADES.has(grade) || (format !== 'ranked' && !VALID_FORMATS.has(format)))
      return jsonResponse({ error: 'Bảng điểm không hợp lệ.' }, 400);
    const limit = Number(url.searchParams.get('limit') ?? 20);
    const items = await ctx.repo.listArenaLeaderboard(
      grade,
      format,
      Number.isFinite(limit) ? limit : 20,
    );
    return jsonResponse({ items: items.map(publicResult) }, 200);
  }

  // POST /api/v1/arena/rooms (teacher or admin)
  if (method === 'POST' && path === '/api/v1/arena/rooms') {
    const auth = await authenticateRequest(request, ctx.repo);
    if (!auth) {
      return jsonResponse({ error: 'Vui lòng đăng nhập tài khoản giáo viên.' }, 401);
    }
    if (!hasRole(auth.user, ['teacher', 'admin'])) {
      return jsonResponse(
        { error: 'Chỉ giáo viên hoặc quản trị viên mới được mở phòng thi.' },
        403,
      );
    }

    const parsedBody = await readJsonBodyWithLimit(request, LARGE_JSON_BODY_BYTES);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }
    if (!isPlainObject(parsedBody.data)) {
      return jsonResponse({ error: 'Dữ liệu tạo phòng không hợp lệ.' }, 400);
    }

    const body = parsedBody.data;
    let grade = typeof body.grade === 'string' ? body.grade.trim() : 'lop-1';
    const format =
      typeof body.format === 'string' && VALID_FORMATS.has(body.format.trim())
        ? body.format.trim()
        : 'golden-bell';
    let title =
      typeof body.title === 'string' && body.title.trim()
        ? body.title.trim().slice(0, 120)
        : `Phòng Game Show ${grade.toUpperCase()}`;

    let questions = normalizeRoomQuestions(body.questions);
    const examId = typeof body.examId === 'string' ? body.examId.trim() : '';

    if (questions.length === 0 && examId) {
      const exam = await ctx.repo.getExamBySlugOrId(examId);
      if (!exam) {
        return jsonResponse({ error: 'Không tìm thấy đề thi để phát sóng.' }, 404);
      }
      questions = examQuestionsToRoomQuestions(exam.questions_json);
      if (!body.title) title = exam.title;
      const gMatch = /(\d+)/.exec(exam.grade);
      if (gMatch?.[1]) {
        const gNum = Number(gMatch[1]);
        if (gNum >= 1 && gNum <= 12) grade = `lop-${gNum}`;
      }
    }

    if (!VALID_GRADES.has(grade)) {
      grade = 'lop-1';
    }
    if (questions.length === 0) {
      return jsonResponse({ error: 'Phòng thi cần ít nhất 1 câu hỏi trắc nghiệm hợp lệ.' }, 400);
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 4 * 60 * 60 * 1000).toISOString();
    const pinCode = await generateUniquePin(ctx.repo);

    const room = await ctx.repo.createArenaRoom({
      id: createId(),
      pinCode,
      hostUserId: auth.user.id,
      title,
      grade,
      format,
      questionsJson: JSON.stringify(questions),
      status: 'waiting',
      currentIndex: 0,
      questionStartedAt: null,
      createdAt: now.toISOString(),
      expiresAt,
    });

    return jsonResponse(
      {
        room: {
          id: room.id,
          pinCode: room.pin_code,
          title: room.title,
          grade: room.grade,
          format: room.format,
          status: room.status,
          totalQuestions: questions.length,
          expiresAt: room.expires_at,
        },
      },
      201,
    );
  }

  const roomActionMatch = /^\/api\/v1\/arena\/rooms\/(\d{6})\/(join|state|next|answer)$/.exec(path);
  if (!roomActionMatch) {
    return null;
  }

  const pinCode = roomActionMatch[1]!;
  const action = roomActionMatch[2]!;
  if (!PIN_RE.test(pinCode)) {
    return jsonResponse({ error: 'Mã PIN phải gồm đúng 6 chữ số.' }, 400);
  }

  const room = await ctx.repo.getArenaRoomByPin(pinCode);
  if (!room) {
    return jsonResponse({ error: 'Không tìm thấy phòng Game Show với mã PIN này.' }, 404);
  }
  if (isRoomExpired(room)) {
    return jsonResponse({ error: 'Phòng Game Show đã hết hạn.' }, 410);
  }

  // POST /api/v1/arena/rooms/:pin/join
  if (method === 'POST' && action === 'join') {
    const rate = ctx.rateLimiter.check(getClientRateKey(request, 'arena-join'), 30, 60_000);
    if (!rate.allowed) {
      return jsonResponse({ error: 'Rate limit exceeded. Please try again later.' }, 429, {
        'retry-after': String(rate.retryAfterSeconds),
      });
    }
    if (room.status === 'finished') {
      return jsonResponse({ error: 'Phòng Game Show đã kết thúc.' }, 409);
    }

    const parsedBody = await readJsonBodyWithLimit(request);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }
    const body = isPlainObject(parsedBody.data) ? parsedBody.data : {};
    const nickname = typeof body.nickname === 'string' ? body.nickname.trim().slice(0, 32) : '';
    const avatar =
      typeof body.avatar === 'string' && body.avatar.trim() ? body.avatar.trim().slice(0, 8) : '🌟';

    if (!nickname) {
      return jsonResponse({ error: 'Vui lòng nhập tên hiển thị.' }, 400);
    }

    const player = await ctx.repo.insertArenaRoomPlayer({
      id: createId(),
      roomId: room.id,
      nickname,
      avatar,
      joinedAt: new Date().toISOString(),
    });

    return jsonResponse(
      {
        playerId: player.id,
        room: {
          id: room.id,
          pinCode: room.pin_code,
          title: room.title,
          grade: room.grade,
          format: room.format,
          status: room.status,
          currentIndex: room.current_index,
        },
      },
      201,
    );
  }

  // GET /api/v1/arena/rooms/:pin/state
  if (method === 'GET' && action === 'state') {
    const questions = parseQuestionsJson(room);
    const players = await ctx.repo.listArenaRoomPlayers(room.id);
    const activeQ = questions[room.current_index] ?? null;

    return jsonResponse(
      {
        room: {
          id: room.id,
          pinCode: room.pin_code,
          title: room.title,
          grade: room.grade,
          format: room.format,
          status: room.status,
          currentIndex: room.current_index,
          totalQuestions: questions.length,
          questionStartedAt: room.question_started_at,
          expiresAt: room.expires_at,
        },
        currentQuestion: activeQ
          ? {
              id: activeQ.id,
              prompt: activeQ.prompt,
              options: activeQ.options,
              ...(room.status === 'finished'
                ? { answerIndex: activeQ.answerIndex, explanation: activeQ.explanation }
                : {}),
            }
          : null,
        players: players.map((p) => ({
          id: p.id,
          nickname: p.nickname,
          avatar: p.avatar,
          score: p.score,
          combo: p.combo,
          answeredCurrent: p.last_answered_idx >= room.current_index,
        })),
      },
      200,
    );
  }

  // POST /api/v1/arena/rooms/:pin/next (host or admin)
  if (method === 'POST' && action === 'next') {
    const auth = await authenticateRequest(request, ctx.repo);
    if (!auth) {
      return jsonResponse({ error: 'Vui lòng đăng nhập chủ phòng.' }, 401);
    }
    if (auth.user.id !== room.host_user_id && auth.user.role !== 'admin') {
      return jsonResponse({ error: 'Chỉ chủ phòng mới có quyền chuyển câu hỏi.' }, 403);
    }

    const questions = parseQuestionsJson(room);
    const nowIso = new Date().toISOString();

    if (room.status === 'waiting') {
      const updated = await ctx.repo.updateArenaRoomState(pinCode, {
        status: 'playing',
        currentIndex: 0,
        questionStartedAt: nowIso,
      });
      return jsonResponse({ room: updated }, 200);
    }

    if (room.status === 'playing') {
      const nextIdx = room.current_index + 1;
      if (nextIdx >= questions.length) {
        const updated = await ctx.repo.updateArenaRoomState(pinCode, {
          status: 'finished',
          questionStartedAt: null,
        });
        return jsonResponse({ room: updated }, 200);
      }
      const updated = await ctx.repo.updateArenaRoomState(pinCode, {
        status: 'playing',
        currentIndex: nextIdx,
        questionStartedAt: nowIso,
      });
      return jsonResponse({ room: updated }, 200);
    }

    return jsonResponse({ error: 'Phòng thi đã kết thúc.' }, 409);
  }

  // POST /api/v1/arena/rooms/:pin/answer
  if (method === 'POST' && action === 'answer') {
    const rate = ctx.rateLimiter.check(getClientRateKey(request, 'arena-answer'), 60, 60_000);
    if (!rate.allowed) {
      return jsonResponse({ error: 'Rate limit exceeded. Please try again later.' }, 429, {
        'retry-after': String(rate.retryAfterSeconds),
      });
    }

    if (room.status !== 'playing') {
      return jsonResponse({ error: 'Phòng thi chưa bắt đầu hoặc đã kết thúc.' }, 409);
    }

    const parsedBody = await readJsonBodyWithLimit(request);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }
    if (!isPlainObject(parsedBody.data)) {
      return jsonResponse({ error: 'Dữ liệu trả lời không hợp lệ.' }, 400);
    }

    const playerId =
      typeof parsedBody.data.playerId === 'string' ? parsedBody.data.playerId.trim() : '';
    const optionIndex = Number(parsedBody.data.optionIndex);
    if (!playerId || !Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex > 3) {
      return jsonResponse({ error: 'Thiếu playerId hoặc đáp án không hợp lệ.' }, 400);
    }

    const player = await ctx.repo.getArenaRoomPlayerById(playerId);
    if (!player || player.room_id !== room.id) {
      return jsonResponse({ error: 'Không tìm thấy thí sinh trong phòng.' }, 404);
    }
    if (player.last_answered_idx >= room.current_index) {
      return jsonResponse({ error: 'Bạn đã gửi đáp án cho câu hỏi này rồi.' }, 409);
    }

    const questions = parseQuestionsJson(room);
    const activeQ = questions[room.current_index];
    if (!activeQ) {
      return jsonResponse({ error: 'Không tìm thấy câu hỏi hiện tại.' }, 404);
    }

    const isCorrect = optionIndex === activeQ.answerIndex;
    const elapsedSec = room.question_started_at
      ? Math.max(0, (Date.now() - Date.parse(room.question_started_at)) / 1000)
      : 10;
    const speedBonus = Math.max(0, Math.min(20, Math.round(20 - elapsedSec)));
    const comboBonus = Math.min(20, player.combo * 5);
    const pointsDelta = isCorrect ? 20 + speedBonus + comboBonus : 0;

    const recorded = await ctx.repo.recordArenaPlayerAnswer(
      player.id,
      room.current_index,
      pointsDelta,
      isCorrect,
    );
    if (!recorded.ok || !recorded.player) {
      return jsonResponse({ error: 'Bạn đã gửi đáp án cho câu hỏi này rồi.' }, 409);
    }

    return jsonResponse(
      {
        isCorrect,
        correctIndex: activeQ.answerIndex,
        explanation: activeQ.explanation ?? null,
        pointsDelta,
        player: {
          id: recorded.player.id,
          score: recorded.player.score,
          combo: recorded.player.combo,
          lastAnsweredIdx: recorded.player.last_answered_idx,
        },
      },
      200,
    );
  }

  return null;
}
