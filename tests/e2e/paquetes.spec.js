// Paquetes de personalización: el juego con el paquete neutro (base) y con el de por defecto (frikimalismo)
import { test, expect } from './base.js';
import { abrirJuego, vigilarErrores, jugar, estado, avanzar } from './ayuda.js';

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
  await expect(aviso.getByRole('link')).toHaveText(['Frikimalismo', 'X-mas Crackers', 'Space Wars', 'Base']);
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

/* ---------- El paquete de personalización solo se elige en la dirección ---------- */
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

test('Configuración no tiene apartado de paquete de personalización: ni elegir, ni descargar, ni cargar otro', async ({ page }) => {
  const errores = vigilarErrores(page);
  await abrirJuego(page);
  await page.locator('#btnConfig').click();
  await expect(page.locator('#config')).toBeVisible();
  await expect(page.locator('#gamePackList, #gamePackIn, #btnGamePackImport, #lnkPaked')).toHaveCount(0);
  await expect(page.locator('#config a[href*="paked.html"]')).toHaveCount(0);
  const texto = await page.locator('#config').innerText();
  expect(texto).not.toMatch(/importar paquete|exportar \.paquete\.zip|usar este paquete|pakEd/i);
  // Los otros dos tipos sí están, con su nombre
  await expect(page.locator('#config')).toContainText('Caras y paquetes de caras');
  await expect(page.locator('#config')).toContainText('Paquetes de niveles');
  expect(errores).toEqual([]);
});

test('un paquete guardado en el navegador (como hace PakEd) se abre solo con su id en la dirección', async ({ page }) => {
  const errores = vigilarErrores(page);
  await abrirJuego(page);
  const zip = (await paqueteDePrueba()).buffer.toString('base64');
  await page.evaluate(async b64 => {
    const { leerPaqueteZip } = await import('/js/core/paquetes-zip.js');
    const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    const p = await leerPaqueteZip(new File([bytes], 'prueba.paquete.zip', { type: 'application/zip' }));
    await FB.Store.putPack({ id: p.id, datos: p.datos, archivos: p.archivos });
  }, zip);
  // Sigue con el de la dirección: guardarlo no lo pone en uso
  await page.reload();
  await page.waitForFunction(() => window.FB?.listo === true, null, { timeout: 45_000 });
  expect(await page.evaluate(() => FB.Pack.id)).toBe('frikimalismo');

  await abrirJuego(page, 'paquete=prueba-e2e');
  expect(await page.evaluate(() => FB.Pack.capas)).toEqual(['base', 'prueba-e2e']);
  await expect(page.locator('#logoTitle')).toHaveText('PRUEBA E2E');
  await expect(page.locator('#btnPlay')).toContainText('¡Vamos!');
  await expect(page).toHaveTitle(/^Juego de Prueba/);
  expect(await page.locator('#logoImg').getAttribute('href')).toMatch(/^blob:.*#logo\.svg$/);
  // Su tema.css se aplica, y su url() relativa apunta al archivo del paquete
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--tema-2').trim())).toBe('#00aa00');
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('#menu .card')).backgroundImage)).toMatch(/blob:.*#fondo\.svg/);
  expect(await page.evaluate(() => FB.ENEMY_TYPES.wander.name)).toBe('Zombi');
  expect(errores).toEqual([]);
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

test('?paquete=spacewars: hereda de frikimalismo, muros de estructura, contenedores girados y la ropa de cada personaje', async ({ page }) => {
  const errores = vigilarErrores(page);
  await abrirJuego(page, 'paquete=spacewars');
  expect(await page.evaluate(() => FB.Pack.capas)).toEqual(['base', 'frikimalismo', 'spacewars']);
  const nivel = await page.evaluate(() => FB.BUILTIN_PACK.levels.find(l => new Set(l.enemies.map(e => e.type)).size >= 3));
  await jugar(page, nivel);
  const r = await page.evaluate(() => {
    const G = FB.G, nombres = new Set(), giros = [];
    FB.MODELS.muro.traverse(o => { if (o.isMesh) nombres.add(o.name); });
    let lado = 0;
    for (const m of G.crates.values()) {
      giros.push(m.rotation.y);
      m.traverse(o => { if (o.isMesh) { o.geometry.computeBoundingBox(); lado = o.geometry.boundingBox.max.x - o.geometry.boundingBox.min.x; } });
    }
    // Ropa: la imagen del material 'ropa' del cuerpo de cada personaje
    const ropa = mesh => { let src = null; mesh.getObjectByName('cuerpo').traverse(o => { if (o.isMesh && !src) src = o.material.map?.image?.src; }); return src?.split('/').pop(); };
    const enemigos = Object.fromEntries(G.enemies.map(e => [e.type, ropa(e.mesh)]));
    const piezas = [];
    G.player.mesh.traverse(o => piezas.push(o.name));
    return { muro: [...nombres], lado, giros, jugador: ropa(G.player.mesh), enemigos, piezas };
  });
  expect(r.muro.every(n => n.startsWith('muro_estructura'))).toBe(true);
  expect(r.lado).toBeCloseTo(0.72, 2);
  // Caben en su casilla al girar (como mucho 15°) y no van todas igual
  expect(Math.max(...r.giros.map(Math.abs))).toBeLessThanOrEqual(Math.PI / 12 + 1e-6);
  expect(new Set(r.giros.map(g => g.toFixed(3))).size).toBeGreaterThan(5);
  // El cuerpo de Kenney, con las piezas que anima el juego y la ropa de cada uno
  expect(r.piezas).toEqual(expect.arrayContaining(['cuerpo', 'piernaI', 'piernaD', 'brazoI', 'brazoD', 'antebrazoI', 'antebrazoD']));
  expect(r.jugador).toBe('adventurer.png');
  expect(r.enemigos).toEqual({ wander: 'skater-masculine.png', chaser: 'cyborg-feminine.png', bomber: 'skater-feminine.png' });
  await avanzar(page, 2);
  expect(errores).toEqual([]);
});
