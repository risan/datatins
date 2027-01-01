// The price of one US dollar in rupiah since 1970.
import data from './data/fx.json';
import { between, COLORS, dateOf, ease, leaf, numberOf, write } from './pen.js';

const WORDS = { en: ['One dollar was', 'One dollar on'], id: ['Satu dolar dulu', 'Satu dolar per'] };
const START = 2.2;
const END = 11.4;
const { rates } = data;
const most = Math.max(...rates.map(([, rate]) => rate));
// One bar for half a year: the last month of it.
const bars = rates.filter((_, index) => index % 6 === 5 || index === rates.length - 1);
const PITCH = 1080 / bars.length;

export default {
  seconds: 13,
  draw(pen, time, { locale }) {
    const now = time < START ? 1 : ease(between(time, START, END)) * 0.3 + between(time, START, END) * 0.7;
    const gone = time < START ? ease(between(time, START - 0.8, START)) : 0;
    const position = now * (bars.length - 1);
    const [month, rate] = bars[Math.round(position)];
    const last = Math.round(position) === bars.length - 1;

    bars.forEach(([, value], index) => {
      const grown = time < START ? 1 - gone : ease(between(position, index - 1, index));
      const height = (value / most) * 400 * grown;

      if (height > 0.5) {
        pen.fillStyle = index === Math.round(position) ? COLORS.brick : COLORS.indigo;
        pen.beginPath();
        leaf(pen, 60 + index * PITCH, 690 - height, PITCH - 2.4, height, 6);
        pen.fill();
      }
    });

    const [before, on] = WORDS[locale];
    const day = dateOf(data.last, locale, { day: 'numeric', month: 'long' });
    write(pen, last ? `${on} ${day}` : before, 60, 104, { size: 54, weight: 700, color: COLORS.ink, tight: 0.025 });
    write(pen, `Rp ${numberOf(rate, locale)}`, 56, 232, { size: 138, color: COLORS.ink });
    write(pen, month.slice(0, 4), 1140, 138, { color: COLORS.brick, align: 'right', tight: 0.03 });
  },
};
