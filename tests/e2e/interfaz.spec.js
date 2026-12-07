// Menús y pantallas, en ordenador y en móvil (proyecto «movil» de playwright.config.js)
import { test, expect } from './base.js';
import { abrirJuego, jugar, fixture, vigilarErrores } from './ayuda.js';

let errores;
test.beforeEach(async ({ page }) => { errores = vigilarErrores(page); await abrirJuego(page); });
test.afterEach(() => expect(errores).toEqual([]));

const esMovil = testInfo => testInfo.project.name === 'movil';

test('el menú principal tiene Jugar, Cómo jugar y Configuración', async ({ page }) => {
  for (const id of ['#btnPlay', '#btnHelp', '#btnConfig']) await expect(page.locator(id)).toBeVisible();
});

test('controles según el dispositivo', async ({ page }, testInfo) => {
  await jugar(page, fixture('nivel-prueba.json'));
  const movil = esMovil(testInfo);
  expect(await page.evaluate(() => window.IS_DESKTOP)).toBe(!movil);
  await expect(page.locator('#bombBtn')).toBeVisible({ visible: movil });
});

test('Cómo jugar lista los objetos y los enemigos del catálogo', async ({ page }) => {
  await page.locator('#btnHelp').click();
  const cat = await page.evaluate(() => ({ obj: Object.keys(FB.ITEM_TYPES).length, ene: Object.keys(FB.ENEMY_TYPES).length }));
  await expect(page.locator('#helpItems > div')).toHaveCount(cat.obj + 1); // + el reloj de arena (objeto especial)
  await expect(page.locator('#helpEnemies > div')).toHaveCount(cat.ene);
  await page.locator('#btnHelpBack').click();
  await expect(page.locator('#menu')).toBeVisible();
});

test('Configuración abre y vuelve', async ({ page }) => {
  await page.locator('#btnConfig').click();
  await expect(page.locator('#config')).toBeVisible();
  await expect(page.locator('#groupList .row', { hasText: 'Temporada 1' })).toBeVisible();
  await page.locator('#btnConfigBack').click();
  await expect(page.locator('#menu')).toBeVisible();
});

test('pausa: continuar, reiniciar y volver al menú', async ({ page }) => {
  await jugar(page, fixture('nivel-prueba.json'));
  await page.evaluate(() => FB.avanzar(1));
  await page.locator('#btnPause').click();
  await expect(page.locator('#pause')).toBeVisible();
  await expect(page.locator('#pauseGoal')).toContainText('Encuentra la salida');
  await page.locator('#btnResume').click();
  await expect(page.locator('#pause')).toBeHidden();
  await page.locator('#btnPause').click();
  await page.locator('#btnRestart').click();
  await expect.poll(() => page.evaluate(() => FB.G.state)).toBe('intro'); // vuelve a empezar, con la presentación
  expect(await page.evaluate(() => FB.G.time)).toBe(120);
  await expect(page.locator('#pause')).toBeHidden();
  await page.locator('#btnPause').click();
  await page.locator('#btnMenu').click();
  await expect(page.locator('#menu')).toBeVisible();
});

// Fase 1: el editor de niveles ya no está dentro del juego (será una aplicación aparte)
test('no hay accesos a un editor de niveles', async ({ page }) => {
  await page.locator('#btnConfig').click();
  await expect(page.locator('a[href*="editor"]')).toHaveCount(0);
  await expect(page.locator('#levelList [title="Editar"]')).toHaveCount(0);
  await page.locator('#btnConfigBack').click();
  await jugar(page, fixture('nivel-prueba.json'));
  await page.locator('#btnPause').click();
  await expect(page.locator('#pause')).not.toContainText('Editar');
  expect(await page.request.get('/editor.html').then(r => r.status())).toBe(404);
});

/* Capturas de referencia (@captura). Dependen del sistema y de las fuentes: se generan y comprueban en local
   (npm run test:capturas); el CI no las ejecuta. Se regeneran con: npx playwright test --grep @captura --update-snapshots */
test('captura: menú principal @captura', async ({ page }) => {
  test.setTimeout(120_000);
  await page.evaluate(() => document.fonts.ready);
  await expect(page).toHaveScreenshot('menu.png', { animations: 'disabled', mask: [page.locator('.spark')] });
});

test('captura: nivel en vista general @captura', async ({ page }) => {
  await jugar(page, fixture('nivel-prueba.json'));
  await page.evaluate(() => { FB.avanzar(0.5); });
  await page.evaluate(() => document.fonts.ready);
  await expect(page).toHaveScreenshot('nivel.png', { animations: 'disabled' });
});
