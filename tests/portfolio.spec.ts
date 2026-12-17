import { expect, test, type Locator, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { cv } from '../src/data/cv';
import { author, mercadoLibre, previousRoles } from '../src/data/site';
import { featured, hiddenProjects, projects, projectUrl, type Project } from '../src/data/projects';

const routes = ['/', '/perfil/', '/proyectos/', ...projects.map(projectUrl)];
const domain = 'https://luisdev2576.web.app';

const faults = new WeakMap<Page, string[]>();
test.beforeEach(async ({ page }) => {
  // Las comprobaciones del dominio público no deben alterar las estadísticas.
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'globalPrivacyControl', { value: true }),
  );
  const errors: string[] = [];
  faults.set(page, errors);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => {
    if (r.status() >= 400 && !r.url().endsWith('/ruta-no-publicada/'))
      errors.push(r.status() + ' ' + r.url());
  });
  page.on('console', (m) => {
    if (m.type() === 'error' && !m.text().includes('404')) errors.push(m.text());
  });
});
test.afterEach(async ({ page }) => expect(faults.get(page)).toEqual([]));

async function checkImage(page: Page, selector: string) {
  await expect
    .poll(() =>
      page.locator(selector).evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0),
    )
    .toBe(true);
}

async function checkDownload(page: Page, link: Locator) {
  const originalUrl = page.url();
  await expect(link).toHaveAttribute('href', cv.path);
  await expect(link).toHaveAttribute('download', cv.filename);
  const [download] = await Promise.all([page.waitForEvent('download'), link.click()]);
  expect(await download.failure()).toBeNull();
  expect(download.suggestedFilename()).toBe(cv.filename);
  const bytes = readFileSync(await download.path());
  expect(createHash('sha256').update(bytes).digest('hex')).toBe(cv.sha256);
  expect(page.url()).toBe(originalUrl);
}

test('la portada lleva a todos los proyectos y al perfil', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.tile')).toHaveCount(projects.length);
  await expect(page.locator('.more .tile a')).toHaveCount(projects.length - featured.length);
  for (const p of projects) {
    const card = page.locator('.selected a[href="' + projectUrl(p) + '"]');
    await expect(card.locator('p')).toHaveText(p.area);
    await expect(card.locator('.chips span')).toHaveText(p.tech.slice(0, 2));
  }
  await page.getByRole('link', { name: 'Ver todos' }).click();
  await expect(page.locator('.worklist a')).toHaveCount(projects.length);
  await page.locator('.worklist a').first().click();
  for (const p of projects) {
    await page.locator('.project-picker').getByTitle(p.name, { exact: true }).click();
    await expect(page.locator('h1')).toHaveText(p.name + '.');
    await expect(page.locator('.project-picker [aria-current]')).toHaveAttribute('href', projectUrl(p));
  }
  await page.getByRole('link', { name: 'Perfil' }).click();
  await expect(page.locator('.profile h1')).toContainText(author.fullName);
});

test('Ver CV descarga el PDF original sin salir de la página', async ({ page }) => {
  await page.goto('/');
  await checkDownload(page, page.locator('.masthead .cv-link'));
  await page.getByRole('link', { name: 'Perfil' }).click();
  await checkDownload(page, page.locator('.profile').getByRole('link', { name: /Ver CV/ }));
});

test('el perfil relaciona la experiencia, las tecnologías y las fichas visibles', async ({ page }) => {
  await page.goto('/perfil/');
  const profile = page.locator('.profile');
  await expect(profile.locator('.role')).toHaveText(author.specialty);
  await expect(profile.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute(
    'href',
    author.linkedin,
  );
  await expect(profile.locator('.employer h3')).toHaveText([
    'Mercado Libre',
    ...previousRoles.map((role) => role.company),
  ]);
  for (const [i, work] of mercadoLibre.entries()) {
    const entry = profile.locator('.work-product').nth(i);
    await expect(entry.locator('h4')).toHaveText(work.product + ' · ' + work.platform);
    await expect(entry.locator('.chips span')).toHaveText(work.tools);
  }
  const links = profile.locator('.portfolio-links a');
  await expect(links).toHaveCount(projects.length);
  for (const project of projects) {
    const link = profile.locator('.portfolio-links a[href="' + projectUrl(project) + '"]');
    await expect(link.locator('strong')).toHaveText(project.name);
    const tools = (await link.locator('.project-tools').innerText()).split(' · ');
    expect(project.tech).toEqual(expect.arrayContaining(tools));
  }
  await links.first().click();
  await expect(page.locator('.case')).toBeVisible();
});

for (const project of hiddenProjects) {
  test(
    project.name + ' · la ficha y sus recursos quedan fuera del sitio público',
    async ({ request }) => {
      const path = projectUrl(project);
      const folder = '/media/' + project.slug + '/';
      const files = readdirSync('public' + folder);
      expect(files).toContain('recorrido.mp4');
      for (const url of [path, ...files.map((file) => folder + file)]) {
        expect((await request.head(url)).status(), url).toBe(404);
      }
      for (const url of [...routes, '/sitemap-0.xml']) {
        const html = await (await request.get(url)).text();
        expect(html.toLowerCase(), url).not.toContain(project.slug);
      }
      const pdf = await (await request.get(cv.path)).body();
      expect(pdf.includes(Buffer.from(path))).toBe(false);
    },
  );
}

async function tryDemo(page: Page, p: Project) {
  await page.locator('[data-try]').click();
  await expect(page.locator('[data-demo]')).toBeVisible();
  await expect(page.locator('[data-note]')).toHaveText(p.demoDetail || p.technical);
  await expect(page.locator('[data-demo] .demo-note')).toHaveText(p.demoNote);
  switch (p.slug) {
    case 'casa-sonada': {
      const canvas = page.locator('.model-stage.ready canvas');
      await expect(canvas).toBeVisible();
      const content = () => canvas.evaluate((el: HTMLCanvasElement) => el.toDataURL().slice(-9500));
      const snapshot = await content();
      await page.locator('[data-rotation="30"]').click();
      await expect.poll(content).not.toBe(snapshot);
      await page.locator('[data-rotation="0"]').click();
      await expect.poll(content).toBe(snapshot);
      const box = (await canvas.boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width * 0.75, box.y + box.height * 0.35, { steps: 6 });
      await page.mouse.up();
      await expect.poll(content).not.toBe(snapshot);
      break;
    }
    case 'aurea-studio':
    case 'idoc': {
      const options = page.locator('[data-source]');
      if (p.slug === 'idoc') {
        await expect(options).toHaveText(['NORTE-001', 'AC-042', 'SUR-003']);
        await expect(page.locator('[data-location]')).toHaveText('Acta 17 del Comité de Archivo');
        await expect(page.locator('[data-demo-image]')).toHaveAttribute('alt', /AC-042.*CT-2026-18/);
      }
      for (const option of await options.all()) {
        await option.click();
        await expect(option).toHaveAttribute('aria-pressed', 'true');
        await expect(page.locator('[data-demo-image]')).toHaveAttribute(
          'src',
          (await option.getAttribute('data-source'))!,
        );
        await checkImage(page, '[data-demo-image]');
        if (p.slug === 'idoc') {
          await expect(page.locator('[data-location]')).toHaveText(
            (await option.getAttribute('data-location-label'))!,
          );
          await expect(page.locator('[data-demo-image]')).toHaveAttribute(
            'alt',
            (await option.getAttribute('data-label'))!,
          );
        }
      }
      break;
    }
    case 'licitaradar': {
      for (const sector of [2, 1, 0]) {
        await page.locator('[data-sector]').nth(sector).click();
        await expect(page.locator('[data-offer]').first()).toHaveAttribute(
          'data-offer',
          String(sector),
        );
      }
      break;
    }
    case 'funnycat': {
      const photo = page.locator('[data-model-image]');
      const models = page.locator('[data-model]');
      const swatches = page.locator('[data-fabric]');
      await expect(models).toHaveCount(3);
      await expect(swatches).toHaveCount(10);
      for (const model of await models.all()) {
        await model.click();
        const name = (await model.innerText()).trim();
        for (const swatch of await swatches.all()) {
          const fabric = await swatch.getAttribute('title');
          await swatch.click();
          await expect(swatch).toHaveAttribute('aria-pressed', 'true');
          const selection = name + ' en tela ' + fabric;
          await expect(page.locator('[data-message]')).toContainText(selection);
          await expect(photo).toHaveAttribute('alt', 'Gimnasio ' + selection);
          await expect(photo).toHaveAttribute(
            'src',
            '/media/funnycat/telas/' +
              name.toLowerCase() +
              '-' +
              (await swatch.getAttribute('data-fabric')) +
              '.webp',
          );
          await checkImage(page, '[data-model-image]');
        }
      }
      await swatches.evaluateAll((buttons: HTMLButtonElement[]) => {
        for (const index of [0, 6, 1, 7]) buttons[index].click();
      });
      await expect(photo).toHaveAttribute('alt', 'Gimnasio Olimpo en tela Menta');
      await expect(page.locator('[data-demo] a')).toHaveCount(0);
      break;
    }
    case 'dia-a-dia': {
      const progress = page.locator('[data-progress]');
      await expect(progress).toHaveText('Viernes · 3 de 4 · 15 en la semana');
      await page.locator('[data-habit="2"]').click();
      await expect(progress).toHaveText('Viernes · 4 de 4 · 16 en la semana');
      await expect(page.locator('.habit-week [data-done]')).toHaveCount(16);
      await page.locator('[data-filter="Aprender"]').click();
      await expect(page.locator('[data-habit]:visible')).toHaveCount(2);
      await expect(progress).toHaveText('Viernes · 2 de 2 · 10 en la semana');
      await page.locator('[data-filter="Bienestar"]').click();
      await page.locator('[data-day="2"]').click();
      await expect(progress).toHaveText('Miércoles · 1 de 2 · 6 en la semana');
      await page.locator('[data-filter="Todos"]').click();
      await expect(progress).toHaveText('Miércoles · 3 de 4 · 16 en la semana');
      await page.locator('[data-day="4"]').click();
      await expect(progress).toHaveText('Viernes · 4 de 4 · 16 en la semana');
      break;
    }
  }
  await page.locator('.expand').click();
  await expect(page.locator('dialog [data-demo]')).toBeVisible();
  if (p.slug === 'idoc') {
    await expect(page.locator('dialog [data-location]')).toHaveText('Acta 03 de cierre de proyecto');
    await expect(page.locator('dialog [data-demo-image]')).toHaveAttribute(
      'alt',
      /SUR-003.*CT-2026-15/,
    );
  }
  if (p.slug === 'funnycat')
    await expect(page.locator('dialog [data-model-image]')).toHaveAttribute(
      'alt',
      'Gimnasio Olimpo en tela Menta',
    );
  if (p.slug === 'dia-a-dia')
    await expect(page.locator('dialog [data-progress]')).toContainText('4 de 4');
  await page.locator('[data-close]').click();
  await expect(page.locator('.normal-view .viewer')).toBeVisible();
  await page.locator('[data-try]').click();
  await expect(page.locator('[data-photo]')).toBeVisible();
}

for (const project of projects) {
  test(project.name + ' · imágenes, ampliación, video y demo', async ({ page }) => {
    const requests: string[] = [];
    page.on('request', (r) => requests.push(r.url()));
    await page.goto(projectUrl(project));
    await expect(page.locator('[data-try]')).toBeVisible();
    await expect(page.locator('[data-try] .inactive')).toHaveText(project.action);
    await expect(page.locator('.summary .eyebrow')).toHaveText(project.type);
    await expect(page.locator('.summary > p:last-child')).toHaveText(project.summary);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', project.summary);
    await expect(page.locator('[data-note]')).toHaveText(project.technical);
    const skills = page.locator('.stack [data-skill]');
    expect(await skills.evaluateAll((nodes) => nodes.map((n) => n.getAttribute('data-skill')))).toEqual(
      project.tech,
    );
    await expect(page.locator('.ai dd')).toHaveText(project.ai?.items.map((item) => item.value) ?? []);
    const links = page.locator('.live-links a');
    await expect(links).toHaveCount(project.links?.length ?? 0);
    for (const [index, link] of (project.links ?? []).entries()) {
      await expect(links.nth(index)).toHaveText(link.label);
      await expect(links.nth(index)).toHaveAttribute('href', link.href);
    }
    expect(requests.some((url) => /\.(mp4|bin)$/.test(new URL(url).pathname))).toBe(false);
    await expect(page.locator('[data-slide]')).toHaveCount(project.slides.length);
    for (const slide of project.slides) {
      await page.locator('[data-name="' + slide.image + '"]').click();
      await expect(page.locator('[data-note]')).toHaveText(slide.detail || project.technical);
      await expect(page.locator('[data-photo] img')).toHaveAttribute('alt', slide.alt);
      await checkImage(page, '[data-photo] img');
      if (slide.image === 'sistemas') {
        for (let i = 1; i <= 6; i++) {
          await page.locator('[data-step="1"]').click();
          await expect(page.locator('[data-photo] img')).toHaveAttribute(
            'src',
            '/media/casa-sonada/red-' + (i % 6) + '.webp',
          );
          await checkImage(page, '[data-photo] img');
        }
      }
    }
    await page.locator('.expand').click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-slide="0"]')).toHaveAttribute('aria-current', 'true');
    await page.locator('[data-magnify]').click();
    await expect(page.locator('.screen')).toBeFocused();
    expect(await page.locator('.screen').evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
    await page.keyboard.press('Escape');
    await expect(page.locator('.expand')).toBeFocused();
    await page.locator('[data-play]').click();
    const player = page.locator('video[controls]');
    await expect(player).toBeVisible();
    await expect
      .poll(() => player.evaluate((el: HTMLVideoElement) => el.currentTime))
      .toBeGreaterThan(0.1);
    expect(await player.evaluate((el: HTMLVideoElement) => el.duration)).toBeGreaterThan(7);
    await page.locator(project.featuredVideo ? '[data-close-film]' : '[data-play]').click();
    await expect(player).toBeHidden();
    expect(await player.evaluate((el: HTMLVideoElement) => el.paused)).toBe(true);
    await tryDemo(page, project);
  });
}

const films = [
  { slug: 'aurea-studio', name: 'Áurea Studio', label: '0:55', duration: 55, cues: 9 },
  { slug: 'casa-sonada', name: 'Casa soñada', label: '1:20', duration: 80, cues: 14 },
  { slug: 'idoc', name: 'iDOC', label: '1:23', duration: 83, cues: 26 },
  { slug: 'funnycat', name: 'Funny Cat', label: '0:24', duration: 24, cues: 8 },
  { slug: 'dia-a-dia', name: 'Día a día', label: '1:44', duration: 104, cues: 23 },
];

test('los avances de la portada se pueden pausar por separado', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const clips = page.locator('.tile [data-clip]');
  await expect(clips).toHaveCount(films.length);
  const playing = () =>
    clips.evaluateAll((videos: HTMLVideoElement[]) =>
      videos
        .filter((v) => v.currentTime > 0 && !v.paused)
        .map((v) => v.closest<HTMLElement>('[data-film-preview]')!.dataset.filmPreview)
        .sort(),
    );
  await page.locator('.selected').evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const all = films.map((film) => film.slug).sort();
  await expect.poll(playing).toEqual(all);
  for (const film of films) {
    await page.getByRole('button', { name: 'Pausar vista previa de ' + film.name }).click();
    await expect.poll(playing).toEqual(all.filter((slug) => slug !== film.slug));
    await page.getByRole('button', { name: 'Reproducir vista previa de ' + film.name }).click();
    await expect.poll(playing).toEqual(all);
  }
});

for (const film of films) {
  test(film.name + ' · de la portada al video completo con subtítulos', async ({ page }) => {
    const folder = '/media/' + film.slug + '/';
    const files: string[] = [];
    const requested = () =>
      new Set(files.filter((path) => path.startsWith(folder)).map((path) => path.slice(folder.length)));
    page.on('request', (request) => {
      const path = new URL(request.url()).pathname;
      if (path.endsWith('.mp4')) files.push(path);
    });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/');
    const scene = page.locator('[data-film-preview="' + film.slug + '"]');
    const clip = scene.locator('[data-clip]');
    const toggle = scene.locator('[data-toggle-clip]');
    const moving = () =>
      clip.evaluate((v: HTMLVideoElement) => v.currentTime > 0 && !v.paused && v.muted && v.loop);
    await clip.scrollIntoViewIfNeeded();
    await expect.poll(moving).toBe(true);
    expect(requested()).toEqual(new Set(['avance-sm.mp4']));
    await toggle.click();
    expect(await clip.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
    await toggle.click();
    await expect.poll(moving).toBe(true);
    const card = (await clip.boundingBox())!;
    await page.mouse.click(card.x + card.width / 2, card.y + card.height / 2);
    await expect(page).toHaveURL('/proyectos/' + film.slug + '/');
    await expect.poll(moving).toBe(true);
    expect(requested()).toEqual(new Set(['avance-sm.mp4', 'avance.mp4']));
    expect(files.some((path) => path.endsWith('/recorrido.mp4'))).toBe(false);
    const open = page.locator('[data-play]');
    await expect(open).toContainText(film.label);
    await expect(open).not.toContainText('Sin audio');
    const full = page.locator('[data-player] video');
    await open.press('Space');
    await expect(full).toBeFocused();
    await expect.poll(() => full.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0.1);
    expect(requested()).toContain('recorrido.mp4');
    expect(
      await full.evaluate((v: HTMLVideoElement) => [
        v.videoWidth,
        v.videoHeight,
        v.duration,
        v.muted,
        v.playsInline,
        v.controls,
      ]),
    ).toEqual([1920, 1080, film.duration, false, true, true]);
    expect(await clip.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
    const target = film.duration - 5;
    const canSeek = await full.evaluate((v: HTMLVideoElement, time) => {
      v.querySelector('track')!.track.mode = 'hidden';
      return v.seekable.length > 0 && v.seekable.end(0) >= time;
    }, target);
    // Hosting permite pedir rangos. El emulador local solo ofrece lectura secuencial.
    if (page.url().startsWith(domain)) expect(canSeek).toBe(true);
    await full.evaluate(
      (v: HTMLVideoElement, time) => {
        if (time) v.currentTime = time;
        else v.playbackRate = 8;
      },
      canSeek ? target : 0,
    );
    await expect
      .poll(
        () =>
          full.evaluate(
            (v: HTMLVideoElement, { time, cues }) =>
              v.currentTime >= time &&
              !v.seeking &&
              v.readyState >= 2 &&
              v.querySelector('track')!.track.cues?.length === cues,
            { time: target, cues: film.cues },
          ),
        { timeout: 20000 },
      )
      .toBe(true);
    if (!canSeek) await expect.poll(() => full.evaluate((v: HTMLVideoElement) => v.ended)).toBe(true);
    await page.keyboard.press('Escape');
    await expect(open).toBeFocused();
    await expect(full).toBeHidden();
    await expect.poll(moving).toBe(true);
  });

  test(
    film.name + ' · el avance ocupa el ancho principal y respeta el movimiento reducido',
    async ({ page }, info) => {
      await page.goto('/proyectos/' + film.slug + '/');
      const frames =
        info.project.name === 'móvil'
          ? [
              [320, 568],
              [390, 844],
              [430, 900],
            ]
          : [
              [1024, 768],
              [1280, 720],
              [1366, 768],
              [1440, 900],
            ];
      const clip = page.locator('[data-clip]');
      const feature = page.locator('[data-film-preview]');
      for (const [width, height] of frames) {
        await page.setViewportSize({ width, height });
        const box = (await feature.boundingBox())!;
        const main = (await page.locator('main').boundingBox())!;
        expect(box.width / main.width).toBeGreaterThanOrEqual(0.8);
        expect(box.width / box.height).toBeCloseTo(16 / 9, 2);
        expect(box.y + box.height).toBeLessThanOrEqual(height);
        expect(box.y + box.height).toBeLessThan((await page.locator('.gallery').boundingBox())!.y);
      }
      await expect(clip).not.toHaveAttribute('src');
      await page.locator('[data-toggle-clip]').press('Enter');
      await expect.poll(() => clip.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0);
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await expect.poll(() => clip.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
    },
  );
}

test('rutas públicas, metadatos, enlaces y página 404', async ({ page, request }) => {
  const links = new Set<string>();
  for (const path of routes) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    const headers = response!.headers();
    if (response!.url().startsWith(domain) || headers['content-security-policy']) {
      expect(headers['content-security-policy']).toContain("script-src 'self'");
      expect(headers['cache-control']).toContain('must-revalidate');
      expect(headers['x-content-type-options']).toBe('nosniff');
    }
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('.masthead .cv-link')).toHaveAttribute('href', cv.path);
    await expect(page.locator('.masthead .cv-link')).toHaveAttribute('download', cv.filename);
    await checkImage(page, '.identity .portrait img');
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', domain + path);
    const social = await page.locator('meta[property="og:image"]').getAttribute('content');
    links.add(new URL(social!).pathname);
    for (const href of await page
      .locator('a[href],link[href],img[src],video[src],script[src]')
      .evaluateAll((nodes) =>
        nodes.map((el) => el.getAttribute('href') || el.getAttribute('src') || ''),
      )) {
      if (href.startsWith('/')) links.add(href);
    }
  }
  links.add('/robots.txt');
  links.add('/sitemap-0.xml');
  const urls = [...links];
  while (urls.length) {
    await Promise.all(
      urls.splice(0, 5).map(async (path) => {
        const res = await request.head(path);
        expect(res.status(), path).toBe(200);
        if (path.split('?')[0].endsWith('.mp4'))
          expect(res.headers()['content-type']).toContain('video/mp4');
        if (path.endsWith('.pdf')) expect(res.headers()['content-type']).toContain('application/pdf');
      }),
    );
  }
  expect((await page.goto('/ruta-no-publicada/'))?.status()).toBe(404);
  await expect(page.locator('h1')).toHaveText('Esta página no existe.');
});

test('teclado entre los controles, la demo y el reproductor', async ({ page }) => {
  await page.goto('/proyectos/dia-a-dia/');
  const demo = page.locator('[data-try]');
  const play = page.locator('[data-play]');
  await demo.press('Enter');
  await expect(page.locator('[data-demo]')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('[data-filter="Todos"]')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(demo).toBeFocused();
  await play.press('Space');
  await expect(page.locator('[data-player] video')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(play).toBeFocused();
  await expect(page.locator('[data-photo]')).toBeVisible();
});

test('sin desbordamiento en pantallas estrechas y tabletas', async ({ page }, info) => {
  const widths = info.project.name === 'móvil' ? [320, 375, 430] : [704, 768, 1024, 1440];
  for (const path of routes) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    for (const width of widths) {
      await page.setViewportSize({ width, height: 824 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow, [path, width].join(' ')).toBeLessThanOrEqual(1);
    }
  }
});

test('accesibilidad automática WCAG A y AA', async ({ page }) => {
  test.setTimeout(90_000);
  for (const path of routes) {
    await page.goto(path);
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    const problems = result.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) }));
    expect.soft(problems, path).toEqual([]);
  }
});

test('el contenido esencial y los enlaces multimedia funcionan sin JavaScript', async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false });
  try {
    await page.goto('/');
    await checkImage(page, '.identity img');
    await checkDownload(page, page.locator('.masthead .cv-link'));
    await checkImage(page, '.sculpture img');
    await expect(page.locator('.sculpture button')).toBeHidden();
    for (const film of films) {
      await page.goto('/');
      const card = page.locator('.tile [data-film-preview="' + film.slug + '"] [data-clip]');
      const folder = '/media/' + film.slug + '/';
      const revision = new URL((await card.getAttribute('poster'))!, page.url()).search;
      expect(revision).toMatch(/^[?]v=[a-f0-9]{8}$/);
      await expect(card).toHaveAttribute('poster', folder + 'fotograma-sm.webp' + revision);
      await expect(card).toHaveAttribute('data-clip', folder + 'avance-sm.mp4' + revision);
      await page.getByRole('link', { name: new RegExp(film.name) }).click();
      await expect(page.locator('[data-play]')).toHaveAttribute(
        'href',
        folder + 'recorrido.mp4' + revision,
      );
      await expect(page.locator('[data-toggle-clip]')).toBeHidden();
      await expect(page.locator('[data-clip]')).toHaveAttribute(
        'poster',
        folder + (film.slug === 'idoc' ? 'busqueda-panoramica.webp' : 'fotograma.webp') + revision,
      );
      await expect(page.locator('[data-clip]')).toHaveAttribute(
        'data-clip',
        folder + 'avance.mp4' + revision,
      );
      await expect(page.locator('[data-player] track')).toHaveAttribute(
        'src',
        folder + 'sonido.vtt' + revision,
      );
    }
    await page.goto('/proyectos/casa-sonada/');
    await expect(page.locator('h1')).toHaveText('Casa soñada.');
    await expect(page.locator('[data-try]')).toBeHidden();
    await page.locator('[data-name=noche]').click();
    await expect(page).toHaveURL(/noche\.webp$/);
    for (const project of projects.filter((p) => !p.featuredVideo)) {
      await page.goto(projectUrl(project));
      await expect(page.locator('[data-play]')).toHaveAttribute(
        'href',
        '/media/' + project.slug + '/recorrido.mp4',
      );
    }
  } finally {
    await page.close();
  }
});
