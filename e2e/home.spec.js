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
  await expect.poll(() => timeOf(cover)).toBeGreaterThanOrEqual(0);
  const before = await timeOf(cover);
  await expect.poll(() => timeOf(cover)).not.toBe(before);
}

/** The cover has given up, and the logo in the same box is what the reader sees. */
async function expectLogoOnly(cover) {
  await expect(cover).toHaveAttribute('data-state', 'failed');
  await expect(cover).toHaveCSS('opacity', '0');
  await expect(cover.locator('xpath=../preceding-sibling::*[name()="svg"]')).toBeVisible();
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

test('the picture of every cover changes', async ({ page }) => {
  // All covers are on the screen, so they play together.
  await page.setViewportSize({ width: 1440, height: 4000 });
  await page.goto('/');
  const covers = page.locator('main canvas');
  await expect(page.locator('main canvas[data-state=ready]')).toHaveCount(SITES.length);
  const pictures = () => covers.evaluateAll((all) => all.map((canvas) => canvas.toDataURL()));
  const before = await pictures();
  await expect
    .poll(async () => (await pictures()).filter((picture, index) => picture === before[index]).length)
    .toBe(0);
});

for (const [width, hasNames] of [
  [320, false],
  [1279, false],
  [1280, true],
]) {
  test(`the tins fit at ${width}px, and their lids open`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const tins = page.locator('main nav a');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    // Words only for screen readers are one pixel wide.
    const names = await tins.locator('span').evaluateAll((all) => all.map((name) => name.offsetWidth > 1));
    expect(names).toEqual(SITES.map(() => hasNames));

    if (width > 640) {
      const widths = await tins.evaluateAll((all) => all.map((tin) => tin.getBoundingClientRect().width));
      expect(Math.max(...widths) - Math.min(...widths)).toBeLessThan(1);
    }

    const heightOf = (part) =>
      tins
        .first()
        .locator('path')
        .nth(part)
        .evaluate((path) => path.getBoundingClientRect().y);
    const [lid, body] = [await heightOf(0), await heightOf(1)];
    await tins.first().hover();
    await expect.poll(() => heightOf(0)).toBeLessThan(lid - 2);
    expect(await heightOf(1)).toBe(body);
    await page.mouse.move(0, 0);
    await expect.poll(() => heightOf(0)).toBe(lid);
    await page.keyboard.press('Tab');
    await tins.first().focus();
    await expect.poll(() => heightOf(0)).toBeLessThan(lid - 2);
    expect(await heightOf(1)).toBe(body);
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

test('a cover behind the header does not move', async ({ page }) => {
  await page.setViewportSize({ width: 340, height: 800 });
  await page.goto('/');
  const cover = page.locator('main canvas').first();
  await cover.scrollIntoViewIfNeeded();
  await expectMoving(cover);
  const header = await page.locator('header').evaluate((element) => element.offsetHeight);
  await cover.evaluate(
    (canvas, height) => scrollBy(0, Math.ceil(canvas.getBoundingClientRect().bottom - height)),
    header,
  );
  // So much of it is on the screen that it would move if the header did not count.
  const { y, height } = await cover.boundingBox();
  expect((y + height) / height).toBeGreaterThan(0.25);
  expect(y + height).toBeLessThanOrEqual(header);
  await page.waitForTimeout(200);
  await expectStill(cover);
});

test('only the newest sight of a cover counts', async ({ page }) => {
  await page.addInitScript(() => {
    const Real = IntersectionObserver;
    window.IntersectionObserver = class extends Real {
      constructor(callback, options) {
        super(callback, options);
        this.tell = callback;
      }

      observe(element) {
        super.observe(element);

        if (element === document.querySelector('main canvas')) {
          window.see = (...ratios) => this.tell(ratios.map((ratio) => ({ intersectionRatio: ratio })));
        }
      }
    };
  });
  await page.goto('/');
  const cover = page.locator('main canvas').first();
  await cover.scrollIntoViewIfNeeded();
  await expectMoving(cover);
  await page.evaluate(() => window.see(0));
  await expectStill(cover);
  await page.evaluate(() => window.see(1, 0));
  await expectStill(cover);
  await page.evaluate(() => window.see(0, 1));
  await expectMoving(cover);
});

// The width of a cover is then 300 pixels, which is also the width of a canvas that nobody has set.
for (const reducedMotion of ['no-preference', 'reduce']) {
  test(`covers of 300 pixels are drawn, with motion: ${reducedMotion}`, async ({ browser }) => {
    const page = await browser.newPage({ reducedMotion, viewport: { width: 340, height: 800 }, deviceScaleFactor: 1 });
    await page.goto('/');

    for (const index of [0, 3]) {
      const cover = page.locator('main canvas').nth(index);
      await cover.scrollIntoViewIfNeeded();
      await expect(cover).toHaveCSS('opacity', '1');
      expect(await cover.evaluate((canvas) => [canvas.width, canvas.height])).toEqual([300, 188]);
      // The leaves of the map, which are all lighter than the ground.
      const light = await cover.evaluate((canvas) => {
        const { data } = canvas.getContext('2d').getImageData(0, 73, 300, 105);

        return data.filter((value, at) => at % 4 === 0 && value > 150).length;
      });
      expect(light).toBeGreaterThan(300);
    }

    await page.close();
  });
}

const FAILURES = {
  'its script does not load': (page) => page.route(/wilayah\.[\w-]+\.js/, (route) => route.abort()),
  'there is no canvas to draw on': (page) =>
    page.addInitScript(() => {
      const real = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function getContext(...values) {
        return this === document.querySelector('main canvas') ? null : real.apply(this, values);
      };
    }),
  'it breaks while it plays': (page) =>
    page.addInitScript(() => {
      const real = CanvasRenderingContext2D.prototype.fillRect;
      CanvasRenderingContext2D.prototype.fillRect = function fillRect(...values) {
        if (this.canvas === document.querySelector('main canvas') && this.canvas.dataset.time > 0.5) {
          throw new Error('broken');
        }

        return real.apply(this, values);
      };
    }),
};

for (const [reason, arrange] of Object.entries(FAILURES)) {
  test(`a cover leaves its logo and does not stop the others when ${reason}`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await arrange(page);
    await page.setViewportSize({ width: 1440, height: 1400 });
    await page.goto('/');
    const [first, second] = [page.locator('main canvas').first(), page.locator('main canvas').nth(1)];
    await first.scrollIntoViewIfNeeded();
    await expectMoving(second);

    if (reason === 'it breaks while it plays') {
      await expect.poll(() => timeOf(first)).toBeGreaterThan(0.5);
    }

    await expectLogoOnly(first);
    await expectMoving(second);
    expect(errors).toEqual([]);
  });
}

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
