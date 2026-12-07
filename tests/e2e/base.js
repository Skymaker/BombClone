// `test` de Playwright con una caché en disco para lo que el juego carga de Internet (Three.js, JSZip y fuentes):
// la primera vez se descarga y se guarda en tests/.cache-red/; después ya no hace falta la red y no hay esperas
// ni fallos por un CDN lento. Para empezar de cero basta con borrar esa carpeta.
import { test as base, expect } from '@playwright/test';
import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const CACHE = fileURLToPath(new URL('../.cache-red/', import.meta.url));
const EXTERNOS = /^https:\/\/(cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;
const QUITAR = new Set(['content-encoding', 'content-length', 'transfer-encoding', 'connection', 'date', 'set-cookie']);

async function desdeCache(route) {
  const url = route.request().url();
  const f = CACHE + createHash('sha1').update(url).digest('hex');
  try {
    const meta = JSON.parse(await readFile(f + '.json', 'utf8'));
    return await route.fulfill({ status: meta.status, headers: meta.headers, body: await readFile(f) });
  } catch {}
  const r = await route.fetch();
  const body = await r.body();
  if (r.ok()) {
    const headers = Object.fromEntries(Object.entries(r.headers()).filter(([k]) => !QUITAR.has(k)));
    await mkdir(CACHE, { recursive: true });
    const tmp = `${f}.${process.pid}.${Math.random().toString(36).slice(2)}`;
    await writeFile(tmp, body); await rename(tmp, f);   // varias pruebas en paralelo: escribir y luego renombrar
    await writeFile(tmp + '.json', JSON.stringify({ url, status: r.status(), headers })); await rename(tmp + '.json', f + '.json');
  }
  return route.fulfill({ response: r, body });
}

export const test = base.extend({
  context: async ({ context }, use) => {
    await context.route(EXTERNOS, desdeCache);
    await use(context);
  },
});
export { expect };
