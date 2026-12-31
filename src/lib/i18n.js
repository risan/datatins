export const LOCALES = ['en', 'id'];
export const LANGUAGE_NAMES = { en: 'English', id: 'Bahasa Indonesia' };
export const pathOf = (locale) => (locale === 'en' ? '/' : `/${locale}/`);

export const WORDS = {
  en: {
    title: 'Eleven tins of open data',
    description:
      'Eleven free websites with open data about money, places and people. Look around, download the files or use the API.',
    intro: 'Free websites about money, places and people. Look around, download the files or use the API. No login.',
    skip: 'Skip to content',
    language: 'Language',
    pause: 'Pause the films',
    play: 'Play the films',
    theme: { system: 'Theme: system', light: 'Theme: light', dark: 'Theme: dark' },
    footer: 'Every site names the sources of its data. The films show the real sites.',
    code: 'Source code',
    credits:
      'Maps in the films: OpenStreetMap, OpenMapTiles, OpenFreeMap, Natural Earth. Quran text: Tanzil. English translation: Rowwad Translation Center, QuranEnc.com, version 1.0.19.',
    missing: 'This page does not exist',
    back: 'Go to the start page',
  },
  id: {
    title: 'Sebelas kaleng data terbuka',
    description:
      'Sebelas situs gratis berisi data terbuka tentang uang, tempat, dan orang. Lihat-lihat, unduh berkasnya, atau pakai API-nya.',
    intro:
      'Situs gratis tentang uang, tempat, dan orang. Lihat-lihat, unduh berkasnya, atau pakai API-nya. Tanpa login.',
    skip: 'Langsung ke isi',
    language: 'Bahasa',
    pause: 'Hentikan film',
    play: 'Putar film',
    theme: { system: 'Tema: sistem', light: 'Tema: terang', dark: 'Tema: gelap' },
    footer: 'Setiap situs menyebut sumber datanya. Filmnya merekam situs aslinya.',
    code: 'Kode sumber',
    credits:
      'Peta di film: OpenStreetMap, OpenMapTiles, OpenFreeMap, Natural Earth. Teks Quran: Tanzil. Terjemahan Inggris: Rowwad Translation Center, QuranEnc.com, versi 1.0.19.',
    missing: 'Halaman ini tidak ada',
    back: 'Ke halaman awal',
  },
};
