import rows from '../data/funds.json';
import { COLORS, ease, mix, text } from '../lib/draw.js';

// The words are darker than the dots, to be easy to read.
const TYPES = [
  { color: '#2d7a80', words: '#1f5f64', en: 'Money', id: 'Pasar uang' },
  { color: '#2e3a8c', words: '#2e3a8c', en: 'Bonds', id: 'Obligasi' },
  { color: '#7b4a87', words: '#7b4a87', en: 'Mixed', id: 'Campuran' },
  { color: '#c0662a', words: '#8e4218', en: 'Stocks', id: 'Saham' },
  { color: '#8c867b', words: '#5c574e', en: 'Protected', id: 'Terproteksi' },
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
  const typeWidth = (w - 32) / TYPES.length;
  // Names that do not fit next to each other take turns on two lines.
  ctx.font = '600 11px "Schibsted Grotesk Variable", sans-serif';
  const widths = TYPES.map((type) => ctx.measureText(type[locale]).width);
  const lines = Math.max(...widths) > typeWidth - 5 ? 2 : 1;
  const base = h - 18 - lines * 12;
  const room = base - 44;
  const years = LAST - FIRST + 1;
  const yearWidth = (w - 32) / years;
  const perYearRow = 4;
  const yearStep = room / Math.ceil(MOST_IN_YEAR / perYearRow);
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
  text(ctx, String(FIRST), 16, h - 12, { size: 11, mono: true, color: '#5c574e' });
  text(ctx, String(LAST), w - 16, h - 12, { size: 11, mono: true, color: '#5c574e', align: 'right' });
  ctx.globalAlpha = ease(there * 2 - 1);

  TYPES.forEach((type, index) => {
    const x = Math.min(16 + index * typeWidth, w - 8 - widths[index]);
    text(ctx, type[locale], x, h - 12 - (index % lines) * 12, { size: 11, color: type.words, weight: 600 });
  });

  ctx.globalAlpha = 1;
}
