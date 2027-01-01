import { readFileSync } from 'node:fs';
import { COLORS } from '../covers/pen.js';

// The groups and their sites, in their order on the page. `paths` is for a site whose start page is not the same in both
// languages. `cover` is the name of its logo and its cover, `ground` the colour behind both, and `tin` how tall its tin is.
export const GROUPS = [
  {
    id: 'indonesia',
    name: { en: 'Indonesia data', id: 'Data Indonesia' },
    sites: [
      {
        host: 'wilayah.datatins.com',
        cover: 'wilayah',
        ground: 'indigo',
        tin: 128,
        name: 'Wilayah ID',
        paths: { en: '/en/', id: '/' },
        lead: {
          en: 'All of Indonesia on one map, from the province down to the village.',
          id: 'Seluruh Indonesia di satu peta, dari provinsi sampai desa.',
        },
        text: {
          en: 'Each region has its official code, and most have their population, area and postal codes. Click your way down from Sumatra to a single village, or search for a name. All of it is also a free file and a free API.',
          id: 'Setiap wilayah punya kode resmi, dan hampir semua punya jumlah penduduk, luas, dan kode pos. Klik dari Sumatra sampai ke satu desa, atau cari namanya. Semuanya juga tersedia sebagai berkas dan API gratis.',
        },
      },
      {
        host: 'biayahidup.datatins.com',
        cover: 'biayahidup',
        ground: 'apricot',
        tin: 106,
        name: 'Biaya Hidup',
        paths: { en: '/en/', id: '/' },
        lead: {
          en: 'What it costs to live in the cities of Indonesia.',
          id: 'Berapa biaya hidup di kota-kota Indonesia.',
        },
        text: {
          en: 'Rice, eggs, fuel, electricity and rent, next to the minimum wage and inflation. Compare two cities before you move, or check if your salary is enough. The food prices cover 514 cities and regencies.',
          id: 'Beras, telur, BBM, listrik, dan sewa, berdampingan dengan upah minimum dan inflasi. Bandingkan dua kota sebelum pindah, atau cek apakah gajimu cukup. Harga pangannya mencakup 514 kabupaten dan kota.',
        },
      },
      {
        host: 'sekolah.datatins.com',
        cover: 'sekolah',
        ground: 'sky',
        tin: 86,
        name: 'Sekolah',
        paths: { en: '/en/', id: '/' },
        lead: {
          en: 'The schools of Indonesia, on a map and in lists.',
          id: 'Sekolah di Indonesia, di peta dan dalam daftar.',
        },
        text: {
          en: 'Almost 558,000 schools, from preschool to senior high school. Find the ones near you, and compare their accreditation, students and teachers. Not every school has a place on the map or gives all its numbers.',
          id: 'Hampir 558.000 sekolah, dari PAUD sampai SMA. Cari yang dekat, lalu bandingkan akreditasi, jumlah siswa, dan gurunya. Tidak semua sekolah ada di peta atau punya semua angkanya.',
        },
      },
      {
        host: 'bencana.datatins.com',
        cover: 'bencana',
        ground: 'night',
        tin: 118,
        name: 'Bencana',
        paths: { en: '/en/', id: '/' },
        lead: {
          en: 'Earthquakes, floods and other disasters, and what they destroyed.',
          id: 'Gempa, banjir, dan bencana lain, dan apa yang dirusaknya.',
        },
        text: {
          en: 'See how many people died and how many homes were damaged in your region since 2013. The earthquake map plays every strong one since 1973.',
          id: 'Lihat berapa orang meninggal dan berapa rumah rusak di daerahmu sejak 2013. Peta gempanya memutar semua gempa kuat sejak 1973.',
        },
      },
      {
        host: 'apbd.datatins.com',
        cover: 'apbd',
        ground: 'cotton',
        tin: 98,
        name: 'APBD',
        paths: { en: '/en/', id: '/' },
        lead: {
          en: 'Where local governments get their money, and where it goes.',
          id: 'Dari mana uang pemerintah daerah, dan untuk apa.',
        },
        text: {
          en: 'The budgets of 38 provinces and 508 cities and regencies since 2011. See what your region pays its staff, what it invests, and how it compares with the others.',
          id: 'Anggaran 38 provinsi serta 508 kabupaten dan kota sejak 2011. Lihat belanja pegawai dan belanja modal daerahmu, lalu bandingkan dengan daerah lain.',
        },
      },
    ],
  },
  {
    id: 'finance',
    name: { en: 'Finance data', id: 'Data keuangan' },
    sites: [
      {
        host: 'saham.datatins.com',
        cover: 'saham',
        ground: 'apricot',
        tin: 92,
        name: 'Saham ID',
        paths: { en: '/en/', id: '/' },
        lead: { en: 'Every Indonesian stock in one table.', id: 'Semua saham Indonesia dalam satu tabel.' },
        text: {
          en: 'Sort and filter the whole stock exchange. Each stock has its own page with its prices and, where there are any, its dividends, financial reports and largest owners. You can put a few stocks side by side.',
          id: 'Urutkan dan saring seluruh isi bursa. Setiap saham punya halaman sendiri dengan harga serta, kalau ada, dividen, laporan keuangan, dan pemilik terbesarnya. Beberapa saham juga bisa dibandingkan.',
        },
      },
      {
        host: 'reksadana.datatins.com',
        cover: 'reksadana',
        ground: 'indigo',
        tin: 126,
        name: 'Reksadana ID',
        paths: { en: '/en/', id: '/' },
        lead: {
          en: 'Every Indonesian mutual fund in one table.',
          id: 'Semua reksa dana Indonesia dalam satu tabel.',
        },
        text: {
          en: 'The funds of five different sources, together at last. Compare their returns, size and worst falls, and the costs that they publish, with gold, a bank deposit or the stock index next to them.',
          id: 'Reksa dana dari lima sumber, akhirnya jadi satu. Bandingkan imbal hasil, dana kelolaan, penurunan terdalam, dan biaya yang diumumkan, bersama emas, deposito, atau IHSG.',
        },
      },
      {
        host: 'fx.datatins.com',
        cover: 'fx',
        ground: 'cotton',
        tin: 108,
        name: 'FX',
        paths: { en: '/', id: '/id/' },
        lead: { en: '187 currencies, in any base.', id: '187 mata uang, dengan basis apa pun.' },
        text: {
          en: 'From the rupiah to gold, bitcoin and money that no longer exists. Look at a chart, download the whole history or use the API. The oldest rate is from 1791.',
          id: 'Dari rupiah sampai emas, bitcoin, dan uang yang sudah tidak ada. Lihat grafiknya, unduh seluruh riwayatnya, atau pakai API-nya. Kurs tertua dari tahun 1791.',
        },
      },
    ],
  },
  {
    id: 'others',
    name: { en: 'Others', id: 'Lainnya' },
    sites: [
      {
        host: 'country.datatins.com',
        cover: 'country',
        ground: 'brick',
        tin: 104,
        name: 'Country',
        paths: { en: '/', id: '/id/' },
        lead: { en: 'Every country, with its flag and its facts.', id: 'Semua negara, dengan bendera dan faktanya.' },
        text: {
          en: 'The facts that are known about 250 countries and territories, such as the capital, the currency and the leader. Colour the world map by population or density, and take the flags with you as SVG or emoji.',
          id: 'Fakta yang diketahui tentang 250 negara dan wilayah, seperti ibu kota, mata uang, dan pemimpinnya. Warnai peta dunia menurut jumlah atau kepadatan penduduk, dan ambil benderanya sebagai SVG atau emoji.',
        },
      },
      {
        host: 'quran.datatins.com',
        cover: 'quran',
        ground: 'night',
        tin: 122,
        name: 'Quran JSON',
        paths: { en: '/', id: '/' },
        lead: {
          en: 'The Quran as plain files, for apps and for reading.',
          id: 'Al-Quran sebagai berkas, untuk aplikasi dan untuk dibaca.',
        },
        text: {
          en: '15 Arabic scripts and 130 translations in 81 languages. Fetch a file and you have the text, without a key or a server. There is also a reader, where you can search and listen.',
          id: '15 tulisan Arab dan 130 terjemahan dalam 81 bahasa. Ambil satu berkas dan teksnya langsung ada, tanpa kunci atau server. Ada juga pembacanya, untuk mencari dan mendengarkan.',
        },
      },
      {
        host: 'workset.datatins.com',
        cover: 'workset',
        ground: 'sky',
        tin: 90,
        name: 'Workset',
        paths: { en: '/', id: '/' },
        lead: { en: 'A workout with the things you have at home.', id: 'Latihan dengan alat yang ada di rumah.' },
        text: {
          en: 'Say what you have, pick a muscle and build the workout of today. Each exercise moves in front of you and comes with its steps, and a body map shows what the whole set trains.',
          id: 'Pilih alat yang ada, pilih ototnya, lalu susun latihan hari ini. Setiap gerakan diperagakan lengkap dengan langkahnya, dan peta tubuh menunjukkan otot yang dilatih.',
        },
      },
    ],
  },
];

const LIGHT = ['apricot', 'cotton', 'sky'];
export const groundOf = ({ ground }) => COLORS[ground];

/** The paths of a logo, in two colours. */
function shapes(name, main, second) {
  const file = readFileSync(`logos/${name}.svg`, 'utf8');

  return [...file.matchAll(/<path fill="(#\w+)" d="([^"]+)"\/>/g)]
    .map(([, color, d]) => `<path fill="${color === '#dc9a66' ? second : main}" d="${d}"/>`)
    .join('');
}

/** The logo of a site without its blue square, in the two colours of the theme. */
export const logoMark = (name) => shapes(name, 'var(--accent)', 'var(--soga)');

/** The same, for a label in the colour of the site. */
export const labelMark = ({ cover, ground }) =>
  LIGHT.includes(ground) ? shapes(cover, COLORS.indigo, COLORS.brick) : shapes(cover, COLORS.paper, COLORS.apricot);
