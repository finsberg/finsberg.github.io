import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://finsberg.github.io',
  base: '/',
  output: 'static',
  trailingSlash: 'ignore',
});
