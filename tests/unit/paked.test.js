// PakEd, el editor de paquetes: lo que no depende de la página (js/core/paked.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { archivo } from './entorno.js';
import { leerDe, ponerEn, quitarDe, paqueteNuevo, variableCss, ponerVariableCss, textosPlanos, rutaNueva,
  grupoDesdeNiveles, grupoDesdeZip, archivosDeCarpeta } from '../../js/core/paked.js';
import { validarPaquete } from '../../js/core/paquetes.js';
import { archivosQueFaltan } from '../../js/core/paquetes-zip.js';

test('ponerEn / quitarDe: crea lo que falta y, al vaciar, poda hacia arriba (vuelve a heredarse)', () => {
  const P = { id: 'x' };
  ponerEn(P, ['enemigos', 'wander', 'nombre'], 'Zombi');
  ponerEn(P, ['enemigos', 'wander', 'velocidad'], 2.5);
  assert.deepEqual(P.enemigos, { wander: { nombre: 'Zombi', velocidad: 2.5 } });
  ponerEn(P, ['enemigos', 'wander', 'nombre'], '');
  assert.deepEqual(P.enemigos, { wander: { velocidad: 2.5 } });
  ponerEn(P, ['enemigos', 'wander', 'velocidad'], undefined);
  assert.deepEqual(P, { id: 'x' });                       // sin objetos vacíos colgando
  quitarDe(P, ['no', 'existe']);                            // no pasa nada
  assert.deepEqual(P, { id: 'x' });
});

test('listas con id (trajes, muros, fondos): el paso { id } busca o crea el elemento', () => {
  const P = {};
  ponerEn(P, ['jugador', 'trajes', { id: 'pirata' }, 'nombre'], 'Pirata');
  ponerEn(P, ['jugador', 'trajes', { id: 'pirata' }, 'emblema'], '☠');
  ponerEn(P, ['jugador', 'trajes', { id: 'hero' }, 'emblema'], 'P');
  assert.deepEqual(P.jugador.trajes, [{ id: 'pirata', nombre: 'Pirata', emblema: '☠' }, { id: 'hero', emblema: 'P' }]);
  assert.equal(leerDe(P, ['jugador', 'trajes', { id: 'hero' }, 'emblema']), 'P');
  ponerEn(P, ['jugador', 'trajes', { id: 'hero' }, 'emblema'], '');
  assert.deepEqual(P.jugador.trajes[1], { id: 'hero' });   // el elemento sigue (solo con su id)
  quitarDe(P, ['jugador', 'trajes', { id: 'hero' }]);
  assert.deepEqual(P.jugador.trajes.map(t => t.id), ['pirata']);
});

test('paqueteNuevo: un paquete válido que hereda; el id se comprueba', () => {
  const P = paqueteNuevo({ id: 'islas', nombre: 'Islas', hereda: 'frikimalismo' });
  assert.deepEqual(P, { formato: 'paquete-juego', version: 1, id: 'islas', nombre: 'Islas', hereda: 'frikimalismo',
    identidad: { nombreJuego: 'Islas', titulo: 'ISLAS' } });
  assert.deepEqual(validarPaquete(P).errores, []);
  assert.equal(paqueteNuevo({ id: 'base' }).hereda, undefined);   // base no hereda de sí mismo
  assert.throws(() => paqueteNuevo({ id: 'Con Espacios' }), /id/);
});

test('variables CSS: leer, cambiar, añadir y quitar en el bloque :root', () => {
  let css = '/* --tema-1: #000; */\n:root {\n  --tema-1: #ffd166;\n}\n.card{color:red}';
  assert.equal(variableCss(css, 'tema-1'), '#ffd166');      // la del comentario no cuenta
  assert.equal(variableCss(css, '--tema-2'), '');
  css = ponerVariableCss(css, 'tema-1', '#112233');
  css = ponerVariableCss(css, 'fuente-titulos', '"Pirata", serif');
  assert.equal(variableCss(css, 'tema-1'), '#112233');
  assert.equal(variableCss(css, 'fuente-titulos'), '"Pirata", serif');
  assert.match(css, /\.card\{color:red\}/);                  // el resto de la hoja no se toca
  css = ponerVariableCss(css, 'tema-1', '');
  assert.equal(variableCss(css, 'tema-1'), '');
  assert.equal(ponerVariableCss('', 'accent', '#ff0000; } body{display:none'), ':root {\n  --accent: #ff0000  bodydisplay:none;\n}\n');   // no se sale del bloque
  assert.equal(variableCss(ponerVariableCss('', 'accent', '#abcdef'), 'accent'), '#abcdef');
});

test('textosPlanos y rutaNueva', () => {
  assert.deepEqual(textosPlanos({ menu: { jugar: 'Jugar', sub: { a: 'A' } }, x: 'X' }), [['menu.jugar', 'Jugar'], ['menu.sub.a', 'A'], ['x', 'X']]);
  const A = { 'fondos/mar.webp': 1 };
  assert.equal(rutaNueva(A, 'fondos', 'Mar', 'webp'), 'fondos/mar-2.webp');
  assert.equal(rutaNueva(A, 'fondos', 'Cielo azul', 'png'), 'fondos/cielo-azul.png');
});

test('niveles: un grupo de niveles sueltos o de un .niveles.zip se copia en niveles/<carpeta>/', async () => {
  const L = n => ({ id: `level_${n}`, name: `Nivel ${n}`, w: 9, h: 9, updated: 123, avisos: ['x'] });
  const g = grupoDesdeNiveles({}, { nombre: 'Isla Tortuga', niveles: [L(1), L(2)] });
  assert.equal(g.carpeta, 'niveles/isla-tortuga');
  assert.deepEqual(Object.keys(g.archivos).sort(), ['niveles/isla-tortuga/01-nivel-1/level.json', 'niveles/isla-tortuga/02-nivel-2/level.json', 'niveles/isla-tortuga/grupo.json']);
  const grupo = JSON.parse(await g.archivos['niveles/isla-tortuga/grupo.json'].text());
  assert.deepEqual(grupo, { tipo: 'paquete-niveles', version: 1, nombre: 'Isla Tortuga', niveles: [{ carpeta: '01-nivel-1/', nombre: 'Nivel 1' }, { carpeta: '02-nivel-2/', nombre: 'Nivel 2' }] });
  const nivel = JSON.parse(await g.archivos['niveles/isla-tortuga/01-nivel-1/level.json'].text());
  assert.equal(nivel.updated, undefined); assert.equal(nivel.avisos, undefined);   // sin lo que es del juego
  // Otra vez con el mismo nombre: otra carpeta
  assert.equal(grupoDesdeNiveles(g.archivos, { nombre: 'Isla Tortuga', niveles: [L(3)] }).carpeta, 'niveles/isla-tortuga-2');
  assert.equal(archivosDeCarpeta(g.archivos, 'niveles/isla-tortuga').length, 3);
  // El paquete con esa carpeta tiene todos sus archivos
  assert.deepEqual(archivosQueFaltan({ niveles: [g.carpeta] }, g.archivos), []);
  assert.deepEqual(archivosQueFaltan({ niveles: ['niveles/otra'] }, g.archivos), ['niveles[0]: niveles/otra']);

  const z = new JSZip();
  z.file('grupo.json', JSON.stringify({ tipo: 'paquete-niveles', version: 1, nombre: 'Del zip', niveles: [{ carpeta: 'a/' }, { carpeta: '../fuera/' }] }));
  z.file('a/level.json', JSON.stringify(L(7)));
  z.file('fuera/level.json', JSON.stringify(L(8)));
  const dz = await grupoDesdeZip({}, archivo('x.niveles.zip', await z.generateAsync({ type: 'uint8array' }), 'application/zip'));
  assert.equal(dz.n, 1);                                     // la carpeta que se sale no se copia
  assert.equal(dz.carpeta, 'niveles/del-zip');
  const sinGrupo = new JSZip(); sinGrupo.file('level.json', '{}');
  await assert.rejects(grupoDesdeZip({}, archivo('n.zip', await sinGrupo.generateAsync({ type: 'uint8array' }), 'application/zip')), /grupo\.json/);
});
