import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { cv } from '../src/data/cv.ts';

export async function ensureCv({ command, config }) {
  if (command !== 'dev' && command !== 'build') return;
  const local = new URL(cv.path.slice(1), config.publicDir);
  let pdf;
  try {
    pdf = await readFile(local);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }

  // Una copia nueva del repositorio recupera el PDF de la web publicada una sola vez.
  const missing = !pdf;
  if (missing) {
    const response = await fetch(new URL(cv.path, config.site), { signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw new Error('No se pudo recuperar el CV publicado. HTTP ' + response.status);
    pdf = Buffer.from(await response.arrayBuffer());
  }
  if (createHash('sha256').update(pdf).digest('hex') !== cv.sha256) {
    throw new Error(
      'El PDF no coincide con el CV previsto. Revisa el archivo y la huella en src/data/cv.ts.',
    );
  }
  if (missing) await writeFile(local, pdf, { flag: 'wx' });
}
