import { test } from 'node:test';
import assert from 'node:assert/strict';
import './entorno.js';
import { Store, loadPacks, activePack, loadProfile, savePacks, loadGroups, saveGroups, uniqueGroupName } from '../../js/core/almacen.js';

test('niveles: guardar, leer, listar y borrar (con fecha de modificación)', async () => {
  const antes = Date.now();
  await Store.putLevel({ id: 'alm-1', name: 'Uno', tiles: ['#'] });
  const L = await Store.getLevel('alm-1');
  assert.equal(L.name, 'Uno');
  assert.ok(L.updated >= antes);
  assert.ok((await Store.listLevels()).some(x => x.id === 'alm-1'));
  await Store.deleteLevel('alm-1');
  assert.equal(await Store.getLevel('alm-1'), undefined);
});

test('assets: guarda el Blob tal cual', async () => {
  const blob = new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' });
  await Store.putAsset({ id: 'asset_alm', name: 'x', kind: 'image', mime: 'image/png', blob });
  const a = await Store.getAsset('asset_alm');
  assert.deepEqual([...new Uint8Array(await a.blob.arrayBuffer())], [1, 2, 3]);
  await Store.deleteAsset('asset_alm');
  assert.equal(await Store.getAsset('asset_alm'), undefined);
});

test('meta: cualquier valor estructurado', async () => {
  await Store.setMeta('prueba', { a: [1, 2], b: null });
  assert.deepEqual(await Store.getMeta('prueba'), { a: [1, 2], b: null });
});

test('paquetes de caras: la primera vez se crea «Mi paquete» con el reparto antiguo y las caras', async () => {
  await Store.setMeta('facePacks', null);
  await Store.setMeta('characters', { player: { color: '#123456' }, enemies: { wander: { face: 'asset_old' } } });
  await Store.putAsset({ id: 'asset_old', name: 'cara', kind: 'image', tag: 'face', created: 1, blob: new Blob([]) });
  const P = await loadPacks();
  assert.equal(P.packs.length, 1);
  assert.equal(P.packs[0].name, 'Mi paquete');
  assert.equal(P.active, P.packs[0].id);
  assert.ok(P.packs[0].faces.includes('asset_old'));
  assert.deepEqual(await loadProfile(), { player: { color: '#123456' }, enemies: { wander: { face: 'asset_old' } } });
  // La segunda vez se lee lo guardado
  assert.deepEqual(await loadPacks(), P);
});

test('paquetes de caras: completa campos que falten y corrige el activo', async () => {
  await savePacks({ active: 'no-existe', packs: [{ id: 'p1' }] });
  const P = await loadPacks();
  assert.equal(P.active, 'p1');
  assert.deepEqual(activePack(P), { id: 'p1', cast: { player: {}, enemies: {} }, faces: [], name: 'Paquete', positions: {} });
});

test('grupos de niveles: valores por defecto y nombres únicos', async () => {
  await Store.setMeta('levelGroups', undefined);
  assert.deepEqual(await loadGroups(), { groups: [], builtinOff: false });
  const Gs = { groups: [{ name: 'Mis niveles' }, { name: 'Mis niveles (2)' }], builtinOff: true };
  await saveGroups(Gs);
  assert.deepEqual(await loadGroups(), Gs);
  assert.equal(uniqueGroupName(Gs, 'Mis niveles'), 'Mis niveles (3)');
  assert.equal(uniqueGroupName(Gs, 'Otro'), 'Otro');
  assert.equal(uniqueGroupName({ groups: [] }, ''), 'Grupo');
});
