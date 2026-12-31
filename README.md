# datatins

The start page of [datatins.com](https://datatins.com): eleven free websites with open data, each with a short film of the real site.

## Work on it

You need Node 24 (see `.node-version`).

```bash
npm ci
npx playwright install chromium   # for the tests and the recordings
npm run dev
npm run build
npm run test:e2e          # the built site in a browser
```

## Files

| Path | What it is |
| --- | --- |
| `src/lib/sites.js` | The sites, in their order on the page, with their texts |
| `src/lib/i18n.js` | The other texts, in English and Indonesian |
| `src/lib/films.js` | Plays a film only while you see it, and stops it for the pause button |
| `public/covers/` | The film of each site, and its first picture |
| `scripts/scenes.js` | What each film shows |
| `scripts/record.js` | Records the films from the live sites |
| `scripts/images.js` | Draws the share picture and the icons |
| `logos/` | The logos of the sites, the same files as on the sites |

## Record the films

You need `ffmpeg`. A film takes about 30 seconds to record, the large one longer.

```bash
npm run record                # all of them
npm run record -- fx quran    # only these
```

## Add a site

1. Add its logo to `logos/` and its entry to `src/lib/sites.js`.
2. Add a scene with the same name to `scripts/scenes.js`, and record it.

## Deploy

Cloudflare builds and deploys every push to `main` with `npm run build` and `npm run cf:deploy`.

## Sources

Maps in the films: [OpenStreetMap](https://www.openstreetmap.org/copyright), [OpenMapTiles](https://openmaptiles.org/), [OpenFreeMap](https://openfreemap.org/) and [Natural Earth](https://www.naturalearthdata.com/). Quran text: [Tanzil](https://tanzil.net/) (CC BY 3.0). English translation in the Quran film: Rowwad Translation Center, from [QuranEnc.com](https://quranenc.com/), version 1.0.19. Change this line and the credits in `src/lib/i18n.js` when a new film shows another version. Each site names the sources of its data.
