import { rename, rmdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import vue from '@astrojs/vue';
import tailwindcss from '@tailwindcss/vite';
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

// Astro does not translate newer JavaScript and CSS for browsers. Without this, every rule for a phone screen has a form
// that iPhones only read since iOS 16.4. The iPhone 7 and older ones stop at iOS 15.
const OLDER_PHONES = ['ios15.4', 'chrome100'];
const olderPhones = {
  name: 'older-phones',
  enforce: 'post',
  configEnvironment: (name) => ({
    build: { cssTarget: OLDER_PHONES, ...(name === 'client' ? { target: OLDER_PHONES } : {}) },
  }),
};

export default defineConfig({
  site: 'https://datatins.com',
  output: 'static',
  integrations: [vue(), indonesianNotFoundPage],
  vite: { plugins: [olderPhones, tailwindcss()] },
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'id'],
    routing: { prefixDefaultLocale: false },
  },
});
