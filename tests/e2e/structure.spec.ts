import { expect, test } from '@playwright/test';

test('heading outline: one H1, an H2 per section, an H3 per project card', async ({ page }) => {
  await page.goto('/engineer-showcase/');

  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveText('Melissa Usher');

  const h2 = await page.locator('main h2').allTextContents();
  expect(h2.map((t) => t.trim())).toEqual([
    'Projects, Live and on GitHub',
    'How I Work',
    'Experience',
    'What I Want to Work on Next',
    "Let's Talk",
  ]);

  const cards = page.locator('#projects article');
  await expect(cards).toHaveCount(7);
  for (const card of await cards.all()) {
    await expect(card.locator('h3')).toHaveCount(1);
  }
  await expect(page.locator('h3')).toHaveCount(7);

  // No heading level is skipped.
  const levels = await page.$$eval('h1, h2, h3, h4, h5, h6', (els) => els.map((e) => Number(e.tagName[1])));
  for (let i = 1; i < levels.length; i++) expect(levels[i]! - levels[i - 1]!).toBeLessThanOrEqual(1);
});

test('project cards follow Jack\u2019s order and each ends in something to click', async ({ page }) => {
  await page.goto('/engineer-showcase/');
  const titles = await page.locator('#projects article h3').allTextContents();
  expect(titles).toEqual([
    'Kingdom Exchange Mission Network',
    'The Free Range Dev',
    'Biohacking Optimizer',
    'BYOB, an Envelope Budgeting App (Elev8Tek)',
    'AI Operations System',
    'Secure AI API Integration Tutorial',
    'Personal Transport API',
  ]);
  for (const card of await page.locator('#projects article').all()) {
    expect(await card.locator('.card__links a, .card__links summary').count()).toBeGreaterThan(0);
  }
});

test('stats expose their full original wording to assistive technology', async ({ page }) => {
  await page.goto('/engineer-showcase/');
  const srText = await page.locator('.stats .sr-only').allTextContents();
  expect(srText).toEqual([
    '113 tests across 19 modules in a FastAPI backend, on GitHub',
    '25% faster queries after a MySQL to PostgreSQL migration',
    '40% higher form completion on React and TypeScript components',
    '17-agent AI operations system I designed and run daily, in Projects',
  ]);
});

test('AI operations diagram opens from its card and has a text description', async ({ page }) => {
  await page.goto('/engineer-showcase/');
  const toggle = page.getByText('View diagram');
  await toggle.click();
  const figure = page.locator('.diagram__figure');
  await expect(figure).toBeVisible();
  await expect(page.locator('#ai-ops-diagram-desc')).toContainText('verification step');
});

test('Experience lists every role newest first, from the resume data', async ({ page }) => {
  await page.goto('/engineer-showcase/');
  const titles = await page.locator('#experience .role__title').allTextContents();
  expect(titles.map((t) => t.replace(/\s+/g, ' ').trim())).toEqual([
    'Founder & Principal Engineer, The Free Range Dev, LLC',
    'Full-Stack Software Engineer, Elev8Tek',
    'Project Manager, Elev8Tek',
    'Marketing Operations & CRM (GoHighLevel), Elev8Tek',
    'Junior Software Developer, TechJoy Software',
    'Academic Recruiting Counselor | Enrollment & Admissions, Job Corps',
    'Emergency Communications Supervisor, Johnson County Emergency Communications',
    'Independent Sales Representative | Agency Owner, Farmers Insurance',
    'Independent Sales Representative, GMAC Real Estate',
    'Independent Sales Representative & Office Manager, Fire Specialists, Inc.',
  ]);
  const dates = await page.locator('#experience .role__dates').allTextContents();
  expect(dates.map((t) => t.trim())).toEqual([
    'June 2025 to Present',
    'Oct 2025 to June 2026',
    'Jan 2026 to June 2026',
    'Dec 2025 to June 2026',
    'Jan 2024 to Nov 2025',
    '2014 to 2015',
    'Jul 2002 to Aug 2010',
    '2007 to 2008',
    '2005 to 2006',
    '2004',
  ]);
});

for (const [name, id] of [['Projects', 'projects'], ['Experience', 'experience']] as const) {
  test(`the ${name} tab in both navs scrolls to the ${name} section in the same tab`, async ({ page }) => {
    for (const [nav, width] of [['.site-tabs--desktop', 1280], ['.site-tabs--mobile', 390]] as const) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/engineer-showcase/');
      const link = page.locator(nav).getByRole('link', { name, exact: true });
      await expect(link).toHaveAttribute('href', `#${id}`);
      await expect(link).not.toHaveAttribute('target', /.+/);
      await link.click();
      await expect(page).toHaveURL(new RegExp(`/engineer-showcase/#${id}$`));
      await expect(page.locator(`#${id}-heading`)).toBeInViewport();
    }
  });
}

test('no Showcase tab remains in the site bar', async ({ page }) => {
  await page.goto('/engineer-showcase/');
  await expect(page.locator('.site-bar a', { hasText: 'Showcase' })).toHaveCount(0);
});

test('both navs list the tabs in order: Projects, How I Work, Experience, Resume', async ({ page }) => {
  await page.goto('/engineer-showcase/');
  for (const nav of ['.site-tabs--desktop', '.site-tabs--mobile']) {
    const labels = await page.locator(`${nav} a`).allTextContents();
    expect(labels.map((l) => l.trim())).toEqual(['Projects', 'How I Work', 'Experience', 'Resume']);
  }
});

test('the four mobile tabs fit on one row at 390px without scrolling sideways', async ({ page }) => {
  for (const width of [390]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/engineer-showcase/');
    await page.evaluate(() => document.fonts.ready);
    const nav = page.locator('.site-tabs--mobile');
    const { scrollWidth, clientWidth } = await nav.evaluate((el) => ({ scrollWidth: el.scrollWidth, clientWidth: el.clientWidth }));
    expect(scrollWidth, `tabs overflow at ${width}px`).toBeLessThanOrEqual(clientWidth);
    const boxes = await nav.locator('a').evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => ({ top: Math.round(r.top), w: r.width, h: r.height })));
    expect(new Set(boxes.map((b) => b.top)).size, `tabs wrap at ${width}px`).toBe(1);
    for (const b of boxes) expect(Math.min(b.w, b.h)).toBeGreaterThanOrEqual(44);
  }
});

test('section bands alternate: no two neighbours share a background', async ({ page }) => {
  await page.goto('/engineer-showcase/');
  const grounds = await page.$$eval('main > section', (els) => els.map((e) => getComputedStyle(e).backgroundColor));
  expect(grounds).toHaveLength(6);
  for (let i = 1; i < grounds.length; i++) expect(grounds[i], `section ${i} matches section ${i - 1}`).not.toBe(grounds[i - 1]);
});

for (const width of [375, 390]) {
  test(`at ${width}px the name and Contact Me share one row, and the four tabs fit on the row below`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/engineer-showcase/');
    await page.evaluate(() => document.fonts.ready);
    const name = (await page.locator('.site-bar [data-site-name]').boundingBox())!;
    const contact = (await page.locator('.site-bar').getByRole('link', { name: 'Contact Me' }).boundingBox())!;
    expect(Math.abs(name.y + name.height / 2 - (contact.y + contact.height / 2)), 'name and Contact Me on one row').toBeLessThan(4);
    expect(name.x + name.width, 'name does not run into Contact Me').toBeLessThan(contact.x);
    const nav = page.locator('.site-tabs--mobile');
    const { scrollWidth, clientWidth } = await nav.evaluate((el) => ({ scrollWidth: el.scrollWidth, clientWidth: el.clientWidth }));
    expect(scrollWidth, `tabs overflow at ${width}px`).toBeLessThanOrEqual(clientWidth);
    const boxes = await nav.locator('a').evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => ({ top: Math.round(r.top), w: r.width, h: r.height })));
    expect(new Set(boxes.map((b) => b.top)).size, `tabs wrap at ${width}px`).toBe(1);
    for (const b of boxes) expect(Math.min(b.w, b.h)).toBeGreaterThanOrEqual(44);
    expect(boxes[0]!.top, 'tabs sit below the name row').toBeGreaterThanOrEqual(Math.round(name.y + name.height));
  });
}
