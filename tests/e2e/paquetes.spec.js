// Paquetes de personalización: el juego con el paquete neutro (base) y con el de por defecto (frikimalismo)
import { test, expect } from './base.js';
import { abrirJuego, vigilarErrores, jugar, estado, avanzar } from './ayuda.js';

test('por defecto se usa frikimalismo: su título, logo, reparto y la Temporada 1', async ({ page }) => {
  const errores = vigilarErrores(page);
  await abrirJuego(page);
  expect(await page.evaluate(() => FB.Pack.capas)).toEqual(['base', 'frikimalismo']);
  await expect(page.locator('#logoTitle')).toHaveText('FRIKIBOMBER');
  await expect(page.locator('#logoImg')).toHaveAttribute('href', 'paquetes/frikimalismo/logo.png');
  await expect(page).toHaveTitle('Frikibomber — Juego');
  expect(await page.evaluate(() => [FB.ENEMY_TYPES.wander.name, FB.BUILTIN_PACK.levels.length])).toEqual(['Opinólogo', 11]);
  expect(errores).toEqual([]);
});

test('?paquete=base: juego neutro, sin marca, con modelos hechos por código y su nivel de práctica', async ({ page }) => {
  const errores = vigilarErrores(page);
  const glb = [];
  page.on('request', r => { if (r.url().endsWith('.glb') || r.url().includes('/frikimalismo/')) glb.push(r.url()); });
  await abrirJuego(page, 'paquete=base');
  expect(await page.evaluate(() => FB.Pack.capas)).toEqual(['base']);
  await expect(page.locator('#logoTitle')).toHaveText('BOMBAS 3D');
  await expect(page.locator('#logoImg')).toHaveCount(0);
  await expect(page.locator('#lema')).toContainText('Rompe bloques');
  expect(glb).toEqual([]);
  const textos = await page.evaluate(() => document.body.innerText);
  expect(textos).not.toMatch(/frikibomber|frikimalismo|opinólogo|mx dollar|maximus/i);

  await page.locator('#btnHelp').click();
  await expect(page.locator('#helpEnemies')).toContainText('Vagabundo');
  await expect(page.locator('#helpItems')).toContainText('Moneda');
  await page.locator('#btnHelpBack').click();

  const L = await page.evaluate(() => FB.BUILTIN_PACK.levels[0]);
  expect(L.id).toBe('builtin-base01');
  await jugar(page, L);
  await avanzar(page, 1);
  const s = await estado(page);
  expect(s.estado).toBe('playing');
  expect(s.enemigos.map(e => e.tipo)).toEqual(['wander', 'wander']);
  expect(errores).toEqual([]);
});

test('un paquete que no existe: se usa el de por defecto', async ({ page }) => {
  await abrirJuego(page, 'paquete=no-existe');
  expect(await page.evaluate(() => FB.Pack.id)).toBe('frikimalismo');
});

test('caras.html adopta el paquete: nombres del reparto y tema', async ({ page }) => {
  const errores = vigilarErrores(page);
  await page.goto('/caras.html?paquete=base');
  await expect(page.locator('#castNames')).toHaveText('Vagabundo, Perseguidor y Bombardero');
  await page.goto('/caras.html');
  await expect(page.locator('#castNames')).toHaveText('Opinólogo, Spoiler y Troll');
  expect(errores).toEqual([]);
});
