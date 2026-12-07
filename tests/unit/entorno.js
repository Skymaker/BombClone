// Entorno de Node para probar js/core: IndexedDB en memoria y JSZip de npm (en el navegador viene del CDN)
import 'fake-indexeddb/auto';
import JSZip from 'jszip';
import { readFileSync } from 'node:fs';

globalThis.JSZip = JSZip;
// Los catálogos salen del paquete: las pruebas usan el que se sirve por defecto, frikimalismo
import { usarPaquete } from './paquete-disco.js';
export const PAQUETE = await usarPaquete('frikimalismo');
export const nivelesDelPaquete = (P = PAQUETE) => P.nivelesCargados.flatMap(g => g.niveles);
export const fixture = nombre => JSON.parse(readFileSync(new URL(`../fixtures/${nombre}`, import.meta.url), 'utf8'));
export const archivo = (nombre, datos, type = '') => new File([datos], nombre, { type });
