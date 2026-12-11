/* Paquetes de personalización: validar, fusionar y cargar un paquete-juego (paquete.json y sus archivos).
   El formato está en docs/paquete.schema.json y, campo a campo, en paquetes/vacio/LEEME.md.
   Módulo puro: sin DOM ni Three.js (se prueba con node --test). La lectura de archivos la pone quien llama:
   fetch en el navegador, el disco en las pruebas. */

export const FORMATO = 'paquete-juego';
export const VERSION_FORMATO = 1;
export const VERSION_MOTOR = '1.0';

/* Lo que ofrece el motor: el paquete pone nombres y aspecto, pero el comportamiento y los efectos son estos */
export const COMPORTAMIENTOS = ['vagabundo', 'perseguidor', 'bombardero', 'jefe'];
export const EFECTOS = ['puntos', 'bomba', 'alcance', 'velocidad', 'patada', 'atravesar', 'escudo', 'vida', 'llave', 'tiempo'];
export const OBJETIVOS = ['exit', 'key-exit', 'enemies-exit', 'enemies-key-exit', 'enemies'];
export const ESTILOS_CARA = ['card', 'cutout'];
export const MODELOS = ['personaje', 'bomba', 'llama', 'bloque', 'objeto', 'llave', 'salida'];
// Efectos de explosión: 'llamas' (con el modelo «llama» del paquete) y los de js/web/explosiones.js
export const EXPLOSIONES = ['llamas', 'confeti', 'purpurina', 'serpentinas', 'pompas', 'estrellas', 'caramelos', 'polvos', 'nieve'];
export const SONIDOS = ['bomba', 'explosion', 'muerte', 'moneda', 'mejora', 'aparece', 'patada', 'golpe', 'enemigoMuere', 'victoria', 'cuentaAtras', 'oleada'];
/* Tipo de cada regla: n = número ≥ 0, b = sí/no, o una lista de valores */
export const REGLAS = {
  timeLimit: 'n', lives: 'n', bombTimer: 'n', flameTime: 'n', startBombs: 'n', startRange: 'n', startSpeed: 'n',
  victory: OBJETIVOS, maxBombs: 'n', maxRange: 'n', maxSpeed: 'n', shieldTime: 'n', itemsBurn: 'b', loseUpgrades: 'b',
};
export const AJUSTES_JEFE = ['esperaEntreOleadas', 'quietoTrasOleada', 'alcance', 'bombasPorOleada', 'probabilidadFogueo', 'tiempoParaReloj'];

export const TRAJE_BASICO = 'basic';                  // el traje que no se puede quitar
export const HUECO = /\[[^\]]*\]/;                       // un hueco de la plantilla sin rellenar: "[NOMBRE DEL JUEGO]"
export const ID_PAQUETE = /^[a-z0-9][a-z0-9-]{0,63}$/;
const ID_TIPO = /^[a-z][a-zA-Z0-9_-]{0,31}$/;
const EXT = {
  imagen: /\.(png|jpe?g|webp|gif|svg)$/i, modelo: /\.glb$/i, codigo: /\.json$/i, sonido: /\.(ogg|mp3|wav|webm|m4a)$/i, svg: /\.svg$/i,
  css: /\.css$/i, json: /\.(json|webmanifest)$/i, fuente: /\.(woff2?|ttf|otf)$/i,
};

export class ErrorPaquete extends Error {
  constructor(mensaje, errores = []) { super(mensaje + (errores.length ? ':\n· ' + errores.join('\n· ') : '')); this.errores = errores; }
}

const esObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const clonar = v => v === undefined ? v : JSON.parse(JSON.stringify(v));

/* ---------- Rutas: relativas a la carpeta del paquete, sin salir de ella y sin código ---------- */
export function rutaSegura(r) {
  if (typeof r !== 'string' || !r || r.length > 200) return false;
  if (/^[a-z][a-z0-9+.-]*:/i.test(r) || r.startsWith('/') || r.includes('\\') || r.includes('\0')) return false;
  if (r.split('/').some(p => p === '..' || p === '')) return false;
  return !/\.(m?js|html?|php|wasm)$/i.test(r);
}
const unir = (raiz, r) => raiz ? `${raiz.replace(/\/+$/, '')}/${r.replace(/^\.\//, '')}` : r;

/* Recorre los campos que son rutas: fn(valor, poner(nuevo), campo, tipo) */
function recorrerRutas(P, fn) {
  const campo = (o, k, nombre, tipo) => { if (o && typeof o[k] === 'string') fn(o[k], v => { o[k] = v; }, nombre, tipo); };
  const id = P.identidad, t = P.tema;
  campo(id, 'logo', 'identidad.logo', 'imagen');
  campo(id, 'logoMenu', 'identidad.logoMenu', 'imagen');
  campo(id, 'iconoApp', 'identidad.iconoApp', 'imagen');
  campo(id, 'manifiesto', 'identidad.manifiesto', 'json');
  campo(t, 'css', 'tema.css', 'css');
  if (Array.isArray(t?.fuentes)) t.fuentes.forEach((_, i) => campo(t.fuentes, i, `tema.fuentes[${i}]`, 'fuente'));
  for (const k of Object.keys(esObj(P.textos) ? P.textos : {})) campo(P.textos, k, `textos.${k}`, 'json');
  for (const [k, m] of Object.entries(esObj(P.modelos) ? P.modelos : {})) {
    if (typeof m === 'string') campo(P.modelos, k, `modelos.${k}`, /\.json$/i.test(m) ? 'codigo' : 'modelo');
    else if (esObj(m)) { campo(m, 'codigo', `modelos.${k}.codigo`, 'codigo'); campo(m, 'glb', `modelos.${k}.glb`, 'modelo'); }
  }
  (Array.isArray(P.muros) ? P.muros : []).forEach((m, i) => { campo(m, 'modelo', `muros[${i}].modelo`, 'modelo'); campo(m, 'codigo', `muros[${i}].codigo`, 'codigo'); });
  campo(P.jugador, 'cara', 'jugador.cara', 'imagen');
  campo(P.jugador, 'ropa', 'jugador.ropa', 'imagen');
  for (const [k, e] of Object.entries(esObj(P.enemigos) ? P.enemigos : {})) {
    campo(e, 'cara', `enemigos.${k}.cara`, 'imagen');
    campo(e, 'ropa', `enemigos.${k}.ropa`, 'imagen');
  }
  campo(P.suelo, 'imagen', 'suelo.imagen', 'imagen');
  (Array.isArray(P.fondos) ? P.fondos : []).forEach((f, i) => campo(f, 'imagen', `fondos[${i}].imagen`, 'imagen'));
  for (const k of Object.keys(esObj(P.iconos) ? P.iconos : {})) campo(P.iconos, k, `iconos.${k}`, 'svg');
  for (const k of Object.keys(esObj(P.sonidos) ? P.sonidos : {})) campo(P.sonidos, k, `sonidos.${k}`, 'sonido');
  if (Array.isArray(P.niveles)) P.niveles.forEach((_, i) => campo(P.niveles, i, `niveles[${i}]`, 'carpeta'));
  campo(P, 'caras', 'caras', 'carpeta');
}

/* Lista de las rutas del paquete: [{ campo, ruta, tipo }] (tipo: imagen, modelo, codigo, sonido, svg, css, json, fuente, carpeta) */
export function rutasDe(P) {
  const r = [];
  recorrerRutas(clonar(P), (ruta, _, campo, tipo) => r.push({ campo, ruta, tipo }));
  return r;
}

/* Copia del paquete con las rutas relativas a la raíz del sitio (las URL https de las fuentes se quedan igual) */
export function conRutas(P, raiz) {
  const c = clonar(P);
  recorrerRutas(c, (v, poner, _, tipo) => { if (!(tipo === 'fuente' && /^https:\/\//.test(v))) poner(unir(raiz, v)); });
  return c;
}

/* ---------- Validación ---------- */
function* hojas(v, ruta = '') {
  if (Array.isArray(v)) for (const [i, x] of v.entries()) yield* hojas(x, `${ruta}[${i}]`);
  else if (esObj(v)) for (const [k, x] of Object.entries(v)) { yield [`${ruta}${ruta ? '.' : ''}${k}`, k, 'clave']; yield* hojas(x, `${ruta}${ruta ? '.' : ''}${k}`); }
  else yield [ruta, v, 'valor'];
}
const comparaVersion = (a, b) => {
  const pa = String(a).split('.').map(Number), pb = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
  return 0;
};

/* validarPaquete(P, {completo}) → { errores: [], avisos: [] }
   Sin «completo» se valida un paquete tal cual (puede faltarle todo lo que hereda); con «completo», el resultado de la
   fusión, que debe tener todo lo que necesita el motor. */
export function validarPaquete(P, { completo = false } = {}) {
  const errores = [], avisos = [];
  const err = m => errores.push(m), aviso = m => avisos.push(m);
  if (!esObj(P)) return { errores: ['paquete.json no es un objeto'], avisos };

  for (const [ruta, v, que] of hojas(P)) if (typeof v === 'string' && HUECO.test(v))
    err(`${ruta}: ${que === 'clave' ? 'clave' : 'valor'} sin rellenar (${JSON.stringify(v)})`);
  if (errores.length) return { errores, avisos };   // una plantilla sin rellenar: no merece la pena seguir

  if (P.formato !== FORMATO) err(`formato: debe ser "${FORMATO}"`);
  if (P.version !== VERSION_FORMATO) err(`version: este juego lee la versión ${VERSION_FORMATO} del formato`);
  if (typeof P.id !== 'string' || !ID_PAQUETE.test(P.id)) err('id: minúsculas, números y guiones (máx. 64)');
  for (const k of ['nombre', 'autor', 'descripcion']) if (P[k] !== undefined && typeof P[k] !== 'string') err(`${k}: debe ser texto`);
  if (P.motorMinimo !== undefined) {
    if (!/^\d+(\.\d+)*$/.test(P.motorMinimo)) err('motorMinimo: versión con números y puntos ("1.0")');
    else if (comparaVersion(P.motorMinimo, VERSION_MOTOR) > 0) err(`motorMinimo: pide el motor ${P.motorMinimo} y este es el ${VERSION_MOTOR}`);
  }
  if (P.hereda !== undefined && (typeof P.hereda !== 'string' || !ID_PAQUETE.test(P.hereda) || P.hereda === P.id))
    err('hereda: id de otro paquete');

  const textos = (o, nombre) => { if (o !== undefined && !esObj(o)) err(`${nombre}: debe ser un objeto`); else for (const [k, v] of Object.entries(o || {})) if (typeof v !== 'string') err(`${nombre}.${k}: debe ser texto`); };
  textos(P.identidad, 'identidad');
  if (P.identidad?.idioma !== undefined && !/^[a-z]{2}(-[A-Z]{2})?$/.test(P.identidad.idioma)) err('identidad.idioma: código de idioma ("es")');
  if (P.tema !== undefined) {
    if (!esObj(P.tema)) err('tema: debe ser un objeto');
    else {
      if (P.tema.fuentes !== undefined && !Array.isArray(P.tema.fuentes)) err('tema.fuentes: debe ser una lista');
      if (P.tema.fondo !== undefined) textos(P.tema.fondo, 'tema.fondo');
      if (P.tema.fondo?.colorDegradado && !/^#[0-9a-f]{6}$/i.test(P.tema.fondo.colorDegradado)) err('tema.fondo.colorDegradado: color #rrggbb');
    }
  }
  textos(P.textos, 'textos');

  const num = (v, nombre, { min = 0, max = Infinity, entero = false } = {}) => {
    if (v === undefined) return;
    if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max || (entero && !Number.isInteger(v)))
      err(`${nombre}: número${entero ? ' entero' : ''} entre ${min} y ${max}`);
  };
  const color = (v, nombre) => { if (v !== undefined && !(typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v))) err(`${nombre}: color #rrggbb`); };
  const texto = (v, nombre) => { if (v !== undefined && typeof v !== 'string') err(`${nombre}: debe ser texto`); };
  const bool = (v, nombre) => { if (v !== undefined && typeof v !== 'boolean') err(`${nombre}: debe ser true o false`); };

  if (P.reglas !== undefined) {
    if (!esObj(P.reglas)) err('reglas: debe ser un objeto');
    else for (const [k, v] of Object.entries(P.reglas)) {
      const tipo = REGLAS[k];
      if (!tipo) aviso(`reglas.${k}: el motor no la conoce (se ignora)`);
      else if (tipo === 'n') num(v, `reglas.${k}`, { max: 10000 });
      else if (tipo === 'b') bool(v, `reglas.${k}`);
      else if (!tipo.includes(v)) err(`reglas.${k}: uno de ${tipo.join(', ')}`);
    }
  }
  const pesos = (o, nombre) => { if (o === undefined) return; if (!esObj(o)) return err(`${nombre}: debe ser un objeto`); for (const [k, v] of Object.entries(o)) num(v, `${nombre}.${k}`, { max: 1000 }); };
  pesos(P.mejorasAleatorias, 'mejorasAleatorias');

  const J = P.jugador;
  if (J !== undefined) {
    if (!esObj(J)) err('jugador: debe ser un objeto');
    else {
      color(J.color, 'jugador.color'); texto(J.traje, 'jugador.traje');
      if (J.estiloCara !== undefined && !ESTILOS_CARA.includes(J.estiloCara)) err(`jugador.estiloCara: uno de ${ESTILOS_CARA.join(', ')}`);
      if (J.trajes !== undefined) lista(J.trajes, 'jugador.trajes', (t, n) => {
        texto(t.nombre, `${n}.nombre`); texto(t.icono, `${n}.icono`); texto(t.pieza, `${n}.pieza`); texto(t.emblema, `${n}.emblema`);
        bool(t.seleccionable, `${n}.seleccionable`); bool(t.quitar, `${n}.quitar`);
        if (t.quitar === true && t.id === TRAJE_BASICO) err(`${n}: el traje básico («${TRAJE_BASICO}») no se puede quitar`);
      });
    }
  }
  function lista(L, nombre, cada) {
    if (!Array.isArray(L)) return err(`${nombre}: debe ser una lista`);
    const ids = new Set();
    L.forEach((x, i) => {
      const n = `${nombre}[${i}]`;
      if (!esObj(x) || typeof x.id !== 'string' || !ID_TIPO.test(x.id)) return err(`${n}: necesita un id (letras, números, _ y -)`);
      if (ids.has(x.id)) err(`${n}: id repetido "${x.id}"`);
      ids.add(x.id); cada(x, n);
    });
  }

  const tipos = (o, nombre, cada) => {
    if (o === undefined) return;
    if (!esObj(o)) return err(`${nombre}: debe ser un objeto`);
    for (const [k, x] of Object.entries(o)) {
      if (!ID_TIPO.test(k)) err(`${nombre}.${k}: id no válido (letras, números, _ y -)`);
      else if (!esObj(x)) err(`${nombre}.${k}: debe ser un objeto`);
      else { texto(x.nombre, `${nombre}.${k}.nombre`); texto(x.desc, `${nombre}.${k}.desc`); texto(x.icono, `${nombre}.${k}.icono`); color(x.color, `${nombre}.${k}.color`); bool(x.incluir, `${nombre}.${k}.incluir`); cada(x, `${nombre}.${k}`); }
    }
  };
  tipos(P.enemigos, 'enemigos', (e, n) => {
    if (e.comportamiento !== undefined && !COMPORTAMIENTOS.includes(e.comportamiento)) err(`${n}.comportamiento: uno de ${COMPORTAMIENTOS.join(', ')}`);
    if (e.estiloCara !== undefined && !ESTILOS_CARA.includes(e.estiloCara)) err(`${n}.estiloCara: uno de ${ESTILOS_CARA.join(', ')}`);
    texto(e.accesorio, `${n}.accesorio`);
    num(e.velocidad, `${n}.velocidad`, { min: 0.5, max: 8 });
    num(e.vida, `${n}.vida`, { min: 1, max: 50, entero: true });
    num(e.puntos, `${n}.puntos`, { max: 100000, entero: true });
    if (e.ajustes !== undefined) {
      if (!esObj(e.ajustes)) return err(`${n}.ajustes: debe ser un objeto`);
      for (const [k, v] of Object.entries(e.ajustes)) {
        if (k === 'mejorasDeFogueo') pesos(v, `${n}.ajustes.mejorasDeFogueo`);
        else if (!AJUSTES_JEFE.includes(k)) aviso(`${n}.ajustes.${k}: el motor no lo conoce (se ignora)`);
        else num(v, `${n}.ajustes.${k}`, { max: k === 'probabilidadFogueo' ? 1 : 1000 });
      }
    }
  });
  tipos(P.objetos, 'objetos', (o, n) => {
    if (o.efecto !== undefined && !EFECTOS.includes(o.efecto)) err(`${n}.efecto: uno de ${EFECTOS.join(', ')}`);
    num(o.puntos, `${n}.puntos`, { max: 100000, entero: true });
    num(o.segundos, `${n}.segundos`, { max: 3600 });
    bool(o.quema, `${n}.quema`); bool(o.especial, `${n}.especial`); texto(o.aviso, `${n}.aviso`);
  });

  if (P.modelos !== undefined) {
    if (!esObj(P.modelos)) err('modelos: debe ser un objeto');
    else for (const [k, m] of Object.entries(P.modelos)) {
      if (!MODELOS.includes(k)) aviso(`modelos.${k}: el motor no lo usa (los muros van en «muros»)`);
      if (typeof m === 'string') continue;
      if (!esObj(m)) { err(`modelos.${k}: una ruta o { codigo, glb, usarGlb }`); continue; }
      for (const c of Object.keys(m)) if (!['codigo', 'glb', 'usarGlb'].includes(c)) aviso(`modelos.${k}.${c}: no se conoce (se ignora)`);
      bool(m.usarGlb, `modelos.${k}.usarGlb`);
    }
  }
  if (P.muros !== undefined) lista(P.muros, 'muros', (m, n) => { texto(m.nombre, `${n}.nombre`); bool(m.usarGlb, `${n}.usarGlb`); });
  texto(P.muroPorDefecto, 'muroPorDefecto');
  if (P.suelo !== undefined) {
    if (!esObj(P.suelo)) err('suelo: debe ser un objeto');
    else {
      color(P.suelo.base, 'suelo.base');
      if (P.suelo.colores !== undefined) {
        if (!Array.isArray(P.suelo.colores) || P.suelo.colores.length !== 2) err('suelo.colores: dos colores (las casillas alternas)');
        else P.suelo.colores.forEach((c, i) => color(c, `suelo.colores[${i}]`));
      }
    }
  }
  if (P.explosion !== undefined) {
    if (!esObj(P.explosion)) err('explosion: debe ser un objeto');
    else {
      const E = P.explosion, conocida = (v, n) => { if (!EXPLOSIONES.includes(v)) err(`${n}: no es una explosión del motor (${EXPLOSIONES.join(', ')})`); };
      if (E.porDefecto !== undefined) conocida(E.porDefecto, 'explosion.porDefecto');
      if (E.opciones !== undefined) {
        if (!Array.isArray(E.opciones)) err('explosion.opciones: debe ser una lista');
        else E.opciones.forEach((v, i) => conocida(v, `explosion.opciones[${i}]`));
      }
      for (const c of Object.keys(E)) if (!['porDefecto', 'opciones'].includes(c)) aviso(`explosion.${c}: no se conoce (se ignora)`);
    }
  }
  if (P.fondos !== undefined) lista(P.fondos, 'fondos', (f, n) => { texto(f.nombre, `${n}.nombre`); bool(f.usar, `${n}.usar`); });
  if (P.iconos !== undefined && !esObj(P.iconos)) err('iconos: debe ser un objeto');
  if (P.sonidos !== undefined) {
    if (!esObj(P.sonidos)) err('sonidos: debe ser un objeto');
    else for (const k of Object.keys(P.sonidos)) if (!SONIDOS.includes(k)) aviso(`sonidos.${k}: el motor no tiene ese evento (se ignora)`);
  }
  if (P.niveles !== undefined && !Array.isArray(P.niveles)) err('niveles: debe ser una lista de carpetas');

  recorrerRutas(P, (v, _, nombre, tipo) => {
    if (tipo === 'fuente' && /^https:\/\//.test(v)) return;
    if (!rutaSegura(v)) return err(`${nombre}: ruta no válida "${v}" (relativa, sin «..» y sin código)`);
    if (EXT[tipo] && !EXT[tipo].test(v)) err(`${nombre}: "${v}" no es un archivo de ${tipo}`);
  });

  if (completo && !errores.length) validarCompleto(P, err, aviso);
  return { errores, avisos };
}

function validarCompleto(P, err, aviso) {
  for (const k of Object.keys(REGLAS)) if (P.reglas?.[k] === undefined) err(`reglas.${k}: falta`);
  const E = Object.entries(P.enemigos || {}), O = Object.entries(P.objetos || {});
  if (!E.length) err('enemigos: hace falta al menos uno');
  for (const [k, e] of E) for (const c of ['comportamiento', 'nombre', 'icono', 'color', 'velocidad', 'vida', 'puntos'])
    if (e[c] === undefined) err(`enemigos.${k}.${c}: falta`);
  for (const [k, o] of O) for (const c of ['efecto', 'nombre', 'icono', 'color', 'puntos'])
    if (o[c] === undefined) err(`objetos.${k}.${c}: falta`);
  if (O.filter(([, o]) => o.efecto === 'llave' && !o.especial).length !== 1) err('objetos: tiene que haber un objeto (y solo uno) con efecto «llave»');
  for (const [k, o] of O) if (o.efecto === 'tiempo' && !(o.segundos > 0)) err(`objetos.${k}.segundos: falta (efecto «tiempo»)`);
  const jefes = E.filter(([, e]) => e.comportamiento === 'jefe');
  if (jefes.length > 1) err('enemigos: solo puede haber un jefe');
  for (const [k, e] of jefes) for (const c of AJUSTES_JEFE) if (e.ajustes?.[c] === undefined) err(`enemigos.${k}.ajustes.${c}: falta`);
  const normales = new Set(O.filter(([, o]) => !o.especial).map(([k]) => k));
  for (const k of Object.keys(P.mejorasAleatorias || {})) if (!normales.has(k)) err(`mejorasAleatorias.${k}: no es un objeto del paquete`);
  for (const [k, e] of jefes) for (const t of Object.keys(e.ajustes?.mejorasDeFogueo || {})) if (!normales.has(t)) err(`enemigos.${k}.ajustes.mejorasDeFogueo.${t}: no es un objeto del paquete`);
  if (!P.jugador?.color) err('jugador.color: falta');
  const trajes = (P.jugador?.trajes || []).map(t => t.id);
  if (!trajes.length) err('jugador.trajes: hace falta al menos uno');
  else if (!trajes.includes(P.jugador.traje)) err(`jugador.traje: "${P.jugador.traje}" no está en jugador.trajes`);
  const muros = (P.muros || []).map(m => m.id);
  if (P.muroPorDefecto && !muros.includes(P.muroPorDefecto)) err(`muroPorDefecto: "${P.muroPorDefecto}" no está en muros`);
  const fondos = (P.fondos || []).map(f => f.id);
  if (P.tema?.fondo?.inicial && !fondos.includes(P.tema.fondo.inicial)) err(`tema.fondo.inicial: "${P.tema.fondo.inicial}" no está en fondos`);
  if (!P.identidad?.nombreJuego) err('identidad.nombreJuego: falta');
  if (!P.niveles?.length) aviso('niveles: el paquete no trae niveles');
}

/* ---------- Fusión: base ← paquete (← nivel ← usuario) ----------
   Los objetos se mezclan campo a campo; las listas de objetos con id (trajes, muros, fondos), por id; el resto de
   listas y los valores sueltos se sustituyen. null o undefined no borran nada. */
function mezclar(a, b) {
  if (b === undefined || b === null) return clonar(a);
  if (Array.isArray(b)) {
    const conId = L => Array.isArray(L) && L.every(x => esObj(x) && typeof x.id === 'string');
    if (conId(a) && conId(b) && b.length) {
      const r = clonar(a);
      for (const x of b) { const i = r.findIndex(y => y.id === x.id); if (i < 0) r.push(clonar(x)); else r[i] = mezclar(r[i], x); }
      return r;
    }
    return clonar(b);
  }
  if (esObj(b)) {
    const r = esObj(a) ? clonar(a) : {};
    for (const [k, v] of Object.entries(b)) r[k] = mezclar(r[k], v);
    return r;
  }
  return b;
}
/* Explosiones que ofrece un paquete: la de por defecto primero y luego las demás opciones, sin repetir ni
   desconocidas. Sin nada, las llamas de siempre. */
export function explosionesDe(P) {
  const E = P?.explosion || {}, r = [];
  for (const v of [E.porDefecto, ...(Array.isArray(E.opciones) ? E.opciones : [])]) if (EXPLOSIONES.includes(v) && !r.includes(v)) r.push(v);
  return r.length ? r : ['llamas'];
}
export const fusionar = (...capas) => capas.reduce((acc, c) => mezclar(acc, c), {});

/* Un modelo puede ser una ruta (.glb o .json) o { codigo: .json, glb: .glb, usarGlb }: cada capa se pasa a la forma
   larga antes de fusionar, así un paquete puede poner un .glb y conservar el modelo con código que hereda */
export function normalizarCapa(datos) {
  if (!esObj(datos?.modelos)) return datos;
  const c = clonar(datos);
  for (const [k, m] of Object.entries(c.modelos)) if (typeof m === 'string') c.modelos[k] = /\.json$/i.test(m) ? { codigo: m } : { glb: m };
  return c;
}

/* Quita del paquete ya fusionado lo que dice que no se use: trajes con «quitar», enemigos y objetos con «incluir»: false
   y fondos con «usar»: false (y las mejoras al azar o de fogueo de los objetos quitados). Devuelve P, cambiado. */
export function filtrarPaquete(P) {
  if (Array.isArray(P.jugador?.trajes)) P.jugador.trajes = P.jugador.trajes.filter(t => t?.quitar !== true);
  const fuera = new Set();
  for (const clave of ['enemigos', 'objetos']) if (esObj(P[clave])) for (const [k, x] of Object.entries(P[clave]))
    if (x?.incluir === false) { delete P[clave][k]; if (clave === 'objetos') fuera.add(k); }
  const sinQuitados = o => { if (esObj(o)) for (const k of Object.keys(o)) if (fuera.has(k)) delete o[k]; };
  sinQuitados(P.mejorasAleatorias);
  for (const e of Object.values(P.enemigos || {})) sinQuitados(e?.ajustes?.mejorasDeFogueo);
  if (Array.isArray(P.fondos)) P.fondos = P.fondos.filter(f => f?.usar !== false);
  return P;
}

/* El modelo que se usa: el .glb si lo hay y no está desactivado; si no, el hecho con código (.json) → { tipo, ruta } */
export function modeloEnUso(m) {
  if (typeof m === 'string') return { tipo: /\.json$/i.test(m) ? 'codigo' : 'glb', ruta: m };
  if (!esObj(m)) return null;
  if (m.glb && m.usarGlb !== false) return { tipo: 'glb', ruta: m.glb };
  if (m.codigo) return { tipo: 'codigo', ruta: m.codigo };
  return null;
}

/* ---------- Carga ----------
   leerJSON(ruta) lee un JSON por su ruta desde la raíz del sitio (fetch o disco). El índice paquetes/index.json dice
   dónde está cada paquete: [{ id, ruta }]. Devuelve el paquete fusionado y de solo lectura, con:
     capas: ids de la cadena de herencia (base primero) · css: hojas de estilo de cada capa, en orden
     textosCargados: los textos del idioma del paquete, fusionados · nivelesCargados: [{ id, nombre, niveles: [nivel] }]
     avisos: lo que no impide jugar
   Con filtrar (por defecto) se quita lo que el paquete dice que no se use (ver filtrarPaquete); PakEd lo pide sin
   filtrar para enseñar lo heredado tal cual. */
export async function cargarPaquete(id, leerJSON, { indice, maxCapas = 8, resolverRuta, filtrar = true } = {}) {
  indice ??= await leerJSON('paquetes/index.json');
  if (!Array.isArray(indice)) throw new ErrorPaquete('paquetes/index.json debe ser una lista');
  const raizDe = pid => {
    const e = indice.find(x => x?.id === pid);
    if (!e) throw new ErrorPaquete(`No hay ningún paquete «${pid}» en paquetes/index.json`);
    if (e.datos) return { raiz: e.ruta || '', datos: e.datos };      // paquete ya leído (importado)
    if (!rutaSegura(e.ruta)) throw new ErrorPaquete(`Ruta no válida para el paquete «${pid}»`);
    return { raiz: e.ruta };
  };
  const capas = [], avisos = [], vistos = [];
  for (let actual = id; actual;) {
    if (vistos.includes(actual)) throw new ErrorPaquete(`Herencia circular: ${[...vistos, actual].join(' → ')}`);
    if (vistos.length >= maxCapas) throw new ErrorPaquete(`Demasiados paquetes heredados (${vistos.join(' → ')})`);
    vistos.push(actual);
    const { raiz, datos: dado } = raizDe(actual);
    const datos = dado ?? await leerJSON(`${raiz}/paquete.json`);
    const v = validarPaquete(datos);
    if (v.errores.length) throw new ErrorPaquete(`El paquete «${actual}» no es válido`, v.errores);
    if (datos.id !== actual) throw new ErrorPaquete(`El paquete de la carpeta «${actual}» dice llamarse «${datos.id}»`);
    avisos.push(...v.avisos.map(a => `${actual}: ${a}`));
    capas.unshift({ id: actual, raiz, datos });
    actual = datos.hereda ?? (actual === 'base' ? null : 'base');
  }
  const P = fusionar(...capas.map(c => conRutas(normalizarCapa(c.datos), c.raiz)));
  P.id = id; delete P.hereda;
  if (filtrar) filtrarPaquete(P);
  P.capas = capas.map(c => c.id);
  P.css = capas.filter(c => c.datos.tema?.css).map(c => unir(c.raiz, c.datos.tema.css));
  const idioma = P.identidad?.idioma || 'es';
  P.textosCargados = fusionar(...await Promise.all(capas.map(c => {
    const r = c.datos.textos?.[idioma];
    return r ? leerJSON(unir(c.raiz, r)) : {};
  })));
  for (const [ruta, v] of hojas(P.textosCargados)) if (typeof v === 'string' && HUECO.test(v) && !/\{\w+\}/.test(v.replace(HUECO, '')) && /^\[.*\]$/.test(v))
    throw new ErrorPaquete(`Textos del paquete «${id}» sin rellenar`, [`${ruta}: ${JSON.stringify(v)}`]);
  P.nivelesCargados = [];
  for (const carpeta of P.niveles || []) {
    const g = await leerJSON(`${carpeta}/grupo.json`);
    if (g?.tipo !== 'paquete-niveles' || !Array.isArray(g.niveles)) throw new ErrorPaquete(`${carpeta}/grupo.json no es un paquete de niveles`);
    const niveles = [];
    for (const n of g.niveles) {
      const sub = String(n.carpeta || '').replace(/\/+$/, '');
      if (!rutaSegura(sub)) throw new ErrorPaquete(`${carpeta}/grupo.json: carpeta no válida "${n.carpeta}"`);
      niveles.push(await leerJSON(`${carpeta}/${sub}/level.json`));
    }
    P.nivelesCargados.push({ id: g.id || carpeta.split('/').pop(), nombre: g.nombre || '', niveles });
  }
  const v = validarPaquete(P, { completo: true });
  if (v.errores.length) throw new ErrorPaquete(`El paquete «${id}» está incompleto`, v.errores);
  P.avisos = [...avisos, ...v.avisos];
  /* resolverRuta(ruta, tipo) → URL con la que se pide el archivo (p. ej. blob: para los paquetes importados) */
  if (resolverRuta) {
    const pendientes = [];
    recorrerRutas(P, (ruta, poner, _, tipo) => { if (tipo !== 'carpeta') pendientes.push((async () => poner(await resolverRuta(ruta, tipo)))()); });
    P.css.forEach((ruta, i) => pendientes.push((async () => { P.css[i] = await resolverRuta(ruta, 'css'); })()));
    await Promise.all(pendientes);
  }
  return congelar(P);
}

export function congelar(o) {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); for (const v of Object.values(o)) congelar(v); }
  return o;
}

/* ---------- Del formato del paquete (claves en español) a los catálogos del motor ---------- */
export function catalogosDe(P) {
  const objetos = Object.entries(P.objetos || {}).map(([k, o]) => [k, {
    name: o.nombre, icon: o.icono, color: o.color, points: o.puntos, burns: !!o.quema, desc: o.desc || '',
    efecto: o.efecto, ...(o.aviso ? { aviso: o.aviso } : {}), ...(o.segundos ? { seconds: o.segundos } : {}),
  }, !!o.especial]);
  const enemigos = Object.fromEntries(Object.entries(P.enemigos || {}).map(([k, e]) => [k, {
    name: e.nombre, icon: e.icono, desc: e.desc || '', color: e.color, speed: e.velocidad, hp: e.vida, points: e.puntos,
    comportamiento: e.comportamiento, accesorio: e.accesorio || '', faceStyle: e.estiloCara,
    ...(e.comportamiento === 'jefe' ? { size: 2 } : {}),
  }]));
  const jefe = Object.values(P.enemigos || {}).find(e => e.comportamiento === 'jefe')?.ajustes || {};
  const trajes = P.jugador?.trajes || [];
  const elegibles = trajes.filter(t => t.seleccionable !== false || t.id === P.jugador?.traje);
  return {
    DEFAULT_RULES: { ...P.reglas },
    ITEM_TYPES: Object.fromEntries(objetos.filter(o => !o[2]).map(o => [o[0], o[1]])),
    SPECIAL_ITEMS: Object.fromEntries(objetos.filter(o => o[2]).map(o => [o[0], o[1]])),
    ENEMY_TYPES: enemigos,
    UPGRADES: { ...P.mejorasAleatorias },
    BOSS: {
      waveWait: jefe.esperaEntreOleadas, afterWave: jefe.quietoTrasOleada, reach: jefe.alcance, bombs: jefe.bombasPorOleada,
      dudChance: jefe.probabilidadFogueo, dudItems: { ...jefe.mejorasDeFogueo }, hourglassTime: jefe.tiempoParaReloj,
    },
    PLAYER_COLOR: P.jugador?.color,
    PLAYER_FACE_STYLE: P.jugador?.estiloCara || 'card',
    COSTUMES: Object.fromEntries(elegibles.map(t => [t.id, t.nombre])),     // los que se pueden elegir
    COSTUME_ICON: Object.fromEntries(trajes.map(t => [t.id, t.icono])),
    COSTUME_PIECE: Object.fromEntries(trajes.map(t => [t.id, { pieza: t.pieza || t.id, emblema: t.emblema || '' }])),
    DEFAULT_COSTUME: P.jugador?.traje,
    GOAL_TEXT: Object.fromEntries(OBJETIVOS.map(k => [k, P.textosCargados?.objetivos?.[k] || k])),
  };
}
