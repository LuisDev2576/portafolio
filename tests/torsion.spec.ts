import { expect, test } from '@playwright/test';
import {
  frame,
  halfDepth,
  halfLength,
  halfWidth,
  plates,
  revolution,
  zoom,
} from '../src/scripts/torsion/model';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'globalPrivacyControl', { value: true }),
  );
});

test('la torsión conserva su paso y deja margen durante toda la vuelta', async ({ page }) => {
  await page.goto('/');
  const stage = await page.locator('.sculpture').boundingBox();
  const aspect = stage!.width / stage!.height;
  const steps = 1080;
  const angle = (2 * Math.PI) / steps;
  let previous = frame(0);
  let maxError = 0;
  let maxSpeedChange = 0;
  let maxExtent = 0;
  let velocity = {
    x: previous.x - frame(revolution - revolution / steps).x,
    y: previous.y - frame(revolution - revolution / steps).y,
  };
  for (let step = 1; step <= steps; step++) {
    const f = frame((revolution * step) / steps);
    const delta = Math.atan2(
      previous.cos * f.sin - previous.sin * f.cos,
      previous.cos * f.cos + previous.sin * f.sin,
    );
    maxError = Math.max(maxError, Math.abs(delta - angle));
    const speed = { x: f.x - previous.x, y: f.y - previous.y };
    maxSpeedChange = Math.max(maxSpeedChange, Math.hypot(speed.x - velocity.x, speed.y - velocity.y));
    velocity = speed;
    for (const p of plates) {
      for (let axis = 0; axis < 2; axis++) {
        const center = p.center[axis] + (axis === 0 ? f.x : f.y);
        const extent =
          Math.abs(center) +
          halfLength * Math.abs(f.cos * p.long[axis] + f.sin * p.short[axis]) +
          halfWidth * Math.abs(f.cos * p.short[axis] - f.sin * p.long[axis]) +
          halfDepth * Math.abs(p.normal[axis]);
        maxExtent = Math.max(maxExtent, extent * zoom * (axis === 0 ? 1 : aspect));
      }
    }
    previous = f;
  }
  expect(previous).toEqual(frame(0));
  expect(maxError).toBeLessThan(1e-10);
  expect(maxSpeedChange).toBeLessThan(0.00001);
  expect(maxExtent).toBeLessThan(0.47);
});

test('la figura se mueve sola, se pausa y reanuda desde el teclado o al tocarla', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const canvas = page.locator('.sculpture canvas');
  const toggle = page.locator('.sculpture button');
  await expect(canvas).toBeVisible();
  await expect(toggle).toHaveAccessibleName('Pausar animación');
  // Comparamos las láminas sin incluir la transición del icono de la esquina.
  const { x, y, width, height } = (await canvas.boundingBox())!;
  const capture = () =>
    page.screenshot({
      clip: {
        x: x + width * 0.1,
        y: y + height * 0.1,
        width: width * 0.8,
        height: height * 0.7,
      },
    });
  const moving = await capture();
  await expect.poll(async () => (await capture()).equals(moving)).toBe(false);
  await toggle.press('Space');
  await expect(toggle).toHaveAccessibleName('Reanudar animación');
  // Esperar a que se pinte el último fotograma enviado a la GPU antes de la pausa.
  await page.evaluate(
    () => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
  );
  const paused = await capture();
  await page.mouse.move(0, 0);
  expect((await capture()).equals(paused)).toBe(true);
  if (test.info().project.use.hasTouch) await toggle.tap();
  else await toggle.click();
  await expect(toggle).toHaveAccessibleName('Pausar animación');
  await expect.poll(async () => (await capture()).equals(paused)).toBe(false);
});

test('movimiento reducido y animación sin WebGL', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value(this: HTMLCanvasElement, name: string, ...args: unknown[]) {
        return name.startsWith('webgl') ? null : Reflect.apply(original, this, [name, ...args]);
      },
    });
  });
  await page.goto('/');
  const toggle = page.locator('.sculpture button');
  await expect(toggle).toHaveAccessibleName('Reanudar animación');
  await expect(page.locator('.sculpture img')).toBeVisible();
  await expect(page.locator('.sculpture canvas')).toHaveCount(0);
  await toggle.press('Enter');
  const canvas = page.locator('.sculpture canvas');
  await expect(canvas).toBeVisible();
  const picture = () => canvas.evaluate((c) => (c as HTMLCanvasElement).toDataURL().slice(-6500));
  const before = await picture();
  await expect.poll(picture).not.toBe(before);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(toggle).toHaveAccessibleName('Reanudar animación');
});
