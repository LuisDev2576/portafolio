import { RETENTION } from './model';

export const PREF = 'lm.metrics.v1';
export const VISIT = 'lm.visit.v1';
export const QUEUE = 'lm.queue.v1';
export const HISTORY = 'lm.records.v1';
export const changes = 'lm:privacy';
export type Choice = 'yes' | 'no' | 'general';
export function blocked() {
  return (
    !!(navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl ||
    navigator.doNotTrack === '1'
  );
}
export function choice(): Choice {
  try {
    if (blocked()) return 'no';
    const stored = JSON.parse(localStorage.getItem(PREF) || 'null');
    // Los visitantes nuevos activan ambos informes. Las preferencias guardadas
    // (incluidos los rechazos anteriores) conservan su alcance.
    if (!stored) return 'yes';
    // Una negativa previa sigue vigente. Caducar un permiso nunca habilita un recorrido.
    if (stored?.value === 'no') return 'no';
    if (stored?.value === 'yes' && stored.at > Date.now() - RETENTION && stored.at <= Date.now())
      return 'yes';
    return 'general';
  } catch {
    return 'no';
  }
}
export function decide(value: Choice) {
  try {
    if (value !== 'no' && blocked()) return false;
    localStorage.setItem(PREF, JSON.stringify({ value, at: Date.now() }));
    if (value !== 'yes') clearVisit();
    window.dispatchEvent(new Event(changes));
  } catch {
    return false;
  }
  return true;
}
export function clearVisit() {
  localStorage.removeItem(VISIT);
  sessionStorage.removeItem(QUEUE);
}
export function randomKey() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
    n.toString(16).padStart(2, '0'),
  ).join('');
}
