import { test } from 'node:test';
import assert from 'node:assert/strict';
import { archivo, fixture } from './entorno.js';
import { Store, loadGroups } from '../../js/core/almacen.js';
import { levelZip, groupZip, importLevelsFile, importLevelFile } from '../../js/core/zip.js';
import { normalizeLevel } from '../../js/core/nivel.js';
import { nivelesDelPaquete } from './entorno.js';
const BUILTIN_PACK = { name: 'Temporada 1', levels: nivelesDelPaquete() };   // los niveles de paquetes/frikimalismo

const zipComoArchivo = async ({ blob, name }) => archivo(name, await blob.arrayBuffer(), 'application/zip');

test('nivel .json: se importa y se guarda', async () => {
  const L = await importLevelFile(archivo('n.json', JSON.stringify(fixture('nivel-prueba.json')), 'application/json'));
  assert.equal(L.id, 'prueba-basico');
  assert.deepEqual((await Store.getLevel('prueba-basico')).tiles, L.tiles);
});

test('nivel .zip con un asset: exportar, borrar todo e importar lo recupera igual', async () => {
  const png = new Uint8Array([137, 80, 78, 71, 9, 9]);
  await Store.putAsset({ id: 'asset_zip1', name: 'muro', kind: 'image', mime: 'image/png', blob: new Blob([png], { type: 'image/png' }) });
  const L = normalizeLevel({ ...fixture('nivel-prueba.json'), id: 'zip-1', name: 'Con asset', skins: { blocks: { wall: 'asset_zip1' } } });
  const z = await levelZip(L);
  assert.equal(z.name, 'con-asset.frikibomber.zip');

  const zip = await globalThis.JSZip.loadAsync(await z.blob.arrayBuffer());
  assert.deepEqual(Object.keys(zip.files).sort(), ['assets.json', 'assets/', 'assets/asset_zip1.png', 'level.json']);

  await Store.deleteAsset('asset_zip1'); await Store.deleteLevel('zip-1');
  const R = await importLevelFile(await zipComoArchivo(z));
  assert.equal(R.id, 'zip-1');
  assert.equal(R.skins.blocks.wall, 'asset_zip1');
  const a = await Store.getAsset('asset_zip1');
  assert.deepEqual(new Uint8Array(await a.blob.arrayBuffer()), png);
  assert.equal(a.mime, 'image/png');
});

test('un nivel incluido importado recibe un id propio', async () => {
  const L = await importLevelFile(archivo('b.json', JSON.stringify(BUILTIN_PACK.levels[0]), 'application/json'));
  assert.doesNotMatch(L.id, /^builtin-/);
  assert.equal(L.name, 'Primeros pasos');
});

test('paquete de niveles: exportar el incluido e importarlo crea un grupo con todos', async () => {
  const z = await groupZip({ name: 'Temporada 1', levels: BUILTIN_PACK.levels.map(l => l.id) },
                           async id => normalizeLevel(BUILTIN_PACK.levels.find(l => l.id === id)));
  assert.equal(z.name, 'temporada-1.niveles.zip');
  const { levels, group } = await importLevelsFile(await zipComoArchivo(z));
  assert.equal(levels.length, BUILTIN_PACK.levels.length);
  assert.deepEqual(levels.map(L => L.name), BUILTIN_PACK.levels.map(l => l.name));
  assert.ok(levels.every(L => !L.id.startsWith('builtin-')));
  assert.equal(group.name, 'Temporada 1');
  assert.deepEqual(group.levels, levels.map(L => L.id));
  assert.ok((await loadGroups()).groups.some(g => g.id === group.id));
  // Otra vez: el nombre del grupo no se repite
  const otra = await importLevelsFile(await zipComoArchivo(z));
  assert.equal(otra.group.name, 'Temporada 1 (2)');
});

test('errores: grupo vacío, .zip sin level.json, grupo.json de otra cosa', async () => {
  await assert.rejects(groupZip({ name: 'x', levels: ['no-existe'] }), /no tiene niveles/);
  const JSZip = globalThis.JSZip;
  const sinNivel = new JSZip(); sinNivel.file('hola.txt', 'x');
  await assert.rejects(importLevelsFile(archivo('a.zip', await sinNivel.generateAsync({ type: 'arraybuffer' }))), /no contiene level.json/);
  const otro = new JSZip(); otro.file('grupo.json', JSON.stringify({ tipo: 'paquete-caras' }));
  await assert.rejects(importLevelsFile(archivo('b.zip', await otro.generateAsync({ type: 'arraybuffer' }))), /no es un paquete de niveles/);
  await assert.rejects(importLevelsFile(archivo('c.zip', 'no es un zip')));
});
