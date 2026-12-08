// PakEd (paked.html): crear un paquete, editarlo, comprobarlo, exportarlo y probarlo en el juego
import { test, expect } from './base.js';
import JSZip from 'jszip';
import { readFile } from 'node:fs/promises';
import { vigilarErrores } from './ayuda.js';
import { pngCuadrado } from '../png.js';

const listo = page => page.waitForFunction(() => window.PakEd?.listo === true);
const seccion = (page, id) => page.locator(`nav [data-seccion="${id}"]`).click();
const estado = page => page.locator('#estadoCuerpo');
const esperarComprobado = page => page.waitForFunction(() => !document.querySelector('#estadoCuerpo').classList.contains('vacio'));

async function nuevo(page, nombre) {
  await page.goto('/paked.html');
  await expect(page.locator('#dlgNuevo')).toBeVisible();   // sin borrador: empieza con «Paquete nuevo»
  await page.getByLabel('Nombre', { exact: true }).fill(nombre);
  await page.locator('#dlgNuevo button[value="crear"]').click();
  await listo(page);
  await expect(page.locator('#titPaquete')).toContainText(nombre);
}

test('crear un paquete, cambiarle de todo, exportarlo y probarlo en el juego', async ({ page }) => {
  const errores = vigilarErrores(page);
  await nuevo(page, 'Islas Lejanas');
  await expect(estado(page)).toContainText('El paquete es válido');

  // Identidad: título, lema y logo
  await seccion(page, 'identidad');
  await page.getByLabel('Título del menú').fill('ISLAS');
  await page.getByLabel('Lema').fill('Rumbo al tesoro');
  await page.locator('.campo.archivo', { hasText: 'Logo del menú' }).locator('input[type=file]')
    .setInputFiles({ name: 'mi logo.png', mimeType: 'image/png', buffer: pngCuadrado(32, [200, 40, 40, 255]) });
  await expect(page.locator('.campo.archivo', { hasText: 'Logo del menú' })).toContainText('logo.png');

  // Tema: un color
  await seccion(page, 'tema');
  await page.getByLabel('Color secundario', { exact: true }).fill('#00aa55');
  // Textos: el botón Jugar
  await seccion(page, 'textos');
  await page.getByLabel('menu.jugar', { exact: true }).fill('¡Al abordaje!');
  // Enemigos: cambiar uno heredado y añadir otro
  await seccion(page, 'enemigos');
  await page.locator('details[data-id="enemigos:wander"] summary').click();
  await page.locator('details[data-id="enemigos:wander"]').getByLabel('Nombre').fill('Grumete');
  page.once('dialog', d => d.accept('kraken'));
  await page.getByRole('button', { name: 'Añadir enemigo…' }).click();
  await page.locator('details[data-id="enemigos:kraken"]').getByLabel('Nombre').fill('Kraken');
  // Reglas
  await seccion(page, 'reglas');
  await page.getByLabel('Vidas').fill('5');

  await expect(estado(page)).toContainText('El paquete es válido');
  const datos = await page.evaluate(() => PakEd.S.datos);
  expect(datos).toMatchObject({ id: 'islas-lejanas', hereda: 'base', identidad: { titulo: 'ISLAS', lema: 'Rumbo al tesoro', logo: 'logo.png' },
    tema: { css: 'tema.css' }, textos: { es: 'textos/es.json' }, reglas: { lives: 5 },
    enemigos: { wander: { nombre: 'Grumete' }, kraken: { nombre: 'Kraken', comportamiento: 'vagabundo' } } });

  // Exportar: un .paquete.zip con paquete.json y sus archivos
  const descarga = page.waitForEvent('download');
  await page.locator('#btnExportar').click();
  const d = await descarga;
  expect(d.suggestedFilename()).toBe('islas-lejanas.paquete.zip');
  const z = await JSZip.loadAsync(await readFile(await d.path()));
  expect(Object.keys(z.files).filter(n => !z.files[n].dir).sort()).toEqual(['logo.png', 'paquete.json', 'tema.css', 'textos/es.json']);
  expect(await z.file('tema.css').async('string')).toContain('--tema-2: #00aa55');
  expect(JSON.parse(await z.file('textos/es.json').async('string'))).toEqual({ menu: { jugar: '¡Al abordaje!' } });

  // Probar: se guarda en el juego y se abre en la vista previa
  await page.locator('#btnProbar').click();
  const juego = page.frameLocator('#vistaMarco');
  await expect(juego.locator('#logoTitle')).toHaveText('ISLAS', { timeout: 45_000 });
  await expect(juego.locator('#btnPlay')).toContainText('¡Al abordaje!');
  const marco = page.frame({ url: /juego\.html\?paquete=islas-lejanas/ });
  await marco.waitForFunction(() => window.FB?.listo === true, null, { timeout: 45_000 });
  expect(await marco.evaluate(() => [FB.Pack.id, FB.ENEMY_TYPES.wander.name, FB.ENEMY_TYPES.kraken.name, FB.Pack.reglas.lives,
    getComputedStyle(document.documentElement).getPropertyValue('--tema-2').trim()])).toEqual(['islas-lejanas', 'Grumete', 'Kraken', 5, '#00aa55']);
  await expect(page.locator('#titPaquete')).not.toContainText('sin guardar');

  // El borrador se conserva al volver a abrir PakEd
  await page.reload();
  await listo(page);
  expect(await page.evaluate(() => PakEd.S.datos.identidad.titulo)).toBe('ISLAS');
  expect(errores).toEqual([]);
});

test('los errores se ven y no dejan exportar ni guardar', async ({ page }) => {
  await nuevo(page, 'Con fallos');
  await seccion(page, 'enemigos');
  await page.locator('details[data-id="enemigos:wander"] summary').click();
  await page.locator('details[data-id="enemigos:wander"]').getByLabel('Vida (bombazos)').fill('0');
  await expect(estado(page)).toContainText('enemigos.wander.vida');
  await expect(page.locator('#btnExportar')).toBeDisabled();
  await expect(page.locator('#btnGuardar')).toBeDisabled();
  // Volver al heredado lo arregla
  await page.locator('details[data-id="enemigos:wander"] .campo', { hasText: 'Vida (bombazos)' }).getByTitle('Quitar el valor propio (vuelve a heredarse)').click();
  await expect(estado(page)).toContainText('El paquete es válido');
  await expect(page.locator('#btnExportar')).toBeEnabled();
  // Dos llaves: lo dice la comprobación del paquete completo (con lo heredado)
  await seccion(page, 'objetos');
  await page.locator('details[data-id="objetos:coin"] summary').click();
  await page.locator('details[data-id="objetos:coin"]').getByLabel('Efecto').selectOption('llave');
  await expect(estado(page)).toContainText('solo uno) con efecto «llave»');
});

test('abrir un paquete incluido: se puede exportar, y para guardarlo en el juego hay que cambiarle el id', async ({ page }) => {
  const errores = vigilarErrores(page);
  await page.goto('/paked.html?abrir=frikimalismo');
  await listo(page);
  await esperarComprobado(page);
  await expect(estado(page)).toContainText('El paquete es válido');
  await expect(estado(page)).toContainText('es el id de un paquete incluido');
  await expect(page.locator('#btnExportar')).toBeEnabled();
  await expect(page.locator('#btnGuardar')).toBeDisabled();
  // Trae sus archivos: modelos, logo y niveles
  const archivos = await page.evaluate(() => Object.keys(PakEd.S.archivos));
  expect(archivos).toEqual(expect.arrayContaining(['logo.png', 'tema.css', 'modelos/personaje.glb', 'niveles/temporada-1/grupo.json']));
  await seccion(page, 'niveles');
  await expect(page.locator('main')).toContainText('Temporada 1');
  await expect(page.locator('main')).toContainText('11 niveles');
  // Lo heredado sale como sugerencia: el nombre del vagabundo es de frikimalismo, la velocidad de base
  await seccion(page, 'enemigos');
  await page.locator('details[data-id="enemigos:wander"] summary').click();
  await expect(page.locator('details[data-id="enemigos:wander"]').getByLabel('Nombre')).toHaveValue('Opinólogo');
  await expect(page.locator('details[data-id="enemigos:wander"]').getByLabel('Velocidad (casillas/s)')).toHaveAttribute('placeholder', '1.9');

  await seccion(page, 'ficha');
  await page.locator('main').getByLabel('id', { exact: true }).fill('frikimalismo-mio');
  await expect(page.locator('#btnGuardar')).toBeEnabled();
  await page.locator('#btnGuardar').click();
  await expect(page.locator('#toast')).toContainText('Guardado en el juego');
  expect(await page.evaluate(async () => (await PakEd.Store.getPack('frikimalismo-mio'))?.datos.hereda)).toBe('base');
  expect(errores).toEqual([]);
});

test('desde el juego: Configuración → Paquete → «Editar en PakEd»', async ({ page }) => {
  await page.goto('/juego.html?paquete=base&semilla=1&prueba');
  await page.waitForFunction(() => window.FB?.listo === true, null, { timeout: 45_000 });
  await page.locator('#btnConfig').click();
  await page.locator('#gamePackList .row[data-pack="base"] button[title="Editar en PakEd"]').click();
  await page.waitForURL(/paked\.html\?abrir=base/);
  await listo(page);
  expect(await page.evaluate(() => PakEd.S.datos.id)).toBe('base');
  await expect(page.locator('#titPaquete')).toContainText('Base');
});

test('quitar trajes, dejar fuera enemigos y objetos, y cambiar un modelo hecho con código', async ({ page }) => {
  const errores = vigilarErrores(page);
  await nuevo(page, 'Sin Cosas');

  // Textos: al entrar se copia el heredado; si no se cambia, sigue siendo el heredado
  await seccion(page, 'textos');
  const jugar = page.getByLabel('menu.jugar', { exact: true });
  await jugar.click();
  await expect(jugar).toHaveValue('Jugar');
  await page.getByLabel('menu.comoJugar', { exact: true }).click();
  await expect(jugar).toHaveValue('');
  expect(await page.evaluate(() => PakEd.S.datos.textos)).toBeUndefined();
  await jugar.click();
  await jugar.press('End');
  await jugar.pressSequentially('!');
  await expect(jugar).toHaveValue('Jugar!');

  // Trajes: el básico no se quita; el locutor sí; el superhéroe no se puede elegir
  await seccion(page, 'jugador');
  await page.locator('details[data-id="traje:basic"] summary').click();
  await expect(page.locator('details[data-id="traje:basic"]')).toContainText('no se puede quitar');
  await expect(page.locator('details[data-id="traje:basic"] .botones')).toHaveCount(0);
  await page.locator('details[data-id="traje:radio"] summary').click();
  await page.locator('details[data-id="traje:radio"]').getByRole('button', { name: 'Quitar del paquete' }).click();
  await expect(page.locator('details[data-id="traje:radio"] summary')).toContainText('quitado');
  await page.locator('details[data-id="traje:hero"] summary').click();
  await page.locator('details[data-id="traje:hero"]').getByLabel('Se puede elegir en el juego').selectOption({ label: 'No' });

  // Enemigos y objetos fuera del paquete
  await seccion(page, 'enemigos');
  await page.locator('details[data-id="enemigos:bomber"] summary').click();
  await page.locator('details[data-id="enemigos:bomber"]').getByLabel('Incluir en el paquete').selectOption({ label: 'No' });
  await expect(page.locator('details[data-id="enemigos:bomber"] summary')).toContainText('no incluido');
  await seccion(page, 'objetos');
  await page.locator('details[data-id="objetos:kick"] summary').click();
  await page.locator('details[data-id="objetos:kick"]').getByLabel('Incluir en el paquete').selectOption({ label: 'No' });
  await seccion(page, 'reglas');
  await expect(page.locator('main')).not.toContainText('Patada (kick)');      // ya no está en las mejoras al azar

  // Modelos: una pestaña por pieza; la bomba hecha con código se copia y se le cambia el color
  await seccion(page, 'modelos');
  for (const n of ['Personajes', 'Bomba', 'Llama', 'Bloque rompible', 'Objeto', 'Llave', 'Salida', 'Muros'])
    await expect(page.getByRole('tab', { name: n, exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Bomba', exact: true }).click();
  await page.getByRole('button', { name: 'Copiar el heredado para cambiarlo' }).click();
  await page.getByLabel('Color de «bomba»', { exact: true }).fill('#cc2233');
  // Y un .glb, desactivado: se usa el hecho con código
  await page.locator('.campo.archivo', { hasText: 'Archivo .glb' }).locator('input[type=file]')
    .setInputFiles({ name: 'bomba.glb', mimeType: 'model/gltf-binary', buffer: await readFile('paquetes/frikimalismo/modelos/bomba.glb') });
  await page.getByLabel('Usar el modelo 3D').selectOption({ label: 'No' });
  await expect(page.locator('.modelo')).toContainText('En uso: el hecho con código');
  await expect(page.locator('.modelo')).toContainText('Arrastra para girarlo', { timeout: 30_000 });   // la vista 3D

  await expect(estado(page)).toContainText('El paquete es válido');
  const datos = await page.evaluate(() => PakEd.S.datos);
  expect(datos).toMatchObject({ jugador: { trajes: expect.arrayContaining([{ id: 'radio', quitar: true }, { id: 'hero', seleccionable: false }]) },
    enemigos: { bomber: { incluir: false } }, objetos: { kick: { incluir: false } },
    modelos: { bomba: { codigo: 'modelos/bomba.json', glb: 'modelos/bomba.glb', usarGlb: false } } });

  // En el juego
  await page.locator('#btnProbar').click();
  await expect.poll(() => !!page.frame({ url: /juego\.html\?paquete=sin-cosas/ }), { timeout: 20_000 }).toBe(true);
  const marco = page.frame({ url: /juego\.html\?paquete=sin-cosas/ });
  await marco.waitForFunction(() => window.FB?.listo === true, null, { timeout: 45_000 });
  const juego = await marco.evaluate(async () => {
    await FB.modelsReady;
    let bola;
    FB.MODELS.bomba.traverse(o => { if (o.isMesh && o.name === 'bola') bola = '#' + o.material.color.getHexString(); });
    return { enemigos: Object.keys(FB.ENEMY_TYPES), kick: 'kick' in FB.ITEM_TYPES, trajes: FB.Pack.jugador.trajes.map(t => t.id), bola,
      boton: document.querySelector('#btnPlay').textContent.trim() };
  });
  expect(juego).toEqual({ enemigos: ['wander', 'chaser', 'boss'], kick: false, trajes: ['basic', 'hero'], bola: '#cc2233', boton: expect.stringContaining('Jugar!') });
  expect(errores).toEqual([]);
});
