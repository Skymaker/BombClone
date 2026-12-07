// Humo: las páginas abren sin errores y el menú está completo
import { test, expect } from './base.js';
import { abrirJuego, vigilarErrores } from './ayuda.js';

test('el juego arranca en el menú sin errores', async ({ page }) => {
  const errores = vigilarErrores(page);
  await abrirJuego(page);
  await expect(page.locator('#menu')).toBeVisible();
  await expect(page.locator('#btnPlay')).toBeVisible();
  await expect(page.locator('#carTrack canvas').first()).toBeVisible();
  expect(await page.evaluate(() => FB.lastLoopError)).toBeNull();
  expect(errores).toEqual([]);
});

test('los modelos 3D se cargan del paquete (no los de reserva)', async ({ page }) => {
  const fallos = [];
  page.on('response', r => { if (r.url().endsWith('.glb') && !r.ok()) fallos.push(r.url()); });
  await abrirJuego(page);
  expect(fallos).toEqual([]);
  const nombres = await page.evaluate(() => Object.keys(FB.MODELS).sort());
  expect(nombres).toEqual(['bloque', 'bomba', 'llama', 'llave', 'muro', 'objeto', 'personaje', 'salida']);
});

test('caras.html arranca sin errores', async ({ page }) => {
  const errores = vigilarErrores(page);
  await page.goto('/caras.html?paquete=frikimalismo');
  await expect(page.locator('body')).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(errores).toEqual([]);
});
