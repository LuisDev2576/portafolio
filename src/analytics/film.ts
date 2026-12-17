import type { Trace, Snapshot } from './model';
import { visible } from './targets';

type Emit = (e: Omit<Trace, 't'>) => Trace;
export function monitorFilm(
  signal: AbortSignal,
  view: () => Pick<Snapshot, 'duration'>,
  emit: Emit,
  foreground: () => boolean,
  onWatch: (start: number, end: number, ms: number, duration: number) => void,
) {
  const film = document.querySelector<HTMLVideoElement>('[data-player] video');
  let playing = false,
    position = 0,
    wall = performance.now(),
    span: Trace | undefined,
    lastSeen = 0;
  const now = () => Math.round((film?.currentTime || 0) * 1000);
  const inFrame = () =>
    !!film &&
    (document.fullscreenElement === film ||
      document.pictureInPictureElement === film ||
      visible(film, document.querySelector('dialog[open]')));
  function sample() {
    if (!film) return;
    if (Number.isFinite(film.duration)) view().duration = Math.round(film.duration * 1000);
    const at = performance.now(),
      current = now();
    const delta = current - position,
      elapsed = at - wall;
    const inView = foreground() && inFrame();
    // El reloj del medio puede saltar o pararse. Un salto jamás suma tiempo reproducido.
    if (
      playing &&
      inView &&
      !film.seeking &&
      delta > 0 &&
      elapsed < 3000 &&
      delta <= elapsed * film.playbackRate + 320
    ) {
      if (!span) {
        span = emit({ k: 'watch', a: position, b: position, c: 0 });
        // El primer avance se confirma al final de la muestra. Ubicar su inicio
        // en el reloj de la visita para poder saltar al segundo seleccionado.
        span.t = Math.max(0, span.t - Math.round(Math.min(elapsed, delta / film.playbackRate)));
      }
      span.b = current;
      const watched = Math.max(0, Math.round(Math.min(elapsed + 45, delta / film.playbackRate)));
      span.c = (span.c || 0) + watched;
      onWatch(position, current, watched, view().duration);
      lastSeen = current;
    } else if (
      !inView ||
      film.seeking ||
      elapsed >= 3000 ||
      delta < 0 ||
      delta > elapsed * film.playbackRate + 320
    )
      span = undefined;
    if (delta !== 0 || !playing || !inView) {
      position = current;
      wall = at;
    }
  }
  function reset() {
    position = now();
    wall = performance.now();
    span = undefined;
  }
  if (film) {
    const on = (type: string, handler: () => void) => film.addEventListener(type, handler, { signal });
    on('loadedmetadata', sample);
    on('timeupdate', sample);
    on('playing', () => {
      if (!playing && !film.seeking) emit({ k: 'play', a: now() });
      playing = true;
      reset();
    });
    on('waiting', () => {
      if (playing && !film.seeking) {
        sample();
        emit({ k: 'buffer', a: now() });
        playing = false;
      }
    });
    on('pause', () => {
      sample();
      playing = false;
      reset();
      if (!film.ended) emit({ k: 'pause', a: now() });
    });
    on('ended', () => {
      sample();
      playing = false;
      reset();
      emit({ k: 'finish', a: now() });
    });
    let from: number | undefined;
    on('seeking', () => {
      from ??= position;
      reset();
    });
    on('seeked', () => {
      if (from !== undefined && Math.abs(from - now()) > 200) emit({ k: 'seek', a: from, b: now() });
      from = undefined;
      playing = !film.paused;
      reset();
    });
    on('ratechange', () => {
      reset();
      emit({ k: 'rate', a: Math.round(film.playbackRate * 100), b: now() });
    });
    let muted = film.muted || film.volume === 0;
    on('volumechange', () => {
      const next = film.muted || film.volume === 0;
      if (next !== muted) {
        muted = next;
        emit({ k: 'sound', a: Number(!next), b: now() });
      }
    });
    on('error', () => emit({ k: 'fail', a: now() }));
    document.addEventListener(
      'fullscreenchange',
      () => emit({ k: 'full', a: Number(!!document.fullscreenElement), b: now() }),
      { signal },
    );
    film.textTracks.addEventListener(
      'change',
      () =>
        emit({
          k: 'captions',
          a: Number(Array.from(film.textTracks).some((t) => t.mode === 'showing')),
          b: now(),
        }),
      { signal },
    );
    let hidden = film.closest<HTMLElement>('[data-player]')!.hidden;
    const observer = new MutationObserver(() => {
      const next = film.closest<HTMLElement>('[data-player]')!.hidden;
      if (!hidden && next) emit({ k: 'close', a: lastSeen || now() });
      if (hidden && !next) lastSeen = 0;
      hidden = next;
    });
    observer.observe(film.closest('[data-player]')!, { attributes: true, attributeFilter: ['hidden'] });
    signal.addEventListener('abort', () => observer.disconnect(), { once: true });
    if (!film.paused) {
      playing = true;
      reset();
      emit({ k: 'play', a: position });
    }
  }
  return {
    sample,
    reset,
    isWatching: () => !!film && playing && !film.paused && !film.seeking && inFrame(),
  };
}
