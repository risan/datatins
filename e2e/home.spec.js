import { expect, test } from '@playwright/test';
import { SITES } from '../src/lib/sites.js';

const timeOf = (film) => film.evaluate((element) => element.currentTime);
const isPaused = (film) => film.evaluate((element) => element.paused);

for (const [path, language, width] of [
  ['/', 'en', 1440],
  ['/id/', 'id', 390],
]) {
  test(`shows every site on ${path} at ${width}px`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.setViewportSize({ width, height: 900 });
    await page.goto(path);
    await expect(page.locator('html')).toHaveAttribute('lang', language);
    await expect(page.locator('.sites a')).toHaveCount(SITES.length);

    for (const site of SITES) {
      const link = page.locator(`.sites a[href="https://${site.host}${site.paths[language]}"]`);
      await link.scrollIntoViewIfNeeded();
      await expect(link).toContainText(site[language]);
      await expect.poll(() => link.locator('img').evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
      await expect.poll(() => timeOf(link.locator('video'))).toBeGreaterThan(0);
    }

    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}

test('the pause button stops the films and is remembered', async ({ page }) => {
  await page.goto('/');
  const film = page.locator('video').first();
  await expect.poll(() => timeOf(film)).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Pause the films' }).click();
  await expect.poll(() => isPaused(film)).toBe(true);

  await page.reload();
  await page.getByRole('button', { name: 'Play the films' }).click();
  await expect.poll(() => timeOf(film)).toBeGreaterThan(0);
});

test('nothing moves or loads for a reader who asked for less motion', async ({ browser }) => {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  const films = [];
  page.on('request', (request) => request.url().endsWith('.mp4') && films.push(request.url()));
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Play the films' })).toBeVisible();
  await page.waitForTimeout(400);
  expect(films).toEqual([]);
  await page.close();
});

test('the films stop when the reader asks for less motion later', async ({ page }) => {
  await page.goto('/');
  const film = page.locator('video').first();
  await expect.poll(() => timeOf(film)).toBeGreaterThan(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.getByRole('button', { name: 'Play the films' })).toBeVisible();
  await expect.poll(() => isPaused(film)).toBe(true);
});

test('a film loads and runs only while it is on the screen', async ({ page }) => {
  const films = [];
  page.on('request', (request) => request.url().endsWith('.mp4') && films.push(request.url()));
  await page.setViewportSize({ width: 390, height: 700 });
  await page.goto('/');
  const [first, last] = [page.locator('video').first(), page.locator('video').last()];
  await expect.poll(() => timeOf(first)).toBeGreaterThan(0);
  expect(films.some((url) => url.includes(SITES.at(-1).cover))).toBe(false);

  await last.scrollIntoViewIfNeeded();
  await expect.poll(() => timeOf(last)).toBeGreaterThan(0);
  await expect.poll(() => isPaused(first)).toBe(true);
});

test('the theme and the language can change', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Theme: system' }).click();
  await page.getByRole('button', { name: 'Theme: light' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('link', { name: 'ID', exact: true }).click();
  await expect(page).toHaveURL(/\/id\/$/);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});
