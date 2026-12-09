/* IndexedDB ('frikibomber'): niveles, assets, meta (paquetes de caras, grupos de niveles, récords…) y paquetes de
   personalización importados. En Node se prueba con fake-indexeddb.
   Versiones: 1 = levels, assets, meta · 2 = además packs ({ id, datos: paquete.json, archivos: {ruta: Blob}, importado }).
   La subida de versión solo crea lo que falta: no toca lo que ya hay. El nombre es una clave técnica del motor. */
import { uid } from './util.js';
/* ---------- IndexedDB ---------- */
export const Store = (() => {
  const DB_NAME = 'frikibomber', DB_VER = 2;
  let dbp = null;
  const open = () => dbp ??= new Promise((res, rej) => {
    const r = indexedDB.open(DB_NAME, DB_VER);
    r.onupgradeneeded = () => {
      const d = r.result;
      if (!d.objectStoreNames.contains('levels')) d.createObjectStore('levels', { keyPath: 'id' });
      if (!d.objectStoreNames.contains('assets')) d.createObjectStore('assets', { keyPath: 'id' }); // {id,name,kind:'image'|'glb',mime,blob,created}
      if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta');
      if (!d.objectStoreNames.contains('packs')) d.createObjectStore('packs', { keyPath: 'id' });   // versión 2
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  const tx = async (store, mode, fn) => {
    const d = await open();
    return new Promise((res, rej) => {
      const t = d.transaction(store, mode);
      const req = fn(t.objectStore(store));
      t.oncomplete = () => res(req?.result);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error);
    });
  };
  return {
    listLevels: () => tx('levels', 'readonly', s => s.getAll()),
    getLevel: id => tx('levels', 'readonly', s => s.get(id)),
    putLevel: L => tx('levels', 'readwrite', s => s.put({ ...L, updated: Date.now() })),
    deleteLevel: id => tx('levels', 'readwrite', s => s.delete(id)),
    listAssets: () => tx('assets', 'readonly', s => s.getAll()),
    getAsset: id => tx('assets', 'readonly', s => s.get(id)),
    putAsset: a => tx('assets', 'readwrite', s => s.put(a)),
    deleteAsset: id => tx('assets', 'readwrite', s => s.delete(id)),
    getMeta: k => tx('meta', 'readonly', s => s.get(k)),
    setMeta: (k, v) => tx('meta', 'readwrite', s => s.put(v, k)),
    listPacks: () => tx('packs', 'readonly', s => s.getAll()),
    getPack: id => tx('packs', 'readonly', s => s.get(id)),
    putPack: p => tx('packs', 'readwrite', s => s.put({ ...p, importado: Date.now() })),
    deletePack: id => tx('packs', 'readwrite', s => s.delete(id)),
    version: DB_VER,
  };
})();

/* ---------- Paquetes de caras (se gestionan en caras.html), en IndexedDB → meta 'facePacks' ----------
  { active: idDelPaqueteEnUso,
    packs: [{ id, name, created, faces: [assetId…],
              cast: { player: {face, color, faceStyle, costume, faceOffset, topOffset}, enemies: { wander: {face, color, faceStyle, faceOffset, topOffset}, chaser, bomber } } }] }
  faceOffset y topOffset ({x, y}, opcionales): cara movida respecto al cuerpo y lo de encima de la cara respecto a ella.
  positions: { idDeLaCara: { player|tipoDeEnemigo: {faceOffset, topOffset} } } — la posición de cada cara en cada
  personaje (clave '-': sin cara), para recuperarla al volver a ponerle esa cara. El reparto lleva la de la cara puesta.
  Las caras son assets con tag 'face'; una misma cara puede estar en varios paquetes. La primera vez, el reparto
  antiguo (meta 'characters') y todas las caras pasan a «Mi paquete». */
export const emptyCast = () => ({ player: {}, enemies: {} });
export async function loadPacks() {
  let P = await Store.getMeta('facePacks').catch(() => null);
  if (P?.packs?.length) {
    for (const p of P.packs) {
      p.cast ??= emptyCast(); p.cast.player ??= {}; p.cast.enemies ??= {}; p.faces ??= []; p.name ??= 'Paquete'; p.positions ??= {};
    }
    if (!P.packs.some(p => p.id === P.active)) P.active = P.packs[0].id;
    return P;
  }
  const old = await Store.getMeta('characters').catch(() => null);
  const faces = (await Store.listAssets().catch(() => [])).filter(a => a.tag === 'face')
    .sort((a, b) => (b.created || 0) - (a.created || 0)).map(a => a.id);
  const pack = { id: uid('pack'), name: 'Mi paquete', created: Date.now(), faces, positions: {},
                 cast: { player: old?.player || {}, enemies: old?.enemies || {} } };
  P = { active: pack.id, packs: [pack] };
  await Store.setMeta('facePacks', P).catch(() => {});
  return P;
}
export const savePacks = P => Store.setMeta('facePacks', P);
export const activePack = P => P.packs.find(p => p.id === P.active) || P.packs[0];
// Reparto del paquete en uso: { player: {face, color, faceStyle, costume}, enemies: { wander: {…}, … } }
export async function loadProfile() {
  const c = activePack(await loadPacks()).cast;
  return { player: c.player || {}, enemies: c.enemies || {} };
}

/* ---------- Grupos de niveles: meta 'levelGroups' = {groups: [{id, name, levels: [ids], created, off}], builtinOff} ----------
   Un nivel puede estar en varios grupos.
   off: grupo desactivado (sus niveles no salen en el carrusel) · builtinOff: paquete incluido desactivado.
   Paquete <nombre>.niveles.zip: grupo.json {tipo:'paquete-niveles', version:1, nombre, niveles:[{carpeta, nombre}]}
   y cada nivel en su carpeta niveles/NN-nombre/ (con su level.json, assets.json y assets/). */
export async function loadGroups() {
  const v = await Store.getMeta('levelGroups').catch(() => null);
  return { groups: Array.isArray(v?.groups) ? v.groups : [], builtinOff: !!v?.builtinOff };
}
export const saveGroups = Gs => Store.setMeta('levelGroups', Gs);
export function uniqueGroupName(Gs, name) {
  const taken = new Set(Gs.groups.map(g => g.name));
  let n = name || 'Grupo', k = 2;
  while (taken.has(n)) n = `${name} (${k++})`;
  return n;
}
