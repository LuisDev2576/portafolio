import { BREAK, DAY, type Route, type Snapshot, type Trace } from './model';
import { choice, randomKey, VISIT } from './preferences';
import type { Counters } from './counts';
import { monitorFilm } from './film';
import { regions, source, targetOf, visible } from './targets';

const idleAfter = 60000;
const depth = () =>
  Math.min(
    100,
    Math.round((100 * (Math.max(0, scrollY) + innerHeight)) / document.documentElement.scrollHeight),
  );
function visit(now: number, fallback?: string) {
  const saved = JSON.parse(localStorage.getItem(VISIT) || 'null');
  const id =
    saved?.last > now - BREAK && /^[a-f0-9]{32}$/.test(saved.id) ? saved.id : (fallback ?? randomKey());
  localStorage.setItem(VISIT, JSON.stringify({ id, last: now }));
  return id;
}
export function startRecording(page: Route, counts: Counters, detail?: typeof import('./uploader')) {
  const controller = new AbortController(),
    { signal } = controller;
  const stop = detail?.startUpload();
  let blocks = regions();
  const clips = [...document.querySelectorAll<HTMLVideoElement>('[data-clip]')];
  const names = new Set<string>();
  let showing = new Set<string>();
  let id = '',
    session = '',
    record: Omit<Snapshot, 'visit' | 'consent'>;
  let last = 0,
    lastAction = 0,
    active = false,
    foreground = !document.hidden;
  let lastWrite = 0,
    dirty = false,
    changedAt = 0,
    flushTimer = 0,
    visibleDepth = 0;
  create(Date.now());
  const movie = monitorFilm(
    signal,
    () => record,
    emit,
    () => foreground && active,
    counts.watch,
  );
  function timestamp() {
    return Math.max(0, Math.min(DAY, Date.now() - record.started));
  }
  function create(now: number, continuation = false) {
    const previous = continuation ? session : undefined;
    if (detail) {
      id = randomKey();
      session = visit(now, previous);
    }
    record = {
      started: now,
      seq: 0,
      active: 0,
      depth: 0,
      device: innerWidth < 640 ? 'mobile' : innerWidth < 1024 ? 'tablet' : 'desktop',
      page,
      source: previous ? 'internal' : source(),
      duration: 0,
      sections: {},
      events: [],
    };
    last = lastAction = now;
    names.clear();
    showing.clear();
    active = foreground;
    if (active) counts.open(record);
    lastWrite = visibleDepth = 0;
    emit({ k: 'open', a: continuation ? 1 : 0 });
  }
  function persist() {
    clearTimeout(flushTimer);
    if (!dirty || signal.aborted || choice() === 'no') return;
    lastWrite = Date.now();
    counts.flush();
    dirty = false;
    if (!detail || choice() !== 'yes') return;
    record.seq++;
    if (active) {
      const saved = JSON.parse(localStorage.getItem(VISIT) || 'null');
      if (!saved || lastAction >= saved.last)
        localStorage.setItem(VISIT, JSON.stringify({ id: session, last: lastAction }));
    }
    detail.upload(id, { ...record, consent: 1, visit: session });
  }
  function soon() {
    if (!flushTimer || Date.now() - changedAt > 800) {
      clearTimeout(flushTimer);
      changedAt = Date.now();
      flushTimer = window.setTimeout(() => {
        flushTimer = 0;
        persist();
      }, 650);
    }
  }
  function emit(value: Omit<Trace, 't'>): Trace {
    const e = { ...value, t: detail ? timestamp() : 0 };
    if (signal.aborted) return e;
    if (foreground) counts.event(e);
    if (!detail) {
      dirty = true;
      if (['click', 'play', 'pause', 'finish', 'close'].includes(e.k)) soon();
      return e;
    }
    if (record.events.length >= 238) {
      record.events.push({ k: 'checkpoint', t: e.t });
      dirty = true;
      persist();
      create(Date.now(), true);
      movie.reset();
      e.t = 0;
    }
    record.events.push(e);
    dirty = true;
    if (!['depth', 'seen', 'watch', 'open'].includes(e.k)) soon();
    return e;
  }
  function checkDepth() {
    if (page === 'cv' && !document.querySelector('[data-reader-ready]')) return;
    const d = depth(),
      before = record.depth;
    if (d > before) {
      record.depth = d;
      counts.progress(d);
      dirty = true;
    }
    // Separar los máximos de lectura del trayecto de vuelta. Conservar solo hitos.
    if (!visibleDepth || Math.abs(d - visibleDepth) >= 8 || (d === 100 && visibleDepth !== 100)) {
      const previous = visibleDepth;
      visibleDepth = d;
      emit({ k: 'depth', a: d, ...(previous ? { b: previous } : {}) });
    }
  }
  function sampleAreas(ms: number) {
    if (page === 'cv' && !document.querySelector('[data-reader-ready]')) return;
    const dialog = document.querySelector('dialog[open]');
    const current = new Set<string>();
    if (page === 'cv') {
      if (
        document.querySelectorAll('[data-reader-page]').length !==
        Array.from(blocks.keys()).filter((key) => key.startsWith('reader-')).length
      )
        blocks = regions();
      const mode = document.querySelector('.sheets.reading') ? '.transcription' : '.original';
      document.querySelectorAll<HTMLElement>(mode + ' [data-cv-topic]').forEach((el) => {
        if (visible(el, dialog)) current.add(el.dataset.cvTopic!);
      });
    }
    for (const [name, el] of blocks) {
      if (name.startsWith('reader-') && !el.hasAttribute('data-ready')) continue;
      const expanded =
        (name === 'gallery' || name === 'demo') &&
        dialog?.closest('.gallery') &&
        !el.hasAttribute('hidden');
      if (!expanded && !visible(el, dialog)) continue;
      current.add(name);
      if (name === 'gallery') {
        const selected = document.querySelector<HTMLElement>('[data-slide][aria-current=true]');
        if (selected) current.add('slide-' + (Number(selected.dataset.slide) + 1));
      }
    }
    for (const clip of clips) {
      if (clip.paused || clip.readyState < 2 || !visible(clip, dialog)) continue;
      const key = clip.closest<HTMLElement>('[data-film-preview]')?.dataset.filmPreview;
      if (key) current.add('preview-' + key);
    }
    for (const name of current) {
      if (ms > 0 && showing.has(name)) {
        const total = (record.sections[name] || 0) + ms;
        record.sections[name] = total;
        if (total >= 1000 && !names.has(name)) {
          names.add(name);
          emit({ k: 'seen', i: name, a: depth() });
        }
      }
    }
    showing = current;
  }
  function tick() {
    if (signal.aborted) return;
    const now = Date.now(),
      elapsed = now - last;
    last = now;
    if (!foreground) return;
    if (movie.isWatching() && elapsed < 3000) lastAction = now;
    if (!active) return;
    movie.sample();
    if (now - record.started >= DAY - 60000 || now - lastAction >= idleAfter || elapsed > 60000) {
      emit({ k: 'idle' });
      persist();
      active = false;
      movie.reset();
      showing.clear();
      return;
    }
    const ms = Math.min(1500, Math.max(0, elapsed));
    record.active += ms;
    counts.elapsed(ms);
    if (ms) dirty = true;
    checkDepth();
    sampleAreas(ms);
    if (now - lastWrite >= 12000) persist();
  }
  function wake() {
    if (!foreground || signal.aborted) return;
    const now = Date.now();
    if (now - lastAction >= BREAK || now - record.started >= DAY - 60000) {
      persist();
      create(now);
      movie.reset();
      tick();
      return;
    }
    lastAction = now;
    if (!active) {
      active = true;
      last = now;
      emit({ k: 'resume' });
      movie.reset();
      tick();
    }
  }
  function pause(reason: 'hide' | 'leave') {
    if (!foreground && reason === 'hide') return;
    tick();
    if (record.events.at(-1)?.k !== reason) emit({ k: reason, a: depth() });
    foreground = false;
    active = false;
    movie.reset();
    showing.clear();
    persist();
  }
  function focus() {
    if (document.hidden || (foreground && active)) return;
    foreground = true;
    counts.open(record);
    wake();
  }
  tick();
  const timer = window.setInterval(tick, 400);
  const options = { signal, passive: true, capture: true };
  for (const event of ['keydown', 'pointerdown', 'touchstart', 'wheel', 'scroll'])
    window.addEventListener(event, wake, options);
  let lastMove = 0;
  window.addEventListener(
    'pointermove',
    () => {
      const now = Date.now();
      if (now - lastMove > 1500) {
        lastMove = now;
        wake();
      }
    },
    options,
  );
  let drag = false;
  window.addEventListener(
    'pointerdown',
    (e) => {
      drag = e.target instanceof Element && e.target.matches('.model-stage canvas');
    },
    options,
  );
  window.addEventListener(
    'pointerup',
    () => {
      if (drag && foreground) emit({ k: 'rotate' });
      drag = false;
    },
    options,
  );
  function click(event: MouseEvent) {
    const el = event.target;
    if (!(el instanceof Element) || el.closest('[data-private]') || !event.isTrusted) return;
    if (event.type === 'auxclick' && event.button !== 1) return;
    wake();
    if (!foreground) return;
    checkDepth();
    const i = targetOf(el);
    const link = el.closest('a');
    const coord = (n: number, full: number) =>
      Math.max(0, Math.min(100, Math.round((50 * n) / full) * 2));
    const coords =
      detail && event.detail
        ? {
            a: coord(event.clientX, innerWidth),
            b: coord(event.pageY, document.documentElement.scrollHeight),
          }
        : {};
    emit({ k: 'click', i, ...coords, c: depth() });
    if (
      link &&
      (link.hasAttribute('download') || link.target === '_blank' || link.origin !== location.origin)
    )
      persist();
  }
  document.addEventListener('click', click, options);
  document.addEventListener('auxclick', click, options);
  window.addEventListener('pagehide', () => pause('leave'), { signal });
  window.addEventListener('pageshow', focus, { signal });
  window.addEventListener(
    'blur',
    () => {
      if (!movie.isWatching()) pause('hide');
    },
    { signal },
  );
  window.addEventListener('focus', focus, { signal });
  document.addEventListener('visibilitychange', () => (document.hidden ? pause('hide') : focus()), {
    signal,
  });
  return () => {
    controller.abort();
    stop?.();
    clearTimeout(flushTimer);
    clearInterval(timer);
  };
}
