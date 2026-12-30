import rows from '../data/stocks.json';
import { clamp, COLORS, text } from '../lib/draw.js';

const SECTORS = [
  '#a3abf0',
  '#dc9a66',
  '#5cc2b1',
  '#d17fa6',
  '#d4bb55',
  '#73b3d8',
  '#e98a63',
  '#8f9fe8',
  '#57c48e',
  '#c9c5bc',
  '#c497cf',
  '#9b968c',
];
const FIRST = 1980;
const LAST = rows.at(-1)[0];

// The half year at the end lets the last squares finish.
// One square for each stock, in the year it came to the exchange. The colour is its sector.
export const seconds = 13;
export const still = 11;

export function draw({ ctx, w, h, time, locale }) {
  const year = FIRST + clamp(time / 10) * (LAST + 1.5 - FIRST);
  const box = { x: 16, y: 46, w: w - 32, h: h - 62 };
  const step = Math.sqrt((box.w * box.h) / rows.length);
  const columns = Math.ceil(box.w / step);
  const size = box.w / columns;
  let shown = 0;

  rows.forEach(([listed, sector], index) => {
    // The stocks of one year come one after the other.
    const age = (year - listed - (index % 17) / 17) * 2;

    if (age <= 0) {
      return;
    }

    shown += 1;
    const side = (size - 1.5) * clamp(age);
    const x = box.x + (index % columns) * size + (size - side) / 2;
    const y = box.y + Math.floor(index / columns) * size + (size - side) / 2;
    ctx.fillStyle = age < 1 ? COLORS.cream : SECTORS[sector];
    ctx.fillRect(x, y, side, side);
  });

  const word = locale === 'id' ? 'saham' : 'stocks';
  text(ctx, `${shown.toLocaleString(locale)} ${word}`, 16, 32, { size: 20, weight: 700 });
  text(ctx, String(Math.min(LAST, Math.floor(year))), w - 16, 31, {
    size: 13,
    align: 'right',
    mono: true,
    color: COLORS.orange,
  });
}
