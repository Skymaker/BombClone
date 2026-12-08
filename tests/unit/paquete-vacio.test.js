// La plantilla paquetes/vacio: todo lo personalizable entre corchetes y nada del juego sin su hueco
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import './entorno.js';
import { DEFAULT_RULES, ITEM_TYPES, SPECIAL_ITEMS, ENEMY_TYPES, VICTORY_MODES } from '../../js/core/catalogo.js';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
const DIR = join(RAIZ, 'paquetes/vacio');
const leer = f => readFileSync(join(DIR, f), 'utf8');
const json = f => JSON.parse(leer(f));
const HUECO = /\[[^\]]+\]/;

// Valores técnicos que no se personalizan (por clave)
const TECNICOS = {
  formato: ['paquete-juego'], tipo: ['paquete-caras', 'paquete-niveles'], version: [1],
  comportamiento: ['vagabundo', 'perseguidor', 'bombardero', 'jefe'],
  efecto: ['puntos', 'bomba', 'alcance', 'velocidad', 'patada', 'atravesar', 'escudo', 'vida', 'llave', 'tiempo'],
  especial: [true], manifiesto: ['manifest.webmanifest'], css: ['tema.css'], caras: ['caras'],
  porDefecto: ['llamas'], opciones: ['llamas', 'confeti', 'purpurina', 'serpentinas', 'pompas', 'estrellas', 'caramelos', 'polvos', 'nieve'],
  id: ['juego.html'], scope: ['./'], display: ['fullscreen'], display_override: ['fullscreen', 'standalone'], orientation: ['any'],
};

function* hojas(v, ruta = []) {
  if (Array.isArray(v)) for (const [i, x] of v.entries()) yield* hojas(x, [...ruta, i]);
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) yield* hojas(x, [...ruta, k]);
  else yield [ruta, v];
}
const archivos = dir => readdirSync(dir).flatMap(n => statSync(join(dir, n)).isDirectory() ? archivos(join(dir, n)) : [join(dir, n)]);
const JSONS = archivos(DIR).filter(f => /\.(json|webmanifest)$/.test(f)).map(f => relative(DIR, f).replaceAll('\\', '/'));

test('hay todos los archivos de la plantilla', () => {
  for (const f of ['paquete.json', 'textos/[IDIOMA POR DEFECTO].json', 'tema.css', 'manifest.webmanifest', 'LEEME.md', 'caras/paquete.json'])
    assert.ok(statSync(join(DIR, f)).isFile(), f);
  assert.ok(JSONS.some(f => f.endsWith('/grupo.json')) && JSONS.some(f => f.endsWith('/level.json')));
});

test('todo valor es un hueco [entre corchetes] o un valor técnico', () => {
  for (const f of JSONS) {
    const datos = json(f);
    for (const k of Object.keys(datos.iconos || {})) assert.match(k, HUECO, `${f}: clave iconos.${k}`);
    for (const [ruta, v] of hojas(datos)) {
      const clave = ruta.findLast(x => typeof x === 'string');
      if (typeof v === 'string' && HUECO.test(v)) continue;
      assert.ok(TECNICOS[clave]?.includes(v), `${f}: ${ruta.join('.')} = ${JSON.stringify(v)} no es un hueco`);
    }
  }
});

test('tema.css: cada variable es un hueco', () => {
  const vars = [...leer('tema.css').matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)];
  assert.ok(vars.length >= 10);
  for (const [, nombre, valor] of vars) assert.match(valor, /^\[[^\]]+\]$/, nombre);
});

test('cubre todo lo que tiene el juego', () => {
  const P = json('paquete.json');
  const juego = readFileSync(join(RAIZ, 'juego.html'), 'utf8');
  const lista = re => [...juego.match(re)[1].matchAll(/'(\w+)'/g)].map(m => m[1]).sort();
  const claves = re => [...juego.match(re)[1].matchAll(/(\w+):/g)].map(m => m[1]).sort();
  const ordenado = o => Object.keys(o).sort();

  assert.deepEqual(ordenado(P.reglas), ordenado(DEFAULT_RULES), 'reglas');
  assert.deepEqual(ordenado(P.enemigos), ordenado(ENEMY_TYPES), 'enemigos');
  assert.deepEqual(ordenado(P.objetos), ordenado({ ...ITEM_TYPES, ...SPECIAL_ITEMS }), 'objetos');
  const B = JSON.parse(readFileSync(join(RAIZ, 'paquetes/base/paquete.json'), 'utf8'));   // el paquete base tiene todo lo del motor
  assert.deepEqual(ordenado(P.mejorasAleatorias), ordenado(B.mejorasAleatorias), 'mejoras aleatorias');
  assert.deepEqual(ordenado(P.enemigos.boss.ajustes), ordenado(B.enemigos.boss.ajustes), 'ajustes del jefe');
  assert.deepEqual(ordenado(P.enemigos.boss.ajustes.mejorasDeFogueo), ordenado(B.enemigos.boss.ajustes.mejorasDeFogueo), 'fogueo');
  // Modelos: todos los del juego; el muro va en «muros»
  assert.deepEqual([...ordenado(P.modelos), 'muro'].sort(), lista(/const MODEL_NAMES = \[([^\]]*)\]/), 'modelos');
  const T = json('textos/[IDIOMA POR DEFECTO].json');
  assert.deepEqual(Object.keys(T.objetivos).filter(k => VICTORY_MODES[k]).sort(), ordenado(VICTORY_MODES), 'textos de objetivos');
  // Cada campo que tiene un tipo del catálogo también está en su hueco
  for (const [k, e] of Object.entries(P.enemigos)) assert.deepEqual(['color', 'desc', 'icono', 'nombre', 'puntos', 'velocidad', 'vida'].filter(c => !(c in e)), [], `enemigos.${k}`);
  for (const [k, o] of Object.entries(P.objetos)) assert.deepEqual(['color', 'desc', 'icono', 'nombre', 'puntos', 'quema'].filter(c => !(c in o)), [], `objetos.${k}`);
});

test('el reparto de caras tiene un hueco por cada enemigo de la ficha', () => {
  const P = json('paquete.json');
  const C = json('caras/paquete.json');
  assert.deepEqual(Object.keys(C.reparto.enemies).sort(), Object.keys(P.enemigos).sort());
});
