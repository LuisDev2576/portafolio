import { databaseURL, safeRequest } from './database';
import { choice, randomKey } from './preferences';
import {
  dayNumber,
  requestedCv,
  openedDemo,
  pageAreas,
  type Route,
  type Trace,
  type Snapshot,
} from './model';

export const thresholds = [25, 50, 75, 90, 100] as const;
function category(id: string) {
  if (['github', 'linkedin', 'external', 'read'].includes(id)) return id;
  if (/^(slide-|expand|zoom|shrink|systems-)/.test(id)) return 'gallery';
  if (/^(start|dismiss|native|off-|on-)/.test(id)) return 'video';
  if (/^(nav-|switch-|card-|logo|back|skip)/.test(id)) return 'navigation';
  if (/^(try|untry|finish-|box-|model-|fabric-|habit-|day-|filter-|rotate)/.test(id)) return 'demo';
  return 'other';
}

// Contadores independientes en memoria, sin cronología ni clave común entre aportes.
export function makeCounts(page: Route) {
  const allowed = new Set(pageAreas(page));
  const unique = new Set<string>();
  const pending = new Map<string, number>();
  const controller = new AbortController();
  let active = 0,
    watched = 0;
  function count(key: string, n = 1) {
    if (n > 0) pending.set(key, (pending.get(key) ?? 0) + n);
  }
  function once(key: string) {
    if (!unique.has(key)) {
      unique.add(key);
      count(key);
    }
  }
  function open(data: Pick<Snapshot, 'device' | 'source'>) {
    if (unique.has('opens')) return;
    once('opens');
    once('device-' + data.device);
    once('source-' + data.source);
  }
  function progress(depth: number) {
    for (const n of thresholds) if (depth >= n) once('reach-' + n);
  }
  function event(e: Trace) {
    if (e.k === 'seen' && e.i && (allowed.has(e.i) || /^slide-([1-9]|1[0-9])$/.test(e.i)))
      once('seen-' + e.i);
    if (e.k === 'play') once('plays');
    if (e.k === 'finish') once('finished');
    if (e.k === 'click') {
      count('clicks');
      if (requestedCv(e)) count('pdf');
      else count('action-' + category(e.i || ''));
      if (openedDemo(e)) once('demo');
    }
  }
  function watch(start: number, end: number, wall: number, duration: number) {
    once('plays');
    watched += wall;
    if (!duration) return;
    // Cada décima parte de una película suma, como máximo, una exposición por apertura.
    for (let i = 0; i < 10; i++)
      if (start < ((i + 1) * duration) / 10 && end > (i * duration) / 10) once('video-' + i);
  }
  function flush() {
    if (controller.signal.aborted || choice() === 'no') return;
    count('active', Math.floor(active / 1000));
    active %= 1000;
    count('watched', Math.floor(watched / 1000));
    watched %= 1000;
    if (!pending.size) return;
    const payload: Record<string, number> = {};
    for (const [key, n] of pending) {
      const cap = key === 'active' || key === 'watched' ? 30 : 20;
      // Una clave nueva por suma evita colisiones y conserva los totales fuera de la respuesta.
      // No se reutiliza ni se guarda en el dispositivo.
      for (let left = n; left > 0; left -= cap) payload[key + '/' + randomKey()] = Math.min(cap, left);
    }
    pending.clear();
    const url = databaseURL('totals/d' + dayNumber(Date.now()) + '/' + page, { print: 'silent' });
    void fetch(url, {
      ...safeRequest,
      method: 'PATCH',
      body: JSON.stringify(payload),
      keepalive: true,
      signal: controller.signal,
    }).catch(() => {
      /* La visita no depende de la disponibilidad de estadísticas. */
    });
  }
  return {
    open,
    event,
    watch,
    progress,
    flush,
    elapsed: (ms: number) => {
      active += ms;
    },
    stop: () => {
      controller.abort();
      pending.clear();
    },
  };
}
export type Counters = ReturnType<typeof makeCounts>;
