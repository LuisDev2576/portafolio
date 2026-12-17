import {
  choice,
  blocked,
  decide,
  clearVisit,
  changes,
  HISTORY,
  PREF,
  type Choice,
} from './preferences';
import { pageFor } from './model';
import type { Counters } from './counts';

export function privacy() {
  const notice = document.querySelector<HTMLElement>('.usage-notice');
  const modal = document.querySelector<HTMLDialogElement>('.privacy');
  if (!notice || !modal) return;
  const line = notice.querySelector<HTMLElement>('[data-notice]')!;
  const pref = modal.querySelector<HTMLElement>('[data-preference]')!;
  const status = modal.querySelector<HTMLElement>('[data-feedback]')!;
  const forget = modal.querySelector<HTMLButtonElement>('[data-forget]')!;
  const usage = modal.querySelector<HTMLInputElement>('[data-usage]')!;
  const share = modal.querySelector<HTMLInputElement>('[data-share]')!;
  const page = pageFor(location.pathname);
  let dispose: (() => void) | undefined, counts: Counters | undefined;
  let mode: Choice | undefined;
  let current = 0;
  let deleting = false;
  let stopped = false;
  function refresh() {
    const state = stopped || !page ? 'no' : choice();
    const locked = blocked() || stopped;
    notice!.hidden = !page;
    line.textContent =
      state === 'no'
        ? 'Estadísticas desactivadas.'
        : state === 'yes'
          ? 'Se envían estadísticas y tu recorrido.'
          : 'Se envían estadísticas de uso.';
    pref.textContent = stopped
      ? 'El navegador ha bloqueado el almacenamiento. La medición está desactivada.'
      : blocked()
        ? 'Estadísticas desactivadas por la señal de privacidad del navegador.'
        : state === 'no'
          ? 'Estadísticas desactivadas en este navegador.'
          : state === 'yes'
            ? 'Estadísticas y recorridos activados.'
            : 'Solo se envían estadísticas generales.';
    usage.checked = state !== 'no';
    share.checked = state === 'yes';
    usage.disabled = locked || deleting;
    share.disabled = locked || deleting || !usage.checked;
    try {
      forget.hidden = !localStorage.getItem(HISTORY) && state !== 'yes' && !deleting;
    } catch {
      forget.hidden = true;
    }
    if (mode === state) return;
    mode = state;
    const serial = ++current;
    dispose?.();
    dispose = undefined;
    if (state !== 'yes') {
      try {
        clearVisit();
      } catch {
        /* El contenido sigue disponible con el almacenamiento bloqueado. */
      }
    }
    if (!page || state === 'no') {
      counts?.stop();
      counts = undefined;
      return;
    }
    void Promise.all([
      import('./record'),
      import('./counts'),
      state === 'yes' ? import('./uploader') : undefined,
    ])
      .then(([recorder, counter, detail]) => {
        if (current !== serial || choice() !== state) return;
        counts ??= counter.makeCounts(page);
        dispose = recorder.startRecording(page, counts, detail);
      })
      .catch(() => {
        /* La navegación funciona incluso si la analítica no se puede iniciar. */
      });
  }
  function set(value: Choice) {
    status.textContent = '';
    if (!decide(value)) {
      stopped = true;
      refresh();
    }
  }
  notice.querySelector<HTMLButtonElement>('[data-options]')!.addEventListener('click', () => {
    status.textContent = '';
    refresh();
    modal.showModal();
  });
  modal.querySelector('[data-dismiss]')!.addEventListener('click', () => modal.close());
  usage.addEventListener('change', () => set(usage.checked ? 'general' : 'no'));
  share.addEventListener('change', () => set(share.checked ? 'yes' : 'general'));
  forget.addEventListener('click', async () => {
    if (!confirm('¿Borrar tus recorridos de este navegador y desactivar las estadísticas?')) return;
    deleting = true;
    set('no');
    refresh();
    forget.disabled = true;
    status.textContent = 'Borrando tus recorridos…';
    try {
      const { forget: remove } = await import('./uploader');
      await remove();
      status.textContent = 'Tus recorridos se han eliminado. Las estadísticas están desactivadas.';
    } catch {
      status.textContent =
        'La medición se detuvo. No se pudo confirmar todo el borrado. Vuelve a intentarlo con conexión.';
    } finally {
      deleting = false;
      forget.disabled = false;
      refresh();
    }
  });
  window.addEventListener('storage', (e) => {
    if (!e.key || e.key === PREF) refresh();
  });
  window.addEventListener(changes, refresh);
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) refresh();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refresh();
  });
  refresh();
}
