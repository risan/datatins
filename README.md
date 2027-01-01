# datatins

The start page of [datatins.com](https://datatins.com): eleven free websites with open data, each with a moving picture drawn from that data.

Built with Astro, Vue and Tailwind CSS. Vite is part of Astro. Oxlint and Oxfmt check the code.

## Work on it

You need Node 24 (see `.node-version`).

```bash
npm ci
npx playwright install chromium   # for the tests
npm run dev
npm run build
npm run test:e2e          # the built site in a browser
```

## Files

| Path | What it is |
| --- | --- |
| `src/lib/sites.js` | The groups and the sites, in their order on the page, with their texts |
| `src/lib/i18n.js` | The other texts, in English and Indonesian |
| `src/covers/` | What each picture draws: one file for each site, and `pen.js` with what they share |
| `src/covers/data/` | The numbers in the pictures, written by `scripts/covers.js` |
| `src/components/SiteCover.vue` | Shows a picture, and draws it only while you see it |
| `src/lib/player.js` | The one clock of all pictures, and the pause button |
| `scripts/images.js` | Makes the share picture and the icons |
| `logos/` | The logos of the sites, the same shapes as on the sites |

## The pictures

A picture is a canvas of 1200 by 750 units. `draw(pen, time)` draws it from the time alone, so the loop closes exactly, and the picture at 0 seconds is the still one for readers who asked for less motion. All of them use the colors, the type and the title of `pen.js`.

To show newer numbers, have the other repos next to this one, and run:

```bash
npm run covers                  # or: npm run covers -- <folder with the repos>
```

The numbers in `workset.js` and `quran.js` and the texts of `sites.js` are written by hand.

## Add a site

1. Add its logo to `logos/` and its entry to `src/lib/sites.js`.
2. Add a picture with the same name to `src/covers/`, and its data to `scripts/covers.js`.
3. Add it to the footers of the other sites: each one links to the sites of its group.

## Deploy

Cloudflare builds and deploys every push to `main` with `npm run build` and `npm run cf:deploy`.

## Sources

The borders in the pictures are from the [Dukcapil map service](https://gis.dukcapil.kemendagri.go.id/), and the school positions that are not from the ministries are © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors. Quran text: [Tanzil](https://tanzil.net/) (CC BY 3.0) and Kementerian Agama RI. Typefaces of the verse: Amiri and Scheherazade New (SIL Open Font License, in `src/covers/assets/`). The footer of the page names the other sources. Each site names the sources of its data.
