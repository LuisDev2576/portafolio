import { initializeApp } from '@firebase/app';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  connectAuthEmulator,
  initializeAuth,
  type Auth,
} from '@firebase/auth';

import { databaseURL, local, projectId } from './database';
export { safeRequest } from './database';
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
  return databaseURL('views' + (id ? '/' + id : ''), { auth: token, ...params });
}
