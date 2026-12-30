export const LOCALES = ['en', 'id'];
export const LANGUAGE_NAMES = { en: 'English', id: 'Bahasa Indonesia' };
export const pathOf = (locale) => (locale === 'en' ? '/' : `/${locale}/`);

export const WORDS = {
  en: {
    title: 'Open data, in tins',
    description:
      'Ten free websites with open data about money, places and people. Look around, download the files or use the API.',
    intro: 'Ten free websites, each with one thing inside. Look around, download the files or use the API. No login.',
    skip: 'Skip to content',
    language: 'Language',
    pause: 'Pause the pictures',
    play: 'Play the pictures',
    theme: { system: 'Theme: system', light: 'Theme: light', dark: 'Theme: dark' },
    footer: 'Every site names the sources of its data. The pictures on this page are drawn from the same data.',
    code: 'Source code',
    credits: 'Flags: OpenMoji (CC BY-SA 4.0). Quran text: Tanzil. World map: Natural Earth.',
    missing: 'This page does not exist',
    back: 'Go to the start page',
  },
  id: {
    title: 'Data terbuka, dalam kaleng',
    description:
      'Sepuluh situs gratis berisi data terbuka tentang uang, tempat, dan orang. Lihat-lihat, unduh berkasnya, atau pakai API-nya.',
    intro:
      'Sepuluh situs gratis, masing-masing dengan satu isi. Lihat-lihat, unduh berkasnya, atau pakai API-nya. Tanpa login.',
    skip: 'Langsung ke isi',
    language: 'Bahasa',
    pause: 'Hentikan gambar',
    play: 'Putar gambar',
    theme: { system: 'Tema: sistem', light: 'Tema: terang', dark: 'Tema: gelap' },
    footer: 'Setiap situs menyebut sumber datanya. Gambar di halaman ini dibuat dari data yang sama.',
    code: 'Kode sumber',
    credits: 'Bendera: OpenMoji (CC BY-SA 4.0). Teks Quran: Tanzil. Peta dunia: Natural Earth.',
    missing: 'Halaman ini tidak ada',
    back: 'Ke halaman awal',
  },
};
