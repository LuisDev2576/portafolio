import { rm } from 'node:fs/promises';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { ensureCv } from './scripts/ensure-cv.mjs';
import { hiddenProjects } from './src/data/projects.ts';

export default defineConfig({
  site: 'https://luisdev2576.web.app',
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'never' },
  vite: { build: { assetsInlineLimit: 0 } },
  integrations: [
    { name: 'original-cv', hooks: { 'astro:config:setup': ensureCv } },
    sitemap({ filter: (url) => !['/admin/', '/leer-cv/'].includes(new URL(url).pathname) }),
    {
      name: 'project-visibility',
      hooks: {
        'astro:build:done': async ({ dir }) => {
          // Astro copia public/ completo. Excluir solo las copias generadas en dist/.
          for (const { slug } of hiddenProjects) {
            if (!/^[a-z0-9-]+$/.test(slug)) throw new Error('Slug de proyecto inválido');
            await rm(new URL('media/' + slug + '/', dir), { recursive: true, force: true });
          }
        },
      },
    },
  ],
  devToolbar: { enabled: false },
});
