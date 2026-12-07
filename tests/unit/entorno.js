// Entorno de Node para probar js/core: IndexedDB en memoria y JSZip de npm (en el navegador viene del CDN)
import 'fake-indexeddb/auto';
import JSZip from 'jszip';
import { readFileSync } from 'node:fs';

globalThis.JSZip = JSZip;
export const fixture = nombre => JSON.parse(readFileSync(new URL(`../fixtures/${nombre}`, import.meta.url), 'utf8'));
export const archivo = (nombre, datos, type = '') => new File([datos], nombre, { type });
