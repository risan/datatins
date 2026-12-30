import { LOCALES, pathOf } from '../lib/i18n.js';

export function GET({ site }) {
  const urls = LOCALES.map((locale) => `<url><loc>${new URL(pathOf(locale), site).href}</loc></url>`).join('');

  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>\n`);
}
