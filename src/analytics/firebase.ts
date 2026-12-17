import { initializeApp } from '@firebase/app';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  connectAuthEmulator,
  initializeAuth,
  type Auth,
} from '@firebase/auth';

const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
const projectId = local ? 'demo-portafolio' : 'luisdev2576';
const database = local ? 'http://127.0.0.1:9148' : 'https://luisdev2576-default-rtdb.firebaseio.com';
const clients = new Map<string, Promise<Auth>>();

async function setup(name: 'visitor' | 'admin') {
  // Hosting proporciona la clave pública de esta web. Nunca se envían credenciales de servicio.
  const config = local
    ? { projectId, authDomain: 'demo-portafolio.firebaseapp.com', apiKey: 'demo-local-only' }
    : await fetch('/__/firebase/init.json', { referrerPolicy: 'no-referrer' }).then((r) => r.json());
  if (config.projectId !== projectId || !config.apiKey)
    throw Error('Configuración de Firebase no disponible.');
  const app = initializeApp(
    { projectId, apiKey: config.apiKey, authDomain: projectId + '.firebaseapp.com' },
    name,
  );
  const auth = initializeAuth(app, {
    persistence: name === 'visitor' ? browserLocalPersistence : browserSessionPersistence,
  });
  if (local) connectAuthEmulator(auth, 'http://127.0.0.1:9147', { disableWarnings: true });
  await auth.authStateReady();
  return auth;
}

export function identity(name: 'visitor' | 'admin') {
  let client = clients.get(name);
  if (!client) {
    client = setup(name).catch((error) => {
      clients.delete(name);
      throw error;
    });
    clients.set(name, client);
  }
  return client;
}

export function endpoint(token: string, id = '', params: Record<string, string> = {}) {
  if (id && !/^[a-f0-9]{32}$/.test(id)) throw Error('Identificador de vista no válido.');
  const url = new URL('/views' + (id ? '/' + id : '') + '.json', database);
  if (local) url.searchParams.set('ns', projectId + '-default-rtdb');
  url.searchParams.set('auth', token);
  for (const [key, val] of Object.entries(params)) url.searchParams.set(key, val);
  return url;
}
export const safeRequest: RequestInit = {
  credentials: 'omit',
  cache: 'no-store',
  redirect: 'error',
  referrerPolicy: 'no-referrer',
};
