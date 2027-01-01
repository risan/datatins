// Writes src/covers/data/ from the data of the other repos: node scripts/covers.js [folder with the repos]
// Only needed when a cover should show newer numbers.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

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

/** The shapes of a TopoJSON file, each with its rings of [longitude, latitude]. A hole, such as a city in a regency, is a ring too. */
function shapes(...path) {
  const { arcs, objects, transform } = json(...path);
  const { scale, translate } = transform;
  const lines = arcs.map((arc) => {
    let [x, y] = [0, 0];

    return arc.map(([dx, dy]) => {
      x += dx;
      y += dy;

      return [x * scale[0] + translate[0], y * scale[1] + translate[1]];
    });
  });
  const ring = (indexes) =>
    indexes.flatMap((index, at) => {
      const line = index < 0 ? lines[~index].toReversed() : lines[index];

      return at === 0 ? line : line.slice(1);
    });

  return Object.values(objects)[0].geometries.map(({ type, arcs: parts, properties }) => ({
    code: properties.code ?? properties.c,
    rings: (type === 'Polygon' ? [parts] : parts).flat().map(ring),
  }));
}

/** Rings as flat whole numbers, `unit` to a degree, without the points and the islands that are too small to see. */
function flat(rings, unit, smallest = 0) {
  return rings.flatMap((ring) => {
    const points = [];

    for (const [longitude, latitude] of ring) {
      const [x, y] = [round(longitude * unit), round(latitude * unit)];

      if (x !== points.at(-2) || y !== points.at(-1)) {
        points.push(x, y);
      }
    }

    const xs = points.filter((_, index) => index % 2 === 0);
    const ys = points.filter((_, index) => index % 2 === 1);
    const size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));

    return points.length >= 8 && size >= smallest ? [points] : [];
  });
}

mkdirSync(OUT, { recursive: true });

{
  const provinces = shapes('apbd/data/borders/provinces.json');
  save('provinces', { unit: 80, shapes: provinces.map(({ code, rings }) => [code, flat(rings, 80, 8)]) });
}

{
  // Bandung and the regions around it stay sharp when the camera comes close.
  const NEAR = ['32.04', '32.17', '32.77'];
  const regencies = shapes('wilayah-id/data/borders/regencies.json').filter(({ code }) => /^(31|32|36)\./.test(code));
  const villages = shapes('wilayah-id/data/borders/32.73.json');
  const shape =
    (unit, smallest) =>
    ({ code, rings }) => [code, flat(rings, unit, smallest)];

  save('wilayah', {
    counts: ['provinces', 'regencies', 'districts', 'villages'].map(
      (name) => csv(`wilayah-id/data/${name}.csv`).length,
    ),
    regencies: { unit: 400, shapes: regencies.filter(({ code }) => !NEAR.includes(code)).map(shape(400, 8)) },
    near: { unit: 3000, shapes: regencies.filter(({ code }) => NEAR.includes(code)).map(shape(3000, 20)) },
    villages: { unit: 10_000, shapes: villages.map(shape(10_000)) },
    target: csv('wilayah-id/data/villages.csv').find(({ code }) => code === '32.73.02.1004'),
  });
}

{
  const LEVELS = [
    [
      'TK',
      'KB',
      'TPA',
      'SPS',
      'RA',
      'PAUDQ',
      'SPK TK',
      'SPK KB',
      'Taman Seminari',
      'Pratama Widyalaya',
      'Nava Dhammasekha',
    ],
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
  const COLUMNS = 108;
  const step = 46.2 / COLUMNS;
  const cells = new Map();
  const counts = [0, 0, 0, 0];
  let all = 0;

  for (const file of readdirSync(join(REPOS, 'sekolah/data/schools'))) {
    for (const { type, lat, lng } of csv('sekolah/data/schools', file)) {
      const level = LEVELS.findIndex((types) => types.includes(type));
      all += 1;

      if (level >= 0) {
        counts[level] += 1;
      }

      if (lat) {
        const key = `${Math.floor((lng - 94.9) / step)},${Math.floor((6.2 - lat) / step)}`;
        const cell = cells.get(key) ?? [0, 0, 0, 0, 0];
        cell[0] += 1;

        if (level >= 0) {
          cell[level + 1] += 1;
        }

        cells.set(key, cell);
      }
    }
  }

  save('sekolah', {
    counts: [all, ...counts],
    columns: COLUMNS,
    cells: [...cells].map(([key, values]) => [...key.split(',').map(Number), ...values]),
  });
}

{
  const quakes = csv('bencana/data/earthquakes.csv').toSorted((a, b) => a.time.localeCompare(b.time));
  const [first, last] = [quakes[0], quakes.at(-1)].map(({ time }) => Number(time.slice(0, 4)));
  const months = Array((last - first + 1) * 12).fill(0);
  const numbers = Uint32Array.from(quakes, ({ time, lat, lng, magnitude }) => {
    months[(time.slice(0, 4) - first) * 12 + Number(time.slice(5, 7)) - 1] += 1;

    // 12 bits for the place from west to east, 12 from north to south, and 8 for the strength.
    return ((round((lng - 90) * 70) << 20) | (round((15 - lat) * 70) << 8) | round(magnitude * 10)) >>> 0;
  });

  for (const { lat, lng } of quakes) {
    if (lng < 90 || lng > 148 || lat > 15 || lat < -43) {
      throw new Error(`Outside the map: ${lat}, ${lng}`);
    }
  }

  if (sum(months) !== quakes.length) {
    throw new Error('Each earthquake must be in one month');
  }

  save('bencana', { first, months, quakes: Buffer.from(numbers.buffer).toString('base64') });
}

{
  // Only cities and regencies: they spend a part of the money of their province again, so both together count twice. The
  // site knows which reports are wrong. It reads its data from the folder where it runs.
  const YEAR = 2025;
  const here = process.cwd();
  process.chdir(join(REPOS, 'apbd'));
  const { budgetOf, isProvince, regions, summaryOf } = await import(pathToFileURL(resolve('src/lib/data.js')));
  process.chdir(here);
  const budgets = regions
    .filter((region) => !isProvince(region) && summaryOf(region.code, YEAR))
    .map(({ code }) => budgetOf(code, YEAR));
  const total = (account) => sum(budgets.map((budget) => budget.get(account)?.actual ?? 0));
  const [staff, goods, capital] = ['staff', 'goods', 'capital'].map((account) =>
    round((total(account) / total('spending')) * 100),
  );
  save('apbd', { year: YEAR, regions: budgets.length, shares: [staff, goods, capital, 100 - staff - goods - capital] });
}

{
  const FOODS = ['beras-medium', 'telur-ayam', 'daging-ayam', 'tempe', 'minyakita'];
  const CITIES = [
    ['32.73', 'Bandung'],
    ['34.71', 'Yogyakarta'],
    ['53.71', 'Kupang'],
    ['91.71', 'Jayapura'],
  ];
  const rows = csv('biaya-hidup/data/living-wage/prices.csv');
  const month = rows.at(-1).month;
  save('biayahidup', {
    month,
    cities: CITIES.map(([code, name]) => [
      name,
      ...FOODS.map((food) => {
        const price = Number(rows.find((row) => row.month === month && row.food === food)[code]);

        if (!price) {
          throw new Error(`No price of ${food} in ${name}`);
        }

        return price;
      }),
    ]),
  });
}

{
  // One price a week, as it was traded, and the days before and after the split of 2021.
  const SPLIT = '2021-10-13';
  const days = csv('saham-id/data/idx/prices/BBCA.csv');
  const split = days.findIndex(({ date }) => date === SPLIT);
  const weeks = days.filter((_, index) => index === split - 1 || index === split || (split - index) % 5 === 0);
  save('saham', { split: weeks.indexOf(days[split]), prices: weeks.map(({ close }) => Number(close)) });
}

{
  const types = [['Terproteksi'], ['Obligasi'], ['Saham'], ['Pasar Uang'], ['Campuran']];
  const funds = csv('reksadana-id/data/funds.csv');
  const counts = types.map((names) => funds.filter(({ type }) => names.includes(type)).length);
  save('reksadana', { counts: [...counts, funds.length - sum(counts)] });
}

{
  const days = csv('fx/data/rates/IDR.csv');
  const months = new Map(days.map(({ date, value }) => [date.slice(0, 7), Number(value)]));

  save('fx', {
    last: days.at(-1).date,
    rates: [...months].filter(([month]) => month >= '1970').map(([month, value]) => [month, round(value)]),
  });
}

{
  // The middle of the largest countries. The others have their place at their capital.
  const MIDDLE = {
    RU: [96, 62],
    CA: [-104, 60],
    US: [-99, 40],
    BR: [-52, -10],
    AU: [134, -26],
    CN: [104, 36],
    KZ: [67, 49],
    ID: [115, -3],
  };
  // These have people and land, but no capital in the data.
  const NO_CAPITAL = {
    BQ: [-68.3, 12.2],
    EH: [-13.2, 24.2],
    HK: [114.2, 22.3],
    MO: [113.5, 22.2],
    SJ: [15.6, 78.2],
    TK: [-171.8, -9.2],
  };
  const place = ({ code, capitals: [capital] }) =>
    MIDDLE[code] ?? NO_CAPITAL[code] ?? (capital && [capital.lon, capital.lat]);
  const countries = json('country-flag-emoji-json/data/countries.json')
    .filter((country) => country.population?.value && country.area && place(country))
    .map((country) => ({
      code: country.code,
      x: 600 + (place(country)[0] - 10) * 3.05,
      y: 460 - place(country)[1] * 3.9,
      sizes: [country.area, country.population.value],
    }));
  const SPACE = 300_000;
  const places = [0, 1].map((kind) => {
    const all = sum(countries.map(({ sizes }) => sizes[kind]));
    const circles = countries.map(({ x, y, sizes }) => ({
      x,
      y,
      home: [x, y],
      r: Math.max(1.6, Math.sqrt(((sizes[kind] / all) * SPACE) / Math.PI)),
    }));

    const isClear = () =>
      circles.every((a, index) =>
        circles
          .slice(index + 1)
          .every((b) => Math.hypot(round(b.x, 1) - round(a.x, 1), round(b.y, 1) - round(a.y, 1)) >= a.r + b.r + 0.5),
      );

    // Pushes the circles apart, while each one is pulled to its own place. At the end only the push is left.
    for (let turn = 0; turn < 900 || !isClear(); turn += 1) {
      const pull = Math.max(0, 0.02 * (1 - turn / 900));

      if (turn > 6000) {
        throw new Error('The circles of the countries do not fit');
      }

      for (const circle of circles) {
        circle.x += (circle.home[0] - circle.x) * pull;
        circle.y += (circle.home[1] - circle.y) * pull;
      }

      for (const [index, a] of circles.entries()) {
        for (const b of circles.slice(index + 1)) {
          const distance = Math.hypot(b.x - a.x, b.y - a.y) || 0.01;
          const overlap = a.r + b.r + 2 - distance;

          if (overlap > 0) {
            const share = overlap / distance / (a.r ** 2 + b.r ** 2);
            const [dx, dy] = [(b.x - a.x) * share, (b.y - a.y) * share];
            a.x -= dx * b.r ** 2;
            a.y -= dy * b.r ** 2;
            b.x += dx * a.r ** 2;
            b.y += dy * a.r ** 2;
          }
        }
      }

      for (const circle of circles) {
        circle.x = Math.min(1160 - circle.r, Math.max(40 + circle.r, circle.x));
        circle.y = Math.min(725 - circle.r, Math.max(circle.x < 740 ? 268 + circle.r : 40 + circle.r, circle.y));
      }
    }

    return circles;
  });
  save(
    'country',
    countries.map(({ code }, index) => [
      code,
      ...places.flatMap((circles) => ['x', 'y', 'r'].map((key) => round(circles[index][key], 1))),
    ]),
  );
}
