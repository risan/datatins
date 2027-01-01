// From the whole country to one village. The strong part of a map is the next map.
import data from './data/wilayah.json';
import { mosaic } from './mosaic.js';
import { numberOf } from './pen.js';

const WORDS = {
  en: [
    ['provinces', 'Indonesia'],
    ['cities, regencies', 'Jawa Barat'],
    ['districts', 'Kota Bandung'],
    ['villages', 'Kec. Coblong'],
  ],
  id: [
    ['provinsi', 'Indonesia'],
    ['kabupaten, kota', 'Jawa Barat'],
    ['kecamatan', 'Kota Bandung'],
    ['desa, kelurahan', 'Kec. Coblong'],
  ],
};

export default mosaic(data, (frame, locale) => [
  numberOf(frame.count, locale),
  ...WORDS[locale][data.frames.indexOf(frame)],
]);
