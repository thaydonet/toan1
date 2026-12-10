import type { UserRole } from '@toan1/shared';
import { readJsonBodyWithLimit } from '../middleware/body-limit.js';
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
import {
  validateLoginPayload,
  validateRegisterPayload,
  validateUpdateMePayload,
} from '../validators/exam-auth-schemas.js';
import { authenticateRequest, createId, jsonResponse, type RouterContext } from './helpers.js';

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
    const created = await ctx.repo.insertUser({
      id: userId,
      email: validation.data.email,
      fullName: validation.data.fullName,
      passwordHash,
      role: assignedRole,
      studentClass: validation.data.studentClass,
    });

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
    const items = await ctx.repo.listAdminSubmissions(undefined, undefined, auth.user.id);
    return jsonResponse({ items });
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
      ...(newHash ? { passwordHash: newHash } : {}),
    });

    if (!updated) {
      return jsonResponse({ error: 'Không tìm thấy tài khoản.' }, 404);
    }

    return jsonResponse({ user: toPublicUser(updated) });
  }

  return null;
}
