// Writes src/covers/data/ from the data of the other repos: node scripts/covers.js [folder with the repos]
// Only needed when a cover should show newer numbers.
//
// A cover is a few frames. A frame has a field of leaves, one sign for each, row by row: "a" to "i" is a leaf from small
// to large, "A" to "I" the same in the second colour, and "." nothing.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';
import world from 'world-atlas/countries-50m.json' with { type: 'json' };
import { COLUMNS, ROWS } from '../src/covers/mosaic.js';

const REPOS = resolve(process.argv[2] ?? '..');
const OUT = new URL('../src/covers/data/', import.meta.url).pathname;
const read = (...path) => readFileSync(join(REPOS, ...path), 'utf8');
const json = (...path) => JSON.parse(read(...path));
const round = (value, digits = 0) => Number(value.toFixed(digits));
const sum = (values) => values.reduce((total, value) => total + value, 0);

function csv(...path) {
  const [head, ...rows] = read(...path)
    .trim()
    .split('\n')
    .map((line) =>
      [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map((cell) =>
        (cell[1] ?? cell[2]).replaceAll('""', '"'),
      ),
    );

  return rows.map((row) => Object.fromEntries(head.map((name, index) => [name, row[index]])));
}

function save(name, data) {
  const text = JSON.stringify(data);
  writeFileSync(join(OUT, `${name}.json`), `${text}\n`);
  console.log(name, `${Math.round(text.length / 1024)} KB`);
}

const isIn = (bounds, x, y) => x >= bounds[0] && x <= bounds[2] && y >= bounds[1] && y <= bounds[3];

/** The shapes of a TopoJSON file as `{ code, has(longitude, latitude) }`. */
function shapes({ arcs, objects, transform }, name = Object.keys(objects)[0]) {
  const { scale, translate } = transform;
  const lines = arcs.map((arc) => {
    let [x, y] = [0, 0];

    return arc.map(([dx, dy]) => {
      x += dx;
      y += dy;

      return [x * scale[0] + translate[0], y * scale[1] + translate[1]];
    });
  });
  const ring = (indexes) => {
    let turns = 0;

    // Russia goes on after 180 degrees east, and does not jump to the west.
    return indexes
      .flatMap((index) => (index < 0 ? lines[~index].toReversed() : lines[index]))
      .map(([x, y], index, points) => {
        const jump = index ? x - points[index - 1][0] : 0;

        if (Math.abs(jump) > 180) {
          turns -= Math.sign(jump);
        }

        return [x + turns * 360, y];
      });
  };

  return objects[name].geometries
    .filter(({ arcs: parts }) => parts)
    .map(({ type, id, arcs: parts, properties }) => {
      const rings = (type === 'Polygon' ? [parts] : parts)
        .flat()
        .map(ring)
        .map((points) => {
          const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];

          return { points, bounds: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
        });

      return {
        code: properties.code ?? properties.c ?? id,
        // In a shape when a line to the east crosses its borders an odd number of times. This also leaves out the holes.
        has: (x, y) =>
          rings.reduce((inside, { points, bounds }) => {
            if (!isIn(bounds, x, y)) {
              return inside;
            }

            return points.reduce((now, [x2, y2], index) => {
              const [x1, y1] = points.at(index - 1);

              return y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1 ? !now : now;
            }, inside);
          }, false),
      };
    });
}

const field = (signOf) =>
  Array.from({ length: COLUMNS * ROWS }, (_, index) => signOf(index % COLUMNS, Math.floor(index / COLUMNS))).join('');

/** A leaf of a size from 0 to 1. */
const leaf = (size, isStrong = false) => {
  const sign = size > 0 ? 'abcdefghi'[Math.min(8, Math.floor(size * 9))] : '.';

  return isStrong ? sign.toUpperCase() : sign;
};

/** The shape that fills most of each leaf of a map, from nine points in it. `least` points must be in a shape. */
function regionsOf(map, { left, top, step, rise = step }, least = 3) {
  return Array.from({ length: COLUMNS * ROWS }, (_, index) => {
    const found = new Map();

    for (let point = 0; point < 9; point += 1) {
      const longitude = left + ((index % COLUMNS) + ((point % 3) + 0.5) / 3) * step;
      const latitude = top - (Math.floor(index / COLUMNS) + (Math.floor(point / 3) + 0.5) / 3) * rise;
      const code = map.find(({ has }) => has(longitude, latitude))?.code;

      if (code) {
        found.set(code, (found.get(code) ?? 0) + 1);
      }
    }

    return sum(found.values().toArray()) >= least ? [...found].toSorted((a, b) => b[1] - a[1])[0][0] : null;
  });
}

const spot = (column, row) => row * COLUMNS + column;
// All maps of Indonesia have the same place.
const INDONESIA = { left: 94.9, top: 6.3, step: 46.2 / COLUMNS };
const REGENCIES = regionsOf(shapes(json('wilayah-id/data/borders/regencies.json')), INDONESIA, 2);

/**
 * Indonesia with a value for each region: a larger leaf is a higher value, and the highest tenth is strong. A region
 * without a value has the smallest leaf, which no value has.
 */
function valueMap(values) {
  const sorted = values
    .values()
    .toArray()
    .toSorted((a, b) => a - b);

  return field((column, row) => {
    const code = REGENCIES[spot(column, row)];

    if (!values.has(code)) {
      return code ? 'a' : '.';
    }

    const rank = sorted.indexOf(values.get(code)) / sorted.length;

    return leaf(0.25 + rank * 0.7, rank >= 0.9);
  });
}

/** How many of the places each leaf of the map of Indonesia has. */
function countsOf(places) {
  const numbers = Array(COLUMNS * ROWS).fill(0);

  for (const { lat, lng } of places.filter((place) => place.lat)) {
    const column = Math.floor((lng - INDONESIA.left) / INDONESIA.step);
    const row = Math.floor((INDONESIA.top - lat) / INDONESIA.step);

    if (column >= 0 && column < COLUMNS && row >= 0 && row < ROWS) {
      numbers[spot(column, row)] += 1;
    }
  }

  return numbers;
}

/** Bars of leaves, one for each column. A value of 1 is as high as the field. */
const bars = (values, isStrong) =>
  field((column, row) => leaf(values[column] * ROWS - (ROWS - 1 - row), isStrong(column)));

mkdirSync(OUT, { recursive: true });

{
  // Each frame is the strong part of the one before: a province, a city, a district and a village.
  const PATH = ['32', '32.73', '32.73.02', '32.73.02.1004'];
  // The regions of the whole country, and then those of each region of the path.
  const counts = ['provinces', 'regencies', 'districts', 'villages'].map(
    (name, level) =>
      csv(`wilayah-id/data/${name}.csv`).filter(({ code }) => level === 0 || code.startsWith(`${PATH[level - 1]}.`))
        .length,
  );
  const villages = shapes(json('wilayah-id/data/borders/32.73.json'));
  const cut = (codes, parts) => codes.map((code) => code && code.split('.').slice(0, parts).join('.'));
  const around = (longitude, latitude, step) => ({
    left: longitude - (COLUMNS / 2) * step,
    top: latitude + (ROWS / 2) * step,
    step,
  });
  const maps = [
    cut(REGENCIES, 1),
    regionsOf(shapes(json('wilayah-id/data/borders/regencies.json')), around(107.6, -6.85, 0.105), 5),
    cut(regionsOf(villages, around(107.645, -6.905, 0.0072), 5), 3),
    regionsOf(villages, around(107.614, -6.885, 0.0022), 5),
  ];
  const SIZES = [0.95, 0.5, 0.75];

  save('wilayah', {
    frames: maps.map((codes, level) => ({
      count: counts[level],
      cells: field((column, row) => {
        const code = codes[spot(column, row)];

        if (!code) {
          return '.';
        }

        // What is not in the region of the frame before is small.
        const isNear = level === 0 || code.startsWith(PATH[level - 1]);
        const number = sum(code.split('.').map(Number));

        return code === PATH[level] ? leaf(1, true) : leaf(isNear ? SIZES[number % SIZES.length] : 0.2);
      }),
    })),
  });
}

{
  const FOODS = ['beras-medium', 'telur-ayam', 'daging-ayam', 'tempe'];
  const rows = csv('biaya-hidup/data/living-wage/prices.csv');
  const { month } = rows.at(-1);
  save('biayahidup', {
    month,
    frames: FOODS.map((food) => {
      const { month: _, food: __, ...prices } = rows.find((row) => row.month === month && row.food === food);
      const values = new Map(
        Object.entries(prices)
          .filter(([, price]) => price)
          .map(([code, price]) => [code, Number(price)]),
      );

      return { food, range: [Math.min(...values.values()), Math.max(...values.values())], cells: valueMap(values) };
    }),
  });
}

{
  const LEVELS = [
    ['SD', 'MI', 'SDTK', 'SPK SD', 'PDF Ula', 'SPM Ula', 'Adi Widyalaya', 'Mula Dhammasekha'],
    ['SMP', 'MTs', 'SMPTK', 'SPK SMP', 'PDF Wustha', 'SPM Wustha', 'Madyama Widyalaya'],
    [
      'SMA',
      'SMK',
      'MA',
      'MAK',
      'SMTK',
      'SMAK',
      'SMAg.K',
      'SPK SMA',
      'PDF Ulya',
      'SPM Ulya',
      'Utama Widyalaya',
      'Utama Widyalaya Kejuruan',
      'Uttama Dhammasekha',
    ],
  ];
  const schools = readdirSync(join(REPOS, 'sekolah/data/schools')).flatMap((file) => csv('sekolah/data/schools', file));

  save('sekolah', {
    frames: [null, ...LEVELS].map((types) => {
      const shown = schools.filter(({ type }) => !types || types.includes(type));
      const numbers = countsOf(shown);
      const sorted = numbers.filter(Boolean).toSorted((a, b) => a - b);
      const many = sorted[Math.floor(sorted.length * 0.9)];

      return {
        count: shown.length,
        onMap: sum(numbers),
        cells: field((column, row) => {
          const number = numbers[spot(column, row)];

          return leaf(number && 0.15 + 0.8 * Math.sqrt(Math.min(1, number / many)), number >= many);
        }),
      };
    }),
  });
}

{
  const quakes = csv('bencana/data/earthquakes.csv');

  save('bencana', {
    since: Math.min(...quakes.map(({ time }) => Number(time.slice(0, 4)))),
    frames: [0, 6, 7].map((least) => {
      const shown = quakes.filter(({ magnitude }) => Number(magnitude) >= least);
      const numbers = countsOf(shown);
      const most = Math.max(...numbers);

      return {
        count: shown.length,
        onMap: sum(numbers),
        cells: field((column, row) => {
          const number = numbers[spot(column, row)];

          return number
            ? leaf(0.35 + 0.65 * Math.sqrt(number / most), true)
            : leaf(REGENCIES[spot(column, row)] ? 0.4 : 0);
        }),
      };
    }),
  });
}

{
  // Only cities and regencies: they spend a part of the money of their province again, so both together count twice. The
  // site knows which reports are wrong. It reads its data from the folder where it runs.
  const YEAR = 2025;
  const here = process.cwd();
  process.chdir(join(REPOS, 'apbd'));
  const { budgetOf, isProvince, regions, summaryOf } = await import(pathToFileURL(resolve('src/lib/data.js')));
  process.chdir(here);
  const budgets = new Map(
    regions
      .filter((region) => !isProvince(region) && summaryOf(region.code, YEAR))
      .map(({ code }) => [code, budgetOf(code, YEAR)]),
  );
  const amount = (budget, account) => budget.get(account)?.actual ?? 0;
  const total = (account) =>
    sum(
      budgets
        .values()
        .map((budget) => amount(budget, account))
        .toArray(),
    );

  save('apbd', {
    year: YEAR,
    regions: budgets.size,
    frames: ['staff', 'goods', 'capital'].map((account) => ({
      share: round((total(account) / total('spending')) * 100),
      cells: valueMap(
        new Map([...budgets].map(([code, budget]) => [code, amount(budget, account) / amount(budget, 'spending')])),
      ),
    })),
  });
}

{
  // BCA, one bar for some days: as it was traded, and without the split of one share into five in 2021.
  const SPLIT = '2021-10-13';
  const days = csv('saham-id/data/idx/prices/BBCA.csv');
  const split = days.findIndex(({ date }) => date === SPLIT);
  const before = Math.round((split / days.length) * COLUMNS);
  const prices = Array.from({ length: COLUMNS }, (_, column) =>
    // The bars before the split end on its eve, and the ones after it start on its day.
    Number(
      column < before
        ? days[Math.round(((column + 1) / before) * split) - 1].close
        : days[split + Math.round(((column - before) / (COLUMNS - 1 - before)) * (days.length - 1 - split))].close,
    ),
  );
  const whole = prices.map((price, column) => (column < before ? price / 5 : price));
  const isAfter = (column) => column >= before;
  const draw = (values) =>
    bars(
      values.map((value) => value / Math.max(...values)),
      isAfter,
    );

  save('saham', {
    fall: round((1 - prices[before] / prices[before - 1]) * 100),
    frames: [{ cells: draw(prices) }, { cells: draw(whole) }],
  });
}

{
  // One block of bars for each kind.
  const KINDS = ['Terproteksi', 'Obligasi', 'Saham', 'Pasar Uang', 'Campuran'];
  const WIDE = 9;
  const funds = csv('reksadana-id/data/funds.csv');
  const counts = KINDS.map((kind) => funds.filter(({ type }) => type === kind).length);
  counts.push(funds.length - sum(counts));
  const values = Array.from({ length: COLUMNS }, (_, column) =>
    column % WIDE === WIDE - 1 ? 0 : counts[Math.floor(column / WIDE)] / Math.max(...counts),
  );

  save('reksadana', {
    frames: [funds.length, ...counts].map((count, frame) => ({
      count,
      cells: bars(values, (column) => Math.floor(column / WIDE) === frame - 1),
    })),
  });
}

{
  // One bar for each year, with its last rate.
  const days = csv('fx/data/rates/IDR.csv');
  const years = [
    ...new Map(
      // The older rates are the average of a month.
      days.map(({ date, value, source }) => [
        date.slice(0, 4),
        { date: source === 'bis-monthly' ? date.slice(0, 7) : date, value: Number(value) },
      ]),
    ).values(),
  ].slice(-COLUMNS);
  const most = Math.max(...years.map(({ value }) => value));
  // The years that are still among the bars.
  const shown = [years.at(-1).date.slice(0, 4), '1980', '1997', '1998', '2012'].filter((year) =>
    years.some(({ date }) => date.startsWith(year)),
  );

  save('fx', {
    frames: shown.map((year) => {
      const at = years.findIndex(({ date }) => date.startsWith(year));

      return {
        ...years[at],
        cells: bars(
          years.map(({ value }, index) => (index <= at ? value / most : 0)),
          (column) => column === at,
        ),
      };
    }),
  });
}

{
  const countries = json('country-flag-emoji-json/data/countries.json').filter(({ continent }) => continent);
  const continentOf = new Map(countries.map(({ numeric, continent }) => [numeric, continent]));
  // The same place has three longitudes: the map starts at 169 degrees west, and Russia can end after 180 degrees.
  const everywhere = shapes(world, 'countries').map(({ code, has }) => ({
    code,
    has: (x, y) => [x - 360, x, x + 360].some((longitude) => has(longitude, y)),
  }));
  const places = regionsOf(everywhere, { left: -169, top: 83, step: 359 / COLUMNS, rise: 139 / ROWS }, 3);
  const PARTS = [['AF'], ['AS'], ['EU'], ['NA', 'SA'], ['OC']];

  save('country', {
    frames: [null, ...PARTS].map((parts) => ({
      count: countries.filter(({ continent }) => !parts || parts.includes(continent)).length,
      people: sum(
        countries
          .filter(({ continent }) => !parts || parts.includes(continent))
          .map(({ population }) => population?.value ?? 0),
      ),
      cells: field((column, row) => {
        const code = places[spot(column, row)];
        // French Guiana is a part of France on this map.
        const continent = code === '250' && row > ROWS / 2 ? 'SA' : continentOf.get(code);

        return code ? leaf(0.9, parts?.includes(continent)) : '.';
      }),
    })),
  });
}

{
  // An open book, then a star for each script, and a book on a shelf for each translation.
  const [SCRIPTS, TRANSLATIONS] = [15, 130];
  const STAR = ['x.x.x', '.xxx.', 'xxxxx', '.xxx.', 'x.x.x'];
  const book = field((column, row) => {
    const page = Math.abs(column - COLUMNS / 2 + 0.5);
    // The pages go down to the fold in the middle.
    const line = row - (page < 2 ? 4 : page < 4 ? 3 : 2);

    if (page < 1 || page > 22 || line < 0 || line > 15) {
      return '.';
    }

    return leaf(0.95, page > 5 && page < 20 && line % 3 === 2 && line < 14);
  });
  const stars = field((column, row) => {
    const [x, y] = [column - 2, row - 1];
    const number = Math.floor(y / 7) * 5 + Math.floor(x / 11);
    const isStar = x >= 0 && y >= 0 && number < SCRIPTS && STAR[y % 7]?.[x % 11] === 'x';

    return leaf(isStar ? 0.95 : 0, (x % 11) + (y % 7) === 4 && x % 11 === 2);
  });
  const shelves = field((column, row) => {
    const [x, y] = [(column - 1) / 2, row % 4];
    const number = Math.floor(row / 4) * 26 + x;

    if (!Number.isInteger(x) || x < 0 || x > 25 || row > 19 || number >= TRANSLATIONS || y === 3) {
      return '.';
    }

    return leaf(y === 0 && number % 3 === 1 ? 0.45 : 0.95, number % 5 === 2);
  });

  save('quran', {
    frames: [
      { count: 6236, cells: book },
      { count: SCRIPTS, cells: stars },
      { count: TRANSLATIONS, cells: shelves },
    ],
  });
}

{
  // A push-up, and then the things that you can add. The counts are from the site: each thing adds to the ones before.
  const HALF = COLUMNS / 2;
  const poses = await Promise.all(
    ['start', 'end'].map((pose) =>
      sharp(join(REPOS, `gym/public/visuals/0662/${pose}.webp`))
        .flatten({ background: '#fff' })
        .trim({ threshold: 40 })
        .resize(HALF - 1, ROWS - 2, { fit: 'contain', background: '#fff' })
        .extend({ top: 1, bottom: 1, right: 1, background: '#fff' })
        .removeAlpha()
        .raw()
        .toBuffer(),
    ),
  );
  const pushUp = field((column, row) => {
    const at = (row * HALF + (column % HALF)) * 3;
    const [red, green, blue] = poses[Math.floor(column / HALF)].subarray(at, at + 3);
    const other = (green + blue) / 2;
    const isMuscle = red - other > 40;

    return leaf(isMuscle || other < 193 ? 0.95 : 0, isMuscle);
  });
  /** Boxes of leaves, from the left, the top, the right and the bottom. The left half is also the right one, mirrored. */
  const thing = (boxes) =>
    field((column, row) => {
      const x = Math.min(column, COLUMNS - 1 - column);
      const box = boxes.find(([bounds]) => isIn(bounds, x, row));

      return leaf(box ? 0.95 : 0, box?.[1]);
    });
  const dumbbell = thing([[[9, 8, 11, 12]], [[13, 4, 16, 16]], [[18, 2, 21, 18]], [[22, 9, 27, 11], true]]);
  const bench = thing([[[8, 7, 27, 10], true], [[13, 11, 15, 17]], [[10, 18, 18, 19]]]);
  const chair = thing([
    [[19, 0, 21, 10]],
    [[22, 1, 27, 3]],
    [[22, 6, 27, 7]],
    [[17, 11, 27, 13], true],
    [[17, 14, 18, 20]],
  ]);
  const bar = thing([[[9, 2, 11, 18]], [[12, 3, 27, 4], true], [[6, 19, 14, 20]]]);

  save('workset', {
    frames: [
      { count: 183, cells: pushUp },
      { count: 327, cells: dumbbell },
      { count: 435, cells: bench },
      { count: 550, cells: chair },
      { count: 591, cells: bar },
    ],
  });
}
