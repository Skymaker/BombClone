// Importar y exportar niveles y paquetes de niveles desde Configuración
import { test, expect } from './base.js';
import { readFileSync } from 'node:fs';
import JSZip from 'jszip';
import { abrirJuego, fixture, vigilarErrores } from './ayuda.js';

const NIVEL = fixture('nivel-prueba.json');

async function abrirConfig(page) {
  await page.locator('#btnConfig').click();
  await expect(page.locator('#config')).toBeVisible();
}
const subir = (page, name, buffer, mimeType) => page.locator('#fileIn').setInputFiles({ name, mimeType, buffer });
async function descargar(page, accion) {
  const [d] = await Promise.all([page.waitForEvent('download'), accion()]);
  return { nombre: d.suggestedFilename(), zip: await JSZip.loadAsync(readFileSync(await d.path())) };
}
const filaNivel = (page, nombre) => page.locator('#levelList .row', { hasText: nombre });
const filaGrupo = (page, nombre) => page.locator('#groupList .row', { hasText: nombre });

let errores;
test.beforeEach(async ({ page }) => { errores = vigilarErrores(page); await abrirJuego(page); await abrirConfig(page); });
test.afterEach(() => expect(errores).toEqual([]));

test('importar un nivel .json, exportarlo como .zip y volver a importarlo', async ({ page }) => {
  await subir(page, 'nivel.json', Buffer.from(JSON.stringify(NIVEL)), 'application/json');
  await expect(page.locator('#toast')).toContainText('Importado: Nivel de prueba');
  await expect(filaNivel(page, 'Nivel de prueba')).toHaveCount(1);

  const { nombre, zip } = await descargar(page, () => filaNivel(page, 'Nivel de prueba').getByTitle('Exportar .zip').click());
  expect(nombre).toBe('nivel-de-prueba.frikibomber.zip');
  const L = JSON.parse(await zip.file('level.json').async('string'));
  expect(L).toMatchObject({ id: 'prueba-basico', name: 'Nivel de prueba', tiles: NIVEL.tiles, exit: NIVEL.exit, items: NIVEL.items });
  expect(JSON.parse(await zip.file('assets.json').async('string'))).toEqual([]);

  // Reimportar con otro nombre: mismo id → sustituye, no duplica
  L.name = 'Nivel reimportado';
  zip.file('level.json', JSON.stringify(L));
  await subir(page, 'otro.zip', await zip.generateAsync({ type: 'nodebuffer' }), 'application/zip');
  await expect(filaNivel(page, 'Nivel reimportado')).toHaveCount(1);
  await expect(filaNivel(page, 'Nivel de prueba')).toHaveCount(0);
});

test('exportar el paquete incluido y reimportarlo como grupo propio', async ({ page }) => {
  const { nombre, zip } = await descargar(page, () =>
    filaGrupo(page, 'Temporada 1').getByTitle('Exportar el paquete de niveles (.niveles.zip)').click());
  expect(nombre).toBe('temporada-1.niveles.zip');
  const grupo = JSON.parse(await zip.file('grupo.json').async('string'));
  expect(grupo).toMatchObject({ tipo: 'paquete-niveles', version: 1, nombre: 'Temporada 1' });
  expect(grupo.niveles).toHaveLength(11);
  for (const n of grupo.niveles) expect(zip.file(n.carpeta + 'level.json'), n.carpeta).toBeTruthy();

  await subir(page, nombre, await zip.generateAsync({ type: 'nodebuffer' }), 'application/zip');
  // El nombre solo se desambigua frente a los grupos propios, no frente al paquete incluido
  await expect(page.locator('#toast')).toContainText('Importado el paquete de niveles «Temporada 1» (11 niveles)');
  await expect(page.locator('#groupList .row', { hasText: 'Temporada 1' })).toHaveCount(2);
  await expect(page.locator('#groupList .row', { hasText: 'Temporada 1' }).filter({ hasNotText: 'Incluido' })).toContainText('11 niveles');
  // Al importarlos dejan de ser «incluidos»: tienen ids propios
  const ids = await page.evaluate(async () => (await FB.Store.listLevels()).map(L => L.id));
  expect(ids).toHaveLength(11);
  expect(ids.some(id => id.startsWith('builtin-'))).toBe(false);
});

test('un archivo que no es un nivel da un aviso y no rompe nada', async ({ page }) => {
  await subir(page, 'roto.json', Buffer.from('{"hola": 1}'), 'application/json');
  await expect(page.locator('#toast')).toContainText('Error al importar');
  await subir(page, 'roto.zip', Buffer.from('esto no es un zip'), 'application/zip');
  await expect(page.locator('#toast')).toContainText('Error al importar');
});
