import { useMemo, useRef, useState } from 'preact/hooks';
import {
  ChartNoAxesCombined,
  ChevronRight,
  Clock3,
  Download,
  Eye,
  Film,
  TestTubeDiagonal,
} from 'lucide-preact';
import {
  DAY,
  dayNumber,
  labels,
  pageAreas,
  sources,
  devices,
  type DailyCounts,
  type Route,
  type PageCounts,
} from '../analytics/model';
import { routes, areaName } from './content';
import { filmFor } from './catalog';
import { time, pct, sum } from './stats';
import { Header, Stat, Tile, Meter, Empty } from './ui';

const openings = (n: number) => n + (n === 1 ? ' apertura' : ' aperturas');
const clicks = (n: number) => n + (n === 1 ? ' clic' : ' clics');
const categories: Record<string, string> = {
  pdf: 'Descargar CV',
  'action-read': 'Abrir lector de CV',
  'action-github': 'GitHub',
  'action-linkedin': 'LinkedIn',
  'action-external': 'Ir al sitio del proyecto',
  'action-navigation': 'Navegación y fichas',
  'action-gallery': 'Galería',
  'action-video': 'Controles de video',
  'action-demo': 'Demos',
  'action-other': 'Otros clics',
};
const displayDate = new Intl.DateTimeFormat('es-CO', {
  day: 'numeric',
  month: 'short',
  timeZone: 'America/Bogota',
});
function combine(rows: (PageCounts | undefined)[]) {
  const out: PageCounts = {};
  for (const row of rows)
    for (const [name, n] of Object.entries(row ?? {})) out[name] = (out[name] || 0) + n;
  return out;
}
function Bars({ items, base, empty }: { items: [string, number][]; base: number; empty?: string }) {
  if (empty && !items.some(([, n]) => n)) return <Empty>{empty}</Empty>;
  return (
    <div class="bars">
      {items.map(([label, n]) => (
        <div key={label}>
          <div>
            <span>{label}</span>
            <b>
              {n} <small>· {pct(n, base)} %</small>
            </b>
          </div>
          <Meter n={n} total={base} />
        </div>
      ))}
    </div>
  );
}
function groups(data: PageCounts, labels: Record<string, string>, prefix = ''): [string, number][] {
  const entries: [string, number][] = Object.entries(labels).map(([key, label]) => [
    label,
    data[prefix + key] || 0,
  ]);
  return entries.filter(([, n]) => n).sort((a, b) => b[1] - a[1]);
}

function Activity({ series }: { series: { date: string; opens: number; pdf: number }[] }) {
  const [highlight, select] = useState<number>();
  const active = series[highlight ?? series.length - 1] ?? series.at(-1)!;
  const top = Math.max(1, ...series.map((item) => item.opens));
  return (
    <section class="card">
      <Header
        title="Aperturas por día"
        note="Cada carga de una página cuenta una vez. Una persona puede generar varias aperturas."
      />
      <div class="count-key">
        <b>{active.date}</b>
        <span>{openings(active.opens)}</span>
        <span>{clicks(active.pdf)} en el PDF</span>
      </div>
      <div class="day-chart" role="group" aria-label="Actividad por día">
        {series.map((item, i) => (
          <button
            type="button"
            key={item.date}
            aria-label={
              item.date + ', ' + openings(item.opens) + ', ' + clicks(item.pdf) + ' en el PDF'
            }
            aria-pressed={item === active}
            onPointerEnter={() => select(i)}
            onClick={() => select(i)}
            onFocus={() => select(i)}
          >
            <i style={{ height: Math.max(1, Math.round((item.opens * 100) / top)) + '%' }} />
          </button>
        ))}
      </div>
      <div class="day-labels">
        <span>{series[0].date}</span>
        {series.length > 1 && <span>{series.at(-1)!.date}</span>}
      </div>
    </section>
  );
}

type Props = { counts: DailyCounts; days: number; updated: number; example: () => void };
export function General({ counts, days, updated, example }: Props) {
  const [route, setRoute] = useState<Route>('home');
  const picker = useRef<HTMLSelectElement>(null);
  const today = dayNumber(updated);
  const dates = useMemo(
    () => Array.from({ length: days }, (_, n) => today - days + n + 1),
    [today, days],
  );
  const pages = useMemo(
    () =>
      routes
        .map((page) => ({ page, data: combine(dates.map((d) => counts['d' + d]?.[page])) }))
        .sort((a, b) => (b.data.opens || 0) - (a.data.opens || 0)),
    [dates, counts],
  );
  const all = combine(pages.map((p) => p.data)),
    total = all.opens || 0;
  const series = dates.map((d) => {
    const day = Object.values(counts['d' + d] ?? {});
    return {
      date: displayDate.format(d * DAY + 12 * 3600000),
      opens: sum(day, (v) => v?.opens || 0),
      pdf: sum(day, (v) => v?.pdf || 0),
    };
  });
  const current = pages.find((p) => p.page === route)!.data;
  const film = filmFor(route);
  const blocks = pageAreas(route);
  if (film) blocks.push(...film.slides.map((_, i) => 'slide-' + (i + 1)));
  function inspect(page: Route) {
    setRoute(page);
    picker.current?.focus({ preventScroll: true });
    picker.current?.closest('section')?.scrollIntoView({ block: 'start' });
  }
  const sourcesOfEntry = groups(all, sources, 'source-').filter(
    ([label]) => label !== sources.internal,
  );
  const entries = sum(sourcesOfEntry, ([, n]) => n);
  return (
    <>
      {total === 0 && (
        <div class="card onboarding">
          <span>
            <ChartNoAxesCombined size={30} />
          </span>
          <div>
            <h2>Aún no hay aperturas en este período.</h2>
            <p>
              Las estadísticas generales se suman por página y día. Tu actividad como administrador
              queda excluida.
            </p>
          </div>
          <button class="primary" onClick={example}>
            Explorar ejemplo <ChevronRight size={17} />
          </button>
        </div>
      )}
      <div class="stats">
        <Stat
          label="Aperturas"
          value={total}
          hint={entries + ' desde fuera o sin referencia'}
          icon={<Eye />}
        />
        <Stat
          label="Tiempo activo"
          value={time(total ? ((all.active || 0) * 1000) / total : 0)}
          hint="Promedio por apertura"
          icon={<Clock3 />}
        />
        <Stat
          label="Reproducciones"
          value={all.plays || 0}
          hint={time((all.watched || 0) * 1000) + ' de video en total'}
          icon={<Film />}
        />
        <Stat
          label="Clics en el PDF"
          value={all.pdf || 0}
          hint={openings(pages.find((p) => p.page === 'cv')?.data.opens || 0) + ' del lector'}
          icon={<Download />}
        />
      </div>
      <div class="grid-split">
        <Activity key={days} series={series} />
        <section class="card">
          <Header title="Origen de las entradas" note="Se excluyen los enlaces internos." />
          <Bars items={sourcesOfEntry} base={entries} empty="Sin entradas externas en este período." />
          <h3 class="screen-heading">Dispositivos por apertura</h3>
          <Bars
            items={groups(all, devices, 'device-')}
            base={total}
            empty="Sin dispositivos registrados."
          />
        </section>
      </div>
      <section class="card count-table">
        <Header
          title="Páginas del portafolio"
          note="Abre una fila para ver sus secciones y acciones. El tiempo medio se calcula por apertura."
        />
        <div class="project-table">
          <div class="pt-header">
            <span>Página</span>
            <span>Aperturas</span>
            <span>Tiempo</span>
            <span>Hasta el 75 %</span>
            <span>Clics</span>
            <span>Video</span>
            <span>Demo</span>
          </div>
          {pages.map(({ page, data }) => (
            <button
              class="pt-row"
              key={page}
              onClick={() => inspect(page)}
              aria-pressed={page === route}
            >
              <span>
                <Tile page={page} />
                <strong>{labels[page]}</strong>
              </span>
              <span data-label="Aperturas">{data.opens || 0}</span>
              <span data-label="Tiempo">
                {time(data.opens ? ((data.active || 0) * 1000) / data.opens : 0)}
              </span>
              <span data-label="Hasta 75 %">{pct(data['reach-75'] || 0, data.opens || 0)} %</span>
              <span data-label="Clics">{data.clicks || 0}</span>
              <span data-label="Video">{filmFor(page) ? data.plays || 0 : '—'}</span>
              <span data-label="Demo">{filmFor(page) ? data.demo || 0 : '—'}</span>
              <ChevronRight size={17} />
            </button>
          ))}
        </div>
        <p class="note">
          Video y demo cuentan las aperturas que tuvieron esa interacción. Los avances automáticos
          quedan fuera.
        </p>
      </section>
      <section class="card count-detail">
        <Header
          title="Interacción por página"
          note={openings(current.opens || 0) + ' · ' + clicks(current.clicks || 0)}
        >
          <select
            ref={picker}
            value={route}
            aria-label="Página del informe general"
            onChange={(e) => setRoute(e.currentTarget.value as Route)}
          >
            {routes.map((p) => (
              <option key={p} value={p}>
                {labels[p]}
              </option>
            ))}
          </select>
        </Header>
        <div class="grid-half">
          <div>
            <h3>Secciones en pantalla</h3>
            <Bars
              items={blocks.map((id) => [areaName(route, id), current['seen-' + id] || 0])}
              base={current.opens || 0}
              empty="Todavía no se han registrado secciones visibles."
            />
            <p class="note">
              Al menos un segundo con el 35 % visible. Mide exposición, aunque el texto puede no haberse
              leído.
            </p>
          </div>
          <div>
            <h3>Acciones</h3>
            <Bars
              items={groups(current, categories)}
              base={current.clicks || 0}
              empty="Sin clics registrados en esta página."
            />
            <h3>Profundidad</h3>
            <Bars
              items={[25, 50, 75, 90, 100].map((n) => [
                'Hasta el ' + n + ' %',
                current['reach-' + n] || 0,
              ])}
              base={current.opens || 0}
            />
          </div>
        </div>
        {film && (
          <div class="count-film">
            <h3>Retención de video · {film.name}</h3>
            <p>
              {openings(current.plays || 0)} con reproducción ·{' '}
              {time(current.plays ? ((current.watched || 0) * 1000) / current.plays : 0)} de media ·{' '}
              {current.finished || 0} {current.finished === 1 ? 'llegó' : 'llegaron'} al final
            </p>
            <div class="clip-parts">
              {Array.from({ length: 10 }, (_, i) => {
                const n = current['video-' + i] || 0;
                return (
                  <div key={i}>
                    <span>
                      {i * 10}–{(i + 1) * 10} %
                    </span>
                    <Meter n={n} total={current.plays || 0} />
                    <b>{n}</b>
                  </div>
                );
              })}
            </div>
            <p class="note">
              Aperturas en las que se reprodujo parte de cada tramo. Saltar hacia delante no suma los
              tramos omitidos.
            </p>
          </div>
        )}
      </section>
      <div class="summary-help">
        <p>
          Las cifras generales no identifican a personas ni enlazan visitas. Para ver la secuencia de
          acciones de quienes la autorizaron, abre «Recorridos compartidos».
        </p>
        {total > 0 && (
          <button class="text" onClick={example}>
            <TestTubeDiagonal size={15} /> Explorar ejemplo
          </button>
        )}
      </div>
    </>
  );
}
