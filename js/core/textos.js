/* Textos del paquete: t('menu.jugar') → «Jugar»; t('fin.record', { record: 900 }) → «Récord: 900».
   Si falta una clave, devuelve la propia clave (se ve enseguida qué falta).
   Módulo puro: sin DOM ni Three.js (se prueba con node --test). */
import { esc } from './util.js';

export function crearT(textos) {
  return (clave, vars = {}) => {
    const v = clave.split('.').reduce((o, k) => o?.[k], textos);
    if (typeof v !== 'string') return clave;
    return v.replace(/\{(\w+)\}/g, (m, k) => k in vars ? String(vars[k]) : m);
  };
}
/* Texto con marcas, para meterlo como HTML sin riesgo: todo se escapa y luego **negrita** → <b> y {ic:nombre} → icono */
export const conMarcas = (texto, ic) =>
  esc(texto).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\{ic:([\w-]+)\}/g, (_, n) => ic(n));
