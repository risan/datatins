import wages from '../data/wages.json';
import { COLORS, clamp, ease, mix, text } from '../lib/draw.js';

const YEARS = [...new Set(wages.flatMap(({ history }) => Object.keys(history).map(Number)))].sort();
const ROWS = 6;
const TOP = Math.max(...wages.flatMap(({ history }) => Object.values(history)));

/** The provinces with a wage in this year, from the highest to the lowest. Some provinces only exist since 2022. */
export const ranking = (year) =>
  wages.filter(({ history }) => history[year]).sort((a, b) => b.history[year] - a.history[year]);

const ranks = YEARS.map((year) => new Map(ranking(year).map(({ name }, rank) => [name, rank])));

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
  const room = w - 32 - 32;

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, h - 10);
  ctx.clip();

  for (const { name, history } of wages) {
    // A province without a wage in one of the two years comes from below the list, or goes there.
    const rank = mix(ranks[from].get(name) ?? ROWS, ranks[to].get(name) ?? ROWS, share);
    const [before, after] = [history[YEARS[from]], history[YEARS[to]]];

    if (rank >= ROWS || (!before && !after)) {
      continue;
    }

    const wage = mix(before ?? after, after ?? before, share);
    const y = top + rank * step;
    ctx.fillStyle = rank < 0.5 ? COLORS.orange : '#a9683d';
    ctx.fillRect(16, y, (wage / TOP) * room, step - 3);
    text(ctx, name, 23, y + step / 2 + 2.5, { size: 11.5, weight: 600, color: rank < 0.5 ? COLORS.ink : COLORS.cream });
    text(
      ctx,
      (wage / 1e6).toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
      w - 16,
      y + step / 2 + 2.5,
      {
        size: 11,
        mono: true,
        align: 'right',
      },
    );
  }

  ctx.restore();
  const unit = `${YEARS[share > 0.5 ? to : from]} · ${locale === 'id' ? 'juta Rp' : 'Rp million'}`;
  const taken = text(ctx, unit, w - 16, 31, { size: 11, align: 'right', mono: true, color: '#f0c9a6' });
  text(ctx, locale === 'id' ? 'Upah minimum' : 'Minimum wage', 16, 32, {
    size: 20,
    weight: 700,
    max: w - 32 - taken - 8,
  });
}
