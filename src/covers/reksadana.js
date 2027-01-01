// Every fund is a leaf. They fill one table, and then go to their own kind.
import data from './data/reksadana.json';
import { between, COLORS, ease, mix, numberOf, title, write } from './pen.js';

const WORDS = {
  en: {
    all: ['funds,', 'one table.'],
    kinds: ['Six kinds', 'of funds.'],
    names: ['Protected', 'Bonds', 'Equity', 'Money market', 'Mixed', 'Other'],
  },
  id: {
    all: ['reksa dana,', 'satu tabel.'],
    kinds: ['Enam jenis', 'reksa dana.'],
    names: ['Terproteksi', 'Obligasi', 'Saham', 'Pasar uang', 'Campuran', 'Lainnya'],
  },
};
const FILLS = [COLORS.paper, COLORS.apricot, COLORS.sky, '#e0794a', '#f6d9a8', '#8d97e0'];
const total = data.counts.reduce((sum, count) => sum + count, 0);
const WIDE = 120;
const PITCH = 9;
const ROWS = Math.ceil(total / WIDE);
const STACK = 31;
const SMALL = 5.3;
// The same "random" order on each run.
let seed = 7;
const shuffled = Array.from({ length: total }, (_, index) => index);

for (let index = total - 1; index > 0; index -= 1) {
  seed = (seed * 48_271) % 2_147_483_647;
  const other = seed % (index + 1);
  [shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]];
}

let kind = 0;
let inKind = 0;
const funds = shuffled.map((spot) => {
  while (inKind >= data.counts[kind]) {
    kind += 1;
    inKind = 0;
  }

  const [column, row] = [spot % WIDE, Math.floor(spot / WIDE)];
  const fund = {
    kind,
    home: [60 + column * PITCH, 300 + row * (396 / ROWS)],
    away: [60 + kind * 184 + (inKind % STACK) * SMALL, 680 - (Math.floor(inKind / STACK) + 1) * SMALL],
    late: (column / WIDE) * 0.7 + ((spot * 31) % 97) / 240,
  };
  inKind += 1;

  return fund;
});

export default {
  seconds: 12,
  draw(pen, time, { locale }) {
    const words = WORDS[locale];
    const paths = FILLS.map(() => new Path2D());

    for (const { kind: fill, home, away, late } of funds) {
      const part = ease(between(time, 2.6 + late, 3.9 + late)) * (1 - ease(between(time, 8.8 + late, 10.1 + late)));
      const size = mix(6.8, 4.4, part);
      paths[fill].rect(mix(home[0], away[0], part), mix(home[1], away[1], part), size, size);
    }

    paths.forEach((path, index) => {
      pen.fillStyle = FILLS[index];
      pen.fill(path);
    });

    const names = ease(between(time, 4, 4.8)) * (1 - ease(between(time, 8.6, 9.2)));
    const all = 1 - ease(between(time, 2.6, 3.2)) + ease(between(time, 10.2, 10.9));
    title(pen, [`${numberOf(total, locale)} ${words.all[0]}`, words.all[1]], COLORS.paper, { alpha: all });
    title(pen, words.kinds, COLORS.paper, { alpha: ease(between(time, 3.3, 4)) * (1 - ease(between(time, 9.4, 10))) });
    words.names.forEach((name, index) => {
      write(pen, name, 60 + index * 184, 718, {
        size: 27,
        weight: 700,
        color: FILLS[index],
        alpha: names,
        tight: 0,
        fit: 168,
      });
    });
  },
};
