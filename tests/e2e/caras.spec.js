// caras.html: importar y exportar paquetes de caras (la cámara y MediaPipe no se prueban aquí)
import { test, expect } from './base.js';
import { readFileSync } from 'node:fs';
import JSZip from 'jszip';
import { pngCuadrado } from '../png.js';
import { vigilarErrores, abrirJuego, jugar } from './ayuda.js';

let errores;
test.beforeEach(async ({ page }) => {
  errores = vigilarErrores(page);
  await page.goto('/caras.html?paquete=frikimalismo', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#packList')).not.toBeEmpty();
});
test.afterEach(() => expect(errores).toEqual([]));

// Dos caras; la roja, en el jugador y movida; cada cara recuerda su posición en cada personaje
async function zipPrueba() {
  const zip = new JSZip();
  zip.file('caras/01-roja.png', pngCuadrado(64, [220, 30, 30, 255]));
  zip.file('caras/02-azul.png', pngCuadrado(64, [30, 30, 220, 255]));
  zip.file('paquete.json', JSON.stringify({
    tipo: 'paquete-caras', version: 1, nombre: 'Prueba', caras: ['caras/01-roja.png', 'caras/02-azul.png'],
    reparto: { player: { face: 'caras/01-roja.png', color: '#112233', faceStyle: 'cutout', costume: 'radio', faceOffset: { x: 0.1, y: -0.05 } },
               enemies: { wander: { face: 'caras/02-azul.png', faceOffset: { x: -0.2, y: 0 } } } },
    posiciones: {
      'caras/01-roja.png': { player: { faceOffset: { x: 0.1, y: -0.05 } } },
      'caras/02-azul.png': { player: { topOffset: { x: 0, y: 0.2 } }, wander: { faceOffset: { x: -0.2, y: 0 } } },
    },
  }));
  return zip.generateAsync({ type: 'nodebuffer' });
}
async function importarPrueba(page) {
  await page.locator('#packIn').setInputFiles({ name: 'prueba.caras.zip', mimeType: 'application/zip', buffer: await zipPrueba() });
  await expect(page.locator('#toast')).toContainText('Paquete de caras «Prueba» importado: 2 caras');
  await expect(page.locator('#packName')).toHaveValue('Prueba');
}

test('importar un paquete .caras.zip con reparto y exportarlo igual', async ({ page }) => {
  await importarPrueba(page);

  const [d] = await Promise.all([page.waitForEvent('download'), page.locator('#btnPackExport').click()]);
  expect(d.suggestedFilename()).toBe('prueba.caras.zip');
  const out = await JSZip.loadAsync(readFileSync(await d.path()));
  const info = JSON.parse(await out.file('paquete.json').async('string'));
  expect(info).toMatchObject({ tipo: 'paquete-caras', version: 1, nombre: 'Prueba' });
  expect(info.caras).toHaveLength(2);
  expect(info.reparto.player).toMatchObject({ color: '#112233', faceStyle: 'cutout', costume: 'radio', face: info.caras[0] });
  expect(info.reparto.enemies.wander.face).toBe(info.caras[1]);
  expect(info.reparto.player.faceOffset).toEqual({ x: 0.1, y: -0.05 });
  expect(info.posiciones).toEqual({
    [info.caras[0]]: { player: { faceOffset: { x: 0.1, y: -0.05 } } },
    [info.caras[1]]: { player: { topOffset: { x: 0, y: 0.2 } }, wander: { faceOffset: { x: -0.2, y: 0 } } },
  });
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

test('posición de la cara y de lo que lleva encima: se ve en el visor y la usa el juego', async ({ page }) => {
  await page.locator('#faceTargets button', { hasText: 'Spoiler' }).click();
  const visor = page.frameLocator('#posView');
  // El visor enseña al Spoiler solo, con sus cuernos encima de la cara
  const enVisor = () => page.evaluate(() => {
    const G = document.getElementById('posView').contentWindow.FB?.G, e = G?.enemies[0];
    if (!e) return null;
    const c = e.mesh.userData.parts.card;
    return { tipo: e.type, encima: e.mesh.userData.parts.overFace.length, centro: [+c.center.x.toFixed(3), +c.center.y.toFixed(3)], top: c.userData.top };
  });
  await expect.poll(async () => (await enVisor())?.tipo, { timeout: 15000 }).toBe('chaser');
  expect((await enVisor()).encima).toBeGreaterThan(0);
  await expect(visor.locator('#c')).toBeVisible();
  const mover = (id, v) => page.locator('#' + id).evaluate((e, v) => {
    e.value = v; e.dispatchEvent(new Event('input')); e.dispatchEvent(new Event('change'));
  }, v);
  await mover('posFaceX', 0.15); await mover('posFaceY', -0.12); await mover('posTopY', 0.08);
  await expect.poll(async () => (await enVisor())?.top).toEqual({ x: 0, y: 0.08 });
  const centro = (await enVisor()).centro;
  expect(centro[0]).toBeLessThan(0.5);   // a la derecha: el centro de la tarjeta se va a la izquierda
  // Se guarda en el reparto y el juego lo aplica
  const reparto = await page.evaluate(async () => {
    const { loadPacks, activePack } = await import('./js/core/almacen.js');
    return activePack(await loadPacks()).cast.enemies.chaser;
  });
  expect(reparto).toMatchObject({ faceOffset: { x: 0.15, y: -0.12 }, topOffset: { x: 0, y: 0.08 } });
  await abrirJuego(page);
  const nivel = await page.evaluate(() => FB.BUILTIN_PACK.levels.find(l => l.enemies.some(e => e.type === 'chaser')));
  await jugar(page, nivel);
  const enJuego = await page.evaluate(() => {
    const c = FB.G.enemies.find(e => e.type === 'chaser').mesh.userData.parts.card;
    return { centro: [+c.center.x.toFixed(3), +c.center.y.toFixed(3)], top: c.userData.top };
  });
  expect(enJuego).toEqual({ centro, top: { x: 0, y: 0.08 } });
  // «Volver a su sitio» lo quita
  await page.goto('/caras.html?paquete=frikimalismo');
  await page.locator('#faceTargets button', { hasText: 'Spoiler' }).click();
  await page.locator('#btnPosReset').click();
  await expect(page.locator('#btnPosReset')).toBeDisabled();
  await expect.poll(async () => (await enVisor())?.top).toEqual({ x: 0, y: 0 });
});

test('cada cara recuerda su posición en cada personaje del paquete', async ({ page }) => {
  await importarPrueba(page);
  const valor = id => page.locator('#' + id).inputValue().then(Number);
  const cara = nombre => page.locator(`#packFaces .face[title*="${nombre}"]`);
  // El jugador lleva la roja, movida
  expect([await valor('posFaceX'), await valor('posFaceY'), await valor('posTopY')]).toEqual([0.1, -0.05, 0]);
  // Con la azul, la posición que tenía la azul en el jugador
  await cara('azul').click();
  await expect.poll(() => valor('posTopY')).toBe(0.2);
  expect(await valor('posFaceX')).toBe(0);
  await page.locator('#posFaceX').evaluate(e => { e.value = 0.3; e.dispatchEvent(new Event('input')); e.dispatchEvent(new Event('change')); });
  // Vuelve la roja con la suya, y la azul con la que se le acaba de poner
  await cara('roja').click();
  await expect.poll(() => valor('posFaceX')).toBe(0.1);
  expect(await valor('posTopY')).toBe(0);
  await cara('azul').click();
  await expect.poll(() => valor('posFaceX')).toBe(0.3);
  expect(await valor('posTopY')).toBe(0.2);
  // Quitar la cara del paquete olvida sus posiciones
  const posiciones = () => page.evaluate(async () => {
    const { loadPacks } = await import('./js/core/almacen.js');
    const P = await loadPacks();
    return Object.keys(P.packs.find(p => p.name === 'Prueba').positions);
  });
  expect((await posiciones()).length).toBe(2);
  await cara('azul').locator('button').click();
  await page.locator('#fbRemove').click();
  await expect.poll(posiciones).toHaveLength(1);
});
