// Importar y exportar .paquete.zip, y jugar niveles hechos con otro paquete
import { test } from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { readFileSync } from 'node:fs';
import { archivo, PAQUETE } from './entorno.js';
import { leerPaqueteZip, paqueteZip, archivosDelPaquete } from '../../js/core/paquetes-zip.js';
import { cargarPaquete, ErrorPaquete } from '../../js/core/paquetes.js';
import { normalizeLevel, anotarPaquete } from '../../js/core/nivel.js';
import { leerDisco } from './paquete-disco.js';

const RAIZ = new URL('../../', import.meta.url);
const leerBlob = base => async r => { try { return new Blob([readFileSync(new URL(`${base}/${r}`, RAIZ))]); } catch { return null; } };
const PAQ = { formato: 'paquete-juego', version: 1, id: 'mi-paquete', nombre: 'Mi paquete', tema: { css: 'tema.css' },
  identidad: { nombreJuego: 'Mío', logo: 'logo.png' }, objetos: { coin: { nombre: 'Estrella' } } };
async function zipDe(archivos, nombre = 'p.paquete.zip') {
  const z = new JSZip();
  for (const [r, d] of Object.entries(archivos)) z.file(r, typeof d === 'string' ? d : d);
  return archivo(nombre, await z.generateAsync({ type: 'uint8array' }), 'application/zip');
}

test('importar: paquete.json en la raíz o en una carpeta; lo que no es del paquete se descarta', async () => {
  for (const pre of ['', 'mi-paquete/']) {
    const f = await zipDe({ [pre + 'paquete.json']: JSON.stringify(PAQ), [pre + 'tema.css']: ':root{}', [pre + 'logo.png']: 'png',
                            [pre + 'malo.js']: 'alert(1)', [pre + 'pagina.html']: '<p>' });
    const P = await leerPaqueteZip(f);
    assert.equal(P.id, 'mi-paquete');
    assert.deepEqual(Object.keys(P.archivos).sort(), ['logo.png', 'tema.css']);
    assert.equal(P.archivos['tema.css'].type, 'text/css');
    assert.deepEqual(P.ignorados.sort(), ['malo.js', 'pagina.html']);
  }
});

test('importar: se rechaza lo que no es un paquete válido, con el motivo', async () => {
  await assert.rejects(leerPaqueteZip(archivo('x.zip', 'no es zip')), /no es un \.zip/);
  await assert.rejects(leerPaqueteZip(await zipDe({ 'otra.json': '{}' })), /no tiene paquete\.json/);
  await assert.rejects(leerPaqueteZip(await zipDe({ 'paquete.json': '{roto' })), /no es JSON/);
  await assert.rejects(leerPaqueteZip(await zipDe({ 'paquete.json': JSON.stringify({ ...PAQ, id: '[ID]' }) })), /no es válido/);
  await assert.rejects(leerPaqueteZip(await zipDe({ 'paquete.json': JSON.stringify(PAQ), 'tema.css': '' })),
    e => e instanceof ErrorPaquete && e.errores.some(x => x.includes('identidad.logo')));
  await assert.rejects(leerPaqueteZip(await zipDe({ 'a/b/paquete.json': JSON.stringify(PAQ) })), /raíz del \.zip o en una sola carpeta/);
});

test('un paquete importado se carga encima de base y lee sus archivos', async () => {
  const nuevo = await leerPaqueteZip(await zipDe({ 'paquete.json': JSON.stringify(PAQ), 'tema.css': ':root{}', 'logo.png': 'png' }));
  const blobs = Object.fromEntries(Object.entries(nuevo.archivos).map(([r, b]) => [`importados/mi-paquete/${r}`, b]));
  const P = await cargarPaquete('mi-paquete', leerDisco, {
    indice: [{ id: 'base', ruta: 'paquetes/base' }, { id: 'mi-paquete', ruta: 'importados/mi-paquete', datos: nuevo.datos }],
    resolverRuta: async r => blobs[r] ? `blob:${r}` : r,
  });
  assert.equal(P.objetos.coin.nombre, 'Estrella');
  assert.equal(P.identidad.logo, 'blob:importados/mi-paquete/logo.png');
  assert.deepEqual(P.css, ['paquetes/base/tema.css', 'blob:importados/mi-paquete/tema.css']);
});

test('exportar frikimalismo e importarlo da lo mismo (paquete.json, niveles, modelos…)', async () => {
  const datos = JSON.parse(readFileSync(new URL('paquetes/frikimalismo/paquete.json', RAIZ), 'utf8'));
  const archivos = await archivosDelPaquete(datos, leerBlob('paquetes/frikimalismo'));
  assert.ok(archivos['modelos/personaje.glb'] && archivos['tema.css'] && archivos['logo.png']);
  assert.equal(Object.keys(archivos).filter(r => r.endsWith('/level.json')).length, 11);
  const { blob, name } = await paqueteZip(datos, leerBlob('paquetes/frikimalismo'));
  assert.equal(name, 'frikimalismo.paquete.zip');
  const vuelta = await leerPaqueteZip(archivo(name, await blob.arrayBuffer()));
  assert.deepEqual(vuelta.datos, datos);
  assert.deepEqual(Object.keys(vuelta.archivos).sort(), Object.keys(archivos).sort());
  assert.equal(vuelta.archivos['modelos/personaje.glb'].size, archivos['modelos/personaje.glb'].size);
});

test('nivel de otro paquete: cada tipo se cambia por el que hace lo mismo, o se quita y se avisa', () => {
  const L = { name: 'De fuera', tiles: ['#####', '#...#', '#...#', '#...#', '#####'],
    enemies: [{ type: 'zombi', x: 2, y: 1 }, { type: 'dragon', x: 3, y: 3 }, { type: 'wander', x: 1, y: 3 }],
    items: [{ type: 'gema', x: 1, y: 2 }, { type: 'llave-dorada', x: 3, y: 1 }],
    skins: { enemies: { zombi: { color: '#00ff00' } } },
    paquete: { id: 'otro', comportamientos: { zombi: 'perseguidor', dragon: 'volador' }, efectos: { gema: 'puntos', 'llave-dorada': 'llave' } } };
  const N = normalizeLevel(L);
  assert.deepEqual(N.enemies.map(e => e.type), ['chaser', 'wander']);
  assert.deepEqual(N.items.map(i => i.type).sort(), ['coin', 'key']);
  assert.equal(N.skins.enemies.chaser.color, '#00ff00', 'el aspecto del tipo pasa al sustituto');
  assert.equal(N.avisos.length, 4);
  assert.ok(N.avisos.some(a => a.includes('dragon') && a.includes('se quita')));
  assert.equal(normalizeLevel(PAQUETE.nivelesCargados[0].niveles[0]).avisos, undefined, 'los del paquete no cambian');
});

test('anotarPaquete: apunta el paquete activo y qué es cada tipo; conserva lo que traía', () => {
  const A = anotarPaquete({ enemies: [{ type: 'boss' }, { type: 'wander' }], items: [{ type: 'key' }],
                            paquete: { id: 'otro', comportamientos: { zombi: 'perseguidor' } }, avisos: ['x'] });
  assert.equal(A.paquete.id, 'otro');
  assert.deepEqual(A.paquete.comportamientos, { zombi: 'perseguidor', boss: 'jefe', wander: 'vagabundo' });
  assert.deepEqual(A.paquete.efectos, { key: 'llave' });
  assert.equal(A.avisos, undefined);
  assert.equal(anotarPaquete({ enemies: [], items: [] }).paquete.id, 'frikimalismo');
});

test('urlsDeCss: las url() relativas de una hoja, como rutas del paquete', async () => {
  const { urlsDeCss } = await import('../../js/core/paquetes-zip.js');
  const css = `a{background:url(img/a.png)} b{background:url("../b.webp")} c{src:url('fuentes/c.woff2')}
               d{background:url(data:image/png;base64,xx)} e{background:url(https://x.com/e.png)} f{background:url(../../fuera.png)}`;
  assert.deepEqual(urlsDeCss(css, 'tema/tema.css'), ['tema/img/a.png', 'b.webp', 'tema/fuentes/c.woff2']);
});
