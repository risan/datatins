// Draws og.png, apple-touch-icon.png and favicon.ico again: `node scripts/images.js`.
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const root = new URL('../', import.meta.url);
const icon = await readFile(new URL('public/favicon.svg', root));
const font = (
  await readFile(
    new URL(
      'node_modules/@fontsource-variable/schibsted-grotesk/files/schibsted-grotesk-latin-wght-normal.woff2',
      root,
    ),
  )
).toString('base64');
const mark = String(icon).replace(/<rect[^>]*>/, '');
const cover = (await readFile(new URL('public/covers/bencana.webp', root))).toString('base64');

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(`<style>
@font-face { font-family: S; src: url(data:font/woff2;base64,${font}); font-weight: 400 900; }
body { margin: 0; height: 630px; overflow: hidden; background: #2e3a8c; color: #f3f1ec; font-family: S; position: relative; }
svg { position: absolute; left: 62px; top: 60px; width: 110px; }
h1 { position: absolute; left: 72px; top: 200px; margin: 0; font-size: 76px; font-weight: 700; letter-spacing: -.03em; line-height: 1; }
p { position: absolute; left: 72px; top: 296px; width: 320px; margin: 0; font-size: 34px; text-wrap: balance; line-height: 1.25; color: #cbcdd8; }
img { position: absolute; left: 430px; top: 72px; width: 860px; border-radius: 6px; }
</style>${mark}<h1>datatins</h1><p>Eleven tins of open data</p><img src="data:image/webp;base64,${cover}">`);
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
