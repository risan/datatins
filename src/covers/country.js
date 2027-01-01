// The countries as circles: first as large as their land, then as large as their people.
import data from './data/country.json';
import { between, COLORS, ease, mix, title, write } from './pen.js';

const WORDS = {
  en: [
    ['The world', 'by land'],
    ['The world', 'by people'],
  ],
  id: [
    ['Dunia', 'menurut luas'],
    ['Dunia', 'menurut penduduk'],
  ],
};
const SECONDS = 10;

export default {
  seconds: SECONDS,
  draw(pen, time, { locale }) {
    const part = ease(between(time, 3, 4.8)) * (1 - ease(between(time, 8, 9.8)));

    for (const [code, ...numbers] of data) {
      const [x, y, size] = [0, 1, 2].map((index) => mix(numbers[index], numbers[index + 3], part));
      pen.fillStyle = code === 'ID' ? COLORS.sky : COLORS.cotton;
      pen.beginPath();
      pen.arc(x, y, size, 0, Math.PI * 2);
      pen.fill();

      if (size > 17) {
        write(pen, code, x, y + size * 0.3, { size: size * 0.84, color: COLORS.brick, align: 'center', tight: 0.02 });
      }
    }

    const second = ease(between(time, 3.3, 4.3)) * (1 - ease(between(time, 8.3, 9.3)));
    const [land, people] = WORDS[locale];
    title(pen, [land[0], ''], COLORS.paper);
    title(pen, ['', land[1]], COLORS.paper, { fit: 660, alpha: Math.max(0, 1 - second * 2) });
    title(pen, ['', people[1]], COLORS.paper, { fit: 660, alpha: Math.max(0, second * 2 - 1) });
  },
};
