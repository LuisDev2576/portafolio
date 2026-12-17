import { render } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { ArrowUpRight, ShieldCheck, LogOut, ArrowRight, LockKeyhole, RefreshCw } from 'lucide-preact';
import {
  GoogleAuthProvider,
  signInWithPopup,
  browserPopupRedirectResolver,
  signOut,
  type Auth,
  type User,
} from '@firebase/auth';
import { identity } from '../analytics/firebase';
import { decide } from '../analytics/preferences';
import type { View, DailyCounts } from '../analytics/model';
import { loadCounts, pruneCounts } from './counts';
import { Forbidden, loadViews, prune } from './data';
import { Dashboard } from './dashboard';

function Brand() {
  return (
    <div class="brand">
      <img src="/assets/luis-martinez.webp" width="39" height="39" alt="" />
      <div>
        <strong>Luis Daniel Martínez</strong>
        <span>Analítica del portafolio</span>
      </div>
    </div>
  );
}
function Gate({
  login,
  ready,
  busy,
  error,
}: {
  login: () => void;
  ready: boolean;
  busy: boolean;
  error: string;
}) {
  return (
    <main class="gate">
      <div class="gate-content">
        <div class="gate-art">
          <img src="/assets/torsion.webp" alt="" />
          <span>
            <LockKeyhole size={15} /> Acceso privado
          </span>
        </div>
        <div class="gate-login">
          <p class="eyebrow">Estudio azul</p>
          <h1>
            Analítica del
            <br />
            portafolio<span>.</span>
          </h1>
          <p>
            Entra con la cuenta de Google propietaria del proyecto de Firebase para consultar las
            visitas y sus recorridos.
          </p>
          <button class="primary" onClick={login} disabled={busy || !ready}>
            <ShieldCheck size={20} />
            {busy ? 'Verificando la cuenta…' : !ready ? 'Conectando…' : 'Continuar con Google'}
            <ArrowRight size={18} />
          </button>
          {error && (
            <p class="error" role="alert">
              {error}
            </p>
          )}
          {!ready && error && (
            <button class="text" onClick={() => location.reload()}>
              Reintentar conexión
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
function App() {
  const [auth, setAuth] = useState<Auth>();
  const [authorized, setAuthorized] = useState<User>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [rows, setRows] = useState<View[]>([]);
  const [totals, setTotals] = useState<DailyCounts>({});
  const countsCache = useRef<DailyCounts>({});
  const [updated, setUpdated] = useState(0);
  const [cleanup, setCleanup] = useState('');
  const fetching = useRef(false),
    epoch = useRef(0),
    cache = useRef<View[]>([]);
  async function logout(client = auth) {
    epoch.current++;
    setAuthorized(undefined);
    setRows([]);
    setTotals({});
    countsCache.current = {};
    cache.current = [];
    setUpdated(0);
    setCleanup('');
    setError('');
    setLoading(false);
    fetching.current = false;
    if (client) await signOut(client).catch(() => {});
  }
  async function sync(user: User, full = false, initial = false) {
    if (fetching.current) return;
    const id = epoch.current;
    fetching.current = true;
    setLoading(true);
    setError('');
    try {
      const [next, counts] = await Promise.all([
        loadViews(user, full ? [] : cache.current),
        loadCounts(user, full ? {} : countsCache.current),
      ]);
      if (id !== epoch.current || user !== (await identity('admin')).currentUser) return;
      setAuthorized(user);
      cache.current = next;
      setRows(next);
      countsCache.current = counts;
      setTotals(counts);
      setUpdated(Date.now());
      if (initial) {
        decide('no');
        void Promise.all([prune(user), pruneCounts(user)]).catch(() => {
          if (id === epoch.current)
            setCleanup(
              'Quedó pendiente la limpieza de registros antiguos. Vuelve a abrir el panel para reintentar.',
            );
        });
      }
    } catch (err) {
      if (id !== epoch.current) return;
      if (err instanceof Forbidden) {
        await logout(await identity('admin'));
        setError('Esta cuenta no tiene acceso. Prueba con la cuenta propietaria de Firebase.');
      } else
        setError('No se pudo conectar con la base de datos. Revisa tu conexión y vuelve a intentarlo.');
    } finally {
      if (id === epoch.current) {
        fetching.current = false;
        setLoading(false);
      }
    }
  }
  useEffect(() => {
    void identity('admin')
      .then((client) => {
        setAuth(client);
        if (client.currentUser) void sync(client.currentUser, true, true);
      })
      .catch(() => setError('No se pudo iniciar Firebase. Comprueba la conexión.'));
  }, []);
  useEffect(() => {
    if (!authorized) return;
    let polls = 0;
    const tick = () => {
      if (!document.hidden) void sync(authorized, ++polls % 15 === 0);
    };
    const timer = window.setInterval(tick, 20000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [authorized]);
  async function login() {
    if (!auth || loading) return;
    setLoading(true);
    setError('');
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const result = await signInWithPopup(auth, provider, browserPopupRedirectResolver);
      await sync(result.user, true, true);
    } catch (err) {
      const code = (err as { code?: string }).code;
      if (code !== 'auth/popup-closed-by-user')
        setError(
          code === 'auth/popup-blocked'
            ? 'Permite la ventana de Google y vuelve a intentarlo.'
            : 'No se pudo validar la cuenta. Inténtalo otra vez.',
        );
      setLoading(false);
    }
  }
  return (
    <>
      <header class="admin-header">
        <div class="wrap bar">
          <Brand />
          <div class="row">
            <a class="text" href="/">
              Portafolio <ArrowUpRight size={16} />
            </a>
            {authorized && (
              <button
                class="outline"
                onClick={() => void logout()}
                title="Cerrar sesión"
                aria-label="Cerrar sesión"
              >
                <LogOut size={16} />
                <span class="wide">Cerrar sesión</span>
              </button>
            )}
          </div>
        </div>
      </header>
      {authorized ? (
        <Dashboard
          rows={rows}
          totals={totals}
          updated={updated}
          error={error || cleanup}
          trigger={
            <button
              class="icon"
              aria-label="Actualizar datos"
              title="Actualizar datos"
              disabled={loading}
              onClick={() => sync(authorized, true)}
            >
              <RefreshCw class={loading ? 'spin' : ''} size={16} />
            </button>
          }
        />
      ) : (
        <Gate busy={loading} error={error} ready={!!auth} login={login} />
      )}
    </>
  );
}
export function mountAdmin() {
  const root = document.getElementById('admin')!;
  root.replaceChildren();
  render(<App />, root);
}
