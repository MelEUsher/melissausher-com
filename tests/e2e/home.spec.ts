import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// The melissausher.com homepage (Mel's prompt, 2026-12-19).
test.use({ reducedMotion: 'reduce' });

const SECTIONS = [
  ['Work', 'work', 'Work & Projects'],
  ['Learning', 'learning', 'Learning'],
  ['Interests', 'interests', 'Interests'],
  ['About', 'about', 'About'],
] as const;

const WIDTHS = [1280, 390, 375] as const;

const open = async (page: Page, width: number) => {
  await page.setViewportSize({ width, height: 800 });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
};

test('the under-construction banner is at the very top, in Mel\u2019s exact words', async ({ page }) => {
  await open(page, 375);
  const banner = page.locator('.home-banner');
  await expect(banner).toHaveText('This page is under construction. Sorry for the temporary mess.');
  const box = (await banner.boundingBox())!;
  expect(box.y).toBe(0);
  const size = await banner.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(size, 'large letters on a phone').toBeGreaterThanOrEqual(28);
});

test('the homepage bar has no wordmark, and the section links sit on the right', async ({ page }) => {
  for (const width of [1280, 390, 375]) {
    await open(page, width);
    await expect(page.locator('.home-bar a')).toHaveCount(4);
    await expect(page.locator('.home-bar').getByText('Melissa Usher')).toHaveCount(0);
    await expect(page.locator('.home-bar a[href="#top"]')).toHaveCount(0);
    const labels = (await page.locator('.home-nav a').allTextContents()).map((t) => t.trim());
    expect(labels).toEqual(SECTIONS.map(([label]) => label));
    // Right-aligned: the last link ends at the content edge of the bar.
    const { linkRight, rowRight } = await page.evaluate(() => {
      const links = document.querySelectorAll('.home-nav a');
      const row = document.querySelector('.home-bar__row')!;
      const text = links[links.length - 1]!.getBoundingClientRect().right - parseFloat(getComputedStyle(links[links.length - 1]!).paddingRight);
      return { linkRight: text, rowRight: row.getBoundingClientRect().right - parseFloat(getComputedStyle(row).paddingRight) };
    });
    expect(Math.abs(linkRight - rowRight), `right-aligned at ${width}px`).toBeLessThan(2);
  }
});

for (const width of WIDTHS) {
  test(`at ${width}px each nav link scrolls to its section in the same tab`, async ({ page }) => {
    for (const [label, id, heading] of SECTIONS) {
      await open(page, width);
      const link = page.locator('.home-nav').getByRole('link', { name: label, exact: true });
      await expect(link).toHaveAttribute('href', `#${id}`);
      await expect(link).not.toHaveAttribute('target', /.+/);
      await link.click();
      await expect(page).toHaveURL(new RegExp(`/#${id}$`));
      await expect(page.locator(`#${id}-heading`)).toHaveText(heading);
      await expect(page.locator(`#${id}-heading`)).toBeInViewport();
    }
  });

  test(`at ${width}px Browse my work scrolls to Work & Projects in the same tab`, async ({ page }) => {
    await open(page, width);
    const btn = page.getByRole('link', { name: 'Browse my work' });
    await expect(btn).toHaveAttribute('href', '#work');
    await expect(btn).not.toHaveAttribute('target', /.+/);
    await btn.click();
    await expect(page).toHaveURL(/\/#work$/);
    await expect(page.locator('#work-heading')).toBeInViewport();
  });

  test(`at ${width}px nothing scrolls sideways and the nav links are 44px targets on one row`, async ({ page }) => {
    await open(page, width);
    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
    const boxes = await page.locator('.home-nav a').evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => ({ top: Math.round(r.top), w: r.width, h: r.height })));
    expect(new Set(boxes.map((b) => b.top)).size).toBe(1);
    for (const b of boxes) expect(Math.min(b.w, b.h)).toBeGreaterThanOrEqual(44);
  });
}

test('hero: two columns on desktop, intro stacked above the portrait on mobile', async ({ page }) => {
  await open(page, 1280);
  let text = (await page.locator('.home-hero__text').boundingBox())!;
  let photo = (await page.locator('.home-hero__portrait').boundingBox())!;
  expect(photo.x).toBeGreaterThan(text.x + text.width);
  await open(page, 375);
  text = (await page.locator('.home-hero__text').boundingBox())!;
  photo = (await page.locator('.home-hero__portrait').boundingBox())!;
  expect(photo.y).toBeGreaterThanOrEqual(text.y + text.height);
});

test('Work & Projects: two equal cards for the two portfolios, each opening in a new tab', async ({ page }) => {
  await open(page, 1280);
  const cards = page.locator('.home-card');
  await expect(cards).toHaveCount(2);
  const expected = [['Engineer Showcase', '/engineer-showcase/'], ['Creator Portfolio', '/creator-portfolio/']] as const;
  const boxes = [];
  for (const [i, [title, href]] of expected.entries()) {
    const card = cards.nth(i);
    await expect(card.locator('.home-card__title')).toHaveText(title);
    await expect(card).toHaveAttribute('href', href);
    await expect(card).toHaveAttribute('target', '_blank');
    await expect(card).toHaveAttribute('rel', 'noopener noreferrer');
    boxes.push((await card.boundingBox())!);
  }
  expect(Math.round(boxes[0]!.width)).toBe(Math.round(boxes[1]!.width));
  expect(Math.round(boxes[0]!.height)).toBe(Math.round(boxes[1]!.height));
});

test('footer keeps her name, the social slot and the sign-off, with no portfolio links', async ({ page }) => {
  await open(page, 1280);
  const footer = page.locator('.home-footer');
  await expect(footer.locator('.home-footer__name')).toHaveText('Melissa Usher');
  await expect(footer.locator('.home-footer__social')).toBeVisible();
  await expect(footer.locator('.home-footer__signoff')).toBeVisible();
  await expect(footer.locator('a[href="/engineer-showcase/"], a[href="/creator-portfolio/"]')).toHaveCount(0);
  await expect(footer.getByText('Engineer Showcase')).toHaveCount(0);
  await expect(footer.getByText('Creator Portfolio')).toHaveCount(0);
});

test('axe finds no WCAG A/AA violations on the homepage, desktop and mobile', async ({ page }) => {
  for (const width of [1280, 375]) {
    await open(page, width);
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
  }
});

test('keyboard focus is visible on the homepage links', async ({ page }) => {
  await open(page, 1280);
  await page.keyboard.press('Tab'); // skip link
  await page.keyboard.press('Tab'); // first section link
  const focused = page.locator(':focus');
  await expect(focused).toHaveText('Work');
  const outline = await focused.evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(outline).toBe('solid');
});

test('the creator portfolio page carries only the under-construction message', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/creator-portfolio/');
  await page.evaluate(() => document.fonts.ready);
  const banner = page.locator('main .home-banner');
  await expect(banner).toHaveText('This page is under construction. Sorry for the temporary mess.');
  expect((await banner.boundingBox())!.y).toBe(0);
  // Same Caveat, rust-on-sage treatment as the homepage banner.
  const style = await banner.evaluate((el) => {
    const s = getComputedStyle(el);
    return { font: s.fontFamily, color: s.color, bg: s.backgroundColor };
  });
  expect(style.font).toContain('Caveat');
  expect(style.color).toBe('rgb(163, 63, 44)');
  expect(style.bg).toBe('rgb(226, 233, 221)');
  // Nothing else: no nav, header, footer or other links beyond the skip link.
  await expect(page.locator('nav, header, footer')).toHaveCount(0);
  await expect(page.locator('a:not(.skip-link)')).toHaveCount(0);
  await expect(page.locator('main > *')).toHaveCount(1);
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
});
