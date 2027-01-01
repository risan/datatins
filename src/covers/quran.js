// The opening line of the Quran in three of the scripts.
import amiri from './assets/amiri-verse.woff2?url';
import scheherazade from './assets/scheherazade-verse.woff2?url';
import { COLORS, fontOf, title, turn, write } from './pen.js';

const WORDS = { en: ['15 scripts,', '130 translations.'], id: ['15 tulisan,', '130 terjemahan.'] };
const VERSES = [
  ['Uthmani', 'Amiri Verse', 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ'],
  ['Kemenag', 'Scheherazade Verse', 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ'],
  ['Simple', 'Scheherazade Verse', 'بسم الله الرحمن الرحيم'],
];
const LANGUAGES = [
  'English',
  'Bahasa Indonesia',
  'Türkçe',
  'Français',
  'Kiswahili',
  'Español',
  'Bosanski',
  'Deutsch',
  'Svenska',
];
const SECONDS = 13.5;

/** The eight-pointed star of tile work, as two squares. */
function star(pen, cx, cy, size, angle) {
  for (const start of [angle, angle + Math.PI / 4]) {
    for (let corner = 0; corner < 4; corner += 1) {
      const at = start + (corner * Math.PI) / 2;
      pen[corner ? 'lineTo' : 'moveTo'](cx + Math.cos(at) * size, cy + Math.sin(at) * size);
    }

    pen.closePath();
  }
}

export default {
  seconds: SECONDS,
  fonts: [
    ['Amiri Verse', amiri],
    ['Scheherazade Verse', scheherazade],
  ],
  draw(pen, time, { locale }) {
    pen.strokeStyle = '#2a2f6b';
    pen.lineWidth = 2;
    pen.beginPath();

    for (let row = 0; row < 6; row += 1) {
      for (let column = 0; column < 9; column += 1) {
        star(pen, column * 150, row * 150, 75, ((time / SECONDS) * Math.PI) / 4);
      }
    }

    pen.stroke();
    title(pen, WORDS[locale], COLORS.paper);

    const script = turn(time, VERSES.length, SECONDS / VERSES.length, 1);
    const language = turn(time, LANGUAGES.length, SECONDS / LANGUAGES.length, 0.5);
    const label = { size: 44, weight: 700, color: COLORS.apricot, tight: 0.02 };

    for (const [index, alpha] of [
      [script.now, 1 - script.part],
      [script.next, script.part],
    ]) {
      const [name, family, verse] = VERSES[index];
      pen.save();
      pen.globalAlpha = alpha;
      pen.fillStyle = COLORS.paper;
      pen.font = fontOf(118, 400, `"${family}"`);
      pen.direction = 'rtl';
      pen.textAlign = 'center';
      pen.textBaseline = 'alphabetic';
      pen.fillText(verse, 600, 480, 1060);
      pen.restore();
      write(pen, name, 60, 684, { ...label, alpha });
    }

    write(pen, LANGUAGES[language.now], 1140, 684, {
      ...label,
      align: 'right',
      alpha: 1 - Math.min(1, language.part * 2),
    });
    write(pen, LANGUAGES[language.next], 1140, 684, {
      ...label,
      align: 'right',
      alpha: Math.max(0, language.part * 2 - 1),
    });
  },
};
