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
| `src/covers/` | The words of each picture, one file for each site. `mosaic.js` draws all of them, with the tools in `pen.js` |
| `src/covers/data/` | The numbers and the leaves of the pictures, written by `scripts/covers.js` |
| `src/components/SiteCover.vue` | Shows a picture, and draws it only while you see it |
| `src/lib/player.js` | The one clock of all pictures, and the pause button |
| `scripts/images.js` | Makes the share picture and the icons |
| `logos/` | The logos of the sites, the same shapes as on the sites |

## The pictures

A picture is a canvas of 1200 by 750 units. `draw(pen, time)` draws it from the time alone, so the loop closes exactly, and the picture at 0 seconds is the still one for readers who asked for less motion.

All pictures are one system, so that they look like one family:

- A title of two lines and a short note, and under them a field of 54 by 21 small leaves. `mosaic.js` draws both.
- A picture is a few frames. Between two frames the leaves change from the left to the right.
- A group has one ground and one subject: a map for Indonesia, bars for finance, and a drawing for the others.
- The second color is only for what the title is about.

To show newer numbers, have the other repos next to this one, and run:

```bash
npm run covers                  # or: npm run covers -- <folder with the repos>
```

The counts of Workset and Quran JSON, in `scripts/covers.js`, and the texts of `sites.js` are written by hand.

## Add a site

1. Add its logo to `logos/` and its entry to `src/lib/sites.js`.
2. Add a picture with the same name to `src/covers/`, and its frames to `scripts/covers.js`. Use the subject of its group.
3. Add it to the footers of the other sites: each one links to the sites of its group.

## Deploy

Cloudflare builds and deploys every push to `main` with `npm run build` and `npm run cf:deploy`.

## Sources

`src/lib/credits.js` has the source of each picture, and the footer of the page shows them. Each site names the sources of its data.
