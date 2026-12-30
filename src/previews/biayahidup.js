import wages from '../data/wages.json';
import { COLORS, clamp, ease, mix, text } from '../lib/draw.js';

const YEARS = Object.keys(wages[0].history).map(Number);
const ROWS = 6;
// The provinces that became separate later have no wage in the first years.
const known = wages.filter(({ history }) => YEARS.every((year) => history[year]));
const rankIn = (year) =>
  new Map([...known].sort((a, b) => b.history[year] - a.history[year]).map(({ name }, rank) => [name, rank]));
const ranks = YEARS.map(rankIn);
const TOP = Math.max(...known.flatMap(({ history }) => Object.values(history)));

// The six highest minimum wages. The bars grow and change places, year by year.
export const seconds = YEARS.length * 1.1 + 2;
export const still = YEARS.length * 1.1;

export function draw({ ctx, w, h, time, locale }) {
  const position = clamp(time / 1.1, 0, YEARS.length - 1);
  const from = Math.floor(position);
  const to = Math.min(from + 1, YEARS.length - 1);
  const share = ease(position - from);
  const top = 46;
  const step = (h - top - 12) / ROWS;

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, h - 10);
  ctx.clip();

  for (const { name, history } of known) {
    const rank = mix(ranks[from].get(name), ranks[to].get(name), share);

    if (rank >= ROWS) {
      continue;
    }

    const wage = mix(history[YEARS[from]], history[YEARS[to]], share);
    const width = (wage / TOP) * (w - 32);
    const y = top + rank * step;
    ctx.fillStyle = rank < 0.5 ? COLORS.orange : '#b9764a';
    ctx.fillRect(16, y, width, step - 3);
    const color = rank < 0.5 ? COLORS.ink : COLORS.cream;
    text(ctx, name, 23, y + step / 2 + 2.5, { size: 11.5, weight: 600, color });
    text(
      ctx,
      (wage / 1e6).toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
      16 + width - 7,
      y + step / 2 + 2.5,
      { size: 11, mono: true, align: 'right', color },
    );
  }

  ctx.restore();
  text(ctx, locale === 'id' ? 'Upah minimum' : 'Minimum wage', 16, 32, { size: 20, weight: 700 });
  text(ctx, `${YEARS[share > 0.5 ? to : from]} · ${locale === 'id' ? 'juta Rp' : 'Rp million'}`, w - 16, 31, {
    size: 11,
    align: 'right',
    mono: true,
    color: '#f0c9a6',
  });
}
