import rows from '../data/funds.json';
import { COLORS, ease, mix, text } from '../lib/draw.js';

const TYPES = [
  { color: '#2d7a80', en: 'Money', id: 'Pasar uang' },
  { color: '#2e3a8c', en: 'Bonds', id: 'Obligasi' },
  { color: '#7b4a87', en: 'Mixed', id: 'Campuran' },
  { color: '#c0662a', en: 'Stocks', id: 'Saham' },
  { color: '#8c867b', en: 'Protected', id: 'Terproteksi' },
];
const FIRST = 1996;
const LAST = rows.at(-1)[0];

const counts = (keys) => {
  const seen = new Map();

  return keys.map((key) => {
    const at = seen.get(key) ?? 0;
    seen.set(key, at + 1);

    return at;
  });
};
const inYear = counts(rows.map(([year]) => Math.max(FIRST, year)));
const inType = counts(rows.map(([, type]) => type));
const MOST_IN_YEAR = Math.max(...inYear) + 1;
const MOST_IN_TYPE = Math.max(...inType) + 1;

// One dot for each fund. The dots go from the year of their launch to their type, and back.
export const seconds = 12;
export const still = 8;

export function draw({ ctx, w, h, time, locale }) {
  const there = ease((time - 3.5) / 1.6) - ease((time - 10) / 1.6);
  const base = h - 30;
  const room = base - 44;
  const years = LAST - FIRST + 1;
  const yearWidth = (w - 32) / years;
  const perYearRow = 4;
  const yearStep = room / Math.ceil(MOST_IN_YEAR / perYearRow);
  const typeWidth = (w - 32) / TYPES.length;
  const perTypeRow = 26;
  const typeStep = room / Math.ceil(MOST_IN_TYPE / perTypeRow);

  rows.forEach(([year, type], index) => {
    // Each dot leaves at its own moment.
    const late = ((index * 7919) % 1000) / 1000;
    const share = ease(there * 1.5 - late * 0.5);
    const fromX =
      16 +
      (Math.max(FIRST, year) - FIRST) * yearWidth +
      ((inYear[index] % perYearRow) + 0.5) * (yearWidth / (perYearRow + 1));
    const fromY = base - Math.floor(inYear[index] / perYearRow) * yearStep;
    const toX = 16 + type * typeWidth + ((inType[index] % perTypeRow) + 0.5) * ((typeWidth - 10) / perTypeRow);
    const toY = base - Math.floor(inType[index] / perTypeRow) * typeStep;

    ctx.fillStyle = TYPES[type].color;
    ctx.fillRect(mix(fromX, toX, share) - 0.8, mix(fromY, toY, share) - Math.sin(share * Math.PI) * 14 - 0.8, 1.6, 1.6);
  });

  const titles =
    locale === 'id' ? ['Reksa dana per tahun', 'Reksa dana per jenis'] : ['Funds by year', 'Funds by type'];
  text(ctx, titles[there < 0.5 ? 0 : 1], 16, 32, { size: 20, weight: 700, color: COLORS.ink });
  ctx.globalAlpha = 1 - ease(there * 2);
  text(ctx, String(FIRST), 16, h - 12, { size: 11, mono: true, color: '#6a655c' });
  text(ctx, String(LAST), w - 16, h - 12, { size: 11, mono: true, color: '#6a655c', align: 'right' });
  ctx.globalAlpha = ease(there * 2 - 1);

  // One size for all names, small enough for the longest one.
  ctx.font = '600 11px "Schibsted Grotesk Variable", sans-serif';
  const widest = Math.max(...TYPES.map((type) => ctx.measureText(type[locale]).width));
  const size = 11 * Math.min(1, (typeWidth - 5) / widest);

  TYPES.forEach((type, index) => {
    text(ctx, type[locale], 16 + index * typeWidth, h - 12, { size, color: type.color, weight: 600 });
  });

  ctx.globalAlpha = 1;
}
