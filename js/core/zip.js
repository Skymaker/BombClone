/* Exportar e importar niveles (.zip / .json) y paquetes de niveles (.niveles.zip). */
import { uid, slug, EXT, collectAssetIds } from './util.js';
import { normalizeLevel, anotarPaquete } from './nivel.js';
import { Store, loadGroups, saveGroups, uniqueGroupName } from './almacen.js';
/* Módulo puro: sin DOM ni Three.js; Blob y File existen en Node (se prueba con node --test). */
/* ---------- Exportar / importar .zip ---------- */
// JSZip: en el navegador se carga del CDN; en Node (pruebas) se pone antes en globalThis.JSZip
export const loadJSZip = async () => globalThis.JSZip ?? (await import('https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm')).default;

/* Un nivel dentro de un .zip, en la raíz o en una carpeta 'dir/': level.json + assets.json + assets/ */
export async function addLevelToZip(zip, L, dir = '') {
  const manifest = [];
  for (const id of collectAssetIds(L.skins)) {
    const a = await Store.getAsset(id);
    if (!a) continue;
    const path = `assets/${id}.${EXT[a.mime] || (a.kind === 'glb' ? 'glb' : 'bin')}`;
    zip.file(dir + path, a.blob);
    manifest.push({ id, name: a.name, kind: a.kind, mime: a.mime, path });
  }
  const { updated, avisos, ...clean } = anotarPaquete(L);   // con qué es cada tipo, para jugarlo con otro paquete
  zip.file(dir + 'level.json', JSON.stringify(clean, null, 2));
  zip.file(dir + 'assets.json', JSON.stringify(manifest, null, 2));
}
export async function readLevelFromZip(zip, dir = '') {
  const lj = zip.file(dir + 'level.json');
  if (!lj) throw new Error('El .zip no contiene level.json');
  const L = normalizeLevel(JSON.parse(await lj.async('string')));
  if (String(L.id).startsWith('builtin-')) L.id = uid('level');
  const mf = zip.file(dir + 'assets.json');
  const manifest = mf ? JSON.parse(await mf.async('string')) : [];
  for (const m of manifest) {
    const f = zip.file(dir + m.path);
    if (!f || !String(m.id).startsWith('asset_')) continue;
    const blob = new Blob([await f.async('arraybuffer')], { type: m.mime || '' });
    await Store.putAsset({ id: m.id, name: m.name || m.id, kind: m.kind || 'image', mime: m.mime || '', blob, created: Date.now() });
  }
  await Store.putLevel(anotarPaquete(L));
  return L;
}

// Nivel suelto → { blob, name } (.frikibomber.zip)
export async function levelZip(L) {
  const JSZip = await loadJSZip();
  const zip = new JSZip();
  await addLevelToZip(zip, L);
  return { blob: await zip.generateAsync({ type: 'blob' }), name: slug(L.name) + '.frikibomber.zip' };
}

// Grupo de niveles → { blob, name } (.niveles.zip)
export async function groupZip(group, getLevel = id => Store.getLevel(id)) {
  const JSZip = await loadJSZip();
  const zip = new JSZip(), niveles = [];
  for (const id of group.levels) {
    const L = await getLevel(id);
    if (!L) continue;
    const carpeta = `niveles/${String(niveles.length + 1).padStart(2, '0')}-${slug(L.name)}/`;
    await addLevelToZip(zip, L, carpeta);
    niveles.push({ carpeta, nombre: L.name });
  }
  if (!niveles.length) throw new Error('El grupo no tiene niveles');
  zip.file('grupo.json', JSON.stringify({ tipo: 'paquete-niveles', version: 1, nombre: group.name, niveles }, null, 2));
  return { blob: await zip.generateAsync({ type: 'blob' }), name: slug(group.name) + '.niveles.zip' };
}

/* Importa un nivel (.json o .zip) o un paquete de niveles (.zip con grupo.json, que pasa a ser un grupo nuevo).
   Devuelve {levels, group} (group = null si era un nivel suelto). */
export async function importLevelsFile(file) {
  if (/\.json$/i.test(file.name) || file.type === 'application/json') {
    const L = normalizeLevel(JSON.parse(await file.text()));
    if (String(L.id).startsWith('builtin-')) L.id = uid('level');
    await Store.putLevel(anotarPaquete(L));
    return { levels: [L], group: null };
  }
  const JSZip = await loadJSZip();
  const zip = await JSZip.loadAsync(await file.arrayBuffer()); // ArrayBuffer: vale en el navegador y en Node
  const gj = zip.file('grupo.json');
  if (!gj) return { levels: [await readLevelFromZip(zip)], group: null };
  const meta = JSON.parse(await gj.async('string'));
  if (meta?.tipo !== 'paquete-niveles') throw new Error('grupo.json no es un paquete de niveles');
  const levels = [];
  for (const n of Array.isArray(meta.niveles) ? meta.niveles : []) {
    const dir = String(n?.carpeta || '');
    if (dir && zip.file(dir + 'level.json')) levels.push(await readLevelFromZip(zip, dir));
  }
  if (!levels.length) throw new Error('El paquete no tiene niveles');
  const Gs = await loadGroups();
  const base = String(meta.nombre || file.name.replace(/\.niveles\.zip$|\.zip$/i, '')).slice(0, 60);
  const group = { id: uid('group'), name: uniqueGroupName(Gs, base), levels: levels.map(L => L.id), created: Date.now() };
  Gs.groups.push(group);
  await saveGroups(Gs);
  return { levels, group };
}
export const importLevelFile = async file => (await importLevelsFile(file)).levels[0];
