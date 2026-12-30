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
  const target = { words, dots, fills, measureText: (text) => ({ width: text.length * 6 }) };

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
          dots.push(values);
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

const drawStill = async (name, w) => {
  const { draw, still } = await import(`./${name}.js`);
  const ctx = canvas();
  draw({ ctx, w, h: 212, time: still, locale: 'en', pictures: [] });

  // Not the canvas itself: it answers to every name, also to `then`, so `await` would wait for it forever.
  return { dots: ctx.dots, fills: ctx.fills };
};

test('the wage chart shows the six highest wages of each year, also of new provinces', async () => {
  const { draw, ranking } = await import('./biayahidup.js');
  const { default: wages } = await import('../data/wages.json');

  for (let year = 2016; year <= 2026; year += 1) {
    const highest = wages
      .filter(({ history }) => history[year])
      .sort((a, b) => b.history[year] - a.history[year])
      .slice(0, 6)
      .map(({ name }) => name);
    const ctx = canvas();
    draw({ ctx, w: 320, h: 212, time: (year - 2016) * 1.1, locale: 'en', pictures: [] });

    assert.deepEqual(
      ranking(year)
        .slice(0, 6)
        .map(({ name }) => name),
      highest,
    );
    assert.deepEqual(ctx.words.filter((words) => highest.includes(words)).sort(), highest.sort(), String(year));
  }
});

test('at the end every stock is a full square in the colour of its sector', async () => {
  const { default: stocks } = await import('../data/stocks.json');
  const { fills } = await drawStill('saham', 320);

  assert.equal(fills.length, stocks.length);
  assert.equal(new Set(fills.map(([, , , side]) => side.toFixed(3))).size, 1);
  assert.ok(fills.every(([color]) => color !== '#f3f1ec'));
});

test('every earthquake that is counted is on the picture', async () => {
  for (const w of [255, 296, 656]) {
    for (const [x, y] of (await drawStill('bencana', w)).dots) {
      assert.ok(x >= 0 && x <= w && y >= 0 && y <= 212, `${w}: ${x}, ${y}`);
    }
  }
});
