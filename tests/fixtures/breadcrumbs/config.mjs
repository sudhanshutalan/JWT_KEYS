import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  srcDir: './tests/fixtures/breadcrumbs',
  outDir: './evidence/breadcrumb-site',
  cacheDir: './evidence/breadcrumb-cache',
  vite: { plugins: [tailwindcss()] },
});
