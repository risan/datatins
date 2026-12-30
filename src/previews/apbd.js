import regions from '../data/budgets.json';
import { COLORS, ease, mix, text, turn } from '../lib/draw.js';

const PARTS = [
  { color: '#2e3a8c', en: 'Staff', id: 'Pegawai', ink: COLORS.cream },
  { color: '#6f79bd', en: 'Goods', id: 'Barang & jasa', ink: COLORS.cream },
  { color: '#c0662a', en: 'Building', id: 'Modal', ink: COLORS.cream },
  { color: '#c9c5bc', en: 'Other', id: 'Lainnya', ink: COLORS.ink },
];
const POINTS = 24;
const EACH = 3.4;

// The shares of a region at an equal distance from the first year to the last one, so that two regions can blend.
const curves = regions.map(({ shares }) =>
  Array.from({ length: POINTS }, (_, point) => {
    const at = (point / (POINTS - 1)) * (shares.length - 1);
    const from = shares[Math.floor(at)];
    const to = shares[Math.min(Math.floor(at) + 1, shares.length - 1)];

    return PARTS.map((_part, part) => mix(from[part + 1], to[part + 1], at % 1));
  }),
);

export const seconds = regions.length * EACH;
export const still = 1.5;

export function draw({ ctx, w, h, time, locale }) {
  const { index, next, share, alpha } = turn(time, regions.length, EACH);
  const change = ease((share - 0.75) / 0.25);
  const [top, bottom] = [46, h - 26];
  const points = curves[index].map((parts, point) =>
    parts.map((part, at) => mix(part, curves[next][point][at], change)),
  );
  const names = [];
  let below = points.map(() => 0);

  PARTS.forEach((part, at) => {
    const above = below.map((sum, point) => sum + points[point][at]);
    const x = (point) => 16 + (point / (POINTS - 1)) * (w - 32);
    const y = (sum) => bottom - Math.min(1, sum) * (bottom - top);

    ctx.beginPath();
    above.forEach((sum, point) => ctx.lineTo(x(point), y(sum)));

    for (let point = POINTS - 1; point >= 0; point -= 1) {
      ctx.lineTo(x(point), y(below[point]));
    }

    ctx.closePath();
    ctx.fillStyle = part.color;
    ctx.fill();

    // The name goes at the right end, when the band is high enough along the whole name.
    const from = POINTS - 6;
    const last = POINTS - 1;
    const roof = Math.max(y(above[from]), y(above[last]));
    const floor = Math.min(y(below[from]), y(below[last]));

    if (floor - roof > 13) {
      names.push([part, (roof + floor) / 2 + 4]);
    }

    below = above;
  });

  for (const [part, y] of names) {
    text(ctx, part[locale], w - 23, y, { size: 11, weight: 600, align: 'right', color: part.ink });
  }

  const { name, shares } = regions[index];
  ctx.globalAlpha = alpha;
  text(ctx, name, 16, 32, { size: 20, weight: 700, color: COLORS.ink });
  text(ctx, String(shares[0][0]), 16, h - 10, { size: 11, mono: true, color: '#6a655c' });
  text(ctx, String(shares.at(-1)[0]), w - 16, h - 10, { size: 11, mono: true, align: 'right', color: '#6a655c' });
  ctx.globalAlpha = 1;
}
