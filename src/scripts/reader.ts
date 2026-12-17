import { cv } from '../data/cv';
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

// El texto se extrae en el dispositivo, sin guardar otra copia del CV en el HTML.
const topics: [RegExp, string][] = [
  [/^PERFIL PROFESIONAL/, 'cv-overview'],
  [/^Mercado Play\s*\|/, 'cv-tv'],
  [/^COMPETENCIAS TÉCNICAS/, 'cv-skills'],
  [/^DESARROLLO CON AGENTES/, 'cv-ai'],
  [/^Lives en Clips\s*\|/, 'cv-lives'],
  [/^WM Wireless & Mobile\s*\|/, 'cv-wm'],
  [/^Sublime Tech\s*\|/, 'cv-sublime'],
];
function textVersion(
  lines: { value: string; top: number }[],
  root: HTMLElement,
  original: HTMLElement,
) {
  let paragraph: HTMLElement | undefined;
  let container = root;
  const bands: { name: string; top: number }[] = [];
  for (const { value: raw, top } of lines) {
    const line = raw
      .replace(/[\uf0b7\u2022]/g, '• ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!line) continue;
    if (/^Luis Daniel Martínez Barrios\s*\|\s*\d+$/.test(line)) continue;
    const topic = topics.find(([pattern]) => pattern.test(line));
    if (topic || /^EXPERIENCIA PROFESIONAL/.test(line)) {
      container = document.createElement('div');
      if (topic) {
        container.dataset.cvTopic = topic[1];
        bands.push({ name: topic[1], top });
      }
      root.append(container);
      paragraph = undefined;
    }
    const title = !!topic || /^[A-ZÁÉÍÓÚÑ ]{6,}$/.test(line) || /^Mercado Libre\s*\|/.test(line);
    if (
      title ||
      line.includes('|') ||
      line.startsWith('•') ||
      /^(Enero|Febrero|Marzo|Abril|Mayo|Junio|Julio|Agosto|Septiembre|Octubre|Noviembre|Diciembre) de /.test(
        line,
      ) ||
      /^[\p{L} ]{2,28}:/u.test(line) ||
      !paragraph ||
      /[.!?]$/.test(paragraph.textContent || '') ||
      paragraph.tagName === 'H2' ||
      /Actualidad|[12][0-9]{3}$/.test(paragraph.textContent || '')
    ) {
      paragraph = document.createElement(title ? 'h2' : 'p');
      container.append(paragraph);
    }
    paragraph.append((paragraph.textContent ? ' ' : '') + line);
  }
  // Proyectar los mismos bloques en el PDF ampliable sin enviar líneas ni coordenadas de texto.
  const contentEnd = Math.min(99, Math.max(...lines.map((line) => line.top)) + 2);
  bands.forEach(({ name, top }, index) => {
    const band = document.createElement('span');
    band.dataset.cvTopic = name;
    band.style.top = top + '%';
    band.style.bottom = Math.max(0, 100 - (bands[index + 1]?.top ?? contentEnd)) + '%';
    original.append(band);
  });
}
export async function mountReader() {
  const root = document.querySelector<HTMLElement>('.reader')!;
  const message = root.querySelector<HTMLElement>('[data-loading]')!;
  const sheets = root.querySelector<HTMLElement>('.sheets')!;
  const zoomIn = root.querySelector<HTMLButtonElement>('[data-zoom-in]')!;
  const zoomOut = root.querySelector<HTMLButtonElement>('[data-zoom-out]')!;
  const fit = root.querySelector<HTMLButtonElement>('[data-fit]')!;
  const mode = root.querySelector<HTMLButtonElement>('[data-reading]')!;
  let zoom = 100,
    reading = innerWidth < 640;
  function scale(value: number) {
    zoom = Math.min(225, Math.max(100, value));
    fit.querySelector('span')!.textContent = zoom + ' %';
    sheets.style.setProperty('--width', zoom + '%');
    zoomOut.disabled = zoom === 100;
    zoomIn.disabled = zoom === 225;
  }
  function layout() {
    mode.hidden = false;
    mode.setAttribute('aria-pressed', String(reading));
    mode.querySelector('span')!.textContent = reading ? 'Original' : 'Texto';
    for (const b of [zoomIn, zoomOut, fit]) b.hidden = reading;
    for (const c of sheets.querySelectorAll('.transcription')) c.classList.toggle('sr-only', !reading);
    sheets.classList.toggle('reading', reading);
    scale(zoom);
  }
  try {
    const { getDocument, GlobalWorkerOptions } = await import('pdfjs-dist');
    GlobalWorkerOptions.workerSrc = worker;
    const response = await fetch(cv.path);
    if (!response.ok) throw Error('PDF');
    const data = await response.arrayBuffer();
    const doc = await getDocument({ data, useWasm: false, enableXfa: false }).promise;
    const pages = Array.from(sheets.querySelectorAll<HTMLElement>('[data-reader-page]'));
    while (pages.length < doc.numPages) {
      const el = pages[0].cloneNode(true) as HTMLElement;
      el.setAttribute('aria-label', 'Página ' + (pages.length + 1));
      el.dataset.readerPage = String(pages.length + 1);
      el.querySelector('p')!.textContent = 'Página ' + (pages.length + 1);
      sheets.append(el);
      pages.push(el);
    }
    for (const page of pages.slice(doc.numPages)) page.remove();
    for (const [i, wrap] of pages.slice(0, doc.numPages).entries()) {
      const page = await doc.getPage(i + 1);
      const canvas = wrap.querySelector('canvas')!;
      const viewport = page.getViewport({ scale: 2000 / page.getViewport({ scale: 1 }).width });
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      const lines = [{ value: '', top: 0 }];
      for (const item of (await page.getTextContent()).items) {
        if ('str' in item) {
          const line = lines[lines.length - 1];
          if (!line.value.trim() && item.str.trim()) {
            const [, y] = viewport.convertToViewportPoint(
              item.transform[4],
              item.transform[5] + item.height,
            );
            line.top = Math.max(0, Math.min(100, (100 * y) / viewport.height));
          }
          line.value += item.str;
          if (item.hasEOL) lines.push({ value: '', top: 0 });
        }
      }
      textVersion(
        lines,
        wrap.querySelector<HTMLElement>('.transcription')!,
        wrap.querySelector<HTMLElement>('.original')!,
      );
      await page.render({ canvas, viewport }).promise;
      message.hidden = true;
      wrap.dataset.ready = '';
      layout();
      page.cleanup();
    }
    root.dataset.readerReady = '';
    await doc.loadingTask.destroy();
    zoomIn.onclick = () => scale(zoom + 25);
    zoomOut.onclick = () => scale(zoom - 25);
    fit.onclick = () => scale(100);
    mode.onclick = () => {
      const before = pages.find((p) => p.getBoundingClientRect().bottom > 100);
      reading = !reading;
      layout();
      if (before && before.getBoundingClientRect().top < 0) before.scrollIntoView({ block: 'start' });
    };
  } catch {
    message.hidden = false;
    message.textContent =
      'No se pudo mostrar el documento en este navegador. Usa «Descargar PDF» para leerlo.';
  }
}
