import { geoGraticule10, geoInterpolate, geoOrthographic, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import world from '../data/world.json';
import { COLORS, clamp, ease, TAU, text, turn } from '../lib/draw.js';

const land = feature(world, world.objects.land);
const shapes = new Map(feature(world, world.objects.countries).features.map((shape) => [Number(shape.id), shape]));
const graticule = geoGraticule10();

const STOPS = [
  { code: 'ID', number: 360, en: 'Indonesia', id: 'Indonesia', capital: 'Jakarta', at: [117, -3] },
  { code: 'JP', number: 392, en: 'Japan', id: 'Jepang', capital: 'Tokyo', at: [138, 37] },
  { code: 'IN', number: 356, en: 'India', id: 'India', capital: 'New Delhi', at: [79, 22] },
  { code: 'KE', number: 404, en: 'Kenya', id: 'Kenya', capital: 'Nairobi', at: [38, 1] },
  { code: 'TR', number: 792, en: 'Türkiye', id: 'Turki', capital: 'Ankara', at: [35, 39] },
  { code: 'NO', number: 578, en: 'Norway', id: 'Norwegia', capital: 'Oslo', at: [12, 62] },
  { code: 'BR', number: 76, en: 'Brazil', id: 'Brasil', capital: 'Brasília', at: [-53, -10] },
  { code: 'PE', number: 604, en: 'Peru', id: 'Peru', capital: 'Lima', at: [-75, -10] },
  { code: 'MX', number: 484, en: 'Mexico', id: 'Meksiko', capital: 'Mexico City', at: [-102, 24] },
  { code: 'CA', number: 124, en: 'Canada', id: 'Kanada', capital: 'Ottawa', at: [-100, 56] },
  { code: 'NZ', number: 554, en: 'New Zealand', id: 'Selandia Baru', capital: 'Wellington', at: [172, -41] },
];
const EACH = 2.8;

// The globe turns from country to country.
export const images = STOPS.map(({ code }) => `/flags/${code}.svg`);
export const seconds = STOPS.length * EACH;
export const still = 1.2;

export function draw({ ctx, w, h, time, locale, pictures }) {
  const { index, next, share, alpha } = turn(time, STOPS.length, EACH);
  const stop = STOPS[index];
  const [lng, lat] = geoInterpolate(stop.at, STOPS[next].at)(ease((share - 0.55) / 0.45));
  const radius = Math.min(h * 0.44, w * 0.29);
  const projection = geoOrthographic()
    .rotate([-lng, -lat * 0.75])
    .translate([w - radius - 14, h / 2])
    .scale(radius)
    .clipAngle(90);
  const path = geoPath(projection, ctx);
  const fill = (shape, color) => {
    ctx.beginPath();
    path(shape);
    ctx.fillStyle = color;
    ctx.fill();
  };

  ctx.beginPath();
  ctx.arc(w - radius - 14, h / 2, radius, 0, TAU);
  ctx.fillStyle = '#215f64';
  ctx.fill();
  ctx.beginPath();
  path(graticule);
  ctx.strokeStyle = 'rgb(243 241 236 / 14%)';
  ctx.lineWidth = 0.6;
  ctx.stroke();
  fill(land, '#e6e2d8');
  ctx.globalAlpha = clamp(alpha);
  fill(shapes.get(stop.number), COLORS.orange);

  const flag = pictures[index];

  if (flag) {
    // The OpenMoji flags have empty space above and below.
    ctx.drawImage(flag, 11, h - 100, 50, 50);
  }

  text(ctx, stop[locale], 16, h - 34, { size: 20, weight: 700, max: w - 2 * radius - 34 });
  text(ctx, stop.capital, 16, h - 15, { size: 12, color: '#cfe3e2' });
  ctx.globalAlpha = 1;
}
