import { expect, test } from '@playwright/test';

// Written out here, so a mistake in src/lib/sites.js does not change what the tests expect: the cover, then the
// address in English and in Indonesian.
const SITES = [
  ['bencana', 'https://bencana.datatins.com/en/', 'https://bencana.datatins.com/'],
  ['wilayah', 'https://wilayah.datatins.com/en/', 'https://wilayah.datatins.com/'],
  ['country', 'https://country.datatins.com/', 'https://country.datatins.com/id/'],
  ['fx', 'https://fx.datatins.com/', 'https://fx.datatins.com/id/'],
  ['saham', 'https://saham.datatins.com/en/', 'https://saham.datatins.com/'],
  ['reksadana', 'https://reksadana.datatins.com/en/', 'https://reksadana.datatins.com/'],
  ['apbd', 'https://apbd.datatins.com/en/', 'https://apbd.datatins.com/'],
  ['biayahidup', 'https://biayahidup.datatins.com/en/', 'https://biayahidup.datatins.com/'],
  ['quran', 'https://quran.datatins.com/', 'https://quran.datatins.com/'],
  ['workset', 'https://workset.datatins.com/', 'https://workset.datatins.com/'],
  ['sekolah', 'https://sekolah.datatins.com/en/', 'https://sekolah.datatins.com/'],
];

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

    for (const [index, [cover, english, indonesian]] of SITES.entries()) {
      const link = page.locator('.sites a').nth(index);
      await expect(link).toHaveAttribute('href', language === 'en' ? english : indonesian);
      await link.scrollIntoViewIfNeeded();
      await expect(link.locator('img')).toHaveAttribute('src', `/covers/${cover}.webp`);
      await expect.poll(() => link.locator('img').evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
      await expect.poll(() => timeOf(link.locator('video'))).toBeGreaterThan(0);
      await expect(link.locator('video')).toHaveAttribute('data-src', `/covers/${cover}.mp4`);
      // Safari cannot play these files straight from the server.
      expect(await link.locator('video').evaluate((film) => film.src)).toMatch(/^blob:/);
    }

    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}

test('the last site is not alone in its row on a large screen', async ({ page }) => {
  const list = page.locator('.sites');
  const last = list.locator('li').last();
  const boxOf = (locator) => locator.boundingBox();

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const cover = await boxOf(last.locator('.cover'));
  const caption = await boxOf(last.locator('.caption'));

  expect(cover.width).toBeCloseTo((await boxOf(list.locator('.cover').first())).width, 0);
  expect(caption.x).toBeGreaterThan(cover.x + cover.width);
  expect(caption.y).toBeGreaterThan(cover.y);

  await page.setViewportSize({ width: 820, height: 900 });
  expect((await boxOf(last)).width).toBeCloseTo((await boxOf(list)).width, 0);
});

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
  page.on('request', (request) => request.url().endsWith('.mp4') && films.push(request.url().split('/').pop()));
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
  page.on('request', (request) => request.url().endsWith('.mp4') && films.push(request.url().split('/').pop()));
  await page.setViewportSize({ width: 390, height: 560 });
  await page.goto('/');
  const [first, last] = [page.locator('video').first(), page.locator('video').last()];
  await expect.poll(() => timeOf(first)).toBeGreaterThan(0);
  await page.waitForTimeout(300);
  expect([...new Set(films)]).toEqual(['bencana.mp4']);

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

test('the films stop in a hidden tab and behind the header', async ({ page }) => {
  await page.setViewportSize({ width: 610, height: 500 });
  await page.goto('/');
  const film = page.locator('video').first();
  await expect.poll(() => timeOf(film)).toBeGreaterThan(0);
  const setHidden = (value) =>
    page.evaluate((hidden) => {
      Object.defineProperty(document, 'hidden', { value: hidden, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    }, value);
  await setHidden(true);
  await expect.poll(() => isPaused(film)).toBe(true);
  await setHidden(false);
  await expect.poll(() => isPaused(film)).toBe(false);

  // More than a quarter of the cover is still in the window, but all of it is behind the header.
  await film.evaluate((element) => scrollBy(0, element.getBoundingClientRect().bottom - 47));
  expect(await film.evaluate((element) => 47 / element.clientHeight)).toBeGreaterThan(0.25);
  await expect.poll(() => isPaused(film)).toBe(true);
});

test('a film that did not load is tried again, and does not stop the others', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  let requests = 0;
  await page.route('**/covers/bencana.mp4', (route) => {
    requests += 1;

    return requests === 1 ? route.fulfill({ status: 503 }) : route.continue();
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const [first, second] = [page.locator('video').first(), page.locator('video').nth(1)];
  await expect.poll(() => timeOf(second)).toBeGreaterThan(0);
  // The other films that load do not start a new try.
  expect(requests).toBe(1);
  await page.getByRole('button', { name: 'Pause the films' }).click();
  await page.getByRole('button', { name: 'Play the films' }).click();
  await expect.poll(() => timeOf(first)).toBeGreaterThan(0);
  expect(requests).toBe(2);
  expect(errors).toEqual([]);
});

test('visits are counted, and the tests cannot reach the counter', async ({ page }) => {
  for (const [path, auto, missing] of [
    ['/', null, null],
    ['/id/', null, null],
    ['/no-such-page', 'false', ''],
    ['/id/no-such-page', 'false', ''],
  ]) {
    const failed = page.waitForEvent(
      'requestfailed',
      (request) => request.url() === 'https://patrol.risanb.com/script.js',
    );
    await page.goto(path);
    expect((await failed).failure().errorText).toBe('net::ERR_NAME_NOT_RESOLVED');
    const { site, ...rest } = await page.locator('script[data-site]').evaluate((script) => ({ ...script.dataset }));
    expect(site).toBe('datatins.com');
    expect([rest.auto ?? null, rest.missing ?? null]).toEqual([auto, missing]);
  }
});
