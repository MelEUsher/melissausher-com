import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type Route } from '@playwright/test';

test.use({ reducedMotion: 'reduce' });

const API = '**/api/contact/';

const fill = async (page: Page, v = { name: 'Pat Recruiter', email: 'pat@company.example', message: 'We have a role.' }) => {
  await page.getByLabel('Name').fill(v.name);
  await page.getByLabel('Email').fill(v.email);
  await page.getByLabel('Message').fill(v.message);
};

const send = (page: Page) => page.locator('#contact-form').getByRole('button', { name: /Send/ });

test('Contact Me moves focus to the Name field', async ({ page }) => {
  await page.goto('/engineer-showcase/');
  await page.locator('.hero').getByRole('link', { name: 'Contact Me' }).click();
  await expect(page.getByLabel('Name')).toBeFocused();
  await page.locator('.site-bar').getByRole('link', { name: 'Contact Me' }).click();
  await expect(page.getByLabel('Name')).toBeFocused();
});

test('empty Send: error summary takes focus, each field is marked and described', async ({ page }) => {
  let posted = false;
  await page.route(API, (r) => ((posted = true), r.fulfill({ status: 200, body: '{"ok":true}' })));
  await page.goto('/engineer-showcase/');
  await send(page).click();

  const summary = page.locator('[data-error-summary]');
  await expect(summary).toBeVisible();
  await expect(summary).toBeFocused();
  await expect(summary).toContainText('Please fix 3 fields before sending.');

  for (const [label, text] of [
    ['Name', 'Enter your name.'],
    ['Email', 'Enter an email address, like name@company.com.'],
    ['Message', 'Write a message before sending.'],
  ] as const) {
    const field = page.getByLabel(label, { exact: true });
    await expect(field).toHaveAttribute('aria-invalid', 'true');
    await expect(field).toHaveAccessibleDescription(text);
  }
  expect(posted).toBe(false);

  // Summary links jump to their field.
  await summary.getByRole('link', { name: 'Enter your name.' }).click();
  await expect(page.getByLabel('Name')).toBeFocused();

  const results = await new AxeBuilder({ page }).include('#contact').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map((v) => `${v.id} (${v.nodes.length})`)).toEqual([]);
});

test('after the first Send, a fixed field clears when the visitor leaves it', async ({ page }) => {
  await page.goto('/engineer-showcase/');
  await send(page).click();
  await page.getByLabel('Name').fill('Pat');
  await page.getByLabel('Email').focus(); // blur Name
  await expect(page.getByLabel('Name')).not.toHaveAttribute('aria-invalid');
  await expect(page.locator('#contact-name-error')).toBeHidden();
  await expect(page.locator('[data-error-summary]')).toContainText('Please fix 2 fields before sending.');

  await page.getByLabel('Email').fill('not-an-email');
  await page.getByLabel('Message').focus();
  await expect(page.getByLabel('Email')).toHaveAttribute('aria-invalid', 'true');
});

test('Sending: button reads Sending, fields are read-only, status is announced, no double send', async ({ page }) => {
  let calls = 0;
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  await page.route(API, async (route: Route) => {
    calls++;
    await gate;
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  });
  await page.goto('/engineer-showcase/');
  await fill(page);
  await send(page).click();

  await expect(send(page)).toHaveText('Sending');
  await expect(send(page)).toHaveAttribute('aria-disabled', 'true');
  await expect(page.getByLabel('Name')).toHaveJSProperty('readOnly', true);
  await expect(page.getByLabel('Message')).toHaveJSProperty('readOnly', true);
  await expect(page.locator('[data-send-status]')).toHaveText('Sending your message');

  await send(page).click({ force: true });
  await page.keyboard.press('Enter');
  release();
  await expect(page.locator('[data-sent]')).toBeVisible();
  expect(calls).toBe(1);
});

test('Sent: the form is replaced by the confirmation line, which takes focus', async ({ page }) => {
  let body: Record<string, string> = {};
  await page.route(API, async (route) => {
    body = route.request().postDataJSON();
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
  });
  await page.goto('/engineer-showcase/');
  await fill(page);
  await send(page).click();

  const line = page.locator('[data-sent]');
  await expect(line).toHaveText("Thank you for reaching out. I'll be in touch by email shortly.");
  await expect(line).toBeFocused();
  await expect(page.locator('#contact-form')).toBeHidden();
  expect(body).toEqual({ name: 'Pat Recruiter', email: 'pat@company.example', message: 'We have a role.', website: '' });
});

for (const [label, handler] of [
  ['server error (500)', (r: Route) => r.fulfill({ status: 500, body: '{"ok":false}' })],
  ['rate limit (429)', (r: Route) => r.fulfill({ status: 429, body: '{"ok":false}' })],
  ['network failure', (r: Route) => r.abort('failed')],
] as const) {
  test(`Not sent on ${label}: alert takes focus, typed text stays, Send is ready again`, async ({ page }) => {
    await page.route(API, handler);
    await page.goto('/engineer-showcase/');
    await fill(page);
    await send(page).click();

    const alert = page.getByRole('alert');
    await expect(alert).toHaveText("Your message didn't send. Please try again in a moment.");
    await expect(alert).toBeFocused();
    await expect(page.getByLabel('Name')).toHaveValue('Pat Recruiter');
    await expect(page.getByLabel('Message')).toHaveValue('We have a role.');
    await expect(send(page)).toHaveText('Send');
    await expect(send(page)).toHaveAttribute('aria-disabled', 'false');
  });
}

test('keyboard: Enter in Message adds a line, Enter in Email submits', async ({ page }) => {
  let posted = false;
  await page.route(API, (r) => ((posted = true), r.fulfill({ status: 200, body: '{"ok":true}' })));
  await page.goto('/engineer-showcase/');
  await page.getByLabel('Name').fill('Pat');
  await page.getByLabel('Message').fill('line one');
  await page.getByLabel('Message').press('Enter');
  await page.getByLabel('Message').pressSequentially('line two');
  await expect(page.getByLabel('Message')).toHaveValue('line one\nline two');
  expect(posted).toBe(false);
  await page.getByLabel('Email').fill('pat@company.example');
  await page.getByLabel('Email').press('Enter');
  await expect(page.locator('[data-sent]')).toBeVisible();
  expect(posted).toBe(true);
});

test('the spam trap is out of reach: not in the tab order and hidden from assistive technology', async ({ page }) => {
  await page.goto('/engineer-showcase/');
  const trap = page.locator('#contact-website');
  await expect(trap).toHaveAttribute('tabindex', '-1');
  await expect(page.locator('.form__trap')).toHaveAttribute('aria-hidden', 'true');
  await page.getByLabel('Message').focus();
  await page.keyboard.press('Tab');
  await expect(send(page)).toBeFocused();
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the form posts normally and lands on the plain confirmation page', async ({ page }) => {
    let contentType = '';
    let posted = '';
    await page.route(API, async (route) => {
      contentType = route.request().headers()['content-type'] ?? '';
      posted = route.request().postData() ?? '';
      await route.fulfill({ status: 303, headers: { Location: '/engineer-showcase/sent/' } });
    });
    await page.goto('/engineer-showcase/');
    await fill(page);
    await send(page).click();
    await expect(page).toHaveURL(/\/engineer-showcase\/sent\/$/);
    await expect(page.locator('h1')).toHaveText("Thank you for reaching out. I'll be in touch by email shortly.");
    expect(contentType).toContain('application/x-www-form-urlencoded');
    expect(new URLSearchParams(posted).get('name')).toBe('Pat Recruiter');
  });

  test('native required validation blocks an empty post', async ({ page }) => {
    let posted = false;
    await page.route(API, (r) => ((posted = true), r.fulfill({ status: 303, headers: { Location: '/engineer-showcase/sent/' } })));
    await page.goto('/engineer-showcase/');
    await send(page).click();
    await expect(page).toHaveURL(/\/engineer-showcase\/$/);
    expect(posted).toBe(false);
  });
});

test('fixing the last field and clicking Send sends on the first click (no layout-shift miss)', async ({ page }) => {
  let calls = 0;
  await page.route(API, (r) => (calls++, r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' })));
  await page.goto('/engineer-showcase/');
  await send(page).click(); // all three errors and the summary show
  await page.getByLabel('Name').fill('Pat');
  await page.getByLabel('Email').fill('pat@company.example');
  await page.getByLabel('Message').fill('Hello'); // focus stays in Message
  await send(page).click(); // the blur and the click happen together
  await expect(page.locator('[data-sent]')).toBeVisible();
  expect(calls).toBe(1);
});
