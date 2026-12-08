/* De dónde salen los paquetes en el navegador, sin tocar la página: los servidos con el juego (paquetes/index.json) y
   los importados (.paquete.zip guardados en IndexedDB, almacén packs). Lo usan el juego (js/web/paquete.js) y PakEd.
   Los archivos de un importado se leen de sus Blob: su ruta virtual es importados/<id>/… y se sirven con URL blob:
   (en su tema.css, las url(…) relativas se cambian por las de sus archivos). */
import { cargarPaquete } from '../core/paquetes.js';
import { Store } from '../core/almacen.js';

export const RAIZ_IMPORTADOS = 'importados/';
const blobs = new Map();       // ruta virtual → Blob (archivos de los paquetes importados)
const urls = new Map();        // ruta virtual → URL blob:

export const leerJSON = async ruta => {
  if (blobs.has(ruta)) return JSON.parse(await blobs.get(ruta).text());
  const r = await fetch(ruta);
  if (!r.ok) throw new Error(`${ruta}: ${r.status}`);
  return r.json();
};

/* URL de un archivo de un paquete importado (con #nombre al final, que no afecta y conserva la extensión) */
export async function resolverRuta(ruta) {
  if (!blobs.has(ruta)) return ruta;
  if (urls.has(ruta)) return urls.get(ruta);
  let blob = blobs.get(ruta);
  if (/\.css$/i.test(ruta)) {
    const dir = ruta.split('/').slice(0, -1);
    const css = (await blob.text()).replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (m, q, u) => {
      if (/^(data:|https?:|blob:|#)/i.test(u)) return m;
      const partes = [...dir];
      for (const p of u.split('/')) { if (p === '..') partes.pop(); else if (p !== '.' && p) partes.push(p); }
      const destino = partes.join('/');
      if (!blobs.has(destino)) return m;
      if (!urls.has(destino)) urls.set(destino, URL.createObjectURL(blobs.get(destino)) + '#' + destino.split('/').pop());
      return `url("${urls.get(destino)}")`;
    });
    blob = new Blob([css], { type: 'text/css' });
  }
  urls.set(ruta, URL.createObjectURL(blob) + '#' + ruta.split('/').pop());
  return urls.get(ruta);
}

/* Pone (o cambia) los archivos de un paquete leído de Blob: se olvidan los que tenía antes con ese id */
function ponerArchivos(id, archivos = {}) {
  const prefijo = `${RAIZ_IMPORTADOS}${id}/`;
  for (const r of [...blobs.keys()]) if (r.startsWith(prefijo)) blobs.delete(r);
  for (const [r, u] of [...urls]) if (r.startsWith(prefijo)) { URL.revokeObjectURL(u.split('#')[0]); urls.delete(r); }
  for (const [r, b] of Object.entries(archivos)) blobs.set(prefijo + r, b);
}

/* Lee qué paquetes hay. probarPaquete(id, extra) carga uno con todo lo disponible; extra = { id, datos, archivos } es
   un paquete que aún no está guardado (sustituye al que tenga ese id), para probarlo antes de guardarlo. Con
   { filtrar: false } se deja lo que el paquete dice que no se use (PakEd, para enseñar lo heredado tal cual). */
export async function crearFuentes() {
  const servidos = await leerJSON('paquetes/index.json');
  const importados = (await Store.listPacks().catch(() => [])).filter(p => !servidos.some(s => s.id === p.id));
  for (const p of importados) ponerArchivos(p.id, p.archivos);
  const indice = [...servidos, ...importados.map(p => ({ id: p.id, ruta: RAIZ_IMPORTADOS + p.id, datos: p.datos, importado: true }))];
  async function probarPaquete(id, extra = null, { filtrar = true } = {}) {
    if (extra) ponerArchivos(extra.id, extra.archivos);
    const ind = extra ? [...indice.filter(x => x.id !== extra.id), { id: extra.id, ruta: RAIZ_IMPORTADOS + extra.id, datos: extra.datos }] : indice;
    return cargarPaquete(id, leerJSON, { indice: ind, resolverRuta, filtrar });
  }
  return { servidos, importados, indice, probarPaquete };
}
