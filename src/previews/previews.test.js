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
  const target = { words, measureText: (text) => ({ width: text.length * 6 }) };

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
        [320, 212],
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
