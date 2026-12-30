// Takes the small pieces of real data that the moving pictures need from the live sites, and writes them to the repo.
// Run it by hand when a picture needs newer data: `npm run snapshot`.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { feature } from 'topojson-client';

const DATA = new URL('../src/data/', import.meta.url);
const PUBLIC = new URL('../public/', import.meta.url);

async function download(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });

  if (!response.ok) {
    throw new Error(`${url}: ${response.status}`);
  }

  return response;
}

const getJson = async (url) => (await download(url)).json();
const save = (name, value) => writeFile(new URL(`${name}.json`, DATA), `${JSON.stringify(value)}\n`);
const round = (value, digits) => Number(value.toFixed(digits));

function need(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

// Dollars for one pound, one value for each half year since 1791.
async function pound() {
  const { rows } = await getJson('https://fx.datatins.com/api/rates/GBP.json');
  const halfYears = new Map();

  for (const [date, perDollar] of rows) {
    const [year, month] = date.split('-').map(Number);
    halfYears.set(year + (month > 6 ? 0.5 : 0), round(1 / perDollar, 3));
  }

  need(halfYears.size > 400, 'The pound has too few values');
  await save('pound', [...halfYears]);
}

// For each stock: the year it came to the exchange, and the number of its sector. A few have no known year or sector.
async function stocks() {
  const { stocks: all } = await getJson('https://saham.datatins.com/api/stocks.json');
  const active = all.filter((stock) => stock.status === 'active');
  const sectors = [...new Set(active.map((stock) => stock.sector ?? ''))].sort();

  need(active.length > 800 && sectors.length <= 12, 'The stocks look wrong');
  await save(
    'stocks',
    active
      .map((stock) => [
        Math.max(1980, Number(stock.listing_date?.slice(0, 4) ?? 0)),
        sectors.indexOf(stock.sector ?? ''),
      ])
      .sort((a, b) => a[0] - b[0] || a[1] - b[1]),
  );
}

// For each fund: the year of its launch, and the number of its type.
async function funds() {
  const TYPES = ['Pasar Uang', 'Obligasi', 'Campuran', 'Saham', 'Terproteksi'];
  const all = await getJson('https://reksadana.datatins.com/api/funds.json');
  const known = all.filter((fund) => TYPES.includes(fund.type) && fund.launch_date);

  need(known.length > 3500, 'The funds look wrong');
  await save(
    'funds',
    known.map((fund) => [Number(fund.launch_date.slice(0, 4)), TYPES.indexOf(fund.type)]).sort((a, b) => a[0] - b[0]),
  );
}

// The minimum wage of each province, year by year.
async function wages() {
  const { provinces } = await getJson('https://biayahidup.datatins.com/api/upah/provinsi.json');
  const list = Object.values(provinces).map(({ name, history }) => ({
    // The full name does not fit in a bar.
    name: name.replace('Kepulauan', 'Kep.'),
    history,
  }));

  need(list.length === 38, 'The wages look wrong');
  await save('wages', list);
}

// What five provinces spent, as shares of the total: staff, goods and services, building, and the rest.
async function budgets() {
  const codes = ['11', '31', '32', '51', '91'];
  const list = await Promise.all(
    codes.map(async (code) => {
      const { name, years } = await getJson(`https://apbd.datatins.com/api/regions/${code}.json`);
      const shares = Object.entries(years).flatMap(([year, budget]) => {
        // A year without a report is null.
        if (budget?.numbers !== 'actual') {
          return [];
        }

        const { lines } = budget;
        const amounts = ['staff', 'goods', 'capital'].map((line) => lines[line]?.actual ?? null);
        const total = lines.spending?.actual;

        if (!total || amounts.includes(null)) {
          return [];
        }

        const parts = amounts.map((amount) => round(amount / total, 4));

        return [[Number(year), ...parts, round(1 - parts.reduce((sum, part) => sum + part, 0), 4)]];
      });

      need(shares.length >= 8, `${name} has too few years`);

      return { name, shares };
    }),
  );

  await save('budgets', list);
}

// Every earthquake of magnitude 6 or more since 1973.
async function earthquakes() {
  const csv = await (await download('https://bencana.datatins.com/csv/earthquakes.csv')).text();
  const [header, ...rows] = csv.trim().split('\n');
  const at = Object.fromEntries(header.split(',').map((name, index) => [name.trim(), index]));
  const strong = rows
    .map((row) => row.split(','))
    .filter((row) => Number(row[at.magnitude]) >= 6)
    .map((row) => [
      round(Number(row[at.time].slice(0, 4)) + (Number(row[at.time].slice(5, 7)) - 1) / 12, 2),
      round(Number(row[at.lng]), 2),
      round(Number(row[at.lat]), 2),
      Number(row[at.magnitude]),
    ])
    .sort((a, b) => a[0] - b[0]);

  need(strong.length > 500, 'The earthquakes look wrong');
  await save('earthquakes', strong);
}

const areaOf = (ring) =>
  Math.abs(
    ring.reduce((sum, [x, y], index) => {
      const [nextX, nextY] = ring[(index + 1) % ring.length];

      return sum + x * nextY - nextX * y;
    }, 0),
  ) / 2;

// Drops the points that are closer than `step` degrees to the last one that stayed.
function thin(ring, step) {
  const kept = [ring[0]];

  for (const point of ring) {
    const [x, y] = kept.at(-1);

    if (Math.hypot(point[0] - x, point[1] - y) >= step) {
      kept.push(point);
    }
  }

  return kept;
}

// The provinces from west to east, each as a list of [lng, lat, lng, lat ...] outlines.
async function provinces() {
  const [topology, list] = await Promise.all([
    getJson('https://raw.githubusercontent.com/risan/wilayah-id/main/data/borders/provinces.json').catch(() =>
      getJson('https://raw.githubusercontent.com/risan/bencana/main/data/borders/provinces.json'),
    ),
    getJson('https://wilayah.datatins.com/api/provinces.json'),
  ]);
  const { features } = feature(topology, Object.values(topology.objects)[0]);
  const shapes = new Map(
    features.map(({ id, properties, geometry }) => {
      const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
      const outlines = polygons
        .map(([outer]) => outer)
        .filter((ring) => areaOf(ring) > 0.006)
        .map((ring) =>
          thin(ring, 0.1)
            .flat()
            .map((value) => round(value, 2)),
        )
        .filter((ring) => ring.length > 6);

      return [String(id ?? properties.code), outlines];
    }),
  );
  const joined = list
    .map(({ code, name, capital, population, area_km2: area, lng }) => ({
      name: name.replace('Daerah Khusus Ibukota', 'DKI').replace('Daerah Istimewa', 'DI'),
      capital,
      lng,
      density: Math.round(population / area),
      outlines: shapes.get(code) ?? [],
    }))
    .sort((a, b) => a.lng - b.lng);

  need(joined.length === 38 && joined.every(({ outlines }) => outlines.length > 0), 'A province has no shape');
  await save('provinces', joined);
}

// The first verse in Arabic and in some languages, unchanged, as Quran JSON publishes them.
async function verse() {
  const base = 'https://quran-json.risanb.com';
  const LANGUAGES = ['en', 'id', 'fr', 'de', 'es', 'it', 'pt', 'sw'];
  const { editions } = await getJson(`${base}/translations/index.json`);
  const first = async (path) => (await getJson(`${base}${path}chapters/1.json`)).verses[0];
  const [arabic, ...translations] = await Promise.all([
    first('/text/uthmani/'),
    ...LANGUAGES.map(async (code) => {
      const texts = await Promise.all(
        editions.filter((edition) => edition.code === code).map(async ({ path }) => (await first(path)).translation),
      );

      // The text must stay as it is, so an edition with the number of a footnote in this verse is not used.
      return { code, text: texts.find((words) => !/[[*\d]/.test(words)) };
    }),
  ]);
  const found = translations.filter(({ text }) => text);

  need(found.length >= 5, 'The verse has too few translations');
  await save('verse', { arabic: arabic.text, translations: found });
}

// The globe stops at these countries. The flags are from country-flag-emoji-json.
async function countries() {
  const STOPS = ['ID', 'JP', 'IN', 'KE', 'TR', 'NO', 'BR', 'PE', 'MX', 'CA', 'NZ'];
  const flags = 'https://cdn.jsdelivr.net/npm/country-flag-emoji-json@3.0.0/dist/images';

  await mkdir(new URL('flags/', PUBLIC), { recursive: true });
  await Promise.all(
    STOPS.map(async (code) =>
      writeFile(new URL(`flags/${code}.svg`, PUBLIC), await (await download(`${flags}/${code}.svg`)).text()),
    ),
  );

  const atlas = await readFile(new URL('../node_modules/world-atlas/countries-110m.json', import.meta.url), 'utf8');
  await writeFile(new URL('world.json', DATA), atlas);
}

// Moves with two or more frames. The pictures are our own, from Workset.
async function moves() {
  const MOVES = {
    '0043': ['start', 'end'],
    '0652': ['start', 'end'],
    '0085': ['start', 'end'],
    1160: ['start', 'frame-2', 'frame-3', 'frame-4', 'frame-5', 'end'],
  };

  await mkdir(new URL('moves/', PUBLIC), { recursive: true });
  await Promise.all(
    Object.entries(MOVES).flatMap(([id, frames]) =>
      frames.map(async (frame, at) => {
        // A little brighter, so that the light grey background becomes white. The page then multiplies it away.
        const picture = await (await download(`https://workset.risanb.com/visuals/${id}/${frame}.webp`)).arrayBuffer();
        await sharp(picture)
          .resize(480)
          .linear(1.08, 0)
          .webp({ quality: 78 })
          .toFile(new URL(`moves/${id}-${at}.webp`, PUBLIC).pathname);
      }),
    ),
  );
}

await mkdir(DATA, { recursive: true });
const results = await Promise.allSettled([
  pound(),
  stocks(),
  funds(),
  wages(),
  budgets(),
  earthquakes(),
  provinces(),
  verse(),
  countries(),
  moves(),
]);
const failed = results.filter(({ status }) => status === 'rejected');

for (const { reason } of failed) {
  console.error(reason.message, reason.cause?.message ?? '');
}

process.exitCode = failed.length > 0 ? 1 : 0;
