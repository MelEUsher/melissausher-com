import { expect, test, type Page } from '@playwright/test';

// The local server applies dist/_headers the way Netlify does, so every e2e
// test runs under the real policy. This spec also exercises each feature that
// touches the CSP and fails on any violation or console error.

const watch = (page: Page) => {
  const problems: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error' || /Content Security Policy|Refused to/i.test(m.text())) problems.push(`console: ${m.text()}`);
  });
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  return problems;
};

const collectViolations = (page: Page) =>
  page.evaluate(() => (window as unknown as { __csp?: string[] }).__csp ?? []);

const installViolationRecorder = (page: Page) =>
  page.addInitScript(() => {
    const store: string[] = [];
    (window as unknown as { __csp: string[] }).__csp = store;
    document.addEventListener('securitypolicyviolation', (e) => store.push(`${e.violatedDirective} ${e.blockedURI}`));
  });

test('security headers are served on every page', async ({ request }) => {
  for (const path of ['/creator-portfolio/', '/engineer-showcase/', '/engineer-showcase/resume/', '/engineer-showcase/sent/', '/engineer-showcase/Melissa-Usher-Resume.pdf']) {
    const res = await request.get(path);
    const h = res.headers();
    expect(h['content-security-policy'], path).toContain("script-src 'self'");
    expect(h['content-security-policy'], path).not.toContain('unsafe-inline');
    expect(h['content-security-policy'], path).toContain("frame-ancestors 'self'");
    expect(h['strict-transport-security'], path).toContain('max-age=');
    expect(h['x-content-type-options'], path).toBe('nosniff');
    expect(h['x-frame-options'], path).toBe('SAMEORIGIN');
    expect(h['referrer-policy'], path).toBe('strict-origin-when-cross-origin');
    expect(h['permissions-policy'], path).toBeTruthy();
    expect(h['x-robots-tag'] ?? '', path).not.toMatch(/\bnoindex\b/i);
  }
});

test('no CSP violations or console errors across the page and its features', async ({ page }) => {
  await installViolationRecorder(page);
  const problems = watch(page);
  await page.route('**/api/contact/', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }));
  // Headless print is a no-op, but stub it so the frame path runs without waiting.
  await page.addInitScript(() => {
    window.print = () => {};
  });

  await page.goto('/engineer-showcase/');
  const height = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y <= height; y += 500) await page.evaluate((t) => window.scrollTo(0, t), y);

  await page.getByText('View diagram').click();

  await page.locator('.hero').getByRole('link', { name: 'View My Resume' }).click();
  const dialog = page.getByRole('dialog', { name: 'Resume' });
  await expect(dialog.locator('#resume')).toBeVisible();
  await dialog.getByRole('button', { name: 'Print' }).click();
  await expect(page.locator('iframe.print-frame')).toHaveCount(1);
  await page.waitForTimeout(500);
  await page.keyboard.press('Escape');

  await page.getByLabel('Name').fill('Pat');
  await page.getByLabel('Email').fill('pat@company.example');
  await page.getByLabel('Message').fill('Hello');
  await page.locator('#contact-form').getByRole('button', { name: 'Send' }).click();
  await expect(page.locator('[data-sent]')).toBeVisible();

  expect(await collectViolations(page)).toEqual([]);
  expect(problems).toEqual([]);
});

for (const path of ['/', '/creator-portfolio/', '/engineer-showcase/resume/', '/engineer-showcase/sent/', '/engineer-showcase/not-sent/']) {
  test(`no CSP violations on ${path}`, async ({ page }) => {
    await installViolationRecorder(page);
    const problems = watch(page);
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    expect(await collectViolations(page)).toEqual([]);
    expect(problems).toEqual([]);
  });
}
