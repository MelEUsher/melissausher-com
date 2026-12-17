import { expect, test, type Page } from '@playwright/test';

const scrollThrough = async (page: Page) => {
  const height = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y <= height; y += 400) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await page.waitForTimeout(30);
  }
};

/** Every element whose computed transform is not 'none', plus transform/translate animations. */
const findMovement = (page: Page) =>
  page.evaluate(() => {
    const moved: string[] = [];
    for (const el of Array.from(document.querySelectorAll('body *'))) {
      if (el.closest('svg')) continue; // SVG geometry is static drawing, not motion
      const t = getComputedStyle(el).transform;
      if (t && t !== 'none') moved.push(`${el.tagName.toLowerCase()}.${el.className}: ${t}`);
    }
    for (const anim of document.getAnimations()) {
      const effect = anim.effect as KeyframeEffect | null;
      const frames = effect?.getKeyframes() ?? [];
      if (frames.some((f) => 'transform' in f || 'translate' in f)) moved.push(`animation ${anim.id || (anim as CSSAnimation).animationName}`);
    }
    return moved;
  });

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('nothing moves: no transforms, no sliding animations, all content visible', async ({ page }) => {
    await page.goto('/engineer-showcase/');
    await expect(page.locator('html')).not.toHaveClass(/motion-ok/);
    await scrollThrough(page);

    // Hover a card and a link arrow: feedback is color only.
    await page.locator('#projects article').first().hover();
    await page.locator('#projects .text-link').first().hover();

    // Open the diagram: fade only.
    await page.getByText('View diagram').click();

    expect(await findMovement(page)).toEqual([]);

    const hidden = await page.evaluate(() =>
      Array.from(document.querySelectorAll('[data-reveal], [data-reveal-card], .section-heading, [data-hero-item]'))
        .filter((el) => getComputedStyle(el).opacity !== '1')
        .map((el) => el.textContent?.trim().slice(0, 40)),
    );
    expect(hidden).toEqual([]);

    expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe('auto');
  });
});

test.describe('motion allowed', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('sections reveal once and settle fully visible', async ({ page }) => {
    await page.goto('/engineer-showcase/');
    await expect(page.locator('html')).toHaveClass(/motion-ok/);
    await scrollThrough(page);
    await page.waitForTimeout(1200);
    const notIn = await page.$$eval('[data-reveal-section]', (els) =>
      els.filter((e) => !e.classList.contains('is-in')).map((e) => e.id),
    );
    expect(notIn).toEqual([]);
    const hidden = await page.$$eval('[data-reveal], [data-reveal-card]', (els) =>
      els.filter((el) => getComputedStyle(el).opacity !== '1').length,
    );
    expect(hidden).toBe(0);
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('all content is visible', async ({ page }) => {
    await page.goto('/engineer-showcase/');
    const hidden = await page.$$eval('[data-reveal], [data-reveal-card], .section-heading, [data-hero-item]', (els) =>
      els.filter((el) => getComputedStyle(el).opacity !== '1').length,
    );
    expect(hidden).toBe(0);
  });
});
