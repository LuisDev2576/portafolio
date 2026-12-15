// Se ejecuta con "npm run assets" al cambiar el perfil o los proyectos.
import { preview } from 'astro';
import { writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { projects, cover } from '../src/data/projects.ts';
import config from '../astro.config.mjs';

const host = '127.0.0.1';
const server = await preview({ server: { host, port: 4356 }, logLevel: 'silent' });
const base = 'http://' + host + ':' + server.port;
let browser;
try {
  browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? 'chrome' });
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 },
    colorScheme: 'light',
    reducedMotion: 'reduce',
  });

  await page.goto(base + '/cv/');
  await page.emulateMedia({ media: 'print' });
  await page.evaluate(async (origin) => {
    for (const link of document.links) {
      if (link.origin === location.origin) link.href = new URL(link.pathname, origin).href;
    }
    await document.fonts.ready;
  }, config.site);
  await page.pdf({
    path: 'public/assets/luis-daniel-martinez.pdf',
    format: 'A4',
    preferCSSPageSize: true,
    printBackground: true,
    displayHeaderFooter: false,
    tagged: true,
  });

  await page.emulateMedia({ media: 'screen' });
  // El respaldo sin JavaScript coincide con el primer fotograma de la animación.
  await page.goto(base);
  await page.addStyleTag({ content: '.sculpture { width:586px !important }' });
  const toggle = page.getByRole('button', { name: 'Reanudar animación' });
  await toggle.scrollIntoViewIfNeeded();
  const poster = await toggle.evaluate(async (button) => {
    button.click();
    await new Promise(requestAnimationFrame);
    return document.querySelector('.sculpture canvas').toDataURL('image/webp', 0.9);
  });
  if (!poster.startsWith('data:image/webp;base64,')) throw new Error('No se pudo exportar Torsión');
  await writeFile('public/assets/torsion.webp', Buffer.from(poster.split(',')[1], 'base64'));

  for (const project of [null, ...projects]) {
    await page.goto(base);
    await page.addStyleTag({
      content: `
      .shell { width:1070px; min-height:0 }
      .footer, .masthead nav, .selected { display:none }
      .identity { font-size:29px; gap:22px }
      .masthead { height:127px }
      .intro { height:425px; grid-template-columns:54% 46%; padding-top:32px }
      .intro h1 { font-size:75px }
      .intro p { font-size:26px; max-width:26ch; text-wrap:balance }
      .sculpture button { display:none }
      .intro .preview { height:373px; width:100%; border-radius:22px; object-fit:cover; object-position:top }
      .intro .preview.house { box-shadow:0 9px 44px #60390620; border:1px solid #e9dfd2 }
      .stamp { font-size:23px; font-weight:700; color:#204deb; margin:3px 0 0 }
    `,
    });
    await page.evaluate(
      async ({ project, src, origin }) => {
        if (project) {
          const dot = document.createElement('span');
          dot.textContent = '.';
          document.querySelector('.intro h1').replaceChildren(project.name, dot);
          document.querySelector('.intro p').textContent = project.area;
          const img = document.createElement('img');
          img.className = 'preview' + (project.slug === 'casa-sonada' ? ' house' : '');
          img.src = src;
          document.querySelector('.sculpture').replaceWith(img);
        } else {
          document.querySelector('.sculpture img').src = src;
        }
        const domain = document.createElement('div');
        domain.className = 'stamp';
        domain.textContent = new URL(origin).hostname;
        document.querySelector('.intro').after(domain);
        await document.fonts.ready;
        await document.querySelector('.identity img').decode();
        await document.querySelector('.intro img').decode();
      },
      { project, src: project ? cover(project) : poster, origin: config.site },
    );
    await page.screenshot({
      path: project ? 'public/media/' + project.slug + '/social.jpg' : 'public/assets/estudio-azul.jpg',
      type: 'jpeg',
      quality: 92,
    });
  }
} finally {
  await browser?.close();
  await server.stop();
}
