// Modelos hechos con código (.json): el formato y su comprobación
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validarModelo, recorrerPiezas, FORMAS } from '../../js/core/modelo-codigo.js';
import { MODELOS } from '../../js/core/paquetes.js';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
const modelo = k => JSON.parse(readFileSync(join(RAIZ, `paquetes/base/modelos/${k}.json`), 'utf8'));
const errores = M => validarModelo(M).errores;
const M0 = (piezas, materiales = { m: { color: '#ff0000' } }) => ({ formato: 'modelo-codigo', version: 1, materiales, piezas });

test('los modelos de base son válidos y tienen las piezas que busca el juego', () => {
  for (const k of MODELOS) assert.deepEqual(validarModelo(modelo(k)), { errores: [], avisos: [] }, k);
  const nombres = k => { const n = new Set(); recorrerPiezas(modelo(k), p => n.add(p.nombre)); return n; };
  for (const p of ['cuerpo', 'piernaI', 'piernaD', 'brazoI', 'brazoD', 'acc_troll', 'traje_heroe', 'traje_locutor', 'capa'])
    assert.ok(nombres('personaje').has(p), `personaje: ${p}`);
  assert.ok(nombres('bomba').has('bola') && nombres('bomba').has('chispa'));
  assert.ok(nombres('salida').has('remolino'));
  assert.ok(modelo('personaje').materiales.piel && modelo('objeto').materiales.cara && modelo('objeto').materiales.borde);
  assert.ok(modelo('salida').materiales.luz && modelo('bloque').materiales.bloque);
});

test('errores: formato, formas, medidas, materiales y posiciones', () => {
  assert.deepEqual(errores(M0([{ forma: 'caja', material: 'm' }])), []);
  assert.deepEqual(errores(M0([{ nombre: 'g', hijos: [{ forma: 'esfera', material: 'm', medidas: { radio: 0.2 } }] }])), []);
  assert.match(errores({ ...M0([]), formato: 'otro' }).join(), /formato/);
  assert.match(errores(M0([{ forma: 'pirámide', material: 'm' }])).join(), /forma: una de/);
  assert.match(errores(M0([{ forma: 'caja', material: 'nada' }])).join(), /material/);
  assert.match(errores(M0([{ forma: 'caja', material: 'm', medidas: { ancho: -1 } }])).join(), /ancho/);
  assert.match(errores(M0([{ forma: 'cilindro', material: 'm', medidas: { lados: 2.5 } }])).join(), /entero/);
  assert.match(errores(M0([{ forma: 'cilindro', material: 'm', medidas: { abierto: 'sí' } }])).join(), /true o false/);
  assert.match(errores(M0([{ forma: 'torno', material: 'm', medidas: { perfil: [[0, 0]] } }])).join(), /perfil/);
  assert.match(errores(M0([{ forma: 'caja', material: 'm', pos: [0, 1] }])).join(), /pos: lista de 3/);
  assert.match(errores(M0([{ forma: 'caja', material: 'm' }], { m: { color: 'rojo' } })).join(), /color #rrggbb/);
  assert.match(errores(M0([{ forma: 'caja', material: 'm' }], { m: { textura: 'otra' } })).join(), /textura/);
  assert.match(errores(M0([{ forma: 'caja', material: 'm', degradado: { colores: [[0, '#fff']] } }])).join(), /degradado/);
  // Demasiado: piezas y profundidad
  assert.match(errores(M0(Array.from({ length: 401 }, () => ({ forma: 'caja', material: 'm' })))).join(), /como mucho 400/);
  let p = { forma: 'caja', material: 'm' };
  for (let i = 0; i < 12; i++) p = { hijos: [p] };
  assert.match(errores(M0([p])).join(), /demasiados niveles/);
  // Lo desconocido solo avisa
  assert.match(validarModelo(M0([{ forma: 'caja', material: 'm', medidas: { radio: 1 } }])).avisos.join(), /no lo usa/);
  assert.ok(Object.keys(FORMAS).includes('grupo'));
});

test('texturas dibujadas por el motor y variantes de color', () => {
  const T = textura => errores(M0([{ forma: 'caja', material: 'm' }], { m: { textura } }));
  assert.deepEqual(T('cajon'), []);
  assert.deepEqual(T({ dibujo: 'cuadros', colores: ['#c8102e', '#1a1a1a'], repetir: 2 }), []);
  assert.deepEqual(T({ dibujo: 'rayas', colores: ['#ffffff', '#d62839'], repetir: [1, 3], diagonal: true }), []);
  assert.match(T({ dibujo: 'espiral', colores: ['#ffffff', '#000000'] }).join(), /dibujo: uno de/);
  assert.match(T({ dibujo: 'lunares', colores: ['#ffffff'] }).join(), /colores: de 2 a 4/);
  assert.match(T({ dibujo: 'lunares', colores: ['#ffffff', '#000000'], repetir: 0 }).join(), /repetir/);
  assert.match(T('madera').join(), /textura: una de/);
  const V = variantes => errores({ ...M0([{ forma: 'caja', material: 'm' }]), variantes });
  assert.deepEqual(V([{ m: '#00ff00' }, { m: '#0000ff' }]), []);
  assert.match(V([]).join(), /variantes: lista/);
  assert.match(V([{ otro: '#00ff00' }]).join(), /no es uno de «materiales»/);
  assert.match(V([{ m: 'verde' }]).join(), /color/);
});
