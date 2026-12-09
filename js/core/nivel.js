import { uid } from './util.js';
import { LEVEL_VERSION, DEFAULT_RULES, VICTORY_MODES, ENEMY_TYPES, ITEM_TYPES, isBoss, PACK_ID } from './catalogo.js';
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
      player:  {face, color, faceStyle, costume, faceOffset, topOffset},
      enemies: {wander:{face,color,faceStyle,faceOffset,topOffset,speed,hp}, ...},
      // faceOffset / topOffset: {x, y} (±0,4) — dónde va la cara respecto al cuerpo y lo que lleva encima respecto a ella
      items:   {bomb:asset, ...},
      blocks:  {wall, wallStyle, crate, floor}   // wallStyle: textura de muro (id de «muros» del paquete)
    },
    paquete: {                    // opcional: con qué paquete se hizo (anotarPaquete) y qué es cada tipo en él
      id, comportamientos: {tipo: comportamiento}, efectos: {tipo: efecto}
    }
  }
  Si el paquete activo no tiene un tipo del nivel, se cambia por el suyo con el mismo comportamiento (enemigos) o
  efecto (objetos); si no hay ninguno, se descarta. Lo que se cambia o se descarta queda en L.avisos (solo si hay algo).
*/

/* El tipo del paquete activo que hace lo mismo que 'type' en el paquete del nivel, o null */
function sustituto(type, catalogo, porTipo, campo) {
  if (catalogo[type]) return type;
  const quiere = porTipo?.[type];
  return quiere ? Object.keys(catalogo).find(k => catalogo[k][campo] === quiere) || null : null;
}

/* Apunta en el nivel el paquete activo y qué comportamiento o efecto tiene cada tipo que usa (lo que ya traía de
   otros paquetes se conserva), para poder jugarlo con otros paquetes */
export function anotarPaquete(L) {
  const enemigos = [...new Set((L.enemies || []).map(e => e.type))].filter(t => ENEMY_TYPES[t]);
  const objetos = [...new Set((L.items || []).map(i => i.type))].filter(t => ITEM_TYPES[t]);
  const { avisos, ...R } = L;
  return { ...R, paquete: {
    id: L.paquete?.id || PACK_ID,
    comportamientos: { ...L.paquete?.comportamientos, ...Object.fromEntries(enemigos.map(t => [t, ENEMY_TYPES[t].comportamiento])) },
    efectos: { ...L.paquete?.efectos, ...Object.fromEntries(objetos.map(t => [t, ITEM_TYPES[t].efecto])) },
  } };
}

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
  const avisos = [], cambio = new Map();
  const cambiar = (type, catalogo, porTipo, campo, que) => {
    if (cambio.has(que + type)) return cambio.get(que + type);
    const t = sustituto(type, catalogo, porTipo, campo);
    if (t !== type) avisos.push(t ? `${que} «${type}» → «${t}» (${porTipo[type]})` : `${que} «${type}»: este paquete no tiene nada igual; se quita`);
    cambio.set(que + type, t);
    return t;
  };
  const PQ = L.paquete || {};
  const enemigos = (Array.isArray(L.enemies) ? L.enemies : []).filter(e => e && typeof e === 'object')
    .map(e => ({ ...e, type: cambiar(e.type, ENEMY_TYPES, PQ.comportamientos, 'comportamiento', 'Enemigo') }));
  const pieles = L.skins?.enemies;
  if (pieles) for (const [de, a] of cambio) if (de.startsWith('Enemigo') && a && pieles[de.slice(7)] && !pieles[a]) pieles[a] = pieles[de.slice(7)];
  L.enemies = enemigos.length
    ? enemigos.filter(e => ENEMY_TYPES[e.type] && inside(e) && (!isBoss(e.type) || inside({ x: e.x + 1, y: e.y }) && inside({ x: e.x, y: e.y + 1 }) && inside({ x: e.x + 1, y: e.y + 1 })))
        .map(e => ({ type: e.type, x: e.x, y: e.y })) : [];
  const items = new Map(); // como mucho un item por casilla
  for (const it of Array.isArray(L.items) ? L.items : []) {
    let type = it.type === 'gem' ? 'coin' : it.type; // los antiguos Discos de oro pasan a ser monedas
    type = cambiar(type, ITEM_TYPES, PQ.efectos, 'efecto', 'Objeto');
    if (inside(it) && ITEM_TYPES[type]) items.set(it.x + ',' + it.y, { type, x: it.x, y: it.y });
  }
  L.items = [...items.values()];
  L.exit = inside(L.exit) ? { x: L.exit.x, y: L.exit.y } : null;
  const s = L.skins || {};
  L.skins = { player: s.player || {}, enemies: s.enemies || {}, items: s.items || {}, blocks: s.blocks || {} };
  if (avisos.length) L.avisos = avisos; else delete L.avisos;
  return L;
}
