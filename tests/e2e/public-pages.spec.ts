import { expect, test } from '@playwright/test';

const lesson = '/hoc-toan/lop-10/chuong-1/bai-1-menh-de/';

test.beforeEach(async ({ page, baseURL }) => {
  await page.route('**/*', (route) =>
    new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort(),
  );
  await page.setViewportSize({ width: 390, height: 844 });
});

for (const [path, budget] of [
  ['/', 265000],
  ['/gioi-thieu/', 15000],
  [lesson, 30000],
] as const) {
  test('public page ' + path, async ({ page }) => {
    const failures: string[] = [];
    page.on('pageerror', (error) => failures.push(error.message));
    const response = await page.goto(path, { waitUntil: 'networkidle' });
    expect(response?.status()).toBe(200);
    await expect(page.locator('main h1').first()).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://toan1.com' + path,
    );

    const bytes = await page.evaluate(() =>
      (performance.getEntriesByType('resource') as PerformanceResourceTiming[])
        .filter(
          (r) =>
            new URL(r.name).origin === location.origin && new URL(r.name).pathname.endsWith('.js'),
        )
        .reduce((total, r) => total + r.decodedBodySize, 0),
    );
    console.log(path, bytes, 'initial JS bytes');
    expect(bytes).toBeLessThanOrEqual(budget);
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        path + ' at ' + width,
      ).toBeLessThanOrEqual(width);
    }
    if (path === lesson) {
      await page.locator('#bai-tap-trac-nghiem').scrollIntoViewIfNeeded();
      const quiz = page.locator('astro-island[component-url*="QuizRenderer"]');
      await expect(quiz).not.toHaveAttribute('ssr');
      await quiz.locator('.ex-mcq-options button').first().click();
      await expect(quiz.locator('.ex-feedback').first()).toBeVisible();
    }
    expect(failures).toEqual([]);
  });
}

test('notification bell follows login and logout without reloading', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.route('**/auth/notifications?*', (route) =>
    route.fulfill({
      headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' },
      json: { items: [], unreadCount: 2 },
    }),
  );
  await page.goto('/gioi-thieu/');
  const bell = page.locator('.notif-bell-btn');
  await expect(bell).toHaveCount(0);
  await page.evaluate(() => {
    localStorage.setItem('toan1:auth-token', 'test');
    localStorage.setItem(
      'toan1:auth-user',
      JSON.stringify({ id: 'an', email: 'an@example.org', fullName: 'An' }),
    );
    window.dispatchEvent(new Event('toan1:auth-updated'));
  });
  await expect(bell).toBeVisible();
  await expect(bell.locator('.notif-bell-badge')).toHaveText('2');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await bell.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate((el) => el.getBoundingClientRect().left)).toBeGreaterThanOrEqual(0);
  await page.evaluate(() => {
    localStorage.removeItem('toan1:auth-token');
    localStorage.removeItem('toan1:auth-user');
    window.dispatchEvent(new Event('toan1:auth-updated'));
  });
  await expect(bell).toHaveCount(0);
});
