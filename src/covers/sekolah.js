// The schools of each level: the more there are in a place, the larger the leaf.
import data from './data/sekolah.json';
import { mosaic } from './mosaic.js';
import { numberOf } from './pen.js';

const WORDS = {
  en: ['schools', 'primary schools', 'junior high schools', 'senior high schools'],
  id: ['sekolah', 'sekolah dasar', 'SMP sederajat', 'SMA sederajat'],
};

export default mosaic(data, (frame, locale) => [
  numberOf(frame.count, locale),
  WORDS[locale][data.frames.indexOf(frame)],
  data.year,
]);
