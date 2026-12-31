// Scrolls until this part of the page is just below the header.
const show = (part) => (page) =>
  page
    .locator(part)
    .first()
    .evaluate((element) => scrollBy({ top: element.getBoundingClientRect().top - 66, behavior: 'instant' }));

const click = (at, over, move = 0.7) => [
  { at, for: move, over },
  { at: at + move + 0.1, do: 'click' },
];

// What each cover shows. `clip` is the part of the page: left, top and width; the height follows, because every cover is
// 16:10. A step moves the cursor `to` a point or `over` a part of the page, and can click there.
export const SCENES = {
  country: {
    url: 'https://country.datatins.com/map/',
    theme: 'dark',
    view: [960, 700],
    clip: [8, 98, 680],
    seconds: 12,
    steps: [
      { at: 0, to: [250, 330] },
      { at: 0.6, for: 1.4, to: [395, 300] },
      { at: 2.4, for: 1.2, to: [500, 300] },
      { at: 4, for: 1, to: [575, 345] },
      ...click(5.6, 'button:text-is("10-year change")', 1),
      { at: 7.4, for: 1.2, to: [380, 330] },
      { at: 9.4, for: 1.2, to: [250, 330] },
      ...click(10.8, 'button:text-is("Density")', 0.6),
    ],
  },
  wilayah: {
    url: 'https://wilayah.datatins.com/en/',
    theme: 'light',
    view: [1000, 480],
    clip: [385, 50, 614],
    seconds: 9,
    steps: [
      { at: 0, to: [640, 200] },
      { at: 0.5, for: 1.2, to: [612, 322] },
      { at: 1.9, do: 'click' },
      { at: 4.2, for: 1, to: [700, 240] },
      { at: 5.4, do: 'click' },
      { at: 7.4, for: 1, to: [640, 200] },
    ],
  },
  saham: {
    url: 'https://saham.datatins.com/en/saham/BBCA/',
    theme: 'dark',
    view: [880, 640],
    clip: [8, 56, 864],
    seconds: 9,
    ready: show('h2:text-is("Price & volume")'),
    steps: [
      { at: 0, to: [150, 300] },
      { at: 0.4, for: 1.8, to: [720, 260] },
      ...click(2.6, 'button:text-is("5Y")'),
      { at: 3.8, for: 1.6, to: [200, 280] },
      ...click(5.8, 'button:text-is("1Y")'),
      { at: 7.2, for: 1.2, to: [150, 300] },
    ],
  },
  fx: {
    url: 'https://fx.datatins.com/currency/idr/',
    theme: 'light',
    view: [736, 620],
    clip: [8, 49, 720],
    seconds: 9,
    ready: show('h2:text-is("Exchange rate chart")'),
    steps: [
      { at: 0, to: [150, 380] },
      { at: 0.4, for: 2, to: [640, 200] },
      ...click(2.8, 'button:text-is("10Y")'),
      { at: 4, for: 1.6, to: [250, 300] },
      ...click(6, 'button:text-is("All")'),
      { at: 7.4, for: 1, to: [150, 380] },
    ],
  },
  bencana: {
    url: 'https://bencana.datatins.com/en/gempa/',
    theme: 'dark',
    large: true,
    view: [740, 620],
    clip: [8, 56, 724],
    seconds: 13,
    // The film starts with every earthquake on the map, and then shows them again from 1973.
    speed: 9,
    ready: show('canvas'),
    steps: [
      { at: 0, to: [420, 300] },
      { at: 0.2, for: 0.8, over: 'button:text-is("Play")' },
      { at: 1.2, do: 'click' },
      { at: 1.8, for: 1, to: [420, 440] },
    ],
  },
  reksadana: {
    url: 'https://reksadana.datatins.com/en/compare/?f=ihsg,gold-idr,deposito',
    theme: 'light',
    view: [740, 620],
    clip: [8, 56, 724],
    seconds: 9,
    ready: show(':text-is("Growth, 100 = start of period")'),
    steps: [
      { at: 0, to: [150, 300] },
      { at: 0.4, for: 2.4, to: [620, 260] },
      ...click(3.2, 'button:text-is("5Y")'),
      { at: 4.4, for: 1.6, to: [260, 300] },
      ...click(6.2, 'button:text-is("1Y")'),
      { at: 7.4, for: 1, to: [150, 300] },
    ],
  },
  apbd: {
    url: 'https://apbd.datatins.com/en/',
    theme: 'dark',
    view: [1000, 480],
    clip: [385, 50, 614],
    seconds: 9,
    steps: [
      { at: 0, to: [600, 220] },
      { at: 0.4, for: 1, to: [530, 270] },
      ...click(1.8, 'button:text-is("Own income")'),
      { at: 3.2, for: 1, to: [610, 330] },
      ...click(4.6, 'button:text-is("Investment")'),
      { at: 6, for: 1, to: [760, 270] },
      ...click(7.4, 'button:text-is("Staff pay")'),
    ],
  },
  quran: {
    url: 'https://quran.datatins.com/app/#/78',
    theme: 'dark',
    view: [740, 560],
    clip: [8, 88, 724],
    seconds: 9,
    steps: [
      { at: 0, to: [300, 420] },
      ...click(0.6, 'a[href="#/78:1"]'),
      ...click(2.6, 'a[href="#/78:2"]'),
      ...click(4.6, 'a[href="#/78:3"]'),
      { at: 6.8, for: 1, to: [300, 420] },
    ],
  },
  biayahidup: {
    url: 'https://biayahidup.datatins.com/en/inflasi/',
    theme: 'light',
    view: [800, 560],
    clip: [0, 50, 800],
    seconds: 9,
    steps: [
      { at: 0, to: [600, 380] },
      ...click(0.6, ':text-is("Food, drinks, and tobacco")', 1),
      ...click(3, ':text-is("Transport")', 0.8),
      ...click(5.4, ':text-is("All goods and services")', 1),
      { at: 7.4, for: 1, to: [600, 380] },
    ],
  },
  workset: {
    url: 'https://workset.datatins.com/',
    theme: 'light',
    view: [900, 620],
    clip: [8, 240, 585],
    seconds: 9,
    steps: [
      { at: 0, to: [300, 270] },
      { at: 0.4, for: 0.8, to: [105, 380] },
      { at: 3, for: 0.8, to: [295, 380] },
      { at: 5.6, for: 0.8, to: [480, 380] },
      { at: 8, for: 0.8, to: [300, 270] },
    ],
  },
  sekolah: {
    url: 'https://sekolah.datatins.com/en/daerah/kota-bandung/?jenjang=SMA',
    theme: 'dark',
    large: true,
    view: [1100, 740],
    clip: [12, 54, 1076],
    seconds: 11,
    // The canvas is only there when the map works.
    ready: show('.school-map canvas'),
    steps: [
      { at: 0, to: [820, 420] },
      ...click(0.8, 'button.name >> nth=1', 1),
      ...click(3.8, 'button.name >> nth=3', 0.8),
      ...click(6.6, 'button.name >> nth=0', 0.8),
      { at: 9.2, for: 1.2, to: [820, 420] },
    ],
  },
};
