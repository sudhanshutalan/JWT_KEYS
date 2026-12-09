// @ts-check
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import { canonicalOrigin } from './src/config/site.ts';
import { catalogChecks } from './src/lib/catalog/validate-output.ts';

export default defineConfig({
  site: canonicalOrigin,
  integrations: [catalogChecks()],
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory' },
  vite: { plugins: [tailwindcss()] },
});
