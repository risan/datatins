// Draws og.png, apple-touch-icon.png and favicon.ico again: `node scripts/images.js`.
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const root = new URL('../', import.meta.url);
const icon = await readFile(new URL('public/favicon.svg', root));
const colors = {
  country: ['#dc9a66', '#2d7a80'],
  wilayah: ['#6f79bd', '#f3e6db'],
  fx: ['#dc9a66', '#212a6b'],
  saham: ['#5cc2b1', '#232428'],
  reksadana: ['#9a6aa6', '#e4e0d6'],
  biayahidup: ['#dc9a66', '#8e4e24'],
  apbd: ['#6f79bd', '#dfe1f0'],
  bencana: ['#dc9a66', '#1a2152'],
  quran: ['#2d7a80', '#f3e6db'],
  workset: ['#b2361f', '#ece7dc'],
};
const font = (
  await readFile(
    new URL(
      'node_modules/@fontsource-variable/schibsted-grotesk/files/schibsted-grotesk-latin-wght-normal.woff2',
      root,
    ),
  )
).toString('base64');
const mark = String(icon).replace(/<rect[^>]*>/, '');
const tins = Object.values(colors)
  .map(([lid, field]) => `<div><i style="background:${lid}"></i><b style="background:${field}"></b></div>`)
  .join('');

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(`<style>
@font-face { font-family: S; src: url(data:font/woff2;base64,${font}); font-weight: 400 900; }
body { margin: 0; height: 630px; background: #2e3a8c; color: #f3f1ec; font-family: S; position: relative; }
svg { position: absolute; left: 62px; top: 60px; width: 120px; }
h1 { position: absolute; left: 80px; top: 205px; margin: 0; font-size: 92px; letter-spacing: -.03em; line-height: 1; }
p { position: absolute; left: 80px; top: 322px; margin: 0; font-size: 36px; color: #cbcdd8; }
section { position: absolute; left: 80px; right: 80px; bottom: 76px; display: grid; grid-template-columns: repeat(10, 1fr); gap: 16px; }
i { display: block; height: 16px; border-radius: 14px 0; margin-bottom: 4px; }
b { display: block; height: 82px; border-radius: 0 0 16px 16px; }
</style>${mark}<h1>datatins</h1><p>Open data, in tins</p><section>${tins}</section>`);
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
