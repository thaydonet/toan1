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
});
