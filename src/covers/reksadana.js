// The mutual funds by kind, one block for each.
import data from './data/reksadana.json';
import { mosaic } from './mosaic.js';
import { numberOf } from './pen.js';

const WORDS = {
  en: {
    lines: [
      'mutual funds',
      'protected funds',
      'bond funds',
      'equity funds',
      'money market funds',
      'mixed funds',
      'other funds',
    ],
    note: 'in one table',
  },
  id: {
    lines: ['reksa dana', 'terproteksi', 'obligasi', 'saham', 'pasar uang', 'campuran', 'dana lainnya'],
    note: 'dalam satu tabel',
  },
};

export default mosaic(data, (frame, locale) => [
  numberOf(frame.count, locale),
  WORDS[locale].lines[data.frames.indexOf(frame)],
  WORDS[locale].note,
]);
