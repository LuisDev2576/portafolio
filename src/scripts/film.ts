export function mountFilm(root: HTMLElement) {
  const trailer = root.querySelector<HTMLElement>('[data-trailer]')!;
  const clip = trailer.querySelector<HTMLVideoElement>('[data-clip]')!;
  const toggle = trailer.querySelector<HTMLButtonElement>('[data-toggle-clip]')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  let paused = reduced.matches || !!connection?.saveData;
  let visible = false;

  // El avance no descarga datos hasta ser visible. No reactivar una pausa manual
  // cuando el visitante vuelve a la tarjeta o cambia de pestaña.
  function sync() {
    toggle.toggleAttribute('data-paused', paused);
    const label = (paused ? 'Reproducir' : 'Pausar') + ' vista previa de ' + toggle.dataset.toggleClip;
    toggle.setAttribute('aria-label', label);
    toggle.title = label;
    if (paused || !visible || document.hidden || trailer.hidden) {
      clip.pause();
      return;
    }
    if (!clip.src) clip.src = clip.dataset.clip!;
    clip.muted = true;
    clip.play().catch((error) => {
      if (error.name === 'AbortError') return;
      // Algunos navegadores bloquean el inicio automático incluso sin audio.
      if (clip.error) toggle.hidden = true;
      paused = true;
      sync();
    });
  }

  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    paused = !paused;
    sync();
  });
  reduced.addEventListener('change', () => {
    paused = reduced.matches || !!connection?.saveData;
    sync();
  });
  document.addEventListener('visibilitychange', sync);
  // Pausar también cuando solo asoma un borde del avance.
  const threshold = 0.15;
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.intersectionRatio >= threshold;
      sync();
    },
    { threshold },
  ).observe(root);
  sync();

  const player = root.querySelector<HTMLElement>('[data-player]');
  if (!player) return;
  const video = player.querySelector('video')!;
  const watch = trailer.querySelector<HTMLAnchorElement>('[data-play]')!;
  const close = player.querySelector<HTMLButtonElement>('[data-close-film]')!;

  const dismiss = () => {
    video.pause();
    player.hidden = true;
    trailer.hidden = false;
    sync();
    watch.focus({ preventScroll: true });
  };

  // Dejar libre la imagen cuando se ocultan los controles.
  let idle: number | undefined;
  const revealClose = () => {
    clearTimeout(idle);
    close.removeAttribute('data-idle');
    if (!video.paused) idle = window.setTimeout(() => close.setAttribute('data-idle', ''), 2300);
  };
  video.addEventListener('playing', revealClose);
  video.addEventListener('pause', revealClose);
  player.addEventListener('pointermove', revealClose);
  player.addEventListener('pointerdown', revealClose);
  player.addEventListener('keydown', revealClose);
  video.addEventListener('error', dismiss);

  watch.setAttribute('role', 'button');
  watch.addEventListener('keydown', (event) => {
    if (event.key === ' ') {
      event.preventDefault();
      watch.click();
    }
  });
  watch.addEventListener('click', (event) => {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      video.error
    )
      return;
    event.preventDefault();
    trailer.hidden = true;
    sync();
    player.hidden = false;
    // Cargar el original con audio únicamente al pulsar «Ver video».
    if (!video.src) video.src = watch.href;
    video.play().catch(() => {
      // Si el dispositivo exige un segundo toque, quedan disponibles los controles nativos.
      if (!player.hidden) revealClose();
    });
    video.focus({ preventScroll: true });
    const rect = root.getBoundingClientRect();
    if (rect.top < 0 || rect.bottom > innerHeight) {
      root.scrollIntoView({ block: 'center', behavior: reduced.matches ? 'instant' : 'smooth' });
    }
  });
  close.addEventListener('click', dismiss);
  player.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !document.fullscreenElement) dismiss();
  });
}
