/* Catálogos del juego: reglas por defecto, objetos, enemigos, trajes y objetivos, sacados del paquete activo. */
/* Módulo puro: sin DOM ni Three.js (se prueba con node --test). */
import { catalogosDe, OBJETIVOS } from './paquetes.js';
export const LEVEL_VERSION = 1;
/* Los catálogos salen del paquete activo (paquetes/<id>/paquete.json fusionado con paquetes/base): aplicarPaquete los
   rellena al arrancar, antes de que el juego los use. Son objetos que no cambian de identidad: quien los importa ve
   siempre los del paquete activo. Claves técnicas (wander, coin…) = ids de tipo que guardan los niveles. */
export const DEFAULT_RULES = {};
/* Objetos. 'burns': la llama lo destruye si está al descubierto · efecto: lo que hace al cogerlo (ver paquetes.js) */
export const ITEM_TYPES = {};
/* Objetos especiales: no se ponen ni se aceptan en los niveles; solo aparecen durante la partida (el reloj de arena
   que suelta el jefe cuando queda poco tiempo) */
export const SPECIAL_ITEMS = {};
export const itemType = t => ITEM_TYPES[t] || SPECIAL_ITEMS[t];
/* Enemigos. Cada nivel puede sobrescribir por tipo: skins.enemies[tipo] = {face, color, speed, hp, points}.
   comportamiento: vagabundo | perseguidor | bombardero | jefe (el jefe ocupa 2×2: x, y = la casilla de arriba a la
   izquierda; su velocidad por defecto es la mitad de la inicial del jugador) */
export const ENEMY_TYPES = {};
export const UPGRADES = {};          // mejoras aleatorias: tipo → peso
export const BOSS = { dudItems: {} };  // ajustes del jefe (oleadas, fogueo, reloj de arena)
export const GOAL_TEXT = {};         // texto corto del objetivo (presentación del nivel y pausa)
export const COSTUMES = {}, COSTUME_ICON = {}, COSTUME_PIECE = {};
export let PLAYER_COLOR = '#ffb703', PLAYER_FACE_STYLE = 'card', DEFAULT_COSTUME = 'basic', PACK_ID = '';
/* Estilo de la cara: 'card' = tarjeta enmarcada sobre los hombros · 'cutout' = recortada, grande y delante del cuerpo */
export const FACE_STYLES = { card: 'Tarjeta', cutout: 'Recortada' };
export const FACE_STYLE_ICON = { card: 'cards', cutout: 'scissors' };
/* Objetivos que entiende el motor (los textos, en GOAL_TEXT) */
export const VICTORY_MODES = Object.fromEntries(OBJETIVOS.map(k => [k, k]));

const rellenar = (o, v) => { for (const k of Object.keys(o)) delete o[k]; Object.assign(o, v); };
/* Pone los catálogos del paquete P (el que devuelve cargarPaquete) */
export function aplicarPaquete(P) {
  const C = catalogosDe(P);
  for (const k of ['DEFAULT_RULES', 'ITEM_TYPES', 'SPECIAL_ITEMS', 'ENEMY_TYPES', 'UPGRADES', 'BOSS', 'GOAL_TEXT', 'COSTUMES', 'COSTUME_ICON', 'COSTUME_PIECE'])
    rellenar(CATALOGOS[k], C[k]);
  PLAYER_COLOR = C.PLAYER_COLOR; PLAYER_FACE_STYLE = C.PLAYER_FACE_STYLE; DEFAULT_COSTUME = C.DEFAULT_COSTUME; PACK_ID = P.id;
}
const CATALOGOS = { DEFAULT_RULES, ITEM_TYPES, SPECIAL_ITEMS, ENEMY_TYPES, UPGRADES, BOSS, GOAL_TEXT, COSTUMES, COSTUME_ICON, COSTUME_PIECE };
/* El tipo de enemigo que tiene un comportamiento, y el del objeto con un efecto (p. ej. la llave) */
export const enemyBehavior = type => ENEMY_TYPES[type]?.comportamiento;
export const isBoss = type => ENEMY_TYPES[type]?.comportamiento === 'jefe';
export const bossType = () => Object.keys(ENEMY_TYPES).find(isBoss);
export const itemEffect = type => itemType(type)?.efecto;
export const typeWithEffect = (efecto, catalog = ITEM_TYPES) => Object.keys(catalog).find(k => catalog[k].efecto === efecto);

export const enemyConfig = (L, type) => {
  const set = Object.entries(L.skins.enemies[type] || {}).filter(([, v]) => v !== undefined && v !== null && v !== '');
  const c = { ...ENEMY_TYPES[type], ...Object.fromEntries(set) };
  c.speed = Math.min(8, Math.max(0.5, +c.speed || ENEMY_TYPES[type].speed));
  c.hp = Math.min(isBoss(type) ? 50 : 10, Math.max(1, Math.round(+c.hp || 1)));
  c.points = Math.max(0, Math.round(+c.points || 0));
  return c;
};
