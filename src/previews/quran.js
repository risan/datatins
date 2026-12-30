import verse from '../data/verse.json';
import { COLORS, text, turn } from '../lib/draw.js';

const EACH = 3.6;

// The first verse stays. Its translations take turns below it.
export const seconds = verse.translations.length * EACH;
export const still = 1.5;

function lines(ctx, words, width) {
  // Japanese has no spaces between the words.
  const parts = words.includes(' ') ? words.split(/(?<= )/) : [...words];
  const result = [''];

  for (const part of parts) {
    if (ctx.measureText(result.at(-1) + part).width > width) {
      result.push('');
    }

    result[result.length - 1] += part;
  }

  return result;
}

export function draw({ ctx, w, h, time }) {
  const { index, alpha } = turn(time, verse.translations.length, EACH);
  const { code, text: words } = verse.translations[index];

  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.ink;
  ctx.font = '400 100px "Amiri"';
  const size = Math.min(40, (100 * (w - 40)) / ctx.measureText(verse.arabic).width);
  ctx.font = `400 ${size}px "Amiri"`;
  ctx.fillText(verse.arabic, w / 2, h * 0.43);
  ctx.restore();

  ctx.globalAlpha = alpha;
  ctx.font = '500 13px "Schibsted Grotesk Variable", sans-serif';
  lines(ctx, words, w - 64).forEach((line, at) => {
    text(ctx, line, w / 2, h * 0.7 + at * 18, { size: 13, align: 'center', color: '#3f3c36' });
  });
  text(ctx, code, w - 16, h - 12, { size: 11, mono: true, align: 'right', color: '#8e4e24' });
  ctx.globalAlpha = 1;
}
