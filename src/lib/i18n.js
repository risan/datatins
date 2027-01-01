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
    credits:
      'In the pictures: borders by Dukcapil; earthquakes by USGS; schools by Kemendikdasmen, Kementerian Agama and © OpenStreetMap contributors; food prices by SP2KP; budgets by DJPK; share prices by IDX; exchange rates by BIS; countries by GeoNames and the World Bank. Quran text: Tanzil (CC BY 3.0) and Kementerian Agama RI.',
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
    credits:
      'Di dalam gambar: batas wilayah dari Dukcapil; gempa dari USGS; sekolah dari Kemendikdasmen, Kementerian Agama, dan © kontributor OpenStreetMap; harga pangan dari SP2KP; anggaran dari DJPK; harga saham dari IDX; kurs dari BIS; negara dari GeoNames dan Bank Dunia. Teks Quran: Tanzil (CC BY 3.0) dan Kementerian Agama RI.',
    missing: 'Halaman ini tidak ada',
    back: 'Ke halaman awal',
  },
};
