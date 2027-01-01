// Makes og.png, apple-touch-icon.png and favicon.ico again. Needs the site: `npm run dev`, then
// `node scripts/images.js http://localhost:4321`.
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const root = new URL('../', import.meta.url);
const icon = await readFile(new URL('public/favicon.svg', root));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: 'light' });
// This is not a visit.
await page.route('https://patrol.risanb.com/**', (route) => route.abort());
// The title of the page and its shelf, a little larger.
await page.goto(process.argv[2]);
await page.addStyleTag({
  content: `header, footer, section, astro-dev-toolbar { display: none !important }
    main { max-width: none !important; padding: 0 64px !important }
    main > div { padding-top: 104px !important } h1 { font-size: 104px !important } h1 + p { font-size: 26px !important } nav { margin-top: 116px !important }`,
});
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: new URL('public/og.png', root).pathname });
await browser.close();

await sharp(icon, { density: 600 })
  .resize(180)
  .flatten({ background: '#2e3a8c' })
  .png()
  .toFile(new URL('public/apple-touch-icon.png', root).pathname);
const png = await sharp(icon, { density: 300 }).resize(32).png().toBuffer();
// An .ico file is a header of 22 bytes around a PNG.
const header = Buffer.alloc(22);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(1, 4);
header.writeUInt8(32, 6);
header.writeUInt8(32, 7);
header.writeUInt16LE(1, 10);
header.writeUInt16LE(32, 12);
header.writeUInt32LE(png.length, 14);
header.writeUInt32LE(22, 18);
await writeFile(new URL('public/favicon.ico', root), Buffer.concat([header, png]));
