// Writes src/covers/data/ from the data of the other repos: node scripts/covers.js [folder with the repos]
// Only needed when a cover should show newer numbers.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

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

/** The shapes of a TopoJSON file, each with its rings of [longitude, latitude]. */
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
    rings: (type === 'Polygon' ? [parts] : parts).map((polygon) => ring(polygon[0])),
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
  const quakes = csv('bencana/data/earthquakes.csv');
  const months = Array(54 * 12).fill(0);
  const numbers = Uint32Array.from(quakes, ({ time, lat, lng, magnitude }) => {
    months[(time.slice(0, 4) - 1973) * 12 + Number(time.slice(5, 7)) - 1] += 1;

    // 12 bits for the place from west to east, 12 from north to south, and 8 for the strength.
    return ((round((lng - 90) * 70) << 20) | (round((15 - lat) * 70) << 8) | round(magnitude * 10)) >>> 0;
  });

  for (const { lat, lng } of quakes) {
    if (lng < 90 || lng > 148 || lat > 15 || lat < -43) {
      throw new Error(`Outside the map: ${lat}, ${lng}`);
    }
  }

  save('bencana', { first: 1973, months, quakes: Buffer.from(numbers.buffer).toString('base64') });
}

{
  const YEAR = 2025;
  const totals = {};

  for (const { account, actual } of csv(`apbd/data/budgets/${YEAR}.csv`)) {
    totals[account] = (totals[account] ?? 0) + Number(actual);
  }

  const share = (account) => round((totals[account] / totals.spending) * 100);
  const [staff, goods, capital] = ['staff', 'goods', 'capital'].map(share);
  save('apbd', { year: YEAR, shares: [staff, goods, capital, 100 - staff - goods - capital] });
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
  const months = new Map();

  for (const { date, value } of csv('fx/data/rates/IDR.csv')) {
    months.set(date.slice(0, 7), Number(value));
  }

  save('fx', {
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
  const place = ({ code, capitals: [{ lon, lat }] }) => MIDDLE[code] ?? [lon, lat];
  const countries = json('country-flag-emoji-json/data/countries.json')
    .filter(({ population, area, capitals }) => population?.value && area && capitals.length)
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

    // Pushes the circles apart until none lies on another, while each one is pulled to its own place.
    for (let round_ = 0; round_ < 900; round_ += 1) {
      const pull = 0.02 * (1 - round_ / 900);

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
