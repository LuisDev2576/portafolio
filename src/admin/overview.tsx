import { useState } from 'preact/hooks';
import {
  Users,
  Clock3,
  Download,
  Layers3,
  ArrowRight,
  Monitor,
  Smartphone,
  Tablet,
} from 'lucide-preact';
import { DAY, devices, sources, requestedCv, isProject } from '../analytics/model';
import { avg, count, sum, byDay, pct, time, indexBy, activeNow } from './stats';
import { Stat, Header, Rows, Meter, Empty, type Shared } from './ui';

function Trend({ visits, now, days }: Pick<Shared, 'visits' | 'now'> & { days: number }) {
  const [hover, setHover] = useState<number>();
  const hourly = days === 1,
    n = hourly ? 24 : days;
  const key = (t: number) => (hourly ? Math.floor(t / 3600000) : byDay(t));
  const bins = indexBy(visits, (v) => String(key(v.started)));
  const data = Array.from({ length: n }, (_, i) => {
    const k = key(now) - n + 1 + i;
    const day = hourly ? k * 3600000 : k * DAY + 5 * 3600000;
    const label =
      new Intl.DateTimeFormat('es-CO', {
        timeZone: 'America/Bogota',
        ...(hourly ? { hour: '2-digit', hourCycle: 'h23' } : { day: 'numeric', month: 'short' }),
      }).format(day) + (hourly ? ' h' : '');
    const bucket = bins.get(String(k)) || [];
    return { label, total: bucket.length, unique: count(bucket, (v) => v.uid) };
  });
  const peak = Math.max(2, ...data.map((d) => d.total));
  const scale = Math.ceil(peak / 4) * 4;
  const [w, h] = [640, 180],
    x = (i: number) => 10 + (w - 20) * (i / (n - 1)),
    y = (a: number) => h - 8 - ((h - 18) * a) / scale;
  const path = (type: 'unique' | 'total') =>
    data.map((d, i) => (i ? 'L' : 'M') + x(i) + ',' + y(d[type])).join(' ');
  const at = hover !== undefined && data[hover] ? hover : data.length - 1;
  return (
    <section class="card trend">
      <Header
        title="Actividad"
        note={hourly ? 'Sesiones iniciadas por hora' : 'Sesiones iniciadas por día'}
      />
      <div class="chart-head">
        <span>
          <i class="point" />
          Sesiones <b>{data[at].total}</b>
        </span>
        <span>
          <i class="point aqua" />
          Visitantes <b>{data[at].unique}</b>
        </span>
        <strong>{data[at].label}</strong>
      </div>
      <div class="chart">
        <div class="axis">
          {[4, 3, 2, 1, 0].map((t) => (
            <span key={t}>{(t * scale) / 4}</span>
          ))}
        </div>
        <div class="plot">
          <svg viewBox={'0 0 ' + w + ' ' + h} preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="fill" x1="0" x2="0" y1="0" y2="1">
                <stop stop-color="currentColor" stop-opacity=".18" />
                <stop offset="1" stop-color="currentColor" stop-opacity=".01" />
              </linearGradient>
            </defs>
            {[0, 1, 2, 3, 4].map((i) => (
              <path key={i} class="gridline" d={'M0 ' + y((i * scale) / 4) + 'H' + w} />
            ))}
            <path fill="url(#fill)" d={path('total') + 'V' + y(0) + 'H10 Z'} />
            <path class="line" d={path('total')} />
            <path class="line teal" d={path('unique')} />
            <path class="marker" d={'M' + x(at) + ' 2V' + y(0)} />
          </svg>
          <div class="plot-zones">
            {data.map((d, i) => (
              <button
                key={i}
                aria-label={d.label + ', ' + d.total + ' sesiones, ' + d.unique + ' visitantes'}
                title={d.label + ' · ' + d.total + ' sesiones · ' + d.unique + ' visitantes'}
                onPointerEnter={() => setHover(i)}
                onClick={() => setHover(i)}
                onFocus={() => setHover(i)}
                style={{ left: (100 * x(i)) / w + '%', width: Math.min(8, 95 / n) + '%' }}
              >
                {(days === 7 || at === i) && (
                  <>
                    <i style={{ top: (100 * y(d.total)) / h + '%' }} />
                    <i class="aqua" style={{ top: (100 * y(d.unique)) / h + '%' }} />
                  </>
                )}
              </button>
            ))}
          </div>
          <div class="xlabels">
            {[
              ...new Set(
                Array.from({ length: n === 7 ? 7 : 6 }, (_, i) =>
                  Math.round(((n - 1) * i) / (n === 7 ? 6 : 5)),
                ),
              ),
            ].map((i) => (
              <span key={i}>{data[i].label}</span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
export function Overview({
  views,
  visits,
  days,
  now,
  explore,
  all,
}: Shared & { days: number; all: () => void }) {
  const unique = count(visits, (s) => s.uid);
  const returning = [...indexBy(visits, (s) => s.uid).values()].filter(
    (rows) => rows.length > 1,
  ).length;
  const active = count(
    visits.filter((s) => s.views.some((v) => activeNow(v, now))),
    (s) => s.uid,
  );
  const ref = [...indexBy(visits, (v) => v.first.source)].sort((a, b) => b[1].length - a[1].length);
  const social = (i: string) =>
    visits.filter((v) => v.views.some((view) => view.events.some((e) => e.k === 'click' && e.i === i)))
      .length;
  const outcomes: [string, number][] = [
    ['Visitaron un proyecto', visits.filter((v) => v.views.some((row) => isProject(row.page))).length],
    ['Reprodujeron un video', visits.filter((v) => v.played).length],
    ['Probaron una demo', visits.filter((v) => v.demo).length],
    ['Abrieron el perfil', visits.filter((v) => v.views.some((row) => row.page === 'profile')).length],
    [
      'Abrieron el lector del CV',
      visits.filter((v) => v.views.some((row) => row.page === 'cv')).length,
    ],
    ['Solicitaron el PDF', visits.filter((v) => v.downloads).length],
    ['Pulsaron LinkedIn', social('linkedin')],
    ['Pulsaron GitHub', social('github')],
    ['Fueron al sitio de un proyecto', social('external')],
  ];
  const reading = views.filter((v) => v.page === 'cv');
  const pages = Math.max(
    2,
    ...reading.flatMap((v) =>
      Object.keys(v.sections)
        .filter((k) => k.startsWith('reader-'))
        .map((k) => Number(k.slice(7))),
    ),
  );
  const totals = [...indexBy(visits, (s) => s.first.device)];
  return (
    <>
      <div class="stats">
        <Stat
          label="Visitantes"
          value={unique}
          hint={returning + ' con varias sesiones en el período'}
          icon={<Users />}
        />
        <Stat
          label="Sesiones"
          value={visits.length}
          hint={active + ' navegadores activos ahora'}
          icon={<Layers3 />}
        />
        <Stat
          label="Tiempo activo"
          value={time(avg(visits, (v) => v.active))}
          hint="Promedio por sesión"
          icon={<Clock3 />}
        />
        <Stat
          label="Solicitudes del CV"
          value={sum(visits, (s) => s.downloads)}
          hint={
            count(
              visits.filter((v) => v.downloads),
              (s) => s.uid,
            ) + ' navegadores pulsaron descargar'
          }
          icon={<Download />}
        />
      </div>
      <div class="grid-split">
        <Trend visits={visits} now={now} days={days} />
        <section class="card">
          <Header title="Origen de las visitas" note="Primera página de cada sesión" />
          {ref.length === 0 && <Empty>Aún no hay fuentes registradas.</Empty>}
          <div class="bars">
            {ref.map(([key, group]) => (
              <div key={key}>
                <div>
                  <span>{sources[key as keyof typeof sources]}</span>
                  <b>
                    {group.length} <small>· {pct(group.length, visits.length)} %</small>
                  </b>
                </div>
                <Meter n={group.length} total={visits.length} />
              </div>
            ))}
          </div>
          <div class="device-list">
            {(
              [
                ['desktop', Monitor],
                ['mobile', Smartphone],
                ['tablet', Tablet],
              ] as const
            ).map(([key, Icon]) => (
              <div key={key}>
                <span>
                  <Icon size={15} />
                  {devices[key]}
                </span>
                <strong>
                  {pct(totals.find(([t]) => t === key)?.[1].length || 0, visits.length)} %
                </strong>
              </div>
            ))}
          </div>
        </section>
      </div>
      <section class="card">
        <Header title="Últimos recorridos" note="Abre una sesión para explorar cada paso.">
          <button class="text" onClick={all}>
            Ver todos <ArrowRight size={16} />
          </button>
        </Header>
        <Rows visits={visits.slice(0, 5)} now={now} explore={explore} />
      </section>
      <div class="grid-split">
        <section class="card">
          <Header title="Acciones por sesión" note="Una misma sesión puede incluir varias acciones." />
          <div class="outcomes">
            {outcomes.map(([name, n]) => (
              <div key={name}>
                <span>{name}</span>
                <Meter n={n} total={visits.length} />
                <strong>{n}</strong>
                <small>{pct(n, visits.length)} %</small>
              </div>
            ))}
          </div>
        </section>
        <section class="card cv-stats">
          <Header title="Lectura del CV" note="Solo en el lector del portafolio" />
          <div class="duo">
            <div>
              <b>{count(reading, (v) => v.uid)}</b>
              <p>Lectores</p>
            </div>
            <div>
              <b>{time(avg(reading, (v) => v.active))}</b>
              <p>Por apertura</p>
            </div>
          </div>
          <div class="bars">
            {Array.from({ length: pages }, (_, i) => {
              const readers = reading.filter((v) => v.sections['reader-' + (i + 1)] >= 1000);
              return (
                <div key={i}>
                  <div>
                    <span>Página {i + 1}</span>
                    <b>
                      {readers.length}{' '}
                      <small>· {time(avg(readers, (v) => v.sections['reader-' + (i + 1)]))}</small>
                    </b>
                  </div>
                  <Meter n={readers.length} total={reading.length} />
                </div>
              );
            })}
          </div>
          <p>
            Vistas de al menos un segundo y tiempo medio en pantalla. Un clic en descargar no confirma
            que se haya leído el archivo.
          </p>
          <small>
            {views.filter((v) => v.events.some(requestedCv)).length} páginas con solicitud de descarga
          </small>
        </section>
      </div>
    </>
  );
}
