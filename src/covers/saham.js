// The fall of the BCA share in October 2021, which was a split of one share into five.
import data from './data/saham.json';
import { mosaic } from './mosaic.js';

const WORDS = {
  en: [
    [`Down ${data.fall}%`, 'in one night?'],
    ['No. Each share', 'became five.'],
  ],
  id: [
    [`Turun ${data.fall}%`, 'dalam semalam?'],
    ['Bukan. Saham', 'dipecah jadi lima.'],
  ],
};

export default mosaic(data, (frame, locale) => [...WORDS[locale][data.frames.indexOf(frame)], 'BCA, 2021']);
