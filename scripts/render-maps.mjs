import { mkdir } from 'node:fs/promises';
import { preview } from 'astro';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { projects, projectUrl } from '../src/data/projects.ts';
import { areas } from '../src/analytics/model.ts';

// Vistas de referencia de la compilación local. No hay acceso a páginas de visitantes.
const pages = [
  ['home', '/'],
  ['profile', '/perfil/'],
  ['list', '/proyectos/'],
  ['cv', '/leer-cv/'],
  ...projects.map((p) => [p.slug, projectUrl(p)]),
];
const server = await preview({ server: { host: '127.0.0.1', port: 4366 }, logLevel: 'silent' });
const origin = 'http://127.0.0.1:' + server.port;
let browser;
try {
  browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome' });
  await mkdir('public/assets/maps', { recursive: true });
  for (const [device, width, height] of [
    ['desktop', 1366, 860],
    ['tablet', 820, 1080],
    ['mobile', 390, 844],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      locale: 'es-CO',
      colorScheme: 'light',
      reducedMotion: 'reduce',
    });
    // Mostrar el pie predeterminado sin enviar estadísticas al generar las imágenes.
    await page.route('**/*', (route) => {
      const url = new URL(route.request().url());
      if (url.origin === origin) return route.continue();
      if (url.origin === 'http://127.0.0.1:9148' && url.pathname.startsWith('/totals/'))
        return route.fulfill({
          status: 204,
          headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'PATCH' },
        });
      return route.abort();
    });
    for (const [id, path] of pages) {
      await page.goto(origin + path);
      if (id === 'cv') {
        await page.locator('[data-reader-ready]').waitFor();
        // Sustituir el documento completo por un esquema antes de generar la imagen.
        await page.evaluate((labels) => {
          for (const sheet of document.querySelectorAll('.sheet')) {
            const h = sheet.offsetHeight;
            const position = sheet.getBoundingClientRect().top;
            const scope = document.querySelector('.sheets.reading') ? '.transcription' : '.original';
            const markers = [...sheet.querySelectorAll(scope + ' [data-cv-topic]')].map((el) => {
              const header = document.createElement('div');
              header.textContent = labels[el.dataset.cvTopic];
              header.style.cssText =
                'position:absolute;background:#eef3ff;color:#254cb9;font-size:clamp(16px,2vw,28px);font-weight:700;padding:6px 12px;width:86%;left:7%;';
              header.style.top = el.getBoundingClientRect().top - position + 'px';
              return header;
            });
            const skeleton = document.createElement('div');
            skeleton.style.cssText =
              'width:78%;height:91%;margin:4% auto;background:repeating-linear-gradient(to bottom,#ced6e4 0px 5px,transparent 5px 17px);';
            sheet.replaceChildren(skeleton, ...markers);
            sheet.style.position = 'relative';
            sheet.style.height = h + 'px';
          }
          document.querySelector('.reader-tools').style.position = 'static';
          if (document.querySelector('.sheet canvas,.transcription'))
            throw Error('El esquema del CV contiene información del PDF.');
        }, areas);
      }
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all(
          [...document.images]
            .filter((im) => im.offsetWidth)
            .map((im) => {
              im.loading = 'eager';
              return im.decode();
            }),
        );
      });
      const directory =
        path.startsWith('/proyectos/') && id !== 'list'
          ? 'public/media/' + id + '/map-'
          : 'public/assets/maps/' + id + '-';
      const shot = await page.screenshot({ fullPage: true, animations: 'disabled' });
      await sharp(shot)
        .resize({ width: device === 'desktop' ? 576 : 386, withoutEnlargement: true })
        .webp({ quality: 78 })
        .toFile(directory + device + '.webp');
    }
    await page.close();
  }
  console.log(pages.length * 3 + ' referencias generadas en escritorio, tableta y móvil.');
} finally {
  await browser?.close();
  await server.stop();
}
