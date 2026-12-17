import type { User } from '@firebase/auth';
import { endpoint, safeRequest } from '../analytics/firebase';
import { RETENTION, labels, devices, sources, type View, type Trace } from '../analytics/model';

export class Forbidden extends Error {}
type Row = Omit<View, 'id'>;
type Rows = Record<string, Row>;
async function query(user: User, params: Record<string, string>): Promise<Rows> {
  const url = endpoint(await user.getIdToken(), '', { orderBy: '"updated"', ...params });
  const res = await fetch(url, { ...safeRequest, signal: AbortSignal.timeout(25000) });
  if ([401, 403].includes(res.status)) throw new Forbidden('Acceso restringido');
  if (!res.ok) throw Error('No se pudieron consultar las visitas.');
  return (await res.json()) ?? {};
}

// El día 31 se excluye de las consultas. La cuenta administradora hace la limpieza
// al abrir el panel, en lotes pequeños y sin descargar el histórico completo.
export async function prune(user: User) {
  const until = String(Date.now() - RETENTION - 1);
  for (;;) {
    const old = await query(user, { endAt: until, limitToFirst: '150' });
    const keys = Object.keys(old).filter((k) => /^[a-f0-9]{32}$/.test(k));
    if (!keys.length) return;
    const response = await fetch(endpoint(await user.getIdToken(), '', { print: 'silent' }), {
      ...safeRequest,
      method: 'PATCH',
      body: JSON.stringify(Object.fromEntries(keys.map((k) => [k, null]))),
    });
    if (!response.ok) throw Error('No se pudo completar la limpieza.');
    if (keys.length < 150) return;
  }
}
function normalize(id: string, value: Row): View | undefined {
  if (
    !value ||
    !Object.hasOwn(labels, value.page) ||
    !Object.hasOwn(devices, value.device) ||
    !Object.hasOwn(sources, value.source) ||
    !Number.isFinite(value.started) ||
    !Number.isFinite(value.updated)
  )
    return;
  const events: Trace[] = Object.values(value.events ?? {}).filter(
    (e) => e && Number.isFinite(e.t) && typeof e.k === 'string',
  );
  if (!events.length) return;
  return { ...value, id, sections: value.sections || {}, events };
}
export async function loadViews(user: User, existing: View[] = []) {
  const cutoff = Date.now() - RETENTION;
  const latest = existing.reduce((max, v) => Math.max(max, v.updated - 2000), cutoff);
  const result = new Map(existing.filter((v) => v.updated >= cutoff).map((v) => [v.id, v]));
  let end: number | undefined;
  while (true) {
    const rows = await query(user, {
      startAt: String(latest),
      ...(end !== undefined ? { endAt: String(end) } : {}),
      limitToLast: '500',
    });
    const entries = Object.entries(rows);
    for (const [key, row] of entries) {
      const view = normalize(key, row);
      if (view) result.set(key, view);
    }
    if (entries.length < 500) break;
    const oldest = Math.min(...entries.map(([, row]) => row.updated));
    if (end === oldest) {
      const same = await query(user, { equalTo: String(oldest) });
      for (const [key, row] of Object.entries(same)) {
        const view = normalize(key, row);
        if (view) result.set(key, view);
      }
      end = oldest - 1;
    } else end = oldest;
    if (end < latest) break;
  }
  return [...result.values()];
}
