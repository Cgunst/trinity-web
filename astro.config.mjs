import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Base path is set for GitHub Pages project-site hosting (/trinity-web/).
// At custom-domain cutover change base to '/' — see MAINTAINING.md.
export default defineConfig({
  site: 'https://cgunst.github.io',
  base: '/trinity-web',
  output: 'static',
  integrations: [sitemap()],
  trailingSlash: 'ignore',
  build: {
    format: 'directory',
  },
});
