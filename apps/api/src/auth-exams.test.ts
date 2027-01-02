import { describe, expect, it } from 'vitest';
import type {
  AdminExamDetail,
  AdminSubmissionDetail,
  PublicExamSummary,
  PublicUser,
  StudentAssignmentItem,
  StudentSubmissionReviewResponse,
  SubmissionAttempt,
  SubmissionResult,
  TeacherAssignment,
  TeacherStudentRecord,
  UserNotification,
} from '@toan1/shared';
import { createApiHandler, type Env } from './index.js';
import { InMemoryRateLimiter } from './middleware/rate-limit.js';
import { createMemoryRepository } from './repositories/memory-repository.js';
import { sha256Hex } from './services/auth-service.js';
import type { EmailMessage } from './services/email-service.js';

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

function makeAppWithEmail() {
  const repo = createMemoryRepository();
  const rateLimiter = new InMemoryRateLimiter();
  const sentEmails: EmailMessage[] = [];
  const fetch = createApiHandler({
    repo,
    rateLimiter,
    emailSender: async (message) => {
      sentEmails.push(message);
      return { ok: true, id: `email-${sentEmails.length}` };
    },
  });
  const env: Env = {
    APP_ENV: 'test',
    ALLOWED_ORIGIN: 'http://localhost:4321',
    ADMIN_EMAILS: 'admin@toan1.com',
    PUBLIC_SITE_URL: 'https://toan1.com',
  };
  return { repo, fetch, env, sentEmails };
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

describe('Auth, Exams, Results & Bank API', () => {
  it('bootstraps first user as admin, supports login/me/logout and role-based access', async () => {
    const { fetch, env } = makeApp();

    // First user registers -> becomes admin automatically
    const adminReg = await req(fetch, env, '/api/v1/auth/register', {
      method: 'POST',
      body: {
        email: 'teacher1@toan1.com',
        password: 'password123',
        fullName: 'Thầy Minh',
        studentClass: '',
        role: 'teacher',
      },
    });
    expect(adminReg.status).toBe(201);
    const adminBody = (await adminReg.json()) as { token: string; user: PublicUser };
    expect(adminBody.user.role).toBe('admin');

    // Duplicate email -> 409
    const dupReg = await req(fetch, env, '/api/v1/auth/register', {
      method: 'POST',
      body: {
        email: 'teacher1@toan1.com',
        password: 'password123',
        fullName: 'Duplicate',
        studentClass: '',
      },
    });
    expect(dupReg.status).toBe(409);

    // Student registers -> role = student
    const stuReg = await req(fetch, env, '/api/v1/auth/register', {
      method: 'POST',
      body: {
        email: 'hs@toan1.com',
        password: 'password123',
        fullName: 'Em An',
        studentClass: '12A1',
      },
    });
    expect(stuReg.status).toBe(201);
    const stuBody = (await stuReg.json()) as { token: string; user: PublicUser };
    expect(stuBody.user.role).toBe('student');

    // Student cannot access /admin/exams
    const forbiddenRes = await req(fetch, env, '/api/v1/admin/exams', {
      token: stuBody.token,
    });
    expect(forbiddenRes.status).toBe(403);

    // Unauthenticated /me -> 401
    const unauthMe = await req(fetch, env, '/api/v1/auth/me');
    expect(unauthMe.status).toBe(401);

    // Logout revokes token
    const logoutRes = await req(fetch, env, '/api/v1/auth/logout', {
      method: 'POST',
      token: stuBody.token,
    });
    expect(logoutRes.status).toBe(200);
    const afterLogout = await req(fetch, env, '/api/v1/auth/me', {
      token: stuBody.token,
    });
    expect(afterLogout.status).toBe(401);

    // Login works
    const loginRes = await req(fetch, env, '/api/v1/auth/login', {
      method: 'POST',
      body: { email: 'hs@toan1.com', password: 'password123' },
    });
    expect(loginRes.status).toBe(200);
    const loginBody = (await loginRes.json()) as { token: string; user: PublicUser };
    expect(loginBody.user.email).toBe('hs@toan1.com');
  });

  it('creates exams, enforces exam password, grades MCQ/MSQ/SA/TL accurately, and allows teacher essay grading', async () => {
    const { fetch, env } = makeApp();

    const adminReg = await req(fetch, env, '/api/v1/auth/register', {
      method: 'POST',
      body: {
        email: 'admin@toan1.com',
        password: 'secret123',
        fullName: 'Cô Lan',
        studentClass: '',
      },
    });
    const { token: adminToken } = (await adminReg.json()) as { token: string };

    // Create an exam with all 4 question types and password
    const createRes = await req(fetch, env, '/api/v1/admin/exams', {
      method: 'POST',
      token: adminToken,
      body: {
        title: 'Đề kiểm tra Toán 12 Chương 1',
        description: 'Đề thử nghiệm đủ 4 dạng',
        grade: 'Lớp 12',
        sourceType: 'json',
        timeLimitMinutes: 45,
        maxAttempts: 2,
        shuffleQuestions: false,
        shuffleOptions: false,
        showResultsMode: 'immediate',
        showCorrectAnswers: true,
        password: '123',
        status: 'published',
        isPublic: true,
        questions: [
          {
            type: 'mcq',
            question: '1 + 1 = ?',
            option_a: '1',
            option_b: '2',
            option_c: '3',
            option_d: '4',
            correct_option: 'B',
            explanation: '1 + 1 = 2',
          },
          {
            type: 'msq',
            question: 'Xét tính đúng sai:',
            option_a: '2 > 1',
            option_b: '3 < 1',
            option_c: '4 = 2^2',
            option_d: '5 là số chẵn',
            correct_option: 'A,C',
            explanation: 'a và c đúng',
          },
          {
            type: 'sa',
            question: 'Giá trị của 3/2 dưới dạng thập phân?',
            correct_option: '1.5; 1,5',
            explanation: '1.5',
          },
          {
            type: 'tl',
            question: 'Chứng minh bất đẳng thức.',
            correct_option: 'Xem hướng dẫn',
            explanation: 'Dùng Cauchy',
            points: 2,
          },
        ],
      },
    });
    expect(createRes.status).toBe(201);
    const createdBody = (await createRes.json()) as { exam: AdminExamDetail };
    const exam = createdBody.exam;
    expect(exam.hasPassword).toBe(true);
    expect(exam.questionCount).toBe(4);

    // Public list returns exam without password hash
    const listRes = await req(fetch, env, '/api/v1/exams');
    expect(listRes.status).toBe(200);
    const listBody = (await listRes.json()) as { items: PublicExamSummary[] };
    expect(listBody.items).toHaveLength(1);
    expect(listBody.items[0]?.slug).toBe(exam.slug);

    // Wrong password rejected
    const wrongPw = await req(fetch, env, `/api/v1/exams/${exam.id}/attempts`, {
      method: 'POST',
      body: {
        password: 'wrong',
        studentName: 'Nguyễn Văn A',
        studentEmail: 'nva@student.local',
        studentClass: '12A1',
      },
    });
    expect(wrongPw.status).toBe(403);

    // Start attempt with correct password
    const startRes = await req(fetch, env, `/api/v1/exams/${exam.id}/attempts`, {
      method: 'POST',
      body: {
        password: '123',
        studentName: 'Nguyễn Văn A',
        studentEmail: 'nva@student.local',
        studentClass: '12A1',
      },
    });
    expect(startRes.status).toBe(201);
    const { attempt } = (await startRes.json()) as { attempt: SubmissionAttempt };
    expect(attempt.questions).toHaveLength(4);
    // Answers must not leak in attempt payload
    for (const q of attempt.questions) {
      expect(q).not.toHaveProperty('correct_option');
      expect(q).not.toHaveProperty('explanation');
    }

    // Save draft
    const draftRes = await req(fetch, env, `/api/v1/exam-attempts/${attempt.attemptId}/draft`, {
      method: 'POST',
      body: {
        attemptToken: attempt.attemptToken,
        studentName: 'Nguyễn Văn A',
        studentEmail: 'nva@student.local',
        studentClass: '12A1',
        revision: 0,
        answers: {
          q1: 'B',
        },
      },
    });
    expect(draftRes.status).toBe(200);
    const draftBody = (await draftRes.json()) as { revision: number };
    expect(draftBody.revision).toBe(1);

    // Submit: q1 right (0.25), q2 3/4 right (0.5), q3 right with comma decimal (0.5), q4 essay pending (max 2)
    // Total auto earned = 1.25 / 3.75
    const submitRes = await req(fetch, env, `/api/v1/exam-attempts/${attempt.attemptId}/submit`, {
      method: 'POST',
      body: {
        attemptToken: attempt.attemptToken,
        studentName: 'Nguyễn Văn A',
        studentEmail: 'nva@student.local',
        studentClass: '12A1',
        answers: {
          q1: 'B',
          q2: 'a:true,b:false,c:true,d:true', // a,b,c right, d wrong -> 3 subs = 0.5
          q3: ' 1,5 ', // normalized match -> 0.5
          q4: 'Áp dụng Cauchy ta có đpcm.',
        },
      },
    });
    expect(submitRes.status).toBe(201);
    const { result } = (await submitRes.json()) as { result: SubmissionResult };
    expect(result.score).toBe(1.25);
    expect(result.totalPoints).toBe(3.75);
    expect(result.gradingPending).toBe(true);

    // Teacher views submission detail and grades essay (1.75 / 2.0)
    const detailRes = await req(fetch, env, `/api/v1/admin/results/${result.id}`, {
      token: adminToken,
    });
    expect(detailRes.status).toBe(200);
    const { detail } = (await detailRes.json()) as { detail: AdminSubmissionDetail };
    expect(detail.submission.gradingStatus).toBe('pending');

    const gradeRes = await req(fetch, env, `/api/v1/admin/results/${result.id}/grade`, {
      method: 'POST',
      token: adminToken,
      body: {
        grades: {
          q4: { points: 1.75, feedback: 'Trình bày tốt' },
        },
      },
    });
    expect(gradeRes.status).toBe(200);
    const gradeBody = (await gradeRes.json()) as { score: number; gradingStatus: string };
    expect(gradeBody.score).toBe(3); // 1.25 + 1.75
    expect(gradeBody.gradingStatus).toBe('graded');
  });

  it('supports admin user CRUD and custom D1 question bank CRUD', async () => {
    const { fetch, env } = makeApp();

    const adminReg = await req(fetch, env, '/api/v1/auth/register', {
      method: 'POST',
      body: {
        email: 'admin@toan1.com',
        password: 'password123',
        fullName: 'Admin',
        studentClass: '',
      },
    });
    const { token: adminToken } = (await adminReg.json()) as { token: string };

    // Create teacher user
    const createUser = await req(fetch, env, '/api/v1/admin/users', {
      method: 'POST',
      token: adminToken,
      body: {
        email: 'gv2@toan1.com',
        password: 'password123',
        fullName: 'Thầy Hùng',
        role: 'teacher',
        studentClass: '',
      },
    });
    expect(createUser.status).toBe(201);
    const createdUser = (await createUser.json()) as { user: PublicUser };
    expect(createdUser.user.role).toBe('teacher');

    // Update role & deactivate
    const patchUser = await req(fetch, env, `/api/v1/admin/users/${createdUser.user.id}`, {
      method: 'PATCH',
      token: adminToken,
      body: { isActive: false },
    });
    expect(patchUser.status).toBe(200);

    // Deactivated user cannot log in
    const loginBlocked = await req(fetch, env, '/api/v1/auth/login', {
      method: 'POST',
      body: { email: 'gv2@toan1.com', password: 'password123' },
    });
    expect(loginBlocked.status).toBe(403);

    // Add bank question
    const bankAdd = await req(fetch, env, '/api/v1/admin/bank', {
      method: 'POST',
      token: adminToken,
      body: {
        grade: 'Toán 12',
        chapter: 'Hàm số',
        lesson: 'Cực trị',
        questionType: 'Tìm cực trị hàm bậc ba',
        questions: [
          {
            type: 'mcq',
            question: 'Số điểm cực trị của $y = x^3 - 3x$ là?',
            option_a: '0',
            option_b: '1',
            option_c: '2',
            option_d: '3',
            correct_option: 'C',
            explanation: "y' = 3x^2 - 3 = 0 có 2 nghiệm phân biệt.",
          },
        ],
      },
    });
    expect(bankAdd.status).toBe(201);
    const bankAddBody = (await bankAdd.json()) as {
      items: Array<{ id: string; questionType?: string }>;
    };
    expect(bankAddBody.items[0]?.questionType).toBe('Tìm cực trị hàm bậc ba');

    const bankList = await req(fetch, env, '/api/v1/admin/bank?grade=To%C3%A1n%2012', {
      token: adminToken,
    });
    expect(bankList.status).toBe(200);
    const bankBody = (await bankList.json()) as {
      items: Array<{ id: string; questionType?: string }>;
    };
    expect(bankBody.items).toHaveLength(1);
    expect(bankBody.items[0]?.questionType).toBe('Tìm cực trị hàm bậc ba');

    // Delete bank question
    const bankDel = await req(fetch, env, `/api/v1/admin/bank/${bankBody.items[0]!.id}`, {
      method: 'DELETE',
      token: adminToken,
    });
    expect(bankDel.status).toBe(200);

    const bankListAfter = await req(fetch, env, '/api/v1/admin/bank?grade=To%C3%A1n%2012', {
      token: adminToken,
    });
    expect(bankListAfter.status).toBe(200);
    const bankBodyAfter = (await bankListAfter.json()) as { items: Array<{ id: string }> };
    expect(bankBodyAfter.items).toHaveLength(0);

    // Import batch with per-question dang_toan, lesson, difficulty_level, explicit is_dynamic, and top-level source
    const importAdd = await req(fetch, env, '/api/v1/admin/bank', {
      method: 'POST',
      token: adminToken,
      body: {
        grade: 'Toán 9',
        chapter: 'Học kỳ 1',
        lesson: '',
        source: 'toan-9-hk1-2026.json',
        questions: [
          {
            type: 'mcq',
            question: 'Tập nghiệm của $(3x-9)(2x+5)=0$ là:',
            option_a: 'A',
            option_b: 'B',
            option_c: 'C',
            option_d: 'D',
            correct_option: 'C',
            difficulty_level: 'easy',
            is_dynamic: false,
            lesson: 'Phương trình quy về bậc nhất',
            dang_toan: 'toan-9-hk1-phuong-trinh-quy-ve-bac-nhat',
          },
          {
            type: 'sa',
            question: 'Giá trị của $!a:2:9! + 3$ là:',
            correct_option: '{tinh: !a!+3}',
            difficulty_level: 'medium',
            is_dynamic: true,
            lesson: 'Căn bậc hai & Căn bậc ba',
            dang_toan: 'toan-9-hk1-can-bac-hai-can-bac-ba',
          },
        ],
      },
    });
    expect(importAdd.status).toBe(201);

    const bank9List = await req(fetch, env, '/api/v1/admin/bank?grade=To%C3%A1n%209', {
      token: adminToken,
    });
    expect(bank9List.status).toBe(200);
    const bank9Body = (await bank9List.json()) as {
      items: Array<{
        id: string;
        chapter: string;
        lesson: string;
        questionType?: string;
        difficulty: string;
        isDynamic?: boolean;
        source?: string;
      }>;
    };
    expect(bank9Body.items).toHaveLength(2);
    const firstItem = bank9Body.items.find(
      (i) => i.questionType === 'toan-9-hk1-phuong-trinh-quy-ve-bac-nhat',
    );
    const secondItem = bank9Body.items.find(
      (i) => i.questionType === 'toan-9-hk1-can-bac-hai-can-bac-ba',
    );
    expect(firstItem?.lesson).toBe('Phương trình quy về bậc nhất');
    expect(firstItem?.difficulty).toBe('easy');
    expect(firstItem?.isDynamic).toBeUndefined();
    expect(firstItem?.source).toBe('toan-9-hk1-2026.json');
    expect(secondItem?.lesson).toBe('Căn bậc hai & Căn bậc ba');
    expect(secondItem?.isDynamic).toBe(true);
    expect(secondItem?.source).toBe('toan-9-hk1-2026.json');

    // Edit an existing D1 bank question via PUT
    const updateRes = await req(fetch, env, `/api/v1/admin/bank/${firstItem!.id}`, {
      method: 'PUT',
      token: adminToken,
      body: {
        grade: 'Toán 9',
        chapter: 'Chương 1: Phương trình',
        lesson: 'Phương trình tích (Đã sửa)',
        questionType: 'toan-9-chuong1-pt-tich',
        type: 'mcq',
        question: 'Nghiệm của $(x-1)(x+2)=0$ là:',
        option_a: '1 và -2',
        option_b: '-1 và 2',
        option_c: '1 và 2',
        option_d: '-1 và -2',
        correct_option: 'A',
        explanation: 'Đã cập nhật lời giải.',
        difficulty: 'medium',
        is_dynamic: false,
      },
    });
    expect(updateRes.status).toBe(200);
    const updateBody = (await updateRes.json()) as {
      item: {
        id: string;
        chapter: string;
        lesson: string;
        questionType?: string;
        correct_option?: string;
        difficulty: string;
      };
    };
    expect(updateBody.item.chapter).toBe('Chương 1: Phương trình');
    expect(updateBody.item.lesson).toBe('Phương trình tích (Đã sửa)');
    expect(updateBody.item.questionType).toBe('toan-9-chuong1-pt-tich');
    expect(updateBody.item.correct_option).toBe('A');
    expect(updateBody.item.difficulty).toBe('medium');

    const missingUpdate = await req(fetch, env, '/api/v1/admin/bank/999999', {
      method: 'PUT',
      token: adminToken,
      body: {
        grade: 'Toán 9',
        chapter: 'Học kỳ 1',
        lesson: 'Test',
        type: 'sa',
        question: '1+1=?',
        correct_option: '2',
      },
    });
    expect(missingUpdate.status).toBe(404);
  });

  it('enforces Admin-only write on shared D1 bank and strict per-teacher isolation on Ngân hàng GV', async () => {
    const { fetch, env } = makeApp();

    // 1. Bootstrap Admin
    const adminReg = await req(fetch, env, '/api/v1/auth/register', {
      method: 'POST',
      body: {
        email: 'admin-bank@toan1.com',
        password: 'password123',
        fullName: 'Quản trị viên',
        studentClass: '',
      },
    });
    expect(adminReg.status).toBe(201);
    const { token: adminToken } = (await adminReg.json()) as { token: string };

    // 2. Create two teachers
    const t1Res = await req(fetch, env, '/api/v1/admin/users', {
      method: 'POST',
      token: adminToken,
      body: {
        email: 'gv1-bank@toan1.com',
        password: 'password123',
        fullName: 'Giáo viên 1',
        role: 'teacher',
      },
    });
    expect(t1Res.status).toBe(201);

    const t2Res = await req(fetch, env, '/api/v1/admin/users', {
      method: 'POST',
      token: adminToken,
      body: {
        email: 'gv2-bank@toan1.com',
        password: 'password123',
        fullName: 'Giáo viên 2',
        role: 'teacher',
      },
    });
    expect(t2Res.status).toBe(201);

    const t1Login = await req(fetch, env, '/api/v1/auth/login', {
      method: 'POST',
      body: { email: 'gv1-bank@toan1.com', password: 'password123' },
    });
    const { token: t1Token } = (await t1Login.json()) as { token: string };

    const t2Login = await req(fetch, env, '/api/v1/auth/login', {
      method: 'POST',
      body: { email: 'gv2-bank@toan1.com', password: 'password123' },
    });
    const { token: t2Token } = (await t2Login.json()) as { token: string };

    // 3. Admin adds a shared D1 question
    const adminAdd = await req(fetch, env, '/api/v1/admin/bank', {
      method: 'POST',
      token: adminToken,
      body: {
        scope: 'd1',
        grade: 'Toán 8',
        chapter: 'Học kỳ 1',
        lesson: 'Hằng đẳng thức',
        questions: [
          {
            type: 'sa',
            question: '$(x+1)^2 = ?$ khi $x=2$',
            correct_option: '9',
          },
        ],
      },
    });
    expect(adminAdd.status).toBe(201);
    const adminAddBody = (await adminAdd.json()) as {
      items: Array<{ id: string; bankScope?: string }>;
    };
    const sharedQuestionId = adminAddBody.items[0]!.id;
    expect(adminAddBody.items[0]?.bankScope).toBe('d1');

    // 4. Teacher can read shared D1 bank, but gets 403 trying to POST/PUT/DELETE shared D1 questions
    const t1ReadD1 = await req(fetch, env, '/api/v1/admin/bank?scope=d1', { token: t1Token });
    expect(t1ReadD1.status).toBe(200);
    const t1ReadD1Body = (await t1ReadD1.json()) as { items: Array<{ id: string }> };
    expect(t1ReadD1Body.items.map((i) => i.id)).toContain(sharedQuestionId);

    const t1AddD1 = await req(fetch, env, '/api/v1/admin/bank', {
      method: 'POST',
      token: t1Token,
      body: {
        scope: 'd1',
        grade: 'Toán 8',
        chapter: 'Học kỳ 1',
        lesson: 'Test',
        questions: [{ type: 'sa', question: '1+1=?', correct_option: '2' }],
      },
    });
    expect(t1AddD1.status).toBe(403);

    // Even if teacher tries spoofing source: 'teacher_private' inside scope='d1', still 403
    const t1SpoofD1 = await req(fetch, env, '/api/v1/admin/bank', {
      method: 'POST',
      token: t1Token,
      body: {
        grade: 'Toán 8',
        chapter: 'Học kỳ 1',
        lesson: 'Test',
        questions: [
          { type: 'sa', question: '1+1=?', correct_option: '2', source: 'teacher_private' },
        ],
      },
    });
    expect(t1SpoofD1.status).toBe(403);

    const t1EditShared = await req(fetch, env, `/api/v1/admin/bank/${sharedQuestionId}`, {
      method: 'PUT',
      token: t1Token,
      body: {
        grade: 'Toán 8',
        chapter: 'Học kỳ 1',
        lesson: 'Hằng đẳng thức',
        type: 'sa',
        question: 'Sửa trái phép',
        correct_option: '0',
      },
    });
    expect(t1EditShared.status).toBe(403);

    const t1DelShared = await req(fetch, env, `/api/v1/admin/bank/${sharedQuestionId}`, {
      method: 'DELETE',
      token: t1Token,
    });
    expect(t1DelShared.status).toBe(403);

    // 5. Teacher 1 creates a question in their private "Ngân hàng GV"
    const t1AddPrivate = await req(fetch, env, '/api/v1/admin/bank', {
      method: 'POST',
      token: t1Token,
      body: {
        scope: 'teacher',
        grade: 'Toán 10',
        chapter: 'Học kỳ 1',
        lesson: 'Mệnh đề',
        questions: [
          {
            type: 'sa',
            question: 'Câu hỏi riêng của GV1: $2+3=?$',
            correct_option: '5',
          },
        ],
      },
    });
    expect(t1AddPrivate.status).toBe(201);
    const t1AddPrivateBody = (await t1AddPrivate.json()) as {
      items: Array<{ id: string; bankScope?: string; source?: string }>;
    };
    const t1PrivateId = t1AddPrivateBody.items[0]!.id;
    expect(t1AddPrivateBody.items[0]?.bankScope).toBe('teacher');
    expect(t1AddPrivateBody.items[0]?.source).toBe('teacher_private');

    // 6. Verify strict isolation:
    // - GV1 sees it in ?scope=teacher
    const t1PrivateList = await req(fetch, env, '/api/v1/admin/bank?scope=teacher', {
      token: t1Token,
    });
    expect(t1PrivateList.status).toBe(200);
    const t1PrivateBody = (await t1PrivateList.json()) as { items: Array<{ id: string }> };
    expect(t1PrivateBody.items.map((i) => i.id)).toEqual([t1PrivateId]);

    // - Does NOT leak into shared ?scope=d1
    const sharedList = await req(fetch, env, '/api/v1/admin/bank?scope=d1', { token: adminToken });
    const sharedBody = (await sharedList.json()) as { items: Array<{ id: string }> };
    expect(sharedBody.items.map((i) => i.id)).not.toContain(t1PrivateId);

    // - GV2 does NOT see GV1's private questions in ?scope=teacher
    const t2PrivateList = await req(fetch, env, '/api/v1/admin/bank?scope=teacher', {
      token: t2Token,
    });
    expect(t2PrivateList.status).toBe(200);
    expect(((await t2PrivateList.json()) as { items: unknown[] }).items).toHaveLength(0);

    // - Admin cannot read or write Ngân hàng GV (403)
    const adminPrivateList = await req(fetch, env, '/api/v1/admin/bank?scope=teacher', {
      token: adminToken,
    });
    expect(adminPrivateList.status).toBe(403);

    const adminCreatePrivate = await req(fetch, env, '/api/v1/admin/bank', {
      method: 'POST',
      token: adminToken,
      body: {
        scope: 'teacher',
        grade: 'Toán 10',
        chapter: 'Học kỳ 1',
        lesson: 'Mệnh đề',
        questions: [{ type: 'sa', question: '1+1=?', correct_option: '2' }],
      },
    });
    expect(adminCreatePrivate.status).toBe(403);

    // - GV2 and Admin CANNOT edit or delete GV1's private question (403)
    const t2EditT1 = await req(fetch, env, `/api/v1/admin/bank/${t1PrivateId}`, {
      method: 'PUT',
      token: t2Token,
      body: {
        grade: 'Toán 10',
        chapter: 'Học kỳ 1',
        lesson: 'Mệnh đề',
        type: 'sa',
        question: 'Sửa trộm',
        correct_option: '9',
      },
    });
    expect(t2EditT1.status).toBe(403);

    const adminDelT1 = await req(fetch, env, `/api/v1/admin/bank/${t1PrivateId}`, {
      method: 'DELETE',
      token: adminToken,
    });
    expect(adminDelT1.status).toBe(403);

    // 7. GV1 can edit and delete their own private question
    const t1EditOwn = await req(fetch, env, `/api/v1/admin/bank/${t1PrivateId}`, {
      method: 'PUT',
      token: t1Token,
      body: {
        grade: 'Toán 10',
        chapter: 'Học kỳ 1',
        lesson: 'Mệnh đề',
        type: 'sa',
        question: 'Câu hỏi riêng GV1 (đã sửa): $3+4=?$',
        correct_option: '7',
      },
    });
    expect(t1EditOwn.status).toBe(200);
    const t1EditOwnBody = (await t1EditOwn.json()) as { item: { correct_option?: string } };
    expect(t1EditOwnBody.item.correct_option).toBe('7');

    const t1DelOwn = await req(fetch, env, `/api/v1/admin/bank/${t1PrivateId}`, {
      method: 'DELETE',
      token: t1Token,
    });
    expect(t1DelOwn.status).toBe(200);

    const t1PrivateAfter = await req(fetch, env, '/api/v1/admin/bank?scope=teacher', {
      token: t1Token,
    });
    expect(((await t1PrivateAfter.json()) as { items: unknown[] }).items).toHaveLength(0);

    // 8. Teacher private bank preserves custom JSON filename/title source while remaining isolated
    const t1CustomSrc = await req(fetch, env, '/api/v1/admin/bank', {
      method: 'POST',
      token: t1Token,
      body: {
        scope: 'teacher',
        grade: 'Toán 10',
        chapter: 'Học kỳ 1',
        lesson: 'Mệnh đề',
        source: 'de-gv1-2026.json',
        questions: [{ type: 'sa', question: 'Câu có nguồn riêng của GV1', correct_option: '1' }],
      },
    });
    expect(t1CustomSrc.status).toBe(201);
    const t1CustomSrcBody = (await t1CustomSrc.json()) as {
      items: Array<{ id: string; bankScope?: string; source?: string }>;
    };
    const t1CustomId = t1CustomSrcBody.items[0]!.id;
    expect(t1CustomSrcBody.items[0]?.bankScope).toBe('teacher');
    expect(t1CustomSrcBody.items[0]?.source).toBe('de-gv1-2026.json');

    const t1CustomList = await req(fetch, env, '/api/v1/admin/bank?scope=teacher', {
      token: t1Token,
    });
    expect(
      ((await t1CustomList.json()) as { items: Array<{ id: string; source?: string }> }).items,
    ).toMatchObject([{ id: t1CustomId, source: 'de-gv1-2026.json' }]);

    const sharedAfterCustom = await req(fetch, env, '/api/v1/admin/bank?scope=d1', {
      token: adminToken,
    });
    expect(
      ((await sharedAfterCustom.json()) as { items: Array<{ id: string }> }).items.map((i) => i.id),
    ).not.toContain(t1CustomId);

    const t2AfterCustom = await req(fetch, env, '/api/v1/admin/bank?scope=teacher', {
      token: t2Token,
    });
    expect(((await t2AfterCustom.json()) as { items: unknown[] }).items).toHaveLength(0);
  });

  it('auto-imports questions from JSON exams into teacher private bank for teachers and shared D1 bank for admins', async () => {
    const { fetch, env } = makeApp();

    const adminReg = await req(fetch, env, '/api/v1/auth/register', {
      method: 'POST',
      body: {
        email: 'admin-json-bank@toan1.com',
        password: 'password123',
        fullName: 'Admin JSON',
        studentClass: '',
      },
    });
    const { token: adminToken } = (await adminReg.json()) as { token: string };

    await req(fetch, env, '/api/v1/admin/users', {
      method: 'POST',
      token: adminToken,
      body: {
        email: 'gv1-json-bank@toan1.com',
        password: 'password123',
        fullName: 'Giáo viên 1',
        role: 'teacher',
      },
    });
    await req(fetch, env, '/api/v1/admin/users', {
      method: 'POST',
      token: adminToken,
      body: {
        email: 'gv2-json-bank@toan1.com',
        password: 'password123',
        fullName: 'Giáo viên 2',
        role: 'teacher',
      },
    });

    const t1Login = await req(fetch, env, '/api/v1/auth/login', {
      method: 'POST',
      body: { email: 'gv1-json-bank@toan1.com', password: 'password123' },
    });
    const { token: t1Token } = (await t1Login.json()) as { token: string };

    const t2Login = await req(fetch, env, '/api/v1/auth/login', {
      method: 'POST',
      body: { email: 'gv2-json-bank@toan1.com', password: 'password123' },
    });
    const { token: t2Token } = (await t2Login.json()) as { token: string };

    // 1. Teacher creates an exam from JSON -> auto-imported into GV1 private bank
    const gvExamRes = await req(fetch, env, '/api/v1/admin/exams', {
      method: 'POST',
      token: t1Token,
      body: {
        title: 'Đề JSON của GV1 Toán 10 Học kỳ 1',
        grade: 'Lớp 10',
        sourceType: 'json',
        questions: [
          {
            type: 'mcq',
            question: 'Câu hỏi JSON riêng GV1: $1+2=?$',
            option_a: '2',
            option_b: '3',
            option_c: '4',
            option_d: '5',
            correct_option: 'B',
            dang_toan: 'toan-10-hk1-menh-de',
          },
        ],
      },
    });
    expect(gvExamRes.status).toBe(201);
    const gvExamBody = (await gvExamRes.json()) as {
      bankImport?: { scope: string; insertedCount: number; grade: string };
    };
    expect(gvExamBody.bankImport).toMatchObject({
      scope: 'teacher',
      insertedCount: 1,
      grade: 'Toán 10',
    });

    const gv1BankRes = await req(fetch, env, '/api/v1/admin/bank?scope=teacher', {
      token: t1Token,
    });
    const gv1BankItems = (
      (await gv1BankRes.json()) as {
        items: Array<{
          question: string;
          bankScope?: string;
          grade: string;
          questionType?: string;
          source?: string;
        }>;
      }
    ).items;
    expect(gv1BankItems).toHaveLength(1);
    expect(gv1BankItems[0]?.question).toContain('Câu hỏi JSON riêng GV1');
    expect(gv1BankItems[0]?.bankScope).toBe('teacher');
    expect(gv1BankItems[0]?.grade).toBe('Toán 10');
    expect(gv1BankItems[0]?.questionType).toBe('toan-10-hk1-menh-de');
    expect(gv1BankItems[0]?.source).toBe('Đề JSON của GV1 Toán 10 Học kỳ 1');

    // Does NOT leak into GV2 private bank or shared D1 bank
    const gv2BankRes = await req(fetch, env, '/api/v1/admin/bank?scope=teacher', {
      token: t2Token,
    });
    expect(((await gv2BankRes.json()) as { items: unknown[] }).items).toHaveLength(0);

    const d1BeforeAdminRes = await req(fetch, env, '/api/v1/admin/bank?scope=d1', {
      token: adminToken,
    });
    expect(((await d1BeforeAdminRes.json()) as { items: unknown[] }).items).toHaveLength(0);

    // 2. Admin creates an exam from JSON -> auto-imported into shared D1 bank
    const adminExamRes = await req(fetch, env, '/api/v1/admin/exams', {
      method: 'POST',
      token: adminToken,
      body: {
        title: 'Đề thi Toán 9 Cuối học kỳ I 2026',
        grade: 'Lớp 9',
        sourceType: 'json',
        bankImport: {
          enabled: true,
          source: 'toan-9-hk1-2026.json',
        },
        questions: [
          {
            type: 'sa',
            question: 'Tính $\\sqrt{81} - 3\\sqrt{4} + \\sqrt[3]{125}$',
            correct_option: '8',
            dang_toan: 'toan-9-hk1-can-bac-hai-can-bac-ba',
          },
        ],
      },
    });
    expect(adminExamRes.status).toBe(201);
    const adminExamBody = (await adminExamRes.json()) as {
      bankImport?: { scope: string; insertedCount: number; grade: string };
    };
    expect(adminExamBody.bankImport).toMatchObject({
      scope: 'd1',
      insertedCount: 1,
      grade: 'Toán 9',
    });

    const d1AfterAdminRes = await req(fetch, env, '/api/v1/admin/bank?scope=d1', {
      token: t1Token,
    });
    const d1Items = (
      (await d1AfterAdminRes.json()) as {
        items: Array<{
          grade: string;
          chapter: string;
          lesson: string;
          questionType?: string;
          bankScope?: string;
          source?: string;
        }>;
      }
    ).items;
    expect(d1Items).toHaveLength(1);
    expect(d1Items[0]).toMatchObject({
      grade: 'Toán 9',
      chapter: 'Học kỳ 1',
      lesson: 'Căn bậc hai & Căn bậc ba',
      questionType: 'toan-9-hk1-can-bac-hai-can-bac-ba',
      bankScope: 'd1',
      source: 'toan-9-hk1-2026.json',
    });

    // 3. Non-JSON exam creation does NOT auto-import into any bank
    const manualExamRes = await req(fetch, env, '/api/v1/admin/exams', {
      method: 'POST',
      token: t1Token,
      body: {
        title: 'Đề tạo thủ công không auto import',
        grade: 'Lớp 10',
        sourceType: 'manual',
        questions: [{ type: 'sa', question: '2+2=?', correct_option: '4' }],
      },
    });
    expect(manualExamRes.status).toBe(201);
    const manualExamBody = (await manualExamRes.json()) as { bankImport?: unknown };
    expect(manualExamBody.bankImport).toBeUndefined();

    // 4. JSON exam with bankImport.enabled = false does NOT import into teacher bank
    const skippedJsonRes = await req(fetch, env, '/api/v1/admin/exams', {
      method: 'POST',
      token: t1Token,
      body: {
        title: 'Đề JSON không ghi vào ngân hàng',
        grade: 'Lớp 12',
        sourceType: 'json',
        bankImport: { enabled: false },
        questions: [{ type: 'sa', question: '1+1=?', correct_option: '2' }],
      },
    });
    expect(skippedJsonRes.status).toBe(201);
    expect(((await skippedJsonRes.json()) as { bankImport?: unknown }).bankImport).toBeUndefined();

    // 5. JSON exam with explicit bankImport metadata organizes grade (Lớp), chapter (Chương), lesson (Bài), and questionType (Dạng)
    const customJsonRes = await req(fetch, env, '/api/v1/admin/exams', {
      method: 'POST',
      token: t1Token,
      body: {
        title: 'Đề thi thử 12',
        grade: 'Lớp 12',
        sourceType: 'json',
        bankImport: {
          enabled: true,
          grade: 'Toán 11',
          chapter: 'Chương 1: Hàm số',
          lesson: 'Đề giữa kỳ 1 - Mã 101',
          questionType: 'Dạng 2: Cực trị',
        },
        questions: [{ type: 'sa', question: 'Đạo hàm của $x^2$ tại $x=3$?', correct_option: '6' }],
      },
    });
    expect(customJsonRes.status).toBe(201);
    const customJsonBody = (await customJsonRes.json()) as {
      bankImport?: {
        scope: string;
        insertedCount: number;
        grade: string;
        chapter?: string;
        lesson?: string;
        questionType?: string;
      };
    };
    expect(customJsonBody.bankImport).toMatchObject({
      scope: 'teacher',
      insertedCount: 1,
      grade: 'Toán 11',
      chapter: 'Chương 1: Hàm số',
      lesson: 'Đề giữa kỳ 1 - Mã 101',
      questionType: 'Dạng 2: Cực trị',
    });
    const gv1AfterRes = await req(fetch, env, '/api/v1/admin/bank?scope=teacher', {
      token: t1Token,
    });
    const gv1AfterItems = (
      (await gv1AfterRes.json()) as {
        items: Array<{ chapter: string; lesson: string; questionType?: string }>;
      }
    ).items;
    expect(gv1AfterItems).toHaveLength(2);
    expect(
      gv1AfterItems.some(
        (item) =>
          item.chapter === 'Chương 1: Hàm số' &&
          item.lesson === 'Đề giữa kỳ 1 - Mã 101' &&
          item.questionType === 'Dạng 2: Cực trị',
      ),
    ).toBe(true);
  });

  it('persists studentCode (SBD) and tabSwitchCount on official exams, and skips D1 storage in practice mode', async () => {
    const { fetch, env } = makeApp();

    // Bootstrap admin
    const adminReg = await req(fetch, env, '/api/v1/auth/register', {
      method: 'POST',
      body: {
        email: 'admin@toan1.com',
        password: 'password123',
        fullName: 'Cô Lan',
        studentClass: '',
      },
    });
    const { token: adminToken } = (await adminReg.json()) as { token: string };

    // Student registers with studentCode (SBD / STT)
    const stuReg = await req(fetch, env, '/api/v1/auth/register', {
      method: 'POST',
      body: {
        email: 'hs-sbd@toan1.com',
        password: 'password123',
        fullName: 'Trần Bảo Ngọc',
        studentClass: '12A2',
        studentCode: '028',
      },
    });
    expect(stuReg.status).toBe(201);
    const stuBody = (await stuReg.json()) as { token: string; user: PublicUser };
    expect(stuBody.user.studentCode).toBe('028');

    // 1. Official exam saves SBD & tabSwitchCount to results
    const officialRes = await req(fetch, env, '/api/v1/admin/exams', {
      method: 'POST',
      token: adminToken,
      body: {
        title: 'Đề chính thức có SBD',
        grade: 'Lớp 12',
        isOfficialExam: true,
        questions: [
          {
            type: 'mcq',
            question: '2 + 2 = ?',
            option_a: '3',
            option_b: '4',
            option_c: '5',
            option_d: '6',
            correct_option: 'B',
          },
        ],
      },
    });
    expect(officialRes.status).toBe(201);
    const officialExam = ((await officialRes.json()) as { exam: AdminExamDetail }).exam;

    const getOfficialRes = await req(fetch, env, `/api/v1/exams/${officialExam.slug}`);
    expect(getOfficialRes.status).toBe(200);
    expect(getOfficialRes.headers.get('x-robots-tag')).toBe('noindex, follow');

    const startOfficial = await req(fetch, env, `/api/v1/exams/${officialExam.id}/attempts`, {
      method: 'POST',
      token: stuBody.token,
      body: {
        studentName: 'Trần Bảo Ngọc',
        studentClass: '12A2',
        studentCode: '028',
      },
    });
    expect(startOfficial.status).toBe(201);
    const officialAttempt = ((await startOfficial.json()) as { attempt: SubmissionAttempt })
      .attempt;
    expect(officialAttempt.practiceMode).toBe(false);

    const submitOfficial = await req(
      fetch,
      env,
      `/api/v1/exam-attempts/${officialAttempt.attemptId}/submit`,
      {
        method: 'POST',
        body: {
          attemptToken: officialAttempt.attemptToken,
          studentName: 'Trần Bảo Ngọc',
          studentClass: '12A2',
          studentCode: '028',
          tabSwitchCount: 2,
          answers: { q1: 'B' },
        },
      },
    );
    expect(submitOfficial.status).toBe(201);

    const adminResultsRes = await req(fetch, env, '/api/v1/admin/results', { token: adminToken });
    expect(adminResultsRes.status).toBe(200);
    const adminResults = (await adminResultsRes.json()) as {
      items: Array<{ studentCode: string; tabSwitchCount?: number }>;
    };
    expect(adminResults.items).toHaveLength(1);
    expect(adminResults.items[0]?.studentCode).toBe('028');
    expect(adminResults.items[0]?.tabSwitchCount).toBe(2);

    // 2. Practice exam (isOfficialExam: false): no student info, custom scoring & randomPick, no DB write
    const practiceRes = await req(fetch, env, '/api/v1/admin/exams', {
      method: 'POST',
      token: adminToken,
      body: {
        title: 'Đề luyện tập tự do',
        grade: 'Lớp 12',
        isOfficialExam: false,
        maxAttempts: 0,
        examConfig: {
          scoring: { mcqPoints: 0.5, saPoints: 1.0, maxScore: 10 },
          randomPick: { mcq: 1 },
        },
        questions: [
          {
            type: 'mcq',
            question: 'Câu 1: 3 + 3 = ?',
            option_a: '5',
            option_b: '6',
            option_c: '7',
            option_d: '8',
            correct_option: 'B',
          },
          {
            type: 'mcq',
            question: 'Câu 2: 4 + 4 = ?',
            option_a: '6',
            option_b: '7',
            option_c: '8',
            option_d: '9',
            correct_option: 'C',
          },
        ],
      },
    });
    expect(practiceRes.status).toBe(201);
    const practiceExam = ((await practiceRes.json()) as { exam: AdminExamDetail }).exam;
    expect(practiceExam.isOfficialExam).toBe(false);

    const getPracticeRes = await req(fetch, env, `/api/v1/exams/${practiceExam.slug}`);
    expect(getPracticeRes.status).toBe(200);
    expect(getPracticeRes.headers.get('x-robots-tag')).toBeNull();

    // Start without student info
    const startPractice = await req(fetch, env, `/api/v1/exams/${practiceExam.id}/attempts`, {
      method: 'POST',
      body: {},
    });
    expect(startPractice.status).toBe(201);
    const practiceAttempt = ((await startPractice.json()) as { attempt: SubmissionAttempt })
      .attempt;
    expect(practiceAttempt.practiceMode).toBe(true);
    expect(practiceAttempt.questions).toHaveLength(1);
    expect(practiceAttempt.practiceMeta).toHaveLength(1);

    const pickedQ = practiceAttempt.questions[0]!;
    const expectedAnswer = pickedQ.question.includes('Câu 1') ? 'B' : 'C';
    const gradePractice = await req(fetch, env, `/api/v1/exams/${practiceExam.id}/practice-grade`, {
      method: 'POST',
      body: {
        answers: { [pickedQ.id]: expectedAnswer },
        practiceMeta: practiceAttempt.practiceMeta,
        startedAt: practiceAttempt.startedAt - 65,
      },
    });
    expect(gradePractice.status).toBe(200);
    const practiceResult = ((await gradePractice.json()) as { result: SubmissionResult }).result;
    expect(practiceResult.practiceMode).toBe(true);
    expect(practiceResult.score).toBe(0.5);
    expect(practiceResult.totalPoints).toBe(0.5);
    expect(practiceResult.timeSpentSeconds).toBeGreaterThanOrEqual(65);

    // Verify practice attempt was NOT stored in D1
    const resultsAfterPractice = await req(fetch, env, '/api/v1/admin/results', {
      token: adminToken,
    });
    const afterBody = (await resultsAfterPractice.json()) as { items: unknown[] };
    expect(afterBody.items).toHaveLength(1);

    // 3. Schedule window enforcement (future openAt rejects attempts)
    const futureExamRes = await req(fetch, env, '/api/v1/admin/exams', {
      method: 'POST',
      token: adminToken,
      body: {
        title: 'Đề chưa mở ca',
        grade: 'Lớp 12',
        isOfficialExam: false,
        openAt: new Date(Date.now() + 3600_000).toISOString(),
        questions: [
          {
            type: 'sa',
            question: '1 + 1 = ?',
            correct_option: '2',
          },
        ],
      },
    });
    expect(futureExamRes.status).toBe(201);
    const futureExam = ((await futureExamRes.json()) as { exam: AdminExamDetail }).exam;
    const blockedStart = await req(fetch, env, `/api/v1/exams/${futureExam.id}/attempts`, {
      method: 'POST',
      body: {},
    });
    expect(blockedStart.status).toBe(403);
  });

  it('requires Resend email activation on signup and supports resend, verify, forgot & reset password', async () => {
    const { fetch, env, sentEmails } = makeAppWithEmail();

    // Bootstrap admin auto-verifies even when emailSender is enabled
    const adminReg = await req(fetch, env, '/api/v1/auth/register', {
      method: 'POST',
      body: {
        email: 'admin@toan1.com',
        password: 'password123',
        fullName: 'Admin',
        studentClass: '',
      },
    });
    expect(adminReg.status).toBe(201);
    const adminBody = (await adminReg.json()) as {
      token?: string;
      requiresVerification?: boolean;
      user: PublicUser;
    };
    expect(adminBody.token).toBeTruthy();
    expect(adminBody.requiresVerification).toBe(false);
    expect(adminBody.user.emailVerified).toBe(true);
    expect(sentEmails).toHaveLength(0);

    // Student registers -> requiresVerification: true, no token, sends verify email
    const stuReg = await req(fetch, env, '/api/v1/auth/register', {
      method: 'POST',
      body: {
        email: 'student-mail@toan1.com',
        password: 'password123',
        fullName: 'Lê Minh Anh',
        studentClass: '11A3',
        studentCode: '012',
      },
    });
    expect(stuReg.status).toBe(201);
    const stuBody = (await stuReg.json()) as {
      token?: string;
      requiresVerification?: boolean;
      user: PublicUser;
    };
    expect(stuBody.requiresVerification).toBe(true);
    expect(stuBody.token).toBeUndefined();
    expect(stuBody.user.emailVerified).toBe(false);
    expect(sentEmails).toHaveLength(1);
    const firstVerifyMatch = /mode=verify&token=([a-f0-9]+)/i.exec(sentEmails[0]!.text);
    expect(firstVerifyMatch?.[1]).toBeTruthy();
    const firstToken = firstVerifyMatch![1]!;

    // Unverified user is blocked from logging in
    const blockedLogin = await req(fetch, env, '/api/v1/auth/login', {
      method: 'POST',
      body: { email: 'student-mail@toan1.com', password: 'password123' },
    });
    expect(blockedLogin.status).toBe(403);
    const blockedJson = (await blockedLogin.json()) as { code?: string };
    expect(blockedJson.code).toBe('EMAIL_NOT_VERIFIED');

    // Resend verification invalidates firstToken and sends a new one
    const resendRes = await req(fetch, env, '/api/v1/auth/resend-verification', {
      method: 'POST',
      body: { email: 'student-mail@toan1.com' },
    });
    expect(resendRes.status).toBe(200);
    expect(sentEmails).toHaveLength(2);
    const secondVerifyMatch = /mode=verify&token=([a-f0-9]+)/i.exec(sentEmails[1]!.text);
    expect(secondVerifyMatch?.[1]).toBeTruthy();
    const secondToken = secondVerifyMatch![1]!;
    expect(secondToken).not.toBe(firstToken);

    const oldVerify = await req(fetch, env, '/api/v1/auth/verify-email', {
      method: 'POST',
      body: { token: firstToken },
    });
    expect(oldVerify.status).toBe(400);

    // Verify with new token activates account and returns a valid session token
    const verifyRes = await req(fetch, env, '/api/v1/auth/verify-email', {
      method: 'POST',
      body: { token: secondToken },
    });
    expect(verifyRes.status).toBe(200);
    const verifyJson = (await verifyRes.json()) as {
      verified: boolean;
      token: string;
      user: PublicUser;
    };
    expect(verifyJson.verified).toBe(true);
    expect(verifyJson.user.emailVerified).toBe(true);
    const sessionBeforeReset = verifyJson.token;

    // Reusing verification token fails
    const reuseVerify = await req(fetch, env, '/api/v1/auth/verify-email', {
      method: 'POST',
      body: { token: secondToken },
    });
    expect(reuseVerify.status).toBe(400);

    // Forgot password for unknown email returns generic 200 without sending email
    const unknownForgot = await req(fetch, env, '/api/v1/auth/forgot-password', {
      method: 'POST',
      body: { email: 'nobody@toan1.com' },
    });
    expect(unknownForgot.status).toBe(200);
    expect(sentEmails).toHaveLength(2);

    // Forgot password for verified user sends reset link
    const forgotRes = await req(fetch, env, '/api/v1/auth/forgot-password', {
      method: 'POST',
      body: { email: 'student-mail@toan1.com' },
    });
    expect(forgotRes.status).toBe(200);
    expect(sentEmails).toHaveLength(3);
    const resetMatch = /mode=reset&token=([a-f0-9]+)/i.exec(sentEmails[2]!.text);
    expect(resetMatch?.[1]).toBeTruthy();
    const resetToken = resetMatch![1]!;

    // Reset password updates password and revokes previous sessions
    const resetRes = await req(fetch, env, '/api/v1/auth/reset-password', {
      method: 'POST',
      body: { token: resetToken, newPassword: 'newPassword456' },
    });
    expect(resetRes.status).toBe(200);

    const oldSessionMe = await req(fetch, env, '/api/v1/auth/me', {
      token: sessionBeforeReset,
    });
    expect(oldSessionMe.status).toBe(401);

    // Token cannot be reused
    const reuseReset = await req(fetch, env, '/api/v1/auth/reset-password', {
      method: 'POST',
      body: { token: resetToken, newPassword: 'anotherPassword' },
    });
    expect(reuseReset.status).toBe(400);

    // Old password fails, new password succeeds
    const oldPwLogin = await req(fetch, env, '/api/v1/auth/login', {
      method: 'POST',
      body: { email: 'student-mail@toan1.com', password: 'password123' },
    });
    expect(oldPwLogin.status).toBe(401);

    const newPwLogin = await req(fetch, env, '/api/v1/auth/login', {
      method: 'POST',
      body: { email: 'student-mail@toan1.com', password: 'newPassword456' },
    });
    expect(newPwLogin.status).toBe(200);
  });

  it('supports teacher student roster, lesson & exam assignments, email + bell notifications, and student review', async () => {
    const { fetch, env, sentEmails } = makeAppWithEmail();

    // Bootstrap teacher/admin
    const teacherReg = await req(fetch, env, '/api/v1/auth/register', {
      method: 'POST',
      body: {
        email: 'admin@toan1.com',
        password: 'password123',
        fullName: 'Cô Lan',
        studentClass: '',
      },
    });
    expect(teacherReg.status).toBe(201);
    const teacherToken = ((await teacherReg.json()) as { token: string }).token;

    // 1. Teacher adds a new student account directly to roster
    const addNewStudentRes = await req(fetch, env, '/api/v1/admin/students', {
      method: 'POST',
      token: teacherToken,
      body: {
        email: 'minh@toan1.com',
        fullName: 'Trần Nhật Minh',
        studentClass: '5A1',
        studentCode: '005',
        notes: 'Học sinh mới',
        sendEmail: true,
      },
    });
    expect(addNewStudentRes.status).toBe(201);
    const addNewStudentJson = (await addNewStudentRes.json()) as {
      createdNewUser: boolean;
      generatedPassword?: string;
      student: TeacherStudentRecord;
    };
    expect(addNewStudentJson.createdNewUser).toBe(true);
    expect(addNewStudentJson.generatedPassword).toBeTruthy();
    expect(addNewStudentJson.student.studentCode).toBe('005');
    expect(sentEmails).toHaveLength(1);
    expect(sentEmails[0]!.to).toBe('minh@toan1.com');

    // New student can immediately log in with generated password
    const stuLogin = await req(fetch, env, '/api/v1/auth/login', {
      method: 'POST',
      body: {
        email: 'minh@toan1.com',
        password: addNewStudentJson.generatedPassword!,
      },
    });
    expect(stuLogin.status).toBe(200);
    const studentToken = ((await stuLogin.json()) as { token: string }).token;

    // Add a second existing student
    const stu2Reg = await req(fetch, env, '/api/v1/auth/register', {
      method: 'POST',
      body: {
        email: 'hoa@toan1.com',
        password: 'password123',
        fullName: 'Nguyễn Ngọc Hoa',
        studentClass: '5A1',
        studentCode: '006',
      },
    });
    expect(stu2Reg.status).toBe(201);
    const stu2VerifyMatch = /mode=verify&token=([a-f0-9]+)/i.exec(sentEmails[1]!.text);
    const stu2VerifyRes = await req(fetch, env, '/api/v1/auth/verify-email', {
      method: 'POST',
      body: { token: stu2VerifyMatch![1]! },
    });
    const stu2Token = ((await stu2VerifyRes.json()) as { token: string }).token;

    const addExistingRes = await req(fetch, env, '/api/v1/admin/students', {
      method: 'POST',
      token: teacherToken,
      body: {
        email: 'hoa@toan1.com',
      },
    });
    expect(addExistingRes.status).toBe(201);
    const addExistingJson = (await addExistingRes.json()) as {
      createdNewUser: boolean;
      student: TeacherStudentRecord;
    };
    expect(addExistingJson.createdNewUser).toBe(false);

    // Teacher creates an exam
    const createExamRes = await req(fetch, env, '/api/v1/admin/exams', {
      method: 'POST',
      token: teacherToken,
      body: {
        title: 'Đề kiểm tra tuần 5',
        grade: 'Lớp 5',
        isOfficialExam: true,
        showResultsMode: 'immediate',
        showCorrectAnswers: true,
        questions: [
          {
            type: 'mcq',
            question: '25 + 15 = ?',
            option_a: '30',
            option_b: '40',
            option_c: '45',
            option_d: '50',
            correct_option: 'B',
            explanation: '25 + 15 = 40',
          },
        ],
      },
    });
    expect(createExamRes.status).toBe(201);
    const createdExam = ((await createExamRes.json()) as { exam: AdminExamDetail }).exam;

    // 2. Teacher assigns a lesson by class 5A1
    const assignLessonRes = await req(fetch, env, '/api/v1/admin/assignments', {
      method: 'POST',
      token: teacherToken,
      body: {
        assignmentType: 'lesson',
        title: 'Bài 10. Số thập phân',
        description: 'Đọc kỹ lý thuyết và luyện tập.',
        lessonUrl: '/hoc-toan/lop-5/so-thap-phan/',
        targetClass: '5A1',
        sendEmail: true,
      },
    });
    expect(assignLessonRes.status).toBe(201);
    const assignLessonJson = (await assignLessonRes.json()) as {
      notifiedCount: number;
      emailSentCount: number;
      assignment: TeacherAssignment;
    };
    expect(assignLessonJson.notifiedCount).toBe(2);
    expect(assignLessonJson.emailSentCount).toBe(2);

    // 3. Teacher assigns the created exam to student Minh specifically
    const assignExamRes = await req(fetch, env, '/api/v1/admin/assignments', {
      method: 'POST',
      token: teacherToken,
      body: {
        assignmentType: 'exam',
        title: 'Làm Đề kiểm tra tuần 5',
        examId: createdExam.id,
        studentIds: [addNewStudentJson.student.id],
        sendEmail: true,
      },
    });
    expect(assignExamRes.status).toBe(201);
    const assignExamJson = (await assignExamRes.json()) as {
      notifiedCount: number;
      emailSentCount: number;
    };
    expect(assignExamJson.notifiedCount).toBe(1);
    expect(assignExamJson.emailSentCount).toBe(1);

    // 4. Teacher sends direct announcement
    const noticeRes = await req(fetch, env, '/api/v1/admin/notifications', {
      method: 'POST',
      token: teacherToken,
      body: {
        title: 'Nhắc lịch học',
        message: 'Tối nay 19h30 ôn tập nhé các em.',
        studentIds: [addNewStudentJson.student.id],
        sendEmail: true,
      },
    });
    expect(noticeRes.status).toBe(201);

    // Student Minh fetches notifications (should have 3 unread: lesson, exam, announcement)
    const notifListRes = await req(fetch, env, '/api/v1/auth/notifications', {
      token: studentToken,
    });
    expect(notifListRes.status).toBe(200);
    const notifList = (await notifListRes.json()) as {
      items: UserNotification[];
      unreadCount: number;
    };
    expect(notifList.unreadCount).toBe(3);
    expect(notifList.items).toHaveLength(3);

    // Mark 1 notification read, then read-all
    const readOne = await req(
      fetch,
      env,
      `/api/v1/auth/notifications/${notifList.items[0]!.id}/read`,
      { method: 'POST', token: studentToken },
    );
    expect(readOne.status).toBe(200);
    const afterReadOne = (await (
      await req(fetch, env, '/api/v1/auth/notifications', { token: studentToken })
    ).json()) as { unreadCount: number };
    expect(afterReadOne.unreadCount).toBe(2);

    const readAll = await req(fetch, env, '/api/v1/auth/notifications/read-all', {
      method: 'POST',
      token: studentToken,
    });
    expect(readAll.status).toBe(200);

    // Student Minh fetches assigned items & marks lesson completed
    const myAssignRes = await req(fetch, env, '/api/v1/auth/my-assignments', {
      token: studentToken,
    });
    expect(myAssignRes.status).toBe(200);
    const myAssignments = ((await myAssignRes.json()) as { items: StudentAssignmentItem[] }).items;
    expect(myAssignments).toHaveLength(2);

    const markLessonDone = await req(
      fetch,
      env,
      `/api/v1/auth/my-assignments/${assignLessonJson.assignment.id}/status`,
      {
        method: 'POST',
        token: studentToken,
        body: { status: 'completed' },
      },
    );
    expect(markLessonDone.status).toBe(200);

    // Student Minh takes and submits the assigned exam
    const startAttempt = await req(fetch, env, `/api/v1/exams/${createdExam.id}/attempts`, {
      method: 'POST',
      token: studentToken,
      body: {
        studentName: 'Trần Nhật Minh',
        studentClass: '5A1',
        studentCode: '005',
      },
    });
    expect(startAttempt.status).toBe(201);
    const attempt = ((await startAttempt.json()) as { attempt: SubmissionAttempt }).attempt;
    const submitExam = await req(fetch, env, `/api/v1/exam-attempts/${attempt.attemptId}/submit`, {
      method: 'POST',
      token: studentToken,
      body: {
        attemptToken: attempt.attemptToken,
        studentName: 'Trần Nhật Minh',
        studentClass: '5A1',
        studentCode: '005',
        answers: { [attempt.questions[0]!.id]: 'B' },
      },
    });
    expect(submitExam.status).toBe(201);

    // Assigned exam automatically becomes completed with attempt score
    const myAssignAfterExam = (await (
      await req(fetch, env, '/api/v1/auth/my-assignments', { token: studentToken })
    ).json()) as { items: StudentAssignmentItem[] };
    const examAssign = myAssignAfterExam.items.find((a) => a.assignmentType === 'exam')!;
    expect(examAssign.status).toBe('completed');
    expect(examAssign.examAttemptId).toBe(attempt.attemptId);
    expect(examAssign.examBestPercentage).toBe(100);

    // Student Minh reviews own exam submission
    const reviewRes = await req(fetch, env, `/api/v1/auth/my-results/${attempt.attemptId}`, {
      token: studentToken,
    });
    expect(reviewRes.status).toBe(200);
    const reviewBody = (await reviewRes.json()) as StudentSubmissionReviewResponse;
    expect(reviewBody.hidden).toBe(false);
    expect(reviewBody.showCorrectAnswers).toBe(true);
    expect(reviewBody.detail?.questions[0]?.correct_option).toBe('B');

    // Another student cannot view Minh's submission
    const otherReviewRes = await req(fetch, env, `/api/v1/auth/my-results/${attempt.attemptId}`, {
      token: stu2Token,
    });
    expect(otherReviewRes.status).toBe(403);

    // Teacher cleans up assignment and removes student from roster
    const delAssign = await req(
      fetch,
      env,
      `/api/v1/admin/assignments/${assignLessonJson.assignment.id}`,
      { method: 'DELETE', token: teacherToken },
    );
    expect(delAssign.status).toBe(200);

    const delStudent = await req(
      fetch,
      env,
      `/api/v1/admin/students/${addExistingJson.student.id}`,
      { method: 'DELETE', token: teacherToken },
    );
    expect(delStudent.status).toBe(200);
  });

  it('stores compact v2 snapshots, keeps v1 compatibility, skips viewCount write on official exams, and allows >30 starts per IP', async () => {
    const { repo, fetch, env } = makeApp();

    const adminReg = await req(fetch, env, '/api/v1/auth/register', {
      method: 'POST',
      body: {
        email: 'admin@toan1.com',
        password: 'password123',
        fullName: 'Admin',
        studentClass: '',
      },
    });
    const adminToken = ((await adminReg.json()) as { token: string }).token;

    const stuReg = await req(fetch, env, '/api/v1/auth/register', {
      method: 'POST',
      body: {
        email: 'hs-compact@toan1.com',
        password: 'password123',
        fullName: 'Học Sinh A',
        studentClass: '12A1',
      },
    });
    const studentToken = ((await stuReg.json()) as { token: string }).token;

    const longExplanation = 'Giải thích chi tiết '.repeat(25);
    const officialQuestions = Array.from({ length: 10 }, (_, idx) => ({
      type: 'mcq' as const,
      question: `Câu hỏi trắc nghiệm số ${idx + 1}: Tính giá trị biểu thức ${idx + 1} + ${idx + 2}.`,
      option_a: `${idx + 1}`,
      option_b: `${idx + 3}`,
      option_c: `${idx + 5}`,
      option_d: `${idx + 7}`,
      correct_option: 'B',
      explanation: longExplanation,
    }));

    const officialRes = await req(fetch, env, '/api/v1/admin/exams', {
      method: 'POST',
      token: adminToken,
      body: {
        title: 'Đề thi chính thức Toán 12',
        grade: 'Lớp 12',
        isOfficialExam: true,
        shuffleQuestions: true,
        shuffleOptions: true,
        maxAttempts: 0,
        questions: officialQuestions,
      },
    });
    expect(officialRes.status).toBe(201);
    const officialExam = ((await officialRes.json()) as { exam: AdminExamDetail }).exam;

    const practiceRes = await req(fetch, env, '/api/v1/admin/exams', {
      method: 'POST',
      token: adminToken,
      body: {
        title: 'Đề luyện tập Toán 12',
        grade: 'Lớp 12',
        isOfficialExam: false,
        questions: officialQuestions.slice(0, 2),
      },
    });
    expect(practiceRes.status).toBe(201);
    const practiceExam = ((await practiceRes.json()) as { exam: AdminExamDetail }).exam;

    // Official exam GET does not increment viewCount, practice exam GET does
    const getOfficial1 = await req(fetch, env, `/api/v1/exams/${officialExam.slug}`);
    const getOfficial2 = await req(fetch, env, `/api/v1/exams/${officialExam.slug}`);
    expect(((await getOfficial1.json()) as { exam: PublicExamSummary }).exam.viewCount).toBe(0);
    expect(((await getOfficial2.json()) as { exam: PublicExamSummary }).exam.viewCount).toBe(0);

    const getPractice1 = await req(fetch, env, `/api/v1/exams/${practiceExam.slug}`);
    expect(((await getPractice1.json()) as { exam: PublicExamSummary }).exam.viewCount).toBe(1);

    // Start official attempt -> stored snapshot is compact v2 and much smaller than full questions
    const startRes = await req(fetch, env, `/api/v1/exams/${officialExam.id}/attempts`, {
      method: 'POST',
      token: studentToken,
      body: {
        studentName: 'Học Sinh A',
        studentClass: '12A1',
        studentCode: '001',
      },
    });
    expect(startRes.status).toBe(201);
    const { attempt } = (await startRes.json()) as { attempt: SubmissionAttempt };
    expect(attempt.questions).toHaveLength(10);

    // Public exam list reflects official attempt count in viewCount (without extra GET write)
    const listAfterStartRes = await req(fetch, env, '/api/v1/exams');
    expect(listAfterStartRes.status).toBe(200);
    const listedExams = ((await listAfterStartRes.json()) as { items: PublicExamSummary[] }).items;
    expect(listedExams.find((e) => e.id === officialExam.id)?.viewCount).toBe(1);
    expect(listedExams.find((e) => e.id === practiceExam.id)?.viewCount).toBe(1);

    const storedAttempt = await repo.getExamAttemptById(attempt.attemptId);
    const storedExam = await repo.getExamBySlugOrId(officialExam.id);
    expect(storedAttempt).not.toBeNull();
    expect(storedExam).not.toBeNull();
    const parsedSnapshot = JSON.parse(storedAttempt!.snapshot_questions_json) as {
      v: number;
      meta: unknown[];
      types: Record<string, string>;
    };
    expect(parsedSnapshot.v).toBe(2);
    expect(parsedSnapshot.meta).toHaveLength(10);
    expect(Object.keys(parsedSnapshot.types)).toHaveLength(10);
    expect(storedAttempt!.snapshot_questions_json.length).toBeLessThan(
      storedExam!.questions_json.length / 2,
    );

    // Resume compact attempt returns all 10 stripped questions
    const resumeRes = await req(fetch, env, `/api/v1/exams/${officialExam.id}/attempts`, {
      method: 'POST',
      token: studentToken,
      body: {
        attemptId: attempt.attemptId,
        attemptToken: attempt.attemptToken,
        studentName: 'Học Sinh A',
        studentClass: '12A1',
        studentCode: '001',
        fresh: false,
      },
    });
    expect(resumeRes.status).toBe(200);
    const resumed = ((await resumeRes.json()) as { attempt: SubmissionAttempt }).attempt;
    expect(resumed.questions).toHaveLength(10);

    // Draft validates directly against compact v2 types
    const badDraft = await req(fetch, env, `/api/v1/exam-attempts/${attempt.attemptId}/draft`, {
      method: 'POST',
      body: {
        attemptToken: attempt.attemptToken,
        studentName: 'Học Sinh A',
        studentClass: '12A1',
        studentCode: '001',
        revision: 0,
        answers: { q1: 'Z' },
      },
    });
    expect(badDraft.status).toBe(400);

    const goodDraft = await req(fetch, env, `/api/v1/exam-attempts/${attempt.attemptId}/draft`, {
      method: 'POST',
      body: {
        attemptToken: attempt.attemptToken,
        studentName: 'Học Sinh A',
        studentClass: '12A1',
        studentCode: '001',
        revision: 0,
        answers: { q1: 'A' },
      },
    });
    expect(goodDraft.status).toBe(200);
    expect(((await goodDraft.json()) as { revision: number }).revision).toBe(1);

    // Submit compact attempt and verify admin & student detail resolution
    const submitRes = await req(fetch, env, `/api/v1/exam-attempts/${attempt.attemptId}/submit`, {
      method: 'POST',
      body: {
        attemptToken: attempt.attemptToken,
        studentName: 'Học Sinh A',
        studentClass: '12A1',
        studentCode: '001',
        answers: { q1: 'A' },
      },
    });
    expect(submitRes.status).toBe(201);

    const adminDetailRes = await req(fetch, env, `/api/v1/admin/results/${attempt.attemptId}`, {
      token: adminToken,
    });
    expect(adminDetailRes.status).toBe(200);
    const adminDetail = ((await adminDetailRes.json()) as { detail: AdminSubmissionDetail }).detail;
    expect(adminDetail.questions).toHaveLength(10);

    const myDetailRes = await req(fetch, env, `/api/v1/auth/my-results/${attempt.attemptId}`, {
      token: studentToken,
    });
    expect(myDetailRes.status).toBe(200);
    const myDetail = (await myDetailRes.json()) as StudentSubmissionReviewResponse;
    expect(myDetail.detail?.questions).toHaveLength(10);

    // Legacy v1 full-array snapshot compatibility
    const legacyToken = 'legacy-secret-token';
    const legacyRow = await repo.insertExamAttempt({
      id: 'legacy-attempt-1',
      examId: officialExam.id,
      userId: null,
      attemptTokenHash: await sha256Hex(legacyToken),
      studentName: 'Legacy HS',
      studentEmail: 'legacy@toan1.local',
      studentClass: '12A2',
      studentCode: '099',
      snapshotQuestionsJson: JSON.stringify([
        {
          id: 'q1',
          type: 'mcq',
          question: '1 + 1 = ?',
          option_a: '1',
          option_b: '2',
          option_c: '3',
          option_d: '4',
          correct_option: 'B',
        },
      ]),
      answersJson: '{}',
      startedAt: Math.floor(Date.now() / 1000),
      deadlineAt: null,
      totalPoints: 0,
      attemptNumber: 1,
    });

    const legacyDraft = await req(fetch, env, `/api/v1/exam-attempts/${legacyRow.id}/draft`, {
      method: 'POST',
      body: {
        attemptToken: legacyToken,
        studentName: 'Legacy HS',
        studentClass: '12A2',
        studentCode: '099',
        revision: 0,
        answers: { q1: 'B' },
      },
    });
    expect(legacyDraft.status).toBe(200);

    const legacySubmit = await req(fetch, env, `/api/v1/exam-attempts/${legacyRow.id}/submit`, {
      method: 'POST',
      body: {
        attemptToken: legacyToken,
        studentName: 'Legacy HS',
        studentClass: '12A2',
        studentCode: '099',
        answers: { q1: 'B' },
      },
    });
    expect(legacySubmit.status).toBe(201);
    const legacyResult = ((await legacySubmit.json()) as { result: SubmissionResult }).result;
    expect(legacyResult.correctCount).toBe(1);

    // School lab concurrency: >30 students (45 consecutive starts) from same IP succeed without 429
    for (let i = 1; i <= 45; i += 1) {
      const res = await req(fetch, env, `/api/v1/exams/${officialExam.id}/attempts`, {
        method: 'POST',
        body: {
          studentName: `Thí sinh ${i}`,
          studentClass: '12A3',
          studentCode: String(i).padStart(3, '0'),
        },
      });
      expect(res.status).toBe(201);
    }
  });

  it('stores D1 bank IDs, regenerates is_dynamic questions on every attempt, and hydrates legacy bank exams from D1 with zero external fetches', async () => {
    const repo = createMemoryRepository();
    const rateLimiter = new InMemoryRateLimiter();
    let fetchCalls = 0;
    const mockFetch: typeof fetch = async () => {
      fetchCalls += 1;
      return new Response(JSON.stringify({ error: 'External fetch must not be called' }), {
        status: 500,
      });
    };

    const appFetch = createApiHandler({ repo, rateLimiter, fetchFn: mockFetch });
    const env: Env = {
      APP_ENV: 'test',
      ALLOWED_ORIGIN: 'http://localhost:4321',
      ADMIN_EMAILS: 'admin@toan1.com',
    };

    const adminReg = await req(appFetch, env, '/api/v1/auth/register', {
      method: 'POST',
      body: {
        email: 'admin@toan1.com',
        password: 'password123',
        fullName: 'Admin Bank',
        studentClass: '',
      },
    });
    const adminToken = ((await adminReg.json()) as { token: string }).token;

    // Seed raw dynamic template in D1 for the legacy exam hydration check
    const seededLegacy = await repo.insertBankQuestions([
      {
        id: '19118',
        grade: 'Toán 12',
        chapter: 'Chương 3',
        lesson: 'Khoảng biến thiên',
        type: 'sa',
        question: 'Khoảng biến thiên với độ rộng $!d(2,4,5,7,10)!$ và khởi đầu $!a:10:40!$ là',
        optionA: '',
        optionB: '',
        optionC: '',
        optionD: '',
        correctOption: '{tinh: 5*!d(2,4,5,7,10)!}',
        explanation: '$R = {tinh: !a! + 5*!d!} - !a! = {tinh: 5*!d!}$.',
        difficulty: 'medium',
        isDynamic: true,
        createdBy: null,
      },
    ]);
    const legacyBankId = Number(seededLegacy[0]!.id);

    // 1. Official exam created with raw template from D1 bank
    const createRes = await req(appFetch, env, '/api/v1/admin/exams', {
      method: 'POST',
      token: adminToken,
      body: {
        title: 'Đề ngân hàng động 2 câu',
        grade: 'Lớp 12',
        sourceType: 'bank',
        isOfficialExam: true,
        maxAttempts: 0,
        questions: [
          {
            id: '19106',
            type: 'mcq',
            source_bank: 'd1',
            bank_question_id: 19106,
            is_dynamic: true,
            question: 'Biết $a = !a:10:80!$, chọn giá trị ${tinh: 2*!a!}$.',
            option_a: '${tinh: 2*!a! + 1}$',
            option_b: '${tinh: 2*!a!}$',
            option_c: '${tinh: 2*!a! - 1}$',
            option_d: '${tinh: 2*!a! + 2}$',
            correct_option: 'B',
            explanation: 'Đáp án là ${tinh: 2*!a!}$.',
            source: 'Ngân hàng D1 · Toán 12',
          },
          {
            id: '19117',
            type: 'sa',
            source_bank: 'd1',
            bank_question_id: 19117,
            is_dynamic: true,
            question: 'Tính giá trị $3 \\cdot !k:10:90!$.',
            correct_option: '{tinh: 3*!k!}',
            explanation: 'Kết quả ${tinh: 3*!k!}$.',
            source: 'Ngân hàng D1 · Toán 12',
          },
        ],
      },
    });
    expect(createRes.status).toBe(201);
    const createdExam = ((await createRes.json()) as { exam: AdminExamDetail }).exam;

    // Relational D1 links recorded with bank_question_id & is_dynamic
    const links = await repo.listExamBankQuestions(createdExam.id);
    expect(links).toHaveLength(2);
    expect(links[0]).toMatchObject({
      bankQuestionId: 19106,
      sourceBank: 'd1',
      isDynamic: true,
      questionOrder: 1,
    });
    expect(links[1]).toMatchObject({
      bankQuestionId: 19117,
      sourceBank: 'd1',
      isDynamic: true,
      questionOrder: 2,
    });

    // Two consecutive official attempts must produce materialized questions without raw tokens and vary across attempts
    const seenPrompts = new Set<string>();
    let lastAttempt: SubmissionAttempt | null = null;
    for (let i = 1; i <= 5; i += 1) {
      const startRes = await req(appFetch, env, `/api/v1/exams/${createdExam.id}/attempts`, {
        method: 'POST',
        body: {
          studentName: `HS ${i}`,
          studentClass: '12A1',
          studentCode: `00${i}`,
        },
      });
      expect(startRes.status).toBe(201);
      const { attempt } = (await startRes.json()) as { attempt: SubmissionAttempt };
      lastAttempt = attempt;
      expect(attempt.questions[0]!.question).not.toContain('!a');
      expect(attempt.questions[0]!.question).not.toContain('{tinh:');
      expect(attempt.questions[1]!.question).not.toContain('!k');
      seenPrompts.add(`${attempt.questions[0]!.question}|${attempt.questions[1]!.question}`);
    }
    expect(seenPrompts.size).toBeGreaterThan(1);

    // Resume must return exact same materialized questions for that attempt
    const resumeRes = await req(appFetch, env, `/api/v1/exams/${createdExam.id}/attempts`, {
      method: 'POST',
      body: {
        attemptId: lastAttempt!.attemptId,
        attemptToken: lastAttempt!.attemptToken,
        studentName: 'HS 5',
        studentClass: '12A1',
        studentCode: '005',
        fresh: false,
      },
    });
    expect(resumeRes.status).toBe(200);
    const resumed = ((await resumeRes.json()) as { attempt: SubmissionAttempt }).attempt;
    expect(resumed.questions.map((q) => q.question)).toEqual(
      lastAttempt!.questions.map((q) => q.question),
    );

    // Extract k from lastAttempt q2 (`Tính giá trị $3 \cdot <k>$.`) and verify grading matches that attempt's own value!
    const kMatch = /3\s*\\cdot\s*(\d+)/.exec(lastAttempt!.questions[1]!.question);
    expect(kMatch?.[1]).toBeTruthy();
    const expectedSa = String(3 * Number(kMatch![1]));

    const submitRes = await req(
      appFetch,
      env,
      `/api/v1/exam-attempts/${lastAttempt!.attemptId}/submit`,
      {
        method: 'POST',
        body: {
          attemptToken: lastAttempt!.attemptToken,
          studentName: 'HS 5',
          studentClass: '12A1',
          studentCode: '005',
          answers: {
            [lastAttempt!.questions[0]!.id]: 'B',
            [lastAttempt!.questions[1]!.id]: expectedSa,
          },
        },
      },
    );
    expect(submitRes.status).toBe(201);
    const submitResult = ((await submitRes.json()) as { result: SubmissionResult }).result;
    expect(submitResult.correctCount).toBe(2);

    // 2. Legacy practice exam (without is_dynamic flag) hydrates automatically from D1 with zero external HTTP calls
    const legacyCreateRes = await req(appFetch, env, '/api/v1/admin/exams', {
      method: 'POST',
      token: adminToken,
      body: {
        title: 'Đề cũ từ ngân hàng',
        grade: 'Lớp 12',
        sourceType: 'bank',
        isOfficialExam: false,
        questions: [
          {
            id: String(legacyBankId),
            source_bank: 'd1',
            type: 'sa',
            question: 'Khoảng biến thiên cũ cố định là 10',
            correct_option: '10',
            source: 'Ngân hàng D1 · Toán 12',
          },
        ],
      },
    });
    expect(legacyCreateRes.status).toBe(201);
    const legacyExam = ((await legacyCreateRes.json()) as { exam: AdminExamDetail }).exam;

    const legacyPrompts = new Set<string>();
    let firstPracticeAttempt: SubmissionAttempt | null = null;
    for (let i = 0; i < 6; i += 1) {
      const startPractice = await req(appFetch, env, `/api/v1/exams/${legacyExam.id}/attempts`, {
        method: 'POST',
        body: {},
      });
      expect(startPractice.status).toBe(201);
      const { attempt } = (await startPractice.json()) as { attempt: SubmissionAttempt };
      if (!firstPracticeAttempt) firstPracticeAttempt = attempt;
      expect(attempt.practiceMeta?.[0]?.dynamicSeed).toBeGreaterThan(0);
      expect(attempt.questions[0]!.question).not.toContain('!d');
      expect(attempt.questions[0]!.question).not.toContain('{tinh:');
      legacyPrompts.add(attempt.questions[0]!.question);
    }
    expect(legacyPrompts.size).toBeGreaterThan(1);
    expect(fetchCalls).toBe(0);

    const linksAfterHydrate = await repo.listExamBankQuestions(legacyExam.id);
    expect(linksAfterHydrate).toHaveLength(1);
    expect(linksAfterHydrate[0]).toMatchObject({
      bankQuestionId: legacyBankId,
      sourceBank: 'd1',
      isDynamic: true,
    });

    // Grade first practice attempt deterministically using its dynamicSeed
    const dMatch = /độ rộng\s*\$(\d+)\$/.exec(firstPracticeAttempt!.questions[0]!.question);
    expect(dMatch?.[1]).toBeTruthy();
    const expectedPracticeAns = String(5 * Number(dMatch![1]));
    const practiceGradeRes = await req(
      appFetch,
      env,
      `/api/v1/exams/${legacyExam.id}/practice-grade`,
      {
        method: 'POST',
        body: {
          answers: { [firstPracticeAttempt!.questions[0]!.id]: expectedPracticeAns },
          practiceMeta: firstPracticeAttempt!.practiceMeta,
        },
      },
    );
    expect(practiceGradeRes.status).toBe(200);
    const practiceResult = ((await practiceGradeRes.json()) as { result: SubmissionResult }).result;
    expect(practiceResult.correctCount).toBe(1);
    expect(fetchCalls).toBe(0);
  });

  it('omits questions_json from admin exam summary list, links D1/GV bank questions, and syncs edits safely', async () => {
    const repo = createMemoryRepository();
    const rateLimiter = new InMemoryRateLimiter();
    let fetchCalls = 0;
    const mockFetch: typeof fetch = async () => {
      fetchCalls += 1;
      return new Response(JSON.stringify({ error: 'unexpected fetch' }), { status: 500 });
    };

    const appFetch = createApiHandler({ repo, rateLimiter, fetchFn: mockFetch });
    const env: Env = {
      APP_ENV: 'test',
      ALLOWED_ORIGIN: 'http://localhost:4321',
      ADMIN_EMAILS: 'admin-sync@toan1.com',
    };

    const adminReg = await req(appFetch, env, '/api/v1/auth/register', {
      method: 'POST',
      body: {
        email: 'admin-sync@toan1.com',
        password: 'password123',
        fullName: 'Admin Sync',
        studentClass: '',
      },
    });
    const { token: adminToken } = (await adminReg.json()) as { token: string };

    // 1. Add a question to D1 bank
    const addRes = await req(appFetch, env, '/api/v1/admin/bank', {
      method: 'POST',
      token: adminToken,
      body: {
        scope: 'd1',
        grade: 'Toán 9',
        chapter: 'Học kỳ 1',
        lesson: 'Căn thức',
        questions: [
          {
            type: 'sa',
            question: 'Tính $\\sqrt{16}$ (bản cũ lỗi):',
            correct_option: '4',
            explanation: 'Cũ',
          },
        ],
      },
    });
    expect(addRes.status).toBe(201);
    const bankItemId = ((await addRes.json()) as { items: Array<{ id: string }> }).items[0]!.id;
    const numericBankId = Number(bankItemId);

    // 2. Create a practice exam AND an official exam using that D1 bank question
    const practiceExamRes = await req(appFetch, env, '/api/v1/admin/exams', {
      method: 'POST',
      token: adminToken,
      body: {
        title: 'Đề luyện tập liên kết D1',
        grade: 'Lớp 9',
        sourceType: 'bank',
        isOfficialExam: false,
        questions: [
          {
            id: bankItemId,
            type: 'sa',
            question: 'Tính $\\sqrt{16}$ (bản cũ lỗi):',
            correct_option: '4',
            source_bank: 'd1',
            bank_question_id: numericBankId,
          },
        ],
      },
    });
    expect(practiceExamRes.status).toBe(201);
    const practiceExam = ((await practiceExamRes.json()) as { exam: AdminExamDetail }).exam;

    const officialExamRes = await req(appFetch, env, '/api/v1/admin/exams', {
      method: 'POST',
      token: adminToken,
      body: {
        title: 'Đề chính thức liên kết D1',
        grade: 'Lớp 9',
        sourceType: 'bank',
        isOfficialExam: true,
        maxAttempts: 0,
        questions: [
          {
            id: `d1_${bankItemId}`,
            type: 'sa',
            question: 'Tính $\\sqrt{16}$ (bản cũ lỗi):',
            correct_option: '4',
            source_bank: 'd1',
          },
        ],
      },
    });
    expect(officialExamRes.status).toBe(201);
    const officialExam = ((await officialExamRes.json()) as { exam: AdminExamDetail }).exam;

    // 3. Also create a JSON exam -> auto-imported into D1 & linked automatically
    const jsonExamRes = await req(appFetch, env, '/api/v1/admin/exams', {
      method: 'POST',
      token: adminToken,
      body: {
        title: 'Đề JSON Toán 9 Học kỳ 1',
        grade: 'Lớp 9',
        sourceType: 'json',
        isOfficialExam: false,
        questions: [
          {
            type: 'sa',
            question: 'Câu JSON gốc: $5 + 5 = ?$',
            correct_option: '10',
            dang_toan: 'toan-9-hk1-can-bac-hai-can-bac-ba',
          },
        ],
      },
    });
    expect(jsonExamRes.status).toBe(201);
    const jsonExamBody = (await jsonExamRes.json()) as {
      exam: AdminExamDetail;
      bankImport?: { insertedCount: number };
    };
    expect(jsonExamBody.bankImport?.insertedCount).toBe(1);
    expect(jsonExamBody.exam.questions[0]?.source_bank).toBe('d1');
    const jsonBankId = jsonExamBody.exam.questions[0]?.bank_question_id;
    expect(jsonBankId).toBeGreaterThan(0);

    // 4. Verify GET /api/v1/admin/exams returns summary WITHOUT questions, while /:id includes questions
    const listRes = await req(appFetch, env, '/api/v1/admin/exams', { token: adminToken });
    expect(listRes.status).toBe(200);
    const listBody = (await listRes.json()) as {
      items: Array<Record<string, unknown>>;
    };
    expect(listBody.items).toHaveLength(3);
    for (const item of listBody.items) {
      expect('questions' in item).toBe(false);
    }

    const detailRes = await req(appFetch, env, `/api/v1/admin/exams/${practiceExam.id}`, {
      token: adminToken,
    });
    expect(detailRes.status).toBe(200);
    const detailBody = (await detailRes.json()) as { exam: AdminExamDetail };
    expect(detailBody.exam.questions).toHaveLength(1);

    // Verify D1 links stored in exam_bank_questions without calling external HTTP APIs
    const d1Links = await repo.listExamBankQuestions(officialExam.id);
    expect(d1Links).toEqual([
      expect.objectContaining({
        sourceBank: 'd1',
        bankQuestionId: numericBankId,
        questionOrder: 1,
      }),
    ]);
    expect(fetchCalls).toBe(0);

    // 5. Student submits an attempt on officialExam
    const startOfficial = await req(appFetch, env, `/api/v1/exams/${officialExam.id}/attempts`, {
      method: 'POST',
      body: { studentName: 'HS A', studentClass: '9A', studentCode: '01' },
    });
    expect(startOfficial.status).toBe(201);
    const officialAttempt = ((await startOfficial.json()) as { attempt: SubmissionAttempt })
      .attempt;
    const submitOfficial = await req(
      appFetch,
      env,
      `/api/v1/exam-attempts/${officialAttempt.attemptId}/submit`,
      {
        method: 'POST',
        body: {
          attemptToken: officialAttempt.attemptToken,
          answers: { [officialAttempt.questions[0]!.id]: '4' },
        },
      },
    );
    expect(submitOfficial.status).toBe(201);
    expect(fetchCalls).toBe(0);

    // 6. Edit D1 bank question (default syncLinkedExams=true, includeSubmittedOfficial=false):
    // -> updates practiceExam, skips officialExam because it already has a submitted attempt
    const updateSkipRes = await req(appFetch, env, `/api/v1/admin/bank/${bankItemId}`, {
      method: 'PUT',
      token: adminToken,
      body: {
        grade: 'Toán 9',
        chapter: 'Học kỳ 1',
        lesson: 'Căn thức',
        type: 'sa',
        question: 'Tính $\\sqrt{25}$ (đã sửa đúng):',
        correct_option: '5',
        explanation: 'Mới',
      },
    });
    expect(updateSkipRes.status).toBe(200);
    const updateSkipBody = (await updateSkipRes.json()) as {
      syncSummary?: {
        linkedExamCount: number;
        syncedExamCount: number;
        skippedSubmittedCount: number;
      };
    };
    expect(updateSkipBody.syncSummary).toEqual({
      linkedExamCount: 2,
      syncedExamCount: 1,
      skippedSubmittedCount: 1,
    });

    const practiceAfterSync = (
      (await (
        await req(appFetch, env, `/api/v1/admin/exams/${practiceExam.id}`, { token: adminToken })
      ).json()) as { exam: AdminExamDetail }
    ).exam;
    expect(practiceAfterSync.questions[0]?.question).toBe('Tính $\\sqrt{25}$ (đã sửa đúng):');
    expect(practiceAfterSync.questions[0]?.correct_option).toBe('5');

    const officialStillOld = (
      (await (
        await req(appFetch, env, `/api/v1/admin/exams/${officialExam.id}`, { token: adminToken })
      ).json()) as { exam: AdminExamDetail }
    ).exam;
    expect(officialStillOld.questions[0]?.question).toBe('Tính $\\sqrt{16}$ (bản cũ lỗi):');

    // 7. Edit again with includeSubmittedOfficial=true -> syncs officialExam in-place preserving question id
    const updateForceRes = await req(appFetch, env, `/api/v1/admin/bank/${bankItemId}`, {
      method: 'PUT',
      token: adminToken,
      body: {
        grade: 'Toán 9',
        chapter: 'Học kỳ 1',
        lesson: 'Căn thức',
        type: 'sa',
        question: 'Tính $\\sqrt{36}$ (đồng bộ cả đề chính thức):',
        correct_option: '6',
        includeSubmittedOfficial: true,
      },
    });
    expect(updateForceRes.status).toBe(200);
    const updateForceBody = (await updateForceRes.json()) as {
      syncSummary?: {
        linkedExamCount: number;
        syncedExamCount: number;
        skippedSubmittedCount: number;
      };
    };
    expect(updateForceBody.syncSummary).toEqual({
      linkedExamCount: 2,
      syncedExamCount: 2,
      skippedSubmittedCount: 0,
    });

    const officialAfterForce = (
      (await (
        await req(appFetch, env, `/api/v1/admin/exams/${officialExam.id}`, { token: adminToken })
      ).json()) as { exam: AdminExamDetail }
    ).exam;
    expect(officialAfterForce.questions[0]?.id).toBe(`d1_${bankItemId}`);
    expect(officialAfterForce.questions[0]?.question).toBe(
      'Tính $\\sqrt{36}$ (đồng bộ cả đề chính thức):',
    );
    expect(officialAfterForce.questions[0]?.correct_option).toBe('6');

    // 8. Edit the auto-imported JSON question in D1 bank -> JSON exam updates too
    const updateJsonBankRes = await req(appFetch, env, `/api/v1/admin/bank/${jsonBankId}`, {
      method: 'PUT',
      token: adminToken,
      body: {
        grade: 'Toán 9',
        chapter: 'Học kỳ 1',
        lesson: 'Căn bậc hai & Căn bậc ba',
        type: 'sa',
        question: 'Câu JSON đã sửa: $6 + 6 = ?$',
        correct_option: '12',
      },
    });
    expect(updateJsonBankRes.status).toBe(200);
    const jsonExamAfterSync = (
      (await (
        await req(appFetch, env, `/api/v1/admin/exams/${jsonExamBody.exam.id}`, {
          token: adminToken,
        })
      ).json()) as { exam: AdminExamDetail }
    ).exam;
    expect(jsonExamAfterSync.questions[0]?.question).toBe('Câu JSON đã sửa: $6 + 6 = ?$');
    expect(jsonExamAfterSync.questions[0]?.correct_option).toBe('12');
  });

  it('hardens exam security: strips bank metadata, blocks in-progress my-results leak, masks hidden scores, enforces deadlines/violations/password limits/practiceToken/guest maxAttempts', async () => {
    const { repo, fetch, env } = makeApp();

    const adminReg = await req(fetch, env, '/api/v1/auth/register', {
      method: 'POST',
      body: {
        email: 'admin@toan1.com',
        password: 'password123',
        fullName: 'Admin',
        studentClass: '',
      },
    });
    const adminToken = ((await adminReg.json()) as { token: string }).token;

    const stuReg = await req(fetch, env, '/api/v1/auth/register', {
      method: 'POST',
      body: {
        email: 'hs-sec@toan1.com',
        password: 'password123',
        fullName: 'HS Bảo Mật',
        studentClass: '12A9',
        studentCode: '007',
      },
    });
    const stuToken = ((await stuReg.json()) as { token: string }).token;

    // 1. Official exam with bank metadata, password, hidden results, maxAttempts = 1
    const officialRes = await req(fetch, env, '/api/v1/admin/exams', {
      method: 'POST',
      token: adminToken,
      body: {
        title: 'Đề chính thức bảo mật cao',
        grade: 'Lớp 12',
        isOfficialExam: true,
        showResultsMode: 'never',
        showCorrectAnswers: true,
        maxAttempts: 1,
        timeLimitMinutes: 15,
        password: 'secret-exam-pw',
        questions: [
          {
            type: 'mcq',
            question: '5 + 5 = ?',
            option_a: '9',
            option_b: '10',
            option_c: '11',
            option_d: '12',
            correct_option: 'B',
            explanation: '5 + 5 = 10',
            source_bank: 'd1',
            bank_question_id: 12345,
            source: 'Ngân hàng D1 · Toán 12',
            is_dynamic: false,
            review_notes: 'Nội bộ GV',
            dang_toan: 'Cong hai so',
          },
        ],
      },
    });
    expect(officialRes.status).toBe(201);
    const officialExam = ((await officialRes.json()) as { exam: AdminExamDetail }).exam;

    // Start official attempt as logged-in student
    const startRes = await req(fetch, env, `/api/v1/exams/${officialExam.id}/attempts`, {
      method: 'POST',
      token: stuToken,
      body: {
        password: 'secret-exam-pw',
        studentName: 'HS Bảo Mật',
        studentClass: '12A9',
        studentCode: '007',
      },
    });
    expect(startRes.status).toBe(201);
    const { attempt } = (await startRes.json()) as { attempt: SubmissionAttempt };

    // Verify allowlist strips all internal & answer fields
    const q0 = attempt.questions[0] as unknown as Record<string, unknown>;
    expect(q0.id).toBe('q1');
    expect(q0.type).toBe('mcq');
    expect(q0.question).toBe('5 + 5 = ?');
    expect(q0.option_b).toBe('10');
    for (const forbidden of [
      'correct_option',
      'explanation',
      'bank_question_id',
      'source_bank',
      'source',
      'is_dynamic',
      'review_notes',
      'needs_review',
      'dang_toan',
      'grade',
      'chapter',
      'lesson',
    ]) {
      expect(q0).not.toHaveProperty(forbidden);
    }

    // 2. CRITICAL: /my-results/:id must reject in_progress attempts with 403
    const inProgressReview = await req(fetch, env, `/api/v1/auth/my-results/${attempt.attemptId}`, {
      token: stuToken,
    });
    expect(inProgressReview.status).toBe(403);

    // 3. Official draft locks after tab_switch_count >= 3
    const thirdViolationDraft = await req(
      fetch,
      env,
      `/api/v1/exam-attempts/${attempt.attemptId}/draft`,
      {
        method: 'POST',
        body: {
          attemptToken: attempt.attemptToken,
          studentName: 'HS Bảo Mật',
          studentClass: '12A9',
          studentCode: '007',
          tabSwitchCount: 3,
          revision: 0,
          answers: { q1: 'B' },
        },
      },
    );
    expect(thirdViolationDraft.status).toBe(200);

    const blockedAfterViolation = await req(
      fetch,
      env,
      `/api/v1/exam-attempts/${attempt.attemptId}/draft`,
      {
        method: 'POST',
        body: {
          attemptToken: attempt.attemptToken,
          studentName: 'HS Bảo Mật',
          studentClass: '12A9',
          studentCode: '007',
          revision: 1,
          answers: { q1: 'A' },
        },
      },
    );
    expect(blockedAfterViolation.status).toBe(403);

    // Submit and verify showResultsMode: 'never' masks scores in BOTH /my-results and /my-results/:id
    const submitRes = await req(fetch, env, `/api/v1/exam-attempts/${attempt.attemptId}/submit`, {
      method: 'POST',
      body: {
        attemptToken: attempt.attemptToken,
        studentName: 'HS Bảo Mật',
        studentClass: '12A9',
        studentCode: '007',
        tabSwitchCount: 3,
        answers: { q1: 'B' },
      },
    });
    expect(submitRes.status).toBe(201);
    const submitBody = (await submitRes.json()) as { result: SubmissionResult };
    expect(submitBody.result.hidden).toBe(true);
    expect(submitBody.result.score).toBe(0);

    const myListRes = await req(fetch, env, '/api/v1/auth/my-results', { token: stuToken });
    expect(myListRes.status).toBe(200);
    const myList = (await myListRes.json()) as {
      items: Array<{
        id: string;
        score: number;
        totalPoints: number;
        percentage: number;
        correctCount: number;
        wrongCount: number;
        unansweredCount: number;
      }>;
    };
    const hiddenSummary = myList.items.find((i) => i.id === attempt.attemptId)!;
    expect(hiddenSummary.score).toBe(0);
    expect(hiddenSummary.totalPoints).toBe(0);
    expect(hiddenSummary.percentage).toBe(0);
    expect(hiddenSummary.correctCount).toBe(0);
    expect(hiddenSummary.wrongCount).toBe(0);
    expect(hiddenSummary.unansweredCount).toBe(0);

    const myDetailRes = await req(fetch, env, `/api/v1/auth/my-results/${attempt.attemptId}`, {
      token: stuToken,
    });
    expect(myDetailRes.status).toBe(200);
    const myDetail = (await myDetailRes.json()) as StudentSubmissionReviewResponse;
    expect(myDetail.hidden).toBe(true);
    expect(myDetail.submission.score).toBe(0);
    expect(myDetail.submission.totalPoints).toBe(0);
    expect(myDetail.submission.percentage).toBe(0);
    expect(myDetail.submission.correctCount).toBe(0);
    expect(myDetail.submission.wrongCount).toBe(0);
    expect(myDetail.submission.unansweredCount).toBe(0);

    // 4. Server-side deadline enforcement (draft blocked, late submit uses saved draft, expired resume auto-finalizes)
    const nowSec = Math.floor(Date.now() / 1000);
    const lateToken = 'late-attempt-token';
    await repo.insertExamAttempt({
      id: 'late-attempt-1',
      examId: officialExam.id,
      userId: null,
      attemptTokenHash: await sha256Hex(lateToken),
      studentName: 'HS Trễ Giờ',
      studentEmail: 'late@toan1.local',
      studentClass: '12A9',
      studentCode: '088',
      snapshotQuestionsJson: JSON.stringify([
        {
          id: 'q1',
          type: 'mcq',
          question: '5 + 5 = ?',
          option_a: '9',
          option_b: '10',
          option_c: '11',
          option_d: '12',
          correct_option: 'B',
        },
      ]),
      answersJson: JSON.stringify({ q1: 'A' }), // saved wrong answer
      startedAt: nowSec - 1000,
      deadlineAt: nowSec - 120, // expired > 60s grace
      totalPoints: 0,
      attemptNumber: 1,
    });

    const lateDraftRes = await req(fetch, env, '/api/v1/exam-attempts/late-attempt-1/draft', {
      method: 'POST',
      body: {
        attemptToken: lateToken,
        studentName: 'HS Trễ Giờ',
        studentClass: '12A9',
        studentCode: '088',
        answers: { q1: 'B' },
      },
    });
    expect(lateDraftRes.status).toBe(403);

    const lateSubmitRes = await req(fetch, env, '/api/v1/exam-attempts/late-attempt-1/submit', {
      method: 'POST',
      body: {
        attemptToken: lateToken,
        studentName: 'HS Trễ Giờ',
        studentClass: '12A9',
        studentCode: '088',
        answers: { q1: 'B' }, // attempting to sneak right answer after deadline
      },
    });
    expect(lateSubmitRes.status).toBe(201);
    const lateAdminDetail = (
      (await (
        await req(fetch, env, '/api/v1/admin/results/late-attempt-1', { token: adminToken })
      ).json()) as { detail: AdminSubmissionDetail }
    ).detail;
    // Server graded the saved draft ('A' = wrong), not the late payload ('B')
    expect(lateAdminDetail.answers.q1).toBe('A');
    expect(lateAdminDetail.submission.correctCount).toBe(0);
    expect(lateAdminDetail.submission.timeSpentSeconds).toBe(880); // capped at deadline - startedAt

    // Expired resume auto-finalizes
    const expiredResumeToken = 'expired-resume-token';
    await repo.insertExamAttempt({
      id: 'expired-resume-1',
      examId: officialExam.id,
      userId: null,
      attemptTokenHash: await sha256Hex(expiredResumeToken),
      studentName: 'HS Resume',
      studentEmail: 'resume@toan1.local',
      studentClass: '12A9',
      studentCode: '089',
      snapshotQuestionsJson: JSON.stringify([
        {
          id: 'q1',
          type: 'mcq',
          question: '5 + 5 = ?',
          option_a: '9',
          option_b: '10',
          option_c: '11',
          option_d: '12',
          correct_option: 'B',
        },
      ]),
      answersJson: JSON.stringify({ q1: 'B' }),
      startedAt: nowSec - 900,
      deadlineAt: nowSec - 90,
      totalPoints: 0,
      attemptNumber: 1,
    });
    const resumedExpired = await req(fetch, env, `/api/v1/exams/${officialExam.id}/attempts`, {
      method: 'POST',
      body: {
        attemptId: 'expired-resume-1',
        attemptToken: expiredResumeToken,
        studentName: 'HS Resume',
        studentClass: '12A9',
        studentCode: '089',
        fresh: false,
      },
    });
    expect(resumedExpired.status).toBe(200);
    const resumedAttempt = ((await resumedExpired.json()) as { attempt: SubmissionAttempt })
      .attempt;
    expect(resumedAttempt.submitted).toBe(true);
    expect(resumedAttempt.result).not.toBeNull();
    expect(resumedAttempt.result?.timeSpentSeconds).toBe(810);

    // 5. Guest maxAttempts enforcement by (studentCode, studentClass)
    const guestExamRes = await req(fetch, env, '/api/v1/admin/exams', {
      method: 'POST',
      token: adminToken,
      body: {
        title: 'Đề chính thức giới hạn lượt khách',
        grade: 'Lớp 12',
        isOfficialExam: true,
        maxAttempts: 1,
        questions: [{ type: 'sa', question: '1+1=?', correct_option: '2' }],
      },
    });
    const guestExam = ((await guestExamRes.json()) as { exam: AdminExamDetail }).exam;
    const gStart1 = await req(fetch, env, `/api/v1/exams/${guestExam.id}/attempts`, {
      method: 'POST',
      body: { studentName: 'Khách A', studentClass: '12C1', studentCode: '015' },
    });
    expect(gStart1.status).toBe(201);
    const gAttempt1 = ((await gStart1.json()) as { attempt: SubmissionAttempt }).attempt;
    const gSubmit1 = await req(fetch, env, `/api/v1/exam-attempts/${gAttempt1.attemptId}/submit`, {
      method: 'POST',
      body: {
        attemptToken: gAttempt1.attemptToken,
        studentName: 'Khách A',
        studentClass: '12C1',
        studentCode: '015',
        answers: { q1: '2' },
      },
    });
    expect(gSubmit1.status).toBe(201);

    const gStart2 = await req(fetch, env, `/api/v1/exams/${guestExam.id}/attempts`, {
      method: 'POST',
      body: { studentName: 'Khách A', studentClass: '12c1', studentCode: '015' },
    });
    expect(gStart2.status).toBe(403);

    // 6. Password-protected practice exam enforces practiceToken & openAt on /practice-grade
    const pwPracticeRes = await req(fetch, env, '/api/v1/admin/exams', {
      method: 'POST',
      token: adminToken,
      body: {
        title: 'Thực hành có mật khẩu',
        grade: 'Lớp 12',
        isOfficialExam: false,
        password: 'practice-pw',
        questions: [{ type: 'sa', question: '2+3=?', correct_option: '5' }],
      },
    });
    const pwPracticeExam = ((await pwPracticeRes.json()) as { exam: AdminExamDetail }).exam;

    const pStart = await req(fetch, env, `/api/v1/exams/${pwPracticeExam.id}/attempts`, {
      method: 'POST',
      body: { password: 'practice-pw' },
    });
    expect(pStart.status).toBe(201);
    const pAttempt = ((await pStart.json()) as { attempt: SubmissionAttempt }).attempt;
    expect(pAttempt.practiceMode).toBe(true);
    expect(pAttempt.attemptToken.length).toBeGreaterThan(10);

    const missingTokenGrade = await req(
      fetch,
      env,
      `/api/v1/exams/${pwPracticeExam.id}/practice-grade`,
      {
        method: 'POST',
        body: { answers: { q1: '5' }, practiceMeta: pAttempt.practiceMeta },
      },
    );
    expect(missingTokenGrade.status).toBe(403);

    const wrongTokenGrade = await req(
      fetch,
      env,
      `/api/v1/exams/${pwPracticeExam.id}/practice-grade`,
      {
        method: 'POST',
        body: {
          answers: { q1: '5' },
          practiceMeta: pAttempt.practiceMeta,
          practiceToken: 'wrong-token',
        },
      },
    );
    expect(wrongTokenGrade.status).toBe(403);

    const validTokenGrade = await req(
      fetch,
      env,
      `/api/v1/exams/${pwPracticeExam.id}/practice-grade`,
      {
        method: 'POST',
        body: {
          answers: { q1: '5' },
          practiceMeta: pAttempt.practiceMeta,
          practiceToken: pAttempt.attemptToken,
        },
      },
    );
    expect(validTokenGrade.status).toBe(200);

    // Scheduled practice exam blocks /practice-grade before openAt
    const futurePracticeRes = await req(fetch, env, '/api/v1/admin/exams', {
      method: 'POST',
      token: adminToken,
      body: {
        title: 'Thực hành chưa mở',
        grade: 'Lớp 12',
        isOfficialExam: false,
        openAt: new Date(Date.now() + 3600_000).toISOString(),
        questions: [{ type: 'sa', question: '1+2=?', correct_option: '3' }],
      },
    });
    const futurePractice = ((await futurePracticeRes.json()) as { exam: AdminExamDetail }).exam;
    const earlyGrade = await req(fetch, env, `/api/v1/exams/${futurePractice.id}/practice-grade`, {
      method: 'POST',
      body: { answers: { q1: '3' }, practiceMeta: [{ id: 'q1', sourceIndex: 0 }] },
    });
    expect(earlyGrade.status).toBe(403);

    // 7. Password brute-force rate limit blocks after 15 failures (returns 429 on subsequent tries, even if correct)
    for (let i = 1; i <= 15; i += 1) {
      const fail = await req(fetch, env, `/api/v1/exams/${pwPracticeExam.id}/attempts`, {
        method: 'POST',
        body: { password: `wrong-${i}` },
      });
      expect(fail.status).toBe(403);
    }
    const rateLimitedFail = await req(fetch, env, `/api/v1/exams/${pwPracticeExam.id}/attempts`, {
      method: 'POST',
      body: { password: 'wrong-16' },
    });
    expect(rateLimitedFail.status).toBe(429);
    const blockedEvenIfCorrect = await req(
      fetch,
      env,
      `/api/v1/exams/${pwPracticeExam.id}/attempts`,
      {
        method: 'POST',
        body: { password: 'practice-pw' },
      },
    );
    expect(blockedEvenIfCorrect.status).toBe(429);
  });

  it('enforces Admin-only access on D1 taxonomy manager and supports rename, reorder, move, and merge', async () => {
    const { fetch, env } = makeApp();

    // Bootstrap Admin + Teacher
    const adminReg = await req(fetch, env, '/api/v1/auth/register', {
      method: 'POST',
      body: {
        email: 'admin-tax@toan1.com',
        password: 'password123',
        fullName: 'Admin Taxonomy',
        studentClass: '',
      },
    });
    expect(adminReg.status).toBe(201);
    const { token: adminToken } = (await adminReg.json()) as { token: string };

    await req(fetch, env, '/api/v1/admin/users', {
      method: 'POST',
      token: adminToken,
      body: {
        email: 'gv-tax@toan1.com',
        password: 'password123',
        fullName: 'GV Taxonomy',
        role: 'teacher',
      },
    });
    const tLogin = await req(fetch, env, '/api/v1/auth/login', {
      method: 'POST',
      body: { email: 'gv-tax@toan1.com', password: 'password123' },
    });
    const { token: teacherToken } = (await tLogin.json()) as { token: string };

    // Seed questions across chapters, lessons, and a duplicate-style lesson
    const seed1 = await req(fetch, env, '/api/v1/admin/bank', {
      method: 'POST',
      token: adminToken,
      body: {
        scope: 'd1',
        grade: 'Toán 12',
        chapter: 'Đề thi 12',
        lesson: 'HK1 Toán 12',
        questionType: 'Đề số 1 - HK1 Toán 12',
        questions: [{ type: 'sa', question: 'Câu 1 HK1', correct_option: '1' }],
      },
    });
    expect(seed1.status).toBe(201);

    const seed2 = await req(fetch, env, '/api/v1/admin/bank', {
      method: 'POST',
      token: adminToken,
      body: {
        scope: 'd1',
        grade: 'Toán 12',
        chapter: 'Đề thi 12',
        lesson: 'HK1 Toán 12 (bản cũ)',
        questionType: 'Tổng hợp Đề HK1 Toán 12',
        questions: [{ type: 'sa', question: 'Câu 2 HK1', correct_option: '2' }],
      },
    });
    expect(seed2.status).toBe(201);

    const seed3 = await req(fetch, env, '/api/v1/admin/bank', {
      method: 'POST',
      token: adminToken,
      body: {
        scope: 'd1',
        grade: 'Toán 12',
        chapter: 'Đề thi 12',
        lesson: 'HK2 Toán 12',
        questionType: 'Đề số 1 - HK2 Toán 12',
        questions: [{ type: 'sa', question: 'Câu 1 HK2', correct_option: '3' }],
      },
    });
    expect(seed3.status).toBe(201);

    const seed4 = await req(fetch, env, '/api/v1/admin/bank', {
      method: 'POST',
      token: adminToken,
      body: {
        scope: 'd1',
        grade: 'Toán 12',
        chapter: 'Chương Khác',
        lesson: 'Bài Khác',
        questionType: 'Dạng Khác',
        questions: [{ type: 'sa', question: 'Câu khác', correct_option: '4' }],
      },
    });
    expect(seed4.status).toBe(201);

    interface HierNode {
      id: number;
      name: string;
      question_count: number;
      chapters: Array<{
        id: number;
        name: string;
        question_count: number;
        lessons: Array<{
          id: number;
          name: string;
          question_count: number;
          question_types: Array<{ id: number; name: string; question_count: number }>;
        }>;
      }>;
    }

    const fetchHier = async () => {
      const r = await req(fetch, env, '/api/v1/quizbank/hierarchy?nocache=1');
      expect(r.status).toBe(200);
      return ((await r.json()) as { data: HierNode[] }).data;
    };

    let hier = await fetchHier();
    const subj12 = hier.find((s) => s.name === 'Toán 12')!;
    const chExam = subj12.chapters.find((c) => c.name === 'Đề thi 12')!;
    const chOther = subj12.chapters.find((c) => c.name === 'Chương Khác')!;
    const lHk1Keep = chExam.lessons.find((l) => l.name === 'HK1 Toán 12')!;
    const lHk1Dup = chExam.lessons.find((l) => l.name === 'HK1 Toán 12 (bản cũ)')!;
    const lHk2 = chExam.lessons.find((l) => l.name === 'HK2 Toán 12')!;

    // Teacher is blocked (403) on all taxonomy endpoints
    for (const call of [
      {
        method: 'PATCH',
        path: `/api/v1/admin/bank/taxonomy/lesson/${lHk1Keep.id}`,
        body: { name: 'Hack' },
      },
      {
        method: 'POST',
        path: '/api/v1/admin/bank/taxonomy/reorder',
        body: { level: 'lesson', parentId: chExam.id, orderedIds: [lHk2.id, lHk1Keep.id] },
      },
      {
        method: 'POST',
        path: '/api/v1/admin/bank/taxonomy/move',
        body: { level: 'lesson', id: lHk2.id, targetParentId: chOther.id },
      },
      {
        method: 'POST',
        path: '/api/v1/admin/bank/taxonomy/merge',
        body: { level: 'lesson', sourceId: lHk1Dup.id, targetId: lHk1Keep.id },
      },
    ]) {
      const forbidden = await req(fetch, env, call.path, {
        method: call.method,
        token: teacherToken,
        body: call.body,
      });
      expect(forbidden.status).toBe(403);
    }

    // 1. Admin reorders HK2 before HK1
    const reorderRes = await req(fetch, env, '/api/v1/admin/bank/taxonomy/reorder', {
      method: 'POST',
      token: adminToken,
      body: {
        level: 'lesson',
        parentId: chExam.id,
        orderedIds: [lHk2.id, lHk1Keep.id, lHk1Dup.id],
      },
    });
    expect(reorderRes.status).toBe(200);
    hier = await fetchHier();
    const chExamAfterReorder = hier
      .find((s) => s.name === 'Toán 12')!
      .chapters.find((c) => c.id === chExam.id)!;
    expect(chExamAfterReorder.lessons[0]?.id).toBe(lHk2.id);

    // 2. Admin merges duplicate lesson into lHk1Keep
    const mergeRes = await req(fetch, env, '/api/v1/admin/bank/taxonomy/merge', {
      method: 'POST',
      token: adminToken,
      body: { level: 'lesson', sourceId: lHk1Dup.id, targetId: lHk1Keep.id },
    });
    expect(mergeRes.status).toBe(200);
    expect(((await mergeRes.json()) as { movedQuestions: number }).movedQuestions).toBe(1);

    hier = await fetchHier();
    const chExamAfterMerge = hier
      .find((s) => s.name === 'Toán 12')!
      .chapters.find((c) => c.id === chExam.id)!;
    expect(chExamAfterMerge.lessons.some((l) => l.id === lHk1Dup.id)).toBe(false);
    const mergedKeep = chExamAfterMerge.lessons.find((l) => l.id === lHk1Keep.id)!;
    expect(mergedKeep.question_count).toBe(2);

    // 3. Admin renames lesson
    const renameRes = await req(fetch, env, `/api/v1/admin/bank/taxonomy/lesson/${lHk1Keep.id}`, {
      method: 'PATCH',
      token: adminToken,
      body: { name: 'Học kỳ 1 Toán 12' },
    });
    expect(renameRes.status).toBe(200);

    // 4. Admin moves HK2 to Chương Khác
    const moveRes = await req(fetch, env, '/api/v1/admin/bank/taxonomy/move', {
      method: 'POST',
      token: adminToken,
      body: { level: 'lesson', id: lHk2.id, targetParentId: chOther.id },
    });
    expect(moveRes.status).toBe(200);

    hier = await fetchHier();
    const subjAfter = hier.find((s) => s.name === 'Toán 12')!;
    const chExamFinal = subjAfter.chapters.find((c) => c.id === chExam.id)!;
    const chOtherFinal = subjAfter.chapters.find((c) => c.id === chOther.id)!;
    expect(chExamFinal.lessons.map((l) => l.name)).toEqual(['Học kỳ 1 Toán 12']);
    expect(chOtherFinal.lessons.some((l) => l.id === lHk2.id)).toBe(true);
    expect(chOtherFinal.question_count).toBe(2);
  });
});
