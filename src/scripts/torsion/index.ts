import { frame, revolution, type Frame } from './model';
import { webgl } from './webgl';
import { canvas2d } from './canvas';

export function start(stage: HTMLElement) {
  const poster = stage.querySelector('img')!;
  const toggle = stage.querySelector('button')!;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reduced.matches;
  let visible = false;
  let elapsed = 0;
  let previous: number | undefined;
  let request = 0;
  let canvas: HTMLCanvasElement;
  let draw: ((pose: Frame) => void) | null = null;

  function resize() {
    if (!draw) return;
    const bounds = stage.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    // Sobremuestreo para mantener nítidos los cantos al girar.
    const width = Math.min(1200, Math.round(bounds.width * Math.max(2, devicePixelRatio)));
    const height = Math.round((width * bounds.height) / bounds.width);
    if (canvas.width === width && canvas.height === height) return;
    canvas.width = width;
    canvas.height = height;
    draw(frame(elapsed));
  }

  function mount(useGpu: boolean) {
    canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    draw = useGpu ? webgl(canvas) : canvas2d(canvas);
    if (!draw) {
      if (useGpu) mount(false);
      else toggle.hidden = true;
      return;
    }
    if (useGpu) {
      canvas.addEventListener(
        'webglcontextlost',
        () => {
          canvas.remove();
          poster.hidden = false;
          mount(false);
          sync();
        },
        { once: true },
      );
    }
    resize();
    toggle.before(canvas);
    poster.hidden = true;
  }

  function tick(now: number) {
    // Un fotograma tardío nunca obliga a recuperar de golpe el tiempo perdido.
    if (previous !== undefined) elapsed = (elapsed + Math.min(now - previous, 34)) % revolution;
    previous = now;
    draw!(frame(elapsed));
    request = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(request);
    previous = undefined;
    toggle.toggleAttribute('data-paused', paused);
    toggle.setAttribute('aria-label', paused ? 'Reanudar animación' : 'Pausar animación');
    if (paused || document.hidden || !visible) return;
    if (!draw) mount(true);
    if (draw) request = requestAnimationFrame(tick);
  }

  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    paused = !paused;
    sync();
  });
  reduced.addEventListener('change', () => {
    paused = reduced.matches;
    sync();
  });
  document.addEventListener('visibilitychange', sync);
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(stage);
  sync();
}
