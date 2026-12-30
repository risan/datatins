import { readFileSync } from 'node:fs';

// The order on the shelf. A wide tin takes two places. `paths` is for a site whose start page is not the same in
// both languages, and `picture` is the file in src/previews.
export const SITES = [
  {
    host: 'country.datatins.com',
    picture: 'country',
    logo: 'country',
    name: 'Country',
    paths: { en: '/', id: '/id/' },
    en: 'Every country with its flag, capital, people and money.',
    id: 'Semua negara dengan bendera, ibu kota, penduduk, dan mata uangnya.',
  },
  {
    host: 'wilayah.datatins.com',
    picture: 'wilayah',
    logo: 'wilayah',
    name: 'Wilayah ID',
    wide: true,
    paths: { en: '/en/', id: '/' },
    en: 'Indonesia on a map, from the province down to the village, with postal codes.',
    id: 'Peta Indonesia dari provinsi sampai desa, lengkap dengan kode pos.',
  },
  {
    host: 'fx.datatins.com',
    picture: 'fx',
    logo: 'fx',
    name: 'FX',
    paths: { en: '/', id: '/id/' },
    en: '187 currencies in any base. The oldest rate is from 1791.',
    id: '187 mata uang dengan basis apa pun. Kurs tertua dari tahun 1791.',
  },
  {
    host: 'saham.datatins.com',
    picture: 'saham',
    logo: 'saham',
    name: 'Saham ID',
    paths: { en: '/en/', id: '/' },
    en: 'Every stock in Indonesia, with prices, dividends and reports.',
    id: 'Semua saham di Indonesia, dengan harga, dividen, dan laporan.',
  },
  {
    host: 'reksadana.datatins.com',
    picture: 'reksadana',
    logo: 'reksadana',
    name: 'Reksadana ID',
    paths: { en: '/en/', id: '/' },
    en: 'Every Indonesian mutual fund in one table, with its real costs.',
    id: 'Semua reksa dana Indonesia dalam satu tabel, dengan biaya aslinya.',
  },
  {
    host: 'biayahidup.datatins.com',
    picture: 'biayahidup',
    logo: 'biayahidup',
    name: 'Biaya Hidup',
    paths: { en: '/en/', id: '/' },
    en: 'Wages, food, fuel and rent in the cities of Indonesia.',
    id: 'Upah, harga pangan, BBM, dan sewa di kota-kota Indonesia.',
  },
  {
    host: 'apbd.datatins.com',
    picture: 'apbd',
    logo: 'apbd',
    name: 'APBD',
    paths: { en: '/en/', id: '/' },
    en: 'Where local governments get their money, and where it goes.',
    id: 'Dari mana uang pemerintah daerah, dan untuk apa.',
  },
  {
    host: 'bencana.datatins.com',
    picture: 'bencana',
    logo: 'bencana',
    name: 'Bencana',
    wide: true,
    paths: { en: '/en/', id: '/' },
    en: 'Earthquakes, floods and other disasters in Indonesia, and what they destroyed.',
    id: 'Gempa, banjir, dan bencana lain di Indonesia, dan apa yang dirusaknya.',
  },
  {
    host: 'quran.datatins.com',
    picture: 'quran',
    logo: 'quran',
    name: 'Quran JSON',
    paths: { en: '/', id: '/' },
    en: 'The Quran in 15 scripts and 130 translations, as plain files.',
    id: 'Al-Quran dalam 15 tulisan dan 130 terjemahan, sebagai berkas.',
  },
  {
    host: 'workset.datatins.com',
    picture: 'workset',
    logo: 'workset',
    name: 'Workset',
    paths: { en: '/', id: '/' },
    en: 'Plan a workout with the things you have at home.',
    id: 'Susun latihan dengan alat yang ada di rumah.',
  },
];

/** The logo of a site without its blue square, in the two colours of the theme. */
export function logoMark(name) {
  const file = readFileSync(`logos/${name}.svg`, 'utf8');
  const paths = [...file.matchAll(/<path fill="(#\w+)" d="([^"]+)"\/>/g)].map(
    ([, color, d]) => `<path fill="var(${color === '#dc9a66' ? '--soga' : '--accent'})" d="${d}"/>`,
  );

  return `<svg class="logo-mark" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">${paths.join('')}</svg>`;
}
