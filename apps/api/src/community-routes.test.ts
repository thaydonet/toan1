import { describe, expect, it } from 'vitest';
import type {
  CommunityCommentItem,
  CommunityListResponse,
  CommunityPostDetail,
  CommunityPostDetailResponse,
  PublicUser,
  UserNotification,
} from '@toan1/shared';
import { createApiHandler, type Env } from './index.js';
import { InMemoryRateLimiter } from './middleware/rate-limit.js';
import { createMemoryRepository } from './repositories/memory-repository.js';

function makeApp() {
  const repo = createMemoryRepository();
  const rateLimiter = new InMemoryRateLimiter();
  const fetch = createApiHandler({ repo, rateLimiter });
  const env: Env = {
    APP_ENV: 'test',
    ALLOWED_ORIGIN: 'http://localhost:4321',
    ADMIN_EMAILS: 'admin@toan1.com',
  };
  return { repo, fetch, env };
}

async function req(
  fetch: ReturnType<typeof createApiHandler>,
  env: Env,
  path: string,
  options: { method?: string; body?: unknown; token?: string } = {},
) {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers['content-type'] = 'application/json';
  }
  if (options.token) {
    headers['authorization'] = `Bearer ${options.token}`;
  }
  return fetch(
    new Request(`https://api.test${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    }),
    env,
  );
}

async function registerUser(
  fetch: ReturnType<typeof createApiHandler>,
  env: Env,
  input: {
    email: string;
    fullName: string;
    role: 'student' | 'teacher';
    studentClass?: string;
  },
) {
  const res = await req(fetch, env, '/api/v1/auth/register', {
    method: 'POST',
    body: {
      email: input.email,
      password: 'password123',
      fullName: input.fullName,
      studentClass: input.studentClass ?? '',
      role: input.role,
    },
  });
  expect(res.status).toBe(201);
  return (await res.json()) as { token: string; user: PublicUser };
}

describe('Community Hub API (/api/v1/community)', () => {
  it('allows guest reads but rejects unauthenticated writes with 401', async () => {
    const { fetch, env } = makeApp();

    const listRes = await req(fetch, env, '/api/v1/community/posts');
    expect(listRes.status).toBe(200);
    const listData = (await listRes.json()) as CommunityListResponse;
    expect(listData.items).toEqual([]);
    expect(listData.total).toBe(0);

    const createRes = await req(fetch, env, '/api/v1/community/posts', {
      method: 'POST',
      body: { title: 'Test', bodyMd: 'Hello world' },
    });
    expect(createRes.status).toBe(401);

    const commentRes = await req(fetch, env, '/api/v1/community/posts/fake-id/comments', {
      method: 'POST',
      body: { bodyMd: 'Hello' },
    });
    expect(commentRes.status).toBe(401);

    const voteRes = await req(fetch, env, '/api/v1/community/posts/fake-id/vote', {
      method: 'POST',
    });
    expect(voteRes.status).toBe(401);

    const acceptRes = await req(fetch, env, '/api/v1/community/comments/fake-id/accept', {
      method: 'POST',
    });
    expect(acceptRes.status).toBe(401);

    const delRes = await req(fetch, env, '/api/v1/community/posts/fake-id', {
      method: 'DELETE',
    });
    expect(delRes.status).toBe(401);
  });

  it('allows admin, teacher, and student to create posts and validates image URLs', async () => {
    const { fetch, env } = makeApp();
    const admin = await registerUser(fetch, env, {
      email: 'admin@toan1.com',
      fullName: 'Quản trị viên',
      role: 'teacher',
    });
    expect(admin.user.role).toBe('admin');

    const teacher = await registerUser(fetch, env, {
      email: 'gv@toan1.com',
      fullName: 'Cô Lan',
      role: 'teacher',
    });
    expect(teacher.user.role).toBe('teacher');

    const student = await registerUser(fetch, env, {
      email: 'hs@toan1.com',
      fullName: 'Minh Khôi',
      role: 'student',
      studentClass: '9A2',
    });
    expect(student.user.role).toBe('student');

    // Admin creates pinned exercise with hint, solution, tags, and safe data URI
    const p1Res = await req(fetch, env, '/api/v1/community/posts', {
      method: 'POST',
      token: admin.token,
      body: {
        postType: 'exercise',
        title: 'Tìm cực trị hàm bậc ba',
        bodyMd: 'Cho $y = x^3 - 3x + 1$. Tìm giá trị cực đại.',
        hintMd: "Tính $y' = 3x^2 - 3$.",
        solutionMd: 'Tại $x = -1$, $y_{CD} = 3$.',
        grade: 'Lớp 12',
        topic: 'Khảo sát hàm số',
        difficulty: 'medium',
        tags: ['cực trị', 'hàm số', 'Cực trị'],
        imageUrl:
          'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
        isPinned: true,
      },
    });
    expect(p1Res.status).toBe(201);
    const p1 = ((await p1Res.json()) as { post: CommunityPostDetail }).post;
    expect(p1.isPinned).toBe(true);
    expect(p1.tags).toEqual(['cực trị', 'hàm số']);
    expect(p1.hasHint).toBe(true);
    expect(p1.hasSolution).toBe(true);
    expect(p1.hasImage).toBe(true);

    // Teacher creates article
    const p2Res = await req(fetch, env, '/api/v1/community/posts', {
      method: 'POST',
      token: teacher.token,
      body: {
        postType: 'article',
        title: 'Mẹo giải nhanh bất đẳng thức Cô-si',
        bodyMd: 'Với $a, b > 0$ ta luôn có $a + b \\ge 2\\sqrt{ab}$.',
        grade: 'Lớp 9',
        tags: ['bất đẳng thức'],
        imageUrl: 'https://toan1.com/og-image.svg',
      },
    });
    expect(p2Res.status).toBe(201);

    // Post with Cloudinary imageUrl + inline Markdown image sets hasImage and replaces URL in excerpt
    const cloudRes = await req(fetch, env, '/api/v1/community/posts', {
      method: 'POST',
      token: teacher.token,
      body: {
        postType: 'exercise',
        title: 'Bài toán 1 có hình Cloudinary',
        bodyMd:
          'Quan sát hình sau: ![Ảnh minh họa](https://res.cloudinary.com/dzakf1xty/image/upload/v1/word2json/sample.png) rồi tính diện tích.',
        grade: 'Lớp 11',
        imageUrl: 'https://res.cloudinary.com/dzakf1xty/image/upload/v1/word2json/cover.png',
      },
    });
    expect(cloudRes.status).toBe(201);
    const cloudPost = ((await cloudRes.json()) as { post: CommunityPostDetail }).post;
    expect(cloudPost.hasImage).toBe(true);
    expect(cloudPost.imageUrl).toBe(
      'https://res.cloudinary.com/dzakf1xty/image/upload/v1/word2json/cover.png',
    );
    expect(cloudPost.bodyExcerpt).toContain('[ảnh]');
    expect(cloudPost.bodyExcerpt).not.toContain('res.cloudinary.com');

    // Inline-only Cloudinary image (no imageUrl) still marks hasImage = true
    const inlineOnlyRes = await req(fetch, env, '/api/v1/community/posts', {
      method: 'POST',
      token: student.token,
      body: {
        postType: 'question',
        title: 'Bài hỏi chỉ có ảnh inline',
        bodyMd:
          'Giúp em ![Hình đề](https://res.cloudinary.com/dzakf1xty/image/upload/v1/word2json/inline.png)',
        grade: 'Lớp 11',
      },
    });
    expect(inlineOnlyRes.status).toBe(201);
    const inlineOnlyPost = ((await inlineOnlyRes.json()) as { post: CommunityPostDetail }).post;
    expect(inlineOnlyPost.hasImage).toBe(true);
    expect(inlineOnlyPost.bodyExcerpt).toBe('Giúp em [ảnh]');

    // Student creates question (cannot self-pin)
    const p3Res = await req(fetch, env, '/api/v1/community/posts', {
      method: 'POST',
      token: student.token,
      body: {
        postType: 'question',
        title: 'Giúp em giải phương trình bậc 2 lớp 9',
        bodyMd: 'Giải $x^2 - 5x + 6 = 0$ giúp em với ạ.',
        grade: 'Lớp 9',
        difficulty: 'easy',
        contextType: 'lesson',
        contextRef: '/hoc-toan/lop-5/bai-1/',
        contextTitle: 'Bài 1: Ôn tập',
        isPinned: true,
      },
    });
    expect(p3Res.status).toBe(201);
    const p3 = ((await p3Res.json()) as { post: CommunityPostDetail }).post;
    expect(p3.isPinned).toBe(false);
    expect(p3.authorRole).toBe('student');
    expect(p3.authorClass).toBe('9A2');

    // Reject unsafe image URLs
    for (const unsafeUrl of [
      'javascript:alert(1)',
      'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
      'data:text/html;base64,PGgxPkZha2U8L2gxPg==',
      'http://insecure.example.com/a.png',
    ]) {
      const badRes = await req(fetch, env, '/api/v1/community/posts', {
        method: 'POST',
        token: student.token,
        body: {
          title: 'Bài tập kiểm tra ảnh',
          bodyMd: 'Nội dung kiểm tra bảo mật ảnh.',
          imageUrl: unsafeUrl,
        },
      });
      expect(badRes.status).toBe(400);
    }
  });

  it('filters by type, grade, role, solved, tag, search, context and sorts with pinned first', async () => {
    const { fetch, env } = makeApp();
    const admin = await registerUser(fetch, env, {
      email: 'admin@toan1.com',
      fullName: 'Admin',
      role: 'teacher',
    });
    const teacher = await registerUser(fetch, env, {
      email: 'gv@toan1.com',
      fullName: 'Thầy Hùng',
      role: 'teacher',
    });
    const student = await registerUser(fetch, env, {
      email: 'hs@toan1.com',
      fullName: 'Bé Vy',
      role: 'student',
      studentClass: '5A',
    });

    const pAdmin = (
      (await (
        await req(fetch, env, '/api/v1/community/posts', {
          method: 'POST',
          token: admin.token,
          body: {
            postType: 'exercise',
            title: 'Bài tập Ghim Hình học',
            bodyMd: 'Tính diện tích tam giác đều cạnh $a$.',
            grade: 'Lớp 8',
            tags: ['hình học'],
            isPinned: true,
          },
        })
      ).json()) as { post: CommunityPostDetail }
    ).post;

    const pTeacher = (
      (await (
        await req(fetch, env, '/api/v1/community/posts', {
          method: 'POST',
          token: teacher.token,
          body: {
            postType: 'discussion',
            title: 'Thảo luận phương pháp ôn thi vào 10',
            bodyMd: 'Các em hay sai phần nào nhất?',
            grade: 'Lớp 9',
            tags: ['ôn thi'],
          },
        })
      ).json()) as { post: CommunityPostDetail }
    ).post;

    const pStudent = (
      (await (
        await req(fetch, env, '/api/v1/community/posts', {
          method: 'POST',
          token: student.token,
          body: {
            postType: 'question',
            title: 'Hỏi bài phân số lớp 5',
            bodyMd: 'Tính $\\frac{1}{2} + \\frac{1}{3}$ như thế nào?',
            grade: 'Lớp 5',
            tags: ['phân số'],
            contextType: 'lesson',
            contextRef: '/hoc-toan/lop-5/phan-so/',
            contextTitle: 'Phân số',
          },
        })
      ).json()) as { post: CommunityPostDetail }
    ).post;

    // Upvote teacher post so sort=top puts pinned first then teacher post
    await req(fetch, env, `/api/v1/community/posts/${pTeacher.id}/vote`, {
      method: 'POST',
      token: student.token,
    });

    const staffRes = await req(fetch, env, '/api/v1/community/posts?role=staff');
    const staffList = (await staffRes.json()) as CommunityListResponse;
    expect(staffList.items.map((i) => i.id)).toContain(pAdmin.id);
    expect(staffList.items.map((i) => i.id)).toContain(pTeacher.id);
    expect(staffList.items.map((i) => i.id)).not.toContain(pStudent.id);

    const ctxRes = await req(
      fetch,
      env,
      '/api/v1/community/posts?contextType=lesson&contextRef=%2Fhoc-toan%2Flop-5%2Fphan-so%2F',
    );
    const ctxList = (await ctxRes.json()) as CommunityListResponse;
    expect(ctxList.items).toHaveLength(1);
    expect(ctxList.items[0]?.id).toBe(pStudent.id);

    const tagRes = await req(fetch, env, '/api/v1/community/posts?tag=phân%20số');
    const tagList = (await tagRes.json()) as CommunityListResponse;
    expect(tagList.items.map((i) => i.id)).toEqual([pStudent.id]);

    const searchRes = await req(fetch, env, '/api/v1/community/posts?q=tam%20giác');
    const searchList = (await searchRes.json()) as CommunityListResponse;
    expect(searchList.items.map((i) => i.id)).toEqual([pAdmin.id]);

    const topRes = await req(fetch, env, '/api/v1/community/posts?sort=top');
    const topList = (await topRes.json()) as CommunityListResponse;
    expect(topList.items[0]?.id).toBe(pAdmin.id); // pinned always first
    expect(topList.items[1]?.id).toBe(pTeacher.id); // highest upvote among unpinned
  });

  it('supports 2-level comment threading, voting, accept toggle, lock enforcement, cascade delete, and notifications', async () => {
    const { fetch, env } = makeApp();
    const admin = await registerUser(fetch, env, {
      email: 'admin@toan1.com',
      fullName: 'Admin',
      role: 'teacher',
    });
    const teacher = await registerUser(fetch, env, {
      email: 'gv@toan1.com',
      fullName: 'Thầy Nam',
      role: 'teacher',
    });
    const studentA = await registerUser(fetch, env, {
      email: 'hs1@toan1.com',
      fullName: 'Học sinh A',
      role: 'student',
      studentClass: '10A',
    });
    const studentB = await registerUser(fetch, env, {
      email: 'hs2@toan1.com',
      fullName: 'Học sinh B',
      role: 'student',
      studentClass: '10B',
    });

    // Student A creates a question
    const postRes = await req(fetch, env, '/api/v1/community/posts', {
      method: 'POST',
      token: studentA.token,
      body: {
        postType: 'question',
        title: 'Chứng minh bất đẳng thức',
        bodyMd: 'Chứng minh $x^2 + y^2 \\ge 2xy$.',
        grade: 'Lớp 10',
      },
    });
    const post = ((await postRes.json()) as { post: CommunityPostDetail }).post;

    // Student B adds a solution comment
    const c1Res = await req(fetch, env, `/api/v1/community/posts/${post.id}/comments`, {
      method: 'POST',
      token: studentB.token,
      body: {
        commentType: 'solution',
        bodyMd: 'Ta có $(x - y)^2 \\ge 0 \\Rightarrow x^2 + y^2 \\ge 2xy$.',
        isSpoiler: true,
      },
    });
    expect(c1Res.status).toBe(201);
    const c1 = ((await c1Res.json()) as { comment: CommunityCommentItem }).comment;
    expect(c1.isSpoiler).toBe(true);
    expect(c1.commentType).toBe('solution');

    // Reply to c1
    const c2Res = await req(fetch, env, `/api/v1/community/posts/${post.id}/comments`, {
      method: 'POST',
      token: studentA.token,
      body: {
        bodyMd: 'Cảm ơn bạn rất nhiều!',
        parentId: c1.id,
      },
    });
    expect(c2Res.status).toBe(201);
    const c2 = ((await c2Res.json()) as { comment: CommunityCommentItem }).comment;
    expect(c2.parentId).toBe(c1.id);

    // Reply to c2 -> normalizes parentId to c1 (strict 2-level thread)
    const c3Res = await req(fetch, env, `/api/v1/community/posts/${post.id}/comments`, {
      method: 'POST',
      token: teacher.token,
      body: {
        bodyMd: 'Lời giải chuẩn rồi nhé hai em.',
        parentId: c2.id,
      },
    });
    expect(c3Res.status).toBe(201);
    const c3 = ((await c3Res.json()) as { comment: CommunityCommentItem }).comment;
    expect(c3.parentId).toBe(c1.id);

    // Upvote post & comment
    const pv1 = await req(fetch, env, `/api/v1/community/posts/${post.id}/vote`, {
      method: 'POST',
      token: studentB.token,
    });
    expect((await pv1.json()) as { upvoted: boolean; upvoteCount: number }).toEqual({
      upvoted: true,
      upvoteCount: 1,
    });
    const pv2 = await req(fetch, env, `/api/v1/community/posts/${post.id}/vote`, {
      method: 'POST',
      token: studentB.token,
    });
    expect((await pv2.json()) as { upvoted: boolean; upvoteCount: number }).toEqual({
      upvoted: false,
      upvoteCount: 0,
    });

    const cv1 = await req(fetch, env, `/api/v1/community/comments/${c1.id}/vote`, {
      method: 'POST',
      token: studentA.token,
    });
    expect((await cv1.json()) as { upvoted: boolean; upvoteCount: number }).toEqual({
      upvoted: true,
      upvoteCount: 1,
    });

    // Non-author studentB cannot accept c1
    const badAccept = await req(fetch, env, `/api/v1/community/comments/${c1.id}/accept`, {
      method: 'POST',
      token: studentB.token,
    });
    expect(badAccept.status).toBe(403);

    // Author studentA accepts c1
    const okAccept = await req(fetch, env, `/api/v1/community/comments/${c1.id}/accept`, {
      method: 'POST',
      token: studentA.token,
    });
    expect(okAccept.status).toBe(200);
    const acceptedPayload = (await okAccept.json()) as {
      post: CommunityPostDetail;
      comment: CommunityCommentItem;
    };
    expect(acceptedPayload.post.isSolved).toBe(true);
    expect(acceptedPayload.post.acceptedCommentId).toBe(c1.id);
    expect(acceptedPayload.comment.isAccepted).toBe(true);

    // Notifications were sent to studentA (for c1) and studentB (for accepted c1)
    const notifA = (await (
      await req(fetch, env, '/api/v1/auth/notifications', { token: studentA.token })
    ).json()) as { items: UserNotification[] };
    expect(
      notifA.items.some((n) => n.linkUrl === `/thao-luan/?post=${encodeURIComponent(post.slug)}`),
    ).toBe(true);

    const notifB = (await (
      await req(fetch, env, '/api/v1/auth/notifications', { token: studentB.token })
    ).json()) as { items: UserNotification[] };
    expect(notifB.items.some((n) => n.title.includes('Lời giải của bạn được chọn hay nhất'))).toBe(
      true,
    );

    // Teacher locks post -> student cannot comment (403), teacher still can
    const lockRes = await req(fetch, env, `/api/v1/community/posts/${post.id}`, {
      method: 'PATCH',
      token: teacher.token,
      body: { isLocked: true },
    });
    expect(lockRes.status).toBe(200);

    const blockedComment = await req(fetch, env, `/api/v1/community/posts/${post.id}/comments`, {
      method: 'POST',
      token: studentB.token,
      body: { bodyMd: 'Bình luận khi đã khóa' },
    });
    expect(blockedComment.status).toBe(403);

    const teacherComment = await req(fetch, env, `/api/v1/community/posts/${post.id}/comments`, {
      method: 'POST',
      token: teacher.token,
      body: { bodyMd: 'Giáo viên vẫn nhắc nhở được.' },
    });
    expect(teacherComment.status).toBe(201);

    // Deleting accepted parent comment c1 removes child replies and resets isSolved & commentCount
    const delC1 = await req(fetch, env, `/api/v1/community/comments/${c1.id}`, {
      method: 'DELETE',
      token: teacher.token,
    });
    expect(delC1.status).toBe(200);

    const detailAfter = (await (
      await req(fetch, env, `/api/v1/community/posts/${post.slug}`)
    ).json()) as CommunityPostDetailResponse;
    expect(detailAfter.post.isSolved).toBe(false);
    expect(detailAfter.post.acceptedCommentId).toBeNull();
    expect(detailAfter.post.commentCount).toBe(1); // only teacherComment remains
    expect(detailAfter.post.viewCount).toBe(1);
    expect(detailAfter.comments).toHaveLength(1);

    // Moderation hierarchy: student cannot edit/delete other's post; teacher cannot delete admin post
    const adminPostRes = await req(fetch, env, '/api/v1/community/posts', {
      method: 'POST',
      token: admin.token,
      body: { title: 'Thông báo Admin', bodyMd: 'Nội quy thảo luận.' },
    });
    const adminPost = ((await adminPostRes.json()) as { post: CommunityPostDetail }).post;

    const studentEditOther = await req(fetch, env, `/api/v1/community/posts/${adminPost.id}`, {
      method: 'PATCH',
      token: studentA.token,
      body: { title: 'Hacked' },
    });
    expect(studentEditOther.status).toBe(403);

    const teacherDelAdmin = await req(fetch, env, `/api/v1/community/posts/${adminPost.id}`, {
      method: 'DELETE',
      token: teacher.token,
    });
    expect(teacherDelAdmin.status).toBe(403);

    // Teacher can delete student post
    const teacherDelStudent = await req(fetch, env, `/api/v1/community/posts/${post.id}`, {
      method: 'DELETE',
      token: teacher.token,
    });
    expect(teacherDelStudent.status).toBe(200);
  });
});
