import { useMemo, useState, useRef } from 'preact/hooks';
import {
  ChartNoAxesCombined,
  Clock3,
  CirclePlay,
  CircleCheck,
  Play,
  ChevronRight,
  ChevronLeft,
} from 'lucide-preact';
import { asTime, type ProjectKey } from '../analytics/model';
import { films, filmFor, durationOf } from './catalog';
import { avg, filmStats, filmMoment, fullDate, pct, time } from './stats';
import { Empty, Header, Stat, Tile, type Shared } from './ui';

export function Videos({ views, visits, explore, now }: Shared) {
  const [id, setId] = useState<ProjectKey>(films[0].id);
  const [selected, setSecond] = useState<number>();
  const [filter, setFilter] = useState<'all' | 'watched' | 'exit'>('all');
  const video = useRef<HTMLVideoElement>(null);
  const film = filmFor(id)!;
  const rows = useMemo(() => views.filter((row) => row.page === id), [views, id]);
  const { ms, watches, retention, drops } = useMemo(
    () => filmStats(rows, durationOf(id), now),
    [rows, id, now],
  );
  const max = Math.max(0, ...drops);
  const second = Math.min(retention.length - 1, selected ?? (max ? drops.indexOf(max) : 0));
  const total = watches.length;
  const complete = watches.filter((w) => w.complete).length;
  const advancing = watches.filter((w) => w.events.some((e) => e.k === 'seek')).length;
  const stamp = asTime(second * 1000);
  const filtered = useMemo(
    () =>
      filter === 'all'
        ? watches
        : watches.filter((w) =>
            filter === 'exit'
              ? w.exitSecond === second
              : w.ranges.some(([a, b]) => a < (second + 1) * 1000 && b > second * 1000),
          ),
    [watches, second, filter],
  );
  function openSession(w: (typeof watches)[number]) {
    const visit = visits.find((s) => s.id === w.s.id) ?? w.s;
    const at = filter === 'all' ? undefined : filmMoment(w.s.views, second, filter === 'exit');
    video.current?.pause();
    explore(visit, at === undefined ? undefined : Math.max(0, at - visit.started));
  }
  function focusSecond(n: number) {
    setSecond(n);
    if (filter !== 'all') setLimit(12);
    if (video.current?.getAttribute('src') && Number.isFinite(video.current.duration))
      video.current.currentTime = n;
  }
  function preview() {
    const v = video.current!;
    if (!v.getAttribute('src')) v.src = film.url;
    v.currentTime = second;
    void v.play().catch(() => {});
  }
  const [limit, setLimit] = useState(12);
  return (
    <>
      <div class="film-tabs" aria-label="Video del proyecto" role="group">
        {films.map((f) => (
          <button
            key={f.id}
            aria-pressed={id === f.id}
            onClick={() => {
              setId(f.id);
              setSecond(undefined);
              setFilter('all');
              setLimit(12);
            }}
          >
            <Tile page={f.id} />
            <span>
              {f.name}
              <small>{f.duration}</small>
            </span>
          </button>
        ))}
      </div>
      <div class="stats">
        <Stat
          label="Inicios de video"
          value={total}
          hint="Sesiones con reproducción"
          icon={<CirclePlay />}
        />
        <Stat
          label="Tiempo medio"
          value={time(avg(watches, (w) => w.total))}
          hint="Tiempo real, incluidas repeticiones"
          icon={<Clock3 />}
        />
        <Stat
          label="Cobertura media"
          value={
            Math.min(
              100,
              pct(
                avg(watches, (w) => w.distinct),
                ms,
              ),
            ) + ' %'
          }
          hint="Fragmentos únicos reproducidos"
          icon={<ChartNoAxesCombined />}
        />
        <Stat
          label="Vieron al menos el 95 %"
          value={pct(complete, total) + ' %'}
          hint={complete + ' de ' + total + ' sesiones'}
          icon={<CircleCheck />}
        />
      </div>
      <section class="card">
        <Header title="Retención segundo a segundo" note={film.name + ' · ' + film.title}>
          <span class="badge">{advancing} con saltos</span>
        </Header>
        <div class="film-layout">
          <div>
            <div class="key">
              <span>
                <i class="point" />
                Vieron el segundo
              </span>
              <span>
                <i class="point coral" />
                Último tramo visto
              </span>
            </div>
            <div
              class="histogram"
              onPointerMove={(e) => {
                if (e.pointerType === 'mouse' && e.buttons === 1) {
                  const rect = e.currentTarget.getBoundingClientRect();
                  focusSecond(
                    Math.max(
                      0,
                      Math.min(
                        retention.length - 1,
                        Math.floor(((e.clientX - rect.left) * retention.length) / rect.width),
                      ),
                    ),
                  );
                }
              }}
            >
              {retention.map((hits, n) => (
                <button
                  aria-label={asTime(n * 1000) + ' · ' + hits + ' vistas · ' + drops[n] + ' salidas'}
                  tabIndex={-1}
                  key={n}
                  title={asTime(n * 1000) + ' · ' + hits + ' vistas · ' + drops[n] + ' salidas'}
                  class={second === n ? 'picked' : ''}
                  onClick={() => focusSecond(n)}
                >
                  <span style={{ height: pct(hits, total) + '%' }} />
                  <i style={{ height: pct(drops[n], total) + '%' }} />
                </button>
              ))}
              {!total && <div class="no-film">Aún no hay reproducciones de este video.</div>}
            </div>
            <input
              type="range"
              aria-label="Segundo del video"
              aria-valuetext={
                asTime(second * 1000) +
                ', ' +
                retention[second] +
                ' vistas y ' +
                drops[second] +
                ' salidas'
              }
              min={0}
              max={retention.length - 1}
              value={second}
              onInput={(e) => focusSecond(Number(e.currentTarget.value))}
            />
            <div class="seconds">
              {[0, 0.25, 0.5, 0.75, 1].map((p) => (
                <span key={p}>{asTime(ms * p)}</span>
              ))}
            </div>
            <div class="scrub-info">
              <div class="stepper">
                <button
                  class="icon"
                  aria-label="Segundo anterior"
                  onClick={() => focusSecond(second - 1)}
                  disabled={!second}
                >
                  <ChevronLeft size={16} />
                </button>
                <b>{asTime(second * 1000)}</b>
                <button
                  class="icon"
                  aria-label="Segundo siguiente"
                  onClick={() => focusSecond(second + 1)}
                  disabled={second === retention.length - 1}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
              <span>
                <b>{retention[second]}</b> de {total} lo vieron
              </span>
              <span>
                <b>{drops[second]}</b> {drops[second] === 1 ? 'salida' : 'salidas'}
              </span>
            </div>
          </div>
          <div class="moment">
            <video
              ref={video}
              poster={film.poster}
              key={film.id}
              controls
              playsInline
              preload="none"
              aria-label={film.title}
            >
              <track
                kind="captions"
                srcLang="es"
                label="Español"
                src={'/media/' + id + '/sonido.vtt'}
              />
            </video>
            <button class="primary" onClick={preview}>
              <Play size={16} /> Ver a partir de {asTime(second * 1000)}
            </button>
          </div>
        </div>
        <p class="note">
          Cada barra azul cuenta sesiones distintas que reprodujeron parte de ese segundo. El coral
          marca la última posición reproducida al dejar el video incompleto. Una salida puede tener
          varias causas. Los saltos, la inactividad y el avance automático no suman tiempo visto.
        </p>
      </section>
      <section class="card">
        <Header
          title="Tramos por sesión"
          note="Los huecos son tramos sin reproducir. Filtra por el segundo seleccionado y abre una sesión para ver lo que ocurrió en ese momento."
        />
        {total > 0 && (
          <div class="map-tabs moment-filter" role="group" aria-label="Sesiones por segundo">
            {(
              [
                ['all', 'Todas', total],
                ['watched', 'Vieron ' + stamp, retention[second]],
                ['exit', 'Salieron en ' + stamp, drops[second]],
              ] as const
            ).map(([key, label, n]) => (
              <button
                key={key}
                aria-pressed={filter === key}
                onClick={() => {
                  setFilter(key);
                  setSecond(second);
                  setLimit(12);
                }}
              >
                {label} <strong>· {n}</strong>
              </button>
            ))}
          </div>
        )}
        {!total && <Empty>Los recorridos aparecerán aquí cuando alguien pulse «Ver video».</Empty>}
        {total > 0 && !filtered.length && (
          <Empty>
            {filter === 'exit'
              ? 'Ninguna sesión terminó el video en este punto.'
              : 'Ninguna sesión reprodujo este segundo.'}{' '}
            Prueba con otro punto de la gráfica.
          </Empty>
        )}
        {filtered.slice(0, limit).map((w) => (
          <button key={w.s.id} class="segments" onClick={() => openSession(w)}>
            <span>
              <b>#{w.s.name}</b>
              <small>{fullDate(w.s.started)}</small>
            </span>
            <span class="ranges">
              {w.ranges.map(([a, b], i) => (
                <i
                  key={i}
                  style={{
                    left: Math.min(100, (a * 100) / ms) + '%',
                    width: Math.max(0.3, (Math.min(ms - a, b - a) * 100) / ms) + '%',
                  }}
                />
              ))}
              {filter !== 'all' && (
                <span
                  class="range-marker"
                  style={{ left: Math.min(99.7, (100 * (second * 1000 + 500)) / ms) + '%' }}
                />
              )}
            </span>
            <span>
              <b>{time(w.total)}</b>
              <small>{pct(w.distinct, ms)} % único</small>
            </span>
            <span>
              {w.complete
                ? '≥ 95 % visto'
                : w.ended
                  ? 'Llegó al final'
                  : w.ongoing
                    ? 'En curso'
                    : w.exit
                      ? 'Último ' + asTime(w.exit)
                      : 'Sin avance'}
            </span>
            <ChevronRight size={16} />
          </button>
        ))}
        {filtered.length > limit && (
          <button class="text" onClick={() => setLimit(limit + 12)}>
            Cargar más sesiones
          </button>
        )}
      </section>
    </>
  );
}
