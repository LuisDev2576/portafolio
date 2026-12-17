import type { User } from '@firebase/auth';
import { databaseURL, safeRequest } from '../analytics/database';
import { labels, dayNumber, type Route, type DailyCounts, type PageCounts } from '../analytics/model';
import { Forbidden } from './data';

type Tree = Record<string, Record<string, Record<string, Record<string, number>>>>;
const key = (day: number) => 'd' + day;
const valid = /^d[0-9]{5}$/;
const slot = /^[0-9a-f]{32}$/;

async function get(user: User, params: Record<string, string>) {
  const url = databaseURL('totals', { ...params, auth: await user.getIdToken() });
  const res = await fetch(url, { ...safeRequest, signal: AbortSignal.timeout(20000) });
  if ([401, 403].includes(res.status)) throw new Forbidden();
  if (!res.ok) throw Error('No se pudieron consultar los totales.');
  return (await res.json()) ?? {};
}
async function update(user: User, changes: Record<string, unknown>) {
  const url = databaseURL('totals', { print: 'silent', auth: await user.getIdToken() });
  const res = await fetch(url, {
    ...safeRequest,
    method: 'PATCH',
    body: JSON.stringify(changes),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw Error('No se pudieron consolidar los totales.');
}

export async function pruneCounts(user: User) {
  const first = key(dayNumber(Date.now()) - 29);
  const days = Object.keys(await get(user, { shallow: 'true' })).filter(
    (d) => valid.test(d) && d < first,
  );
  if (days.length) await update(user, Object.fromEntries(days.map((d) => [d, null])));
}

// Cada aporte es independiente. El propietario los consolida sin descargar
// eventos individuales, identificadores de visitantes ni horas de visita.
export async function loadCounts(user: User, existing: DailyCounts = {}): Promise<DailyCounts> {
  const today = dayNumber(Date.now()),
    first = key(today - 29);
  const previous = Object.fromEntries(
    Object.entries(existing).filter(([d]) => d >= first && d < key(today - 1)),
  );
  const tree: Tree = await get(user, {
    orderBy: '"$key"',
    startAt: JSON.stringify(Object.keys(existing).length ? key(today - 1) : first),
    endAt: JSON.stringify(key(today)),
  });
  const days: DailyCounts = { ...previous };
  const merge: Record<string, unknown> = {};
  let capacity = 800;
  for (const [d, pages] of Object.entries(tree)) {
    if (!valid.test(d)) continue;
    const day: DailyCounts[string] = {};
    days[d] = day;
    for (const [route, metrics] of Object.entries(pages)) {
      if (!Object.hasOwn(labels, route)) continue;
      const values: PageCounts = {};
      day[route as Route] = values;
      for (const [k, entries] of Object.entries(metrics)) {
        if (!/^[a-z0-9-]+$/.test(k)) continue;
        const pending = Object.entries(entries).filter(
          ([name, n]) => slot.test(name) && Number.isSafeInteger(n) && n > 0,
        );
        const sum = pending.reduce((total, [, n]) => total + n, 0);
        values[k] = (entries.sum ?? 0) + sum;
        if (!capacity || pending.length < (d === key(today) ? 8 : 1)) continue;
        const part = pending.slice(0, capacity);
        capacity -= part.length;
        const path = d + '/' + route + '/' + k + '/';
        merge[path + 'sum'] = { '.sv': { increment: part.reduce((s, [, n]) => s + n, 0) } };
        for (const [name] of part) merge[path + name] = null;
      }
    }
  }
  // El incremento y el borrado son atómicos. Si otra pestaña ya consolidó
  // un aporte, las reglas rechazan el lote y la consulta siguiente lo actualiza.
  if (Object.keys(merge).length) void update(user, merge).catch(() => {});
  return days;
}
