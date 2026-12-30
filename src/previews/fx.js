import rows from '../data/pound.json';
import { clamp, COLORS, text } from '../lib/draw.js';

const FIRST = rows[0][0];
const LAST = rows.at(-1)[0];
const TOP = Math.max(...rows.map(([, dollars]) => dollars));

// The price of one pound in dollars. The line draws itself in 9 seconds and then rests.
export const seconds = 12;
export const still = 10;

export function draw({ ctx, w, h, time, locale }) {
  const share = clamp(time / 9);
  const count = Math.max(2, Math.round(rows.length * share));
  const place = ([year, dollars]) => [
    16 + ((year - FIRST) / (LAST - FIRST)) * (w - 44),
    h - 26 - (dollars / TOP) * (h - 74),
  ];

  ctx.lineWidth = 1;

  for (const dollars of [0, 5, 10]) {
    const [, y] = place([FIRST, dollars]);
    ctx.strokeStyle = 'rgb(243 241 236 / 16%)';
    ctx.beginPath();
    ctx.moveTo(16, Math.round(y) + 0.5);
    ctx.lineTo(w - 16, Math.round(y) + 0.5);
    ctx.stroke();
  }

  ctx.beginPath();

  for (const row of rows.slice(0, count)) {
    ctx.lineTo(...place(row));
  }

  ctx.strokeStyle = COLORS.cream;
  ctx.lineWidth = 1.75;
  ctx.lineJoin = 'round';
  ctx.stroke();

  const now = rows[count - 1];
  const [x, y] = place(now);
  ctx.beginPath();
  ctx.arc(x, y, 4, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.orange;
  ctx.fill();

  const dollars = now[1].toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  text(ctx, `£1 = $${dollars}`, 16, 32, { size: 20, weight: 700 });
  text(ctx, String(Math.floor(now[0])), w - 16, 31, { size: 13, align: 'right', mono: true, color: COLORS.orange });
}
