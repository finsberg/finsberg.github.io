import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import { redirects } from './src/data/redirects.mjs';

const pageRedirects = Object.fromEntries(Object.entries(redirects).filter(([from]) => !from.endsWith('.html')));
const fileRedirects = Object.entries(redirects).filter(([from]) => from.endsWith('.html'));

const redirectHtml = (to) =>
  `<!doctype html><title>Redirecting to ${to}</title><meta http-equiv="refresh" content="0;url=${to}"><link rel="canonical" href="${to}"><meta name="robots" content="noindex"><a href="${to}">Moved to ${to}</a>`;

/** Writes /<name>.html redirect files (Astro's redirects would create <name>.html/index.html instead). */
const htmlFileRedirects = {
  name: 'html-file-redirects',
  hooks: {
    'astro:build:done': ({ dir }) => {
      const out = fileURLToPath(dir);
      for (const [from, to] of fileRedirects) {
        const file = join(out, from);
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, redirectHtml(to));
      }
    },
  },
};

export default defineConfig({
  site: 'https://finsberg.github.io',
  base: '/',
  output: 'static',
  trailingSlash: 'ignore',
  redirects: pageRedirects,
  integrations: [htmlFileRedirects],
});
