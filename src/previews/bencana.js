import quakes from '../data/earthquakes.json';
import provinces from '../data/provinces.json';
import { COLORS, clamp, indonesia, outline, TAU, text, WORDS } from '../lib/draw.js';

const FIRST = 1973;
const LAST = Math.floor(quakes.at(-1)[0]);
// The sea around Indonesia has earthquakes too, so this map is a little wider than the land.
const BOUNDS = [
  Math.min(...quakes.map(([, lng]) => lng)),
  Math.max(...quakes.map(([, lng]) => lng)),
  Math.min(...quakes.map(([, , lat]) => lat)),
  Math.max(...quakes.map(([, , lat]) => lat)),
];
const outlines = provinces.flatMap((province) => province.outlines);

// Every strong earthquake since 1973, as a ring that spreads and a dot that stays.
export const seconds = 19;
export const still = 17;

export function draw({ ctx, w, h, time, locale }) {
  const year = FIRST + clamp(time / 16) * (LAST + 1 - FIRST);
  const place = indonesia({ x: 8, y: 8, w: w - 16, h: h - 8 - WORDS }, BOUNDS);
  let shown = 0;

  outline(ctx, outlines, place);
  ctx.fillStyle = '#343d7d';
  ctx.fill();

  for (const [when, lng, lat, magnitude] of quakes) {
    if (when > year) {
      break;
    }

    shown += 1;
    const [x, y] = place(lng, lat);
    const force = 1.5 ** (magnitude - 6);
    const age = year - when;

    if (age < 2) {
      ctx.beginPath();
      ctx.arc(x, y, 3 + force * 9 * age, 0, TAU);
      ctx.strokeStyle = `rgb(243 196 150 / ${(1 - age / 2) * 90}%)`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(x, y, 1.1 * force, 0, TAU);
    ctx.fillStyle = age < 1 ? COLORS.cream : 'rgb(220 154 102 / 75%)';
    ctx.fill();
  }

  const words = locale === 'id' ? 'gempa kuat' : 'strong earthquakes';
  text(ctx, `${shown.toLocaleString(locale)} ${words}`, 16, h - 34, { size: 20, weight: 700 });
  text(ctx, `${FIRST}–${Math.min(LAST, Math.floor(year))}`, 16, h - 15, { size: 12, mono: true, color: COLORS.orange });
}
