/* Monta con Three.js un modelo hecho con código (el formato está en js/core/modelo-codigo.js). Lo usan el juego y la
   vista previa de PakEd. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { FORMAS, validarModelo } from '../core/modelo-codigo.js';

const RAD = Math.PI / 180;

function lienzo(w, h, dibujar) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  dibujar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
/* Texturas que dibuja el motor (materiales con «textura») */
let cajon = null;
export const TEXTURAS = {
  // Cajón de madera del bloque rompible
  cajon: () => cajon ??= lienzo(128, 128, (x, w, h) => {
    x.fillStyle = '#f4a259'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#e07b39';
    for (let i = 0; i < 4; i++) x.fillRect(0, i * 32 + 29, w, 3);
    x.strokeStyle = '#b85c25'; x.lineWidth = 12; x.strokeRect(6, 6, w - 12, h - 12);
    x.lineWidth = 10; x.beginPath(); x.moveTo(10, 10); x.lineTo(w - 10, h - 10); x.stroke();
  }),
};

/* Dibujos del motor con los colores del modelo (textura: { dibujo, colores, repetir, diagonal }); se repiten sin cortes */
const DIBUJOS = {
  // Cuadro escocés: franjas anchas del 2.º color y finas del 3.º, cruzadas y semitransparentes sobre el fondo
  cuadros: (x, S, [fondo, ancha, fina = ancha]) => {
    x.fillStyle = fondo; x.fillRect(0, 0, S, S);
    x.globalAlpha = 0.6; x.fillStyle = ancha;
    x.fillRect(0, S * 0.25, S, S * 0.5); x.fillRect(S * 0.25, 0, S * 0.5, S);
    x.globalAlpha = 0.85; x.fillStyle = fina;
    x.fillRect(0, S * 0.06, S, S * 0.05); x.fillRect(S * 0.06, 0, S * 0.05, S);
    x.globalAlpha = 1;
  },
  // Rayas iguales de cada color, en orden; en diagonal, a 45° (x + y constante: enlazan igual entre copias)
  rayas: (x, S, colores, diagonal) => {
    const n = colores.length, w = S / n;
    if (!diagonal) return colores.forEach((c, i) => { x.fillStyle = c; x.fillRect(0, i * w, S, w + 1); });
    for (let k = -1; k <= 2; k++) colores.forEach((c, i) => {
      const a = k * S + i * w;
      x.fillStyle = c; x.beginPath(); x.moveTo(a, 0); x.lineTo(a + w + 1, 0); x.lineTo(a + w + 1 - S, S); x.lineTo(a - S, S); x.fill();
    });
  },
  // Lunares al tresbolillo
  lunares: (x, S, [fondo, ...lunar]) => {
    x.fillStyle = fondo; x.fillRect(0, 0, S, S);
    [[0.25, 0.25], [0.75, 0.75]].forEach(([u, v], i) => {
      x.fillStyle = lunar[i % lunar.length];
      for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { x.beginPath(); x.arc(u * S + dx, v * S + dy, S * 0.12, 0, 7); x.fill(); }
    });
  },
  // Copos de nieve de seis brazos (jersey de punto): un copo grande y uno pequeño
  copos: (x, S, [fondo, copo, otro = copo]) => {
    x.fillStyle = fondo; x.fillRect(0, 0, S, S);
    x.lineCap = 'round';
    const uno = (cx, cy, r, c) => {
      x.strokeStyle = c; x.lineWidth = r * 0.2;
      for (let k = 0; k < 6; k++) {
        const a = k * Math.PI / 3, ex = cx + Math.cos(a) * r, ey = cy + Math.sin(a) * r;
        x.beginPath(); x.moveTo(cx, cy); x.lineTo(ex, ey);
        const mx = cx + Math.cos(a) * r * 0.6, my = cy + Math.sin(a) * r * 0.6;
        for (const s of [-1, 1]) { x.moveTo(mx, my); x.lineTo(mx + Math.cos(a + s * 0.8) * r * 0.3, my + Math.sin(a + s * 0.8) * r * 0.3); }
        x.stroke();
      }
    };
    uno(S * 0.3, S * 0.3, S * 0.2, copo); uno(S * 0.78, S * 0.76, S * 0.12, otro);
  },
  // Ladrillos a soga: el 1.er color es la llaga (mortero); los demás se alternan
  ladrillos: (x, S, [llaga, ...lad]) => {
    x.fillStyle = llaga; x.fillRect(0, 0, S, S);
    const fh = S / 4, bw = S / 2, g = S * 0.03;
    for (let f = 0; f < 4; f++) for (let k = -1; k < 3; k++) {
      x.fillStyle = lad[(f + k + 4) % lad.length];
      x.fillRect(k * bw + (f % 2) * bw / 2 + g / 2, f * fh + g / 2, bw - g, fh - g);
    }
  },
};
const dibujos = new Map();
function texturaDibujo(t) {
  const clave = JSON.stringify(t);
  if (dibujos.has(clave)) return dibujos.get(clave);
  const S = 128;
  const tex = lienzo(S, S, x => DIBUJOS[t.dibujo](x, S, t.colores, !!t.diagonal));
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const r = t.repetir ?? 1;
  tex.repeat.set(...(Array.isArray(r) ? r : [r, r]));
  dibujos.set(clave, tex);
  return tex;
}

function geometria(forma, medidas = {}) {
  const m = { ...FORMAS[forma], ...medidas };
  switch (forma) {
    case 'caja': return new THREE.BoxGeometry(m.ancho, m.alto, m.fondo);
    case 'cajaRedondeada': return new RoundedBoxGeometry(m.ancho, m.alto, m.fondo, m.segmentos, m.radio);
    case 'esfera': return new THREE.SphereGeometry(m.radio, m.lados, m.franjas, m.phiInicio * RAD, m.phiArco * RAD, m.thetaInicio * RAD, m.thetaArco * RAD);
    case 'icosaedro': return new THREE.IcosahedronGeometry(m.radio, m.detalle);
    case 'cilindro': return new THREE.CylinderGeometry(m.radioArriba, m.radioAbajo, m.alto, m.lados, m.franjas, m.abierto);
    case 'cono': return new THREE.ConeGeometry(m.radio, m.alto, m.lados);
    case 'capsula': return new THREE.CapsuleGeometry(m.radio, m.largo, m.segmentosTapa, m.lados);
    case 'toro': return new THREE.TorusGeometry(m.radio, m.tubo, m.lados, m.segmentos, m.arco * RAD);
    case 'circulo': return new THREE.CircleGeometry(m.radio, m.lados);
    case 'plano': return new THREE.PlaneGeometry(m.ancho, m.alto, m.segAncho, m.segAlto);
    case 'torno': return new THREE.LatheGeometry(m.perfil.map(([r, y]) => new THREE.Vector2(r, y)), m.lados);
  }
  return null;
}

/* Colores por vértice a lo largo de un eje: colores = [[valor, "#rrggbb"], …] ordenados por valor */
function degradar(geo, { eje = 'y', colores }) {
  const paradas = [...colores].sort((a, b) => a[0] - b[0]).map(([v, c]) => [v, new THREE.Color(c)]);
  const pos = geo.attributes.position, cols = [], c = new THREE.Color(), get = { x: 'getX', y: 'getY', z: 'getZ' }[eje];
  for (let i = 0; i < pos.count; i++) {
    const v = pos[get](i);
    let k = 0;
    while (k < paradas.length - 2 && v > paradas[k + 1][0]) k++;
    const [v0, c0] = paradas[k], [v1, c1] = paradas[k + 1];
    c.copy(c0).lerp(c1, Math.min(1, Math.max(0, v1 === v0 ? 0 : (v - v0) / (v1 - v0))));
    cols.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
}

function material(nombre, m, { materialMotor }) {
  if (m.motor) {
    const mm = materialMotor?.(m.motor);
    if (mm) return mm;
  }
  const comun = { name: nombre, color: m.color ?? '#ffffff', vertexColors: !!m.coloresVertice, side: m.dobleCara ? THREE.DoubleSide : THREE.FrontSide };
  if (m.opacidad !== undefined && m.opacidad < 1) Object.assign(comun, { transparent: true, opacity: m.opacidad, depthWrite: false });
  const map = !m.textura ? null : typeof m.textura === 'object' ? texturaDibujo(m.textura) : TEXTURAS[m.textura]?.();
  if (map) comun.map = map;
  if (m.sinLuz) return new THREE.MeshBasicMaterial(comun);
  return new THREE.MeshStandardMaterial({ ...comun, roughness: m.rugosidad ?? 1, metalness: m.metal ?? 0, flatShading: !!m.plano,
    ...(m.emisivo ? { emissive: m.emisivo, emissiveIntensity: m.brillo ?? 1 } : {}) });
}

/* construirModelo(M, { materialMotor(nombre) → Material | null }) → THREE.Group con el nombre del modelo.
   Lanza un Error si el modelo no es válido. */
export function construirModelo(M, opciones = {}) {
  const v = validarModelo(M);
  if (v.errores.length) throw new Error(`Modelo no válido: ${v.errores.slice(0, 5).join(' · ')}`);
  const mats = {};
  const mat = n => mats[n] ??= material(n, M.materiales[n], opciones);
  const pieza = p => {
    const forma = p.forma ?? 'grupo';
    let o;
    if (forma === 'grupo') o = new THREE.Group();
    else {
      const geo = geometria(forma, p.medidas);
      const [gx, gy, gz] = p.girarForma || [0, 0, 0];
      if (gx) geo.rotateX(gx * RAD); if (gy) geo.rotateY(gy * RAD); if (gz) geo.rotateZ(gz * RAD);
      if (p.moverForma) geo.translate(...p.moverForma);
      if (p.degradado) degradar(geo, p.degradado);
      o = new THREE.Mesh(geo, mat(p.material));
    }
    o.name = p.nombre || '';
    if (p.pos) o.position.set(...p.pos);
    if (p.rot) o.rotation.set(p.rot[0] * RAD, p.rot[1] * RAD, p.rot[2] * RAD);
    if (p.escala !== undefined) Array.isArray(p.escala) ? o.scale.set(...p.escala) : o.scale.setScalar(p.escala);
    for (const h of p.hijos || []) o.add(pieza(h));
    return o;
  };
  const g = new THREE.Group();
  g.name = M.nombre || 'modelo';
  if (M.variantes) g.userData.variantes = M.variantes;   // el juego elige una por copia (pintarVariante)
  for (const p of M.piezas) g.add(pieza(p));
  return g;
}
