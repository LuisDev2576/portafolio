import { choice, blocked, decide, clearVisit, changes, HISTORY, PREF } from './preferences';
import { pageFor } from './model';
export function privacy() {
  const banner = document.querySelector<HTMLElement>('[data-choice]');
  const modal = document.querySelector<HTMLDialogElement>('.privacy');
  if (!banner || !modal) return;
  const pref = modal.querySelector<HTMLElement>('[data-preference]')!;
  const status = modal.querySelector<HTMLElement>('[data-feedback]')!;
  const forget = modal.querySelector<HTMLButtonElement>('[data-forget]')!;
  const page = pageFor(location.pathname);
  let dispose: (() => void) | undefined;
  let current = 0;
  function refresh() {
    const permission = choice();
    const serial = ++current;
    banner!.hidden = !page || permission !== 'unset';
    pref.textContent = blocked()
      ? 'Analítica desactivada por la señal de privacidad del navegador.'
      : permission === 'yes'
        ? 'Analítica activada en este navegador.'
        : permission === 'no'
          ? 'Analítica desactivada.'
          : 'La analítica está desactivada hasta que la aceptes.';
    modal!.querySelector<HTMLButtonElement>('[data-allow]')!.disabled = blocked();
    try {
      forget.hidden = !localStorage.getItem(HISTORY) && permission !== 'yes';
    } catch {
      forget.hidden = true;
    }
    if (permission !== 'yes') {
      dispose?.();
      dispose = undefined;
      try {
        clearVisit();
      } catch {
        /* Almacenamiento bloqueado. */
      }
    } else if (page && !dispose) {
      void import('./record')
        .then(({ startRecording }) => {
          if (current === serial && choice() === 'yes' && !dispose) dispose = startRecording(page);
        })
        .catch(() => {
          /* El contenido sigue disponible sin analítica. */
        });
    }
  }
  document.querySelectorAll<HTMLButtonElement>('[data-options]').forEach((b) => {
    b.hidden = false;
    b.addEventListener('click', () => {
      status.textContent = '';
      refresh();
      modal.showModal();
    });
  });
  modal.querySelector('[data-dismiss]')!.addEventListener('click', () => modal.close());
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-allow],[data-refuse]')) {
    button.addEventListener('click', () => {
      if (decide(button.hasAttribute('data-allow') ? 'yes' : 'no')) modal.close();
      else {
        banner.hidden = true;
        status.textContent = 'El navegador ha bloqueado el almacenamiento. No se medirá tu visita.';
      }
    });
  }
  forget.addEventListener('click', async () => {
    if (!confirm('¿Borrar las visitas guardadas de este navegador y detener la medición?')) return;
    decide('no');
    forget.disabled = true;
    status.textContent = 'Borrando tus visitas…';
    try {
      const { forget: remove } = await import('./uploader');
      await remove();
      status.textContent = 'Tus visitas se han eliminado. La analítica está desactivada.';
    } catch {
      status.textContent =
        'La medición se detuvo. No se pudo confirmar todo el borrado. Vuelve a intentarlo con conexión.';
    } finally {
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
  refresh();
}
