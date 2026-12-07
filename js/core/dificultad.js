import { DEFAULT_RULES, ENEMY_TYPES, itemEffect } from './catalogo.js';
/* Módulo puro: sin DOM ni Three.js (se prueba con node --test). */
/* ---------- Dificultad estimada de un nivel (1-100) ----------
   Tiempo necesario (estimateLevelTime): lo que tarda un jugador normal en cumplir el objetivo, en segundos:
     recorrido   camino más barato inicio → llave → salida (Dijkstra): cada casilla cuesta 1/velocidad efectiva
                 (70 % de la inicial, por giros y esperas) y cada bloque además mecha + llama + 1 s de ir y volver;
                 si la llave o la salida están escondidas bajo un bloque, ese tramo ×1,6 (hay que buscarlas)
     enemigos    por cada uno: la mitad del camino hasta su sitio (se mueven y salen al encuentro)
                 + intentos × (mecha + 1,5 s); intentos según el comportamiento: vagabundo 1,5 · perseguidor 1,2 ·
                 bombardero 1,5 por cada vida
                 · jefe 0,8 por cada vida (es grande: cuesta poco acertarle, pero aguanta 20)
     margen      10 s
   Dificultad: suma ponderada de ocho factores, cada uno entre 0 y 1:
     tiempo   25   (tiempo necesario / tiempo límite − 0,25) / 0,65: hasta un 25 % del límite no aprieta; desde el 90 %, al máximo
     enemigos 30   peso de cada enemigo (vagabundo 1, perseguidor 2,2, bombardero 3, jefe 12) × velocidad y vida respecto a las normales, /22
     mejoras  12   1 − (mejoras del mapa + bombas y alcance iniciales de más + velocidad inicial de más) /12
     vidas    10   (5 − vidas) /4
     densidad  8   enemigos por cada 100 casillas transitables, /8
     cercanía  7   (14 − pasos desde el inicio al enemigo más cercano) /10
     objetivo  4   solo enemigos 0 · con salida 0,5 · con llave 1
     tamaño    4   (casillas transitables − 60) /200 */
export const DIFFICULTY_WEIGHTS = { time: 25, enemies: 30, upgrades: 12, lives: 10, density: 8, closeness: 7, goal: 4, size: 4 };
export const DIFFICULTY_NAMES = { time: 'Tiempo', enemies: 'Enemigos', upgrades: 'Mejoras', lives: 'Vidas', density: 'Densidad', closeness: 'Cercanía', goal: 'Objetivo', size: 'Tamaño' };
export function levelPathCosts(L, from, R) {
  const W = L.tiles[0].length, H = L.tiles.length;
  const step = 1 / (R.startSpeed * 0.7), crate = R.bombTimer + R.flameTime + 1;
  const cost = new Float64Array(W * H).fill(Infinity), done = new Uint8Array(W * H);
  cost[from.y * W + from.x] = 0;
  // Dijkstra sencillo (los mapas son pequeños)
  for (;;) {
    let k = -1, best = Infinity;
    for (let i = 0; i < W * H; i++) if (!done[i] && cost[i] < best) { best = cost[i]; k = i; }
    if (k < 0) break;
    done[k] = 1;
    const x = k % W, y = (k - x) / W;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = x + dx, b = y + dy, t = L.tiles[b]?.[a];
      if (!t || t === '#') continue;
      const c = best + step + (t === 'B' ? crate : 0);
      if (c < cost[b * W + a]) cost[b * W + a] = c;
    }
  }
  return p => cost[p.y * W + p.x];
}
export function estimateLevelTime(L) {
  const R = { ...DEFAULT_RULES, ...(L.rules || {}) };
  const mode = R.victory, enemies = L.enemies || [];
  const needEnemies = mode.startsWith('enemies') && enemies.length > 0, needKey = mode.includes('key'), needExit = mode.endsWith('exit');
  const hidden = p => L.tiles[p.y]?.[p.x] === 'B';
  let route = 0, at = L.player;
  const key = (L.items || []).find(i => itemEffect(i.type) === 'llave');
  for (const target of [needKey && key, needExit && L.exit]) {
    if (!target) continue;
    const c = levelPathCosts(L, at, R)(target);
    if (c < Infinity) route += c * (hidden(target) ? 1.6 : 1);
    at = target;
  }
  let hunt = 0;
  if (needEnemies) {
    const fromStart = levelPathCosts(L, L.player, R);
    const TRIES = { vagabundo: 1.5, perseguidor: 1.2, bombardero: 1.5, jefe: 0.8 };
    for (const e of enemies) {
      const base = ENEMY_TYPES[e.type], hp = L.skins?.enemies?.[e.type]?.hp || base.hp, b = base.comportamiento;
      const c = fromStart(e);
      hunt += (c < Infinity ? c / 2 : 0) + (TRIES[b] || 1.5) * (b === 'bombardero' || b === 'jefe' ? hp : 1) * (R.bombTimer + 1.5);
    }
  }
  const needed = Math.round(route + hunt + 10);
  return { needed, route: Math.round(route), hunt: Math.round(hunt), limit: R.timeLimit };
}
export function levelDifficulty(L, detail = false) {
  const R = { ...DEFAULT_RULES, ...(L.rules || {}) };
  const W = L.tiles[0].length, H = L.tiles.length;
  const clamp = v => Math.max(0, Math.min(1, v));
  let open = 0;
  for (const r of L.tiles) for (const c of r) if (c !== '#') open++;
  const ENEMY_WEIGHT = { vagabundo: 1, perseguidor: 2.2, bombardero: 3, jefe: 12 };
  let threat = 0;
  for (const e of L.enemies || []) {
    const base = ENEMY_TYPES[e.type], sk = L.skins?.enemies?.[e.type] || {};
    threat += (ENEMY_WEIGHT[base.comportamiento] || 1) * ((sk.speed || base.speed) / base.speed) * ((sk.hp || base.hp) / base.hp);
  }
  // Pasos desde el inicio hasta el enemigo más cercano (los bloques cuentan como paso: hay que abrirlos)
  const d = new Array(W * H).fill(Infinity), q = [L.player];
  d[L.player.y * W + L.player.x] = 0;
  for (let i = 0; i < q.length; i++) {
    const { x, y } = q[i];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = x + dx, b = y + dy;
      if (L.tiles[b]?.[a] && L.tiles[b][a] !== '#' && d[b * W + a] === Infinity) { d[b * W + a] = d[y * W + x] + 1; q.push({ x: a, y: b }); }
    }
  }
  const near = Math.min(99, ...(L.enemies || []).map(e => d[e.y * W + e.x]));
  const UPGRADE = { bomba: 1, alcance: 1, velocidad: 1, patada: 1, atravesar: 1, escudo: 1, vida: 2 };   // por efecto
  const ups = (L.items || []).reduce((s, it) => s + (UPGRADE[itemEffect(it.type)] || 0), 0)
            + (R.startBombs - 1) * 2 + (R.startRange - 2) * 2 + Math.max(0, R.startSpeed - DEFAULT_RULES.startSpeed) * 2;
  const n = (L.enemies || []).length;
  const time = estimateLevelTime(L);
  const parts = {
    time: clamp((time.needed / R.timeLimit - 0.25) / 0.65),
    enemies: clamp(threat / 22),
    upgrades: clamp(1 - ups / 12),
    lives: clamp((5 - R.lives) / 4),
    density: clamp(n / open * 100 / 8),
    closeness: n ? clamp((14 - near) / 10) : 0,
    goal: { 'enemies': 0, 'enemies-exit': 0.5, 'enemies-key-exit': 1, 'exit': 0.5, 'key-exit': 1 }[R.victory] ?? 0.5,
    size: clamp((open - 60) / 200),
  };
  let total = 0;
  for (const k in parts) total += parts[k] * DIFFICULTY_WEIGHTS[k];
  total = Math.max(1, Math.min(100, Math.round(total)));
  if (!detail) return total;
  for (const k in parts) parts[k] = Math.round(parts[k] * DIFFICULTY_WEIGHTS[k] * 10) / 10;
  return { total, parts, time };
}
