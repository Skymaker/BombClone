/* Efectos de explosión del motor: alternativas a las llamas (confeti, purpurina…). Las «llamas» de siempre las
   dibuja juego.html con el modelo «llama» del paquete; los demás efectos están aquí.

   Cada efecto dibuja una casilla de la explosión: make(forma) devuelve { obj, update, dispose }.
   - forma: 'c' centro, 'h' brazo horizontal, 'v' brazo vertical (la casilla mide 1 × 1, con el centro en 0,0).
   - update(edad, vida, k, tiempo, max): edad desde que la explosión llega a la casilla; vida, lo que le queda;
     k, de 0 a 1 para aparecer y apagarse; tiempo, un reloj continuo (para titilar); max, la duración total.
   - dispose(): suelta lo que es solo de esa casilla (la geometría y los materiales comunes se quedan).
   Es solo el dibujo: lo que quema lo decide el motor. Los ids son los de EXPLOSIONES en js/core/paquetes.js. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2, UP = new THREE.Vector3(0, 1, 0);
const D = new THREE.Object3D(), col = new THREE.Color();
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const easeOutBack = t => 1 + 2.9 * (t - 1) ** 3 + 1.9 * (t - 1) ** 2;
const once = f => { let v; return () => v ??= f(); };   // recursos comunes: se crean la primera vez

// Punto de salida dentro de la casilla: un disco en el centro; una franja a lo largo en los brazos
function area(shape) {
  if (shape === 'c') { const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * 0.32; return [Math.cos(a) * r, Math.sin(a) * r]; }
  const al = rnd(-0.45, 0.45), ac = rnd(-0.16, 0.16);
  return shape === 'h' ? [al, ac] : [ac, al];
}
// Velocidad de salida: hacia fuera en cualquier dirección, con algo de subida
function launch(p, sMin, sMax, uMin, uMax) {
  const a = rnd(0, TAU), s = rnd(sMin, sMax);
  p.vx = Math.cos(a) * s; p.vz = Math.sin(a) * s; p.vy = rnd(uMin, uMax);
}
// Tiro parabólico con rozamiento del aire, sin pasar del suelo
function fly(p, t, g, drag, floor = 0.03) {
  const e = (1 - Math.exp(-drag * t)) / drag;
  D.position.set(p.x + p.vx * e, Math.max(floor, p.y + p.vy * e - 0.5 * g * t * t), p.z + p.vz * e);
}
const resetD = () => { D.position.set(0, 0, 0); D.rotation.set(0, 0, 0); D.scale.set(1, 1, 1); };

// Partículas: un InstancedMesh por casilla. spawn(p) prepara cada una y place(p, edad, tiempo, k, vida) coloca D
function particles({ geo, mat, n, colors, y0 = 0.15, spawn, place }) {
  return shape => {
    const count = shape === 'c' ? n[0] : n[1];
    const m = new THREE.InstancedMesh(geo(), mat(), count); m.frustumCulled = false;
    const ps = [];
    for (let i = 0; i < count; i++) {
      const [x, z] = area(shape), p = { x, z, y: y0, ph: rnd(0, TAU), s: rnd(0.75, 1.3) };
      spawn(p); ps.push(p);
      if (colors) m.setColorAt(i, col.set(pick(colors)));
    }
    return {
      obj: m,
      update(age, life, k, time) {
        for (let i = 0; i < count; i++) { resetD(); place(ps[i], age, time, k, life); D.updateMatrix(); m.setMatrixAt(i, D.matrix); }
        m.instanceMatrix.needsUpdate = true;
      },
      dispose() { m.dispose(); },
    };
  };
}

// Nubecillas: sprites con degradado radial que crecen, suben y se desvanecen
const puffTex = once(() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
});
function puffs(shape, colors, n, { size = [0.6, 1.0], rise = [0.15, 0.5], opacity = 0.85 } = {}) {
  const g = new THREE.Group(), list = [];
  const count = shape === 'c' ? n[0] : n[1];
  for (let i = 0; i < count; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex(), color: pick(colors), transparent: true, depthWrite: false }));
    const [x, z] = area(shape); g.add(s);
    list.push({ s, x, z, size: rnd(...size), rise: rnd(...rise), delay: rnd(0, 0.08) });
  }
  return {
    obj: g,
    update(age, life, k, time, max) {
      for (const o of list) {
        const a = age - o.delay;
        o.s.visible = a >= 0;
        if (a < 0) continue;
        const t = Math.min(1, a / max), grow = 1 - (1 - Math.min(1, a / 0.2)) ** 2;
        o.s.position.set(o.x, 0.25 + t * o.rise, o.z);
        o.s.scale.setScalar(Math.max(0.001, o.size * (0.35 + 0.65 * grow) * (1 + t * 0.4)));
        o.s.material.opacity = opacity * k * (1 - t * 0.45);
      }
    },
    dispose() { for (const o of list) o.s.material.dispose(); },
  };
}

const FIESTA = ['#ff3b6b', '#ffd23f', '#2ec4b6', '#3a86ff', '#ff8c42', '#8e44ad', '#7bd389', '#ffffff'];

// Confeti: papelitos de colores que saltan girando y caen meciéndose
const confeti = particles({
  geo: once(() => new THREE.PlaneGeometry(0.09, 0.055)), mat: once(() => new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })),
  n: [46, 24], colors: FIESTA,
  spawn(p) { launch(p, 0.5, 2.0, 1.8, 3.6); p.rx = rnd(-16, 16); p.ry = rnd(-10, 10); p.rz = rnd(-16, 16); },
  place(p, t, time, k) {
    fly(p, t, 7, 2.4);
    D.position.x += Math.sin(time * 9 + p.ph) * 0.03 * t;
    D.rotation.set(p.ph + t * p.rx, t * p.ry, t * p.rz);
    D.scale.setScalar(p.s * k);
  },
});

// Purpurina: nube de brillos que titilan, con algún destello
const purpurina = particles({
  geo: once(() => new THREE.OctahedronGeometry(0.024)), mat: once(() => new THREE.MeshBasicMaterial()),
  n: [120, 60], colors: ['#ffd700', '#ffe98a', '#fff6cc', '#ff9ad5', '#c9b6ff', '#ffffff'],
  spawn(p) { launch(p, 0.3, 1.4, 0.8, 2.6); p.y = rnd(0.08, 0.35); },
  place(p, t, time, k) {
    fly(p, t, 3, 3.2);
    const tw = Math.max(0, Math.sin(time * 32 + p.ph * 5));
    const flash = Math.sin(time * 7 + p.ph * 3) > 0.94 ? 2.4 : 1;
    D.rotation.set(time * 6 + p.ph, time * 4, 0);
    D.scale.setScalar(p.s * k * (0.35 + 0.9 * tw) * flash);
  },
});

// Serpentinas: espirales de colores que salen disparadas como muelles
const spiralGeo = once(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 60 }, (_, i) => {
  const t = i / 59; return new THREE.Vector3(Math.cos(t * TAU * 3.5) * 0.07, t * 0.9, Math.sin(t * TAU * 3.5) * 0.07);
})), 120, 0.013, 5, false));
const spiralMats = once(() => FIESTA.map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 })));
function serpentinas(shape) {
  const g = new THREE.Group(), list = [];
  const n = shape === 'c' ? 7 : 3;
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(spiralGeo(), pick(spiralMats()));
    const holder = new THREE.Group(), [x, z] = area(shape);
    holder.position.set(x, 0.05, z); holder.rotation.set(rnd(-0.7, 0.7), rnd(0, TAU), rnd(-0.7, 0.7));
    holder.add(m); g.add(holder);
    list.push({ m, h: rnd(0.6, 1.15), ph: rnd(0, TAU), sp: rnd(4, 9) * (Math.random() < 0.5 ? -1 : 1) });
  }
  return {
    obj: g,
    update(age, life, k, time) {
      for (const o of list) {
        o.m.scale.set(k, Math.max(0.001, o.h * easeOutBack(Math.min(1, age / 0.22)) * k), k);
        o.m.rotation.y = o.ph + time * o.sp;
      }
    },
    dispose() {},
  };
}

// Pompas de jabón: burbujas tornasoladas que suben bamboleándose, se hinchan y revientan
const pompas = particles({
  geo: once(() => new THREE.SphereGeometry(1, 20, 14)),
  mat: once(() => new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0, metalness: 0, transparent: true, opacity: 0.6,
    iridescence: 1, iridescenceIOR: 1.3, iridescenceThicknessRange: [120, 700], depthWrite: false })),
  n: [20, 11], colors: ['#8fd3ff', '#ffa8d9', '#c3a8ff', '#9ff0c8'],
  spawn(p) { launch(p, 0.1, 0.5, 0.5, 1.3); p.r = rnd(0.06, 0.14); p.y = 0.12; },
  place(p, t, time, k, life) {
    D.position.set(p.x + p.vx * t + Math.sin(time * 6 + p.ph) * 0.04, p.y + p.r + p.vy * t, p.z + p.vz * t + Math.cos(time * 5 + p.ph) * 0.04);
    const pop = life < 0.1 ? 1 + (0.1 - life) * 5 : 1, wob = 1 + Math.sin(time * 14 + p.ph) * 0.06, s = p.r * pop * Math.min(1, t / 0.12);
    D.scale.set(s * wob, s / wob, s * wob);
    if (life < 0.03) D.scale.setScalar(0.0001);
  },
});

// Estrellas doradas: estrellas metálicas de cara a la cámara que saltan girando
const estrellas = particles({
  geo: once(() => {
    const s = new THREE.Shape();
    for (let i = 0; i <= 10; i++) { const a = i / 10 * TAU + Math.PI / 2, r = i % 2 ? 0.07 : 0.16; const v = [Math.cos(a) * r, Math.sin(a) * r]; i ? s.lineTo(...v) : s.moveTo(...v); }
    return new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }).center();
  }),
  mat: once(() => new THREE.MeshStandardMaterial({ metalness: 0.35, roughness: 0.3, emissive: 0x6b4700 })),   // el juego no tiene mapa de entorno: poco metal
  n: [12, 6], colors: ['#ffd23f', '#ffe98a', '#f4c430', '#ffffff'],
  spawn(p) { launch(p, 0.4, 1.4, 1.6, 2.9); p.sp = rnd(8, 16) * (Math.random() < 0.5 ? -1 : 1); },
  place(p, t, time, k) {
    fly(p, t, 6, 1.5, 0.1);
    D.rotation.set(-0.55, Math.sin(t * p.sp * 0.4 + p.ph) * 0.6, p.ph + t * p.sp);
    D.scale.setScalar(p.s * k * easeOutBack(Math.min(1, t / 0.15)));
  },
});

// Caramelos: caramelos envueltos que saltan y rebotan por el suelo
const caramelos = particles({
  geo: once(() => {
    const body = new THREE.SphereGeometry(0.05, 14, 10).scale(1.45, 1, 1);
    const l = new THREE.ConeGeometry(0.045, 0.06, 10).rotateZ(-Math.PI / 2).translate(-0.095, 0, 0);
    const r = new THREE.ConeGeometry(0.045, 0.06, 10).rotateZ(Math.PI / 2).translate(0.095, 0, 0);
    return mergeGeometries([body, l, r]);
  }),
  mat: once(() => new THREE.MeshStandardMaterial({ roughness: 0.25, metalness: 0.1 })),
  n: [16, 8], colors: ['#d62839', '#2ec4b6', '#ffd23f', '#ff7eb6', '#7bd389', '#3a86ff'],
  spawn(p) { launch(p, 0.5, 1.6, 1.6, 3.0); p.last = 1e9; p.sp = rnd(-12, 12); },
  place(p, t, time, k) {
    // Paso a paso, para poder rebotar; vuelve a empezar si la edad retrocede (otra explosión la reaviva)
    if (t < p.last) { p.px = p.x; p.py = p.y; p.pz = p.z; p.wx = p.vx; p.wy = p.vy; p.wz = p.vz; p.last = 0; }
    let dt = t - p.last; p.last = t;
    while (dt > 0) {
      const h = Math.min(dt, 1 / 120); dt -= h;
      p.wy -= 9 * h; p.px += p.wx * h; p.py += p.wy * h; p.pz += p.wz * h;
      if (p.py < 0.06) { p.py = 0.06; p.wy = Math.abs(p.wy) * 0.5; p.wx *= 0.7; p.wz *= 0.7; }
    }
    D.position.set(p.px, p.py, p.pz);
    D.rotation.set(p.ph + t * p.sp * 0.6, p.ph + t * p.sp, 0);
    D.scale.setScalar(p.s * k * Math.min(1, t / 0.08));
  },
});

// Polvos de colores: nubes de polvo pastel que se hinchan y se deshacen
const polvos = shape => puffs(shape, ['#ff5fa2', '#ffd23f', '#4cc9f0', '#7bd389', '#b388ff', '#ff8c42'], [8, 4]);

// Bolas de nieve: terrones de nieve que saltan y una nube blanca
const terrones = particles({
  geo: once(() => new THREE.IcosahedronGeometry(0.055, 0)), mat: once(() => new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true })),
  n: [26, 14], colors: ['#ffffff', '#f1f6ff', '#e3edfb'],
  spawn(p) { launch(p, 0.6, 2.0, 1.4, 3.0); p.sp = rnd(-8, 8); },
  place(p, t, time, k) {
    fly(p, t, 8, 1.6, 0.05);
    D.rotation.set(p.ph + t * p.sp, t * p.sp, 0);
    D.scale.setScalar(p.s * k);
  },
});
function nieve(shape) {
  const a = terrones(shape), b = puffs(shape, ['#ffffff', '#e8f1ff', '#dbe8fb'], [5, 3], { size: [0.7, 1.05], rise: [0.05, 0.25], opacity: 0.9 });
  const g = new THREE.Group(); g.add(a.obj, b.obj);
  return { obj: g, update(...args) { a.update(...args); b.update(...args); }, dispose() { a.dispose(); b.dispose(); } };
}

export const EFECTOS_EXPLOSION = { confeti, purpurina, serpentinas, pompas, estrellas, caramelos, polvos, nieve };
