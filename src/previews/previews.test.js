import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { SITES } from '../lib/sites.js';

// Vite reads JSON files without an import attribute, and Node does not.
registerHooks({
  load(url, context, next) {
    if (url.endsWith('.json') && url.includes('/src/data/')) {
      return { format: 'module', shortCircuit: true, source: `export default ${readFileSync(new URL(url), 'utf8')}` };
    }

    return next(url, context);
  },
});

const names = readdirSync(new URL('.', import.meta.url))
  .filter((file) => !file.endsWith('.test.js'))
  .map((file) => file.replace('.js', ''));

/** A canvas that throws when a picture gives it a number that is not one. */
function canvas() {
  const words = [];
  const dots = [];
  const fills = [];
  const corners = [];
  let arc;
  const target = { words, dots, fills, corners, measureText: (text) => ({ width: text.length * 6 }) };

  return new Proxy(target, {
    get(object, key) {
      if (key in object) {
        return object[key];
      }

      return (...values) => {
        for (const value of values) {
          assert.ok(typeof value !== 'number' || Number.isFinite(value), `${String(key)}(${values})`);
        }

        if (key === 'fillText') {
          words.push(values[0]);
        } else if (key === 'arc') {
          arc = values;
        } else if (key === 'beginPath') {
          arc = undefined;
        } else if (key === 'fill' && arc) {
          // A ring that spreads is only a line. A dot that stays is filled.
          dots.push(arc);
        } else if (key === 'moveTo' || key === 'lineTo') {
          corners.push(values);
        } else if (key === 'fillRect') {
          fills.push([object.fillStyle, ...values]);
        }
      };
    },
  });
}

test('each site has a picture, and each picture a site', () => {
  assert.deepEqual(SITES.map(({ picture }) => picture).sort(), names.sort());
});

for (const name of names) {
  test(`${name} can draw every moment in both languages`, async () => {
    const { draw, seconds, still, images = [] } = await import(`./${name}.js`);

    assert.ok(still < seconds);

    for (const image of images) {
      readFileSync(new URL(`../../public${image}`, import.meta.url));
    }

    for (const locale of ['en', 'id']) {
      for (const [w, h] of [
        [255, 212],
        [296, 190],
        [656, 212],
      ]) {
        for (let time = 0; time < seconds; time += 0.37) {
          const ctx = canvas();
          draw({ ctx, w, h, time, locale, pictures: images.map(() => null) });
          assert.ok(
            ctx.words.length > 0 && ctx.words.every((words) => !/undefined|NaN|null/.test(words)),
            `${time}: ${ctx.words}`,
          );
        }
      }
    }
  });
}

const drawStill = async (name, w, h = 212) => {
  const { draw, still } = await import(`./${name}.js`);
  const ctx = canvas();
  draw({ ctx, w, h, time: still, locale: 'en', pictures: [] });

  // Not the canvas itself: it answers to every name, also to `then`, so `await` would wait for it forever.
  return { dots: ctx.dots, fills: ctx.fills, corners: ctx.corners };
};

test('the wage chart shows only names and wages of the year on the picture, at every moment', async () => {
  const { draw, seconds } = await import('./biayahidup.js');
  const { default: wages } = await import('../data/wages.json');
  const years = new Set();

  for (let time = 0; time < seconds; time += 0.05) {
    const ctx = canvas();
    draw({ ctx, w: 320, h: 212, time, locale: 'en', pictures: [] });
    const year = Number(ctx.words.at(-2).slice(0, 4));
    const rows = wages
      .filter(({ history }) => history[year])
      .sort((a, b) => b.history[year] - a.history[year])
      .slice(0, 6)
      .flatMap(({ name, history }) => [name, (history[year] / 1e6).toFixed(1)]);

    years.add(year);
    assert.deepEqual(ctx.words.slice(0, -2), rows, `${time}: ${year}`);
    assert.equal(new Set(ctx.fills.map(([, , y]) => y)).size, 6);
  }

  assert.deepEqual([...years], [2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]);
});

test('at the end every stock is a full square in the colour of its sector', async () => {
  const { default: stocks } = await import('../data/stocks.json');
  const { fills } = await drawStill('saham', 320);
  const colors = new Map(stocks.map(([, sector], index) => [sector, fills[index][0]]));
  const columns = new Set(fills.map(([, x]) => x.toFixed(3))).size;

  assert.equal(fills.length, stocks.length);
  assert.equal(new Set(colors.values()).size, colors.size);
  assert.ok(!new Set(colors.values()).has('#f3f1ec'));

  stocks.forEach(([, sector], index) => {
    const [color, , , width, height] = fills[index];
    assert.equal(color, colors.get(sector));
    assert.ok(Math.abs(width - (288 / columns - 1.5)) < 0.001 && height === width, `${index}: ${width} x ${height}`);
  });
});

for (const [w, h] of [
  [255, 212],
  [296, 190],
  [460, 190],
  [526, 212],
  [656, 212],
]) {
  test(`the maps keep clear of their words at ${w}px, and every earthquake is in its place`, async () => {
    const { default: quakes } = await import('../data/earthquakes.json');
    const { dots, corners } = await drawStill('bencana', w, h);
    const land = await drawStill('wilayah', w, h);
    const fromWest = quakes.map((quake, index) => index).sort((a, b) => quakes[a][1] - quakes[b][1]);
    const [west, east] = [fromWest[0], fromWest.at(-1)];
    const scale = (dots[east][0] - dots[west][0]) / (quakes[east][1] - quakes[west][1]);

    assert.equal(dots.length, quakes.length);

    quakes.forEach(([, lng, lat], index) => {
      const [x, y] = dots[index];
      assert.ok(Math.abs(x - dots[west][0] - (lng - quakes[west][1]) * scale) < 0.01, `x of ${index}`);
      assert.ok(Math.abs(y - dots[west][1] + (lat - quakes[west][2]) * scale) < 0.01, `y of ${index}`);
      assert.ok(x >= 0 && x <= w && y >= 0, `${x}, ${y}`);
    });

    // The first line of words stands on h - 34 and is about 15 pixels high.
    for (const [, y] of [...dots, ...corners, ...land.corners]) {
      assert.ok(y <= h - 50, `${y} of ${h}`);
    }
  });
}
