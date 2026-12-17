import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { cv } from '../src/data/cv';
import { combinedDuration, filmStats, filmMoment, visitsOf, mergeParts } from '../src/admin/stats';
import type { View } from '../src/analytics/model';

test.beforeEach(async ({ context }) => {
  // También se ejecuta contra Hosting. Verificar la petición sin sumar visitas de prueba.
  await context.route(/\/totals\/.*\.json/, (route) =>
    route.fulfill({
      status: 204,
      headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'PATCH' },
    }),
  );
});
test('ambas opciones empiezan activas, sin pregunta, y pueden desactivarse desde el pie', async ({
  page,
}) => {
  const requests: string[] = [],
    uploads: string[] = [];
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (u.pathname.startsWith('/totals/') && r.method() === 'PATCH') uploads.push(r.postData()!);
    else if (/identitytoolkit|\/views\/|:9147|\/__\/firebase/.test(u.origin + u.pathname))
      requests.push(u.hostname);
  });
  await page.goto('/?prueba=texto-que-no-debe-enviarse');
  await expect(page.locator('[data-choice],dialog[open],.masthead [data-options]')).toHaveCount(0);
  await expect(page.locator('.footer [data-notice]')).toHaveText(
    'Se envían estadísticas y tu recorrido.',
  );
  await expect.poll(() => uploads.length).toBeGreaterThan(0);
  await expect.poll(() => requests.some((host) => host === '127.0.0.1')).toBe(true);
  expect(uploads[0]).toContain('opens/');
  expect(uploads.join()).not.toMatch(
    /texto-que-no-debe-enviarse|uid|visit|events|consent|started|updated/,
  );
  expect(
    await page.evaluate(() => [...Object.keys(localStorage), ...Object.keys(sessionStorage)]),
  ).toContain('lm.visit.v1');
  await page.locator('.footer [data-options]').click();
  await expect(page.locator('[data-usage]')).toBeChecked();
  await expect(page.locator('[data-share]')).toBeChecked();
  await page.locator('[data-usage]').uncheck();
  await expect(page.locator('[data-share]')).not.toBeChecked();
  await expect(page.locator('[data-share]')).toBeDisabled();
  await page.keyboard.press('Escape');
  const before = uploads.length,
    authRequests = requests.length;
  await page.locator('.tile-body').first().click();
  await page.locator('[data-try]').click();
  await expect(page.locator('.footer [data-notice]')).toContainText('desactivadas');
  await page.locator('.footer [data-options]').click();
  await expect(page.locator('[data-usage]')).not.toBeChecked();
  expect(uploads).toHaveLength(before);
  expect(requests).toHaveLength(authRequests);
  expect(await page.evaluate(() => localStorage.getItem('lm.visit.v1'))).toBeNull();
  expect(await page.evaluate(() => Object.keys(sessionStorage))).toEqual([]);
});
for (const mode of ['GPC', 'DNT', 'rechazo anterior']) {
  test('se respeta la preferencia de privacidad · ' + mode, async ({ page }) => {
    const calls: string[] = [];
    page.on('request', (r) => {
      if (/firebaseio|googleapis\.com|firebasedatabase|:914[78]|\/__\/firebase/.test(r.url()))
        calls.push(new URL(r.url()).hostname);
    });
    await page.addInitScript((mode) => {
      const prior = mode === 'rechazo anterior';
      localStorage.setItem(
        'lm.metrics.v1',
        JSON.stringify({ value: prior ? 'no' : 'yes', at: Date.now() - (prior ? 40 * 86400000 : 0) }),
      );
      if (!prior)
        Object.defineProperty(navigator, mode === 'GPC' ? 'globalPrivacyControl' : 'doNotTrack', {
          value: mode === 'GPC' ? true : '1',
        });
    }, mode);
    await page.goto('/perfil/');
    await expect(page.locator('.footer [data-notice]')).toHaveText('Estadísticas desactivadas.');
    await page.locator('.footer [data-options]').click();
    await expect(page.locator('[data-usage]')).not.toBeChecked();
    if (mode !== 'rechazo anterior') await expect(page.locator('[data-usage]')).toBeDisabled();
    await expect(page.locator('[data-share]')).toBeDisabled();
    expect(await page.evaluate(() => localStorage.getItem('lm.visit.v1'))).toBeNull();
    expect(calls).toEqual([]);
  });
}
test('el lector muestra ambas páginas del PDF, texto adaptable y descarga', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('requestfailed', (request) => {
    const url = new URL(request.url());
    if (url.hostname !== '127.0.0.1' && url.hostname !== 'localhost')
      errors.push(url.hostname + ' ' + request.failure()?.errorText);
  });
  page.on('console', (m) => {
    if (m.type() === 'error' && !m.text().includes('ERR_CONNECTION_REFUSED'))
      errors.push(m.text().split('?')[0].slice(0, 120));
  });
  await page.goto('/perfil/');
  await page.locator('.read-link').click();
  await expect(page.locator('[data-reader-page][data-ready]')).toHaveCount(2, { timeout: 15000 });
  await expect(page.locator('.transcription').first()).toContainText('Mercado Play');
  await expect(page.locator('.transcription').last()).toContainText('Sublime Tech');
  await expect(page.locator('.transcription [data-cv-topic]')).toHaveCount(7);
  await expect(page.locator('.original [data-cv-topic]')).toHaveCount(7);
  expect(
    await page
      .locator('.original [data-cv-topic]')
      .evaluateAll((nodes) => nodes.every((n) => Number.parseFloat((n as HTMLElement).style.top) > 0)),
  ).toBe(true);
  if (await page.locator('.reading').count()) await page.locator('[data-reading]').click();
  await expect(page.locator('canvas').first()).toBeVisible();
  await page.locator('[data-zoom-in]').click();
  await expect(page.locator('[data-fit]')).toContainText('125');
  await page.locator('[data-fit]').click();
  await page.locator('[data-reading]').click();
  await expect(page.locator('.reading .transcription').first()).toBeVisible();
  await expect(page.locator('.reader a[download]')).toHaveAttribute('href', cv.path);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
  ).toBeLessThanOrEqual(1);
  expect(errors).toEqual([]);
});
test('el panel exige identificación, no mide visitas y queda fuera del sitemap', async ({
  page,
  request,
}) => {
  const db: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('/views.json')) db.push('lectura');
  });
  await page.goto('/admin/');
  await expect(page.getByRole('button', { name: 'Continuar con Google' })).toBeEnabled({
    timeout: 15000,
  });
  await expect(page.locator('.dashboard,[data-choice],.visit-row')).toHaveCount(0);
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/);
  const sitemap = await (await request.get('/sitemap-0.xml')).text();
  expect(sitemap).not.toContain('/admin/');
  expect(sitemap).not.toContain('/leer-cv/');
  expect(db).toEqual([]);
  expect(await page.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith('lm.')))).toBe(
    false,
  );
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
  ).toBeLessThanOrEqual(1);
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
});
test('un salto y una repetición conservan la duración real sin inflar la cobertura', () => {
  const row: View = {
    page: 'idoc',
    started: 10000,
    updated: 60000,
    active: 38000,
    events: [
      { k: 'open', t: 0 },
      { k: 'play', t: 100 },
      { k: 'watch', a: 0, b: 10000, c: 10000, t: 101 },
      { k: 'seek', a: 10000, b: 50000, t: 11000 },
      { k: 'watch', a: 50000, b: 65000, c: 7500, t: 11000 },
      { k: 'watch', a: 50000, b: 52000, c: 2000, t: 20000 },
      { k: 'close', t: 22100 },
    ],
    depth: 80,
    sections: {},
    seq: 2,
    device: 'desktop',
    id: 'one',
    uid: 'abc',
    visit: 'vis1',
    source: 'github',
    consent: 1,
    duration: 83000,
  };
  const report = filmStats([row], 83000);
  expect(report.watches).toHaveLength(1);
  expect(report.watches[0]).toMatchObject({
    distinct: 25000,
    total: 19500,
    exit: 52000,
    dropped: true,
    complete: false,
  });
  expect(report.retention[3]).toBe(1);
  expect(report.retention[37]).toBe(0);
  expect(report.retention[51]).toBe(1);
  expect(report.drops[51]).toBe(1);
  expect(filmMoment([row], 37)).toBeUndefined();
  expect(filmMoment([row], 51)).toBe(21500);
  expect(filmMoment([row], 51, true)).toBe(31999);
  expect(
    combinedDuration([
      [10, 25],
      [1, 5],
      [4, 12],
    ]),
  ).toBe(24);
  const sessions = visitsOf([
    row,
    { ...row, id: 'two', page: 'home' },
    { ...row, uid: 'another', id: 'three' },
  ]);
  expect(sessions).toHaveLength(2);
  const joined = mergeParts([
    { ...row, events: [...row.events, { t: 22300, k: 'checkpoint' }] },
    {
      ...row,
      id: 'two',
      started: row.started + 22300,
      active: 3100,
      events: [
        { k: 'open', a: 1, t: 0 },
        { k: 'click', t: 3100, i: 'try' },
      ],
    },
  ]);
  expect(joined).toHaveLength(1);
  expect(joined[0].events.at(-1)).toEqual({ k: 'click', i: 'try', t: 25400 });
  expect(joined[0].active).toBe(41100);
});
