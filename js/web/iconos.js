/* Iconos para el navegador: <i data-ic> → <svg> y versión <img> para dibujar en canvas. */
import { ICONS, ic } from '../core/iconos.js';
// <i data-ic="nombre"></i> del HTML estático → <svg>
export function hydrateIcons(root = document) {
  root.querySelectorAll('i[data-ic]').forEach(i => { i.outerHTML = ic(i.dataset.ic); });
}
// Versión <img> de cada icono (para canvas): se cargan todas al principio
export const ICON_IMG = {};
export const iconsReady = Promise.all(Object.keys(ICONS).map(name => new Promise(res => {
  const im = new Image();
  im.onload = im.onerror = () => res();
  im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24" color="#fff">${ICONS[name]}</svg>`);
  ICON_IMG[name] = im;
})));
export const iconImg = name => ICON_IMG[name];
