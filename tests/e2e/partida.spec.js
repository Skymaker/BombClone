// Partida guiada: un nivel pequeño y fijo, el tiempo avanzado a mano y el azar con semilla
import { test, expect } from './base.js';
import { abrirJuego, jugar, estado, avanzar, fixture, vigilarErrores } from './ayuda.js';

const NIVEL = fixture('nivel-prueba.json');
let errores;
test.beforeEach(async ({ page }) => {
  errores = vigilarErrores(page);
  await abrirJuego(page);
});
test.afterEach(async ({ page }) => {
  expect(await page.evaluate(() => FB.lastLoopError && String(FB.lastLoopError))).toBeNull();
  expect(errores).toEqual([]);
});

test('el nivel se monta como dice el JSON', async ({ page }) => {
  const s = await jugar(page, NIVEL);
  expect(s.estado).toBe('playing');
  expect(s.casillas).toEqual(NIVEL.tiles);
  expect(s.jugador).toMatchObject({ x: 1, y: 1, vivo: true, vidas: 2, bombas: 1, alcance: 2 });
  expect(s.objetos).toContainEqual({ tipo: 'fire', x: 4, y: 1, visible: false }); // escondido bajo el bloque
  expect(s.objetos).toContainEqual({ tipo: 'coin', x: 5, y: 3, visible: true });
  expect(s.salida).toEqual({ x: 7, y: 3, visible: true, abierta: true });
  expect(s.tiempo).toBe(120);
});

test('el tiempo solo corre con avanzar', async ({ page }) => {
  await jugar(page, NIVEL);
  await page.waitForTimeout(500);
  expect((await estado(page)).tiempo).toBe(120);
  expect((await avanzar(page, 2)).tiempo).toBeCloseTo(118, 3);
});

test('el teclado mueve al jugador', async ({ page }) => {
  await jugar(page, NIVEL);
  const d = await page.evaluate(() => FB.mover('r', 0.4));
  expect(d.jugador.x).toBeGreaterThan(1.5);
  expect(d.jugador.y).toBe(1);
  // contra el muro de abajo no se mueve
  const b = await page.evaluate(() => { FB.irA(2, 1); return FB.mover('d', 0.4); });
  expect(b.jugador.y).toBeCloseTo(1, 1);
});

test('la bomba rompe el bloque, descubre el objeto y se coge', async ({ page }) => {
  await jugar(page, NIVEL);
  await page.evaluate(() => { FB.irA(3, 1); FB.bomba(); FB.irA(1, 3); });
  expect((await estado(page)).bombas).toEqual([{ x: 3, y: 1 }]);
  await avanzar(page, 2.6); // mecha 2,5 s
  let s = await estado(page);
  expect(s.bombas).toEqual([]);
  expect(s.llamas).toBeGreaterThan(0);
  expect(s.jugador.vivo).toBe(true);
  s = await avanzar(page, 1.5);
  expect(s.casillas[1][4]).toBe('.');
  expect(s.objetos).toContainEqual({ tipo: 'fire', x: 4, y: 1, visible: true });
  s = await page.evaluate(() => { FB.irA(4, 1); return FB.avanzar(0.1); });
  expect(s.jugador.alcance).toBe(3);
  expect(s.objetos.find(o => o.tipo === 'fire')).toBeUndefined();
});

test('la propia llama mata y se pierde una vida', async ({ page }) => {
  await jugar(page, NIVEL);
  await page.evaluate(() => { FB.irA(3, 3); FB.bomba(); });
  await avanzar(page, 2.7);
  expect((await estado(page)).jugador.vivo).toBe(false);
  const s = await avanzar(page, 2);
  expect(s.jugador).toMatchObject({ vivo: true, vidas: 1, x: 1, y: 1 });
});

test('sin vidas se acaba la partida', async ({ page }) => {
  await jugar(page, { ...NIVEL, rules: { ...NIVEL.rules, lives: 1 } });
  await page.evaluate(() => { FB.irA(3, 3); FB.bomba(); });
  const s = await avanzar(page, 5);
  expect(s.estado).toBe('over');
  expect(s.pantalla).toBe('over');
  await expect(page.locator('#overTitle')).toContainText('Game Over');
});

test('se acaba el tiempo', async ({ page }) => {
  await jugar(page, { ...NIVEL, rules: { ...NIVEL.rules, timeLimit: 3 } });
  const s = await avanzar(page, 3.5);
  expect(s.estado).toBe('over');
  await expect(page.locator('#overText')).toContainText('tiempo');
});

test('llegar a la salida gana y suma puntos', async ({ page }) => {
  await jugar(page, NIVEL);
  await page.evaluate(() => { FB.irA(5, 3); FB.avanzar(0.1); FB.irA(7, 3); });
  const s = await avanzar(page, 0.1);
  expect(s.estado).toBe('over');
  expect(s.puntos).toBeGreaterThan(100); // moneda + tiempo sobrante
  await expect(page.locator('#overTitle')).toContainText('Victoria');
});

test('eliminar al enemigo gana en modo «enemigos»', async ({ page }) => {
  await jugar(page, fixture('nivel-enemigo.json'));
  let s = await estado(page);
  expect(s.enemigos).toHaveLength(1);
  // Bomba al lado del enemigo, quieto mientras tanto (se le lleva de vuelta antes de que estalle)
  s = await page.evaluate(() => {
    const e = FB.G.enemies[0];
    FB.irA(3, 3); FB.bomba(); FB.irA(1, 1);
    for (let i = 0; i < 160; i++) { e.x = e.cx = 4; e.y = e.cy = 3; e.tx = e.ty = null; e.mesh.position.set(4, 0, 3); FB.avanzar(1 / 60); }
    return FB.avanzar(2);
  });
  expect(s.enemigos).toHaveLength(0);
  expect(s.estado).toBe('over');
  await expect(page.locator('#overTitle')).toContainText('Victoria');
});

test('con la misma semilla la partida sale igual', async ({ page }) => {
  const recorrido = async () => {
    await abrirJuego(page);
    await jugar(page, fixture('nivel-enemigo.json'));
    return (await avanzar(page, 4)).enemigos;
  };
  expect(await recorrido()).toEqual(await recorrido());
});
