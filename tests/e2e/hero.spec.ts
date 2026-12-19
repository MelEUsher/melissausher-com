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
