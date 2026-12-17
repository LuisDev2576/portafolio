import type { ComponentChildren } from 'preact';
import {
  MousePointerClick,
  Smartphone,
  Monitor,
  Tablet,
  Download,
  Film,
  Activity,
  CirclePlay,
} from 'lucide-preact';
import { asTime, devices, sources, type View, type Route } from '../analytics/model';
import { activeNow, fullDate, routeOf, type Visit, pct, time } from './stats';
import { filmFor } from './catalog';
export type Explore = (s: Visit, startAt?: number) => void;
export type Shared = { visits: Visit[]; views: View[]; explore: Explore; now: number };
export function Tile({ page }: { page: Route }) {
  const f = filmFor(page);
  return (
    <img
      class="tile"
      width="52"
      height="38"
      src={
        f?.src ||
        (page === 'profile' || page === 'cv' ? '/assets/luis-martinez.webp' : '/assets/torsion.webp')
      }
      alt=""
    />
  );
}
export function Header({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children?: ComponentChildren;
}) {
  return (
    <div class="panel-head">
      <div>
        <h2>{title}</h2>
        {note && <p>{note}</p>}
      </div>
      {children}
    </div>
  );
}
export function Meter({ n, total, label }: { n: number; total: number; label?: string }) {
  const value = pct(n, total);
  return (
    <div class="meter" role="img" aria-label={label || value + ' %'}>
      <span style={{ width: Math.min(100, value) + '%' }} />
    </div>
  );
}
export function Stat({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: ComponentChildren;
  hint: string;
  icon?: ComponentChildren;
}) {
  return (
    <div class="card stat">
      <div>
        <span>{label}</span>
        {icon}
      </div>
      <strong>{value}</strong>
      <p>{hint}</p>
    </div>
  );
}
export function Device({ type }: { type: View['device'] }) {
  const Icon = type === 'desktop' ? Monitor : type === 'tablet' ? Tablet : Smartphone;
  return (
    <span class="device" title={devices[type]}>
      <Icon size={16} />
      <span class="sr-only">{devices[type]}</span>
    </span>
  );
}
export function Empty({ children }: { children: ComponentChildren }) {
  return <p class="empty">{children}</p>;
}
export function Rows({ visits, explore, now }: Pick<Shared, 'visits' | 'explore' | 'now'>) {
  if (!visits.length) return <Empty>No hay visitas que coincidan con estos filtros.</Empty>;
  return (
    <div class="visits">
      {visits.map((visit) => {
        const live = visit.views.some((v) => activeNow(v, now));
        return (
          <button class="visit-row" key={visit.id} onClick={() => explore(visit)}>
            <span class="visitor">
              <Device type={visit.first.device} />
              <span>
                <strong>#{visit.name}</strong>
                <small>{sources[visit.first.source]}</small>
              </span>
            </span>
            <span class="walk">
              <strong>{routeOf(visit)}</strong>
              <small>
                {fullDate(visit.started)}
                {live && <b class="live">Activa</b>}
              </small>
            </span>
            <span class="badges">
              {visit.downloads > 0 && (
                <span class="badge">
                  <Download size={13} />
                  CV
                </span>
              )}
              {visit.played && (
                <span class="badge lilac">
                  <Film size={13} />
                  {asTime(visit.watch)}
                </span>
              )}
              {visit.demo && (
                <span class="badge teal">
                  <Activity size={13} />
                  Demo
                </span>
              )}
              {!visit.played && !visit.downloads && !visit.demo && (
                <span class="quiet">
                  {visit.pages} {visit.pages === 1 ? 'página' : 'páginas'}
                </span>
              )}
            </span>
            <span class="counts">
              <strong>{time(visit.active)}</strong>
              <small>
                <MousePointerClick size={14} /> {visit.clicks} clics
              </small>
            </span>
            <span class="arrow" title="Reproducir recorrido">
              <CirclePlay size={21} />
            </span>
          </button>
        );
      })}
    </div>
  );
}
