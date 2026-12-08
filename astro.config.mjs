import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://mehrab.app',
  trailingSlash: 'always',
  build: { inlineStylesheets: 'auto' },
});
