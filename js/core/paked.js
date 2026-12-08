/* PakEd, el editor de paquetes: lo que no depende de la página (se prueba con node --test).
   El editor trabaja sobre UNA capa: el paquete.json del paquete y sus archivos ({ ruta: Blob }); lo que no pone se
   hereda. Por eso cada campo vacío se borra (y con él los objetos que se quedan vacíos): así vuelve a heredarse. */
import { FORMATO, VERSION_FORMATO, ID_PAQUETE, rutaSegura } from './paquetes.js';
import { loadJSZip } from './zip.js';
import { slug } from './util.js';

const esObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
export const vacio = v => v === undefined || v === null || v === '' || (esObj(v) && !Object.keys(v).length);

/* Un camino es una lista de claves; en las listas con id (trajes, muros, fondos) el paso es { id } */
const paso = (o, k) => esObj(k) ? (Array.isArray(o) ? o.find(x => x?.id === k.id) : undefined) : o?.[k];
export const leerDe = (o, camino) => camino.reduce((x, k) => x === undefined ? x : paso(x, k), o);

/* Pone un valor en el camino (creando lo que falte). Un valor vacío lo borra, y también los objetos que se quedan
   vacíos por encima (los elementos de las listas con id no: siguen existiendo aunque solo tengan el id) */
export function ponerEn(o, camino, valor) {
  if (vacio(valor)) return quitarDe(o, camino);
  let x = o;
  camino.forEach((k, i) => {
    const ultimo = i === camino.length - 1, sig = camino[i + 1];
    if (esObj(k)) {
      let e = x.find(y => y?.id === k.id);
      if (!e) { e = { id: k.id }; x.push(e); }
      x = e;
    } else if (ultimo) x[k] = valor;
    else {
      if (x[k] === undefined || typeof x[k] !== 'object') x[k] = esObj(sig) || typeof sig === 'number' ? [] : {};
      x = x[k];
    }
  });
  return o;
}
export function quitarDe(o, camino) {
  const padres = [o];
  for (const k of camino.slice(0, -1)) { const x = paso(padres.at(-1), k); if (x === undefined) return o; padres.push(x); }
  const ult = camino.at(-1), p = padres.at(-1);
  if (esObj(ult)) { if (Array.isArray(p)) { const i = p.findIndex(y => y?.id === ult.id); if (i >= 0) p.splice(i, 1); } }
  else if (p && typeof p === 'object') delete p[ult];
  for (let i = camino.length - 1; i > 0; i--) {   // poda hacia arriba: objetos que se han quedado vacíos
    const x = padres[i], k = camino[i - 1];
    if (!esObj(x) || Object.keys(x).length || esObj(k)) break;
    const arriba = padres[i - 1];
    if (Array.isArray(arriba)) break;
    delete arriba[k];
  }
  return o;
}

/* Paquete nuevo: solo la ficha. Hereda de base si no se dice otra cosa */
export function paqueteNuevo({ id, nombre = '', hereda = 'base' }) {
  if (!ID_PAQUETE.test(id || '')) throw new Error('id: minúsculas, números y guiones (máx. 64)');
  const P = { formato: FORMATO, version: VERSION_FORMATO, id };
  if (nombre) P.nombre = nombre;
  if (hereda && hereda !== id) P.hereda = hereda;
  if (nombre) P.identidad = { nombreJuego: nombre, titulo: nombre.toUpperCase() };
  return P;
}

/* ---------- Variables CSS del tema (en el bloque :root de la hoja) ---------- */
const reVar = nombre => new RegExp(`(--${nombre.replace(/^--/, '')}\\s*:\\s*)([^;}]*)`, 'g');
export function variableCss(css, nombre) {
  let v = '';
  for (const m of String(css || '').replace(/\/\*[\s\S]*?\*\//g, '').matchAll(reVar(nombre))) v = m[2].trim();
  return v;
}
export function ponerVariableCss(css, nombre, valor) {
  css = String(css || '');
  const n = nombre.replace(/^--/, '');
  valor = String(valor ?? '').replace(/[;{}]/g, '').trim();
  if (!valor) return css.replace(new RegExp(`[ \\t]*--${n}\\s*:[^;}]*;?[ \\t]*\\n?`, 'g'), '');
  if (reVar(n).test(css)) return css.replace(reVar(n), (m, a) => a + valor);
  if (/:root\s*\{/.test(css)) return css.replace(/:root\s*\{/, m => `${m}\n  --${n}: ${valor};`);
  return `:root {\n  --${n}: ${valor};\n}\n${css}`;
}

/* ---------- Textos: { menu: { jugar: '…' } } ↔ [['menu.jugar', '…']] ---------- */
export function textosPlanos(o, pre = '') {
  const r = [];
  for (const [k, v] of Object.entries(o || {})) {
    const c = pre ? `${pre}.${k}` : k;
    if (esObj(v)) r.push(...textosPlanos(v, c)); else if (typeof v === 'string') r.push([c, v]);
  }
  return r;
}

/* ---------- Archivos ---------- */
export const extension = nombre => (String(nombre).match(/\.([a-z0-9]+)$/i)?.[1] || '').toLowerCase();
/* Ruta para un archivo nuevo: <carpeta>/<nombre>.<ext>, sin pisar otro distinto */
export function rutaNueva(archivos, carpeta, nombre, ext) {
  const base = (carpeta ? carpeta.replace(/\/+$/, '') + '/' : '') + (slug(nombre) || 'archivo');
  let r = `${base}.${ext}`;
  for (let i = 2; archivos[r]; i++) r = `${base}-${i}.${ext}`;
  if (!rutaSegura(r)) throw new Error(`Ruta no válida: ${r}`);
  return r;
}

/* ---------- Niveles: un grupo de niveles copiado dentro del paquete (niveles/<carpeta>/grupo.json + un nivel por carpeta) ---------- */
const nivelLimpio = L => { const { updated, avisos, ...c } = L; return c; };

/* Desde niveles sueltos (los del juego): { carpeta, archivos } para añadir al paquete */
export function grupoDesdeNiveles(archivos, { nombre, niveles, id }) {
  if (!niveles.length) throw new Error('El grupo no tiene niveles');
  const base = `niveles/${slug(nombre || 'niveles')}`;
  let carpeta = base;
  for (let i = 2; archivosDeCarpeta(archivos, carpeta).length; i++) carpeta = `${base}-${i}`;
  const nuevos = {}, lista = [];
  niveles.forEach((L, i) => {
    const sub = `${String(i + 1).padStart(2, '0')}-${slug(L.name || L.nombre || 'nivel')}`;
    lista.push({ carpeta: sub + '/', nombre: L.name || L.nombre || sub });
    nuevos[`${carpeta}/${sub}/level.json`] = new Blob([JSON.stringify(nivelLimpio(L), null, 2)], { type: 'application/json' });
  });
  nuevos[`${carpeta}/grupo.json`] = new Blob([JSON.stringify({ tipo: 'paquete-niveles', version: 1, ...(id ? { id } : {}), nombre: nombre || '', niveles: lista }, null, 2)], { type: 'application/json' });
  return { carpeta, archivos: nuevos };
}

/* Desde un .niveles.zip (grupo.json en la raíz): se copian grupo.json y el level.json/assets.json de cada nivel */
export async function grupoDesdeZip(archivos, file) {
  const JSZip = await loadJSZip();
  let zip;
  try { zip = await JSZip.loadAsync(await file.arrayBuffer()); } catch { throw new Error('El archivo no es un .zip'); }
  const gj = zip.file('grupo.json');
  if (!gj) throw new Error('El .zip no tiene grupo.json: no es un paquete de niveles (.niveles.zip)');
  const g = JSON.parse(await gj.async('string'));
  if (g?.tipo !== 'paquete-niveles' || !Array.isArray(g.niveles)) throw new Error('grupo.json no es un paquete de niveles');
  const niveles = [];
  for (const n of g.niveles) {
    const sub = String(n?.carpeta || '').replace(/\/+$/, '');
    const lj = rutaSegura(sub) && zip.file(`${sub}/level.json`);
    if (lj) niveles.push({ ...JSON.parse(await lj.async('string')), ...(n.nombre ? { name: n.nombre } : {}) });
  }
  if (!niveles.length) throw new Error('El paquete de niveles no tiene niveles');
  return { ...grupoDesdeNiveles(archivos, { nombre: g.nombre || file.name.replace(/(\.niveles)?\.zip$/i, ''), niveles, id: g.id }), n: niveles.length };
}

/* Archivos de una carpeta de niveles del paquete (para quitarla) */
export const archivosDeCarpeta = (archivos, carpeta) => Object.keys(archivos).filter(r => r.startsWith(carpeta.replace(/\/+$/, '') + '/'));
