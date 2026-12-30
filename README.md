# datatins

The start page of [datatins.com](https://datatins.com): ten free websites with open data, each one drawn as a tin with a moving label.

Every label is a small picture that a canvas draws from real data of that site. No videos, no trackers, no login.

## Work on it

You need Node 24 (see `.node-version`).

```bash
npm ci
npm run dev
npm test                  # every picture, at every moment, in both languages
npm run build
npm run test:e2e          # the built site in a browser
```

## Files

| Path | What it is |
| --- | --- |
| `src/lib/sites.js` | The sites on the shelf, with their texts |
| `src/lib/i18n.js` | The other texts, in English and Indonesian |
| `src/previews/*.js` | One moving picture for each site. `draw` depends only on the time, so a picture can stop anywhere |
| `src/lib/player.js` | Loads a picture when it is near the screen, moves it only while you see it, and stops it for the pause button |
| `src/data/*.json` | The pieces of real data for the pictures |
| `scripts/snapshot.js` | Takes those pieces from the live sites: `npm run snapshot`. Run it by hand when a picture needs newer data |
| `logos/` | The logos of the sites, the same files as on the sites |

## Add a site

1. Add its logo to `logos/` and its entry to `src/lib/sites.js`.
2. Add a picture with the same name to `src/previews/`, with `seconds` (the length), `still` (the moment to show without motion) and `draw`.
3. Give the tin two colours in `src/styles/global.css`.

## Deploy

Cloudflare builds and deploys every push to `main` with `npm run build` and `npm run cf:deploy`.

## Sources

Flags: [OpenMoji](https://openmoji.org/) (CC BY-SA 4.0). Quran text: [Tanzil](https://tanzil.net/) (CC BY 3.0). World map: [Natural Earth](https://www.naturalearthdata.com/). Translations: see [Quran JSON](https://github.com/risan/quran-json). The other data comes from the sites themselves, and each site names its sources.
