import { expect, test } from '@playwright/test';

// Mel's rule: a link that leaves the page opens in a new tab, so a visitor never loses the page they're on.
// Same-page anchors (#contact, #top) only scroll, and download links save a file without leaving.
const offPageLinks = (page: import('@playwright/test').Page, scope: string) =>
  page.locator(`${scope} a[href]:not([href^="#"]):not([download])`);

const expectNewTab = async (page: import('@playwright/test').Page, scope: string) => {
  const links = offPageLinks(page, scope);
  expect(await links.count()).toBeGreaterThan(0);
  for (const link of await links.all()) {
    const href = await link.getAttribute('href');
    await expect(link, `${href} must open in a new tab`).toHaveAttribute('target', '_blank');
    await expect(link, `${href} must carry rel noopener noreferrer`).toHaveAttribute('rel', 'noopener noreferrer');
  }
};

test('every off-page link on the showcase opens in a new tab', async ({ page }) => {
  await page.goto('/engineer-showcase/');
  await expectNewTab(page, 'body');
});

test('every off-page link inside the resume opens in a new tab', async ({ page }) => {
  await page.goto('/engineer-showcase/resume/');
  await expectNewTab(page, '#resume');
});

// Mel's rule: a page that opens in a new tab has no back link. The resume page opens in a new tab.
test('the standalone resume page has no back link', async ({ page }) => {
  await page.goto('/engineer-showcase/resume/');
  await expect(page.getByRole('link', { name: /back/i })).toHaveCount(0);
  await expect(page.locator('a[href="/engineer-showcase/"]')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Save PDF' })).toBeVisible();
});
