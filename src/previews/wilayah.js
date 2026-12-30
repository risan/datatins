import provinces from '../data/provinces.json';
import { COLORS, clamp, ease, indonesia, outline, text, turn, WORDS } from '../lib/draw.js';

const SHADES = [
  [40, '#c3c7e6'],
  [100, '#9aa1d4'],
  [250, '#6f79bd'],
  [1000, '#4a55a3'],
  [Infinity, '#2e3a8c'],
];
const shadeOf = (density) => SHADES.find(([limit]) => density < limit)[1];
const EACH = 0.9;

// The provinces from west to east, darker where more people live on a square kilometre.
export const seconds = provinces.length * EACH;
export const still = 11.2;

export function draw({ ctx, w, h, time, locale }) {
  const { index, alpha } = turn(time, provinces.length, EACH);
  const place = indonesia({ x: 16, y: 14, w: w - 32, h: h - 14 - WORDS });

  provinces.forEach(({ density, outlines }) => {
    outline(ctx, outlines, place);
    ctx.fillStyle = shadeOf(density);
    ctx.fill();
    ctx.strokeStyle = '#f3e6db';
    ctx.lineWidth = 0.6;
    ctx.stroke();
  });

  const { name, capital, density, outlines } = provinces[index];
  outline(ctx, outlines, place);
  ctx.globalAlpha = ease(clamp(alpha * 2));
  ctx.fillStyle = '#c0662a';
  ctx.fill();
  ctx.globalAlpha = 1;

  const people = locale === 'id' ? 'jiwa/km²' : 'people/km²';
  text(ctx, name, 16, h - 34, { size: 20, weight: 700, color: COLORS.ink, max: w - 32 });
  text(ctx, `${capital} · ${density.toLocaleString(locale)} ${people}`, 16, h - 15, { size: 12, color: '#6a655c' });
}
