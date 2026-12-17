import {
  DAY,
  requestedCv,
  openedDemo,
  areas,
  actions,
  asTime,
  labels,
  type View,
  type Trace,
  type Route,
} from '../analytics/model';

export const sum = <T>(rows: T[], get: (row: T) => number) => rows.reduce((v, r) => v + get(r), 0);
export const avg = <T>(rows: T[], get: (row: T) => number) =>
  rows.length ? sum(rows, get) / rows.length : 0;
export const count = <T>(rows: T[], get: (row: T) => string) => new Set(rows.map(get)).size;
export const pct = (part: number, total: number) => (total ? Math.round((100 * part) / total) : 0);
export const seconds = (ms: number) => Math.round(ms / 1000) + ' s';
export const time = (ms: number) => (ms >= 60000 ? asTime(ms) : seconds(ms));
export const fullDate = (at: number) =>
  new Intl.DateTimeFormat('es-CO', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: 'America/Bogota',
  }).format(new Date(at));
export const clock = (at: number) =>
  new Intl.DateTimeFormat('es-CO', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
    timeZone: 'America/Bogota',
  }).format(new Date(at));
export const byDay = (t: number) => Math.floor((t - 5 * 3600000) / DAY);
export const browser = (uid: string) => {
  let hash = 2166136261;
  for (const c of uid) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
  return (hash >>> 0).toString(16).padStart(8, '0').slice(0, 6).toUpperCase();
};
export function indexBy<T>(items: T[], key: (item: T) => string) {
  const m = new Map<string, T[]>();
  for (const item of items) {
    const id = key(item);
    if (!m.has(id)) m.set(id, []);
    m.get(id)!.push(item);
  }
  return m;
}
export const realOpen = (v: View) => v.events[0]?.a !== 1;
// Las visitas largas se dividen en envíos acotados. Reunirlos antes de calcular
// promedios evita que cada fragmento se cuente como una apertura independiente.
export function mergeParts(views: View[]) {
  const result: View[] = [];
  const previous = new Map<string, View>();
  for (const view of [...views].sort((a, b) => a.started - b.started)) {
    const key = view.uid + '-' + view.visit + '-' + view.page;
    const last = previous.get(key);
    if (!realOpen(view) && last && last.events.at(-1)?.k === 'checkpoint') {
      const offset = view.started - last.started;
      last.events.pop();
      for (const e of view.events.slice(1)) last.events.push({ ...e, t: e.t + offset });
      for (const [id, duration] of Object.entries(view.sections))
        last.sections[id] = (last.sections[id] || 0) + duration;
      last.active += view.active;
      last.updated = Math.max(view.updated, last.updated);
      last.depth = Math.max(view.depth, last.depth);
      last.duration = Math.max(view.duration, last.duration);
    } else {
      const copy = { ...view, sections: { ...view.sections }, events: [...view.events] };
      previous.set(key, copy);
      result.push(copy);
    }
  }
  return result;
}
export const withDemo = (v: View) => v.events.some(openedDemo);
export const withCV = (v: View) => v.events.some(requestedCv);
export const withPlay = (v: View) => v.events.some((e) => e.k === 'play' || e.k === 'watch');
export const hasFocus = (v: View) => {
  const last = v.events.findLast((e) => ['hide', 'resume', 'leave', 'idle', 'open'].includes(e.k));
  return last?.k === 'resume' || last?.k === 'open';
};
export const activeNow = (v: View, now: number) => hasFocus(v) && now - v.updated < 35000;
export function visitsOf(rows: View[]) {
  return [...indexBy(rows, (v) => v.uid + '-' + v.visit)]
    .map(([id, views]) => {
      views.sort((a, b) => a.started - b.started);
      const first = views[0],
        last = views.at(-1)!;
      const events = views.flatMap((v) => v.events);
      return {
        id,
        views,
        first,
        last,
        uid: first.uid,
        name: browser(first.uid),
        started: first.started,
        updated: Math.max(...views.map((v) => v.updated)),
        active: sum(views, (v) => v.active),
        pages: views.filter(realOpen).length,
        clicks: events.filter((e) => e.k === 'click').length,
        downloads: events.filter(requestedCv).length,
        demo: events.some(openedDemo),
        played: views.some(withPlay),
        watch: sum(
          events.filter((e) => e.k === 'watch'),
          (e) => e.c || 0,
        ),
        depth: Math.max(...views.map((v) => v.depth)),
      };
    })
    .sort((a, b) => b.updated - a.updated);
}
export type Visit = ReturnType<typeof visitsOf>[number];
export function combinedDuration(ranges: number[][]) {
  let end = 0,
    total = 0;
  for (const [a, b] of [...ranges].sort((x, y) => x[0] - y[0])) {
    if (b <= a) continue;
    total += Math.max(0, b - Math.max(end, a));
    end = Math.max(end, b);
  }
  return total;
}
export function filmStats(rows: View[], duration: number, now = Date.now()) {
  const ms = rows.find((v) => v.duration > 0)?.duration || duration;
  const length = Math.max(1, Math.min(3600, Math.ceil(ms / 1000)));
  const retention = Array.from({ length }, () => 0),
    drops = retention.slice();
  const watches = visitsOf(rows)
    .filter((s) => s.played)
    .map((s) => {
      const events = s.views.flatMap((v) => v.events);
      const spans = events.filter((e) => e.k === 'watch' && e.b! > e.a!);
      const ranges = spans.map((e) => [e.a!, e.b!]);
      const total = sum(spans, (e) => e.c || 0);
      const distinct = combinedDuration(ranges);
      const exit = spans.at(-1)?.b || 0;
      const ended = events.some((e) => e.k === 'finish');
      const complete = ms > 0 && distinct >= ms * 0.95;
      const ongoing =
        s.views.some((v) => activeNow(v, now)) &&
        !['finish', 'close'].includes(
          events.findLast((e) => ['play', 'pause', 'close', 'finish', 'watch'].includes(e.k))?.k || '',
        );
      for (let sec = 0; sec < length; sec++) {
        if (ranges.some(([a, b]) => a < (sec + 1) * 1000 && b > sec * 1000)) retention[sec]++;
      }
      const dropped = !!spans.length && !complete && !ongoing && !ended;
      const exitSecond = dropped ? Math.max(0, Math.min(length - 1, Math.ceil(exit / 1000) - 1)) : -1;
      if (dropped) drops[exitSecond]++;
      return {
        s,
        events,
        ranges,
        distinct,
        total,
        exit,
        ended,
        complete,
        ongoing,
        dropped,
        exitSecond,
      };
    });
  return { watches, ms, retention, drops };
}
// Convertir la posición del video al reloj de la sesión. Cada tramo puede tener
// una velocidad diferente, y el mismo segundo puede haberse reproducido varias veces.
export function filmMoment(views: View[], second: number, last = false) {
  let result: number | undefined;
  for (const view of views) {
    for (const e of view.events) {
      if (
        e.k !== 'watch' ||
        e.a === undefined ||
        e.b === undefined ||
        e.b <= e.a ||
        e.a >= (second + 1) * 1000 ||
        e.b <= second * 1000
      )
        continue;
      const at = last ? e.b - 1 : Math.max(e.a, second * 1000);
      const elapsed = ((e.c ?? 0) * (at - e.a)) / (e.b - e.a);
      result = view.started + e.t + Math.max(0, last ? Math.floor(elapsed) : Math.ceil(elapsed));
      if (!last) return result;
    }
  }
  return result;
}
const optionNames: Record<string, string[]> = {
  finish: ['Oro', 'Plata', 'Oro rosa'],
  box: ['NORTE-001', 'AC-042', 'SUR-003'],
  model: ['Atenea', 'Apolo', 'Olimpo'],
  fabric: [
    'Arequipe',
    'Borgoña',
    'Caramelo',
    'Azul rey',
    'Gris plata',
    'Gris perla',
    'Rojo',
    'Menta',
    'Lila humo',
    'Negro',
  ],
  filter: ['Todos', 'Bienestar', 'Aprender'],
  day: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'],
  habit: ['Leer 20 minutos', 'Caminar', 'Estudiar inglés', 'Meditar'],
  rotate: ['Izquierda', 'Centrar', 'Derecha'],
  systems: ['Anterior', 'Siguiente'],
};
export function titleOf(id: string) {
  if (Object.hasOwn(areas, id)) return areas[id];
  if (Object.hasOwn(actions, id)) return actions[id];
  for (const [prefix, label] of Object.entries({
    'card-': 'Ficha',
    'nav-': 'Menú',
    'switch-': 'Cambiar a',
    'preview-': 'Avance',
    'on-': 'Reanudar avance',
    'off-': 'Pausar avance',
  })) {
    if (id.startsWith(prefix)) {
      const route = id.slice(prefix.length) as Route;
      if (Object.hasOwn(labels, route)) return label + ' · ' + labels[route];
    }
  }
  if (id.startsWith('area-') && Object.hasOwn(areas, id.slice(5))) return areas[id.slice(5)];
  const number = id.match(/^([a-z-]+)-(\d+)$/);
  if (number) {
    const key = number[1];
    if (key === 'reader') return 'CV · Página ' + number[2];
    if (key === 'slide') return 'Imagen ' + number[2];
    if (Object.hasOwn(actions, key))
      return actions[key] + ' · ' + (optionNames[key]?.[Number(number[2]) - 1] || number[2]);
  }
  return 'Contenido';
}
export function describe(e: Trace, v: View) {
  const a = e.a || 0,
    b = e.b || 0;
  switch (e.k) {
    case 'open':
      return e.a === 1 ? 'Continuó en ' + labels[v.page] : 'Abrió ' + labels[v.page];
    case 'click':
      return 'Clic · ' + titleOf(e.i || '');
    case 'seen':
      return 'En pantalla · ' + titleOf(e.i || '');
    case 'depth':
      return (b > a ? 'Volvió al ' : 'Llegó al ') + a + ' % de la página';
    case 'hide':
      return 'Pestaña en segundo plano';
    case 'leave':
      return 'Salió de la página';
    case 'idle':
      return 'Pausa por inactividad';
    case 'resume':
      return 'Retomó la página';
    case 'play':
      return 'Reprodujo el video desde ' + asTime(a);
    case 'watch':
      return 'Vio de ' + asTime(a) + ' a ' + asTime(b) + ' · ' + time(e.c || 0);
    case 'seek':
      return (b > a ? 'Avanzó ' : 'Retrocedió ') + 'de ' + asTime(a) + ' a ' + asTime(b);
    case 'pause':
      return 'Pausó en ' + asTime(a);
    case 'finish':
      return 'Llegó al final del video';
    case 'close':
      return 'Cerró el video en ' + asTime(a);
    case 'buffer':
      return 'Esperó la carga en ' + asTime(a);
    case 'fail':
      return 'Error de reproducción';
    case 'rotate':
      return 'Interactuó con el modelo 3D';
    case 'rate':
      return 'Cambió la velocidad a ' + a / 100 + '×';
    case 'sound':
      return a ? 'Activó el sonido' : 'Silenció el video';
    case 'full':
      return a ? 'Entró en pantalla completa' : 'Salió de pantalla completa';
    case 'captions':
      return a ? 'Activó los subtítulos' : 'Desactivó los subtítulos';
    case 'checkpoint':
      return 'Continúa el registro';
  }
}
export function routeOf(visit: Visit) {
  return (
    visit.views
      .filter(realOpen)
      .map((v) => labels[v.page])
      .join(' → ') || labels[visit.first.page]
  );
}
