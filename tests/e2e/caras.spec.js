// caras.html: importar y exportar paquetes de caras (la cámara y MediaPipe no se prueban aquí)
import { test, expect } from './base.js';
import { readFileSync } from 'node:fs';
import JSZip from 'jszip';
import { pngCuadrado } from '../png.js';
import { vigilarErrores } from './ayuda.js';

let errores;
test.beforeEach(async ({ page }) => {
  errores = vigilarErrores(page);
  await page.goto('/caras.html?paquete=frikimalismo', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#packList')).not.toBeEmpty();
});
test.afterEach(() => expect(errores).toEqual([]));

test('importar un paquete .caras.zip con reparto y exportarlo igual', async ({ page }) => {
  const zip = new JSZip();
  zip.file('caras/01-roja.png', pngCuadrado(64, [220, 30, 30, 255]));
  zip.file('caras/02-azul.png', pngCuadrado(64, [30, 30, 220, 255]));
  zip.file('paquete.json', JSON.stringify({
    tipo: 'paquete-caras', version: 1, nombre: 'Prueba', caras: ['caras/01-roja.png', 'caras/02-azul.png'],
    reparto: { player: { face: 'caras/01-roja.png', color: '#112233', faceStyle: 'cutout', costume: 'radio' },
               enemies: { wander: { face: 'caras/02-azul.png' } } },
  }));
  await page.locator('#packIn').setInputFiles({ name: 'prueba.caras.zip', mimeType: 'application/zip', buffer: await zip.generateAsync({ type: 'nodebuffer' }) });
  await expect(page.locator('#toast')).toContainText('Paquete de caras «Prueba» importado: 2 caras');
  await expect(page.locator('#packName')).toHaveValue('Prueba');

  const [d] = await Promise.all([page.waitForEvent('download'), page.locator('#btnPackExport').click()]);
  expect(d.suggestedFilename()).toBe('prueba.caras.zip');
  const out = await JSZip.loadAsync(readFileSync(await d.path()));
  const info = JSON.parse(await out.file('paquete.json').async('string'));
  expect(info).toMatchObject({ tipo: 'paquete-caras', version: 1, nombre: 'Prueba' });
  expect(info.caras).toHaveLength(2);
  expect(info.reparto.player).toMatchObject({ color: '#112233', faceStyle: 'cutout', costume: 'radio', face: info.caras[0] });
  expect(info.reparto.enemies.wander.face).toBe(info.caras[1]);
  // Cada PNG exportado lleva la marca tEXt con su nombre e id
  const png = Buffer.from(await out.file(info.caras[0]).async('uint8array'));
  expect(png.includes(Buffer.from('tEXtCaraJuego\0', 'latin1'))).toBe(true);
});

test('un .zip sin imágenes da un aviso', async ({ page }) => {
  const zip = new JSZip(); zip.file('nada.txt', 'hola');
  await page.locator('#packIn').setInputFiles({ name: 'vacio.zip', mimeType: 'application/zip', buffer: await zip.generateAsync({ type: 'nodebuffer' }) });
  await expect(page.locator('#toast')).toContainText('no tiene imágenes');
});

test('borrar paquetes desde la lista; el único no se puede borrar', async ({ page }) => {
  page.on('dialog', d => d.accept());
  const filas = page.locator('#packList .row'), papelera = i => filas.nth(i).locator('button.del');
  await expect(filas).toHaveCount(1);
  await expect(papelera(0)).toBeDisabled();
  await expect(page.locator('#btnPackDel')).toBeDisabled();
  await page.locator('#btnPackNew').click();
  await expect(filas).toHaveCount(2);
  await expect(papelera(0)).toBeEnabled();
  // Borrar el que usa el juego: pasa a usarse el que queda
  await filas.nth(1).locator('button').first().click();
  await expect(filas.nth(1).locator('.badge')).toHaveText('en uso');
  await papelera(1).click();
  await expect(filas).toHaveCount(1);
  await expect(page.locator('#toast')).toContainText('El juego usa ahora');
  await expect(filas.nth(0).locator('.badge')).toHaveText('en uso');
  await expect(papelera(0)).toBeDisabled();
});
