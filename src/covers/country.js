// The countries and territories of each part of the world.
import data from './data/country.json';
import { mosaic } from './mosaic.js';
import { numberOf } from './pen.js';

const WORDS = {
  en: ['countries, territories', 'in Africa', 'in Asia', 'in Europe', 'in the Americas', 'in Oceania'],
  id: ['negara dan wilayah', 'di Afrika', 'di Asia', 'di Eropa', 'di Amerika', 'di Oseania'],
};

const PEOPLE = { en: 'people', id: 'orang' };

export default mosaic(data, (frame, locale) => [
  numberOf(frame.count, locale),
  WORDS[locale][data.frames.indexOf(frame)],
  `${frame.people.toLocaleString(locale, { notation: 'compact', compactDisplay: 'long', maximumSignificantDigits: 2 })} ${PEOPLE[locale]}`,
]);
