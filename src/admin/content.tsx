import { useState } from 'preact/hooks';
import {
  ArrowRight,
  ChevronRight,
  Eye,
  MousePointerClick,
  ArrowDownToLine,
  Clock3,
} from 'lucide-preact';
import { labels, devices, type Route, type View, pageAreas, isProject } from '../analytics/model';
import { Reference } from './map';
import { films, filmFor } from './catalog';
import { Header, Tile, Stat, Meter, Empty, type Shared } from './ui';
import { avg, count, pct, time, realOpen, withDemo, withPlay, titleOf, indexBy } from './stats';

export function Projects({
  views,
  visits,
  open,
}: {
  views: View[];
  visits: Shared['visits'];
  open: (r: Route) => void;
}) {
  const items = films
    .map((film) => {
      const rows = views.filter((v) => v.page === film.id);
      const reach = visits.filter((s) => s.views.some((v) => v.sections['card-' + film.id] >= 1000));
      const chosen = reach.filter((s) =>
        s.views.some((v) => v.events.some((e) => e.i === 'card-' + film.id && e.k === 'click')),
      );
      const previews = views.filter((v) => v.sections['preview-' + film.id] >= 1000);
      return { film, rows, reach, chosen, previews };
    })
    .sort((a, b) => b.rows.length - a.rows.length);
  return (
    <>
      <section class="card">
        <Header
          title="Fichas de proyecto"
          note="Selecciona un proyecto para consultar sus secciones y zonas de clic."
        />
        <div class="project-table">
          <div class="pt-header">
            <span>Proyecto</span>
            <span>Aperturas</span>
            <span>Visitantes</span>
            <span>Tiempo medio</span>
            <span>Profundidad</span>
            <span>Video</span>
            <span>Demo</span>
          </div>
          {items.map(({ film, rows }) => (
            <button class="pt-row" key={film.id} onClick={() => open(film.id)}>
              <span>
                <Tile page={film.id} />
                <strong>{film.name}</strong>
              </span>
              <span data-label="Aperturas">{rows.filter(realOpen).length}</span>
              <span data-label="Visitantes">{count(rows, (v) => v.uid)}</span>
              <span data-label="Tiempo medio">{time(avg(rows, (v) => v.active))}</span>
              <span data-label="Profundidad">{Math.round(avg(rows, (v) => v.depth))} %</span>
              <span data-label="Video">{rows.filter(withPlay).length}</span>
              <span data-label="Demo">{rows.filter(withDemo).length}</span>
              <ChevronRight size={18} />
            </button>
          ))}
        </div>
        <p class="note">
          El tiempo y la profundidad son promedios por apertura. Video y demo cuentan aperturas con esa
          acción.
        </p>
      </section>
      <div class="grid-half">
        <section class="card">
          <Header
            title="De la tarjeta al proyecto"
            note="Sesiones que tocaron la tarjeta entre las que la tuvieron en pantalla al menos un segundo."
          />
          <div class="bars">
            {items.map(({ film, chosen, reach }) => (
              <div key={film.id}>
                <div>
                  <span>{film.name}</span>
                  <b>
                    {chosen.length} de {reach.length}{' '}
                    <small>· {pct(chosen.length, reach.length)} %</small>
                  </b>
                </div>
                <Meter total={reach.length} n={chosen.length} />
              </div>
            ))}
          </div>
        </section>
        <section class="card">
          <Header
            title="Vistas previas en movimiento"
            note="Avances silenciosos en pantalla, separados del video completo."
          />
          {items.map(({ film, previews }) => (
            <div class="preview-line" key={film.id}>
              <span>{film.name}</span>
              <small>{previews.length} vistas</small>
              <b>{time(avg(previews, (v) => v.sections['preview-' + film.id]))}</b>
            </div>
          ))}
          <p class="note">
            Tiempo medio de exposición mientras se reproduce el avance, incluidas repeticiones.
          </p>
        </section>
      </div>
    </>
  );
}

function Heatmap({ views, route }: { views: View[]; route: Route }) {
  const [surface, setSurface] = useState<'all' | View['device']>('all');
  const points = views
    .filter((v) => surface === 'all' || v.device === surface)
    .flatMap((v) => v.events.filter((e) => e.k === 'click' && e.a !== undefined && e.b !== undefined));
  const cells = Array.from({ length: 16 * 20 }, () => 0);
  for (const p of points) {
    const x = Math.min(15, Math.floor(((p.a || 0) * 16) / 100)),
      y = Math.min(19, Math.floor(((p.b || 0) * 20) / 100));
    cells[y * 16 + x]++;
  }
  const peak = Math.max(...cells, 1);
  return (
    <section class="card">
      <Header title="Zonas de clic" note={points.length + ' clics y toques con posición aproximada'} />
      <div class="map-tabs" role="group" aria-label="Vista de referencia">
        {(['all', 'desktop', 'mobile', 'tablet'] as const).map((item) => (
          <button key={item} aria-pressed={item === surface} onClick={() => setSurface(item)}>
            {item === 'all' ? 'Zonas' : devices[item]}
          </button>
        ))}
      </div>
      {surface === 'all' ? (
        <>
          <div class="heat-row">
            <div class="heat">
              {cells.map((value, i) => (
                <div
                  key={i}
                  class={value ? 'spot' : ''}
                  title={value + ' clics'}
                  style={{ '--heat': String(0.2 + 0.8 * Math.sqrt(value / peak)) }}
                />
              ))}
              {!points.length && <span>Sin clics registrados</span>}
            </div>
            <div class="heat-label">
              {[0, 25, 50, 75, 100].map((n) => (
                <span key={n}>{n} %</span>
              ))}
            </div>
          </div>
          <div class="scale">
            <span>Menos</span>
            <i />
            <span>Más</span>
          </div>
          <p class="note">
            Selecciona un dispositivo para situar los clics en una vista de referencia de esta página.
          </p>
        </>
      ) : (
        <>
          <Reference page={route} device={surface} points={points} />
          <p class="note">
            Los puntos representan posiciones aproximadas. El tamaño de la pantalla y los cambios en la
            página pueden desplazar los controles.
          </p>
        </>
      )}
    </section>
  );
}
export const routes: Route[] = ['home', 'profile', 'list', 'cv', ...films.map((f) => f.id)];
export function areaName(page: Route, id: string) {
  if (id.startsWith('slide-') && isProject(page)) {
    const name = filmFor(page)?.slides[Number(id.slice(6)) - 1];
    if (name) return 'Imagen · ' + name;
  }
  return titleOf(id);
}
export function Content({
  views,
  route,
  select,
  journeys,
}: {
  views: View[];
  route: Route;
  select: (r: Route) => void;
  journeys: (r: Route) => void;
}) {
  const rows = views.filter((v) => v.page === route);
  const clicks = rows.flatMap((v) => v.events.filter((e) => e.k === 'click'));
  const top = [...indexBy(clicks, (e) => e.i || 'content')].sort((a, b) => b[1].length - a[1].length);
  const [expanded, setExpanded] = useState(false);
  const ids = pageAreas(route);
  const film = filmFor(route);
  if (film) ids.push(...film.slides.map((_, i) => 'slide-' + (i + 1)));
  return (
    <>
      <div class="picker">
        <label>
          Página
          <select
            value={route}
            onChange={(e) => {
              select(e.currentTarget.value as Route);
              setExpanded(false);
            }}
          >
            {routes.map((id) => (
              <option key={id} value={id}>
                {labels[id]}
              </option>
            ))}
          </select>
        </label>
        <button class="text" onClick={() => journeys(route)}>
          Ver recorridos <ArrowRight size={15} />
        </button>
      </div>
      <div class="stats">
        <Stat
          label="Aperturas"
          value={rows.filter(realOpen).length}
          hint={count(rows, (v) => v.uid) + ' visitantes'}
          icon={<Eye />}
        />
        <Stat
          label="Tiempo activo"
          value={time(avg(rows, (v) => v.active))}
          hint="Promedio en esta página"
          icon={<Clock3 />}
        />
        <Stat
          label="Profundidad media"
          value={Math.round(avg(rows, (v) => v.depth)) + ' %'}
          hint={rows.filter((v) => v.depth >= 95).length + ' llegaron al 95 %'}
          icon={<ArrowDownToLine />}
        />
        <Stat
          label="Clics"
          value={clicks.length}
          hint={
            rows.filter((v) => v.events.some((e) => e.k === 'click')).length +
            ' aperturas con interacción'
          }
          icon={<MousePointerClick />}
        />
      </div>
      <div class="grid-split">
        <section class="card">
          <Header
            title="Secciones en pantalla"
            note="Al menos el 35 % visible durante un segundo acumulado. El tiempo medio se calcula entre quienes la vieron."
          />
          <div class="sectionrow table-caption">
            <span>Sección</span>
            <span>Vistas</span>
            <span>Sin ver</span>
            <span>Media</span>
          </div>
          {ids.map((id) => {
            const seen = rows.filter((r) => r.sections[id] >= 1000);
            return (
              <div key={id} class="sectionrow">
                <div>
                  <span>{areaName(route, id)}</span>
                  <Meter n={seen.length} total={rows.length} />
                </div>
                <b>{seen.length}</b>
                <small>{rows.length - seen.length}</small>
                <span>{time(avg(seen, (v) => v.sections[id]))}</span>
              </div>
            );
          })}
          <p class="note">
            Un bloque en pantalla indica exposición. No permite saber si la persona leyó el texto.
          </p>
        </section>
        <Heatmap key={route} views={rows} route={route} />
      </div>
      <div class="grid-half">
        <section class="card">
          <Header title="Qué tocaron" note="Incluye teclado, enlaces, controles y demos." />
          {top.length === 0 && <Empty>Aún no hay clics registrados.</Empty>}
          <div class="bars">
            {top.slice(0, expanded ? undefined : 8).map(([key, group]) => (
              <div key={key}>
                <div>
                  <span>{areaName(route, key)}</span>
                  <strong>{group.length}</strong>
                </div>
                <Meter n={group.length} total={clicks.length} />
              </div>
            ))}
          </div>
          {top.length > 8 && (
            <button class="text" onClick={() => setExpanded(!expanded)}>
              {expanded ? 'Ver menos' : 'Ver los ' + top.length + ' controles'}
            </button>
          )}
        </section>
        <section class="card">
          <Header
            title="Profundidad de lectura"
            note="Aperturas que alcanzaron cada punto de la página."
          />
          <div class="bars">
            {[10, 25, 50, 75, 90, 100].map((n) => {
              const reached = rows.filter((row) => row.depth >= n).length;
              return (
                <div key={n}>
                  <div>
                    <span>Hasta el {n} %</span>
                    <b>
                      {reached} <small>· {pct(reached, rows.length)} %</small>
                    </b>
                  </div>
                  <Meter n={reached} total={rows.length} />
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </>
  );
}
