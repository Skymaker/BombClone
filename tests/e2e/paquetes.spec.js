// Paquetes de personalización: el juego con el paquete neutro (base) y con el de por defecto (frikimalismo)
import { test, expect } from './base.js';
import { abrirJuego, vigilarErrores, jugar, estado, avanzar } from './ayuda.js';

test('por defecto se usa frikimalismo: su título, logo, reparto y la Temporada 1', async ({ page }) => {
  const errores = vigilarErrores(page);
  await abrirJuego(page);
  expect(await page.evaluate(() => FB.Pack.capas)).toEqual(['base', 'frikimalismo']);
  await expect(page.locator('#logoTitle')).toHaveText('FRIKIBOMBER');
  await expect(page.locator('#logoImg')).toHaveAttribute('href', 'paquetes/frikimalismo/logo.png');
  await expect(page).toHaveTitle('Frikibomber — Juego');
  expect(await page.evaluate(() => [FB.ENEMY_TYPES.wander.name, FB.BUILTIN_PACK.levels.length])).toEqual(['Opinólogo', 11]);
  expect(errores).toEqual([]);
});

test('?paquete=base: juego neutro, sin marca, con modelos hechos por código y su nivel de práctica', async ({ page }) => {
  const errores = vigilarErrores(page);
  const glb = [];
  page.on('request', r => { if (r.url().endsWith('.glb') || r.url().includes('/frikimalismo/')) glb.push(r.url()); });
  await abrirJuego(page, 'paquete=base');
  expect(await page.evaluate(() => FB.Pack.capas)).toEqual(['base']);
  await expect(page.locator('#logoTitle')).toHaveText('BOMBAS 3D');
  await expect(page.locator('#logoImg')).toHaveCount(0);
  await expect(page.locator('#lema')).toContainText('Rompe bloques');
  expect(glb).toEqual([]);
  const textos = await page.evaluate(() => document.body.innerText);
  expect(textos).not.toMatch(/frikibomber|frikimalismo|opinólogo|mx dollar|maximus/i);

  await page.locator('#btnHelp').click();
  await expect(page.locator('#helpEnemies')).toContainText('Vagabundo');
  await expect(page.locator('#helpItems')).toContainText('Moneda');
  await page.locator('#btnHelpBack').click();

  const L = await page.evaluate(() => FB.BUILTIN_PACK.levels[0]);
  expect(L.id).toBe('builtin-base01');
  await jugar(page, L);
  await avanzar(page, 1);
  const s = await estado(page);
  expect(s.estado).toBe('playing');
  expect(s.enemigos.map(e => e.tipo)).toEqual(['wander', 'wander']);
  expect(errores).toEqual([]);
});

test('un paquete que no existe: se usa el de por defecto', async ({ page }) => {
  await abrirJuego(page, 'paquete=no-existe');
  expect(await page.evaluate(() => FB.Pack.id)).toBe('frikimalismo');
});

test('caras.html adopta el paquete: nombres del reparto y tema', async ({ page }) => {
  const errores = vigilarErrores(page);
  await page.goto('/caras.html?paquete=base');
  await expect(page.locator('#castNames')).toHaveText('Vagabundo, Perseguidor y Bombardero');
  await page.goto('/caras.html');
  await expect(page.locator('#castNames')).toHaveText('Opinólogo, Spoiler y Troll');
  expect(errores).toEqual([]);
});

/* ---------- Gestión desde Configuración: importar, elegir, exportar y borrar un .paquete.zip ---------- */
import JSZip from 'jszip';
const SVG = color => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="${color}"/></svg>`;
async function paqueteDePrueba(cambios = {}) {
  const z = new JSZip();
  z.file('paquete.json', JSON.stringify({
    formato: 'paquete-juego', version: 1, id: 'prueba-e2e', nombre: 'Paquete de prueba',
    identidad: { nombreJuego: 'Juego de Prueba', titulo: 'PRUEBA E2E', logo: 'logo.svg' },
    tema: { css: 'tema.css' }, textos: { es: 'textos/es.json' },
    enemigos: { wander: { nombre: 'Zombi' } }, ...cambios,
  }));
  z.file('tema.css', ':root{--tema-2:#00aa00} #menu .card{background-image:url(img/fondo.svg)}');
  z.file('logo.svg', SVG('#ff0000'));
  z.file('img/fondo.svg', SVG('#00ff00'));
  z.file('textos/es.json', JSON.stringify({ menu: { jugar: '¡Vamos!' } }));
  z.file('malo.js', 'alert(1)');
  return { name: 'prueba.paquete.zip', mimeType: 'application/zip', buffer: await z.generateAsync({ type: 'nodebuffer' }) };
}
const abrirConfig = async (page, filas = 2) => { await page.locator('#btnConfig').click(); await expect(page.locator('#gamePackList .row')).toHaveCount(filas); };

test('importar un .paquete.zip, usarlo, exportarlo y borrarlo', async ({ page }) => {
  const errores = vigilarErrores(page);
  await abrirJuego(page);
  await abrirConfig(page);
  await page.locator('#gamePackIn').setInputFiles(await paqueteDePrueba());
  await expect(page.locator('#toast')).toContainText('Paquete importado: «Paquete de prueba»');
  const fila = page.locator('#gamePackList .row[data-pack="prueba-e2e"]');
  await expect(fila).toContainText('importado');

  // Usarlo: se recarga la página con el paquete nuevo
  await fila.locator('button.play').click();
  await page.waitForURL(/juego\.html/);
  await page.waitForFunction(() => window.FB?.listo === true && FB.Pack.id === 'prueba-e2e', null, { timeout: 45_000 });
  expect(await page.evaluate(() => FB.Pack.capas)).toEqual(['base', 'prueba-e2e']);
  await expect(page.locator('#logoTitle')).toHaveText('PRUEBA E2E');
  await expect(page.locator('#btnPlay')).toContainText('¡Vamos!');
  await expect(page).toHaveTitle(/^Juego de Prueba/);
  expect(await page.locator('#logoImg').getAttribute('href')).toMatch(/^blob:.*#logo\.svg$/);
  // Su tema.css se aplica, y su url() relativa apunta al archivo del paquete
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--tema-2').trim())).toBe('#00aa00');
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('#menu .card')).backgroundImage)).toMatch(/blob:.*#fondo\.svg/);
  expect(await page.evaluate(() => FB.ENEMY_TYPES.wander.name)).toBe('Zombi');

  // Exportarlo: un .paquete.zip con lo mismo (sin el .js)
  await abrirConfig(page, 3);
  const descarga = page.waitForEvent('download');
  await page.locator('#gamePackList .row[data-pack="prueba-e2e"] button[title="Exportar .paquete.zip"]').click();
  const d = await descarga;
  expect(d.suggestedFilename()).toBe('prueba-e2e.paquete.zip');
  const z = await JSZip.loadAsync(await (await import('node:fs/promises')).readFile(await d.path()));
  expect(Object.keys(z.files).filter(n => !z.files[n].dir).sort()).toEqual(['img/fondo.svg', 'logo.svg', 'paquete.json', 'tema.css', 'textos/es.json']);

  // Borrarlo: vuelve el de por defecto
  page.once('dialog', dlg => dlg.accept());
  await page.locator('#gamePackList .row[data-pack="prueba-e2e"] button[title="Borrar el paquete"]').click();
  await page.waitForFunction(() => window.FB?.listo === true && FB.Pack.id === 'frikimalismo', null, { timeout: 45_000 });
  await expect(page.locator('#logoTitle')).toHaveText('FRIKIBOMBER');
  expect(errores).toEqual([]);
});

test('un paquete no válido no se importa y se dice por qué', async ({ page }) => {
  await abrirJuego(page);
  await abrirConfig(page);
  await page.locator('#gamePackIn').setInputFiles(await paqueteDePrueba({ reglas: { lives: 'muchas' } }));
  await expect(page.locator('#toast')).toContainText('Paquete no válido');
  await expect(page.locator('#toast')).toContainText('reglas.lives');
  await page.locator('#gamePackIn').setInputFiles(await paqueteDePrueba({ id: 'frikimalismo' }));
  await expect(page.locator('#toast')).toContainText('Ya hay un paquete incluido');
  await page.locator('#gamePackIn').setInputFiles(await paqueteDePrueba({ hereda: 'no-existe' }));
  await expect(page.locator('#toast')).toContainText('No hay ningún paquete «no-existe»');
  await expect(page.locator('#gamePackList .row')).toHaveCount(2);
});

test('el paquete elegido se recuerda; ?paquete= manda sobre él', async ({ page }) => {
  await abrirJuego(page);
  await abrirConfig(page);
  await page.locator('#gamePackList .row[data-pack="base"] button.play').click();
  await page.waitForFunction(() => window.FB?.listo === true && FB.Pack.id === 'base', null, { timeout: 45_000 });
  await abrirJuego(page);
  expect(await page.evaluate(() => FB.Pack.id)).toBe('base');
  await abrirJuego(page, 'paquete=frikimalismo');
  expect(await page.evaluate(() => FB.Pack.id)).toBe('frikimalismo');
});
