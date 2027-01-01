// One receipt with the same five things, in four cities.
import data from './data/biayahidup.json';
import { COLORS, MONO, mix, numberOf, title, turn, write } from './pen.js';

const WORDS = {
  en: {
    title: ['One basket,', 'four cities.'],
    items: ['Rice 1kg', 'Eggs 1kg', 'Chicken 1kg', 'Tempeh 1kg', 'Oil 1l'],
  },
  id: {
    title: ['Belanja sama,', 'beda kota.'],
    items: ['Beras 1kg', 'Telur 1kg', 'Ayam 1kg', 'Tempe 1kg', 'Minyak 1l'],
  },
};
const HOLD = 3.2;
const [LEFT, RIGHT, TOP, BOTTOM] = [670, 1132, 56, 800];
const totals = data.cities.map(([, ...prices]) => prices.reduce((total, price) => total + price, 0));

export default {
  seconds: HOLD * data.cities.length,
  draw(pen, time, { locale }) {
    const { now, next, part } = turn(time, data.cities.length, HOLD, 0.9);
    const words = WORDS[locale];
    const city = data.cities[part < 0.5 ? now : next][0];
    const change = 1 - Math.sin(part * Math.PI);
    const between = (values) => mix(values[now], values[next], part);

    title(pen, words.title, COLORS.ink, { fit: 560 });
    write(pen, city, 60, 580, { size: 54, weight: 700, color: COLORS.brick, alpha: change, tight: 0.025 });
    write(pen, `Rp ${numberOf(between(totals), locale)}`, 56, 684, { size: 104, color: COLORS.brick, fit: 590 });

    pen.save();
    pen.translate(901, 400);
    pen.rotate(0.045 + Math.sin(part * Math.PI) * 0.012);
    pen.translate(-901, -400);
    pen.fillStyle = COLORS.paper;
    pen.beginPath();
    pen.moveTo(LEFT, TOP + 16);

    for (let tooth = 0; tooth < 21; tooth += 1) {
      pen.lineTo(LEFT + (tooth + 0.5) * 22, TOP);
      pen.lineTo(LEFT + (tooth + 1) * 22, TOP + 16);
    }

    pen.lineTo(RIGHT, BOTTOM);
    pen.lineTo(LEFT, BOTTOM);
    pen.fill();

    const line = (text, x, y, options) =>
      write(pen, text, x, y, { size: 33, weight: 400, family: MONO, color: COLORS.ink, tight: 0.02, ...options });
    line(city, 901, 152, { size: 42, align: 'center', alpha: change });
    pen.strokeStyle = COLORS.ink;
    pen.lineWidth = 3;
    pen.setLineDash([10, 9]);

    for (const y of [194, 592]) {
      pen.beginPath();
      pen.moveTo(LEFT + 30, y);
      pen.lineTo(RIGHT - 30, y);
      pen.stroke();
    }

    words.items.forEach((item, index) => {
      const y = 262 + index * 70;
      line(item, LEFT + 30, y);
      line(numberOf(between(data.cities.map((row) => row[index + 1])), locale), RIGHT - 30, y, { align: 'right' });
    });
    line('Total', LEFT + 30, 656);
    line(numberOf(between(totals), locale), RIGHT - 30, 656, { align: 'right' });
    pen.restore();
  },
};
