// Indonesia as a print of dots: the more schools there are in a place, the larger its dot.
import data from './data/sekolah.json';
import { COLORS, mix, numberOf, title, turn } from './pen.js';

const WORDS = {
  en: ['schools', 'preschools', 'primary schools', 'junior high schools', 'senior high schools'],
  id: ['sekolah', 'PAUD dan TK', 'sekolah dasar', 'sekolah menengah pertama', 'sekolah menengah atas'],
};
const HOLD = 2.6;
const PITCH = 1080 / data.columns;
const radius = (count) => (count ? PITCH * Math.min(0.64, 0.1 + 0.5 * Math.sqrt(count / 190)) : 0);
const cells = data.cells.map((cell) => ({
  x: 60 + (cell[0] + 0.5) * PITCH,
  y: 292 + (cell[1] + 0.5) * PITCH,
  sizes: cell.slice(2).map(radius),
}));

export default {
  seconds: HOLD * data.counts.length,
  draw(pen, time, { locale }) {
    const { now, next, part } = turn(time, data.counts.length, HOLD, 0.9);
    const shown = part < 0.5 ? now : next;
    const count = mix(data.counts[now], data.counts[next], part);

    pen.fillStyle = COLORS.indigo;
    pen.beginPath();

    for (const { x, y, sizes } of cells) {
      const size = mix(sizes[now], sizes[next], part);

      if (size > 0.1) {
        pen.moveTo(x + size, y);
        pen.arc(x, y, size, 0, Math.PI * 2);
      }
    }

    pen.fill();
    title(pen, [numberOf(count, locale), ''], COLORS.ink);
    title(pen, ['', WORDS[locale][shown]], COLORS.ink, { alpha: Math.abs(part - 0.5) * 2 });
  },
};
