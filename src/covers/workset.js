// A push-up, and then the things that open more exercises.
import data from './data/workset.json';
import { mosaic } from './mosaic.js';
import { numberOf } from './pen.js';

const WORDS = {
  en: { unit: 'exercises', gear: ['no equipment', '+ dumbbells', '+ a bench', '+ household items', '+ a pull-up bar'] },
  id: { unit: 'latihan', gear: ['tanpa alat', '+ dumbel', '+ bangku', '+ barang rumah', '+ palang pull-up'] },
};

export default mosaic(data, (frame, locale) => [
  numberOf(frame.count, locale),
  WORDS[locale].unit,
  WORDS[locale].gear[data.frames.indexOf(frame)],
]);
