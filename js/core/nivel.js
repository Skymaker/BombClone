import { uid } from './util.js';
import { LEVEL_VERSION, DEFAULT_RULES, VICTORY_MODES, ENEMY_TYPES, ITEM_TYPES, isBoss } from './catalogo.js';
/* Módulo puro: sin DOM ni Three.js (se prueba con node --test). */
/* ---------- Formato de nivel ----------
  {
    version: 1, id, name,
    tiles: ["###...", ...]        // '#' muro fijo · 'B' bloque destructible · '.' suelo
    player: {x, y},               // casilla de inicio
    enemies: [{type, x, y}],      // tipos del paquete activo: 'wander' | 'chaser' | 'bomber' | 'boss'…
    items:   [{type, x, y}],      // si cae sobre 'B' queda oculto           (fase 3)
    exit:    {x, y} | null,       //                                          (fase 3)
    rules:   {timeLimit, lives, bombTimer, flameTime, startBombs, startRange, startSpeed, victory},
    skins: {                      // referencias a assets: cadenas "asset_xxx"
      player:  {face, color, faceStyle, costume},
      enemies: {wander:{face,color,faceStyle,speed,hp}, ...},
      items:   {bomb:asset, ...},
      blocks:  {wall, wallStyle, crate, floor}   // wallStyle: textura de muro ('basalto' si no hay, 'marmol')
    }
  }
*/

export function normalizeLevel(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('Nivel no válido');
  const L = structuredClone(raw);
  if (!Array.isArray(L.tiles) || !L.tiles.length) throw new Error('El nivel no tiene casillas');
  L.version ??= LEVEL_VERSION;
  L.id ??= uid('level');
  L.name ??= 'Sin nombre';
  L.width = Math.max(...L.tiles.map(r => String(r).length));
  L.height = L.tiles.length;
  L.tiles = L.tiles.map(r => [...String(r).padEnd(L.width, '#')].map(c => '#B.'.includes(c) ? c : '.').join(''));
  L.rules = { ...DEFAULT_RULES, ...(L.rules || {}) };
  L.player = { x: 1, y: 1, ...(L.player || {}) };
  if (!VICTORY_MODES[L.rules.victory]) L.rules.victory = DEFAULT_RULES.victory;
  const inside = p => p && Number.isInteger(p.x) && Number.isInteger(p.y) && p.x >= 0 && p.y >= 0
                      && p.x < L.width && p.y < L.height && L.tiles[p.y][p.x] !== '#';
  L.enemies = Array.isArray(L.enemies)
    ? L.enemies.filter(e => ENEMY_TYPES[e.type] && inside(e) && (!isBoss(e.type) || inside({ x: e.x + 1, y: e.y }) && inside({ x: e.x, y: e.y + 1 }) && inside({ x: e.x + 1, y: e.y + 1 })))
        .map(e => ({ type: e.type, x: e.x, y: e.y })) : [];
  const items = new Map(); // como mucho un item por casilla
  for (const it of Array.isArray(L.items) ? L.items : []) {
    const type = it.type === 'gem' ? 'coin' : it.type; // los antiguos Discos de oro pasan a ser monedas
    if (inside(it) && ITEM_TYPES[type]) items.set(it.x + ',' + it.y, { type, x: it.x, y: it.y });
  }
  L.items = [...items.values()];
  L.exit = inside(L.exit) ? { x: L.exit.x, y: L.exit.y } : null;
  const s = L.skins || {};
  L.skins = { player: s.player || {}, enemies: s.enemies || {}, items: s.items || {}, blocks: s.blocks || {} };
  return L;
}
