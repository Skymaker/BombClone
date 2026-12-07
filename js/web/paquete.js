/* Paquete activo en el navegador. Se importa el primero: espera (await) a tenerlo cargado, rellena los catálogos y
   pone el tema, las fuentes y los iconos del paquete antes de que la página haga nada más.
   Cuál: ?paquete=<id> en la URL, siempre. No hay paquete por defecto: sin él, o si no existe o no se puede cargar, la
   página no arranca y enseña «Falta Paquete de Personalización» con enlaces a los que hay. Los enlaces entre páginas
   (juego.html, caras.html) llevan el ?paquete de la actual (conPaquete).
   Hay dos clases de paquetes: los servidos con el juego (paquetes/index.json) y los importados (.paquete.zip, en
   IndexedDB, almacén packs). Los archivos de un importado se leen de sus Blob: su ruta virtual es importados/<id>/… y
   se sirven con URL blob: (en su tema.css, las url(…) relativas se cambian por las de sus archivos). */
import { cargarPaquete, ErrorPaquete } from '../core/paquetes.js';
import { Store } from '../core/almacen.js';
import { aplicarPaquete } from '../core/catalogo.js';
import { ICONS, ic } from '../core/iconos.js';
import { crearT, conMarcas } from '../core/textos.js';

const RAIZ_IMPORTADOS = 'importados/';
const blobs = new Map();       // ruta virtual → Blob (archivos de los paquetes importados)
const urls = new Map();        // ruta virtual → URL blob:
const leerJSON = async ruta => {
  if (blobs.has(ruta)) return JSON.parse(await blobs.get(ruta).text());
  const r = await fetch(ruta);
  if (!r.ok) throw new Error(`${ruta}: ${r.status}`);
  return r.json();
};
/* URL de un archivo de un paquete importado (con #nombre al final, que no afecta y conserva la extensión) */
async function resolverRuta(ruta) {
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

export const PAQUETE_PEDIDO = new URLSearchParams(location.search).get('paquete') || '';
export const SERVIDOS = await leerJSON('paquetes/index.json');
export const IMPORTADOS = (await Store.listPacks().catch(() => [])).filter(p => !SERVIDOS.some(s => s.id === p.id));
for (const p of IMPORTADOS) for (const [r, b] of Object.entries(p.archivos || {})) blobs.set(`${RAIZ_IMPORTADOS}${p.id}/${r}`, b);
export const INDICE = [...SERVIDOS, ...IMPORTADOS.map(p => ({ id: p.id, ruta: RAIZ_IMPORTADOS + p.id, datos: p.datos, importado: true }))];

/* La URL (de esta web) con ?paquete=<id>: por defecto, el de la página actual */
export function conPaquete(url, id = PAQUETE_PEDIDO) {
  const u = new URL(url, location.href);
  if (id) u.searchParams.set('paquete', id); else u.searchParams.delete('paquete');
  return u.href;
}

/* Carga un paquete con todo lo disponible (sirve también para probar uno nuevo antes de guardarlo: extra) */
export async function probarPaquete(id, extra = null) {
  if (extra) for (const [r, b] of Object.entries(extra.archivos || {})) blobs.set(`${RAIZ_IMPORTADOS}${extra.id}/${r}`, b);
  const indice = extra ? [...INDICE.filter(x => x.id !== extra.id), { id: extra.id, ruta: RAIZ_IMPORTADOS + extra.id, datos: extra.datos }] : INDICE;
  return cargarPaquete(id, leerJSON, { indice, resolverRuta });
}

/* Sin paquete la página no arranca: se cambia por un aviso con enlaces a los paquetes que hay, y se lanza el error
   (el módulo de la página, que importa este, no llega a ejecutarse) */
export const FALTA_PAQUETE = 'Falta Paquete de Personalización';
async function faltaPaquete(motivo, error) {
  const nombres = await Promise.all(INDICE.map(async x => x.datos?.nombre
    || (await leerJSON(`${x.ruta}/paquete.json`).catch(() => null))?.nombre || x.id));
  const caja = document.createElement('main');
  caja.id = 'faltaPaquete';
  caja.setAttribute('role', 'alert');
  caja.style.cssText = 'max-width:32rem;margin:10vh auto;padding:1.5rem;font:16px/1.5 system-ui,sans-serif;color:#eee;'
    + 'background:#1c2233;border:2px solid #e5484d;border-radius:12px';
  const h = document.createElement('h1');
  h.textContent = FALTA_PAQUETE;
  h.style.cssText = 'margin:0 0 .5rem;font-size:1.4rem;color:#ff8a8d';
  const p = document.createElement('p');
  p.textContent = motivo;
  caja.append(h, p);
  if (INDICE.length) {
    const p2 = document.createElement('p');
    p2.textContent = 'Ábrelo con uno de estos:';
    const ul = document.createElement('ul');
    INDICE.forEach((x, i) => {
      const a = document.createElement('a');
      a.href = conPaquete(location.href, x.id);
      a.textContent = nombres[i];
      a.style.color = '#8ab4ff';
      const li = document.createElement('li');
      li.append(a, ` (${x.id}${x.importado ? ', importado' : ''})`);
      ul.appendChild(li);
    });
    caja.append(p2, ul);
  }
  document.body.replaceChildren(caja);
  document.body.className = '';
  document.body.style.cssText = 'margin:0;background:#0f1320';
  document.title = FALTA_PAQUETE;
  throw new ErrorPaquete(`${FALTA_PAQUETE}: ${motivo}`, error ? [String(error.message || error)] : []);
}
async function cargar() {
  if (!PAQUETE_PEDIDO) return faltaPaquete('La dirección no dice qué paquete usar: añade ?paquete=<id>.');
  if (!INDICE.some(x => x.id === PAQUETE_PEDIDO)) return faltaPaquete(`No hay ningún paquete «${PAQUETE_PEDIDO}».`);
  try { return await probarPaquete(PAQUETE_PEDIDO); }
  catch (e) { console.error(e); return faltaPaquete(`El paquete «${PAQUETE_PEDIDO}» no se ha podido cargar: ${e.message}`, e); }
}
export const Pack = await cargar();
export { ErrorPaquete };
if (Pack.avisos.length) console.warn('Avisos del paquete:\n' + Pack.avisos.join('\n'));
aplicarPaquete(Pack);

/* Los enlaces a otras páginas del juego siguen con este paquete */
for (const a of document.querySelectorAll('a[href$=".html"], a[href*=".html?"], a[href*=".html#"]')) a.href = conPaquete(a.getAttribute('href'));

export const t = crearT(Pack.textosCargados);
export const tHtml = (clave, vars) => conMarcas(t(clave, vars), ic);
/* Textos del HTML estático: data-t (texto), data-t-html (con marcas), data-t-title y data-t-aria (atributos) */
export function aplicarTextos(raiz = document) {
  for (const el of raiz.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
  for (const el of raiz.querySelectorAll('[data-t-html]')) el.innerHTML = tHtml(el.dataset.tHtml);
  for (const el of raiz.querySelectorAll('[data-t-title]')) el.title = t(el.dataset.tTitle);
  for (const el of raiz.querySelectorAll('[data-t-aria]')) el.setAttribute('aria-label', t(el.dataset.tAria));
}

/* Iconos del paquete: sustituyen o añaden a los del motor. Solo dibujo: se quita lo que pueda ejecutar código */
const limpiarSvg = svg => svg.replace(/^[\s\S]*?<svg[^>]*>|<\/svg>\s*$/g, '')
  .replace(/<(script|foreignObject|iframe|style)[\s\S]*?<\/\1>/gi, '')
  .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '').replace(/(href\s*=\s*["'])\s*javascript:[^"']*/gi, '$1#');
await Promise.all(Object.entries(Pack.iconos || {}).map(async ([nombre, ruta]) => {
  try { const r = await fetch(ruta); if (r.ok) ICONS[nombre] = limpiarSvg(await r.text()); }
  catch (e) { console.warn(`Icono ${nombre}:`, e.message); }
}));

/* Tema y fuentes: hojas de estilo después de las del juego (las sustituyen). Se espera a que estén para no parpadear */
const hoja = href => new Promise(res => {
  const l = document.createElement('link');
  l.rel = 'stylesheet'; l.href = href; l.onload = l.onerror = res;
  document.head.appendChild(l);
});
for (const f of Pack.tema?.fuentes || []) if (!/\.(woff2?|ttf|otf)$/i.test(f)) hoja(f);   // las fuentes no hacen esperar
const fuentesSueltas = (Pack.tema?.fuentes || []).filter(f => /\.(woff2?|ttf|otf)$/i.test(f));
if (fuentesSueltas.length) {   // archivos de fuente del paquete: @font-face con el nombre del archivo
  const st = document.createElement('style');
  st.textContent = fuentesSueltas.map(f => `@font-face{font-family:"${f.split(/[\/#]/).pop().replace(/\.\w+$/, '').replace(/"/g, '')}";src:url("${f}");font-display:swap}`).join('\n');
  document.head.appendChild(st);
}
await Promise.all(Pack.css.map(hoja));

const I = Pack.identidad;
document.title = I.nombreJuego + (document.title ? ` — ${document.title}` : '');
document.querySelector('meta[name="apple-mobile-web-app-title"]')?.setAttribute('content', I.nombreCorto || I.nombreJuego);
if (I.iconoApp) for (const l of document.querySelectorAll('link[rel~="icon"],link[rel="apple-touch-icon"]')) l.href = I.iconoApp;
if (I.idioma) document.documentElement.lang = I.idioma;
