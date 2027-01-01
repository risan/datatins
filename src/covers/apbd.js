// What the cities and regencies spend their money on: the larger the leaf, the larger the share there.
import data from './data/apbd.json';
import { mosaic } from './mosaic.js';

const WORDS = {
  en: { of: 'of 100', lines: ['for the staff', 'for goods, services', 'for investment'], regions: 'regions' },
  id: { of: 'dari 100', lines: ['untuk pegawai', 'untuk barang, jasa', 'untuk belanja modal'], regions: 'daerah' },
};

export default mosaic(data, (frame, locale) => [
  `Rp ${frame.share} ${WORDS[locale].of}`,
  WORDS[locale].lines[data.frames.indexOf(frame)],
  `${data.regions} ${WORDS[locale].regions}, ${data.year}`,
]);
