import { useMemo, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import {
  ChartSpline,
  Eye,
  LayoutGrid,
  Route as RouteIcon,
  Video,
  FileDown,
  CircleHelp,
  Radio,
  Search,
  X,
  TestTubeDiagonal,
  ChevronRight,
  ChartNoAxesCombined,
} from 'lucide-preact';
import { devices, labels, type Route, type View, type DailyCounts } from '../analytics/model';
import { General } from './general';
import { byDay, clock, time, visitsOf, fullDate, routeOf, mergeParts, type Visit } from './stats';
import { Content, Projects, routes } from './content';
import { Header, Rows } from './ui';
import { Overview } from './overview';
import { Videos } from './videos';
import { Replay } from './replay';
import { examples } from './example';

const tabs = [
  ['overview', 'Resumen', ChartSpline],
  ['projects', 'Proyectos', LayoutGrid],
  ['content', 'Interacción', Eye],
  ['videos', 'Videos', Video],
  ['journeys', 'Recorridos', RouteIcon],
] as const;
type Tab = (typeof tabs)[number][0];
const clean = (key: string) =>
  key
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
function download(visits: Visit[], demo: boolean) {
  const values = [
    [
      'Inicio en Bogotá',
      'Navegador',
      'Dispositivo',
      'Recorrido',
      'Activo (s)',
      'Máximo visible (%)',
      'Clics',
      'Video (s)',
      'Solicitudes de CV',
    ],
    ...visits.map((s) => [
      fullDate(s.started),
      s.name,
      devices[s.first.device],
      routeOf(s),
      Math.round(s.active / 1000),
      s.depth,
      s.clicks,
      Math.round(s.watch / 1000),
      s.downloads,
    ]),
  ];
  const body = values
    .map((row) => row.map((x) => '"' + String(x).replaceAll('"', '""') + '"').join(','))
    .join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\uFEFF', body], { type: 'text/csv;charset=utf-8;' }));
  a.download =
    (demo ? 'ejemplo-' : '') + 'recorridos-' + new Date().toISOString().slice(0, 10) + '.csv';
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
type Props = {
  rows: View[];
  totals: DailyCounts;
  updated: number;
  error: string;
  trigger: ComponentChildren;
};
export function Dashboard({ rows, totals, updated, error, trigger }: Props) {
  const [browse, setBrowse] = useState(false);
  const [tab, setTab] = useState<Tab>('overview');
  const [days, setDays] = useState(7),
    [device, setDevice] = useState('all');
  const [route, setRoute] = useState<Route>('home'),
    [reader, setReader] = useState<{ visit: Visit; startAt?: number }>();
  const [filter, setFilter] = useState('all'),
    [action, setAction] = useState('all');
  const [needle, search] = useState(''),
    [limit, setLimit] = useState(15);
  const [demo, simulate] = useState<View[]>();
  const general = !demo && !browse;
  const shown = useMemo(() => demo || mergeParts(rows), [demo, rows]);
  const views = useMemo(
    () =>
      shown.filter(
        (v) =>
          (device === 'all' || v.device === device) &&
          (days === 1
            ? Math.floor(v.started / 3600000) >= Math.floor(updated / 3600000) - 23
            : byDay(v.started) >= byDay(updated) - days + 1),
      ),
    [days, device, shown, updated],
  );
  const visits = useMemo(() => visitsOf(views), [views]);
  const shared = {
    views,
    visits,
    now: updated,
    explore: (visit: Visit, startAt?: number) => setReader({ visit, startAt }),
  };
  const matching = useMemo(
    () =>
      visits.filter(
        (s) =>
          (filter === 'all' || s.views.some((v) => v.page === filter)) &&
          (action === 'all' ||
            (action === 'cv' && s.downloads) ||
            (action === 'video' && s.played) ||
            (action === 'demo' && s.demo) ||
            (action === 'read' && s.views.some((v) => v.page === 'cv')) ||
            (action === 'exit' && s.pages === 1)) &&
          (!needle || clean('#' + s.name + ' ' + routeOf(s)).includes(clean(needle.trim()))),
      ),
    [visits, filter, action, needle],
  );
  function move(key: Tab) {
    setTab(key);
    setLimit(15);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  function journeys(page?: Route, user = '') {
    search(user);
    setAction('all');
    setFilter(page || 'all');
    move('journeys');
  }
  function toggleDemo() {
    simulate(demo ? undefined : examples(Date.now()));
    setDevice('all');
    setDays(7);
    setReader(undefined);
    setRoute('home');
    setFilter('all');
    setAction('all');
    search('');
    move('overview');
  }
  const empty = shown.length === 0 && !demo;
  return (
    <main class="wrap dashboard">
      <div class="heading">
        <div>
          <h1>
            Actividad del portafolio<span>.</span>
          </h1>
          <div class="stamp">
            {demo ? (
              <>
                <TestTubeDiagonal size={15} /> Ejemplo local · Datos simulados
              </>
            ) : (
              <>
                <i class={error ? 'warn' : ''} />{' '}
                {error ? 'Actualización pendiente' : 'Actualizado a las ' + clock(updated)} · Bogotá{' '}
                {trigger}
              </>
            )}
          </div>
        </div>
        <div class="filters">
          {!general && (
            <select
              value={device}
              onChange={(e) => setDevice(e.currentTarget.value)}
              aria-label="Dispositivo"
            >
              <option value="all">Todos los dispositivos</option>
              {Object.entries(devices).map(([key, val]) => (
                <option key={key} value={key}>
                  {val}
                </option>
              ))}
            </select>
          )}
          <select
            value={days}
            aria-label="Período"
            onChange={(e) => setDays(Number(e.currentTarget.value))}
          >
            <option value="1">{general ? 'Hoy' : 'Últimas 24 horas'}</option>
            <option value="7">Últimos 7 días</option>
            <option value="30">Últimos 30 días</option>
          </select>
        </div>
      </div>
      {error && (
        <p class="error alert" role="alert">
          {error}
        </p>
      )}
      {demo && (
        <div class="test-banner">
          <strong>Estás explorando datos de ejemplo</strong>
          <button class="text" onClick={toggleDemo}>
            Volver a datos reales <X size={16} />
          </button>
        </div>
      )}
      {!demo && (
        <div class="map-tabs scope-tabs" role="group" aria-label="Datos del panel">
          <button aria-pressed={general} onClick={() => setBrowse(false)}>
            Estadísticas generales
          </button>
          <button aria-pressed={browse} onClick={() => setBrowse(true)}>
            Recorridos compartidos
          </button>
        </div>
      )}
      {general ? (
        <General counts={totals} days={days} updated={updated} example={toggleDemo} />
      ) : (
        <>
          {!demo && (
            <p class="shared-note">
              Solo aparecen las visitas de quienes activaron «Compartir mi recorrido». Evita sumar estas
              cifras a las estadísticas generales porque pueden incluir las mismas visitas.
            </p>
          )}
          <nav class="dash-nav" aria-label="Informes">
            {tabs.map(([k, label, Icon]) => (
              <button key={k} aria-current={tab === k ? 'page' : undefined} onClick={() => move(k)}>
                <Icon size={17} />
                {label}
              </button>
            ))}
          </nav>
          {empty && tab === 'overview' && (
            <div class="card onboarding">
              <span>
                <ChartNoAxesCombined size={30} />
              </span>
              <div>
                <h2>Aún no hay recorridos compartidos.</h2>
                <p>Aquí aparecerán las visitas con la opción de compartir el recorrido activada.</p>
              </div>
              <button class="primary" onClick={toggleDemo}>
                Explorar ejemplo <ChevronRight size={17} />
              </button>
            </div>
          )}
          {!empty && views.length === 0 && (
            <div class="test-banner">
              <p>No hay visitas para estos filtros.</p>
              <button
                class="text"
                onClick={() => {
                  setDays(30);
                  setDevice('all');
                }}
              >
                Ver los últimos 30 días
              </button>
            </div>
          )}
          {tab === 'overview' && <Overview {...shared} days={days} all={() => journeys()} />}
          {tab === 'projects' && (
            <Projects
              {...shared}
              open={(r) => {
                setRoute(r);
                move('content');
              }}
            />
          )}
          {tab === 'content' && (
            <Content views={views} route={route} select={setRoute} journeys={journeys} />
          )}
          {tab === 'videos' && <Videos {...shared} />}
          {tab === 'journeys' && (
            <section class="card journeys">
              <Header
                title="Recorridos"
                note={
                  matching.length +
                  ' sesiones · ' +
                  time(matching.reduce((n, v) => n + v.active, 0)) +
                  ' de actividad'
                }
              >
                <button
                  class="outline"
                  disabled={!matching.length}
                  onClick={() => download(matching, !!demo)}
                >
                  <FileDown size={16} /> Exportar CSV
                </button>
              </Header>
              <div class="searchbar">
                <label>
                  <Search size={17} />
                  <input
                    type="search"
                    aria-label="Buscar recorrido"
                    placeholder="Visitante o página"
                    value={needle}
                    onInput={(e) => {
                      search(e.currentTarget.value);
                      setLimit(15);
                    }}
                  />
                </label>
                <select
                  aria-label="Página visitada"
                  value={filter}
                  onChange={(e) => setFilter(e.currentTarget.value)}
                >
                  <option value="all">Todas las páginas</option>
                  {routes.map((r) => (
                    <option key={r} value={r}>
                      {labels[r]}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Acción"
                  value={action}
                  onChange={(e) => setAction(e.currentTarget.value)}
                >
                  <option value="all">Cualquier acción</option>
                  <option value="video">Vieron video</option>
                  <option value="demo">Usaron una demo</option>
                  <option value="cv">Solicitaron el PDF</option>
                  <option value="read">Abrieron el CV</option>
                  <option value="exit">Una sola página</option>
                </select>
              </div>
              <Rows {...shared} visits={matching.slice(0, limit)} />
              {limit < matching.length && (
                <button class="outline more" onClick={() => setLimit(limit + 15)}>
                  Ver más recorridos
                </button>
              )}
            </section>
          )}
        </>
      )}
      <footer class="dash-foot">
        <details>
          <summary>
            <CircleHelp size={15} /> Cómo se mide
          </summary>
          <p>
            Cada apertura de una página suma una vista en las estadísticas generales. Se agrupan por día
            en hora de Bogotá. Solo los recorridos compartidos permiten distinguir navegadores. Una
            persona puede usar varios o compartir uno. Una sesión agrupa páginas del mismo navegador y
            se renueva tras 30 minutos sin actividad. Se suman tiempos por página mientras está en
            primer plano y hay actividad en los últimos 60 segundos o un video visible en reproducción.
            Una pestaña abierta sin interacción deja de sumar.
          </p>
          <p>
            La profundidad es el punto más bajo visible, incluido el primer pantallazo. La vista previa
            silenciosa se mide aparte. Los clics del CV indican intención de descargar. No se puede
            observar el PDF fuera del sitio ni inferir por qué terminó una visita.
          </p>
          <p>
            <Radio size={14} /> Actualización cada 20 segundos mientras el panel esté visible. La sesión
            se marca activa con datos de los últimos 35 segundos. Los recorridos de más de 30 días se
            limpian al entrar. La medición de este navegador se desactiva al acceder como administrador.
          </p>
        </details>
        {!general && !demo && (!empty || tab !== 'overview') && (
          <button class="text" onClick={toggleDemo}>
            <TestTubeDiagonal size={15} /> Explorar ejemplo
          </button>
        )}
      </footer>
      {reader && (
        <Replay
          visit={reader.visit}
          startAt={reader.startAt}
          close={() => setReader(undefined)}
          others={() => {
            setReader(undefined);
            journeys(undefined, reader.visit.name);
          }}
        />
      )}
    </main>
  );
}
