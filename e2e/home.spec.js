import { expect, test } from '@playwright/test';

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
