import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import type { View } from '../src/analytics/model';

const owner = 'propietario@example.test';
const endpoint = (branch: string) =>
  'http://127.0.0.1:9148/' + branch + '.json?ns=demo-portafolio-default-rtdb';
const admin = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' };
async function seed(branch: string, body: unknown) {
  const res = await fetch(endpoint(branch), {
    method: 'PUT',
    headers: admin,
    body: JSON.stringify(body),
  });
  expect(res.ok).toBeTruthy();
}
async function read() {
  const res = await fetch(endpoint('views'), { headers: admin });
  expect(res.ok).toBeTruthy();
  return Object.entries((await res.json()) || {}).map(([id, row]) => ({ ...(row as View), id }));
}
async function share(page: Page) {
  await page.locator('.footer [data-options]').click();
  await page.locator('[data-share]').check();
  await expect(page.locator('[data-preference]')).toContainText('recorridos activados');
  await page.locator('[data-dismiss]').click();
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
}
async function login(page: Page, email = owner) {
  await page.goto('/admin/');
  const [auth] = await Promise.all([
    page.waitForEvent('popup'),
    page.getByRole('button', { name: 'Continuar con Google' }).click(),
  ]);
  await auth.getByText('Add new account').waitFor();
  expect(new URL(auth.url()).origin).toBe('http://127.0.0.1:9147');
  // El emulador inserta primero el botón y después carga las cuentas y los manejadores.
  await auth.waitForLoadState('networkidle');
  const account = auth.getByText(email, { exact: true });
  if (await account.count()) await account.first().click();
  else {
    await auth.getByText('Add new account').click();
    await auth.locator('#email-input').fill(email);
    await auth.getByRole('button', { name: 'Sign in with Google.com' }).click();
  }
}
async function accessible(page: Page) {
  const report = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect
    .soft(report.violations.map((v) => [v.id, ...v.nodes.slice(0, 2).map((n) => n.target)]))
    .toEqual([]);
}
test.beforeEach(async () => {
  await seed('access/owner', owner);
  await seed('views', null);
  await seed('totals', null);
});
test('solo se permite la escritura de la visita propia con campos conocidos', async () => {
  const visitor = async () => {
    const response = await fetch(
      'http://127.0.0.1:9147/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-local-only',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ returnSecureToken: true }),
      },
    );
    expect(response.ok).toBeTruthy();
    return (await response.json()) as { localId: string; idToken: string };
  };
  const a = await visitor(),
    b = await visitor();
  const id = '7'.repeat(32),
    path = endpoint('views/' + id);
  const row = {
    visit: '2'.repeat(32),
    uid: a.localId,
    page: 'home',
    device: 'mobile',
    source: 'direct',
    depth: 31,
    active: 100,
    consent: 1,
    seq: 1,
    started: Date.now(),
    updated: { '.sv': 'timestamp' },
    duration: 0,
    events: [{ k: 'open', t: 0 }],
  };
  const write = (idToken: string, fields: unknown) =>
    fetch(path + (idToken ? '&auth=' + idToken : ''), { method: 'PUT', body: JSON.stringify(fields) });
  const modify = (fields: object) => write(a.idToken, { ...row, ...fields });
  expect((await write('', row)).ok).toBe(false);
  expect((await write(b.idToken, row)).ok).toBe(false);
  expect((await modify({ depth: 120 })).ok).toBe(false);
  expect((await modify({ events: [{ t: 0, k: 'open', text: 'campo no permitido' }] })).ok).toBe(false);
  expect((await modify({ referrer: 'dirección completa' })).ok).toBe(false);
  expect((await modify({ consent: 0 })).ok).toBe(false);
  expect((await modify({ sections: 'texto sin estructura' })).ok).toBe(false);
  expect((await modify({})).ok).toBe(true);
  expect((await modify({})).ok).toBe(true);
  expect((await modify({ seq: 2, active: 150, depth: 52 })).ok).toBe(true);
  expect((await modify({ seq: 1 })).ok).toBe(false);
  for (const url of [endpoint(''), endpoint('access/owner'), endpoint('views'), path]) {
    for (const session of ['', a.idToken, b.idToken])
      expect((await fetch(url + (session ? '&auth=' + session : ''))).ok).toBe(false);
  }
  expect((await write(b.idToken, null)).ok).toBe(false);
  expect((await write(a.idToken, null)).ok).toBe(true);
  expect((await write(a.idToken, null)).ok).toBe(true);
});
test('la cuenta equivocada sigue fuera incluso después de iniciar sesión en Google', async ({
  page,
}) => {
  await login(page, 'lector@example.test');
  await expect(page.getByRole('alert')).toContainText('no tiene acceso');
  await expect(page.locator('.dashboard')).toHaveCount(0);
});
test('el recorrido real pasa de Inicio a iDOC, registra un salto y una descarga y se puede retirar', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(new URL(r.url()).pathname + ' ' + r.status());
  });
  await page.goto('/?prueba=valor-no-permitido#prueba');
  await share(page);
  await expect.poll(async () => (await read()).length).toBe(1);
  await page.locator('.tile-body[href="/proyectos/idoc/"]').click();
  const film = page.locator('[data-player] video');
  await page.locator('[data-play]').click();
  await expect
    .poll(() => film.evaluate((el: HTMLVideoElement) => el.currentTime))
    .toBeGreaterThan(1.45);
  await film.evaluate((el: HTMLVideoElement) => {
    el.currentTime = 40;
  });
  await expect
    .poll(() => film.evaluate((el: HTMLVideoElement) => el.currentTime))
    .toBeGreaterThan(41.3);
  await film.evaluate((el: HTMLVideoElement) => el.pause());
  await page.locator('[data-close-film]').click();
  await page.locator('[data-try]').click();
  await page.locator('[data-location-label]').first().click();
  await page.waitForTimeout(1700);
  await page.locator('.masthead [href="/perfil/"]').click();
  await Promise.all([page.waitForEvent('download'), page.locator('.profile [download]').click()]);
  await page.locator('.read-link').click();
  await expect(page.locator('[data-reader-page][data-ready]')).toHaveCount(2);
  await page.waitForTimeout(1650);
  await page.locator('.original [data-cv-topic="cv-skills"]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(1600);
  await page.locator('[data-reader-page]').last().scrollIntoViewIfNeeded();
  await page.waitForTimeout(1800);
  await page.locator('.back').click();
  await expect.poll(async () => (await read()).length).toBe(5);
  const views = (await read()).sort((a, b) => a.started - b.started);
  expect(new Set(views.map((v) => v.uid)).size).toBe(1);
  expect(new Set(views.map((v) => v.visit)).size).toBe(1);
  expect(views.map((v) => v.page)).toEqual(['home', 'idoc', 'profile', 'cv', 'profile']);
  expect(views[0].events.some((e) => e.i === 'card-idoc')).toBe(true);
  expect(JSON.stringify(views)).not.toContain('valor-no-permitido');
  expect(views[1].active).toBeGreaterThan(2500);
  expect(views[1].events.map((e) => e.k)).toEqual(
    expect.arrayContaining(['play', 'watch', 'seek', 'pause', 'close']),
  );
  expect(
    views[1].events.filter((e) => e.k === 'watch').every((e) => e.b! < 15000 || e.a! > 37000),
  ).toBe(true);
  expect(views[1].events.some((e) => e.i === 'try')).toBe(true);
  expect(views[1].sections.demo).toBeGreaterThanOrEqual(1000);
  expect(views[2].events.some((e) => e.i === 'cv-profile')).toBe(true);
  expect(views[3].sections['reader-1']).toBeGreaterThanOrEqual(1000);
  expect(views[3].sections['reader-2']).toBeGreaterThanOrEqual(1000);
  expect(views[3].sections['cv-skills']).toBeGreaterThanOrEqual(1000);
  expect(views[3].sections['cv-overview']).toBeGreaterThanOrEqual(1000);
  expect(JSON.stringify(views)).not.toContain('Luis Daniel Martínez');
  expect(JSON.stringify(views)).not.toContain('Sublime Tech');
  await page.locator('.footer [data-options]').click();
  page.once('dialog', (d) => d.accept());
  await page.locator('[data-forget]').click();
  await expect(page.locator('[data-feedback]')).toContainText('se han eliminado');
  await expect.poll(async () => (await read()).length).toBe(0);
  await page.goto('/proyectos/');
  await page.waitForTimeout(500);
  expect(await read()).toHaveLength(0);
  expect(errors).toEqual([]);
});
test('al volver tras media hora se conserva el navegador y se abre otra sesión sin contar la pausa', async ({
  page,
}) => {
  await page.clock.install({ time: new Date(Date.now() - 32 * 60000) });
  await page.goto('/perfil/');
  await share(page);
  await expect.poll(async () => (await read()).length).toBe(1);
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
  await page.waitForTimeout(520);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForTimeout(520);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect.poll(async () => (await read())[0]?.events.at(-1)?.k).toBe('hide');
  const before = (await read())[0];
  expect(before.depth).toBe(100);
  expect(before.events.some((e) => e.k === 'depth' && e.b === 100 && e.a! < e.b)).toBe(true);
  await page.clock.fastForward(31 * 60000);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect.poll(async () => (await read()).length).toBe(2);
  const visits = (await read()).sort((a, b) => a.started - b.started);
  expect(visits[0].uid).toBe(visits[1].uid);
  expect(visits[0].visit).not.toBe(visits[1].visit);
  expect(visits[0].active).toBe(before.active);
  expect(visits[1].active).toBeLessThan(60000);
});
test('la cuenta propietaria accede al panel y el ejemplo es local, navegable, reproducible y exportable', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  const old = {
    uid: 'previous',
    started: Date.now() - 33 * 86400000,
    updated: Date.now() - 32 * 86400000,
  };
  await seed('views/' + 'a'.repeat(32), old);
  await login(page);
  await expect(page.locator('.onboarding')).toBeVisible();
  await expect.poll(async () => (await read()).length).toBe(0);
  await page.getByText('Explorar ejemplo').first().click();
  await expect(page.locator('.test-banner')).toContainText('ejemplo');
  await accessible(page);
  for (const label of ['Proyectos', 'Interacción', 'Videos', 'Recorridos']) {
    await page.locator('.dash-nav').getByText(label, { exact: true }).click();
    await accessible(page);
    if (label === 'Proyectos') {
      await expect(page.locator('.pt-row')).toHaveCount(5);
      await page.locator('.pt-row').filter({ hasText: 'iDOC' }).click();
      await expect(page.getByRole('combobox', { name: 'Página', exact: true })).toHaveValue('idoc');
    }
    if (label === 'Videos') {
      await page.locator('.film-tabs button').filter({ hasText: 'iDOC' }).click();
      await page.locator('.histogram button').nth(23).click();
      await page.locator('.moment .primary').click();
      await expect
        .poll(() => page.locator('.moment video').evaluate((v: HTMLVideoElement) => v.currentTime))
        .toBeGreaterThanOrEqual(23);
      await page.locator('.moment video').evaluate((v: HTMLVideoElement) => v.pause());
      await page.getByRole('button', { name: /Vieron 0:23/ }).click();
      await page.locator('.segments').first().click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await expect(page.locator('.jump-pages')).toContainText('Inicio');
      await expect(page.locator('.jump-pages [aria-current=page]')).toContainText('iDOC');
      await expect(page.locator('.film-meter')).toContainText('0:23');
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toHaveCount(0);
      const dropped = page.getByRole('button', { name: /· [1-9][0-9]* salidas/ }).first();
      await dropped.click();
      const time = (await dropped.getAttribute('aria-label'))!.split(' ')[0];
      await page.getByRole('button', { name: /Salieron en/ }).click();
      await page.locator('.segments').first().click();
      await expect(page.locator('.film-meter')).toContainText(time);
      await page.getByRole('button', { name: 'Cerrar recorrido' }).click();
      await expect(page.getByRole('dialog')).toHaveCount(0);
    }
    if (label === 'Interacción') {
      await page.getByRole('button', { name: 'Escritorio', exact: true }).click();
      await expect
        .poll(() =>
          page.locator('.reference img').evaluate((img: HTMLImageElement) => img.naturalWidth),
        )
        .toBeGreaterThan(0);
    }
    for (const width of [320, 390, 768, 1024, 1366]) {
      await page.setViewportSize({ width, height: 844 });
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth))
        .toBeLessThanOrEqual(1);
    }
  }
  await page.getByLabel('Acción', { exact: true }).selectOption('cv');
  const [exported] = await Promise.all([
    page.waitForEvent('download'),
    page.getByText('Exportar CSV').click(),
  ]);
  const csv = readFileSync(await exported.path(), 'utf-8');
  expect(csv).toContain('Navegador');
  expect(csv).not.toContain('demo-');
  await page.locator('.visit-row').first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  const [saved] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('[aria-label="Exportar recorrido JSON"]').click(),
  ]);
  const log = JSON.parse(readFileSync(await saved.path(), 'utf8'));
  expect(log.pasos.length).toBeGreaterThan(2);
  expect(log).not.toHaveProperty('uid');
  expect(saved.suggestedFilename()).toContain('ejemplo-recorrido');
  await accessible(page);
  await page.getByRole('button', { name: 'Paso siguiente' }).click();
  await expect(page.locator('.rail button').nth(1)).toHaveAttribute('aria-current', 'step');
  await page.getByRole('button', { name: 'Reproducir recorrido' }).click();
  await expect
    .poll(() => page.locator('.playbar input[type=range]').inputValue().then(Number))
    .toBeGreaterThan(1300);
  await page.getByRole('button', { name: 'Pausar recorrido' }).click();
  await page.keyboard.press('Escape');
  await page.getByText('Volver a datos reales').click();
  await expect(page.locator('.onboarding')).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page.getByText('Continuar con Google')).toBeVisible();
  expect(await read()).toHaveLength(0);
  expect(errors).toEqual([]);
});

test('cada demo identifica sus propios controles y el panel puede abrir la sesión registrada', async ({
  page,
  browser,
}) => {
  const cases = [
    ['aurea-studio', '[data-source]', 'finish-2'],
    ['casa-sonada', '[data-rotation]', 'rotate-2'],
    ['idoc', '[data-location-label]', 'box-2'],
    ['funnycat', '[data-fabric]', 'fabric-2'],
    ['dia-a-dia', '[data-habit]', 'habit-2'],
  ];
  await page.goto('/proyectos/');
  await share(page);
  await expect.poll(async () => (await read()).length).toBe(1);
  for (const [id, control, action] of cases) {
    await page.goto('/proyectos/' + id + '/');
    await expect.poll(async () => (await read()).some((v) => v.page === id)).toBe(true);
    await page.locator('[data-try]').click();
    await page.locator(control).nth(1).click();
    await expect
      .poll(async () => (await read()).find((v) => v.page === id)?.events.map((e) => e.i))
      .toContain(action);
  }
  const profile = await browser.newPage({ baseURL: 'http://127.0.0.1:4329' });
  try {
    await login(profile);
    await profile.getByRole('button', { name: 'Recorridos compartidos', exact: true }).click();
    await expect(profile.locator('.visit-row')).toHaveCount(1);
    await profile.locator('.visit-row').click();
    await expect(profile.locator('.jump-pages button')).toHaveCount(6);
    await expect(profile.locator('.rail')).toContainText('Tela · Borgoña');
    await expect(profile.locator('.rail')).toContainText('Hábito · Caminar');
  } finally {
    await profile.close();
  }
});

const dayKey = () => Math.floor((Date.now() - 18000000) / 86400000);
const totalsKey = () => 'totals/d' + dayKey();
async function counters(p: string) {
  const r = await fetch(endpoint(totalsKey() + '/' + p), { headers: admin });
  expect(r.ok).toBeTruthy();
  const data = ((await r.json()) ?? {}) as Record<string, Record<string, number>>;
  return Object.fromEntries(
    Object.entries(data).map(([k, val]) => [k, Object.values(val).reduce((a, b) => a + b, 0)]),
  );
}

test('un aporte solo admite contadores conocidos de hoy, de una sola escritura y sin lectura pública', async () => {
  const key = totalsKey() + '/home',
    id = '3'.repeat(32);
  const put = (location: string, body: unknown) =>
    fetch(endpoint(location), { method: 'PUT', body: JSON.stringify(body) });
  const first = key + '/opens/' + id;
  expect((await put(first, 1)).ok).toBe(true);
  for (const url of ['totals', totalsKey(), key, key + '/opens', first]) {
    expect((await fetch(endpoint(url))).ok).toBe(false);
  }
  for (const body of [1, null, 2, { '.sv': { increment: 1 } }])
    expect((await put(first, body)).ok).toBe(false);
  for (const [name, body] of [
    ['opens/sum', 3],
    ['opens/' + '4'.repeat(32), 0],
    ['active/' + id, 31],
    ['clicks/' + id, 21],
    ['pdf/' + id, '1'],
    ['opens/user', 1],
    ['name/' + id, 1],
    ['ip/' + id, 1],
    ['uid/' + id, 1],
    ['watched/' + id, 0.7],
    ['active/' + id, { t: 1 }],
    ['plays/' + id, { '.value': 1, '.priority': 'no' }],
  ] as const)
    expect((await put(key + '/' + name, body)).ok, name).toBe(false);
  expect((await put('totals/d' + (dayKey() - 1) + '/home/opens/' + id, 1)).ok).toBe(false);
  expect((await put(totalsKey() + '/admin/opens/' + id, 1)).ok).toBe(false);
  expect((await counters('home')).opens).toBe(1);
});
test('sin ajustes previos solo se suman métricas de uso y un salto del video no cuenta como reproducción', async ({
  page,
  context,
}) => {
  const identities: string[] = [],
    ids = new Set<string>(),
    problems: string[] = [];
  let sent = 0;
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (/\/views\/|:9147|\/__\/firebase/.test(r.url())) identities.push(url.pathname);
    if (!url.pathname.includes('/totals/')) return;
    sent++;
    if (
      r.method() !== 'PATCH' ||
      url.searchParams.has('auth') ||
      r.headers().referer ||
      r.headers().cookie
    )
      problems.push('Cabecera o identidad');
    for (const [key, value] of Object.entries(r.postDataJSON())) {
      const [name, id] = key.split('/');
      if (
        !/^[a-z0-9-]+$/.test(name) ||
        !/^[a-f0-9]{32}$/.test(id) ||
        ids.has(id) ||
        !Number.isSafeInteger(value)
      )
        problems.push('Clave o valor incorrecto');
      ids.add(id);
    }
  });
  page.on('response', (r) => {
    if (r.status() >= 400) problems.push(String(r.status()));
  });
  await page.goto('/proyectos/idoc/?utm_source=valor-privado#consulta');
  await expect.poll(async () => (await counters('idoc')).opens).toBe(1);
  await expect(page.locator('dialog[open],[data-choice]')).toHaveCount(0);
  await page.locator('[data-play]').click();
  const video = page.locator('[data-player] video');
  await expect
    .poll(() => video.evaluate((el: HTMLVideoElement) => el.currentTime))
    .toBeGreaterThan(1.1);
  await video.evaluate((el: HTMLVideoElement) => {
    el.currentTime = 40;
  });
  await expect
    .poll(() => video.evaluate((el: HTMLVideoElement) => el.currentTime))
    .toBeGreaterThan(41.2);
  await video.evaluate((el: HTMLVideoElement) => el.pause());
  await page.locator('[data-close-film]').click();
  await page.locator('[data-try]').click();
  await page.waitForTimeout(1700);
  await page.locator('[data-location-label]').first().click();
  await expect.poll(async () => (await counters('idoc'))['seen-demo']).toBe(1);
  const values = await counters('idoc');
  expect(values).toMatchObject({
    opens: 1,
    plays: 1,
    demo: 1,
    'video-0': 1,
    'video-4': 1,
    'device-desktop': 1,
  });
  expect(values['video-2']).toBeUndefined();
  expect(values.watched).toBeGreaterThanOrEqual(2);
  expect(values.watched).toBeLessThan(14);
  expect(values.clicks).toBeGreaterThanOrEqual(4);
  expect(values.active).toBeGreaterThanOrEqual(3);
  expect(identities).toEqual([]);
  expect(problems).toEqual([]);
  expect(await read()).toHaveLength(0);
  expect(
    await page.evaluate(() => [...Object.keys(localStorage), ...Object.keys(sessionStorage)]),
  ).toEqual([]);
  await page.locator('[data-options]').click();
  await accessible(page);
  await page.locator('[data-usage]').uncheck();
  const n = sent;
  await page.keyboard.press('Escape');
  const other = await context.newPage();
  await other.goto('/perfil/');
  await expect(other.locator('[data-notice]')).toContainText('desactivadas');
  await page.reload();
  await page.waitForTimeout(500);
  expect(sent).toBe(n);
  expect(await counters('profile')).toEqual({});
  expect(await read()).toHaveLength(0);
});
test('el informe general consolida una sola vez, limpia los días vencidos y separa los recorridos', async ({
  page,
}) => {
  const slots = Object.fromEntries(
    Array.from({ length: 10 }, (_, i) => [i.toString(16).padStart(32, '0'), 1]),
  );
  const expired = 'totals/d' + (dayKey() - 33);
  await seed(expired + '/profile/opens', { sum: 20 });
  await seed(totalsKey() + '/idoc', {
    opens: slots,
    plays: slots,
    'seen-film': slots,
    'video-3': slots,
    active: { sum: 150 },
  });
  await login(page);
  await expect(page.locator('.stats .stat').first().locator('strong')).toHaveText('10');
  await expect
    .poll(async () => await (await fetch(endpoint(expired), { headers: admin })).json())
    .toBeNull();
  await expect
    .poll(
      async () => await (await fetch(endpoint(totalsKey() + '/idoc/opens'), { headers: admin })).json(),
    )
    .toEqual({ sum: 10 });
  await page.locator('.pt-row').filter({ hasText: 'iDOC' }).click();
  await expect(page.locator('.count-film')).toContainText('10 aperturas con reproducción');
  await accessible(page);
  await page.getByRole('button', { name: 'Actualizar datos' }).click();
  await expect(page.getByRole('button', { name: 'Actualizar datos' })).toBeEnabled();
  expect((await counters('idoc')).opens).toBe(10);
  await page.getByLabel('Período').selectOption('30');
  await expect(page.locator('.day-chart button')).toHaveCount(30);
  for (const width of [320, 390, 768, 1024, 1366]) {
    await page.setViewportSize({ width, height: 844 });
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth))
      .toBeLessThanOrEqual(1);
  }
  await page.getByRole('button', { name: 'Recorridos compartidos', exact: true }).click();
  await expect(page.locator('.onboarding')).toContainText('no hay recorridos compartidos');
  await expect(page.locator('.visit-row')).toHaveCount(0);
});
