// Each thing that you have at home opens more exercises.
import { between, COLORS, ease, leaf, mix, numberOf, title, write } from './pen.js';

const WORDS = {
  en: { unit: 'exercises', gear: ['No equipment', 'Dumbbells', 'Bench', 'Household items', 'Pull-up bar'] },
  id: { unit: 'latihan', gear: ['Tanpa alat', 'Dumbel', 'Bangku', 'Barang di rumah', 'Palang'] },
};
// From the site: what you can do without equipment, then with one more thing each time.
const COUNTS = [183, 327, 435, 550, 591];
// When each count starts. The cover opens with all things, and goes back to none.
const STEPS = [
  [0, 4],
  [1.8, 0],
  [3.8, 1],
  [5.6, 2],
  [7.4, 3],
  [9.2, 4],
];
const CHANGE = 0.35;
const SECONDS = 12;
const poses = Object.values(
  import.meta.glob('./assets/burpee-*.webp', { eager: true, query: '?url', import: 'default' }),
);

export default {
  seconds: SECONDS,
  images: poses,
  draw(pen, time, { locale, images }) {
    const words = WORDS[locale];
    const at = STEPS.findLastIndex(([moment]) => moment <= time);
    const [moment, step] = STEPS[at];
    const before = STEPS[Math.max(0, at - 1)][1];
    const until = STEPS[at + 1]?.[0];
    // The old count leaves, then the things change, then the new count comes: each count belongs to the things you see.
    const coming = at ? between(time, moment + CHANGE, moment + 2 * CHANGE) : 1;
    const leaving = until ? between(time, until - CHANGE, until) : 0;
    const alpha = Math.min(coming, 1 - leaving);
    const part = ease(between(time, moment, moment + CHANGE));

    const beat = ((time / SECONDS) * 3 * images.length) % images.length;
    const now = Math.floor(beat);
    const fade = ease(between(beat - now, 0.62, 1));
    pen.save();
    // The pictures have a white ground, which takes the colour of the cover.
    pen.globalCompositeOperation = 'multiply';

    for (const [index, alpha] of [
      [now, 1 - fade],
      [(now + 1) % images.length, fade],
    ]) {
      pen.globalAlpha = alpha;
      pen.drawImage(images[index], 530, 45, 690, 690);
    }

    pen.restore();
    title(pen, [numberOf(COUNTS[step], locale), ''], COLORS.ink, { alpha });
    title(pen, ['', words.unit], COLORS.ink);

    let [x, y] = [60, 344];
    words.gear.forEach((name, index) => {
      const on = mix(index <= before ? 1 : 0, index <= step ? 1 : 0, part);
      const text = { size: 42, weight: 700, tight: 0.02 };
      const width = write(pen, name, -4000, 0, text) + 52;

      if (x + width > 620) {
        x = 60;
        y += 92;
      }

      pen.beginPath();
      leaf(pen, x, y, width, 76, 30);
      pen.globalAlpha = mix(0.12, 1, on);
      pen.fillStyle = COLORS.indigo;
      pen.fill();
      pen.globalAlpha = 1;
      write(pen, name, x + 26, y + 52, { ...text, color: on > 0.5 ? COLORS.paper : COLORS.ink });
      x += width + 16;
    });
  },
};
