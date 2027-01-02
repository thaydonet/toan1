import { expect, test } from '@playwright/test';
import { createApiHandler } from '../../apps/api/src/index';
import { createMemoryRepository } from '../../apps/api/src/repositories/memory-repository';
import { sha256Hex } from '../../apps/api/src/services/auth-service';

test.beforeEach(async ({ page }) => {
  const repo = createMemoryRepository();
  const handle = createApiHandler({ repo });
  await repo.insertExam({
    id: 'exam-e2e',
    slug: 'kiem-tra-e2e',
    title: 'Bài thi thử E2E',
    description: '',
    grade: 'Lớp 1',
    subject: 'Toán',
    sourceType: 'json',
    questionsJson: JSON.stringify([
      {
        id: 'q1',
        type: 'mcq',
        question: '1 + 1 = ?',
        option_a: '1',
        option_b: '2',
        option_c: '3',
        option_d: '4',
        correct_option: 'B',
        points: 1,
      },
    ]),
    questionCount: 1,
    mcqCount: 1,
    msqCount: 0,
    saCount: 0,
    tlCount: 0,
    timeLimitMinutes: 10,
    maxAttempts: 1,
    shuffleQuestions: 0,
    shuffleOptions: 0,
    showResultsMode: 'immediate',
    showCorrectAnswers: 1,
    isOfficialExam: 1,
    openAt: null,
    closeAt: null,
    examConfigJson: '{}',
    passwordHash: null,
    status: 'published',
    isPublic: 1,
    createdBy: null,
    createdByName: 'E2E',
  });
  for (const id of ['an', 'binh']) {
    await repo.insertUser({
      id,
      email: id + '@example.test',
      fullName: id,
      role: 'student',
      passwordHash: 'unused',
      studentClass: '1A',
      studentCode: '',
      emailVerified: 1,
    });
    await repo.insertSession({
      id: 'session-' + id,
      userId: id,
      tokenHash: await sha256Hex('local-playwright-session-' + id),
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
    });
  }
  // Run the real Worker handler with a separate repository for each browser test.
  await page.route('**/*', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.pathname.startsWith('/api/')) {
      const res = await handle(
        new Request(req.url(), {
          method: req.method(),
          headers: await req.allHeaders(),
          body: req.postData() ?? undefined,
        }),
        { ALLOWED_ORIGIN: 'http://127.0.0.1:4328', APP_ENV: 'test' },
      );
      return route.fulfill({
        status: res.status,
        headers: Object.fromEntries(res.headers),
        body: await res.text(),
      });
    }
    if (url.origin === 'http://127.0.0.1:4328') return route.continue();
    return route.abort();
  });
});

test('lesson progress survives reload, remains private and restores from the API', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const path = '/hoc-toan/lop-1/lop-1-bai-1-cac-so-0-1-2-3-4-5/';
  const syncs: { events: unknown[]; ownerId: string; cursor: string | null }[] = [];
  page.on('request', (req) => {
    if (req.method() === 'POST' && req.url().endsWith('/learning/progress/sync'))
      syncs.push(req.postDataJSON());
  });
  await page.goto('/');
  async function openAs(id: string) {
    await page.evaluate((id) => {
      localStorage.setItem('toan1:auth-token', 'local-playwright-session-' + id);
      localStorage.setItem(
        'toan1:auth-user',
        JSON.stringify({ id, email: id + '@example.test', fullName: id, role: 'student' }),
      );
    }, id);
    await page.goto(path);
    await expect(page.getByText(/Đã đồng bộ tiến độ/).first()).toBeVisible();
  }
  await openAs('an');
  const mark = page
    .getByRole('button', { name: /Xác nhận đã đọc lý thuyết|Đã học lý thuyết|Tôi đã hiểu/ })
    .first();
  await mark.click();
  await expect
    .poll(() => syncs.some((s) => s.ownerId === 'an' && s.events.length === 1))
    .toBe(true);
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('math-learning-v1:user:an:checkpoint')))
    .toContain('"known":["');
  await openAs('binh');
  await expect(mark).toBeVisible();
  expect(syncs.at(-1)).toMatchObject({ ownerId: 'binh', events: [], cursor: null });
  await openAs('an');
  expect(syncs.at(-1)).toMatchObject({ ownerId: 'an', events: [], cursor: expect.any(String) });
  await page.evaluate(() => localStorage.removeItem('math-learning-v1:user:an'));
  await openAs('an');
  await expect
    .poll(() =>
      page.evaluate(
        () => JSON.parse(localStorage.getItem('math-learning-v1:user:an') ?? '[]').length,
      ),
    )
    .toBe(1);
  expect(errors).toEqual([]);
});

test('ranked quiz submits ten answers and displays the verified score', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/dau-truong-toan/?lop=lop-1');
  await page.getByRole('tab', { name: /Thi xếp hạng/ }).click();
  await page.getByPlaceholder('Học sinh').fill('Minh E2E');
  await page.getByRole('button', { name: 'Bắt đầu thi' }).click();
  const groups = page.locator('.dt-room fieldset');
  await expect(groups).toHaveCount(10);
  const submit = page.getByRole('button', { name: 'Nộp bài', exact: true });
  await expect(submit).toBeDisabled();
  for (const group of await groups.all()) {
    const prompt = await group.locator('legend').innerText();
    const [a, b] = prompt.split('. ')[1]!.split(' + ').map(Number);
    await group.getByRole('radio', { name: String(a! + b!), exact: true }).check();
  }
  await submit.click();
  await expect(page.getByText('100/100 điểm')).toBeVisible();
  await expect(page.getByText(/Minh E2E · 100 điểm/)).toBeVisible();
});

test('official exam records the submission and shows the graded result', async ({ page }) => {
  await page.goto('/thi-toan/lam-bai/?slug=kiem-tra-e2e');
  await page.getByPlaceholder('Nhập họ và tên của bạn').fill('Học sinh E2E');
  await page.getByPlaceholder('Ví dụ: 015').fill('015');
  await page.getByPlaceholder('Ví dụ: 12A1').fill('1A');
  await page.getByRole('button', { name: 'Bắt đầu làm bài' }).click();
  await page.locator('.exam-option').nth(1).click();
  await page.getByRole('button', { name: 'Nộp bài', exact: true }).first().click();
  const graded = page.waitForResponse(
    (res) => res.url().endsWith('/submit') && res.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Xác nhận nộp' }).click();
  const response = await graded;
  expect(response.status()).toBe(201);
  const { result } = await response.json();
  expect(result.score).toBeGreaterThan(0);
  expect(result.score).toBe(result.totalPoints);
  await expect(page.locator('#exam-result-title')).toBeVisible();
  await expect(page.locator('.exam-certificate-name')).toHaveText('Học sinh E2E');
});
