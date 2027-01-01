// The earthquakes, and then only the strong ones.
import data from './data/bencana.json';
import { mosaic } from './mosaic.js';
import { numberOf } from './pen.js';

const WORDS = {
  en: { lines: [`quakes since ${data.since}`, 'of magnitude 6+', 'of magnitude 7+'], map: 'on this map' },
  id: { lines: [`gempa sejak ${data.since}`, 'magnitudo 6 ke atas', 'magnitudo 7 ke atas'], map: 'di peta ini' },
};

export default mosaic(data, (frame, locale) => [
  numberOf(frame.count, locale),
  WORDS[locale].lines[data.frames.indexOf(frame)],
  `${numberOf(frame.onMap, locale)} ${WORDS[locale].map}`,
]);
