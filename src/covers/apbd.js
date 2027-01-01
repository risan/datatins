// What a hundred rupiah of the cities and regencies pays for, all of them together.
import data from './data/apbd.json';
import { between, COLORS, ease, leaf, turn, write } from './pen.js';

const WORDS = {
  en: {
    of: 'of every Rp 100',
    who: [`Together, in ${data.regions} cities`, 'and regencies of Indonesia'],
    pays: [['pays the staff'], ['buys goods', 'and services'], ['is invested'], ['is aid, grants', 'and the rest']],
  },
  id: {
    of: 'dari setiap Rp 100',
    who: [`Gabungan ${data.regions}`, 'kabupaten dan kota'],
    pays: [
      ['untuk pegawai'],
      ['untuk barang', 'dan jasa'],
      ['untuk belanja modal'],
      ['untuk bantuan,', 'hibah, dan lainnya'],
    ],
  },
};
const FILLS = [COLORS.indigo, COLORS.brick, '#d98a4f', '#7c88dd'];
const HOLD = 2.9;
const PITCH = 60;
const LEFT = 552;
const TOP = 78;
const cells = data.shares.flatMap((share, group) => Array(share).fill(group));

export default {
  seconds: HOLD * data.shares.length,
  draw(pen, time, { locale }) {
    const { now, next, part } = turn(time, data.shares.length, HOLD, 1);
    const shown = part < 0.5 ? now : next;
    const alpha = Math.abs(part - 0.5) * 2;

    cells.forEach((group, index) => {
      const [column, row] = [Math.floor(index / 10), index % 10];
      const late = (column + row) / 36;
      const change = ease(between(part, late, late + 0.5));
      const strong = (group === now ? 1 - change : 0) + (group === next ? change : 0);
      const size = 44 + 9 * strong;
      pen.globalAlpha = 0.26 + 0.74 * strong;
      pen.fillStyle = FILLS[group];
      pen.beginPath();
      leaf(pen, LEFT + (column + 0.5) * PITCH - size / 2, TOP + (row + 0.5) * PITCH - size / 2, size, size);
      pen.fill();
    });
    pen.globalAlpha = 1;
    write(pen, `Rp ${data.shares[shown]}`, 56, 198, { size: 168, color: FILLS[shown], alpha, fit: 450 });
    const small = { size: 54, weight: 700, color: COLORS.ink, tight: 0.025, fit: 450 };
    write(pen, WORDS[locale].of, 60, 290, small);
    WORDS[locale].pays[shown].forEach((line, index) => write(pen, line, 60, 356 + index * 66, { ...small, alpha }));
    const note = { ...small, size: 34, color: COLORS.brick };
    WORDS[locale].who.forEach((line, index) => write(pen, line, 60, 596 + index * 42, note));
    write(pen, String(data.year), 60, 680, note);
  },
};
