import type {
  CommunityCommentItem,
  CommunityCommentType,
  CommunityContextType,
  CommunityDifficulty,
  CommunityListResponse,
  CommunityPostDetail,
  CommunityPostDetailResponse,
  CommunityPostSummary,
  CommunityPostType,
  CommunitySortMode,
  UserRole,
} from '@toan1/shared';
import { readJsonBodyWithLimit } from '../middleware/body-limit.js';
import { getClientRateKey } from '../middleware/rate-limit.js';
import type {
  CommunityCommentRow,
  CommunityPostRow,
  CommunityPostUpdate,
  NotificationInsert,
  UserRow,
} from '../repositories/types.js';
import { authenticateRequest, createId, jsonResponse, type RouterContext } from './helpers.js';

const COMMUNITY_BODY_MAX_BYTES = 512 * 1024;
const VALID_POST_TYPES = new Set<CommunityPostType>([
  'exercise',
  'question',
  'discussion',
  'article',
]);
const VALID_DIFFICULTIES = new Set<CommunityDifficulty>(['easy', 'medium', 'hard']);
const VALID_CONTEXT_TYPES = new Set<CommunityContextType>(['general', 'lesson', 'exam']);
const VALID_COMMENT_TYPES = new Set<CommunityCommentType>(['comment', 'solution']);
const VALID_SORTS = new Set<CommunitySortMode>(['newest', 'top', 'discussed']);
const SAFE_DATA_IMAGE_RE = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i;
const SAFE_HTTPS_URL_RE = /^https:\/\/[^\s<>"'`]{4,992}$/i;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validateImageUrl(
  raw: unknown,
): { ok: true; value: string | null } | { ok: false; error: string } {
  if (raw === undefined || raw === null || raw === '') {
    return { ok: true, value: null };
  }
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Đường dẫn ảnh không hợp lệ.' };
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: true, value: null };
  }
  if (SAFE_HTTPS_URL_RE.test(trimmed) && trimmed.length <= 1000) {
    return { ok: true, value: trimmed };
  }
  if (SAFE_DATA_IMAGE_RE.test(trimmed)) {
    if (trimmed.length > 360_000) {
      return { ok: false, error: 'Ảnh đính kèm vượt quá dung lượng cho phép (~260KB).' };
    }
    return { ok: true, value: trimmed };
  }
  return {
    ok: false,
    error: 'Chỉ hỗ trợ ảnh HTTPS hoặc ảnh tải lên định dạng PNG/JPEG/WebP.',
  };
}

function generateUniquePostSlug(title: string, id: string): string {
  const base = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70);
  const suffix = id.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6) || 'post';
  return `${base || 'bai-viet'}-${suffix}`;
}

const INLINE_HTTPS_IMAGE_RE = /!\[[^\]]*\]\(https:\/\/[^\s<>"')]+\)/gi;

function buildBodyExcerpt(bodyMd: string): string {
  const compact = bodyMd
    .replace(INLINE_HTTPS_IMAGE_RE, '[ảnh]')
    .replace(/\|\|([^|]+)\|\|/g, '[ẩn]')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (compact.length <= 220) return compact;
  return `${compact.slice(0, 217).trimEnd()}...`;
}

function parseTagsJson(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((t): t is string => typeof t === 'string' && t.trim().length > 0);
  } catch {
    return [];
  }
}

function normalizeTagsInput(
  raw: unknown,
): { ok: true; tags: string[] } | { ok: false; error: string } {
  if (raw === undefined || raw === null) return { ok: true, tags: [] };
  if (!Array.isArray(raw)) {
    return { ok: false, error: 'Danh sách thẻ (tags) phải là một mảng.' };
  }
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const cleaned = item.trim().slice(0, 32);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    tags.push(cleaned);
    if (tags.length >= 6) break;
  }
  return { ok: true, tags };
}

function toPostSummary(row: CommunityPostRow, viewerUpvoted: boolean): CommunityPostSummary {
  return {
    id: row.id,
    slug: row.slug,
    postType: row.post_type,
    title: row.title,
    bodyExcerpt: buildBodyExcerpt(row.body_md),
    grade: row.grade,
    topic: row.topic,
    difficulty: row.difficulty,
    tags: parseTagsJson(row.tags_json),
    hasImage: Boolean(row.image_url) || /!\[[^\]]*\]\(https:\/\/[^\s<>"')]+\)/i.test(row.body_md),
    hasHint: row.hint_md.trim().length > 0,
    hasSolution: row.solution_md.trim().length > 0,
    contextType: row.context_type,
    contextRef: row.context_ref,
    contextTitle: row.context_title,
    authorId: row.author_id,
    authorName: row.author_name,
    authorRole: row.author_role,
    authorClass: row.author_class,
    isPinned: row.is_pinned === 1,
    isLocked: row.is_locked === 1,
    isSolved: row.is_solved === 1,
    acceptedCommentId: row.accepted_comment_id,
    upvoteCount: row.upvote_count,
    commentCount: row.comment_count,
    viewCount: row.view_count,
    viewerUpvoted,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toPostDetail(row: CommunityPostRow, viewerUpvoted: boolean): CommunityPostDetail {
  return {
    ...toPostSummary(row, viewerUpvoted),
    bodyMd: row.body_md,
    hintMd: row.hint_md,
    solutionMd: row.solution_md,
    imageUrl: row.image_url,
  };
}

function toCommentItem(row: CommunityCommentRow, viewerUpvoted: boolean): CommunityCommentItem {
  return {
    id: row.id,
    postId: row.post_id,
    parentId: row.parent_id,
    commentType: row.comment_type,
    bodyMd: row.body_md,
    imageUrl: row.image_url,
    isSpoiler: row.is_spoiler === 1,
    isAccepted: row.is_accepted === 1,
    authorId: row.author_id,
    authorName: row.author_name,
    authorRole: row.author_role,
    authorClass: row.author_class,
    upvoteCount: row.upvote_count,
    viewerUpvoted,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function canEditContent(user: UserRow, authorId: string): boolean {
  return user.id === authorId || user.role === 'admin';
}

function canModerateDelete(user: UserRow, authorId: string, authorRole: UserRole): boolean {
  return (
    user.id === authorId ||
    user.role === 'admin' ||
    (user.role === 'teacher' && authorRole === 'student')
  );
}

function canModeratePinLock(user: UserRow): boolean {
  return user.role === 'admin' || user.role === 'teacher';
}

function canAcceptSolution(user: UserRow, postAuthorId: string): boolean {
  return user.id === postAuthorId || user.role === 'admin' || user.role === 'teacher';
}

async function sendBestEffortNotifications(
  ctx: RouterContext,
  items: readonly NotificationInsert[],
): Promise<void> {
  if (items.length === 0) return;
  try {
    await ctx.repo.insertNotifications(items);
  } catch (err) {
    console.warn('[toan1-api] community notification warning:', err);
  }
}

export async function handleCommunityRoutes(
  request: Request,
  path: string,
  url: URL,
  ctx: RouterContext,
): Promise<Response | null> {
  const method = request.method;

  // 1. GET /api/v1/community/posts
  if (method === 'GET' && path === '/api/v1/community/posts') {
    const auth = await authenticateRequest(request, ctx.repo);
    const rawType = url.searchParams.get('type')?.trim();
    const postType =
      rawType && VALID_POST_TYPES.has(rawType as CommunityPostType)
        ? (rawType as CommunityPostType)
        : undefined;

    const grade = url.searchParams.get('grade')?.trim() || undefined;
    const rawRole = url.searchParams.get('role')?.trim();
    const authorRole =
      rawRole === 'staff' || rawRole === 'student' || rawRole === 'teacher' || rawRole === 'admin'
        ? rawRole
        : undefined;

    const rawSolved = url.searchParams.get('solved')?.trim();
    const solved = rawSolved === 'true' ? true : rawSolved === 'false' ? false : undefined;

    const tag = url.searchParams.get('tag')?.trim() || undefined;
    const search = url.searchParams.get('q')?.trim() || undefined;

    const rawContextType = url.searchParams.get('contextType')?.trim();
    const contextType =
      rawContextType && VALID_CONTEXT_TYPES.has(rawContextType as CommunityContextType)
        ? (rawContextType as CommunityContextType)
        : undefined;
    const contextRef = url.searchParams.get('contextRef')?.trim() || undefined;

    const rawSort = url.searchParams.get('sort')?.trim();
    const sort: CommunitySortMode =
      rawSort && VALID_SORTS.has(rawSort as CommunitySortMode)
        ? (rawSort as CommunitySortMode)
        : 'newest';

    const rawPage = Number.parseInt(url.searchParams.get('page') ?? '1', 10);
    const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
    const rawPageSize = Number.parseInt(url.searchParams.get('pageSize') ?? '20', 10);
    const pageSize = Number.isFinite(rawPageSize) ? Math.max(1, Math.min(50, rawPageSize)) : 20;

    const result = await ctx.repo.listCommunityPosts({
      postType,
      grade,
      authorRole,
      solved,
      tag,
      search,
      contextType,
      contextRef,
      sort,
      page,
      pageSize,
      viewerUserId: auth?.user.id ?? null,
    });

    const upvotedSet = new Set(result.upvotedPostIds);
    const payload: CommunityListResponse = {
      items: result.rows.map((row) => toPostSummary(row, upvotedSet.has(row.id))),
      total: result.total,
      page,
      pageSize,
      hasMore: page * pageSize < result.total,
    };
    return jsonResponse(payload, 200);
  }

  // 2. POST /api/v1/community/posts
  if (method === 'POST' && path === '/api/v1/community/posts') {
    const auth = await authenticateRequest(request, ctx.repo);
    if (!auth) {
      return jsonResponse({ error: 'Vui lòng đăng nhập để đăng bài.' }, 401);
    }

    const rate = ctx.rateLimiter.check(
      getClientRateKey(request, `community-post:${auth.user.id}`),
      15,
      10 * 60_000,
    );
    if (!rate.allowed) {
      return jsonResponse({ error: 'Bạn đăng bài quá nhanh. Vui lòng thử lại sau ít phút.' }, 429, {
        'retry-after': String(rate.retryAfterSeconds),
      });
    }

    const parsedBody = await readJsonBodyWithLimit(request, COMMUNITY_BODY_MAX_BYTES);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }
    if (!isPlainObject(parsedBody.data)) {
      return jsonResponse({ error: 'Dữ liệu gửi lên không hợp lệ.' }, 400);
    }

    const body = parsedBody.data;
    const postType: CommunityPostType =
      typeof body.postType === 'string' && VALID_POST_TYPES.has(body.postType as CommunityPostType)
        ? (body.postType as CommunityPostType)
        : 'question';

    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (title.length < 3 || title.length > 200) {
      return jsonResponse({ error: 'Tiêu đề bài viết phải từ 3 đến 200 ký tự.' }, 400);
    }

    const bodyMd = typeof body.bodyMd === 'string' ? body.bodyMd.trim() : '';
    if (bodyMd.length < 5 || bodyMd.length > 20_000) {
      return jsonResponse({ error: 'Nội dung bài viết phải từ 5 đến 20.000 ký tự.' }, 400);
    }

    const hintMd = typeof body.hintMd === 'string' ? body.hintMd.trim() : '';
    if (hintMd.length > 5_000) {
      return jsonResponse({ error: 'Gợi ý tối đa 5.000 ký tự.' }, 400);
    }

    const solutionMd = typeof body.solutionMd === 'string' ? body.solutionMd.trim() : '';
    if (solutionMd.length > 15_000) {
      return jsonResponse({ error: 'Lời giải mẫu tối đa 15.000 ký tự.' }, 400);
    }

    const grade =
      typeof body.grade === 'string' && body.grade.trim()
        ? body.grade.trim().slice(0, 40)
        : 'Chung';
    const topic = typeof body.topic === 'string' ? body.topic.trim().slice(0, 100) : '';
    const difficulty: CommunityDifficulty =
      typeof body.difficulty === 'string' &&
      VALID_DIFFICULTIES.has(body.difficulty as CommunityDifficulty)
        ? (body.difficulty as CommunityDifficulty)
        : 'medium';

    const tagsResult = normalizeTagsInput(body.tags);
    if (!tagsResult.ok) {
      return jsonResponse({ error: tagsResult.error }, 400);
    }

    const imgResult = validateImageUrl(body.imageUrl);
    if (!imgResult.ok) {
      return jsonResponse({ error: imgResult.error }, 400);
    }

    const contextType: CommunityContextType =
      typeof body.contextType === 'string' &&
      VALID_CONTEXT_TYPES.has(body.contextType as CommunityContextType)
        ? (body.contextType as CommunityContextType)
        : 'general';
    const contextRef =
      typeof body.contextRef === 'string' && body.contextRef.trim()
        ? body.contextRef.trim().slice(0, 240)
        : null;
    const contextTitle =
      typeof body.contextTitle === 'string' && body.contextTitle.trim()
        ? body.contextTitle.trim().slice(0, 200)
        : null;

    const isPinned = body.isPinned === true && canModeratePinLock(auth.user) ? 1 : 0;

    const id = createId();
    const slug = generateUniquePostSlug(title, id);
    const created = await ctx.repo.insertCommunityPost({
      id,
      slug,
      postType,
      title,
      bodyMd,
      hintMd,
      solutionMd,
      grade,
      topic,
      difficulty,
      tagsJson: JSON.stringify(tagsResult.tags),
      imageUrl: imgResult.value,
      contextType,
      contextRef,
      contextTitle,
      authorId: auth.user.id,
      authorName: auth.user.full_name,
      authorRole: auth.user.role,
      authorClass: auth.user.student_class || '',
      isPinned,
    });

    return jsonResponse({ post: toPostDetail(created, false) }, 201);
  }

  // 3. POST /api/v1/community/posts/:id/vote
  const postVoteMatch = /^\/api\/v1\/community\/posts\/([a-zA-Z0-9_-]{1,120})\/vote$/.exec(path);
  if (method === 'POST' && postVoteMatch) {
    const auth = await authenticateRequest(request, ctx.repo);
    if (!auth) {
      return jsonResponse({ error: 'Vui lòng đăng nhập để bình chọn.' }, 401);
    }
    const rate = ctx.rateLimiter.check(
      getClientRateKey(request, `community-vote:${auth.user.id}`),
      60,
      60_000,
    );
    if (!rate.allowed) {
      return jsonResponse({ error: 'Thao tác quá nhanh. Vui lòng chờ giây lát.' }, 429, {
        'retry-after': String(rate.retryAfterSeconds),
      });
    }

    const result = await ctx.repo.toggleCommunityPostVote(postVoteMatch[1]!, auth.user.id);
    if (!result) {
      return jsonResponse({ error: 'Không tìm thấy bài viết.' }, 404);
    }
    return jsonResponse(result, 200);
  }

  // 4. POST /api/v1/community/posts/:id/comments
  const postCommentMatch = /^\/api\/v1\/community\/posts\/([a-zA-Z0-9_-]{1,120})\/comments$/.exec(
    path,
  );
  if (method === 'POST' && postCommentMatch) {
    const auth = await authenticateRequest(request, ctx.repo);
    if (!auth) {
      return jsonResponse({ error: 'Vui lòng đăng nhập để bình luận.' }, 401);
    }

    const rate = ctx.rateLimiter.check(
      getClientRateKey(request, `community-comment:${auth.user.id}`),
      30,
      5 * 60_000,
    );
    if (!rate.allowed) {
      return jsonResponse({ error: 'Bạn gửi bình luận quá nhanh. Vui lòng thử lại sau.' }, 429, {
        'retry-after': String(rate.retryAfterSeconds),
      });
    }

    const postFound = await ctx.repo.getCommunityPostBySlugOrId(postCommentMatch[1]!);
    if (!postFound) {
      return jsonResponse({ error: 'Không tìm thấy bài viết.' }, 404);
    }
    const post = postFound.row;
    if (post.is_locked === 1 && !canModeratePinLock(auth.user)) {
      return jsonResponse({ error: 'Chủ đề này đã được khóa bình luận.' }, 403);
    }

    const parsedBody = await readJsonBodyWithLimit(request, COMMUNITY_BODY_MAX_BYTES);
    if (!parsedBody.ok) {
      return jsonResponse({ error: parsedBody.error }, parsedBody.status);
    }
    if (!isPlainObject(parsedBody.data)) {
      return jsonResponse({ error: 'Dữ liệu bình luận không hợp lệ.' }, 400);
    }

    const body = parsedBody.data;
    const bodyMd = typeof body.bodyMd === 'string' ? body.bodyMd.trim() : '';
    if (bodyMd.length < 2 || bodyMd.length > 12_000) {
      return jsonResponse({ error: 'Nội dung bình luận phải từ 2 đến 12.000 ký tự.' }, 400);
    }

    const commentType: CommunityCommentType =
      typeof body.commentType === 'string' &&
      VALID_COMMENT_TYPES.has(body.commentType as CommunityCommentType)
        ? (body.commentType as CommunityCommentType)
        : 'comment';
    const isSpoiler = body.isSpoiler === true ? 1 : 0;

    const imgResult = validateImageUrl(body.imageUrl);
    if (!imgResult.ok) {
      return jsonResponse({ error: imgResult.error }, 400);
    }

    let effectiveParentId: string | null = null;
    let parentAuthorId: string | null = null;
    if (typeof body.parentId === 'string' && body.parentId.trim()) {
      const parent = await ctx.repo.getCommunityCommentById(body.parentId.trim());
      if (!parent || parent.post_id !== post.id) {
        return jsonResponse({ error: 'Bình luận cha không tồn tại trong bài viết này.' }, 400);
      }
      effectiveParentId = parent.parent_id ?? parent.id;
      parentAuthorId = parent.author_id;
    }

    const comment = await ctx.repo.insertCommunityComment({
      id: createId(),
      postId: post.id,
      parentId: effectiveParentId,
      commentType,
      bodyMd,
      imageUrl: imgResult.value,
      isSpoiler,
      authorId: auth.user.id,
      authorName: auth.user.full_name,
      authorRole: auth.user.role,
      authorClass: auth.user.student_class || '',
    });

    const linkUrl = `/thao-luan/?post=${encodeURIComponent(post.slug)}`;
    const notifications: NotificationInsert[] = [];
    const notifiedIds = new Set<string>([auth.user.id]);

    if (!notifiedIds.has(post.author_id)) {
      notifiedIds.add(post.author_id);
      notifications.push({
        id: createId(),
        userId: post.author_id,
        senderId: auth.user.id,
        senderName: auth.user.full_name,
        type: 'announcement',
        title: `${auth.user.full_name} đã ${commentType === 'solution' ? 'gửi lời giải' : 'bình luận'} bài "${post.title.slice(0, 60)}"`,
        message: buildBodyExcerpt(bodyMd),
        linkUrl,
      });
    }

    if (parentAuthorId && !notifiedIds.has(parentAuthorId)) {
      notifiedIds.add(parentAuthorId);
      notifications.push({
        id: createId(),
        userId: parentAuthorId,
        senderId: auth.user.id,
        senderName: auth.user.full_name,
        type: 'announcement',
        title: `${auth.user.full_name} đã trả lời bình luận của bạn trong "${post.title.slice(0, 50)}"`,
        message: buildBodyExcerpt(bodyMd),
        linkUrl,
      });
    }

    await sendBestEffortNotifications(ctx, notifications);

    return jsonResponse({ comment: toCommentItem(comment, false) }, 201);
  }

  // 5. GET / PATCH / DELETE /api/v1/community/posts/:slugOrId
  const postItemMatch = /^\/api\/v1\/community\/posts\/([a-zA-Z0-9_-]{1,120})$/.exec(path);
  if (postItemMatch) {
    const slugOrId = postItemMatch[1]!;

    if (method === 'GET') {
      const auth = await authenticateRequest(request, ctx.repo);
      const found = await ctx.repo.getCommunityPostBySlugOrId(slugOrId, auth?.user.id ?? null);
      if (!found) {
        return jsonResponse({ error: 'Không tìm thấy bài viết.' }, 404);
      }
      const skipView = url.searchParams.get('skipView') === '1';
      let row = found.row;
      if (!skipView) {
        await ctx.repo.incrementCommunityPostViewCount(row.id);
        row = { ...row, view_count: row.view_count + 1 };
      }

      const commentResult = await ctx.repo.listCommunityComments(row.id, auth?.user.id ?? null);
      const upvotedComments = new Set(commentResult.upvotedCommentIds);

      const payload: CommunityPostDetailResponse = {
        post: toPostDetail(row, found.viewerUpvoted),
        comments: commentResult.rows.map((c) => toCommentItem(c, upvotedComments.has(c.id))),
      };
      return jsonResponse(payload, 200);
    }

    if (method === 'PATCH') {
      const auth = await authenticateRequest(request, ctx.repo);
      if (!auth) {
        return jsonResponse({ error: 'Vui lòng đăng nhập để chỉnh sửa bài viết.' }, 401);
      }
      const found = await ctx.repo.getCommunityPostBySlugOrId(slugOrId, auth.user.id);
      if (!found) {
        return jsonResponse({ error: 'Không tìm thấy bài viết.' }, 404);
      }
      const existing = found.row;

      const parsedBody = await readJsonBodyWithLimit(request, COMMUNITY_BODY_MAX_BYTES);
      if (!parsedBody.ok) {
        return jsonResponse({ error: parsedBody.error }, parsedBody.status);
      }
      if (!isPlainObject(parsedBody.data)) {
        return jsonResponse({ error: 'Dữ liệu cập nhật không hợp lệ.' }, 400);
      }
      const body = parsedBody.data;

      const hasContentChange =
        body.postType !== undefined ||
        body.title !== undefined ||
        body.bodyMd !== undefined ||
        body.hintMd !== undefined ||
        body.solutionMd !== undefined ||
        body.grade !== undefined ||
        body.topic !== undefined ||
        body.difficulty !== undefined ||
        body.tags !== undefined ||
        body.imageUrl !== undefined;
      const hasModerationChange = body.isPinned !== undefined || body.isLocked !== undefined;

      if (hasContentChange && !canEditContent(auth.user, existing.author_id)) {
        return jsonResponse({ error: 'Bạn không có quyền chỉnh sửa nội dung bài viết này.' }, 403);
      }
      if (hasModerationChange && !canModeratePinLock(auth.user)) {
        return jsonResponse(
          { error: 'Chỉ Admin hoặc Giáo viên mới có quyền ghim hoặc khóa bài viết.' },
          403,
        );
      }

      const patch: CommunityPostUpdate = {};
      if (body.postType !== undefined) {
        if (
          typeof body.postType !== 'string' ||
          !VALID_POST_TYPES.has(body.postType as CommunityPostType)
        ) {
          return jsonResponse({ error: 'Loại bài viết không hợp lệ.' }, 400);
        }
        patch.postType = body.postType as CommunityPostType;
      }
      if (body.title !== undefined) {
        const t = typeof body.title === 'string' ? body.title.trim() : '';
        if (t.length < 3 || t.length > 200) {
          return jsonResponse({ error: 'Tiêu đề bài viết phải từ 3 đến 200 ký tự.' }, 400);
        }
        patch.title = t;
      }
      if (body.bodyMd !== undefined) {
        const m = typeof body.bodyMd === 'string' ? body.bodyMd.trim() : '';
        if (m.length < 5 || m.length > 20_000) {
          return jsonResponse({ error: 'Nội dung bài viết phải từ 5 đến 20.000 ký tự.' }, 400);
        }
        patch.bodyMd = m;
      }
      if (body.hintMd !== undefined) {
        const h = typeof body.hintMd === 'string' ? body.hintMd.trim() : '';
        if (h.length > 5_000) {
          return jsonResponse({ error: 'Gợi ý tối đa 5.000 ký tự.' }, 400);
        }
        patch.hintMd = h;
      }
      if (body.solutionMd !== undefined) {
        const s = typeof body.solutionMd === 'string' ? body.solutionMd.trim() : '';
        if (s.length > 15_000) {
          return jsonResponse({ error: 'Lời giải mẫu tối đa 15.000 ký tự.' }, 400);
        }
        patch.solutionMd = s;
      }
      if (body.grade !== undefined) {
        patch.grade =
          typeof body.grade === 'string' && body.grade.trim()
            ? body.grade.trim().slice(0, 40)
            : 'Chung';
      }
      if (body.topic !== undefined) {
        patch.topic = typeof body.topic === 'string' ? body.topic.trim().slice(0, 100) : '';
      }
      if (body.difficulty !== undefined) {
        if (
          typeof body.difficulty !== 'string' ||
          !VALID_DIFFICULTIES.has(body.difficulty as CommunityDifficulty)
        ) {
          return jsonResponse({ error: 'Mức độ bài viết không hợp lệ.' }, 400);
        }
        patch.difficulty = body.difficulty as CommunityDifficulty;
      }
      if (body.tags !== undefined) {
        const tagsResult = normalizeTagsInput(body.tags);
        if (!tagsResult.ok) {
          return jsonResponse({ error: tagsResult.error }, 400);
        }
        patch.tagsJson = JSON.stringify(tagsResult.tags);
      }
      if (body.imageUrl !== undefined) {
        const imgResult = validateImageUrl(body.imageUrl);
        if (!imgResult.ok) {
          return jsonResponse({ error: imgResult.error }, 400);
        }
        patch.imageUrl = imgResult.value;
      }
      if (body.isPinned !== undefined) {
        patch.isPinned = body.isPinned === true ? 1 : 0;
      }
      if (body.isLocked !== undefined) {
        patch.isLocked = body.isLocked === true ? 1 : 0;
      }

      const updated = await ctx.repo.updateCommunityPost(existing.id, patch);
      if (!updated) {
        return jsonResponse({ error: 'Không tìm thấy bài viết.' }, 404);
      }
      return jsonResponse({ post: toPostDetail(updated, found.viewerUpvoted) }, 200);
    }

    if (method === 'DELETE') {
      const auth = await authenticateRequest(request, ctx.repo);
      if (!auth) {
        return jsonResponse({ error: 'Vui lòng đăng nhập để xóa bài viết.' }, 401);
      }
      const found = await ctx.repo.getCommunityPostBySlugOrId(slugOrId);
      if (!found) {
        return jsonResponse({ error: 'Không tìm thấy bài viết.' }, 404);
      }
      if (!canModerateDelete(auth.user, found.row.author_id, found.row.author_role)) {
        return jsonResponse({ error: 'Bạn không có quyền xóa bài viết này.' }, 403);
      }
      await ctx.repo.deleteCommunityPost(found.row.id);
      return jsonResponse({ deleted: true }, 200);
    }
  }

  // 6. POST /api/v1/community/comments/:id/vote
  const commentVoteMatch = /^\/api\/v1\/community\/comments\/([a-zA-Z0-9_-]{1,120})\/vote$/.exec(
    path,
  );
  if (method === 'POST' && commentVoteMatch) {
    const auth = await authenticateRequest(request, ctx.repo);
    if (!auth) {
      return jsonResponse({ error: 'Vui lòng đăng nhập để bình chọn.' }, 401);
    }
    const rate = ctx.rateLimiter.check(
      getClientRateKey(request, `community-vote:${auth.user.id}`),
      60,
      60_000,
    );
    if (!rate.allowed) {
      return jsonResponse({ error: 'Thao tác quá nhanh. Vui lòng chờ giây lát.' }, 429, {
        'retry-after': String(rate.retryAfterSeconds),
      });
    }
    const result = await ctx.repo.toggleCommunityCommentVote(commentVoteMatch[1]!, auth.user.id);
    if (!result) {
      return jsonResponse({ error: 'Không tìm thấy bình luận.' }, 404);
    }
    return jsonResponse(result, 200);
  }

  // 7. POST /api/v1/community/comments/:id/accept
  const commentAcceptMatch =
    /^\/api\/v1\/community\/comments\/([a-zA-Z0-9_-]{1,120})\/accept$/.exec(path);
  if (method === 'POST' && commentAcceptMatch) {
    const auth = await authenticateRequest(request, ctx.repo);
    if (!auth) {
      return jsonResponse({ error: 'Vui lòng đăng nhập để đánh dấu lời giải.' }, 401);
    }
    const targetComment = await ctx.repo.getCommunityCommentById(commentAcceptMatch[1]!);
    if (!targetComment) {
      return jsonResponse({ error: 'Không tìm thấy bình luận.' }, 404);
    }
    const postFound = await ctx.repo.getCommunityPostBySlugOrId(
      targetComment.post_id,
      auth.user.id,
    );
    if (!postFound) {
      return jsonResponse({ error: 'Không tìm thấy bài viết.' }, 404);
    }
    const post = postFound.row;
    if (!canAcceptSolution(auth.user, post.author_id)) {
      return jsonResponse(
        { error: 'Chỉ tác giả bài viết, Giáo viên hoặc Admin mới được chọn lời giải hay nhất.' },
        403,
      );
    }

    const nextAcceptedId = post.accepted_comment_id === targetComment.id ? null : targetComment.id;
    const result = await ctx.repo.setCommunityAcceptedComment(post.id, nextAcceptedId);
    if (!result.post) {
      return jsonResponse({ error: 'Không tìm thấy bài viết.' }, 404);
    }

    if (nextAcceptedId && targetComment.author_id !== auth.user.id) {
      await sendBestEffortNotifications(ctx, [
        {
          id: createId(),
          userId: targetComment.author_id,
          senderId: auth.user.id,
          senderName: auth.user.full_name,
          type: 'announcement',
          title: `Lời giải của bạn được chọn hay nhất trong "${post.title.slice(0, 50)}"`,
          message: `${auth.user.full_name} đã đánh dấu bình luận của bạn là lời giải chuẩn.`,
          linkUrl: `/thao-luan/?post=${encodeURIComponent(post.slug)}`,
        },
      ]);
    }

    const updatedComment = result.comment ?? { ...targetComment, is_accepted: 0 };
    return jsonResponse(
      {
        post: toPostDetail(result.post, postFound.viewerUpvoted),
        comment: toCommentItem(updatedComment, false),
      },
      200,
    );
  }

  // 8. PATCH / DELETE /api/v1/community/comments/:id
  const commentItemMatch = /^\/api\/v1\/community\/comments\/([a-zA-Z0-9_-]{1,120})$/.exec(path);
  if (commentItemMatch) {
    const commentId = commentItemMatch[1]!;

    if (method === 'PATCH') {
      const auth = await authenticateRequest(request, ctx.repo);
      if (!auth) {
        return jsonResponse({ error: 'Vui lòng đăng nhập để chỉnh sửa bình luận.' }, 401);
      }
      const existing = await ctx.repo.getCommunityCommentById(commentId);
      if (!existing) {
        return jsonResponse({ error: 'Không tìm thấy bình luận.' }, 404);
      }
      if (!canEditContent(auth.user, existing.author_id)) {
        return jsonResponse({ error: 'Bạn không có quyền sửa bình luận này.' }, 403);
      }

      const parsedBody = await readJsonBodyWithLimit(request, COMMUNITY_BODY_MAX_BYTES);
      if (!parsedBody.ok) {
        return jsonResponse({ error: parsedBody.error }, parsedBody.status);
      }
      if (!isPlainObject(parsedBody.data)) {
        return jsonResponse({ error: 'Dữ liệu cập nhật không hợp lệ.' }, 400);
      }
      const body = parsedBody.data;
      const patch: {
        commentType?: CommunityCommentType;
        bodyMd?: string;
        imageUrl?: string | null;
        isSpoiler?: number;
      } = {};

      if (body.bodyMd !== undefined) {
        const text = typeof body.bodyMd === 'string' ? body.bodyMd.trim() : '';
        if (text.length < 2 || text.length > 12_000) {
          return jsonResponse({ error: 'Nội dung bình luận phải từ 2 đến 12.000 ký tự.' }, 400);
        }
        patch.bodyMd = text;
      }
      if (body.commentType !== undefined) {
        if (
          typeof body.commentType !== 'string' ||
          !VALID_COMMENT_TYPES.has(body.commentType as CommunityCommentType)
        ) {
          return jsonResponse({ error: 'Loại bình luận không hợp lệ.' }, 400);
        }
        patch.commentType = body.commentType as CommunityCommentType;
      }
      if (body.isSpoiler !== undefined) {
        patch.isSpoiler = body.isSpoiler === true ? 1 : 0;
      }
      if (body.imageUrl !== undefined) {
        const imgResult = validateImageUrl(body.imageUrl);
        if (!imgResult.ok) {
          return jsonResponse({ error: imgResult.error }, 400);
        }
        patch.imageUrl = imgResult.value;
      }

      const updated = await ctx.repo.updateCommunityComment(commentId, patch);
      if (!updated) {
        return jsonResponse({ error: 'Không tìm thấy bình luận.' }, 404);
      }
      return jsonResponse({ comment: toCommentItem(updated, false) }, 200);
    }

    if (method === 'DELETE') {
      const auth = await authenticateRequest(request, ctx.repo);
      if (!auth) {
        return jsonResponse({ error: 'Vui lòng đăng nhập để xóa bình luận.' }, 401);
      }
      const existing = await ctx.repo.getCommunityCommentById(commentId);
      if (!existing) {
        return jsonResponse({ error: 'Không tìm thấy bình luận.' }, 404);
      }
      if (!canModerateDelete(auth.user, existing.author_id, existing.author_role)) {
        return jsonResponse({ error: 'Bạn không có quyền xóa bình luận này.' }, 403);
      }
      await ctx.repo.deleteCommunityComment(commentId);
      return jsonResponse({ deleted: true }, 200);
    }
  }

  return null;
}
