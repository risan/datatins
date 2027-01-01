// Each thing that you have at home opens more exercises.
import { between, COLORS, ease, leaf, mix, numberOf, title, write } from './pen.js';

const WORDS = {
  en: { unit: 'exercises', gear: ['Floor', 'Dumbbells', 'Bench', 'Chair', 'Pull-up bar'] },
  id: { unit: 'latihan', gear: ['Lantai', 'Dumbel', 'Bangku', 'Kursi', 'Palang'] },
};
// From the site: what you can do with the floor, then with one more thing each time.
const COUNTS = [183, 327, 435, 550, 591];
const MOMENTS = [0, 3.8, 5.6, 7.4, 9.2];
const SECONDS = 12;
const poses = Object.values(
  import.meta.glob('./assets/burpee-*.webp', { eager: true, query: '?url', import: 'default' }),
);

export default {
  seconds: SECONDS,
  images: poses,
  draw(pen, time, { locale, images }) {
    const words = WORDS[locale];
    // Starts with everything, goes back to the floor, then adds one thing after the other.
    const reset = ease(between(time, 1.6, 2.4));
    let count = COUNTS[0];

    MOMENTS.slice(1).forEach((moment, index) => {
      count +=
        (COUNTS[index + 1] - COUNTS[index]) * (time < 2.4 ? 1 - reset : ease(between(time, moment, moment + 0.7)));
    });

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
    title(pen, [numberOf(count, locale), words.unit], COLORS.ink);

    let [x, y] = [60, 430];
    words.gear.forEach((name, index) => {
      const on = index === 0 ? 1 : time < 2.4 ? 1 - reset : ease(between(time, MOMENTS[index], MOMENTS[index] + 0.4));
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
