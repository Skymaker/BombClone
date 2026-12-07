/* Catálogos del juego: reglas por defecto, objetos, enemigos, trajes y objetivos.
   En la fase 3 del plan pasan al paquete de personalización. */
/* Módulo puro: sin DOM ni Three.js (se prueba con node --test). */
export const LEVEL_VERSION = 1;
export const DEFAULT_RULES = {
  timeLimit: 180, lives: 3, bombTimer: 2.5, flameTime: 0.6,
  startBombs: 1, startRange: 2, startSpeed: 3.4, victory: 'enemies-key-exit',
  maxBombs: 8, maxRange: 10, maxSpeed: 6.5, shieldTime: 10, itemsBurn: true, loseUpgrades: true,
};

/* Catálogo de items. 'burns': la llama lo destruye si está al descubierto */
export const ITEM_TYPES = {
  coin:   { name: 'MX Dollar',         icon: 'cash', color: '#8ac926', points: 100, burns: false },
  bomb:   { name: '+1 bomba',          icon: 'bomb', color: '#3a86ff', points: 50,  burns: true },
  fire:   { name: '+1 alcance',        icon: 'fire', color: '#ff6b35', points: 50,  burns: true },
  speed:  { name: 'Velocidad',         icon: 'shoe', color: '#06d6a0', points: 50,  burns: true },
  kick:   { name: 'Patada',            icon: 'boot', color: '#9b5de5', points: 50,  burns: true },
  pass:   { name: 'Atravesar bloques', icon: 'ghost', color: '#8d99ae', points: 50,  burns: true },
  shield: { name: 'Escudo',            icon: 'shield', color: '#00b4d8', points: 50,  burns: true },
  life:   { name: 'Vida extra',        icon: 'heart', color: '#ef476f', points: 100, burns: false },
  key:    { name: 'Llave',             icon: 'key', color: '#ffbe0b', points: 200, burns: false },
};
/* Objetos especiales: no se ponen en el editor ni se aceptan en los niveles; solo aparecen durante la partida.
   hourglass: el reloj de arena que suelta Maximus Influencer cuando quedan 30 s o menos (+60 s) */
export const SPECIAL_ITEMS = {
  hourglass: { name: 'Reloj de arena', icon: 'hourglass', color: '#f4a261', points: 100, burns: false, seconds: 60 },
};
export const itemType = t => ITEM_TYPES[t] || SPECIAL_ITEMS[t];
/* Catálogo de enemigos. Cada nivel puede sobrescribir por tipo: skins.enemies[tipo] = {face, color, speed, hp, points} */
export const ENEMY_TYPES = {
  wander: { name: 'Opinólogo', icon: 'speech', desc: 'Deambula opinando sin saber',                   color: '#e76f51', speed: 1.9, hp: 1, points: 100 },
  chaser: { name: 'Spoiler',   icon: 'clapper', desc: 'Te persigue para contarte el final (y esquiva las bombas)', color: '#d61f8c', speed: 2.3, hp: 1, points: 200 },
  bomber: { name: 'Troll',     icon: 'troll', desc: 'Suelta bombas cuando te tiene a tiro',          color: '#2a9d8f', speed: 2.1, hp: 2, points: 300 },
  // Jefe final: ocupa 2×2 casillas (x, y = la de arriba a la izquierda). Su velocidad por defecto es la mitad de la
  // velocidad inicial del jugador (se calcula al empezar; 1,7 con las reglas por defecto)
  boss:   { name: 'Maximus Influencer', icon: 'mic', desc: 'Jefe final: ocupa 2×2, aguanta 20 bombazos y lanza oleadas de 4 bombas', color: '#7b2cbf', speed: 1.7, hp: 20, points: 2000, size: 2 },
};
export const PLAYER_COLOR = '#ffb703';
/* Estilo de la cara: 'card' = tarjeta enmarcada sobre los hombros · 'cutout' = recortada, grande y delante del cuerpo
   Trajes del jugador: 'basic' · 'hero' (capa y emblema) · 'radio' (micrófono y chapa FM) */
export const FACE_STYLES = { card: 'Tarjeta', cutout: 'Recortada' };
export const COSTUMES = { basic: 'Básico', hero: 'Superhéroe', radio: 'Locutor' };
export const FACE_STYLE_ICON = { card: 'cards', cutout: 'scissors' };
export const COSTUME_ICON = { basic: 'person', hero: 'hero', radio: 'mic' };
export const DEFAULT_COSTUME = 'hero';

export const enemyConfig = (L, type) => {
  const set = Object.entries(L.skins.enemies[type] || {}).filter(([, v]) => v !== undefined && v !== null && v !== '');
  const c = { ...ENEMY_TYPES[type], ...Object.fromEntries(set) };
  c.speed = Math.min(8, Math.max(0.5, +c.speed || ENEMY_TYPES[type].speed));
  c.hp = Math.min(type === 'boss' ? 50 : 10, Math.max(1, Math.round(+c.hp || 1)));
  c.points = Math.max(0, Math.round(+c.points || 0));
  return c;
};

export const VICTORY_MODES = {
  'exit': 'Llegar a la salida',
  'key-exit': 'Coger la llave y llegar a la salida',
  'enemies-exit': 'Eliminar a los enemigos y llegar a la salida',
  'enemies-key-exit': 'Eliminar a los enemigos → aparece la llave → salida',
  'enemies': 'Eliminar a todos los enemigos',
};

// Texto corto del objetivo (presentación del nivel y pausa)
export const GOAL_TEXT = {
  'exit': 'Encuentra la salida',
  'key-exit': 'Encuentra la llave y la salida',
  'enemies-exit': 'Elimina a los enemigos y llega a la salida',
  'enemies-key-exit': 'Elimina a los enemigos, coge la llave y escapa por la salida',
  'enemies': 'Elimina a todos los enemigos',
};
