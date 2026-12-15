import { mountDemo } from './demos';

type Mode = 'gallery' | 'video' | 'demo';

function isModified(event: MouseEvent) {
  return event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
}

export function mountProject(root: HTMLElement) {
  const get = <T extends HTMLElement = HTMLElement>(selector: string) =>
    root.querySelector<T>(selector)!;
  const viewer = get('.viewer');
  const photo = get('[data-photo]');
  const picture = get<HTMLImageElement>('.screen img');
  const film = root.querySelector<HTMLElement>('[data-film]');
  const video = film?.querySelector('video');
  const demo = get('[data-demo]');
  const play = root.querySelector<HTMLAnchorElement>('[data-play]');
  const interact = get<HTMLButtonElement>('[data-try]');
  const expand = get<HTMLAnchorElement>('.expand');
  const dialog = get<HTMLDialogElement>('dialog');
  const announcement = get('[data-announcement]');
  const note = get('[data-note]');
  const slides = [...root.querySelectorAll<HTMLAnchorElement>('[data-slide]')];
  const systems = root.querySelector<HTMLElement>('.systems');
  const normal = get('.normal-view');
  const zoom = get('.zoom-view');
  const magnify = get<HTMLButtonElement>('[data-magnify]');
  const screen = get('.screen');
  let mode: Mode = 'gallery';
  let current = 0;
  let demoReady = false;
  let network = 0;

  function magnifyPhoto(enabled: boolean) {
    screen.classList.toggle('magnified', enabled);
    magnify.setAttribute('aria-pressed', String(enabled));
    magnify.setAttribute('aria-label', enabled ? 'Ajustar imagen' : 'Acercar imagen');
    if (enabled) {
      screen.tabIndex = 0;
      screen.setAttribute('role', 'region');
      screen.setAttribute('aria-label', 'Imagen ampliada. Desplázate para explorar los detalles.');
      screen.scrollLeft = (screen.scrollWidth - screen.clientWidth) / 2;
      screen.scrollTop = (screen.scrollHeight - screen.clientHeight) / 2;
      screen.focus({ preventScroll: true });
    } else {
      screen.removeAttribute('tabindex');
      screen.removeAttribute('role');
      screen.removeAttribute('aria-label');
    }
  }

  function show(next: Mode) {
    magnifyPhoto(false);
    magnify.hidden = next !== 'gallery';
    mode = next;
    viewer.dataset.mode = next;
    const slide = slides[current];
    photo.hidden = mode !== 'gallery';
    demo.hidden = mode !== 'demo';
    if (film) film.hidden = mode !== 'video';
    if (systems) systems.hidden = photo.hidden || slide.dataset.name !== 'sistemas';
    expand.hidden = mode === 'video';
    expand.setAttribute('aria-label', demo.hidden ? 'Ampliar imagen' : 'Ampliar demo');
    play?.setAttribute('aria-pressed', String(mode === 'video'));
    interact.setAttribute('aria-pressed', String(!demo.hidden));
    note.textContent =
      mode === 'demo'
        ? note.dataset.interactive!
        : mode === 'video'
          ? note.dataset.main!
          : slide.dataset.description!;
    for (const item of slides) {
      if (!photo.hidden && item === slide) item.setAttribute('aria-current', 'true');
      else item.removeAttribute('aria-current');
    }

    if (mode !== 'video') video?.pause();
    if (mode === 'video' && film && video) {
      announcement.textContent = 'Video del proyecto';
      video.play().catch(() => {
        if (!film.hidden)
          announcement.textContent = 'Usa los controles del reproductor para iniciar el video.';
      });
    } else if (mode === 'demo') {
      announcement.textContent = 'Demo interactiva';
      if (!demoReady) {
        demoReady = true;
        void mountDemo(demo);
      }
    } else {
      announcement.textContent = slide.dataset.alt!;
    }
  }

  function select(index: number) {
    current = (index + slides.length) % slides.length;
    const slide = slides[current];
    picture.src = expand.href = slide.href;
    picture.alt = slide.dataset.alt!;
    photo.dataset.image = slide.dataset.name;
    network = 0;
    if (systems) get('[data-network]').textContent = 'Agua · 1 de 6';
    show('gallery');
  }

  slides.forEach((slide, i) =>
    slide.addEventListener('click', (event) => {
      if (isModified(event)) return;
      event.preventDefault();
      select(i);
    }),
  );
  if (systems) {
    const networks = [
      'Agua',
      'Saneamiento',
      'Electricidad',
      'Iluminación',
      'Conectividad',
      'Climatización',
    ];
    systems.querySelectorAll<HTMLButtonElement>('[data-step]').forEach((button) => {
      button.addEventListener('click', () => {
        network = (network + Number(button.dataset.step) + networks.length) % networks.length;
        get('[data-network]').textContent =
          networks[network] + ' · ' + (network + 1) + ' de ' + networks.length;
        photo.dataset.image = 'red';
        picture.src = expand.href = '/media/casa-sonada/red-' + network + '.webp';
        picture.alt =
          'Sistema de ' + networks[network].toLowerCase() + ' en la maqueta de la vivienda.';
      });
    });
  }

  play?.setAttribute('role', 'button');
  play?.setAttribute('aria-pressed', 'false');
  play?.addEventListener('keydown', (event) => {
    if (event.key === ' ') {
      event.preventDefault();
      play.click();
    }
  });
  play?.addEventListener('click', (event) => {
    if (isModified(event)) return;
    event.preventDefault();
    show(mode === 'video' ? 'gallery' : 'video');
    if (mode === 'video' && event.detail === 0) video?.focus();
  });
  interact.addEventListener('click', (event) => {
    show(mode === 'demo' ? 'gallery' : 'demo');
    if (!demo.hidden && event.detail === 0) {
      demo.tabIndex = -1;
      demo.focus();
    }
  });
  viewer.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || dialog.open || mode === 'gallery') return;
    const trigger = mode === 'demo' ? interact : play;
    show('gallery');
    trigger?.focus();
  });
  interact.hidden = false;
  if (typeof dialog.showModal === 'function') {
    expand.setAttribute('aria-haspopup', 'dialog');
    magnify.addEventListener('click', () => magnifyPhoto(!screen.classList.contains('magnified')));
    expand.addEventListener('click', (event) => {
      if (isModified(event)) return;
      event.preventDefault();
      zoom.append(viewer);
      dialog.showModal();
    });
    get('[data-close]').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (
        event.clientX < r.left ||
        event.clientX > r.right ||
        event.clientY < r.top ||
        event.clientY > r.bottom
      )
        dialog.close();
    });
    dialog.addEventListener('close', () => {
      magnifyPhoto(false);
      normal.append(viewer);
      expand.focus({ preventScroll: true });
    });
  }
  viewer.addEventListener('keydown', (event) => {
    if (
      event.target === screen ||
      mode !== 'gallery' ||
      !['ArrowLeft', 'ArrowRight'].includes(event.key)
    )
      return;
    event.preventDefault();
    select(current + (event.key === 'ArrowLeft' ? -1 : 1));
    slides[current].focus({ preventScroll: true });
  });
  dialog.addEventListener('keydown', (event) => {
    if (
      event.target === get('[data-close]') &&
      mode === 'gallery' &&
      ['ArrowLeft', 'ArrowRight'].includes(event.key)
    ) {
      event.preventDefault();
      select(current + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });
}
