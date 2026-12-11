import { describe, expect, it } from 'vitest';
import type {
  AdminExamDetail,
  AdminSubmissionDetail,
  PublicExamSummary,
  PublicUser,
  SubmissionAttempt,
  SubmissionResult,
} from '@toan1/shared';
import { createApiHandler, type Env } from './index.js';
import { InMemoryRateLimiter } from './middleware/rate-limit.js';
import { createMemoryRepository } from './repositories/memory-repository.js';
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
});
