/* Importar y exportar paquetes de personalización como .paquete.zip: el paquete.json (en la raíz del .zip o en una
   sola carpeta) y sus archivos. Al importar solo se guardan datos, estilos, imágenes, modelos, sonidos y fuentes;
   cualquier otra cosa (código incluido) se descarta.
   Módulo puro: sin DOM ni Three.js; Blob existe en Node (se prueba con node --test). */
import { slug } from './util.js';
import { loadJSZip } from './zip.js';
import { validarPaquete, rutasDe, rutaSegura, ErrorPaquete } from './paquetes.js';

export const TIPOS_MIME = {
  json: 'application/json', webmanifest: 'application/manifest+json', css: 'text/css', png: 'image/png', jpg: 'image/jpeg',
  jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml', glb: 'model/gltf-binary', ogg: 'audio/ogg',
  mp3: 'audio/mpeg', wav: 'audio/wav', webm: 'audio/webm', m4a: 'audio/mp4', woff: 'font/woff', woff2: 'font/woff2',
  ttf: 'font/ttf', otf: 'font/otf', md: 'text/markdown', txt: 'text/plain',
};
export const mimeDe = ruta => TIPOS_MIME[String(ruta).split('.').pop().toLowerCase()] || '';
export const MAX_BYTES = 64 * 1024 * 1024, MAX_ARCHIVOS = 2000;

/* .paquete.zip (File o Blob) → { id, datos, archivos: { ruta: Blob }, ignorados: [rutas] }. Lanza ErrorPaquete */
export async function leerPaqueteZip(file) {
  const JSZip = await loadJSZip();
  let zip;
  try { zip = await JSZip.loadAsync(await file.arrayBuffer()); }
  catch { throw new ErrorPaquete('El archivo no es un .zip'); }
  const entradas = Object.values(zip.files).filter(f => !f.dir);
  const pj = entradas.filter(f => /(^|\/)paquete\.json$/.test(f.name)).sort((a, b) => a.name.length - b.name.length)[0];
  if (!pj) throw new ErrorPaquete('El .zip no tiene paquete.json');
  const prefijo = pj.name.slice(0, -'paquete.json'.length);
  if (prefijo.split('/').length > 2) throw new ErrorPaquete('paquete.json tiene que estar en la raíz del .zip o en una sola carpeta');
  let datos;
  try { datos = JSON.parse(await pj.async('string')); } catch { throw new ErrorPaquete('paquete.json no es JSON válido'); }
  const v = validarPaquete(datos);
  if (v.errores.length) throw new ErrorPaquete('El paquete no es válido', v.errores);

  const archivos = {}, ignorados = [];
  let total = 0;
  for (const f of entradas) {
    if (!f.name.startsWith(prefijo) || f === pj) continue;
    const ruta = f.name.slice(prefijo.length);
    if (!rutaSegura(ruta) || !mimeDe(ruta)) { ignorados.push(ruta); continue; }
    if (Object.keys(archivos).length >= MAX_ARCHIVOS) throw new ErrorPaquete(`Demasiados archivos (máximo ${MAX_ARCHIVOS})`);
    const datosArchivo = await f.async('uint8array');
    total += datosArchivo.length;
    if (total > MAX_BYTES) throw new ErrorPaquete(`El paquete pasa de ${MAX_BYTES / 1048576} MB`);
    archivos[ruta] = new Blob([datosArchivo], { type: mimeDe(ruta) });
  }
  const faltan = archivosQueFaltan(datos, archivos);
  if (faltan.length) throw new ErrorPaquete('Faltan archivos del paquete', faltan);
  return { id: datos.id, datos, archivos, ignorados };
}

/* Rutas de paquete.json que no tienen su archivo: ["campo: ruta"] (archivos: { ruta: Blob }) */
export function archivosQueFaltan(datos, archivos) {
  const faltan = [];
  for (const { campo, ruta, tipo } of rutasDe(datos)) {
    if (tipo === 'fuente' && /^https:\/\//.test(ruta)) continue;
    const r = ruta.replace(/^\.\//, '');
    if (tipo === 'carpeta' ? !Object.keys(archivos).some(a => a.startsWith(r + '/')) : !archivos[r]) faltan.push(`${campo}: ${ruta}`);
  }
  return faltan;
}

/* Archivos que nombra la url(…) relativa de una hoja de estilo, como rutas del paquete */
export function urlsDeCss(css, rutaCss) {
  const dir = rutaCss.split('/').slice(0, -1), r = [];
  for (const [, , u] of css.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g)) {
    if (/^(data:|https?:|blob:|#)/i.test(u)) continue;
    const partes = [...dir];
    let fuera = false;   // «..» de más: se sale de la carpeta del paquete
    for (const p of u.split('/')) { if (p === '..') fuera ||= !partes.pop(); else if (p !== '.' && p) partes.push(p); }
    const ruta = partes.join('/');
    if (!fuera && rutaSegura(ruta)) r.push(ruta);
  }
  return r;
}

/* Archivos de un paquete (solo esa capa, no lo que hereda): el paquete.json, lo que nombran sus rutas (y las url()
   de su tema.css) y, de cada carpeta de niveles, grupo.json y los level.json/assets.json de sus niveles.
   leer(ruta) → Blob o null */
export async function archivosDelPaquete(datos, leer) {
  const rutas = new Set();
  for (const { ruta, tipo } of rutasDe(datos)) {
    const r = ruta.replace(/^\.\//, '');
    if (tipo === 'fuente' && /^https:\/\//.test(r)) continue;
    if (tipo === 'css') { const b = await leer(r); if (b) for (const u of urlsDeCss(await b.text(), r)) rutas.add(u); }
    if (tipo !== 'carpeta') { rutas.add(r); continue; }
    const g = await leer(`${r}/grupo.json`);
    if (!g) continue;
    rutas.add(`${r}/grupo.json`);
    const grupo = JSON.parse(await g.text());
    for (const n of grupo.niveles || []) {
      const c = String(n.carpeta || '').replace(/\/+$/, '');
      if (!rutaSegura(c)) continue;
      rutas.add(`${r}/${c}/level.json`); rutas.add(`${r}/${c}/assets.json`);
    }
  }
  const archivos = {};
  for (const r of rutas) { const b = await leer(r); if (b) archivos[r] = b; }
  return archivos;
}

/* Paquete → { blob, name } (.paquete.zip) */
export async function paqueteZip(datos, leer) {
  const JSZip = await loadJSZip();
  const zip = new JSZip();
  zip.file('paquete.json', JSON.stringify(datos, null, 2));
  for (const [ruta, blob] of Object.entries(await archivosDelPaquete(datos, leer))) zip.file(ruta, await blob.arrayBuffer());
  return { blob: await zip.generateAsync({ type: 'blob' }), name: `${slug(datos.id) || 'paquete'}.paquete.zip` };
}
