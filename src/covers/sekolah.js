// The schools of each level: the more there are in a place, the larger the leaf.
import data from './data/sekolah.json';
import { mosaic } from './mosaic.js';
import { numberOf } from './pen.js';

const WORDS = {
  en: { lines: ['schools', 'primary schools', 'junior high schools', 'senior high schools'], map: 'on this map' },
  id: { lines: ['sekolah', 'sekolah dasar', 'SMP sederajat', 'SMA sederajat'], map: 'di peta ini' },
};

export default mosaic(data, (frame, locale) => [
  numberOf(frame.count, locale),
  WORDS[locale].lines[data.frames.indexOf(frame)],
  `${numberOf(frame.onMap, locale)} ${WORDS[locale].map}`,
]);
