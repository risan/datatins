import { expect, test } from '@playwright/test';

// Written out here, so a mistake in src/lib/sites.js does not change what the tests expect: the groups, then the
// address of each site in English and in Indonesian.
const GROUPS = [
  [
    'Indonesia data',
    'Data Indonesia',
    [
      ['Wilayah ID', 'https://wilayah.datatins.com/en/', 'https://wilayah.datatins.com/'],
      ['Biaya Hidup', 'https://biayahidup.datatins.com/en/', 'https://biayahidup.datatins.com/'],
      ['Sekolah', 'https://sekolah.datatins.com/en/', 'https://sekolah.datatins.com/'],
      ['Bencana', 'https://bencana.datatins.com/en/', 'https://bencana.datatins.com/'],
      ['APBD', 'https://apbd.datatins.com/en/', 'https://apbd.datatins.com/'],
    ],
  ],
  [
    'Finance data',
    'Data keuangan',
    [
      ['Saham ID', 'https://saham.datatins.com/en/', 'https://saham.datatins.com/'],
      ['Reksadana ID', 'https://reksadana.datatins.com/en/', 'https://reksadana.datatins.com/'],
      ['FX', 'https://fx.datatins.com/', 'https://fx.datatins.com/id/'],
    ],
  ],
  [
    'Others',
    'Lainnya',
    [
      ['Country', 'https://country.datatins.com/', 'https://country.datatins.com/id/'],
      ['Quran JSON', 'https://quran.datatins.com/', 'https://quran.datatins.com/'],
      ['Workset', 'https://workset.datatins.com/', 'https://workset.datatins.com/'],
    ],
  ],
];
const SITES = GROUPS.flatMap(([, , sites]) => sites);

// A cover has no time before its first picture.
const timeOf = (cover) => cover.evaluate((canvas) => Number(canvas.dataset.time ?? -1));

async function expectStill(cover) {
  await expect.poll(() => timeOf(cover)).toBeGreaterThanOrEqual(0);
  const before = await timeOf(cover);
  await cover.page().waitForTimeout(300);
  expect(await timeOf(cover)).toBe(before);
}

async function expectMoving(cover) {
  const before = await timeOf(cover);
  await expect.poll(() => timeOf(cover)).not.toBe(before);
  expect(await timeOf(cover)).toBeGreaterThan(0);
}

for (const [path, language, width] of [
  ['/', 'en', 1440],
  ['/', 'en', 820],
  ['/id/', 'id', 390],
]) {
  test(`shows every site on ${path} at ${width}px`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.setViewportSize({ width, height: 900 });
    await page.goto(path);
    await expect(page.locator('html')).toHaveAttribute('lang', language);
    await expect(page.locator('main canvas')).toHaveCount(SITES.length);

    for (const [english, indonesian, sites] of GROUPS) {
      const group = page.getByRole('region', { name: language === 'en' ? english : indonesian, exact: true });
      await expect(group.getByRole('heading', { level: 3 })).toHaveText(sites.map(([name]) => name));
    }

    for (const [index, [name, english, indonesian]] of SITES.entries()) {
      const address = language === 'en' ? english : indonesian;
      await expect(page.getByRole('navigation').getByRole('link', { name, exact: true })).toHaveAttribute(
        'href',
        address,
      );
      await expect(page.locator('main section').getByRole('link', { name, exact: true })).toHaveAttribute(
        'href',
        address,
      );
      const cover = page.locator('main canvas').nth(index);
      await cover.scrollIntoViewIfNeeded();
      await expectMoving(cover);
      await expect(cover).toHaveCSS('opacity', '1');
      // More than the ground is drawn.
      const colors = await cover.evaluate((canvas) => {
        const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);

        return new Set(new Uint32Array(data.buffer)).size;
      });
      expect(colors).toBeGreaterThan(20);
    }

    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}

test('the pause button stops the covers and is remembered', async ({ page }) => {
  await page.goto('/');
  const cover = page.locator('main canvas').first();
  await cover.scrollIntoViewIfNeeded();
  await expectMoving(cover);
  await page.getByRole('button', { name: 'Pause the pictures' }).click();
  await expectStill(cover);

  await page.reload();
  await cover.scrollIntoViewIfNeeded();
  await expectStill(cover);
  expect(await timeOf(cover)).toBe(0);
  await page.getByRole('button', { name: 'Play the pictures' }).click();
  await expectMoving(cover);
});

test('a reader who asked for less motion gets still covers', async ({ browser }) => {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Play the pictures' })).toBeVisible();
  const cover = page.locator('main canvas').first();
  await cover.scrollIntoViewIfNeeded();
  await expectStill(cover);
  expect(await timeOf(cover)).toBe(0);
  await page.close();
});

test('the covers stop when the reader asks for less motion later', async ({ page }) => {
  await page.goto('/');
  const cover = page.locator('main canvas').first();
  await cover.scrollIntoViewIfNeeded();
  await expectMoving(cover);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.getByRole('button', { name: 'Play the pictures' })).toBeVisible();
  await expectStill(cover);
});

test('a cover loads and moves only while it is on the screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 560 });
  await page.goto('/');
  const [first, last] = [page.locator('main canvas').first(), page.locator('main canvas').last()];
  await first.scrollIntoViewIfNeeded();
  await expectMoving(first);
  expect(await timeOf(last)).toBe(-1);

  await last.scrollIntoViewIfNeeded();
  await expectMoving(last);
  await expectStill(first);
});

test('the covers stop in a hidden tab', async ({ page }) => {
  await page.goto('/');
  const cover = page.locator('main canvas').first();
  await cover.scrollIntoViewIfNeeded();
  await expectMoving(cover);
  const setHidden = (value) =>
    page.evaluate((hidden) => {
      Object.defineProperty(document, 'hidden', { value: hidden, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    }, value);
  await setHidden(true);
  await expectStill(cover);
  await setHidden(false);
  await expectMoving(cover);
});

test('a cover that cannot load leaves its logo, and does not stop the others', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route(/wilayah\.[\w-]+\.js/, (route) => route.abort());
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const [first, second] = [page.locator('main canvas').first(), page.locator('main canvas').nth(1)];
  await second.scrollIntoViewIfNeeded();
  await expectMoving(second);
  await expect(first).toHaveCSS('opacity', '0');
  expect(errors).toEqual([]);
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
