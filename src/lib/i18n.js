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
    shelf: 'All sites',
    buttons: {
      pause: 'Pause the pictures',
      play: 'Play the pictures',
      theme: { system: 'Theme: system', light: 'Theme: light', dark: 'Theme: dark' },
    },
    footer: 'Every site names the sources of its data. The pictures are drawn from the same data.',
    code: 'Source code',
    credits: 'Sources of the pictures.',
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
    shelf: 'Semua situs',
    buttons: {
      pause: 'Hentikan gambar',
      play: 'Putar gambar',
      theme: { system: 'Tema: sistem', light: 'Tema: terang', dark: 'Tema: gelap' },
    },
    footer: 'Setiap situs menyebut sumber datanya. Gambarnya dibuat dari data yang sama.',
    code: 'Kode sumber',
    credits: 'Sumber gambar.',
    missing: 'Halaman ini tidak ada',
    back: 'Ke halaman awal',
  },
};
