import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// The melissausher.com homepage: a personal scrapbook (Mel's brief, 2026-12-23).
test.use({ reducedMotion: 'reduce' });

// Mel's copy, verbatim.
const WELCOME = 'Welcome to my free-range world!';
const INTRO = 'I’m Mel, and I’m building a life with room for family, curiosity, meaningful work, and a little bit of chaos.';
const PIECES = [
  ['Code', 'code', 'Where complex ideas become useful systems'],
  ['Create', 'create', 'Where curiosity gets a camera and a caption'],
  ['Learn', 'learn', 'Where learning becomes an adventure we explore together'],
  ['Grow', 'grow', 'Where we get our hands dirty and ideas take root'],
  ['Explore', 'explore', 'Where curiosity takes the wheel'],
] as const;
const UNFINISHED = PIECES.slice(1);
const ABOUT = [
  'Family is at the center of my life. I’m a wife, a mom, and a homeschooler who loves learning alongside my boys. I especially love when it involves getting our hands dirty, trying something unfamiliar, or seeing where a good question leads.',
  'I’m also a software engineer, creator, gardener, traveler, and enthusiastic collector of useful skills. This site is where all those pieces get to live together.',
];
const SIGNOFF = 'Thanks for stopping by. Stay curious. — Mel';
const LOVES = ['Family', 'Learning', 'Gardening', 'Travel', 'Building useful things', 'Sustainable living'];

const NEW_TAB = ' (opens in a new tab)';
const WIDTHS = [1440, 768, 390, 375, 320] as const;
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const open = async (page: Page, width: number) => {
  await page.setViewportSize({ width, height: 800 });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
};

const tidy = (texts: string[]) => texts.map((t) => t.replace(/\s+/g, ' ').trim());

test('no construction notice, placeholder text or email address remains', async ({ page }) => {
  await open(page, 1280);
  await expect(page.locator('.home-banner')).toHaveCount(0);
  const html = await page.content();
  // The tags on unfinished pieces say "Under Construction"; the old page-wide notice must stay gone.
  expect(html).not.toMatch(/page is under construction|temporary mess|placeholder/i);
  expect(html).not.toMatch(/mailto:|[\w.]+@[\w-]+\.\w+/);
});

test('Mel’s copy is on the page exactly as she wrote it', async ({ page }) => {
  await open(page, 1280);
  await expect(page.locator('h1')).toHaveText('Melissa Usher');
  await expect(page.locator('.home-hero__welcome')).toHaveText(WELCOME);
  await expect(page.locator('.home-hero__intro')).toHaveText(INTRO);
  await expect(page.locator('.home-about__page p')).toHaveText(ABOUT);
  await expect(page.locator('.home-signoff')).toHaveText(SIGNOFF);
  expect(tidy(await page.locator('.love__label').allTextContents())).toEqual(LOVES);
  for (const [label, id, line] of PIECES) {
    await expect(page.locator(`#${id} h3`)).toHaveText(new RegExp(`^\\s*${label}\\b`));
    await expect(page.locator(`#${id} .piece__line`)).toHaveText(line);
  }
});

test('the sign-off holds the only long dash on the page, and short fragments carry no closing period', async ({ page }) => {
  await open(page, 1280);
  expect((await page.content()).match(/[\u2013\u2014\u2015]|&[mn]dash;/g)).toEqual(['—']);
  await expect(page.locator('.home-signoff')).toContainText('—');
  const fragments = [
    ...(await page.locator('.piece__line, .piece__note, .love__label, h1, h2, h3, main a').allTextContents()),
    ...(await page.locator('img').evaluateAll((els) => els.map((e) => e.getAttribute('alt')!))),
  ];
  expect(tidy(fragments).filter((t) => t.endsWith('.'))).toEqual([]);
});

test('heading outline: one H1, then sections, with no level skipped', async ({ page }) => {
  await open(page, 1280);
  await expect(page.locator('h1')).toHaveCount(1);
  expect(tidy(await page.locator('h2').allTextContents())).toEqual(['The paths I’m exploring', 'What makes the journey meaningful', 'About']);
  await expect(page.locator('h3')).toHaveCount(5);
  const levels = await page.$$eval('h1, h2, h3, h4, h5, h6', (els) => els.map((e) => Number(e.tagName[1])));
  for (let i = 1; i < levels.length; i++) expect(levels[i]! - levels[i - 1]!).toBeLessThanOrEqual(1);
});

test('navigation: Code opens the showcase in a new tab, the rest are same-page links', async ({ page }) => {
  await open(page, 1280);
  const links = page.locator('.home-nav a');
  expect(tidy(await links.allTextContents())).toEqual([`Code${NEW_TAB}`, 'Create', 'Learn', 'Grow', 'Explore', 'About']);
  await expect(links.first()).toHaveAttribute('href', '/engineer-showcase/');
  await expect(links.first()).toHaveAttribute('target', '_blank');
  await expect(links.first()).toHaveAttribute('rel', 'noopener noreferrer');
  for (const [i, id] of ['create', 'learn', 'grow', 'explore', 'about'].entries()) {
    await expect(links.nth(i + 1)).toHaveAttribute('href', `#${id}`);
    await expect(links.nth(i + 1)).not.toHaveAttribute('target', /.+/);
  }
});

test('the Code piece opens the showcase in a new tab from anywhere on the card', async ({ page, context }) => {
  await open(page, 1280);
  const card = page.locator('#code .piece__paper');
  await expect(page.locator('#code a')).toHaveCount(1);
  const [popup] = await Promise.all([context.waitForEvent('page'), card.click({ position: { x: 20, y: 20 } })]);
  await expect(popup).toHaveURL(/\/engineer-showcase\/$/);
  await expect(popup.locator('h1')).toHaveText('Melissa Usher');
  await expect(page).toHaveURL(/\/$/);
});

test('unfinished pieces carry the "Under Construction" tag and are not links', async ({ page }) => {
  await open(page, 1280);
  await expect(page.locator('#code .piece__note')).toHaveCount(0);
  for (const [, id] of UNFINISHED) {
    const piece = page.locator(`#${id}`);
    await expect(piece.locator('.piece__note')).toHaveText('Under Construction');
    await expect(piece.locator('a, button, [role="link"], [role="button"], [tabindex]')).toHaveCount(0);
    expect(await piece.locator('.piece__paper').evaluate((el) => getComputedStyle(el).cursor)).toBe('auto');
  }
});

for (const width of WIDTHS) {
  test(`at ${width}px each same-page link brings its target into view in the same tab`, async ({ page }) => {
    for (const [label, id] of [...UNFINISHED.map(([l, i]) => [l, i] as const), ['About', 'about'] as const]) {
      await open(page, width);
      await page.locator('.home-nav').getByRole('link', { name: label, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`/#${id}$`));
      await expect(page.locator(`#${id}-heading`)).toBeInViewport({ ratio: 0.99 });
    }
    await open(page, width);
    const btn = page.getByRole('link', { name: 'Explore the paths shaping my journey' });
    await expect(btn).not.toHaveAttribute('target', /.+/);
    await btn.click();
    await expect(page).toHaveURL(/\/#into$/);
    await expect(page.locator('#into-heading')).toBeInViewport({ ratio: 0.99 });
  });

  test(`at ${width}px nothing scrolls sideways or is cut off, and links are 44px targets`, async ({ page }) => {
    await open(page, width);
    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
    // main trims overhanging paper, so check that no text or photo is trimmed with it.
    const cut = await page.$$eval('h1, h2, h3, p, .love__label, img, a', (els) =>
      els
        .filter((e) => !e.classList.contains('skip-link'))
        .map((e) => ({ text: (e.textContent ?? '').trim().slice(0, 30) || e.tagName, r: e.getBoundingClientRect() }))
        .filter(({ r }) => r.left < 0 || r.right > document.documentElement.clientWidth)
        .map(({ text }) => text),
    );
    expect(cut).toEqual([]);
    const boxes = await page.locator('.home-nav a, .home-btn, .home-footer a').evaluateAll((els) =>
      els.map((e) => e.getBoundingClientRect()).map((r) => ({ top: Math.round(r.top), w: r.width, h: r.height })),
    );
    for (const b of boxes) expect(Math.min(b.w, b.h)).toBeGreaterThanOrEqual(44);
    if (width >= 375) expect(new Set(boxes.slice(0, 6).map((b) => b.top)).size, 'nav on one row').toBe(1);
  });
}

for (const width of WIDTHS) {
  test(`at ${width}px the handwritten welcome shows on one line of its own, directly above the intro`, async ({ page }) => {
    await open(page, width);
    const welcome = page.locator('.home-hero__welcome');
    await expect(welcome).toBeVisible();
    await expect(welcome).toBeInViewport({ ratio: 0.99 });
    expect(await welcome.evaluate((el) => el.tagName)).toBe('P');
    expect(await welcome.evaluate((el) => getComputedStyle(el).fontFamily)).toContain('Caveat');
    await expect(page.locator('.home-hero__welcome + .home-hero__intro')).toHaveCount(1);
    const { height, line } = await welcome.evaluate((el) => ({ height: el.getBoundingClientRect().height, line: parseFloat(getComputedStyle(el).lineHeight) }));
    expect(height, 'stays on one line').toBeLessThan(line * 1.5);
    const box = (await welcome.boundingBox())!;
    const intro = (await page.locator('.home-hero__intro').boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(intro.y);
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

test('both photos load, have alt text, and are served as WebP with a JPEG fallback', async ({ page }) => {
  await open(page, 1280);
  const photos = page.locator('main img');
  await expect(photos).toHaveCount(2);
  for (const img of await photos.all()) {
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
    expect((await img.getAttribute('alt'))!.length).toBeGreaterThan(20);
    expect(await img.evaluate((el: HTMLImageElement) => el.currentSrc)).toMatch(/\.webp$/);
    expect(await img.getAttribute('src')).toMatch(/\.jpg$/);
  }
  await expect(photos.first()).toHaveAttribute('fetchpriority', 'high');
  await expect(photos.last()).toHaveAttribute('loading', 'lazy');
});

test('illustrations are hidden from assistive technology', async ({ page }) => {
  await open(page, 1280);
  await expect(page.locator('main svg:not([aria-hidden="true"])')).toHaveCount(0);
});

test('footer: her name, then exactly two links, Instagram and Facebook, each in a new tab', async ({ page }) => {
  await open(page, 1280);
  const footer = page.locator('.home-footer');
  const expected = [
    ['Instagram', 'https://www.instagram.com/meleusher/'],
    ['Facebook', 'https://www.facebook.com/MelEUsher'],
  ] as const;
  await expect(footer.locator('.home-footer__name')).toHaveText('Melissa Usher');
  const links = footer.locator('a');
  expect(tidy(await links.allTextContents())).toEqual(expected.map(([label]) => `${label}${NEW_TAB}`));
  for (const [i, [, href]] of expected.entries()) {
    await expect(links.nth(i)).toHaveAttribute('href', href);
    await expect(links.nth(i)).toHaveAttribute('target', '_blank');
    await expect(links.nth(i)).toHaveAttribute('rel', 'noopener noreferrer');
  }
  await expect(footer.getByText(/linkedin|github/i)).toHaveCount(0);
});

test('axe finds no WCAG A/AA violations on the homepage at any width', async ({ page }) => {
  for (const width of [1280, 768, 375]) {
    await open(page, width);
    const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
  }
});

test('keyboard: every link is reached in order with a visible focus ring', async ({ page }) => {
  await open(page, 1280);
  const seen: string[] = [];
  for (let i = 0; i < 11; i++) {
    await page.keyboard.press('Tab');
    const { text, ring } = await page.locator(':focus').evaluate((el) => {
      const own = getComputedStyle(el);
      const cover = getComputedStyle(el, '::after'); // the Code piece draws its ring around the whole card
      return {
        text: (el.textContent ?? '').replace(/\s+/g, ' ').trim(),
        ring: [own, cover].some((s) => s.outlineStyle === 'solid' && parseFloat(s.outlineWidth) >= 2),
      };
    });
    seen.push(text);
    expect(ring, `focus ring on ${text}`).toBe(true);
  }
  expect(seen).toEqual([
    'Skip to content', `Code${NEW_TAB}`, 'Create', 'Learn', 'Grow', 'Explore', 'About',
    'Explore the paths shaping my journey', `Code${NEW_TAB}`,
    `Instagram${NEW_TAB}`, `Facebook${NEW_TAB}`,
  ]);
});

test('reduced motion: no transitions and no smooth scrolling', async ({ page }) => {
  await open(page, 1280);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe('auto');
  const moving = await page.$$eval('body.home-page *', (els) =>
    els.filter((e) => getComputedStyle(e).transitionDuration.split(',').some((d) => parseFloat(d) > 0)).map((e) => e.className.toString()),
  );
  expect(moving).toEqual([]);
});

test('the creator portfolio page carries only the under-construction message', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/creator-portfolio/');
  await page.evaluate(() => document.fonts.ready);
  const banner = page.locator('main .home-banner');
  await expect(banner).toHaveText('This page is under construction. Sorry for the temporary mess.');
  expect((await banner.boundingBox())!.y).toBe(0);
  // Caveat, rust on sage.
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
