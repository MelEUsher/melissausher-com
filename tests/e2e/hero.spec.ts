import { expect, test } from '@playwright/test';

// Mel's approved hero copy, 2026-12-19. Every word is hers: assert it exactly.
test('hero title line and tagline use the approved wording', async ({ page }) => {
  await page.goto('/engineer-showcase/');
  const role = page.locator('.hero__role');
  // A non-breaking space before the pipe keeps the pipe off a line edge on phones.
  expect(await role.textContent()).toBe('Full-Stack Software Engineer\u00a0| Backend & Systems Engineering');
  await expect(page.locator('.hero__line')).toHaveText(
    'I bring order to complexity and build systems with the bigger picture in mind.',
  );
});

test('the page title matches the hero title line', async ({ page }) => {
  await page.goto('/engineer-showcase/');
  await expect(page).toHaveTitle('Melissa Usher, Full-Stack Software Engineer | Backend & Systems Engineering');
});

test('hero actions: See My Projects scrolls in place, View My Resume follows, no Contact Me', async ({ page }) => {
  await page.goto('/engineer-showcase/');
  const actions = page.locator('.hero__actions a');
  expect((await actions.allTextContents()).map((t) => t.trim())).toEqual(['See My Projects', 'View My Resume']);

  const projects = actions.nth(0);
  await expect(projects).toHaveClass(/btn-brass/);
  await expect(projects).toHaveAttribute('href', '#projects');
  await expect(projects).not.toHaveAttribute('target', /.+/);
  await expect(actions.nth(1)).toHaveClass(/btn-outline-ivory/);

  await expect(page.locator('.hero').getByRole('link', { name: 'Contact Me' })).toHaveCount(0);
  // The site bar keeps its own Contact Me.
  await expect(page.locator('.site-bar').getByRole('link', { name: 'Contact Me' })).toHaveCount(1);

  await projects.click();
  await expect(page).toHaveURL(/\/engineer-showcase\/#projects$/);
  await expect(page.locator('#projects-heading')).toBeInViewport();
});

test('hero social links: GitHub then LinkedIn, each in a new tab', async ({ page }) => {
  await page.goto('/engineer-showcase/');
  const links = page.locator('.hero__social a');
  expect((await links.allTextContents()).map((t) => t.trim())).toEqual(['GitHub', 'LinkedIn']);
  await expect(links.nth(0)).toHaveAttribute('href', 'https://github.com/MelEUsher');
  await expect(links.nth(1)).toHaveAttribute('href', 'https://www.linkedin.com/in/melissa-usher');
  for (const link of await links.all()) {
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  }
});

test('the 17-agent stat scrolls to the AI Operations System card in the same tab and opens its diagram', async ({ page }) => {
  await page.goto('/engineer-showcase/');
  const stat = page.locator('.stats .stat').nth(3).locator('a');
  await expect(stat).toHaveAttribute('href', '#ai-operations-system');
  await expect(stat).not.toHaveAttribute('target', /.+/);
  await expect(stat.locator('.stat__numeral')).toHaveText('17');
  await expect(stat.locator('.stat__caption')).toHaveText(/^-agent AI operations system I designed and run daily\s*↓$/);
  // Same-page link: a down arrow, never the external ↗.
  await expect(stat.locator('.arrow')).toHaveText('↓');

  const card = page.locator('#ai-operations-system');
  await expect(card.locator('h3')).toHaveText('AI Operations System');
  await expect(card.locator('details.diagram')).not.toHaveAttribute('open', /.*/);

  await stat.click();
  await expect(page).toHaveURL(/\/engineer-showcase\/#ai-operations-system$/);
  await expect(card.locator('h3')).toBeInViewport();
  await expect(card.locator('details.diagram')).toHaveAttribute('open', /.*/);
  await expect(card.locator('.diagram__figure')).toBeVisible();
});

test('the 113-tests stat still opens GitHub in a new tab with the external arrow', async ({ page }) => {
  await page.goto('/engineer-showcase/');
  const stat = page.locator('.stats .stat').nth(0).locator('a');
  await expect(stat).toHaveAttribute('href', 'https://github.com/MelEUsher/Biohacking-Optimizer');
  await expect(stat).toHaveAttribute('target', '_blank');
  await expect(stat.locator('.arrow')).toHaveText('↗');
});

test('the Contact section lists GitHub then LinkedIn, matching the hero', async ({ page }) => {
  await page.goto('/engineer-showcase/');
  const links = page.locator('.contact__links a');
  expect((await links.allTextContents()).map((t) => t.trim())).toEqual(['GitHub', 'LinkedIn']);
  await expect(links.nth(0)).toHaveAttribute('href', 'https://github.com/MelEUsher');
  await expect(links.nth(1)).toHaveAttribute('href', 'https://www.linkedin.com/in/melissa-usher');
});

test('How I Work and What I Want to Work on Next carry the approved wording', async ({ page }) => {
  await page.goto('/engineer-showcase/');
  const leads = (await page.locator('#how-i-work .how-point__lead').allTextContents()).map((t) => t.trim());
  expect(leads).toEqual([
    'I need to understand the why.',
    'I make complex systems manageable.',
    'I take ownership beyond the code.',
  ]);
  const next = (await page.locator('#next .next-copy').textContent())!.replace(/\s+/g, ' ').trim();
  expect(next).toContain(
    'I like work behind the scenes, where the job is to sort out something messy and keep it working.',
  );
  expect(next).not.toContain('bring order');
});

// Mel's rule: the 17 tile is never taller than the tile beside it on a phone.
for (const width of [375, 390]) {
  test(`at ${width}px the 17 tile is no taller than the 40% tile beside it`, async ({ page }) => {
    await page.setViewportSize({ width, height: 812 });
    await page.goto('/engineer-showcase/');
    await page.evaluate(() => document.fonts.ready);
    const content = (i: number) =>
      page.locator('.stats .stat').nth(i).evaluate((el) => {
        const inner = el.firstElementChild!.getBoundingClientRect();
        return Math.round(inner.height);
      });
    const forty = await content(2);
    const agents = await content(3);
    expect(agents, `17 tile ${agents}px vs 40% tile ${forty}px`).toBeLessThanOrEqual(forty);
  });
}
