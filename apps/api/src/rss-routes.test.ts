import { describe, expect, it } from 'vitest';
import type { AdminExamDetail } from '@toan1/shared';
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
    PUBLIC_SITE_URL: 'https://toan1.com',
  };
  return { repo, fetch, env };
}

async function req(
  fetchFn: ReturnType<typeof createApiHandler>,
  env: Env,
  path: string,
  options: { method?: string; token?: string; body?: unknown } = {},
) {
  const headers: Record<string, string> = {};
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  if (options.body !== undefined) headers['content-type'] = 'application/json';
  return fetchFn(
    new Request(`http://localhost:8787${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    }),
    env,
  );
}

describe('Exam RSS routes (/api/v1/rss/exams.xml & /thi-toan/rss.xml)', () => {
  it('returns valid empty RSS 2.0 XML when no public practice exams exist', async () => {
    const { fetch, env } = makeApp();
    const res = await req(fetch, env, '/api/v1/rss/exams.xml');
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('application/rss+xml; charset=utf-8');
    expect(res.headers.get('cache-control')).toBe('public, max-age=300, s-maxage=300');

    const xml = await res.text();
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain('<rss version="2.0"');
    expect(xml).toContain('<language>vi</language>');
    expect(xml).not.toContain('<item>');
  });

  it('includes only published public practice exams, escapes XML, filters by grade, respects limit, and supports HEAD', async () => {
    const { fetch, env } = makeApp();
    const regRes = await req(fetch, env, '/api/v1/auth/register', {
      method: 'POST',
      body: {
        email: 'admin@toan1.com',
        password: 'Password123!',
        fullName: 'Thầy Admin',
      },
    });
    expect(regRes.status).toBe(201);
    const adminToken = ((await regRes.json()) as { token: string }).token;

    const sampleQuestion = [
      {
        type: 'mcq',
        question: '1 + 1 = ?',
        option_a: '1',
        option_b: '2',
        option_c: '3',
        option_d: '4',
        correct_option: 'B',
      },
    ];

    const createExam = async (body: Record<string, unknown>) => {
      const res = await req(fetch, env, '/api/v1/admin/exams', {
        method: 'POST',
        token: adminToken,
        body: { questions: sampleQuestion, ...body },
      });
      expect(res.status).toBe(201);
      return ((await res.json()) as { exam: AdminExamDetail }).exam;
    };

    const practiceGrade9 = await createExam({
      title: 'Đề A & B <Toán> "9"',
      description: 'Ôn tập HK1 lớp 9',
      grade: 'Lớp 9',
      isOfficialExam: false,
      status: 'published',
      isPublic: true,
      timeLimitMinutes: 45,
    });
    const practiceGrade12 = await createExam({
      title: 'Đề luyện tập Toán 12',
      grade: 'Lớp 12',
      isOfficialExam: false,
      status: 'published',
      isPublic: true,
    });
    const officialExam = await createExam({
      title: 'Ca thi chính thức HK1',
      grade: 'Lớp 12',
      isOfficialExam: true,
      status: 'published',
      isPublic: true,
    });
    const draftExam = await createExam({
      title: 'Đề nháp chưa xuất bản',
      grade: 'Lớp 9',
      isOfficialExam: false,
      status: 'draft',
      isPublic: true,
    });
    const privateExam = await createExam({
      title: 'Đề riêng tư',
      grade: 'Lớp 9',
      isOfficialExam: false,
      status: 'published',
      isPublic: false,
    });

    const rssRes = await req(fetch, env, '/api/v1/rss/exams.xml');
    expect(rssRes.status).toBe(200);
    expect(rssRes.headers.get('content-type')).toBe('application/rss+xml; charset=utf-8');
    expect(rssRes.headers.get('cache-control')).toBe('public, max-age=300, s-maxage=300');
    const xml = await rssRes.text();

    expect(xml).toContain('Đề A &amp; B &lt;Toán&gt; &quot;9&quot;');
    expect(xml).toContain(
      `https://toan1.com/thi-toan/lam-bai/?slug=${encodeURIComponent(practiceGrade9.slug)}`,
    );
    expect(xml).toContain(practiceGrade12.title);
    expect(xml).toContain(
      `https://toan1.com/thi-toan/lam-bai/?slug=${encodeURIComponent(practiceGrade12.slug)}`,
    );
    expect(xml).toContain('<dc:creator>Thầy Admin</dc:creator>');
    expect(xml).toContain('<category>Lớp 9</category>');
    expect(xml).toContain('<category>Đề thi Toán</category>');
    expect(xml).toContain('<pubDate>');

    expect(xml).not.toContain(officialExam.title);
    expect(xml).not.toContain(draftExam.title);
    expect(xml).not.toContain(privateExam.title);

    const gradeRes = await req(fetch, env, '/thi-toan/rss.xml?grade=L%E1%BB%9Bp%209');
    expect(gradeRes.status).toBe(200);
    const gradeXml = await gradeRes.text();
    expect(gradeXml).toContain(
      '<atom:link href="https://toan1.com/thi-toan/rss.xml?grade=L%E1%BB%9Bp%209" rel="self" type="application/rss+xml" />',
    );
    expect(gradeXml).toContain('Đề A &amp; B &lt;Toán&gt; &quot;9&quot;');
    expect(gradeXml).not.toContain(practiceGrade12.title);

    const limitRes = await req(fetch, env, '/api/v1/rss/exams.xml?limit=1');
    const limitXml = await limitRes.text();
    const itemMatches = limitXml.match(/<item>/g) ?? [];
    expect(itemMatches).toHaveLength(1);

    const headRes = await req(fetch, env, '/thi-toan/rss.xml', { method: 'HEAD' });
    expect(headRes.status).toBe(200);
    expect(headRes.headers.get('content-type')).toBe('application/rss+xml; charset=utf-8');
    expect(await headRes.text()).toBe('');
  });
});
