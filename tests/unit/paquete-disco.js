// Carga un paquete de paquetes/ desde el disco (en el navegador se usa fetch) y lo aplica a los catálogos
import { readFileSync } from 'node:fs';
import { cargarPaquete } from '../../js/core/paquetes.js';
import { aplicarPaquete } from '../../js/core/catalogo.js';

const RAIZ = new URL('../../', import.meta.url);
export const leerDisco = async ruta => JSON.parse(readFileSync(new URL(ruta, RAIZ), 'utf8'));
export const cargarDeDisco = (id, opciones) => cargarPaquete(id, leerDisco, opciones);
export async function usarPaquete(id = 'frikimalismo') {
  const P = await cargarDeDisco(id);
  aplicarPaquete(P);
  return P;
}
