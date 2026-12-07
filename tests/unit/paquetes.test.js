// Paquetes de personalización: validador, fusión, herencia y los paquetes que se sirven con el juego
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validarPaquete, fusionar, cargarPaquete, rutaSegura, conRutas, catalogosDe, ErrorPaquete, OBJETIVOS } from '../../js/core/paquetes.js';
import { leerDisco } from './paquete-disco.js';
import { PAQUETE } from './entorno.js';
import { normalizeLevel } from '../../js/core/nivel.js';
import { levelDifficulty } from '../../js/core/dificultad.js';
import { ICONS } from '../../js/core/iconos.js';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
const INDICE = JSON.parse(readFileSync(join(RAIZ, 'tests/fixtures/paquetes/index.json'), 'utf8'));
const cargar = id => cargarPaquete(id, leerDisco, { indice: INDICE });
const json = r => JSON.parse(readFileSync(join(RAIZ, r), 'utf8'));
const errores = P => validarPaquete(P).errores;

test('rutas: relativas, dentro del paquete y sin código', () => {
  for (const r of ['tema.css', 'modelos/muro.glb', 'niveles/temporada-1', './logo.png']) assert.ok(rutaSegura(r), r);
  for (const r of ['../x.png', 'a/../../b', '/etc/x', 'C:/x', 'c:\\x', 'https://x.com/a.png', 'javascript:alert(1)', 'a//b', 'x.js', 'pagina.html', '', null])
    assert.ok(!rutaSegura(r), String(r));
});

test('el mínimo válido: formato, versión e id', () => {
  assert.deepEqual(errores({ formato: 'paquete-juego', version: 1, id: 'mio' }), []);
  assert.ok(errores(null).length);
  assert.ok(errores({ formato: 'otro', version: 1, id: 'mio' }).some(e => e.startsWith('formato')));
  assert.ok(errores({ formato: 'paquete-juego', version: 2, id: 'mio' }).some(e => e.startsWith('version')));
  assert.ok(errores({ formato: 'paquete-juego', version: 1, id: 'Con Espacios' }).some(e => e.startsWith('id')));
});

test('la plantilla vacía no vale tal cual: dice qué huecos faltan', () => {
  const { errores: E } = validarPaquete(json('paquetes/vacio/paquete.json'));
  assert.ok(E.length > 50, `${E.length} errores`);
  assert.ok(E.some(e => e.startsWith('identidad.nombreJuego') && e.includes('[NOMBRE DEL JUEGO]')));
});

test('rutas peligrosas y archivos de código se rechazan', () => {
  const E = errores(json('tests/fixtures/paquetes/roto-ruta/paquete.json'));
  assert.ok(E.some(e => e.startsWith('tema.css')), 'sale de la carpeta');
  assert.ok(E.some(e => e.startsWith('fondos[0].imagen')), 'ruta absoluta');
  assert.ok(E.some(e => e.startsWith('fondos[1].imagen')), 'URL externa');
  assert.ok(E.some(e => e.startsWith('iconos.x')), 'código');
});

test('tipos y valores: cada error dice dónde', () => {
  const { errores: E, avisos: A } = validarPaquete(json('tests/fixtures/paquetes/roto-tipo/paquete.json'));
  for (const campo of ['reglas.lives', 'reglas.victory', 'reglas.itemsBurn', 'enemigos.dragon.comportamiento', 'enemigos.dragon.color',
                       'enemigos.dragon.vida', 'jugador.trajes[1]', 'motorMinimo'])
    assert.ok(E.some(e => e.startsWith(campo)), `falta el error de ${campo}:\n${E.join('\n')}`);
  assert.ok(A.some(a => a.startsWith('reglas.inventada')), 'lo desconocido es un aviso, no un error');
});

test('fusión: objetos campo a campo, listas con id por id, el resto se sustituye', () => {
  const a = { reglas: { lives: 3, timeLimit: 180 }, trajes: [{ id: 'x', nombre: 'X', icono: 'a' }], fuentes: ['a'], n: 1 };
  const b = { reglas: { lives: 5 }, trajes: [{ id: 'x', icono: 'b' }, { id: 'y' }], fuentes: ['b'], n: null };
  const F = fusionar(a, b);
  assert.deepEqual(F, { reglas: { lives: 5, timeLimit: 180 }, trajes: [{ id: 'x', nombre: 'X', icono: 'b' }, { id: 'y' }], fuentes: ['b'], n: 1 });
  assert.equal(a.reglas.lives, 3, 'no toca los originales');
});

test('las rutas pasan a ser relativas a la raíz del sitio (las fuentes https se quedan)', () => {
  const P = conRutas({ tema: { css: 'tema.css', fuentes: ['https://f.com/a.css', 'fuentes/b.woff2'] }, muros: [{ id: 'm', modelo: 'm.glb' }] }, 'paquetes/x');
  assert.deepEqual(P.tema, { css: 'paquetes/x/tema.css', fuentes: ['https://f.com/a.css', 'paquetes/x/fuentes/b.woff2'] });
  assert.equal(P.muros[0].modelo, 'paquetes/x/m.glb');
});

test('herencia: lo que no trae el paquete sale de base, y puede añadir tipos', async () => {
  const P = await cargar('ok-hereda');
  assert.deepEqual(P.capas, ['base', 'ok-minimo', 'ok-hereda']);
  assert.equal(P.reglas.lives, 9);
  assert.equal(P.reglas.timeLimit, 180, 'de base');
  assert.equal(P.enemigos.wander.nombre, 'Fantasma');
  assert.equal(P.enemigos.wander.comportamiento, 'vagabundo', 'el comportamiento sigue siendo el de base');
  assert.equal(P.enemigos.zombi.comportamiento, 'perseguidor');
  assert.equal(P.objetos.coin.aviso, '¡Gemas!');
  assert.deepEqual(P.jugador.trajes.map(t => t.id), ['basic', 'hero', 'radio', 'ninja']);
  assert.equal(P.jugador.trajes[1].emblema, 'P');
  assert.equal(P.muros.at(-1).modelo, 'tests/fixtures/paquetes/ok-hereda/modelos/ladrillo.glb');
  assert.equal(P.textosCargados.menu.jugar, '¡A jugar!');
  assert.equal(P.textosCargados.menu.comoJugar, 'Cómo jugar', 'los demás textos, de base');
  assert.deepEqual(P.nivelesCargados, [], 'niveles: [] quita los de base');
  assert.ok(Object.isFrozen(P) && Object.isFrozen(P.reglas), 'de solo lectura');
});

test('se rechazan los ciclos, los ids que no están, las rutas fuera y la plantilla vacía', async () => {
  await assert.rejects(cargar('roto-ciclo-a'), /Herencia circular: roto-ciclo-a → roto-ciclo-b → roto-ciclo-a/);
  await assert.rejects(cargar('no-existe'), /No hay ningún paquete «no-existe»/);
  await assert.rejects(cargar('fuera'), /Ruta no válida/);
  await assert.rejects(cargar('vacio'), e => e instanceof ErrorPaquete && e.errores.length > 50);
  await assert.rejects(cargar('roto-ruta'), /no es válido/);
});

test('un paquete importado (ya leído) también se carga', async () => {
  const datos = { formato: 'paquete-juego', version: 1, id: 'importado', identidad: { nombreJuego: 'Importado' } };
  const P = await cargarPaquete('importado', leerDisco, { indice: [...INDICE, { id: 'importado', datos }] });
  assert.equal(P.identidad.nombreJuego, 'Importado');
  assert.equal(P.enemigos.boss.nombre, 'Jefe');
});

test('base y frikimalismo están completos y sin avisos', async () => {
  for (const id of ['base', 'frikimalismo']) {
    const P = await cargarPaquete(id, leerDisco);
    assert.deepEqual(P.avisos, [], id);
    const archivos = [...P.css, P.identidad.logo, ...Object.values(P.modelos), ...P.muros.map(m => m.modelo), ...P.fondos.map(f => f.imagen)]
      .filter(Boolean);
    for (const a of archivos) assert.ok(existsSync(join(RAIZ, a)), `${id}: falta ${a}`);
    const C = catalogosDe(P);
    for (const t of [...Object.values(C.ITEM_TYPES), ...Object.values(C.SPECIAL_ITEMS), ...Object.values(C.ENEMY_TYPES)])
      assert.ok(ICONS[t.icon], `${id}: falta el icono ${t.icon}`);
    assert.deepEqual(Object.keys(C.GOAL_TEXT), OBJETIVOS);
    for (const g of P.nivelesCargados) for (const l of g.niveles) {
      const L = normalizeLevel(l);
      assert.ok(L.id.startsWith('builtin-'), `${id}: ${L.id}`);
      assert.equal(L.items.length, l.items.length, `${id}/${L.id}: objetos descartados`);
      assert.ok(levelDifficulty(L) >= 1);
    }
  }
});

test('frikimalismo sirve los 11 niveles de la Temporada 1 con sus ids de siempre', () => {
  const [g] = PAQUETE.nivelesCargados;
  assert.equal(g.nombre, 'Temporada 1');
  assert.deepEqual(g.niveles.map(l => l.id), Array.from({ length: 11 }, (_, i) => `builtin-fb${String(i + 1).padStart(2, '0')}`));
});

test('los textos de base tienen las mismas claves que la plantilla vacía', () => {
  const claves = (o, p = '') => Object.entries(o).flatMap(([k, v]) => v && typeof v === 'object' && !Array.isArray(v) ? claves(v, `${p}${k}.`) : [`${p}${k}`]).sort();
  assert.deepEqual(claves(json('paquetes/base/textos/es.json')), claves(json('paquetes/vacio/textos/[IDIOMA POR DEFECTO].json')));
});

test('docs/paquete.schema.json es JSON y nombra todo lo de primer nivel de la plantilla', () => {
  const S = json('docs/paquete.schema.json');
  const P = json('paquetes/vacio/paquete.json');
  for (const k of Object.keys(P)) assert.ok(S.properties[k], `el esquema no describe «${k}»`);
  assert.deepEqual(S.required, ['formato', 'version', 'id']);
});

test('el motor no lleva nada de la marca (todo está en paquetes/frikimalismo)', () => {
  const archivos = dir => readdirSync(dir).flatMap(n => statSync(join(dir, n)).isDirectory() ? archivos(join(dir, n)) : [join(dir, n)]);
  const MARCA = /frikimalismo|opinólogo|mx dollar|maximus|temporada/i;
  for (const f of ['juego.html', 'caras.html', ...archivos(join(RAIZ, 'js')).map(f => f.slice(RAIZ.length))]) {
    const lineas = readFileSync(join(RAIZ, f), 'utf8').split('\n').map((l, i) => [i + 1, l]).filter(([, l]) => MARCA.test(l));
    assert.deepEqual(lineas.map(([n, l]) => `${f}:${n}: ${l.trim().slice(0, 100)}`), [], f);
  }
});

test('docs: los esquemas de nivel y de grupo describen los niveles y grupos de los paquetes', () => {
  const N = json('docs/nivel.schema.json'), G = json('docs/grupo-niveles.schema.json');
  const fila = new RegExp(N.properties.tiles.items.pattern);
  for (const g of PAQUETE.nivelesCargados) for (const l of g.niveles) {
    for (const k of Object.keys(l)) assert.ok(N.properties[k], `nivel.schema.json no describe «${k}» (${l.id})`);
    assert.ok(l.tiles.every(r => fila.test(r)), l.id);
  }
  const grupo = json('paquetes/frikimalismo/niveles/temporada-1/grupo.json');
  for (const k of Object.keys(grupo)) assert.ok(G.properties[k], `grupo-niveles.schema.json no describe «${k}»`);
  assert.equal(grupo.tipo, G.properties.tipo.const);
  assert.ok(existsSync(join(RAIZ, 'docs/ESPEC-EDITOR.md')));
});

test('la aplicación instalada abre con un paquete que existe (sin él el juego no arranca)', () => {
  const m = JSON.parse(readFileSync(join(RAIZ, 'manifest.webmanifest'), 'utf8'));
  const u = new URL(m.start_url, 'https://x/');
  assert.equal(u.pathname, '/juego.html');
  const id = u.searchParams.get('paquete');
  const indice = JSON.parse(readFileSync(join(RAIZ, 'paquetes/index.json'), 'utf8'));
  assert.ok(indice.some(p => p.id === id), `start_url con ?paquete=${id}, que no está en paquetes/index.json`);
  assert.equal(m.id, 'juego.html');   // la identidad de la app no cambia con el start_url
});
