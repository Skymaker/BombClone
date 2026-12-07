// Coherencia entre catálogos, iconos y niveles incluidos
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ITEM_TYPES, SPECIAL_ITEMS, ENEMY_TYPES, COSTUME_ICON, FACE_STYLE_ICON, VICTORY_MODES, GOAL_TEXT, enemyConfig } from '../../js/core/catalogo.js';
import { ICONS, ic } from '../../js/core/iconos.js';
import { normalizeLevel } from '../../js/core/nivel.js';
import { nivelesDelPaquete } from './entorno.js';
const BUILTIN_PACK = { name: 'Temporada 1', levels: nivelesDelPaquete() };   // los niveles de paquetes/frikimalismo

test('todo icono que usan los catálogos existe', () => {
  const usados = [...Object.values({ ...ITEM_TYPES, ...SPECIAL_ITEMS, ...ENEMY_TYPES }).map(t => t.icon),
                  ...Object.values(COSTUME_ICON), ...Object.values(FACE_STYLE_ICON)];
  for (const n of usados) assert.ok(ICONS[n], `falta el icono «${n}»`);
});

test('ic() devuelve un <svg> y no falla con nombres desconocidos', () => {
  assert.match(ic('bomb'), /^<svg class="ic" viewBox="0 0 24 24"/);
  assert.equal(ic('no-existe', 'x'), '<svg class="x" viewBox="0 0 24 24" aria-hidden="true"></svg>');
});

test('cada objetivo tiene su texto corto', () => {
  assert.deepEqual(Object.keys(GOAL_TEXT).sort(), Object.keys(VICTORY_MODES).sort());
});

test('enemyConfig: lo del nivel manda, dentro de los límites', () => {
  const L = { skins: { enemies: { wander: { speed: 99, hp: 0, color: '' }, boss: { hp: 999 } } } };
  const w = enemyConfig(L, 'wander');
  assert.equal(w.speed, 8); assert.equal(w.hp, 1); assert.equal(w.color, ENEMY_TYPES.wander.color);
  assert.equal(enemyConfig(L, 'boss').hp, 50);
  assert.equal(enemyConfig(L, 'chaser').speed, ENEMY_TYPES.chaser.speed);
});

test('los niveles incluidos son válidos y no pierden nada al normalizarlos', () => {
  for (const l of BUILTIN_PACK.levels) {
    const L = normalizeLevel(l);
    assert.match(L.id, /^builtin-fb\d\d$/);
    assert.equal(L.enemies.length, l.enemies.length, `${l.id}: enemigos descartados`);
    assert.equal(L.items.length, l.items.length, `${l.id}: objetos descartados`);
    assert.ok(L.tiles.every(r => r.length === L.width), `${l.id}: filas de distinto largo`);
    assert.equal(L.tiles[L.player.y][L.player.x], '.', `${l.id}: el jugador no empieza en suelo`);
  }
});
