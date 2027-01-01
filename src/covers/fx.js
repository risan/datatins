// The price of one US dollar in rupiah, at the end of each year.
import data from './data/fx.json';
import { mosaic } from './mosaic.js';
import { dateOf, numberOf } from './pen.js';

const WORDS = { en: 'One dollar', id: 'Satu dolar' };

export default mosaic(data, ({ date, value }, locale) => [
  WORDS[locale],
  `Rp ${numberOf(value, locale)}`,
  dateOf(date, locale),
]);
