import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.use({ reducedMotion: 'reduce' });

const heroResume = (page: import('@playwright/test').Page) =>
  page.locator('.hero').getByRole('link', { name: 'View My Resume' });

test('opens from the keyboard, loads the resume, and traps focus', async ({ page }) => {
  await page.goto('/engineer-showcase/');
  await heroResume(page).focus();
  await page.keyboard.press('Enter');

  const dialog = page.getByRole('dialog', { name: 'Resume' });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('#resume')).toContainText('Melissa E Usher');
  await expect(dialog.locator('#resume')).toContainText('Technical Skills');

  // Focus is inside the dialog, and stays inside through a full Tab cycle.
  expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true);
  for (let i = 0; i < 30; i++) {
    await page.keyboard.press('Tab');
    const inside = await dialog.evaluate((d) => d.contains(document.activeElement));
    const onPage = await page.evaluate(() => document.activeElement === document.body);
    expect(inside || onPage).toBe(true);
  }

  // The inserted resume sits under the dialog heading, not as a second H1.
  await expect(page.locator('h1')).toHaveCount(1);
});

test('Escape closes it and focus returns to the button that opened it', async ({ page }) => {
  await page.goto('/engineer-showcase/');
  await heroResume(page).focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Resume' });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(heroResume(page)).toBeFocused();
});

test('Close button and a click on the dimmed page both close it', async ({ page }) => {
  await page.goto('/engineer-showcase/');
  const dialog = page.getByRole('dialog', { name: 'Resume' });

  await page.locator('.site-tabs--desktop').getByRole('link', { name: 'Resume' }).click();
  await expect(dialog).toBeVisible();
  await page.getByRole('button', { name: 'Close resume' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator('.site-tabs--desktop').getByRole('link', { name: 'Resume' })).toBeFocused();

  await page.locator('#experience').getByRole('link', { name: 'View My Resume' }).click();
  await expect(dialog).toBeVisible();
  await page.mouse.click(20, 300); // left of the 760px panel
  await expect(dialog).toBeHidden();
});

test('footer Contact Me closes the window and moves to the contact section', async ({ page }) => {
  await page.goto('/engineer-showcase/');
  await heroResume(page).click();
  const dialog = page.getByRole('dialog', { name: 'Resume' });
  await expect(dialog.locator('#resume')).toBeVisible();
  await dialog.getByRole('link', { name: 'Contact Me' }).click();
  await expect(dialog).toBeHidden();
  const focusedInContact = await page.evaluate(() => !!document.activeElement?.closest('#contact'));
  expect(focusedInContact).toBe(true);
});

test('Save links to the PDF with a clean filename', async ({ page }) => {
  await page.goto('/engineer-showcase/');
  await heroResume(page).click();
  const save = page.getByRole('dialog', { name: 'Resume' }).getByRole('link', { name: 'Save' });
  await expect(save).toHaveAttribute('href', '/engineer-showcase/Melissa-Usher-Resume.pdf');
  await expect(save).toHaveAttribute('download', 'Melissa-Usher-Resume.pdf');
});

test('open window passes axe', async ({ page }) => {
  await page.goto('/engineer-showcase/');
  await heroResume(page).click();
  await expect(page.getByRole('dialog', { name: 'Resume' }).locator('#resume')).toBeVisible();
  const results = await new AxeBuilder({ page }).include('#resume-dialog').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(results.violations.map((v) => `${v.id} (${v.nodes.length})`)).toEqual([]);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('View My Resume opens the resume page in a new tab', async ({ page }) => {
    await page.goto('/engineer-showcase/');
    const [resumeTab] = await Promise.all([page.waitForEvent('popup'), heroResume(page).click()]);
    await expect(resumeTab).toHaveURL(/\/engineer-showcase\/resume\/$/);
    await expect(resumeTab.locator('h1')).toHaveText('Melissa E Usher');
    await expect(page).toHaveURL(/\/engineer-showcase\/$/);
  });
});
