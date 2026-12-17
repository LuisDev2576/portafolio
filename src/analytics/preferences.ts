import { RETENTION } from './model';

export const PREF = 'lm.metrics.v1';
export const VISIT = 'lm.visit.v1';
export const QUEUE = 'lm.queue.v1';
export const HISTORY = 'lm.records.v1';
export const changes = 'lm:privacy';
export type Choice = 'yes' | 'no' | 'unset';
export function blocked() {
  return !!(navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl;
}
export function choice(): Choice {
  try {
    if (blocked()) return 'no';
    const stored = JSON.parse(localStorage.getItem(PREF) || 'null');
    if (stored?.at > Date.now() - RETENTION && ['yes', 'no'].includes(stored.value))
      return stored.value;
    if (navigator.doNotTrack === '1') return 'no';
    return 'unset';
  } catch {
    return 'no';
  }
}
export function decide(value: 'yes' | 'no') {
  try {
    localStorage.setItem(PREF, JSON.stringify({ value, at: Date.now() }));
    if (value === 'no') clearVisit();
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
