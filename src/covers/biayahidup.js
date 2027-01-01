// The price of four foods in each city and regency: the larger the leaf, the higher the price.
import data from './data/biayahidup.json';
import { mosaic } from './mosaic.js';
import { dateOf, numberOf } from './pen.js';

const WORDS = {
  en: {
    'beras-medium': 'Rice, 1 kg',
    'telur-ayam': 'Eggs, 1 kg',
    'daging-ayam': 'Chicken, 1 kg',
    tempe: 'Tempeh, 1 kg',
  },
  id: { 'beras-medium': 'Beras, 1 kg', 'telur-ayam': 'Telur, 1 kg', 'daging-ayam': 'Ayam, 1 kg', tempe: 'Tempe, 1 kg' },
};

export default mosaic(data, ({ food, range }, locale) => [
  WORDS[locale][food],
  `Rp ${range.map((price) => numberOf(price, locale)).join('–')}`,
  dateOf(data.month, locale),
]);
