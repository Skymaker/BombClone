/* Iconos para el navegador: <i data-ic> → <svg> y versión <img> para dibujar en canvas. */
import { ICONS, ic } from '../core/iconos.js';
// <i data-ic="nombre"></i> del HTML estático → <svg>
export function hydrateIcons(root = document) {
  root.querySelectorAll('i[data-ic]').forEach(i => { i.outerHTML = ic(i.dataset.ic); });
}
/* Versión <img> de cada icono (para canvas). Se crean al pedirlas, no al cargar este módulo:
   el paquete sustituye o añade iconos en ICONS después (js/web/paquete.js) y este módulo no depende
   de él, así que podría evaluarse antes y quedarse con los del motor. Se rehace si el dibujo cambia. */
const ICON_IMG = {};
function imagen(name) {
  const svg = ICONS[name];
  if (svg == null) return undefined;
  const c = ICON_IMG[name];
  if (c?.svg === svg) return c;
  const im = new Image();
  im.svg = svg;
  im.listo = new Promise(res => { im.onload = im.onerror = () => res(); });
  im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24" color="#fff">${svg}</svg>`);
  return ICON_IMG[name] = im;
}
// Carga todas las de ICONS tal como estén ahora (llamar con el paquete ya aplicado)
export const cargarIconos = () => Promise.all(Object.keys(ICONS).map(n => imagen(n).listo));
export const iconImg = name => imagen(name);
