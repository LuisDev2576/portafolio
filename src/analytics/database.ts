// El envío de totales no requiere iniciar sesión ni cargar el SDK de autenticación.
export const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
export const projectId = local ? 'demo-portafolio' : 'luisdev2576';
const database = local ? 'http://127.0.0.1:9148' : 'https://luisdev2576-default-rtdb.firebaseio.com';
export const safeRequest: RequestInit = {
  credentials: 'omit',
  cache: 'no-store',
  redirect: 'error',
  referrerPolicy: 'no-referrer',
};
export function databaseURL(path: string, params: Record<string, string> = {}) {
  const url = new URL('/' + path + '.json', database);
  if (local) url.searchParams.set('ns', projectId + '-default-rtdb');
  for (const [key, val] of Object.entries(params)) url.searchParams.set(key, val);
  return url;
}
