import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  X,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  MousePointer2,
  ArrowDown,
  ArrowUp,
  Check,
  Minus,
  Route as RouteIcon,
  Eye,
  Film,
  ExternalLink,
  FileDown,
} from 'lucide-preact';
import {
  asTime,
  labels,
  sources,
  devices,
  pageAreas,
  type Trace,
  type Route,
} from '../analytics/model';
import { fullDate, clock, time, describe, routeOf, type Visit } from './stats';
import { Tile } from './ui';
import { routes, areaName } from './content';
import { filmFor } from './catalog';
import { Reference } from './map';

function frames(visit: Visit) {
  return visit.views
    .flatMap((view) =>
      view.events
        .filter((e) => e.k !== 'checkpoint')
        .map((e) => ({
          view,
          event: e,
          at: Math.max(0, view.started + e.t - visit.started),
        })),
    )
    .sort((a, b) => a.at - b.at);
}
function evtIcon(k: Trace['k']) {
  if (k === 'click') return MousePointer2;
  if (k === 'depth') return ArrowDown;
  if (k === 'seen') return Eye;
  if (k === 'open' || k === 'leave' || k === 'resume') return RouteIcon;
  if (k === 'hide' || k === 'idle') return Pause;
  return Film;
}
function routeURL(page: Route) {
  switch (page) {
    case 'home':
      return '/';
    case 'cv':
      return '/leer-cv/';
    case 'list':
      return '/proyectos/';
    case 'profile':
      return '/perfil/';
    default:
      return '/proyectos/' + page + '/';
  }
}

export function Replay({
  visit,
  startAt,
  close,
  others,
}: {
  visit: Visit;
  startAt?: number;
  close: () => void;
  others: () => void;
}) {
  const modal = useRef<HTMLDialogElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const steps = useMemo(() => frames(visit), [visit]);
  const [at, setAt] = useState(startAt ?? 0),
    [position, setPosition] = useState(() =>
      startAt
        ? Math.max(
            0,
            steps.findLastIndex((step) => step.at <= startAt),
          )
        : 0,
    );
  const [playing, play] = useState(false),
    [speed, setSpeed] = useState(4);
  const [skip, setSkip] = useState(true);
  const last = Math.max(
    steps.at(-1)?.at || 0,
    startAt ?? 0,
    ...visit.views.map((v) => v.started - visit.started + v.active),
    1,
  );
  const item = steps[position];
  const { view, event } = item;
  const current = steps.slice(0, position + 1).filter((s) => s.view.id === view.id);
  const level = current.findLast(
    (s) => s.event.k === 'depth' || s.event.k === 'seen' || s.event.k === 'click',
  )?.event;
  const progress = (level?.k === 'click' ? level.c : level?.a) ?? 0;
  const point = event.k === 'click' && event.a !== undefined && event.b !== undefined;
  const currentIndex = visit.views.findIndex((v) => view.id === v.id);
  const blocks = pageAreas(view.page);
  const film = filmFor(view.page);
  if (film) blocks.push(...film.slides.map((_, i) => 'slide-' + (i + 1)));
  const visited = new Set(visit.views.map((v) => v.page));
  const missing = routes.filter((r) => !visited.has(r));
  const watch = current.findLast((s) => s.event.k === 'watch');
  const elapsed = watch
    ? Math.min(1, Math.max(0, (at - watch.at) / Math.max(1, watch.event.c || 0)))
    : 0;
  const filmTime = watch
    ? (watch.event.a || 0) + elapsed * ((watch.event.b || 0) - (watch.event.a || 0))
    : 0;
  function seekIndex(i: number) {
    const n = Math.max(0, Math.min(i, steps.length - 1));
    setPosition(n);
    setAt(steps[n].at);
  }
  function seekTime(ms: number) {
    const n = Math.max(0, Math.min(ms, last));
    setAt(n);
    setPosition(
      Math.max(
        0,
        steps.findLastIndex((s) => s.at <= n),
      ),
    );
  }
  useLayoutEffect(() => {
    const dialog = modal.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  useEffect(() => {
    if (!playing) return;
    let prev = performance.now(),
      cursor = at,
      index = position;
    const interval = setInterval(() => {
      const now = performance.now();
      const next = steps[index + 1];
      if (
        skip &&
        next &&
        next.at - cursor > 5000 &&
        ['hide', 'idle', 'leave'].includes(steps[index].event.k)
      )
        cursor = next.at - 500;
      cursor += Math.min(500, now - prev) * speed;
      prev = now;
      if (next && cursor >= next.at) {
        index++;
        // Conservar pasos con la misma marca temporal sin saltárselos.
        cursor = next.at;
        setPosition(index);
      }
      setAt(Math.min(last, cursor));
      if (cursor >= last && index === steps.length - 1) play(false);
    }, 120);
    return () => clearInterval(interval);
  }, [playing, speed, skip]);
  useEffect(() => {
    const list = rail.current;
    const button = list?.querySelector<HTMLElement>('[aria-current="step"]');
    if (!list || !button) return;
    const y = button.getBoundingClientRect().top - list.getBoundingClientRect().top;
    if (y < 0 || y + button.offsetHeight > list.clientHeight)
      list.scrollTop += y - list.clientHeight * 0.35;
  }, [position]);
  const manual = (n: number) => {
    play(false);
    seekIndex(n);
  };
  function exportSteps() {
    const report = {
      navegador: visit.name,
      inicio: new Date(visit.started).toISOString(),
      dispositivo: devices[visit.first.device],
      origen: sources[visit.first.source],
      activoMs: visit.active,
      paginas: visit.views.map((v) => ({
        pagina: labels[v.page],
        inicio: new Date(v.started).toISOString(),
        activoMs: v.active,
        profundidad: v.depth,
        seccionesMs: Object.fromEntries(
          [...new Set([...pageAreas(v.page), ...Object.keys(v.sections)])].map((id) => [
            areaName(v.page, id),
            v.sections[id] || 0,
          ]),
        ),
      })),
      pasos: steps.map(({ at, event, view }) => ({
        desdeInicioMs: at,
        pagina: labels[view.page],
        accion: describe(event, view),
        tipo: event.k,
        ...(event.k === 'watch'
          ? { inicioVideoMs: event.a, finVideoMs: event.b, reproduccionMs: event.c }
          : {}),
        ...(event.k === 'depth' ? { profundidad: event.a } : {}),
        ...(event.k === 'seek' ? { desdeMs: event.a, hastaMs: event.b } : {}),
        ...(event.k === 'click' && event.a !== undefined
          ? { xPorcentaje: event.a, yPorcentaje: event.b }
          : {}),
      })),
    };
    const link = document.createElement('a');
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }),
    );
    link.download =
      (visit.uid.startsWith('demo-') ? 'ejemplo-' : '') +
      'recorrido-' +
      visit.name +
      '-' +
      visit.started +
      '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1500);
  }
  return (
    <dialog
      ref={modal}
      class="replay"
      aria-labelledby="visit-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.currentTarget === e.target) {
          const r = e.currentTarget.getBoundingClientRect();
          if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
            close();
        }
      }}
    >
      <div class="replay-head">
        <div>
          <h2 id="visit-title">
            {visit.uid.startsWith('demo-') ? 'Ejemplo' : 'Recorrido'} · #{visit.name}
          </h2>
          <p>
            {fullDate(visit.started)} · {devices[visit.first.device]} · {sources[visit.first.source]}
          </p>
        </div>
        <div class="row">
          <button
            class="icon"
            title="Exportar recorrido JSON"
            aria-label="Exportar recorrido JSON"
            onClick={exportSteps}
          >
            <FileDown size={18} />
          </button>
          <button class="icon" title="Cerrar recorrido" aria-label="Cerrar recorrido" onClick={close}>
            <X size={19} />
          </button>
        </div>
      </div>
      <div class="playbar">
        <div class="stepper">
          <button
            class="icon"
            aria-label="Paso anterior"
            disabled={position === 0}
            onClick={() => manual(position - 1)}
          >
            <SkipBack size={16} />
          </button>
          <button
            class="primary"
            aria-label={playing ? 'Pausar recorrido' : 'Reproducir recorrido'}
            onClick={() => {
              if (!playing && at >= last) seekIndex(0);
              play(!playing);
            }}
          >
            {playing ? <Pause size={17} /> : <Play size={17} />}
          </button>
          <button
            class="icon"
            aria-label="Paso siguiente"
            disabled={position === steps.length - 1}
            onClick={() => manual(position + 1)}
          >
            <SkipForward size={16} />
          </button>
        </div>
        <span>
          {asTime(at)} / {asTime(last)}
        </span>
        <input
          type="range"
          aria-label="Posición del recorrido"
          value={at}
          min="0"
          max={last}
          onInput={(e) => {
            play(false);
            seekTime(Number(e.currentTarget.value));
          }}
        />
        <select
          aria-label="Velocidad"
          value={speed}
          onChange={(e) => setSpeed(Number(e.currentTarget.value))}
        >
          {[1, 2, 4, 8, 16].map((x) => (
            <option key={x} value={x}>
              {x}×
            </option>
          ))}
        </select>
        <label class="skip-gaps">
          <input type="checkbox" checked={skip} onChange={(e) => setSkip(e.currentTarget.checked)} />{' '}
          Omitir pausas largas
        </label>
      </div>
      <div class="replay-content">
        <div class="steps">
          <div class="split">
            <strong>Secuencia</strong>
            <small>
              {position + 1} de {steps.length}
            </small>
          </div>
          <div class="rail" ref={rail}>
            {steps.map(({ view: v, event: e, at: t }, i) => {
              const Icon = e.k === 'depth' && (e.b || 0) > (e.a || 0) ? ArrowUp : evtIcon(e.k);
              return (
                <button
                  key={i}
                  aria-current={i === position ? 'step' : undefined}
                  onClick={() => manual(i)}
                >
                  <small>{asTime(t)}</small>
                  <span class={'node ' + e.k}>
                    <Icon size={15} />
                  </span>
                  <span>
                    <b>{describe(e, v)}</b>
                    <small>
                      {labels[v.page]} · {clock(t + visit.started)}
                    </small>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <div class="stage-record">
          <nav aria-label="Páginas de esta sesión" class="jump-pages">
            {visit.views.map((v, i) => (
              <button
                key={v.id}
                aria-current={view.id === v.id ? 'page' : undefined}
                onClick={() => manual(steps.findIndex((s) => s.view.id === v.id))}
              >
                {i + 1}. {labels[v.page]}
              </button>
            ))}
          </nav>
          <section class="current-panel">
            <div class="now-head">
              <Tile page={view.page} />
              <div>
                <p>
                  Página {currentIndex + 1} de {visit.views.length}
                </p>
                <h3>{labels[view.page]}</h3>
              </div>
              <a
                class="icon"
                href={routeURL(view.page)}
                target="_blank"
                rel="noreferrer"
                title="Abrir página"
                aria-label="Abrir página"
              >
                <ExternalLink size={16} />
              </a>
            </div>
            <div class="now-action">
              <div>
                <b>{describe(event, view)}</b>
                <p>
                  {point
                    ? 'Clic aproximado · ' + event.a + ' % horizontal y ' + event.b + ' % vertical'
                    : 'Vista de referencia · ' + progress + ' % de profundidad'}
                </p>
                {watch && (
                  <span class="film-meter">
                    <Film size={14} /> {asTime(filmTime)} / {asTime(view.duration)}
                    <i>
                      <b
                        style={{
                          width: Math.min(100, (100 * filmTime) / Math.max(1, view.duration)) + '%',
                        }}
                      />
                    </i>
                  </span>
                )}
              </div>
            </div>
            <Reference
              page={view.page}
              device={view.device}
              points={point ? [event] : []}
              depth={progress}
            />
          </section>
          <div class="replay-summary">
            <div>
              <strong>{time(view.active)}</strong>
              <span>Activo en página</span>
            </div>
            <div>
              <strong>{view.depth} %</strong>
              <span>Profundidad máx.</span>
            </div>
            <div>
              <strong>{view.events.filter((e) => e.k === 'click').length}</strong>
              <span>Clics</span>
            </div>
          </div>
          <h3>Secciones al terminar la página</h3>
          <div class="seen-list">
            {blocks.map((id) => {
              const n = view.sections[id] || 0;
              return (
                <div key={id} class={n >= 1000 ? 'yes' : ''}>
                  <span>
                    {n >= 1000 ? <Check size={15} /> : <Minus size={15} />}
                    {areaName(view.page, id)}
                  </span>
                  <b>{n >= 1000 ? time(n) : n ? 'Menos de 1 s' : 'Sin registrar'}</b>
                </div>
              );
            })}
          </div>
          <h3>Visita completa</h3>
          <p>{routeOf(visit)}</p>
          <p>
            <b>
              {time(visit.active)} activos · {visit.clicks} clics · {time(visit.watch)} de video
            </b>
          </p>
          <p>
            {missing.length
              ? 'En esta sesión no visitó ' +
                new Intl.ListFormat('es').format(missing.map((k) => labels[k])) +
                '.'
              : 'Pasó por todas las páginas.'}
          </p>
          <button class="text" onClick={others}>
            Otras sesiones de este navegador
          </button>
          <p class="note">
            Reconstrucción de eventos y posiciones aproximadas. No se capturan imágenes de la pantalla,
            movimientos del puntero ni texto escrito.
          </p>
        </div>
      </div>
    </dialog>
  );
}
