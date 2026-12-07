// Niveles incluidos: todos cargan y su dificultad no cambia sin querer
import { test, expect } from './base.js';
import { abrirJuego, fixture, vigilarErrores } from './ayuda.js';

const ESPERADO = fixture('dificultad-temporada1.json');
delete ESPERADO._nota;

test('la dificultad de «Temporada 1» coincide con la documentada', async ({ page }) => {
  await abrirJuego(page);
  const reales = await page.evaluate(() => Object.fromEntries(FB.BUILTIN_PACK.levels.map(l => {
    const L = FB.normalizeLevel(l), d = FB.levelDifficulty(L, true);
    return [L.id, { dificultad: d.total, necesario: d.time.needed, limite: d.time.limit }];
  })));
  expect(reales).toEqual(ESPERADO);
});

test('todos los niveles incluidos se montan sin errores', async ({ page }) => {
  test.setTimeout(180_000);
  const errores = vigilarErrores(page);
  await abrirJuego(page);
  const ids = Object.keys(ESPERADO);
  for (const id of ids) {
    const s = await page.evaluate(async id => FB.jugar(FB.BUILTIN_PACK.levels.find(l => l.id === id)), id);
    expect(s.nivel, id).toBe(id);
    expect(s.estado, id).toBe('intro');
    const L = await page.evaluate(id => FB.normalizeLevel(FB.BUILTIN_PACK.levels.find(l => l.id === id)), id);
    expect(s.casillas, id).toEqual(L.tiles);
    expect(s.enemigos.length, id).toBe(L.enemies.length);
    // Un segundo de juego para que se mueva todo
    const t = await page.evaluate(() => { FB.empezar(); return FB.avanzar(1); });
    expect(t.estado, id).toBe('playing');
  }
  expect(await page.evaluate(() => FB.lastLoopError && String(FB.lastLoopError))).toBeNull();
  expect(errores).toEqual([]);
});

test('el carrusel del menú tiene los 11 niveles y empieza por el primero', async ({ page }) => {
  await abrirJuego(page);
  await expect(page.locator('#carTrack canvas')).toHaveCount(11);
  await page.locator('#btnPlay').click();
  // Montar el nivel con WebGL por software y otra prueba en paralelo puede pasar de 15 s
  await expect.poll(() => page.evaluate(() => FB.G?.L.id), { timeout: 40_000 }).toBe('builtin-fb01');
});
