import { rename, rmdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';

// Astro only writes the root 404 page as 404.html. Cloudflare serves the nearest 404.html up the path, so /id/ needs its own.
const indonesianNotFoundPage = {
  name: 'indonesian-not-found-page',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      const folder = fileURLToPath(new URL('id/', dir));

      await rename(`${folder}404/index.html`, `${folder}404.html`);
      await rmdir(`${folder}404`);
    },
  },
};

export default defineConfig({
  site: 'https://datatins.com',
  output: 'static',
  integrations: [indonesianNotFoundPage],
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'id'],
    routing: { prefixDefaultLocale: false },
  },
});
