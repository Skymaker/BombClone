/* Modelos hechos con código: un .json con las instrucciones para montar un modelo con formas sencillas (cajas, esferas,
   cilindros…). Es la alternativa a un .glb: el paquete base trae así los suyos (personaje, bomba, llama, bloque, objeto,
   llave y salida) y cualquier paquete puede copiarlos y cambiarlos.
   Módulo puro: solo el formato y su comprobación. El que lo monta con Three.js es js/web/modelo-codigo.js.

   {
     "formato": "modelo-codigo", "version": 1, "nombre": "bomba",
     "materiales": { "<nombre>": { color, rugosidad, metal, emisivo, brillo, opacidad, plano, dobleCara, sinLuz,
                                    coloresVertice, textura, motor } },
     "piezas": [ { nombre, forma, medidas: {…}, material, pos: [x,y,z], rot: [x,y,z] (grados), escala: n | [x,y,z],
                   moverForma: [x,y,z], girarForma: [x,y,z] (grados), degradado: { eje, colores: [[valor, "#rrggbb"]…] },
                   hijos: [ …piezas ] } ],
     "variantes": [ { "<material>": "#rrggbb", … }, … ]   (opcional)
   }
   textura: "cajon" o un dibujo del motor { dibujo: "cuadros" | "rayas" | "lunares" | "copos" | "ladrillos",
   colores: ["#rrggbb", …] (de 2 a 4: el primero es el fondo), repetir: n | [x, y], diagonal: true|false (solo rayas) }.
   El color del material tiñe la textura.
   variantes: combinaciones de colores para los materiales nombrados; el juego elige una al azar en cada copia del
   modelo (los bloques rompibles: un regalo de cada color).
   1 unidad = 1 casilla; el suelo está en y = 0. El juego busca por nombre las piezas y los materiales que anima o
   cambia (ver docs/MODELOS.md): conviene conservarlos al editar. */

export const FORMATO_MODELO = 'modelo-codigo';
export const VERSION_MODELO = 1;
/* Formas y sus medidas (con el valor que toman si faltan). Los ángulos, en grados */
export const FORMAS = {
  grupo: {},
  caja: { ancho: 1, alto: 1, fondo: 1 },
  cajaRedondeada: { ancho: 1, alto: 1, fondo: 1, segmentos: 2, radio: 0.1 },
  esfera: { radio: 0.5, lados: 32, franjas: 16, phiInicio: 0, phiArco: 360, thetaInicio: 0, thetaArco: 180 },
  icosaedro: { radio: 0.5, detalle: 0 },
  cilindro: { radioArriba: 0.5, radioAbajo: 0.5, alto: 1, lados: 32, franjas: 1, abierto: false },
  cono: { radio: 0.5, alto: 1, lados: 32 },
  capsula: { radio: 0.5, largo: 1, segmentosTapa: 4, lados: 8 },
  toro: { radio: 0.5, tubo: 0.2, lados: 12, segmentos: 48, arco: 360 },
  circulo: { radio: 0.5, lados: 32 },
  plano: { ancho: 1, alto: 1, segAncho: 1, segAlto: 1 },
  torno: { perfil: [[0, 0], [0.5, 0.5], [0, 1]], lados: 12 },
};
export const NOMBRE_FORMA = {
  grupo: 'Grupo (sin forma)', caja: 'Caja', cajaRedondeada: 'Caja redondeada', esfera: 'Esfera', icosaedro: 'Icosaedro',
  cilindro: 'Cilindro', cono: 'Cono', capsula: 'Cápsula', toro: 'Toro (anillo)', circulo: 'Círculo', plano: 'Plano', torno: 'Torno (perfil)',
};
export const CAMPOS_MATERIAL = ['color', 'rugosidad', 'metal', 'emisivo', 'brillo', 'opacidad', 'plano', 'dobleCara', 'sinLuz', 'coloresVertice', 'textura', 'motor'];
/* Lo que pone el motor: texturas dibujadas por código y materiales que dependen del paquete (el emblema de un traje) */
export const TEXTURAS_MOTOR = ['cajon'];
export const DIBUJOS = ['cuadros', 'rayas', 'lunares', 'copos', 'ladrillos'];
export const MAX_VARIANTES = 32;
export const MATERIALES_MOTOR = /^emblema:[a-z][a-zA-Z0-9_-]{0,31}$/;
const MAX_PIEZAS = 400, MAX_PROFUNDIDAD = 10;

const esObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const esNum = v => typeof v === 'number' && Number.isFinite(v);
const esColor = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);

/* validarModelo(M) → { errores: [], avisos: [] } */
export function validarModelo(M) {
  const errores = [], avisos = [];
  const err = m => errores.push(m);
  if (!esObj(M)) return { errores: ['el modelo no es un objeto JSON'], avisos };
  if (M.formato !== FORMATO_MODELO) err(`formato: debe ser "${FORMATO_MODELO}"`);
  if (M.version !== VERSION_MODELO) err(`version: este juego lee la versión ${VERSION_MODELO}`);
  if (M.nombre !== undefined && typeof M.nombre !== 'string') err('nombre: debe ser texto');
  const mats = esObj(M.materiales) ? M.materiales : (M.materiales === undefined ? {} : (err('materiales: debe ser un objeto'), {}));
  for (const [k, m] of Object.entries(mats)) {
    const n = `materiales.${k}`;
    if (!esObj(m)) { err(`${n}: debe ser un objeto`); continue; }
    for (const c of Object.keys(m)) if (!CAMPOS_MATERIAL.includes(c)) avisos.push(`${n}.${c}: no se conoce (se ignora)`);
    for (const c of ['color', 'emisivo']) if (m[c] !== undefined && !esColor(m[c])) err(`${n}.${c}: color #rrggbb`);
    for (const c of ['rugosidad', 'metal', 'opacidad']) if (m[c] !== undefined && !(esNum(m[c]) && m[c] >= 0 && m[c] <= 1)) err(`${n}.${c}: número entre 0 y 1`);
    if (m.brillo !== undefined && !(esNum(m.brillo) && m.brillo >= 0 && m.brillo <= 20)) err(`${n}.brillo: número entre 0 y 20`);
    for (const c of ['plano', 'dobleCara', 'sinLuz', 'coloresVertice']) if (m[c] !== undefined && typeof m[c] !== 'boolean') err(`${n}.${c}: true o false`);
    if (esObj(m.textura)) {
      const t = m.textura, rep = t.repetir;
      if (!DIBUJOS.includes(t.dibujo)) err(`${n}.textura.dibujo: uno de ${DIBUJOS.join(', ')}`);
      if (!(Array.isArray(t.colores) && t.colores.length >= 2 && t.colores.length <= 4 && t.colores.every(esColor))) err(`${n}.textura.colores: de 2 a 4 colores #rrggbb`);
      const repOk = v => esNum(v) && v >= 0.1 && v <= 64;
      if (rep !== undefined && !(repOk(rep) || (Array.isArray(rep) && rep.length === 2 && rep.every(repOk)))) err(`${n}.textura.repetir: número o [x, y] entre 0,1 y 64`);
      if (t.diagonal !== undefined && typeof t.diagonal !== 'boolean') err(`${n}.textura.diagonal: true o false`);
    } else if (m.textura !== undefined && !TEXTURAS_MOTOR.includes(m.textura)) err(`${n}.textura: una de ${TEXTURAS_MOTOR.join(', ')} o { dibujo, colores }`);
    if (m.motor !== undefined && !(typeof m.motor === 'string' && MATERIALES_MOTOR.test(m.motor))) err(`${n}.motor: "emblema:<pieza del traje>"`);
  }
  let cuenta = 0;
  const vec = (v, n) => { if (v !== undefined && !(Array.isArray(v) && v.length === 3 && v.every(esNum))) err(`${n}: lista de 3 números`); };
  const pieza = (p, n, nivel) => {
    if (++cuenta > MAX_PIEZAS) { if (cuenta === MAX_PIEZAS + 1) err(`piezas: como mucho ${MAX_PIEZAS}`); return; }
    if (!esObj(p)) return err(`${n}: debe ser un objeto`);
    if (p.nombre !== undefined && typeof p.nombre !== 'string') err(`${n}.nombre: debe ser texto`);
    const forma = p.forma ?? 'grupo';
    if (!FORMAS[forma]) return err(`${n}.forma: una de ${Object.keys(FORMAS).join(', ')}`);
    if (forma !== 'grupo') {
      if (typeof p.material !== 'string' || !mats[p.material]) err(`${n}.material: el nombre de uno de «materiales»`);
      if (p.medidas !== undefined && !esObj(p.medidas)) err(`${n}.medidas: debe ser un objeto`);
      for (const [k, v] of Object.entries(esObj(p.medidas) ? p.medidas : {})) {
        const def = FORMAS[forma][k];
        if (def === undefined) avisos.push(`${n}.medidas.${k}: la forma ${forma} no lo usa (se ignora)`);
        else if (k === 'perfil') { if (!(Array.isArray(v) && v.length >= 2 && v.length <= 200 && v.every(q => Array.isArray(q) && q.length === 2 && q.every(esNum) && q[0] >= 0))) err(`${n}.medidas.perfil: lista de [radio ≥ 0, altura] (de 2 a 200)`); }
        else if (typeof def === 'boolean') { if (typeof v !== 'boolean') err(`${n}.medidas.${k}: true o false`); }
        else if (!esNum(v) || v < 0 || v > 1000 || (/lados|franjas|segmentos|seg[A-Z]|detalle/.test(k) && !Number.isInteger(v))) err(`${n}.medidas.${k}: número ≥ 0${/lados|franjas|segmentos|seg[A-Z]|detalle/.test(k) ? ' entero' : ''}`);
        else if (/lados|segmentos$|segAncho|segAlto|franjas/.test(k) && v > 128) err(`${n}.medidas.${k}: como mucho 128`);
        else if (k === 'detalle' && v > 5) err(`${n}.medidas.detalle: como mucho 5`);
      }
      if (p.degradado !== undefined) {
        const d = p.degradado;
        if (!esObj(d) || !['x', 'y', 'z'].includes(d.eje ?? 'y') || !Array.isArray(d.colores) || d.colores.length < 2
          || !d.colores.every(c => Array.isArray(c) && c.length === 2 && esNum(c[0]) && esColor(c[1])))
          err(`${n}.degradado: { eje: "y", colores: [[valor, "#rrggbb"], …] } con 2 o más colores`);
      }
    }
    vec(p.pos, `${n}.pos`); vec(p.rot, `${n}.rot`); vec(p.moverForma, `${n}.moverForma`); vec(p.girarForma, `${n}.girarForma`);
    if (p.escala !== undefined && !(esNum(p.escala) || (Array.isArray(p.escala) && p.escala.length === 3 && p.escala.every(esNum)))) err(`${n}.escala: número o lista de 3 números`);
    if (p.hijos !== undefined) {
      if (!Array.isArray(p.hijos)) return err(`${n}.hijos: debe ser una lista`);
      if (nivel >= MAX_PROFUNDIDAD) return err(`${n}.hijos: demasiados niveles de piezas dentro de piezas`);
      p.hijos.forEach((h, i) => pieza(h, `${n}.hijos[${i}]`, nivel + 1));
    }
  };
  if (M.variantes !== undefined) {
    if (!Array.isArray(M.variantes) || !M.variantes.length || M.variantes.length > MAX_VARIANTES) err(`variantes: lista de 1 a ${MAX_VARIANTES} combinaciones`);
    else M.variantes.forEach((v, i) => {
      if (!esObj(v) || !Object.keys(v).length) return err(`variantes[${i}]: { "<material>": "#rrggbb", … }`);
      for (const [k, c] of Object.entries(v)) {
        if (!mats[k]) err(`variantes[${i}].${k}: no es uno de «materiales»`);
        else if (!esColor(c)) err(`variantes[${i}].${k}: color #rrggbb`);
      }
    });
  }
  if (!Array.isArray(M.piezas)) err('piezas: debe ser una lista');
  else M.piezas.forEach((p, i) => pieza(p, `piezas[${i}]`, 1));
  return { errores, avisos };
}

/* Recorre las piezas: fn(pieza, camino) con camino = índices desde la raíz */
export function recorrerPiezas(M, fn) {
  const ir = (L, camino) => (Array.isArray(L) ? L : []).forEach((p, i) => { fn(p, [...camino, i]); ir(p?.hijos, [...camino, i]); });
  ir(M?.piezas, []);
}
