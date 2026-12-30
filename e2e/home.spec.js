import { expect, test } from '@playwright/test';
import { SITES as ALL } from '../src/lib/sites.js';

const SITES = ALL.map(({ picture }) => picture);

const ink = (canvas) =>
  canvas.evaluate((element) => {
    const { data } = element.getContext('2d').getImageData(0, 0, element.width, element.height);
    let sum = 0;

    for (let at = 0; at < data.length; at += 4) {
      sum = (sum * 31 + data[at] + data[at + 1] + data[at + 3]) % 1_000_000_007;
    }

    return sum;
  });

for (const [path, language, width] of [
  ['/', 'en', 1440],
  ['/id/', 'id', 390],
]) {
  test(`shows ten sites on ${path} at ${width}px`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.setViewportSize({ width, height: 900 });
    await page.goto(path);
    await expect(page.locator('html')).toHaveAttribute('lang', language);
    await expect(page.locator('.tin a')).toHaveCount(10);

    // `site` is the class of the tin and the name of its picture.
    for (const site of SITES) {
      const canvas = page.locator(`.tin-${site} a canvas`);
      await expect(canvas).toHaveCount(1);
      await expect(canvas).toHaveAttribute('data-name', site);
    }

    for (const canvas of await page.locator('canvas').all()) {
      await canvas.scrollIntoViewIfNeeded();
      await expect.poll(() => ink(canvas)).not.toBe(0);
    }

    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}

test('the pause button stops the pictures and is remembered', async ({ page }) => {
  await page.goto('/');
  const canvas = page.locator('canvas').first();
  await expect.poll(() => ink(canvas)).not.toBe(0);
  const moving = await ink(canvas);
  await expect.poll(() => ink(canvas)).not.toBe(moving);

  await page.getByRole('button', { name: 'Pause the pictures' }).click();
  const paused = await ink(canvas);
  await page.waitForTimeout(400);
  expect(await ink(canvas)).toBe(paused);

  await page.reload();
  await expect(page.getByRole('button', { name: 'Play the pictures' })).toBeVisible();
});

test('nothing moves for a reader who asked for less motion', async ({ browser }) => {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  await page.goto('/');
  const canvas = page.locator('canvas').first();
  await expect.poll(() => ink(canvas)).not.toBe(0);
  const first = await ink(canvas);
  await page.waitForTimeout(400);
  expect(await ink(canvas)).toBe(first);
  await page.close();
});

test('the theme and the language can change', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Theme: system' }).click();
  await page.getByRole('button', { name: 'Theme: light' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('link', { name: 'ID', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Data terbuka, dalam kaleng');
  await expect(page.locator('.tin-wilayah a')).toHaveAttribute('href', 'https://wilayah.datatins.com/');
});

test('a picture loads only when it comes near the screen', async ({ page }) => {
  const loaded = [];
  page.on('request', (request) => loaded.push(new URL(request.url()).pathname));
  await page.setViewportSize({ width: 390, height: 600 });
  await page.goto('/');
  await expect.poll(() => ink(page.locator('.tin-country canvas'))).not.toBe(0);
  const isWorkset = (path) => path.startsWith('/moves/') || path.includes('workset');
  const isLoaded = (site) => loaded.some((path) => path.includes(`/${site}.`));
  expect(isLoaded('country')).toBe(true);
  expect(SITES.slice(4).filter(isLoaded)).toEqual([]);
  expect(loaded.filter(isWorkset)).toEqual([]);

  await page.locator('.tin-workset').scrollIntoViewIfNeeded();
  await expect.poll(() => ink(page.locator('.tin-workset canvas'))).not.toBe(0);
  expect(loaded.filter(isWorkset).length).toBeGreaterThan(4);
});

test('a broken picture and a missing font do not stop the others', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route(/\.woff2?$/, (route) => route.abort());
  await page.addInitScript(() => {
    const { getContext } = HTMLCanvasElement.prototype;

    HTMLCanvasElement.prototype.getContext = function (...values) {
      return this.dataset.name === 'country' && window.isBroken ? null : getContext.apply(this, values);
    };
  });
  await page.goto('/');
  // It breaks while it moves.
  await expect.poll(() => ink(page.locator('.tin-country canvas'))).not.toBe(0);
  await page.evaluate(() => {
    window.isBroken = true;
  });
  await expect.poll(() => errors.length).toBe(1);

  const canvas = page.locator('.tin-fx canvas');
  const first = await ink(canvas);
  await expect.poll(() => ink(canvas)).not.toBe(first);
  await page.setViewportSize({ width: 900, height: 800 });
  await expect.poll(() => ink(canvas)).not.toBe(0);
  expect(errors).toHaveLength(1);
});

test('nothing runs when the only picture on the screen is broken', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
    const request = window.requestAnimationFrame;
    window.frameCount = 0;

    window.requestAnimationFrame = (callback) => {
      window.frameCount += 1;

      return request(callback);
    };
  });
  const broken = page.waitForEvent('pageerror');
  await page.goto('/');
  await broken;
  await page.waitForTimeout(300);
  const count = await page.evaluate(() => window.frameCount);
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => window.frameCount)).toBe(count);
});

test('a picture that loaded below the screen shows its still moment after a pause', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 600 });
  await page.goto('/');
  // The third tin is below the screen, but near enough to load.
  const canvas = page.locator('.tin-fx canvas');
  await expect(canvas).not.toBeInViewport();
  await expect.poll(() => ink(canvas)).not.toBe(0);
  const still = await ink(canvas);
  await page.getByRole('button', { name: 'Pause the pictures' }).click();
  await canvas.scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  expect(await ink(canvas)).toBe(still);
});

test('the pictures stop when the reader asks for less motion later', async ({ page }) => {
  await page.goto('/');
  const canvas = page.locator('canvas').first();
  await expect.poll(() => ink(canvas)).not.toBe(0);
  const moving = await ink(canvas);
  await expect.poll(() => ink(canvas)).not.toBe(moving);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.getByRole('button', { name: 'Play the pictures' })).toBeVisible();
  const stopped = await ink(canvas);
  await page.waitForTimeout(400);
  expect(await ink(canvas)).toBe(stopped);
});
