// The fall of the BCA share in October 2021, which was a split of one share into five.
import data from './data/saham.json';
import { between, COLORS, during, ease, mix, numberOf, title, write } from './pen.js';

const WORDS = {
  en: { ask: ['Down 79%', 'in one night?'], answer: ['No. Each share', 'became five.'] },
  id: { ask: ['Turun 79%', 'dalam semalam?'], answer: ['Bukan. Tiap saham', 'jadi lima.'] },
};
const { prices, split } = data;
const x = (index) => mix(60, 1140, index / (prices.length - 1));

export default {
  seconds: 12,
  draw(pen, time, { locale }) {
    // 0: as it was traded. 1: without the split.
    const part = ease(between(time, 3.6, 5.2)) * (1 - ease(between(time, 10.2, 11.7)));
    const top = mix(39_000, 11_500, part);
    const y = (value) => 750 - (value / top) * 440;
    const values = prices.map((price, index) => (index < split ? mix(price, price / 5, part) : price));
    const line = (from, to) => {
      pen.beginPath();

      for (let index = from; index < to; index += 1) {
        pen.lineTo(x(index), y(values[index]));
      }
    };

    pen.fillStyle = '#e59c62';
    line(0, values.length);
    pen.lineTo(1200, y(values.at(-1)));
    pen.lineTo(1200, 750);
    pen.lineTo(0, 750);
    pen.lineTo(0, y(values[0]));
    pen.fill();

    pen.lineJoin = 'round';
    pen.lineCap = 'round';
    pen.strokeStyle = COLORS.ink;
    pen.lineWidth = 8;
    line(0, split);
    pen.stroke();
    line(split, values.length);
    pen.stroke();
    // The fall keeps its own colour until it turns out that there was none.
    line(split - 1, split + 1);
    pen.stroke();
    pen.globalAlpha = 1 - part;
    pen.strokeStyle = COLORS.brick;
    pen.lineWidth = 14;
    pen.stroke();
    pen.globalAlpha = 1;

    title(pen, WORDS[locale].ask, COLORS.ink, { alpha: 1 - during(time, 3.5, 11.6, 0.5) });
    title(pen, WORDS[locale].answer, COLORS.ink, { alpha: during(time, 4.3, 10.8, 0.5) });
    const tag = { size: 40, weight: 700, tight: 0.02, alpha: 1 - during(time, 3.3, 12, 0.4) };
    write(pen, `Rp ${numberOf(prices[split - 1], locale)}`, x(split) + 22, y(values[split - 1]) + 18, {
      ...tag,
      color: COLORS.ink,
    });
    write(pen, `Rp ${numberOf(prices[split], locale)}`, x(split) + 22, y(values[split]) - 28, {
      ...tag,
      color: COLORS.brick,
    });
  },
};
