import { deleteUser, signInAnonymously, signOut } from '@firebase/auth';
import { identity, endpoint, safeRequest } from './firebase';
import { choice, HISTORY, QUEUE } from './preferences';
import { RETENTION, type Snapshot } from './model';

type Item = { id: string; value: Snapshot };
let credentials: { uid: string; token: string } | undefined;
let loading: Promise<void> | undefined;
let enabled = false;
const recent = new Map<string, number>();
const sending = new Set<Promise<void>>();

function read<T>(storage: Storage, key: string, fallback: T): T {
  try {
    return JSON.parse(storage.getItem(key) || 'null') ?? fallback;
  } catch {
    return fallback;
  }
}
function queue() {
  return read<Item[]>(sessionStorage, QUEUE, []).filter(
    (item) => item.value.started > Date.now() - 86400000,
  );
}
function pending(items: Item[]) {
  try {
    if (items.length) sessionStorage.setItem(QUEUE, JSON.stringify(items.slice(-10)));
    else sessionStorage.removeItem(QUEUE);
  } catch {
    /* La navegación no depende del almacenamiento. */
  }
}
function remember(id: string) {
  if (recent.has(id)) return;
  const now = Date.now();
  const keys = read<Record<string, number>>(localStorage, HISTORY, {});
  for (const key of Object.keys(keys)) if (keys[key] < now - RETENTION) delete keys[key];
  keys[id] = now;
  try {
    localStorage.setItem(HISTORY, JSON.stringify(keys));
  } catch {
    /* Sin cuota local. */
  }
}
async function send(item: Item) {
  const sendingItem = write(item);
  sending.add(sendingItem);
  try {
    await sendingItem;
  } finally {
    sending.delete(sendingItem);
  }
}
async function write({ id, value }: Item) {
  if (!enabled || !credentials || choice() !== 'yes' || (recent.get(id) ?? -1) >= value.seq) return;
  const { token, uid } = credentials;
  remember(id);
  const seq = value.seq;
  recent.set(id, seq);
  try {
    const res = await fetch(endpoint(token, id, { print: 'silent' }), {
      ...safeRequest,
      method: 'PUT',
      keepalive: true,
      body: JSON.stringify({ ...value, uid, updated: { '.sv': 'timestamp' } }),
      signal: AbortSignal.timeout(16000),
    });
    if (!res.ok) {
      if (res.status === 401) credentials = undefined;
      throw Error('Escritura pendiente');
    }
    pending(queue().filter((item) => item.id !== id || item.value.seq > seq));
  } catch {
    if (recent.get(id) === seq) recent.delete(id);
  }
}
async function connect() {
  const auth = await identity('visitor');
  if (!enabled || choice() !== 'yes') return;
  const user = auth.currentUser ?? (await signInAnonymously(auth)).user;
  if (!user.isAnonymous) return;
  const token = await user.getIdToken();
  if (!enabled || choice() !== 'yes') return;
  credentials = { uid: user.uid, token };
  await Promise.all(queue().map(send));
}
function sync() {
  if (loading || !enabled || choice() !== 'yes') return;
  loading = connect()
    .catch(() => {})
    .finally(() => {
      loading = undefined;
    });
}
export function startUpload() {
  enabled = true;
  sync();
  const interval = window.setInterval(sync, 45000);
  window.addEventListener('online', sync);
  return () => {
    enabled = false;
    clearInterval(interval);
    window.removeEventListener('online', sync);
    credentials = undefined;
  };
}
export function upload(id: string, value: Snapshot) {
  if (!enabled || choice() !== 'yes') return;
  pending([...queue().filter((item) => item.id !== id), { id, value }]);
  if (credentials) void send({ id, value });
  else sync();
}

// La identidad anónima solo puede borrar sus propios registros por ID. No puede leer la colección.
export async function forget() {
  await loading;
  await Promise.allSettled([...sending]);
  const auth = await identity('visitor');
  const user = auth.currentUser;
  const ids = read<Record<string, number>>(localStorage, HISTORY, {});
  if (!user?.isAnonymous && Object.keys(ids).length) throw Error('Sin sesión');
  if (user?.isAnonymous) {
    const token = await user.getIdToken();
    const entries = Object.keys(ids);
    while (entries.length) {
      await Promise.all(
        entries.splice(0, 5).map(async (id) => {
          if (ids[id] < Date.now() - RETENTION) {
            delete ids[id];
            return;
          }
          const response = await fetch(endpoint(token, id), { ...safeRequest, method: 'DELETE' });
          if (!response.ok) throw Error('No se pudo eliminar');
          delete ids[id];
          localStorage.setItem(HISTORY, JSON.stringify(ids));
        }),
      );
    }
    // La eliminación de identidad puede exigir volver a autenticar tras una sesión larga.
    // El historial de este navegador ya se ha eliminado en la base.
    try {
      await deleteUser(user);
    } catch {
      await signOut(auth);
    }
  }
  localStorage.removeItem(HISTORY);
}
