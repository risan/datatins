// A book, and then as many stars and books as the title says.
import data from './data/quran.json';
import { mosaic } from './mosaic.js';
import { numberOf } from './pen.js';

const WORDS = {
  en: { lines: ['verses', 'Arabic scripts', 'translations'], notes: ['114 chapters', 'as JSON files', '81 languages'] },
  id: { lines: ['ayat', 'tulisan Arab', 'terjemahan'], notes: ['114 surah', 'sebagai JSON', '81 bahasa'] },
};

export default mosaic(data, (frame, locale) => [
  numberOf(frame.count, locale),
  WORDS[locale].lines[data.frames.indexOf(frame)],
  WORDS[locale].notes[data.frames.indexOf(frame)],
]);
