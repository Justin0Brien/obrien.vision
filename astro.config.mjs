import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://obrien.vision',
  output: 'static',
  trailingSlash: 'never',
  integrations: [sitemap()],
  server: { host: '0.0.0.0' },
});
