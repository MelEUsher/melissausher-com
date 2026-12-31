import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// The creator portfolio page, in its placeholder stage.
test.use({ reducedMotion: 'reduce' });

const PATH = '/creator-portfolio/';
const MAILTO = 'mailto:ugcbymelusher@gmail.com';
const NAME_LINK = 'Melissa Usher (homepage, opens in a new tab)';
const BUTTON = 'Email Me About a Project';
const SUBHEADING = 'I develop video concepts and bring them to life on camera for brands’ channels and my own.';
const SPOT = '.pf-spot';

const open = async (page: Page, width: number, height = 800) => {
  await page.setViewportSize({ width, height });
  await page.goto(PATH);
  await page.evaluate(() => document.fonts.ready);
};

const tidy = (texts: string[]) => texts.map((t) => t.replace(/\s+/g, ' ').trim());

test('every heading, line of copy, and label is there, in order, and nothing else', async ({ page }) => {
  await open(page, 1440);
  await expect(page).toHaveTitle('Creator Portfolio, Melissa Usher');
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', SUBHEADING);
  const pieces = await page.$$eval('body :is(h1, h2, h3, p, a):not(.skip-link)', (els) =>
    els.map((e) => `${e.tagName.toLowerCase()}: ${e.textContent}`),
  );
  const card = (title: string) => [`h3: ${title}`, 'p: Product video to come'];
  const photo = (note: string) => ['p: Photo to come', `p: ${note}`];
  const expected = [
    `a: ${NAME_LINK}`,
    'p: UGC Creator',
    'h1: I turn everyday moments into product stories.',
    `p: ${SUBHEADING}`,
    `a: ${BUTTON}`,
    'h2: Meet Mel',
    'p: I’m Mel, a Gen X creator and entrepreneur with a systems-thinking brain and a practical streak. I like seeing how things work, how they connect to real life, and where the story is. I bring that perspective and my own personality to the camera.',
    'p: Pitch video to come',
    'p: Me on camera, introducing myself and my work',
    'h2: What I Can Do for Brands',
    ...card('Concept Development'),
    ...card('Problem & Solution'),
    ...card('Clear Product Demo'),
    ...card('Relatable Everyday Story'),
    `a: ${BUTTON}`,
    'h2: Product Photos',
    ...photo('Me with a product'),
    ...photo('Me with a product'),
    ...photo('Me with a product'),
    ...photo('Product only'),
    ...photo('Product only'),
    ...photo('Product only'),
    'h2: Let’s Make a Video Together',
    'p: Tell me about your product, your goals, and where the video will go.',
    `a: ${BUTTON}`,
    'a: ugcbymelusher@gmail.com',
  ];
  expect(tidy(pieces)).toEqual(expected);
  // No text sits outside those elements.
  const all = tidy([(await page.locator('body').textContent())!])[0]!.replace(/\s/g, '');
  expect(all).toBe(['Skip to content', ...expected.map((e) => e.replace(/^\w+: /, ''))].join('').replace(/\s/g, ''));
});

test('landmarks: the header comes before main, and each section is named by its heading', async ({ page }) => {
  await open(page, 1440);
  await expect(page.locator('body > header + main#main[tabindex="-1"]')).toHaveCount(1);
  await expect(page.locator('footer')).toHaveCount(0);
  for (const name of ['I turn everyday moments into product stories.', 'Meet Mel', 'What I Can Do for Brands', 'Product Photos', 'Let’s Make a Video Together']) {
    await expect(page.getByRole('region', { name, exact: true })).toHaveCount(1);
  }
});

test('one pitch, four product, and six photo spots, with nothing to play or focus', async ({ page }) => {
  await open(page, 1440);
  await expect(page.locator(SPOT)).toHaveCount(11);
  await expect(page.locator('.pf-about .pf-spot')).toHaveCount(1);
  await expect(page.locator('.pf-photos li.pf-spot')).toHaveCount(6);
  const cards = page.locator('.pf-skills li');
  await expect(cards).toHaveCount(4);
  for (const card of await cards.all()) {
    expect(await card.evaluate((e) => [...e.children].map((c) => c.tagName))).toEqual(['H3', 'DIV']);
  }
  await expect(page.locator('video, audio, iframe, object, embed, script, button, svg')).toHaveCount(0);
  await expect(page.locator(SPOT).locator('a, input, [tabindex], [role], [aria-label], img')).toHaveCount(0);
  for (const spot of await page.locator(SPOT).all()) {
    const { width, height } = (await spot.boundingBox())!;
    const ratio = (await spot.getAttribute('class'))!.includes('photo') ? 4 / 5 : 9 / 16;
    expect(width / height).toBeCloseTo(ratio, 2);
  }
});

test('the name opens the homepage in a new tab and says so, and all four email links match', async ({ page }) => {
  await open(page, 1440);
  const name = page.getByRole('banner').getByRole('link', { name: NAME_LINK, exact: true });
  await expect(name).toHaveAttribute('href', 'https://melissausher.com/');
  await expect(name).toHaveAttribute('target', '_blank');
  await expect(name).toHaveAttribute('rel', 'noopener noreferrer');
  const hrefs = await page.$$eval('a[href^="mailto:"]', (els) => els.map((e) => e.getAttribute('href')));
  expect(hrefs).toEqual([MAILTO, MAILTO, MAILTO, MAILTO]);
});

test('nothing loads from outside the site, and only this page’s two fonts load', async ({ page, baseURL }) => {
  const urls: string[] = [];
  page.on('request', (r) => urls.push(r.url()));
  await open(page, 1440);
  await page.locator('.pf-contact').scrollIntoViewIfNeeded();
  await page.waitForLoadState('networkidle');
  expect(urls.filter((u) => !u.startsWith(baseURL!))).toEqual([]);
  const families = urls.filter((u) => u.endsWith('.woff2')).map((u) => u.split('/').pop()!.match(/^(besley|hanken-grotesk)-/)?.[1] ?? u);
  expect([...new Set(families)].sort()).toEqual(['besley', 'hanken-grotesk']);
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

test('the portrait loads once, as WebP, with alt text', async ({ page }) => {
  const images: string[] = [];
  page.on('request', (r) => {
    if (r.resourceType() === 'image' && /portrait/.test(r.url())) images.push(r.url());
  });
  await open(page, 1440);
  await page.waitForLoadState('networkidle');
  const img = page.locator('img');
  await expect(img).toHaveCount(1);
  await expect(img).toHaveAttribute('alt', 'Melissa Usher, a woman with long copper hair, looking into the camera');
  await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
  expect(images).toHaveLength(1);
  expect(images[0]).toMatch(/\.webp$/);
});

test('the page is hidden from search, left out of the sitemap, and not linked from other pages', async ({ page, request }) => {
  await open(page, 1440);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  expect(await (await request.get('/sitemap-0.xml')).text()).not.toContain('creator-portfolio');
  for (const path of ['/', '/engineer-showcase/', '/engineer-showcase/resume/', '/engineer-showcase/sent/', '/engineer-showcase/not-sent/']) {
    expect(await (await request.get(path)).text(), path).not.toContain('creator-portfolio');
  }
});

for (const [width, height] of [[390, 844], [768, 1024], [1440, 900]] as const) {
  test(`the whole email button shows on the first screen at ${width}x${height}`, async ({ page }) => {
    await open(page, width, height);
    await expect(page.locator('.pf-hero .pf-button')).toBeInViewport({ ratio: 1 });
  });
}

// The last two are 200% zoom on 1440x900 and 1024x768 screens.
for (const [width, height] of [
  [320, 800], [360, 800], [390, 844], [600, 800], [767, 800], [768, 1024], [899, 800], [900, 800],
  [1024, 768], [1440, 900], [1920, 1080], [720, 450], [512, 384],
] as const) {
  test(`layout holds at ${width}x${height}`, async ({ page }) => {
    await open(page, width, height);
    const found = await page.evaluate(() => {
      const root = document.documentElement;
      const problems: string[] = [];
      if (root.scrollWidth > root.clientWidth) problems.push(`page scrolls sideways: ${root.scrollWidth}`);

      const lines = (range: Range, el: Element) => {
        const r = range.getBoundingClientRect();
        const extra = Math.max(0, (range.getClientRects()[0]!.height - parseFloat(getComputedStyle(el).lineHeight)) / 2);
        return new DOMRect(r.x, r.y + extra, r.width, r.height - 2 * extra);
      };
      // Measure the lines of text, not the element's box. A range also counts font
      // spacing above and below the line height, so that part comes off.
      const texts = [...document.querySelectorAll('body :is(h1, h2, h3, p, a):not(.skip-link)')].map((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        const hidden = el.querySelector('.sr-only');
        if (hidden) range.setEndBefore(hidden);
        return { el, name: (el.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 40), r: lines(range, el) };
      });
      for (const { el, name, r } of texts) {
        if (r.left < 0 || r.right > root.clientWidth) problems.push(`off the page: ${name}`);
        const box = el.closest('.pf-spot, .pf-card, .pf-button, header, section')!;
        const b = box.getBoundingClientRect();
        const pad = box.matches('.pf-spot') ? parseFloat(getComputedStyle(box).borderLeftWidth) : 0;
        if (r.left < b.left + pad - 0.5 || r.right > b.right - pad + 0.5 || r.top < b.top + pad - 0.5 || r.bottom > b.bottom - pad + 0.5) {
          problems.push(`outside its box: ${name}`);
        }
      }
      const hits = (a: DOMRect, b: DOMRect) =>
        a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
      texts.forEach((a, i) => {
        for (const b of texts.slice(i + 1)) if (hits(a.r, b.r)) problems.push(`overlap: ${a.name} / ${b.name}`);
      });
      const photo = document.querySelector('.pf-hero__photo')!.getBoundingClientRect();
      for (const t of texts) if (hits(photo, t.r)) problems.push(`photo covers: ${t.name}`);

      for (const a of document.querySelectorAll('a:not(.skip-link)')) {
        const { width, height } = a.getBoundingClientRect();
        if (width < 44 || height < 44) problems.push(`small link: ${a.textContent} ${width}x${height}`);
      }

      const pitch = document.querySelector('.pf-spot--pitch')!.getBoundingClientRect();
      const skills = document.querySelector('.pf-skills')!.getBoundingClientRect();
      if (pitch.top >= skills.top || pitch.bottom <= skills.top) problems.push('pitch spot does not cross into the skills section');
      for (const t of texts) if (t.el.matches('#skills-heading') && hits(pitch, t.r)) problems.push('pitch spot touches the heading');
      if (hits(pitch, document.querySelector('.pf-cards')!.getBoundingClientRect())) problems.push('pitch spot touches the cards');

      const across = (selector: string) => {
        const tops = [...document.querySelectorAll(selector)].map((e) => Math.round(e.getBoundingClientRect().top));
        return tops.filter((t) => t === tops[0]).length;
      };
      return { problems, cards: across('.pf-card'), photos: across('.pf-spot--photo') };
    });
    expect(found).toEqual({ problems: [], cards: width < 768 ? 2 : 4, photos: width < 1024 ? 3 : 6 });
  });
}

for (const width of [320, 390, 768, 1440]) {
  test(`axe finds no WCAG A/AA violations at ${width}px`, async ({ page }) => {
    await open(page, width);
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
  });
}

test('keyboard: every link is reached in order with a 3px outline that suits its background', async ({ page }) => {
  await open(page, 1440);
  const plum = 'rgb(58, 20, 49)';
  const white = 'rgb(255, 251, 252)';
  const seen: string[][] = [];
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab');
    seen.push(
      await page.locator(':focus').evaluate((el) => {
        const s = getComputedStyle(el);
        return [(el.textContent ?? '').replace(/\s+/g, ' ').trim(), s.outlineStyle, s.outlineWidth, s.outlineColor];
      }),
    );
  }
  expect(seen).toEqual([
    ['Skip to content', 'solid', '3px', white],
    [NAME_LINK, 'solid', '3px', white],
    [BUTTON, 'solid', '3px', plum],
    [BUTTON, 'solid', '3px', white],
    [BUTTON, 'solid', '3px', white],
    ['ugcbymelusher@gmail.com', 'solid', '3px', white],
  ]);
  await expect(page.locator('a')).toHaveCount(6);
});

test('no animations, transitions, or smooth scrolling', async ({ page }) => {
  await open(page, 1440);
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
