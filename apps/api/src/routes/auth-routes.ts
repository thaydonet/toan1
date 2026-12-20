import type {
  AdminSubmissionSummary,
  StudentSubmissionReviewResponse,
  SubmissionQuestionGrade,
  UserRole,
} from '@toan1/shared';
import { readJsonBodyWithLimit } from '../middleware/body-limit.js';
import { resolveAttemptSnapshot, stripQuestionAnswers } from '../services/exam-grader.js';
import { getClientRateKey } from '../middleware/rate-limit.js';
import {
  generateOpaqueToken,
  hashPassword,
  isBootstrapAdminEmail,
  sessionExpiryIso,
  sha256Hex,
  toPublicUser,
  verifyPassword,
} from '../services/auth-service.js';
import { buildPasswordResetEmail, buildVerificationEmail } from '../services/email-service.js';
import {
  validateAssignmentStatusPayload,
  validateEmailOnlyPayload,
  validateLoginPayload,
  validateRegisterPayload,
  validateResetPasswordPayload,
  validateUpdateMePayload,
  validateVerifyEmailPayload,
} from '../validators/exam-auth-schemas.js';
import {
  authenticateRequest,
  canRevealCorrectAnswers,
  createId,
  jsonResponse,
  resolveSiteOrigin,
  type RouterContext,
} from './helpers.js';

const VERIFY_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
const RESET_TOKEN_TTL_MS = 30 * 60 * 1000;

function parseJsonSafe<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function handleAuthRoutes(
  request: Request,
  path: string,
  ctx: RouterContext,
): Promise<Response | null> {
  const method = request.method;

  if (method === 'POST' && path === '/api/v1/auth/register') {
    const rate = ctx.rateLimiter.check(getClientRateKey(request, 'auth-register'), 15, 60_000);
    if (!rate.allowed) {
      return jsonResponse({ error: 'Quá nhiều yêu cầu đăng ký. Vui lòng thử lại sau.' }, 429, {
        'retry-after': String(rate.retryAfterSeconds),
      });
    }

    const parsedBody = await readJsonBodyWithLimit(request);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }

    const validation = validateRegisterPayload(parsedBody.data);
    if (!validation.ok) {
      return jsonResponse(
        { error: 'Dữ liệu đăng ký không hợp lệ.', details: validation.errors },
        400,
      );
    }

    const existing = await ctx.repo.getUserByEmail(validation.data.email);
    if (existing) {
      return jsonResponse({ error: 'Email này đã được đăng ký.' }, 409);
    }

    const userCount = await ctx.repo.countUsers();
    const isAdminBootstrap =
      userCount === 0 || isBootstrapAdminEmail(validation.data.email, ctx.adminEmails);
    const assignedRole: UserRole = isAdminBootstrap
      ? 'admin'
      : (validation.data.requestedRole ?? 'student');

    const userId = createId();
    const passwordHash = await hashPassword(validation.data.password);
    const requiresEmailVerification = !isAdminBootstrap && Boolean(ctx.emailSender);
    const created = await ctx.repo.insertUser({
      id: userId,
      email: validation.data.email,
      fullName: validation.data.fullName,
      passwordHash,
      role: assignedRole,
      studentClass: validation.data.studentClass,
      studentCode: validation.data.studentCode,
      emailVerified: requiresEmailVerification ? 0 : 1,
    });

    if (requiresEmailVerification && ctx.emailSender) {
      const verifyToken = generateOpaqueToken();
      const verifyTokenHash = await sha256Hex(verifyToken);
      await ctx.repo.insertAuthToken({
        id: createId(),
        userId: created.id,
        tokenHash: verifyTokenHash,
        purpose: 'verify_email',
        expiresAt: new Date(Date.now() + VERIFY_TOKEN_TTL_MS).toISOString(),
      });

      const verifyUrl = `${resolveSiteOrigin(ctx)}/tai-khoan/?mode=verify&token=${encodeURIComponent(verifyToken)}`;
      const msg = buildVerificationEmail({ fullName: created.full_name, verifyUrl });
      const sent = await ctx.emailSender({ to: created.email, ...msg });
      if (!sent.ok) {
        await ctx.repo.deleteUser(created.id);
        return jsonResponse(
          { error: 'Không gửi được email kích hoạt qua Resend. Vui lòng thử lại sau.' },
          502,
        );
      }

      return jsonResponse(
        {
          requiresVerification: true,
          user: toPublicUser(created),
          message: 'Đăng ký thành công! Vui lòng kiểm tra hộp thư email để kích hoạt tài khoản.',
        },
        201,
      );
    }

    const token = generateOpaqueToken();
    const tokenHash = await sha256Hex(token);
    await ctx.repo.insertSession({
      id: createId(),
      userId: created.id,
      tokenHash,
      expiresAt: sessionExpiryIso(),
    });

    return jsonResponse(
      {
        requiresVerification: false,
        token,
        user: toPublicUser(created),
      },
      201,
    );
  }

  if (method === 'POST' && path === '/api/v1/auth/login') {
    const rate = ctx.rateLimiter.check(getClientRateKey(request, 'auth-login'), 25, 60_000);
    if (!rate.allowed) {
      return jsonResponse({ error: 'Quá nhiều lần đăng nhập. Vui lòng thử lại sau.' }, 429, {
        'retry-after': String(rate.retryAfterSeconds),
      });
    }

    const parsedBody = await readJsonBodyWithLimit(request);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }

    const validation = validateLoginPayload(parsedBody.data);
    if (!validation.ok) {
      return jsonResponse(
        { error: 'Email hoặc mật khẩu không hợp lệ.', details: validation.errors },
        400,
      );
    }

    const user = await ctx.repo.getUserByEmail(validation.data.email);
    if (!user) {
      return jsonResponse({ error: 'Email hoặc mật khẩu không đúng.' }, 401);
    }
    if (user.is_active !== 1) {
      return jsonResponse({ error: 'Tài khoản đã bị tạm khóa. Liên hệ quản trị viên.' }, 403);
    }

    const valid = await verifyPassword(validation.data.password, user.password_hash);
    if (!valid) {
      return jsonResponse({ error: 'Email hoặc mật khẩu không đúng.' }, 401);
    }
    if ((user.email_verified ?? 1) !== 1) {
      return jsonResponse(
        {
          error:
            'Tài khoản chưa được kích hoạt qua email. Vui lòng kiểm tra hộp thư hoặc gửi lại email kích hoạt.',
          code: 'EMAIL_NOT_VERIFIED',
        },
        403,
      );
    }

    const token = generateOpaqueToken();
    const tokenHash = await sha256Hex(token);
    await ctx.repo.insertSession({
      id: createId(),
      userId: user.id,
      tokenHash,
      expiresAt: sessionExpiryIso(),
    });

    return jsonResponse({
      token,
      user: toPublicUser(user),
    });
  }

  if (method === 'POST' && path === '/api/v1/auth/verify-email') {
    const rate = ctx.rateLimiter.check(getClientRateKey(request, 'auth-verify'), 20, 60_000);
    if (!rate.allowed) {
      return jsonResponse({ error: 'Quá nhiều yêu cầu xác thực. Vui lòng thử lại sau.' }, 429, {
        'retry-after': String(rate.retryAfterSeconds),
      });
    }

    const parsedBody = await readJsonBodyWithLimit(request);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }

    const validation = validateVerifyEmailPayload(parsedBody.data);
    if (!validation.ok) {
      return jsonResponse(
        { error: 'Liên kết kích hoạt không hợp lệ.', details: validation.errors },
        400,
      );
    }

    const tokenHash = await sha256Hex(validation.data.token);
    const tokenRow = await ctx.repo.getAuthTokenByHash(tokenHash, 'verify_email');
    if (!tokenRow || tokenRow.used_at || Date.parse(tokenRow.expires_at) <= Date.now()) {
      return jsonResponse({ error: 'Liên kết kích hoạt đã hết hạn hoặc đã được sử dụng.' }, 400);
    }

    const user = await ctx.repo.getUserById(tokenRow.user_id);
    if (!user || user.is_active !== 1) {
      return jsonResponse({ error: 'Tài khoản không tồn tại hoặc đã bị khóa.' }, 403);
    }

    await ctx.repo.markAuthTokenUsed(tokenRow.id, new Date().toISOString());
    const updated = await ctx.repo.updateUser(user.id, { emailVerified: 1 });
    if (!updated) {
      return jsonResponse({ error: 'Không thể kích hoạt tài khoản.' }, 404);
    }

    const sessionToken = generateOpaqueToken();
    const sessionHash = await sha256Hex(sessionToken);
    await ctx.repo.insertSession({
      id: createId(),
      userId: updated.id,
      tokenHash: sessionHash,
      expiresAt: sessionExpiryIso(),
    });

    return jsonResponse({
      verified: true,
      token: sessionToken,
      user: toPublicUser(updated),
      message: 'Kích hoạt tài khoản thành công!',
    });
  }

  if (method === 'POST' && path === '/api/v1/auth/resend-verification') {
    const rate = ctx.rateLimiter.check(
      getClientRateKey(request, 'auth-resend-verify'),
      5,
      5 * 60_000,
    );
    if (!rate.allowed) {
      return jsonResponse(
        { error: 'Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau vài phút.' },
        429,
        { 'retry-after': String(rate.retryAfterSeconds) },
      );
    }

    if (!ctx.emailSender) {
      return jsonResponse({ error: 'Hệ thống gửi email (Resend) chưa được cấu hình.' }, 503);
    }

    const parsedBody = await readJsonBodyWithLimit(request);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }

    const validation = validateEmailOnlyPayload(parsedBody.data);
    if (!validation.ok) {
      return jsonResponse({ error: 'Email không hợp lệ.', details: validation.errors }, 400);
    }

    const user = await ctx.repo.getUserByEmail(validation.data.email);
    if (user && user.is_active === 1 && (user.email_verified ?? 1) === 0) {
      await ctx.repo.invalidateAuthTokensForUser(user.id, 'verify_email');
      const verifyToken = generateOpaqueToken();
      const verifyTokenHash = await sha256Hex(verifyToken);
      await ctx.repo.insertAuthToken({
        id: createId(),
        userId: user.id,
        tokenHash: verifyTokenHash,
        purpose: 'verify_email',
        expiresAt: new Date(Date.now() + VERIFY_TOKEN_TTL_MS).toISOString(),
      });
      const verifyUrl = `${resolveSiteOrigin(ctx)}/tai-khoan/?mode=verify&token=${encodeURIComponent(verifyToken)}`;
      const msg = buildVerificationEmail({ fullName: user.full_name, verifyUrl });
      const sent = await ctx.emailSender({ to: user.email, ...msg });
      if (!sent.ok) {
        return jsonResponse(
          { error: 'Không gửi được email qua Resend. Vui lòng thử lại sau.' },
          502,
        );
      }
    }

    return jsonResponse({
      sent: true,
      message:
        'Nếu email này chưa được kích hoạt, hệ thống đã gửi lại liên kết kích hoạt vào hộp thư của bạn.',
    });
  }

  if (method === 'POST' && path === '/api/v1/auth/forgot-password') {
    const rate = ctx.rateLimiter.check(
      getClientRateKey(request, 'auth-forgot-password'),
      5,
      5 * 60_000,
    );
    if (!rate.allowed) {
      return jsonResponse(
        { error: 'Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau vài phút.' },
        429,
        { 'retry-after': String(rate.retryAfterSeconds) },
      );
    }

    if (!ctx.emailSender) {
      return jsonResponse(
        {
          error: 'Hệ thống gửi email (Resend) chưa được cấu hình. Vui lòng liên hệ quản trị viên.',
        },
        503,
      );
    }

    const parsedBody = await readJsonBodyWithLimit(request);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }

    const validation = validateEmailOnlyPayload(parsedBody.data);
    if (!validation.ok) {
      return jsonResponse({ error: 'Email không hợp lệ.', details: validation.errors }, 400);
    }

    const user = await ctx.repo.getUserByEmail(validation.data.email);
    if (user && user.is_active === 1) {
      await ctx.repo.invalidateAuthTokensForUser(user.id, 'reset_password');
      const resetToken = generateOpaqueToken();
      const resetTokenHash = await sha256Hex(resetToken);
      await ctx.repo.insertAuthToken({
        id: createId(),
        userId: user.id,
        tokenHash: resetTokenHash,
        purpose: 'reset_password',
        expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS).toISOString(),
      });
      const resetUrl = `${resolveSiteOrigin(ctx)}/tai-khoan/?mode=reset&token=${encodeURIComponent(resetToken)}`;
      const msg = buildPasswordResetEmail({ fullName: user.full_name, resetUrl });
      const sent = await ctx.emailSender({ to: user.email, ...msg });
      if (!sent.ok) {
        return jsonResponse(
          { error: 'Không gửi được email đặt lại mật khẩu qua Resend. Vui lòng thử lại sau.' },
          502,
        );
      }
    }

    return jsonResponse({
      sent: true,
      message:
        'Nếu email này đã đăng ký trên TOAN1.COM, liên kết đặt lại mật khẩu đã được gửi (hiệu lực 30 phút).',
    });
  }

  if (method === 'POST' && path === '/api/v1/auth/reset-password') {
    const rate = ctx.rateLimiter.check(getClientRateKey(request, 'auth-reset-pw'), 10, 60_000);
    if (!rate.allowed) {
      return jsonResponse({ error: 'Quá nhiều yêu cầu đặt lại mật khẩu. Thử lại sau.' }, 429, {
        'retry-after': String(rate.retryAfterSeconds),
      });
    }

    const parsedBody = await readJsonBodyWithLimit(request);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }

    const validation = validateResetPasswordPayload(parsedBody.data);
    if (!validation.ok) {
      return jsonResponse(
        { error: 'Thông tin đặt lại mật khẩu không hợp lệ.', details: validation.errors },
        400,
      );
    }

    const tokenHash = await sha256Hex(validation.data.token);
    const tokenRow = await ctx.repo.getAuthTokenByHash(tokenHash, 'reset_password');
    if (!tokenRow || tokenRow.used_at || Date.parse(tokenRow.expires_at) <= Date.now()) {
      return jsonResponse(
        { error: 'Liên kết đặt lại mật khẩu đã hết hạn hoặc đã được sử dụng.' },
        400,
      );
    }

    const user = await ctx.repo.getUserById(tokenRow.user_id);
    if (!user || user.is_active !== 1) {
      return jsonResponse({ error: 'Tài khoản không tồn tại hoặc đã bị khóa.' }, 403);
    }

    const newHash = await hashPassword(validation.data.newPassword);
    await ctx.repo.updateUser(user.id, { passwordHash: newHash, emailVerified: 1 });
    await ctx.repo.markAuthTokenUsed(tokenRow.id, new Date().toISOString());
    await ctx.repo.deleteSessionsByUserId(user.id);

    return jsonResponse({
      reset: true,
      message: 'Đã đặt lại mật khẩu thành công. Bạn có thể đăng nhập bằng mật khẩu mới.',
    });
  }

  if (method === 'POST' && path === '/api/v1/auth/logout') {
    const auth = await authenticateRequest(request, ctx.repo);
    if (auth) {
      await ctx.repo.deleteSessionByTokenHash(auth.tokenHash);
    }
    return jsonResponse({ loggedOut: true });
  }

  if (method === 'GET' && path === '/api/v1/auth/me') {
    const auth = await authenticateRequest(request, ctx.repo);
    if (!auth) {
      return jsonResponse({ error: 'Chưa đăng nhập hoặc phiên đã hết hạn.' }, 401);
    }
    return jsonResponse({ user: toPublicUser(auth.user) });
  }

  if (method === 'GET' && path === '/api/v1/auth/my-results') {
    const auth = await authenticateRequest(request, ctx.repo);
    if (!auth) {
      return jsonResponse({ error: 'Chưa đăng nhập hoặc phiên đã hết hạn.' }, 401);
    }
    const rawItems = await ctx.repo.listAdminSubmissions(undefined, undefined, auth.user.id);
    const hiddenExamCache = new Map<string, boolean>();
    const items = await Promise.all(
      rawItems.map(async (item) => {
        let isHidden = hiddenExamCache.get(item.examId);
        if (isHidden === undefined) {
          const exam = await ctx.repo.getExamBySlugOrId(item.examId);
          isHidden = exam?.show_results_mode === 'never';
          hiddenExamCache.set(item.examId, isHidden);
        }
        if (!isHidden) return item;
        return {
          ...item,
          score: 0,
          totalPoints: 0,
          percentage: 0,
          correctCount: 0,
          wrongCount: 0,
          unansweredCount: 0,
        };
      }),
    );
    return jsonResponse({ items });
  }

  const myResultDetailMatch = /^\/api\/v1\/auth\/my-results\/([a-zA-Z0-9_-]{1,100})$/.exec(path);
  if (method === 'GET' && myResultDetailMatch) {
    const auth = await authenticateRequest(request, ctx.repo);
    if (!auth) {
      return jsonResponse({ error: 'Chưa đăng nhập hoặc phiên đã hết hạn.' }, 401);
    }
    const attempt = await ctx.repo.getExamAttemptById(myResultDetailMatch[1]!);
    if (!attempt) {
      return jsonResponse({ error: 'Không tìm thấy bài nộp.' }, 404);
    }
    const isOwner =
      attempt.user_id === auth.user.id ||
      (Boolean(attempt.student_email) &&
        attempt.student_email.toLowerCase() === auth.user.email.toLowerCase());
    if (!isOwner) {
      return jsonResponse({ error: 'Bạn không có quyền xem bài làm của người khác.' }, 403);
    }
    if (attempt.status !== 'submitted') {
      return jsonResponse({ error: 'Chỉ có thể xem chi tiết sau khi đã nộp bài.' }, 403);
    }
    const exam = await ctx.repo.getExamBySlugOrId(attempt.exam_id);
    if (!exam) {
      return jsonResponse({ error: 'Không tìm thấy đề thi.' }, 404);
    }

    const hidden = exam.show_results_mode === 'never';
    const showCorrect = canRevealCorrectAnswers(
      exam.show_correct_answers,
      exam.show_results_mode,
      exam.close_at,
    );

    const submission: AdminSubmissionSummary = {
      id: attempt.id,
      examId: exam.id,
      examTitle: exam.title,
      examSlug: exam.slug,
      userId: attempt.user_id,
      studentName: attempt.student_name,
      studentEmail: attempt.student_email,
      studentClass: attempt.student_class,
      studentCode: attempt.student_code ?? '',
      tabSwitchCount: attempt.tab_switch_count ?? 0,
      score: hidden ? 0 : attempt.score,
      totalPoints: hidden ? 0 : attempt.total_points,
      percentage: hidden ? 0 : attempt.percentage,
      correctCount: hidden ? 0 : attempt.correct_count,
      wrongCount: hidden ? 0 : attempt.wrong_count,
      unansweredCount: hidden ? 0 : attempt.unanswered_count,
      totalQuestions: exam.question_count,
      status: attempt.status,
      gradingStatus: attempt.grading_status,
      attemptNumber: attempt.attempt_number,
      timeSpentSeconds: attempt.time_spent_seconds,
      startedAt: attempt.started_at,
      submittedAt: attempt.submitted_at,
      createdAt: attempt.created_at,
    };

    if (hidden) {
      const payload: StudentSubmissionReviewResponse = {
        hidden: true,
        showCorrectAnswers: false,
        submission,
      };
      return jsonResponse(payload);
    }

    const rawQuestions = resolveAttemptSnapshot(
      attempt.snapshot_questions_json,
      exam.questions_json,
    );
    const rawAnswers = parseJsonSafe<Record<string, string>>(attempt.answers_json, {});
    const rawResults = parseJsonSafe<SubmissionQuestionGrade[]>(attempt.result_details_json, []);

    const questions = showCorrect ? rawQuestions : stripQuestionAnswers(rawQuestions);
    const results = showCorrect
      ? rawResults
      : rawResults.map((r) => ({
          ...r,
          correctAnswer: undefined,
          explanation: undefined,
        }));

    const payload: StudentSubmissionReviewResponse = {
      hidden: false,
      showCorrectAnswers: showCorrect,
      submission,
      detail: {
        submission,
        questions,
        answers: rawAnswers,
        results,
      },
    };
    return jsonResponse(payload);
  }

  if (method === 'GET' && path === '/api/v1/auth/my-assignments') {
    const auth = await authenticateRequest(request, ctx.repo);
    if (!auth) {
      return jsonResponse({ error: 'Chưa đăng nhập hoặc phiên đã hết hạn.' }, 401);
    }
    const items = await ctx.repo.listStudentAssignments(auth.user.id);
    return jsonResponse({ items });
  }

  const myAssignmentStatusMatch =
    /^\/api\/v1\/auth\/my-assignments\/([a-zA-Z0-9_-]{1,100})\/status$/.exec(path);
  if (method === 'POST' && myAssignmentStatusMatch) {
    const auth = await authenticateRequest(request, ctx.repo);
    if (!auth) {
      return jsonResponse({ error: 'Chưa đăng nhập hoặc phiên đã hết hạn.' }, 401);
    }
    const parsedBody = await readJsonBodyWithLimit(request);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }
    const validation = validateAssignmentStatusPayload(parsedBody.data);
    if (!validation.ok) {
      return jsonResponse({ error: validation.errors[0] || 'Trạng thái không hợp lệ.' }, 400);
    }
    const updated = await ctx.repo.updateStudentAssignmentStatus(
      myAssignmentStatusMatch[1]!,
      auth.user.id,
      validation.data.status,
    );
    if (!updated) {
      return jsonResponse({ error: 'Không tìm thấy bài được giao.' }, 404);
    }
    return jsonResponse({ updated: true, status: validation.data.status });
  }

  if (method === 'GET' && path === '/api/v1/auth/notifications') {
    const auth = await authenticateRequest(request, ctx.repo);
    if (!auth) {
      return jsonResponse({ error: 'Chưa đăng nhập hoặc phiên đã hết hạn.' }, 401);
    }
    const reqUrl = new URL(request.url);
    const limitParam = Number(reqUrl.searchParams.get('limit') || '30');
    const limit = Number.isFinite(limitParam) ? Math.max(1, Math.min(100, limitParam)) : 30;
    const data = await ctx.repo.listUserNotifications(auth.user.id, limit);
    return jsonResponse(data);
  }

  if (method === 'POST' && path === '/api/v1/auth/notifications/read-all') {
    const auth = await authenticateRequest(request, ctx.repo);
    if (!auth) {
      return jsonResponse({ error: 'Chưa đăng nhập hoặc phiên đã hết hạn.' }, 401);
    }
    const updatedCount = await ctx.repo.markAllNotificationsRead(auth.user.id);
    return jsonResponse({ updatedCount });
  }

  const notifReadMatch = /^\/api\/v1\/auth\/notifications\/([a-zA-Z0-9_-]{1,100})\/read$/.exec(
    path,
  );
  if (method === 'POST' && notifReadMatch) {
    const auth = await authenticateRequest(request, ctx.repo);
    if (!auth) {
      return jsonResponse({ error: 'Chưa đăng nhập hoặc phiên đã hết hạn.' }, 401);
    }
    const updated = await ctx.repo.markNotificationRead(notifReadMatch[1]!, auth.user.id);
    return jsonResponse({ updated });
  }

  if (method === 'PATCH' && path === '/api/v1/auth/me') {
    const auth = await authenticateRequest(request, ctx.repo);
    if (!auth) {
      return jsonResponse({ error: 'Chưa đăng nhập.' }, 401);
    }

    const parsedBody = await readJsonBodyWithLimit(request);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }

    const validation = validateUpdateMePayload(parsedBody.data);
    if (!validation.ok) {
      return jsonResponse(
        { error: 'Dữ liệu cập nhật không hợp lệ.', details: validation.errors },
        400,
      );
    }

    let newHash: string | undefined;
    if (validation.data.newPassword && validation.data.currentPassword) {
      const ok = await verifyPassword(validation.data.currentPassword, auth.user.password_hash);
      if (!ok) {
        return jsonResponse({ error: 'Mật khẩu hiện tại không đúng.' }, 400);
      }
      newHash = await hashPassword(validation.data.newPassword);
    }

    const updated = await ctx.repo.updateUser(auth.user.id, {
      ...(validation.data.fullName !== undefined ? { fullName: validation.data.fullName } : {}),
      ...(validation.data.studentClass !== undefined
        ? { studentClass: validation.data.studentClass }
        : {}),
      ...(validation.data.studentCode !== undefined
        ? { studentCode: validation.data.studentCode }
        : {}),
      ...(newHash ? { passwordHash: newHash } : {}),
    });

    if (!updated) {
      return jsonResponse({ error: 'Không tìm thấy tài khoản.' }, 404);
    }

    return jsonResponse({ user: toPublicUser(updated) });
  }

  return null;
}
