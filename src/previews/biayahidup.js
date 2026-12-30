import wages from '../data/wages.json';
import { COLORS, clamp, ease, mix, text } from '../lib/draw.js';

const YEARS = [...new Set(wages.flatMap(({ history }) => Object.keys(history).map(Number)))].sort();
const ROWS = 6;
const TOP = Math.max(...wages.flatMap(({ history }) => Object.values(history)));

/** The provinces with a wage in this year, from the highest to the lowest. Some provinces only exist since 2022. */
export const ranking = (year) =>
  wages.filter(({ history }) => history[year]).sort((a, b) => b.history[year] - a.history[year]);

const EACH = 1.1;

// The six highest minimum wages, year by year. A row always has the name and the wage of the year on the picture, so
// only its bar moves between two years.
export const seconds = YEARS.length * EACH + 2;
export const still = YEARS.length * EACH;

export function draw({ ctx, w, h, time, locale }) {
  // The small extra keeps a moment that is exactly the start of a year out of the year before.
  const position = clamp(time / EACH + 1e-6, 0, YEARS.length - 1);
  const index = Math.floor(position);
  const year = YEARS[index];
  const before = ranking(YEARS[Math.max(0, index - 1)]);
  const share = ease((time / EACH - index) * 2);
  const top = 46;
  const step = (h - top - 12) / ROWS;
  const room = w - 32 - 32;

  ranking(year)
    .slice(0, ROWS)
    .forEach(({ name, history }, rank) => {
      const y = top + rank * step;
      const baseline = y + step / 2 + 2.5;
      const wage = history[year];
      const length = mix(before[rank].history[YEARS[Math.max(0, index - 1)]], wage, share);
      const amount = (wage / 1e6).toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

      ctx.fillStyle = rank === 0 ? COLORS.orange : '#6b3816';
      ctx.fillRect(16, y, (length / TOP) * room, step - 3);
      // A name that is new in its row appears slowly.
      ctx.globalAlpha = before[rank].name === name ? 1 : share;
      text(ctx, name, 23, baseline, { size: 11.5, weight: 600, color: rank === 0 ? COLORS.ink : COLORS.cream });
      ctx.globalAlpha = 1;
      text(ctx, amount, w - 16, baseline, { size: 11, mono: true, align: 'right' });
    });

  const unit = `${year} · ${locale === 'id' ? 'juta Rp' : 'Rp million'}`;
  const taken = text(ctx, unit, w - 16, 31, { size: 11, align: 'right', mono: true });
  text(ctx, locale === 'id' ? 'Upah minimum' : 'Minimum wage', 16, 32, {
    size: 20,
    weight: 700,
    max: w - 32 - taken - 8,
  });
}
