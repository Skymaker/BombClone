/* Paquete activo en el navegador. Se importa el primero: espera (await) a tenerlo cargado, rellena los catálogos y
   pone el tema, las fuentes y los iconos del paquete antes de que la página haga nada más.
   Cuál: ?paquete=<id> en la URL, si no el elegido en Configuración (localStorage fbPaquete), si no el primero de
   paquetes/index.json. Si el elegido no se puede cargar, se usa base y se avisa en la consola. */
import { cargarPaquete } from '../core/paquetes.js';
import { aplicarPaquete } from '../core/catalogo.js';
import { ICONS, ic } from '../core/iconos.js';
import { crearT, conMarcas } from '../core/textos.js';

const leerJSON = async ruta => {
  const r = await fetch(ruta);
  if (!r.ok) throw new Error(`${ruta}: ${r.status}`);
  return r.json();
};
export const PAQUETE_PEDIDO = new URLSearchParams(location.search).get('paquete') || localStorage.getItem('fbPaquete') || '';

async function cargar() {
  const indice = await leerJSON('paquetes/index.json');
  const id = indice.some(x => x.id === PAQUETE_PEDIDO) ? PAQUETE_PEDIDO : indice[0].id;
  try { return await cargarPaquete(id, leerJSON, { indice }); }
  catch (e) {
    console.error(e);
    if (id === 'base') throw e;
    return cargarPaquete('base', leerJSON, { indice });
  }
}
export const Pack = await cargar();
if (Pack.avisos.length) console.warn('Avisos del paquete:\n' + Pack.avisos.join('\n'));
aplicarPaquete(Pack);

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
  st.textContent = fuentesSueltas.map(f => `@font-face{font-family:"${f.split('/').pop().replace(/\.\w+$/, '').replace(/"/g, '')}";src:url("${f}");font-display:swap}`).join('\n');
  document.head.appendChild(st);
}
await Promise.all(Pack.css.map(hoja));

const I = Pack.identidad;
document.title = I.nombreJuego + (document.title ? ` — ${document.title}` : '');
document.querySelector('meta[name="apple-mobile-web-app-title"]')?.setAttribute('content', I.nombreCorto || I.nombreJuego);
if (I.iconoApp) for (const l of document.querySelectorAll('link[rel~="icon"],link[rel="apple-touch-icon"]')) l.href = I.iconoApp;
if (I.idioma) document.documentElement.lang = I.idioma;
