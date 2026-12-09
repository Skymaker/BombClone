// Paquetes de personalización: el juego con el paquete neutro (base) y con el de por defecto (frikimalismo)
import { test, expect } from './base.js';
import { abrirJuego, vigilarErrores, jugar, estado, avanzar } from './ayuda.js';
import { readFileSync } from 'node:fs';
// Paquetes que se sirven con el juego (paquetes/index.json): las filas de Configuración
const SERVIDOS = JSON.parse(readFileSync(new URL('../../paquetes/index.json', import.meta.url), 'utf8')).length;

test('?paquete=frikimalismo: su título, logo, reparto y la Temporada 1', async ({ page }) => {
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

/* Sin paquete no hay juego: «Falta Paquete de Personalización», con enlaces a los que hay, y la página no arranca */
for (const [caso, url, motivo] of [
  ['sin ?paquete', '/juego.html', 'no dice qué paquete'],
  ['un paquete que no existe', '/juego.html?paquete=no-existe', 'No hay ningún paquete «no-existe»'],
  ['caras.html sin ?paquete', '/caras.html', 'no dice qué paquete'],
]) test(`${caso}: «Falta Paquete de Personalización» y no arranca`, async ({ page }) => {
  const errores = vigilarErrores(page);
  await page.goto(url);
  const aviso = page.locator('#faltaPaquete');
  await expect(aviso.locator('h1')).toHaveText('Falta Paquete de Personalización');
  await expect(aviso).toContainText(motivo);
  await expect(page).toHaveTitle('Falta Paquete de Personalización');
  await expect(page.locator('#menu, #packList')).toHaveCount(0);
  expect(await page.evaluate(() => window.FB)).toBeUndefined();
  expect(errores.join('\n')).toContain('Falta Paquete de Personalización');
  // Los enlaces abren la misma página con cada paquete
  await expect(aviso.getByRole('link')).toHaveText(['Frikimalismo', 'X-mas Crackers', 'Base']);
  await aviso.getByRole('link', { name: 'Base' }).click();
  await expect(page).toHaveURL(/[?&]paquete=base/);
  await expect(page.locator('#faltaPaquete')).toHaveCount(0);
});

test('caras.html adopta el paquete y los enlaces entre páginas lo conservan', async ({ page }) => {
  const errores = vigilarErrores(page);
  await abrirJuego(page, 'paquete=base');
  await page.locator('#btnConfig').click();
  await page.locator('a[href*="caras.html"]').click();
  await expect(page).toHaveURL(/caras\.html\?paquete=base$/);
  await expect(page.locator('#castNames')).toHaveText('Vagabundo, Perseguidor y Bombardero');
  await page.locator('a[href*="juego.html"]').click();
  await expect(page).toHaveURL(/juego\.html\?paquete=base$/);
  await page.waitForFunction(() => window.FB?.listo === true, null, { timeout: 45_000 });
  expect(await page.evaluate(() => FB.Pack.id)).toBe('base');
  await page.goto('/caras.html?paquete=frikimalismo');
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
const abrirConfig = async (page, filas = SERVIDOS) => { await page.locator('#btnConfig').click(); await expect(page.locator('#gamePackList .row')).toHaveCount(filas); };

test('importar un .paquete.zip, usarlo, exportarlo y borrarlo', async ({ page }) => {
  const errores = vigilarErrores(page);
  await abrirJuego(page);
  await abrirConfig(page);
  await page.locator('#gamePackIn').setInputFiles(await paqueteDePrueba());
  await expect(page.locator('#toast')).toContainText('Paquete importado: «Paquete de prueba»');
  const fila = page.locator('#gamePackList .row[data-pack="prueba-e2e"]');
  await expect(fila).toContainText('importado');

  // Usarlo: se recarga la página con el paquete nuevo en la URL
  await fila.locator('button.play').click();
  await page.waitForURL(/juego\.html\?.*paquete=prueba-e2e/);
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
  await abrirConfig(page, SERVIDOS + 1);
  const descarga = page.waitForEvent('download');
  await page.locator('#gamePackList .row[data-pack="prueba-e2e"] button[title="Exportar .paquete.zip"]').click();
  const d = await descarga;
  expect(d.suggestedFilename()).toBe('prueba-e2e.paquete.zip');
  const z = await JSZip.loadAsync(await (await import('node:fs/promises')).readFile(await d.path()));
  expect(Object.keys(z.files).filter(n => !z.files[n].dir).sort()).toEqual(['img/fondo.svg', 'logo.svg', 'paquete.json', 'tema.css', 'textos/es.json']);

  // El que está en uso no se puede borrar: se cambia a otro y se borra desde él
  await expect(page.locator('#gamePackList .row[data-pack="prueba-e2e"] button[title="Borrar el paquete"]')).toHaveCount(0);
  await page.locator('#gamePackList .row[data-pack="frikimalismo"] button.play').click();
  await page.waitForFunction(() => window.FB?.listo === true && FB.Pack.id === 'frikimalismo', null, { timeout: 45_000 });
  await expect(page).toHaveURL(/[?&]paquete=frikimalismo/);
  await abrirConfig(page, SERVIDOS + 1);
  page.once('dialog', dlg => dlg.accept());
  await page.locator('#gamePackList .row[data-pack="prueba-e2e"] button[title="Borrar el paquete"]').click();
  await expect(page.locator('#gamePackList .row')).toHaveCount(SERVIDOS);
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
  await expect(page.locator('#gamePackList .row')).toHaveCount(SERVIDOS);
});

test('elegir otro paquete en Configuración lo pone en la URL', async ({ page }) => {
  await abrirJuego(page);
  await abrirConfig(page);
  await page.locator('#gamePackList .row[data-pack="base"] button.play').click();
  await page.waitForFunction(() => window.FB?.listo === true && FB.Pack.id === 'base', null, { timeout: 45_000 });
  await expect(page).toHaveURL(/[?&]paquete=base/);
  expect(new URL(page.url()).searchParams.get('semilla')).toBe('1');   // el resto de la URL se conserva
});

test('?paquete=aquila: regalos de colores, caras del paquete, muros hechos con código y Papá Noel con su campana', async ({ page }) => {
  const errores = vigilarErrores(page);
  await abrirJuego(page, 'paquete=aquila');
  await expect(page.locator('#logoTitle')).toHaveText('X-MAS CRACKERS');
  const nivel = await page.evaluate(() => FB.BUILTIN_PACK.levels.find(l => l.id === 'builtin-aq05'));
  await jugar(page, nivel);
  const r = await page.evaluate(() => {
    const G = FB.G, colores = new Set();
    for (const m of G.crates.values()) m.traverse(o => { if (o.isMesh && o.material.name === 'bloque') colores.add(o.material.color.getHexString()); });
    const nombres = o => { const n = []; o.traverse(x => n.push(x.name)); return n; };
    const jefe = G.enemies.find(e => e.boss), elfo = G.enemies.find(e => e.type === 'chaser');
    return {
      colores: colores.size, muros: G.L.skins.blocks.wallStyle,
      caraRecortada: G.player.mesh.userData.parts.card.userData.cutout,   // Aquila usa la tarjeta por defecto
      jefe: nombres(jefe.mesh).filter(n => n.startsWith('acc_')).sort(),
      elfo: nombres(elfo.mesh).some(n => n === 'acc_caramelo_cara'),
      traje: nombres(G.player.mesh).some(n => n === 'traje_casual'),
    };
  });
  expect(r.colores).toBeGreaterThan(2);
  expect(r.muros).toBe('nieve');
  expect(r.caraRecortada).toBe(false);
  expect(r.jefe).toEqual(expect.arrayContaining(['acc_jefe', 'acc_jefe_cara', 'acc_jefe_traje']));
  expect(r.elfo && r.traje).toBe(true);
  await avanzar(page, 2);
  expect(errores).toEqual([]);
});
