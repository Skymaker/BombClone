// Utilidades comunes de las pruebas en navegador
import { readFileSync } from 'node:fs';
import { expect } from '@playwright/test';

export const fixture = nombre => JSON.parse(readFileSync(new URL(`../fixtures/${nombre}`, import.meta.url), 'utf8'));

// Errores de la página: se recogen para comprobar al final que no hubo ninguno
export function vigilarErrores(page) {
  const errores = [];
  page.on('pageerror', e => errores.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errores.push(m.text()); });
  return errores;
}

// Abre el juego (con semilla y reloj manual) y espera a que termine de arrancar. Sin paquete= en la consulta, frikimalismo
export async function abrirJuego(page, consulta = '') {
  if (!/(^|&)paquete=/.test(consulta)) consulta = ['paquete=frikimalismo', consulta].filter(Boolean).join('&');
  // Sin esperar al evento load (fuentes de Google): basta con que el juego diga que está listo
  await page.goto(`/juego.html?semilla=1&prueba&${consulta}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.FB?.listo === true, null, { timeout: 45_000 });
}

// Empieza un nivel (objeto JSON) y salta la presentación
export async function jugar(page, nivel) {
  const s = await page.evaluate(L => FB.jugar(L), nivel);
  expect(s.estado).toBe('intro');
  return page.evaluate(() => FB.empezar());
}

export const estado = page => page.evaluate(() => FB.estado());
export const avanzar = (page, s) => page.evaluate(s => FB.avanzar(s), s);
