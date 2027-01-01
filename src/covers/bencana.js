// Every earthquake since 1973, month by month.
import data from './data/bencana.json';
import provinces from './data/provinces.json';
import { between, COLORS, ease, mix, numberOf, paths, title, write } from './pen.js';

const WORDS = { en: 'earthquakes', id: 'gempa' };
const SECONDS = 14;
const START = 2;
const END = 13;
const SCALE = 23.4;
const place = (longitude, latitude) => [60 + (longitude - 94.9) * SCALE, 455 - latitude * SCALE];
const numbers = new Uint32Array(Uint8Array.from(atob(data.quakes), (sign) => sign.charCodeAt(0)).buffer);
const quakes = Array.from(numbers, (number) => {
  const [x, y] = place((number >>> 20) / 70 + 90, 15 - ((number >>> 8) & 4095) / 70);

  return { x, y, strength: (number & 255) / 10 };
});
const until = data.months.reduce((sums, count) => [...sums, (sums.at(-1) ?? 0) + count], []);
const land = paths(provinces);
const years = data.months.length / 12;

function dot(pen, { x, y, strength }) {
  const size = 0.9 + (strength - 5) ** 1.5 * 1.25;
  pen.globalAlpha = strength >= 7 ? 0.95 : 0.6;
  pen.beginPath();
  pen.arc(x, y, size, 0, Math.PI * 2);
  pen.fill();
}

/** The dots of the past stay on a picture of their own, so a frame only draws the new ones. */
function createPast() {
  const sheet = document.createElement('canvas');
  const pen = sheet.getContext('2d');
  let drawn = 0;
  let size = 0;

  return (count, width) => {
    if (size !== width || count < drawn) {
      size = width;
      sheet.width = width;
      sheet.height = Math.round((width * 750) / 1200);
      pen.scale(width / 1200, width / 1200);
      pen.fillStyle = COLORS.apricot;
      drawn = 0;
    }

    for (; drawn < count; drawn += 1) {
      dot(pen, quakes[drawn]);
    }

    return sheet;
  };
}

export default {
  seconds: SECONDS,
  setup: createPast,
  draw(pen, time, { locale, state: past, width }) {
    const month = time < START ? data.months.length : between(time, START, END) * data.months.length;
    const count = month < 1 ? 0 : until[Math.floor(month) - 1];
    const year = Math.min(data.first + years - 1, data.first + Math.floor(month / 12));

    pen.save();
    pen.translate(...place(0, 0));
    pen.scale(SCALE, SCALE);
    pen.fillStyle = '#2b3069';

    for (const [, path] of land) {
      pen.fill(path, 'evenodd');
    }

    pen.restore();
    pen.save();
    // The old dots leave before the years start again.
    pen.globalAlpha = time < START ? 1 - ease(between(time, START - 0.7, START)) : 1;
    pen.drawImage(past(count, width), 0, 0, 1200, 750);
    pen.restore();

    if (time >= START && time < END + 0.8) {
      // The strong ones of the last months send a ring out.
      const pace = (END - START) / data.months.length;
      const first = Math.max(0, Math.floor(month) - Math.ceil(0.9 / pace));

      for (let index = first; index < month; index += 1) {
        const age = (time - START - index * pace) / 0.9;

        for (const { x, y, strength } of quakes.slice(until[index - 1] ?? 0, until[index])) {
          if (strength >= 6.5 && age > 0 && age < 1) {
            pen.strokeStyle = COLORS.paper;
            pen.globalAlpha = (1 - age) * 0.9;
            pen.lineWidth = 2.5;
            pen.beginPath();
            pen.arc(x, y, mix(4, 14 + (strength - 6) * 26, 1 - (1 - age) ** 3), 0, Math.PI * 2);
            pen.stroke();
          }
        }
      }

      pen.globalAlpha = 1;
    }

    title(pen, [numberOf(count, locale), WORDS[locale]], COLORS.paper);
    write(pen, String(year), 1140, 138, { color: COLORS.apricot, align: 'right', tight: 0.03 });
  },
};
