import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { COLUMNS, LOOKS, mosaic, ROWS } from '../src/covers/mosaic.js';

const FOLDER = 'src/covers/data/';
const dataOf = (name) => JSON.parse(readFileSync(`${FOLDER}${name}`, 'utf8'));
const leavesIn = (cells) => cells.replaceAll('.', '').length;

/** What a cover draws at a moment: its leaves in each colour, and the title that the reader can see. */
function pictureAt(cover, time) {
  const leaves = [];
  let title = '';
  globalThis.Path2D = class {
    points = [];
    moveTo(...point) {
      this.points.push(point.map(Math.round));
    }
    lineTo() {}
    quadraticCurveTo() {}
    closePath() {}
  };
  const pen = {
    globalAlpha: 1,
    measureText: (text) => ({ width: text.length }),
    fill: ({ points }) => leaves.push(points),
    fillText(letter) {
      title += this.globalAlpha > 0 ? letter : '';
    },
    save() {},
    restore() {
      this.globalAlpha = 1;
    },
  };
  cover.draw(pen, time, { locale: 'en', look: LOOKS.indonesia });

  return { leaves: JSON.stringify(leaves), title };
}

for (const name of readdirSync(FOLDER)) {
  test(`${name} has whole frames, and no title above another picture`, () => {
    const data = dataOf(name);

    for (const { cells } of data.frames) {
      expect(cells).toMatch(new RegExp(`^[.a-iA-I]{${COLUMNS * ROWS}}$`));
    }

    const cover = mosaic(data, (frame) => [String(data.frames.indexOf(frame)), '', '']);
    const long = cover.seconds / data.frames.length;
    const still = data.frames.map((_, index) => pictureAt(cover, (index + 0.3) * long));
    expect(still.map(({ title }) => title)).toEqual(data.frames.map((_, index) => String(index)));

    for (let step = 0; step < data.frames.length * 40; step += 1) {
      const { leaves, title } = pictureAt(cover, (step / 40) * long);

      if (title) {
        expect(leaves, `at ${step / 40}`).toBe(still[title].leaves);
      }
    }
  });
}

test('the pictures have as many things as their titles say', () => {
  const [, , shelves] = dataOf('quran.json').frames;
  expect(leavesIn(shelves.cells) / 3).toBe(shelves.count);

  const [all, ...kinds] = dataOf('reksadana.json').frames;
  expect(kinds.reduce((sum, { count }) => sum + count, 0)).toBe(all.count);

  // The cities and regencies of Jawa Barat, the districts of Bandung and the villages of Coblong.
  expect(dataOf('wilayah.json').frames.map(({ count }) => count)).toEqual([38, 27, 30, 6]);

  for (const { count, onMap } of [...dataOf('bencana.json').frames, ...dataOf('sekolah.json').frames]) {
    expect(onMap).toBeGreaterThan(0);
    expect(onMap).toBeLessThanOrEqual(count);
  }
});
