import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeLevel } from '../../js/core/nivel.js';
import { DEFAULT_RULES } from '../../js/core/catalogo.js';
import { fixture } from './entorno.js';

const base = () => fixture('nivel-prueba.json');

test('un nivel válido se queda igual (y gana anchura, altura y reglas completas)', () => {
  const L = normalizeLevel(base());
  assert.equal(L.width, 9); assert.equal(L.height, 5);
  assert.deepEqual(L.tiles, base().tiles);
  assert.deepEqual(L.rules, { ...DEFAULT_RULES, timeLimit: 120, lives: 2, victory: 'exit' });
  assert.deepEqual(L.items, base().items);
  assert.deepEqual(L.exit, { x: 7, y: 3 });
  assert.deepEqual(L.skins, { player: {}, enemies: {}, items: {}, blocks: {} });
});

test('no modifica el objeto original', () => {
  const raw = base(); const copia = structuredClone(raw);
  normalizeLevel(raw);
  assert.deepEqual(raw, copia);
});

test('rechaza lo que no es un nivel', () => {
  assert.throws(() => normalizeLevel(null), /Nivel no válido/);
  assert.throws(() => normalizeLevel({}), /no tiene casillas/);
  assert.throws(() => normalizeLevel({ tiles: [] }), /no tiene casillas/);
});

test('casillas: filas cortas se rellenan con muro y caracteres raros pasan a suelo', () => {
  const L = normalizeLevel({ tiles: ['#####', '#.X', '#B?.#', '#####'] });
  assert.deepEqual(L.tiles, ['#####', '#..##', '#B..#', '#####']);
  assert.match(L.id, /^level_/);
  assert.equal(L.name, 'Sin nombre');
  assert.deepEqual(L.player, { x: 1, y: 1 });
});

test('enemigos: fuera del mapa, sobre muro o de tipo desconocido se descartan', () => {
  const L = normalizeLevel({ ...base(), enemies: [
    { type: 'wander', x: 1, y: 3 }, { type: 'wander', x: 0, y: 0 }, { type: 'chaser', x: 2, y: 2 },
    { type: 'dragon', x: 3, y: 3 }, { type: 'bomber', x: 99, y: 1 }, { type: 'chaser', x: 3, y: 3, extra: 1 } ] });
  assert.deepEqual(L.enemies, [{ type: 'wander', x: 1, y: 3 }, { type: 'chaser', x: 3, y: 3 }]);
});

test('el jefe necesita sus 2×2 casillas libres', () => {
  const tiles = ['######', '#....#', '#....#', '#.#..#', '######'];
  const L = normalizeLevel({ tiles, enemies: [{ type: 'boss', x: 1, y: 1 }, { type: 'boss', x: 1, y: 2 }, { type: 'boss', x: 3, y: 2 }] });
  assert.deepEqual(L.enemies, [{ type: 'boss', x: 1, y: 1 }, { type: 'boss', x: 3, y: 2 }]);
});

test('objetos: uno por casilla (gana el último), tipos desconocidos fuera, «gem» pasa a «coin»', () => {
  const L = normalizeLevel({ ...base(), items: [
    { type: 'bomb', x: 1, y: 3 }, { type: 'fire', x: 1, y: 3 }, { type: 'gem', x: 2, y: 3 }, { type: 'hourglass', x: 3, y: 3 }, { type: 'nada', x: 4, y: 3 } ] });
  assert.deepEqual(L.items, [{ type: 'fire', x: 1, y: 3 }, { type: 'coin', x: 2, y: 3 }]);
});

test('salida sobre muro o fuera se quita; objetivo desconocido vuelve al de por defecto', () => {
  const L = normalizeLevel({ ...base(), exit: { x: 0, y: 0 }, rules: { victory: 'bailar' } });
  assert.equal(L.exit, null);
  assert.equal(L.rules.victory, DEFAULT_RULES.victory);
});
