// The earthquakes, and then only the strong ones.
import data from './data/bencana.json';
import { mosaic } from './mosaic.js';
import { numberOf } from './pen.js';

const WORDS = {
  en: { lines: ['earthquakes', 'of magnitude 6+', 'of magnitude 7+'], since: 'since' },
  id: { lines: ['gempa', 'magnitudo 6 ke atas', 'magnitudo 7 ke atas'], since: 'sejak' },
};

export default mosaic(data, (frame, locale) => [
  numberOf(frame.count, locale),
  WORDS[locale].lines[data.frames.indexOf(frame)],
  `${WORDS[locale].since} ${data.since}`,
]);
