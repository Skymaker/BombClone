/* Utilidades del navegador comunes a las páginas. */
import { Store } from '../core/almacen.js';
export function downloadBlob(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

export function blobToImage(blob) {
  return new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => rej(new Error('Imagen no válida'));
    im.src = URL.createObjectURL(blob);
  });
}
export async function loadAssetImage(id) {
  if (!id) return null;
  try {
    const a = await Store.getAsset(id);
    return a && a.kind === 'image' ? await blobToImage(a.blob) : null;
  } catch { return null; }
}
