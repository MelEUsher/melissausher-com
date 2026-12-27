import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// The creator portfolio page, in its placeholder stage.
test.use({ reducedMotion: 'reduce' });

const PATH = '/creator-portfolio/';
const MAILTO = 'mailto:ugcbymelusher@gmail.com?subject=UGC%20or%20Partnership%20Project';
const NAME_LINK = 'Melissa Usher (homepage, opens in a new tab)';
const WIDTHS = [1920, 1440, 1100, 1099, 820, 768, 767, 390, 375, 320] as const;

const VIDEOS = [
  ['Demo', 'Haircare, Step by Step', 'How much to use and how to apply it'],
  ['Problem and solution', 'One Tomato, Two Knives', 'A dull knife, a sharp knife, and the same tomato'],
  ['Talking head', 'What I Look For in Skincare', 'How I decide whether a product earns its place'],
  ['Unboxing', 'Opening a Wellness Wearable', 'What’s in the box and what setup takes'],
  ['No talking, everyday use', 'An Evening Wind-Down', 'An evening product in use, without talking'],
] as const;

const GROUPS = [
  ['skin-and-hair', 'Skin and Hair', ['Skin longevity and age-supportive skincare', 'Natural, effective haircare']],
  ['wellness-tech-and-testing', 'Wellness Tech and Testing', ['Wellness technology and personal health data', 'At-home testing and health insights']],
  ['nutrition-and-movement', 'Nutrition and Movement', ['Nutrition and supplements', 'Fitness, recovery, and healthy aging']],
  ['rest-and-restoration', 'Rest and Restoration', ['Mental restoration and stress support', 'Sleep and evening routines']],
  ['kitchen-and-home', 'Kitchen and Home', ['Durable kitchen knives and practical home tools']],
] as const;

const open = async (page: Page, width: number, height = 800) => {
  await page.setViewportSize({ width, height });
  await page.goto(PATH);
  await page.evaluate(() => document.fonts.ready);
};

const tidy = (texts: string[]) => texts.map((t) => t.replace(/\s+/g, ' ').trim());

test('headings: one H1, then every section in order, with no level skipped', async ({ page }) => {
  await open(page, 1280);
  await expect(page.locator('main h1')).toHaveText('I look for products that earn their place.');
  await expect(page.locator('h1')).toHaveCount(1);
  expect(tidy(await page.locator('h2').allTextContents())).toEqual([
    'Haircare, Step by Step',
    'Product Videos',
    'How I Evaluate a Product',
    'Where I Fit',
    'Ways to Work Together',
    'About Me',
    'Tell Me About Your Product',
  ]);
  const levels = await page.$$eval('h1, h2, h3, h4, h5, h6', (els) => els.map((e) => Number(e.tagName[1])));
  for (let i = 1; i < levels.length; i++) expect(levels[i]! - levels[i - 1]!).toBeLessThanOrEqual(1);
});

test('five labeled video placeholders, in order, with nothing to play or focus', async ({ page }) => {
  await open(page, 1280);
  const videos = page.locator('[data-video]');
  await expect(videos).toHaveCount(VIDEOS.length);
  for (const [i, [kind, title, caption]] of VIDEOS.entries()) {
    const video = videos.nth(i);
    expect(tidy(await video.locator('p, h2, h3').allTextContents())).toEqual(['Video goes here', kind, title, caption]);
    await expect(video.locator('a, button, [tabindex], [role="button"], svg, img')).toHaveCount(0);
    const { width, height } = (await video.locator('.pf-video__box').boundingBox())!;
    expect(width / height).toBeCloseTo(9 / 16, 2);
  }
  await expect(page.locator('video, audio, iframe, object, embed, script, button')).toHaveCount(0);
});

test('categories: five groups, nine categories, and links that lead to them', async ({ page }) => {
  await open(page, 1280);
  const nav = page.getByRole('navigation', { name: 'Categories' });
  await expect(nav.locator('a')).toHaveCount(GROUPS.length);
  for (const [id, name, categories] of GROUPS) {
    const group = page.locator(`#${id}`);
    await expect(group.locator('h3')).toHaveText(name);
    expect(tidy(await group.locator('h4').allTextContents())).toEqual([...categories]);
    await nav.getByRole('link', { name, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`#${id}$`));
    await expect(group.locator('h3')).toBeInViewport({ ratio: 0.99 });
  }
  await expect(page.getByText('Made to Keep')).toHaveCount(1);
});

test('the copy has no long dashes, brackets or excluded topics', async ({ page }) => {
  await open(page, 1280);
  const text = await page.locator('body').innerText();
  expect(text).not.toMatch(/[\u2013\u2014\u2015[\]]/);
  expect(text).not.toMatch(/cannabis|microdos|under construction|research departments/i);
});

test('the name links to the homepage in a new tab, and says so', async ({ page }) => {
  await open(page, 1280);
  for (const area of ['banner', 'contentinfo'] as const) {
    const link = page.getByRole(area).getByRole('link', { name: NAME_LINK, exact: true });
    await expect(link).toHaveAttribute('href', 'https://melissausher.com/');
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  }
});

test('both email buttons and the written address open a new email with the subject filled in', async ({ page }) => {
  await open(page, 1280);
  const buttons = page.getByRole('link', { name: 'Email Me About a Project', exact: true });
  await expect(buttons).toHaveCount(2);
  for (const button of await buttons.all()) await expect(button).toHaveAttribute('href', MAILTO);
  await expect(page.getByRole('link', { name: 'ugcbymelusher@gmail.com', exact: true })).toHaveAttribute('href', MAILTO);
});

test('nothing loads from outside the site, and the page uses its own fonts', async ({ page, baseURL }) => {
  const urls: string[] = [];
  page.on('request', (r) => urls.push(r.url()));
  await open(page, 1280);
  await page.locator('footer').scrollIntoViewIfNeeded();
  await page.waitForLoadState('networkidle');
  expect(urls.filter((u) => !u.startsWith(baseURL!))).toEqual([]);
  const fonts = urls.filter((u) => u.endsWith('.woff2')).map((u) => u.split('/').pop()!);
  expect(fonts.length).toBeGreaterThan(0);
  expect(fonts.filter((f) => !/^(besley|hanken-grotesk)-/.test(f))).toEqual([]);
});

test('no other page loads this page’s fonts', async ({ page }) => {
  const fonts: string[] = [];
  page.on('request', (r) => {
    if (/besley|hanken/.test(r.url())) fonts.push(r.url());
  });
  for (const path of ['/', '/engineer-showcase/']) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
  }
  expect(fonts).toEqual([]);
});

test('the portrait loads in both places as WebP, with alt text', async ({ page }) => {
  await open(page, 1280);
  const photos = page.locator('main img');
  await expect(photos).toHaveCount(2);
  for (const img of await photos.all()) {
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
    expect(await img.evaluate((el: HTMLImageElement) => el.currentSrc)).toMatch(/\.webp$/);
    await expect(img).toHaveAttribute('alt', 'Melissa Usher, a woman with long copper hair, looking into the camera');
  }
});

test('the page is hidden from search, left out of the sitemap, and not linked from other pages', async ({ page, request }) => {
  await open(page, 1280);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  expect(await (await request.get('/sitemap-0.xml')).text()).not.toContain('creator-portfolio');
  for (const path of ['/', '/engineer-showcase/', '/engineer-showcase/resume/']) {
    expect(await (await request.get(path)).text(), path).not.toContain('creator-portfolio');
  }
});

for (const [width, height] of [[375, 667], [390, 844], [768, 1024], [1440, 900]] as const) {
  test(`the whole email button shows on the first screen at ${width}x${height}`, async ({ page }) => {
    await open(page, width, height);
    const box = (await page.locator('.pf-hero .pf-button').boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(height);
  });
}

for (const width of WIDTHS) {
  test(`at ${width}px nothing scrolls sideways or is cut off, and links are 44px targets`, async ({ page }) => {
    await open(page, width);
    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
    const cut = await page.$$eval('h1, h2, h3, h4, p, blockquote, a:not(.skip-link)', (els) =>
      els
        .filter((e) => {
          const r = e.getBoundingClientRect();
          return r.left < 0 || r.right > document.documentElement.clientWidth || e.scrollWidth > Math.ceil(r.width) + 1;
        })
        .map((e) => (e.textContent ?? '').trim().slice(0, 40)),
    );
    expect(cut).toEqual([]);
    const boxes = await page.locator('a:not(.skip-link)').evaluateAll((els) =>
      els.map((e) => ({ text: e.textContent!.trim(), r: e.getBoundingClientRect() })).map(({ text, r }) => ({ text, w: r.width, h: r.height })),
    );
    for (const b of boxes) expect(Math.min(b.w, b.h), b.text).toBeGreaterThanOrEqual(44);
  });
}

test('product videos sit two across on a phone and four across from tablet up', async ({ page }) => {
  for (const [width, across] of [[390, 2], [820, 4], [1440, 4]] as const) {
    await open(page, width);
    const tops = await page.locator('.pf-videos__grid > li').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
    expect(tops.filter((t) => t === tops[0]).length, `${width}px`).toBe(across);
  }
});

test('axe finds no WCAG A/AA violations at phone, tablet and desktop widths', async ({ page }) => {
  for (const width of [1440, 820, 375]) {
    await open(page, width);
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
  }
});

test('keyboard: every link is reached in order with a visible 3px focus outline', async ({ page }) => {
  await open(page, 1280);
  const seen: string[] = [];
  for (let i = 0; i < 11; i++) {
    await page.keyboard.press('Tab');
    const { text, style, width } = await page.locator(':focus').evaluate((el) => {
      const s = getComputedStyle(el);
      return { text: (el.textContent ?? '').replace(/\s+/g, ' ').trim(), style: s.outlineStyle, width: parseFloat(s.outlineWidth) };
    });
    seen.push(text);
    expect(style, text).toBe('solid');
    expect(width, text).toBe(3);
  }
  expect(seen).toEqual([
    'Skip to content',
    NAME_LINK,
    'Email Me About a Project',
    ...GROUPS.map(([, name]) => name),
    'Email Me About a Project',
    'ugcbymelusher@gmail.com',
    NAME_LINK,
  ]);
  const color = await page.locator(':focus').evaluate((el) => getComputedStyle(el).outlineColor);
  expect(color, 'light outline on the dark footer').toBe('rgb(255, 251, 252)');
});

test('reduced motion: no transitions and no smooth scrolling', async ({ page }) => {
  await open(page, 1280);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe('auto');
  const moving = await page.$$eval('body *', (els) =>
    els
      .filter((e) => {
        const s = getComputedStyle(e);
        return s.animationName !== 'none' || s.transitionDuration.split(',').some((d) => parseFloat(d) > 0);
      })
      .map((e) => e.className.toString()),
  );
  expect(moving).toEqual([]);
});
