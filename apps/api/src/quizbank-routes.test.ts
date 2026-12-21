import { describe, expect, it } from 'vitest';
import { InMemoryRateLimiter } from './middleware/rate-limit.js';
import { createMemoryRepository } from './repositories/memory-repository.js';
import { createApiHandler, type Env } from './index.js';
import { TEACHER_PRIVATE_BANK_SOURCE } from '@toan1/shared';

function makeQuizBankTestApp() {
  const repo = createMemoryRepository();
  const rateLimiter = new InMemoryRateLimiter();
  const handler = createApiHandler({ repo, rateLimiter });
  const env: Env = {
    APP_ENV: 'test',
    ALLOWED_ORIGIN: 'http://localhost:4321',
  };
  return { handler, env, repo };
}

describe('QuizBank D1 routes', () => {
  it('serves hierarchy, stats, search, question-types pagination, single lookup, and random pick from D1 repo while excluding teacher_private questions', async () => {
    const { handler, env, repo } = makeQuizBankTestApp();

    const inserted = await repo.insertBankQuestions([
      {
        grade: 'Toán 12',
        chapter: 'Chương 1',
        lesson: 'Bài 1',
        questionType: 'Cực trị',
        questionTypeId: 194,
        type: 'mcq',
        question: 'Tìm cực trị hàm số bậc ba',
        optionA: '1',
        optionB: '2',
        optionC: '3',
        optionD: '4',
        correctOption: 'B',
        explanation: 'Giải chi tiết',
        difficulty: 'easy',
        createdBy: null,
      },
      {
        grade: 'Toán 12',
        chapter: 'Chương 1',
        lesson: 'Bài 1',
        questionType: 'Cực trị',
        questionTypeId: 194,
        type: 'sa',
        question: 'Tính tích phân với !a:2:5!',
        optionA: '',
        optionB: '',
        optionC: '',
        optionD: '',
        correctOption: '{tinh: 2*!a!}',
        explanation: 'Đáp án động',
        difficulty: 'hard',
        isDynamic: true,
        createdBy: null,
      },
      {
        grade: 'Toán 12',
        chapter: 'Chương Riêng',
        lesson: 'Bài Riêng',
        questionType: 'Dạng Riêng',
        questionTypeId: 999,
        type: 'mcq',
        question: 'Câu hỏi riêng tư của giáo viên',
        optionA: 'A',
        optionB: 'B',
        optionC: 'C',
        optionD: 'D',
        correctOption: 'A',
        explanation: '',
        difficulty: 'medium',
        source: TEACHER_PRIVATE_BANK_SOURCE,
        createdBy: 'teacher-1',
      },
    ]);

    const subjRes = await handler(
      new Request('https://example.local/api/v1/quizbank/subjects', {
        headers: { Origin: 'http://localhost:4321' },
      }),
      env,
    );
    expect(subjRes.status).toBe(200);
    expect(subjRes.headers.get('access-control-allow-origin')).toBe('http://localhost:4321');
    expect(subjRes.headers.get('cache-control')).toBe('public, max-age=120, s-maxage=300');

    const subjNoCacheRes = await handler(
      new Request('https://example.local/api/v1/quizbank/subjects?nocache=1'),
      env,
    );
    expect(subjNoCacheRes.headers.get('cache-control')).toBe('no-store');
    const subjectsBody = (await subjRes.json()) as {
      data: Array<{ id: number; name: string; question_count: number }>;
    };
    expect(subjectsBody.data).toHaveLength(1);
    expect(subjectsBody.data[0]?.name).toBe('Toán 12');
    expect(subjectsBody.data[0]?.question_count).toBe(2);

    const subjectId = subjectsBody.data[0]!.id;
    const chapRes = await handler(
      new Request(`https://example.local/api/v1/quizbank/subjects/${subjectId}/chapters`),
      env,
    );
    expect(chapRes.status).toBe(200);
    const chapters = ((await chapRes.json()) as { data: Array<{ id: number; name: string }> }).data;
    expect(chapters).toHaveLength(1);
    expect(chapters[0]?.name).toBe('Chương 1');

    const lessonRes = await handler(
      new Request(`https://example.local/api/v1/quizbank/chapters/${chapters[0]!.id}/lessons`),
      env,
    );
    expect(lessonRes.status).toBe(200);
    const lessons = ((await lessonRes.json()) as { data: Array<{ id: number; name: string }> })
      .data;
    expect(lessons).toHaveLength(1);

    const qtRes = await handler(
      new Request(`https://example.local/api/v1/quizbank/lessons/${lessons[0]!.id}/question-types`),
      env,
    );
    expect(qtRes.status).toBe(200);
    const qtypes = ((await qtRes.json()) as { data: Array<{ id: number; name: string }> }).data;
    expect(qtypes[0]?.id).toBe(194);

    const statsRes = await handler(
      new Request('https://example.local/api/v1/quizbank/questions/stats'),
      env,
    );
    expect(statsRes.status).toBe(200);
    const statsBody = (await statsRes.json()) as {
      data: { total_questions: number; by_type: { mcq: number; sa: number } };
    };
    expect(statsBody.data.total_questions).toBe(2);
    expect(statsBody.data.by_type.mcq).toBe(1);
    expect(statsBody.data.by_type.sa).toBe(1);

    const searchRes = await handler(
      new Request(
        'https://example.local/api/v1/quizbank/questions/search?q=t%C3%ADch+ph%C3%A2n&difficulty=hard&is_dynamic=true&page=1&per_page=999',
      ),
      env,
    );
    expect(searchRes.status).toBe(200);
    const searchBody = (await searchRes.json()) as {
      data: Array<{ id: number; question_text: string }>;
      pagination: { total: number; per_page: number };
      by_type: { mcq: number; sa: number };
    };
    expect(searchBody.data).toHaveLength(1);
    expect(searchBody.pagination.total).toBe(1);
    expect(searchBody.pagination.per_page).toBe(100);
    expect(searchBody.by_type.sa).toBe(1);

    const qtQuestionsRes = await handler(
      new Request(
        'https://example.local/api/v1/quizbank/question-types/194/questions?page=1&per_page=50&type=mcq',
      ),
      env,
    );
    expect(qtQuestionsRes.status).toBe(200);
    const qtBody = (await qtQuestionsRes.json()) as {
      data: Array<{ type: string }>;
      by_type: { mcq: number; sa: number };
      pagination: { total: number };
    };
    expect(qtBody.data).toHaveLength(1);
    expect(qtBody.data[0]?.type).toBe('mcq');
    expect(qtBody.by_type.mcq).toBe(1);
    expect(qtBody.by_type.sa).toBe(1);
    expect(qtBody.pagination.total).toBe(1);

    const singleRes = await handler(
      new Request(`https://example.local/api/v1/quizbank/questions/${inserted[0]!.id}`),
      env,
    );
    expect(singleRes.status).toBe(200);

    const privateSingleRes = await handler(
      new Request(`https://example.local/api/v1/quizbank/questions/${inserted[2]!.id}`),
      env,
    );
    expect(privateSingleRes.status).toBe(404);

    const randomRes = await handler(
      new Request('https://example.local/api/v1/quizbank/questions/random', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          question_type_ids: [194],
          count: 5,
        }),
      }),
      env,
    );
    expect(randomRes.status).toBe(200);
    const randomBody = (await randomRes.json()) as { data: unknown[] };
    expect(randomBody.data).toHaveLength(2);
  });

  it('rejects non-numeric IDs and returns 404 for missing questions', async () => {
    const { handler, env } = makeQuizBankTestApp();

    const badIdRes = await handler(
      new Request('https://example.local/api/v1/quizbank/subjects/abc/chapters'),
      env,
    );
    expect(badIdRes.status).toBe(404);

    const missingRes = await handler(
      new Request('https://example.local/api/v1/quizbank/questions/999999'),
      env,
    );
    expect(missingRes.status).toBe(404);
  });
});
