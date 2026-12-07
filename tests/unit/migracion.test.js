// IndexedDB de la versión 1 (sin almacén packs) → versión 2: se crea packs y no se toca nada de lo que había.
// Archivo aparte: node --test ejecuta cada archivo en su proceso, así la base de datos en memoria empieza vacía.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './entorno.js';

const abrir = (version, upgrade) => new Promise((res, rej) => {
  const r = indexedDB.open('frikibomber', version);
  r.onupgradeneeded = () => upgrade?.(r.result, r.transaction);
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
});
const poner = (db, store, valor, clave) => new Promise((res, rej) => {
  const tx = db.transaction(store, 'readwrite');
  tx.objectStore(store).put(valor, clave); tx.oncomplete = res; tx.onerror = () => rej(tx.error);
});

test('versión 1 → 2: niveles, assets y meta siguen ahí y aparece packs', async () => {
  // Una base de datos como la que dejaba la versión anterior del juego
  const v1 = await abrir(1, d => {
    d.createObjectStore('levels', { keyPath: 'id' }); d.createObjectStore('assets', { keyPath: 'id' }); d.createObjectStore('meta');
  });
  await poner(v1, 'levels', { id: 'level_viejo', name: 'Mío', tiles: ['###', '#.#', '###'] });
  await poner(v1, 'assets', { id: 'asset_viejo', name: 'cara', kind: 'image', blob: new Blob([new Uint8Array([7, 8])]) });
  await poner(v1, 'meta', { builtinOff: true, groups: [{ id: 'g', name: 'G', levels: ['level_viejo'] }] }, 'levelGroups');
  await poner(v1, 'meta', { level_viejo: { score: 1234 } }, 'records');
  v1.close();

  const { Store } = await import('../../js/core/almacen.js');
  assert.equal(Store.version, 2);
  assert.equal((await Store.getLevel('level_viejo')).name, 'Mío');
  assert.deepEqual([...new Uint8Array(await (await Store.getAsset('asset_viejo')).blob.arrayBuffer())], [7, 8]);
  assert.equal((await Store.getMeta('levelGroups')).groups[0].levels[0], 'level_viejo');
  assert.equal((await Store.getMeta('records')).level_viejo.score, 1234);
  assert.deepEqual(await Store.listPacks(), []);
  await Store.putPack({ id: 'mio', datos: { formato: 'paquete-juego', version: 1, id: 'mio' }, archivos: {} });
  const p = await Store.getPack('mio');
  assert.ok(p.importado > 0);
  await Store.deletePack('mio');
  assert.equal(await Store.getPack('mio'), undefined);
});
