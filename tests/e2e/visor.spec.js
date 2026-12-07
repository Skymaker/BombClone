// Visor para un editor de niveles externo: juego.html?preview=1 recibe niveles por postMessage (docs/ESPEC-EDITOR.md)
import { test, expect } from './base.js';
import { fixture, vigilarErrores } from './ayuda.js';

test('monta el nivel que recibe, sin lógica de juego y con lo oculto a la vista', async ({ page }) => {
  const errores = vigilarErrores(page);
  await page.goto('/juego.html?preview=1&semilla=1&paquete=frikimalismo', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.FB?.listo === true);
  await expect(page.locator('#menu')).toBeHidden();
  await page.evaluate(L => postMessage({ type: 'frikibomber-preview', level: L, view: { yaw: 0.3, pitch: 1, zoom: 1.2 } }, location.origin), fixture('nivel-prueba.json'));
  await expect.poll(() => page.evaluate(() => FB.G?.state)).toBe('preview');
  const s = await page.evaluate(() => FB.estado());
  expect(s.nivel).toBe('prueba-basico');
  expect(s.objetos.find(o => o.tipo === 'fire').visible).toBe(true); // bajo el bloque, pero el visor lo enseña
  // Otro nivel sustituye al anterior
  await page.evaluate(L => postMessage({ type: 'frikibomber-preview', level: L }, location.origin), fixture('nivel-enemigo.json'));
  await expect.poll(() => page.evaluate(() => FB.G?.L.id)).toBe('prueba-enemigo');
  expect(errores).toEqual([]);
});
