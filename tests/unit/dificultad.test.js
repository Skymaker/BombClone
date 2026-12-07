import { test } from 'node:test';
import assert from 'node:assert/strict';
import { levelDifficulty, estimateLevelTime } from '../../js/core/dificultad.js';
import { normalizeLevel } from '../../js/core/nivel.js';
import { nivelesDelPaquete } from './entorno.js';
const BUILTIN_PACK = { name: 'Temporada 1', levels: nivelesDelPaquete() };   // los niveles de paquetes/frikimalismo
import { fixture } from './entorno.js';

const ESPERADO = fixture('dificultad-temporada1.json');
delete ESPERADO._nota;

test('«Temporada 1»: dificultad y tiempo necesario como en el README', () => {
  const reales = Object.fromEntries(BUILTIN_PACK.levels.map(l => {
    const L = normalizeLevel(l), d = levelDifficulty(L, true);
    return [L.id, { dificultad: d.total, necesario: d.time.needed, limite: d.time.limit }];
  }));
  assert.deepEqual(reales, ESPERADO);
});

test('«Temporada 1»: la dificultad sube de un nivel al siguiente', () => {
  const d = BUILTIN_PACK.levels.map(l => levelDifficulty(normalizeLevel(l)));
  for (let i = 1; i < d.length; i++) assert.ok(d[i] > d[i - 1], `nivel ${i + 1}: ${d[i]} ≤ ${d[i - 1]}`);
});

test('el detalle suma el total y cada parte respeta su peso', () => {
  const pesos = { time: 25, enemies: 30, upgrades: 12, lives: 10, density: 8, closeness: 7, goal: 4, size: 4 };
  for (const l of BUILTIN_PACK.levels) {
    const { total, parts } = levelDifficulty(normalizeLevel(l), true);
    const suma = Object.values(parts).reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(suma - total) <= 1, `${l.id}: ${suma} vs ${total}`);
    for (const [k, v] of Object.entries(parts)) assert.ok(v >= 0 && v <= pesos[k], `${l.id}.${k} = ${v}`);
  }
});

test('más enemigos o menos tiempo → más difícil', () => {
  const L = normalizeLevel(fixture('nivel-enemigo.json'));
  const d0 = levelDifficulty(L);
  assert.ok(levelDifficulty({ ...L, enemies: [...L.enemies, { type: 'bomber', x: 1, y: 3 }] }) > d0);
  assert.ok(levelDifficulty({ ...L, rules: { ...L.rules, timeLimit: 20 } }) > d0);
  assert.ok(levelDifficulty({ ...L, rules: { ...L.rules, lives: 1 } }) > d0);
});

test('tiempo necesario: la salida escondida bajo un bloque cuesta más', () => {
  const L = normalizeLevel(fixture('nivel-prueba.json'));
  const libre = estimateLevelTime(L).needed;
  const tiles = [...L.tiles]; tiles[3] = '#......B#';
  assert.ok(estimateLevelTime({ ...L, tiles }).needed > libre);
});

test('siempre entre 1 y 100', () => {
  const facil = normalizeLevel({ tiles: ['###', '#.#', '###'], rules: { victory: 'enemies', lives: 9, startBombs: 9, startRange: 9 } });
  assert.equal(levelDifficulty(facil), 1);
  const fila = '#' + '.'.repeat(39) + '#';
  const enemies = Array.from({ length: 60 }, (_, i) => ({ type: 'bomber', x: 1 + (i % 39), y: 2 + Math.floor(i / 39) }));
  const dificil = normalizeLevel({ tiles: ['#'.repeat(41), ...Array(9).fill(fila), '#'.repeat(41)], enemies, rules: { timeLimit: 10, lives: 1 } });
  assert.equal(levelDifficulty(dificil), 100);
});
