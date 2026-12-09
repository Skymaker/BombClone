# Plan: BombClone — sin editor interno y con paquetes de personalización

Punto de partida: la base copiada de FrikimalismoGAME (commit `560a2da`). Tres páginas autónomas
(`juego.html` 4550 líneas, `editor.html` 1767, `caras.html` 1317), sin paso de compilación, Three.js por CDN,
datos del usuario en IndexedDB (`frikibomber`: `levels`, `assets`, `meta`).

Objetivos:

1. **Quitar el editor de niveles integrado.** Al final se redactan las especificaciones de un editor separado.
2. **Sacar fuera todo lo personalizable** para poder montar *paquetes* (temática, marca, contenido) sin tocar el motor.

Principio rector: **el motor no sabe nada de Frikimalismo.** Todo lo que hoy es «Frikibomber» (nombre, logo,
Opinólogo/Spoiler/Troll, MX Dollars, Temporada 1, estilo Cómic…) pasa a ser el paquete `frikimalismo`, uno más.

---

## Inventario: qué es personalizable hoy y dónde está

| Área | Dónde está ahora (juego.html) | Notas |
|---|---|---|
| Identidad | `<title>`, meta `apple-mobile-web-app-title`, logo SVG con PNG base64 (≈l.327-339), lema «Si no funciona, no lo toques», `manifest.webmanifest` | El logo es una bomba con el logo de Frikimalismo FM incrustado |
| Tema visual | CSS `:root` (`--accent`, `--panel`…), bloque «Tema Cómic» (`--comicY`, `--comicFont`…), fuentes Google (Bangers, Lilita One) | `editor.html` y `caras.html` tienen su propia copia |
| Textos | Todo el HTML de menús, `GOAL_TEXT`, `VICTORY_MODES`, ayuda (`DESC` l.4316), toasts, banner «MX Dollars» | Solo en español, mezclado con el código |
| Enemigos | `ENEMY_TYPES` (nombre, icono, desc, color, velocidad, vida, puntos), `ENEMY_ACC` (accesorio del modelo) | Nombre y aspecto van pegados al comportamiento (`wander`/`chaser`/`bomber`/`boss`) |
| Jefe | Constantes `BOSS_*`, `BOSS_DUD_ITEMS`, `BOSS_HOURGLASS_TIME`, `makeStaffMic` | Ajustes de dificultad + accesorio propio |
| Objetos | `ITEM_TYPES`, `SPECIAL_ITEMS` (nombre, icono, color, puntos, `burns`) | `coin` = «MX Dollar» |
| Reglas | `DEFAULT_RULES`, `UPGRADES` (pesos), `ENEMY_IGNORE`, `ENEMY_FOV`, `ENEMY_SIGHT`, `KICK_SPEED`… | Algunas son de diseño de juego, otras de afinado del motor |
| Personajes | `PLAYER_COLOR`, `COSTUMES`, `DEFAULT_COSTUME`, `FACE_STYLES`, emblema del pecho (`EMBLEM`) | Trajes «Superhéroe» y «Locutor» con guiños |
| Modelos 3D | `modelos/*.glb` cargados por nombre fijo (`MODEL_NAMES`) + `PROC_MODELS` de reserva | Ruta fija `modelos/${name}.glb` |
| Muros | `WALL_STYLES` (basalto, mármol) con generadores procedurales | Añadir piedra = tocar código |
| Iconos | `ICONS` (≈70 SVG en línea) | Duplicado en las tres páginas |
| Sonido | `Sfx` sintetizado con WebAudio (tonos fijos) | Sin archivos de audio |
| Fondos | `BG_BUILTIN` (`fondos/comic.webp`), `BG_DEFAULT_COLOR` | |
| Niveles | `BUILTIN_PACK` «Temporada 1» (11 niveles, ≈200 líneas en el código) | Ids `builtin-fb01…11` |
| Caras | `caras.html`; paquetes de caras en IndexedDB (`meta 'facePacks'`), marca PNG `Frikibomber` | Sin reparto por defecto incluido |
| Claves técnicas | `DB_NAME 'frikibomber'`, `localStorage fb*`, mensajes `frikibomber-preview`, extensión `.frikibomber.zip` | **No** se tocan sin migración: perderíamos los datos guardados |

Duplicación: la capa de datos (formato de nivel, IndexedDB, `.zip`, iconos, paquetes de caras) está copiada a mano en
las tres páginas. Hay que acabar con eso antes de extraer nada, o habría que extraerlo tres veces.

---

## Pruebas automáticas

Hoy no hay ninguna. Se montan en la fase 0, **antes de mover código**, para que cada fase se haga con red.
Las herramientas solo se usan en desarrollo (`package.json` con `devDependencies`); el juego publicado sigue siendo
estático, sin compilar y sin `node_modules`.

Dos niveles:

**1. Pruebas unitarias — `node --test`** (el ejecutor de pruebas de Node, sin dependencias extra; Node 24 ya está
instalado). Prueban los módulos de `js/core/`, que por eso **no pueden tocar el DOM ni Three.js**: solo datos y
cálculos. Carpeta `tests/unit/`.

- `datos`: `normalizeLevel` (casillas raras, tamaños irregulares, enemigos fuera del mapa o sobre muros, jefe que no
  cabe en 2×2, objetos repetidos en una casilla, `gem` → `coin`, objetivo desconocido → por defecto).
- `zip`: exportar → importar un nivel y un grupo da lo mismo (con `jszip` de npm y assets falsos).
- `Store`: guardar, leer, borrar y migraciones de IndexedDB con `fake-indexeddb`; en especial, que subir `DB_VER`
  no pierde `levels`, `assets` ni `meta`.
- `dificultad`: los 11 niveles de «Temporada 1» dan **exactamente** la dificultad y el tiempo que figuran hoy en el
  README (20, 26, 31… 74). Es la prueba de no regresión más barata y más sensible.
- `paquetes` (fase 2 en adelante): validación del esquema, fusión `base` ← paquete ← nivel ← usuario, `hereda` en
  cadena y ciclos, rutas que se salen de la carpeta del paquete (`../`), tipos que faltan.
- `textos` (fase 3): todas las claves que usa el código existen en `es.json` y no sobra ninguna.

**2. Pruebas en navegador — Playwright** (Chromium sin ventana; WebGL por software). Carpeta `tests/e2e/`.
Playwright arranca el servidor estático él solo (`webServer` en `playwright.config.js`, puerto propio).

- **Humo**: abrir `juego.html` sin errores de consola, con el menú y el carrusel visibles; abrir `caras.html`.
- **Partida guiada**: abrir `juego.html?level=<id>` con un nivel de prueba pequeño y fijo (`tests/fixtures/`),
  y usar `window.FB` para poner una bomba junto a un bloque, esperar la explosión y comprobar el estado del tablero,
  los objetos revelados, la muerte del jugador por su propia llama, ganar al llegar a la salida y el resumen final.
- **Niveles incluidos**: cada nivel del paquete carga, monta la escena y no lanza errores (sin jugarlo entero).
- **Importar/exportar**: subir un `.zip` de nivel y un `.niveles.zip` por el `<input type=file>` y verlos en la lista.
- **Paquetes** (fases 3-4): el juego arranca con `?paquete=base` y con `?paquete=frikimalismo`; con `base`, ningún
  texto de la página contiene «Frikimalismo», «Opinólogo», «MX Dollar»…
- **Visor** (fase 5): `?preview=1` responde al protocolo `postMessage` documentado.
- **Capturas de referencia** (`toHaveScreenshot`) del menú y de un nivel en vista general, con margen de tolerancia:
  avisan si el cambio de tema o de modelos altera el aspecto sin querer. Se regeneran a propósito cuando el cambio es buscado.

**Preparar el juego para probarlo** (cambios pequeños en el código):

- Semilla para el azar: `?semilla=N` hace deterministas las mejoras aleatorias y las decisiones de los enemigos
  (hoy usan `Math.random`), para que una partida guiada salga siempre igual.
- `window.FB` se amplía con lo necesario para las pruebas (pasar el tiempo, mover al jugador a una casilla, leer el
  estado) y con un indicador `FB.listo` cuando el menú o el nivel han terminado de cargar.
- Los nombres de los tipos de prueba no dependen del paquete activo (se usan los ids, no los textos).

**Cuándo se ejecutan**:

- `npm test` (unitarias, segundos) y `npm run test:e2e` (navegador, un par de minutos).
- GitHub Actions en cada push y pull request: unitarias + navegador; guarda el informe de Playwright y las capturas
  que fallen.
- Lo que no se automatiza: la realidad aumentada (WebXR en Android real), la cámara de `caras.html` y la
  sensación de juego. Esos tres quedan en una lista corta de comprobación manual (`docs/PRUEBAS.md`).

---

## Fase 0 — Preparar el terreno (sin cambios visibles)

**Estado: hecha** (2026-12-07). 34 pruebas unitarias y 37 en navegador; ver [docs/PRUEBAS.md](docs/PRUEBAS.md).
Desviaciones respecto a lo previsto:
- Módulos: `js/core/` (`util`, `catalogo`, `nivel`, `almacen`, `zip`, `dificultad`, `iconos`), `js/web/`
  (`navegador`, `iconos`, `caras-dibujo`, lo que necesita el DOM) y `js/contenido/temporada1.js`.
- `editor.html` conserva su copia de la capa de datos: se borra en la fase 1, no merecía la pena migrarlo.
- Las pruebas guardan Three.js, JSZip y las fuentes en `tests/.cache-red/` para no depender del CDN.
- Hallazgo: el nivel 4 tenía dos monedas en la misma casilla; el juego ya descartaba una al cargarlo. Se ha quitado
  la repetida de los datos (no cambia nada en la partida).

Objetivo: poder mover piezas sin romper nada.

- **Primero, las pruebas** sobre el código tal como está (ver «Pruebas automáticas»): `package.json`, Playwright,
  pruebas de humo, partida guiada, niveles incluidos, importar/exportar y capturas de referencia. Las unitarias de
  dificultad se escriben ya contra `window.FB.levelDifficulty` desde el navegador y pasan a `node --test` en cuanto
  exista `js/core/dificultad.js`. Semilla `?semilla=N` y ampliación de `window.FB`. GitHub Actions.
- Crear `js/` con **módulos ES nativos** (sin bundler: sigue funcionando con `python -m http.server` y GitHub Pages):
  - `js/core/datos.js`: formato de nivel, `normalizeLevel`, `Store` (IndexedDB), `.zip`, grupos de niveles.
  - `js/core/iconos.js`: `ICONS`, `ic`, `hydrateIcons`, `iconImg`.
  - `js/core/caras.js`: paquetes de caras, dibujo de tarjeta/recortada (lo que comparten juego y caras).
  - `js/core/dificultad.js`: `estimateLevelTime`, `levelDifficulty` (lo usará también el editor externo).
- `juego.html` y `caras.html` importan esos módulos en lugar de llevar su copia.
- Pruebas unitarias de los módulos nuevos (`datos`, `zip`, `Store`, `dificultad`).
- `docs/PRUEBAS.md`: cómo ejecutar las pruebas y la lista manual corta (AR, cámara, sensación de juego).
- Criterio de hecho: todas las pruebas pasan antes y después de mover el código (las capturas, sin diferencias);
  ningún bloque de código duplicado entre páginas.

## Fase 1 — Retirar el editor interno

**Estado: hecha** (2026-12-07). `editor.html` borrado y sin accesos en el juego; el visor `?preview=1` se conserva
(con su prueba en `tests/e2e/visor.spec.js`). Además, con `?prueba` el juego dibuja uno de cada 15 fotogramas: con el
WebGL por software a 60 fps las pruebas en paralelo se quedaban sin CPU y fallaban por tiempo.

- Borrar `editor.html` (queda en el historial de git como referencia para la fase 5).
- `juego.html`:
  - Quitar el botón «Editor» de Configuración (l.376), «Editar este nivel» de la pausa (`#btnEditCur`, l.419 y l.4241)
    y el lápiz de cada nivel en la lista (l.4115).
  - Reescribir los avisos «créalos con el editor…» (l.4125, l.4191) → «impórtalos».
  - Modo vista previa (`?preview=1`, `startPreview`, `body.preview`, mensajes `frikibomber-preview`): **se conserva**
    pero se documenta como API del visor para el editor externo (ver decisión D2). Si se decide quitarlo, también
    `G.state === 'preview'`, `PV` y las ramas `preview` de `startLevel`.
  - `IS_DESKTOP` se queda (decide teclado vs. joystick); solo deja de significar «hay editor».
- `caras.html`: quitar enlaces al editor si los hay.
- README: quitar la sección «Editor», actualizar la lista de archivos y la línea «Probar en local».
- `levelDifficulty` sigue en el juego (Configuración muestra la dificultad de cada nivel).
- Pruebas: una prueba en navegador comprueba que no hay ningún enlace a `editor.html` ni botón de editar (en vista
  de ordenador y de móvil); se actualizan las capturas de Configuración y de la pausa.
- Criterio de hecho: `grep -i editor` solo encuentra referencias al futuro editor externo; importar niveles sigue
  siendo la vía para meter niveles propios; todas las pruebas pasan.

## Fase 2 — Definir el formato de paquete

**Estado: hecha** (2026-12-07). Esquema en [docs/paquete.schema.json](docs/paquete.schema.json); validador, fusión,
herencia y carga en `js/core/paquetes.js`; paquete neutro [paquetes/base/](paquetes/base/paquete.json); pruebas en
`tests/unit/paquetes.test.js` con paquetes válidos e inválidos en `tests/fixtures/paquetes/`. Sobre el borrador de
abajo: `paquetes/index.json` es una lista `[{id, ruta}]` y el primero es el de por defecto; `trajes`, `muros` y `fondos`
son listas con `id` que se fusionan por id (los objetos, campo a campo; el resto de listas, como `niveles`, se
sustituyen); un valor que sigue siendo un hueco de la plantilla (`"[…]"`) es un error.

**Plantilla**: [paquetes/vacio/](paquetes/vacio/LEEME.md) es un paquete vacío con todo lo personalizable entre corchetes
(`"[NOMBRE DEL JUEGO]"`) y el formato detallado campo a campo; `tests/unit/paquete-vacio.test.js` comprueba que no le
falta nada de lo que tiene el juego. Es la referencia del formato mientras se completa esta fase.

Un **paquete** es una carpeta (o un `.paquete.zip`) con un `paquete.json` y sus archivos:

```
paquetes/
  index.json                  # lista de paquetes servidos con el juego: [{id, ruta}]
  base/                       # neutro, sin marca: lo que usa el motor si falta algo
  frikimalismo/
    paquete.json
    textos/es.json
    tema.css                  # variables CSS y reglas propias (estilo Cómic)
    logo.svg | logo.png
    fondos/comic.webp
    modelos/*.glb
    iconos/*.svg              # opcional: sustituye o añade iconos
    sonidos/*.ogg             # opcional
    niveles/temporada-1/      # mismo formato que .niveles.zip
    caras/                    # mismo formato que .caras.zip (reparto por defecto)
```

Esquema de `paquete.json` (versión 1, borrador):

```jsonc
{
  "formato": "paquete-juego", "version": 1,
  "id": "frikimalismo", "nombre": "Frikibomber", "motorMinimo": "1.0",
  "hereda": "base",                         // se fusiona encima de otro paquete
  "identidad": { "titulo": "FRIKIBOMBER", "lema": "Si no funciona, no lo toques", "logo": "logo.svg" },
  "tema":      { "css": "tema.css", "fuentes": ["https://fonts.googleapis.com/…Bangers…"] },
  "textos":    { "es": "textos/es.json" },
  "reglas":    { /* DEFAULT_RULES, pesos de mejoras aleatorias */ },
  "jugador":   { "color": "#ffb703", "traje": "hero", "trajes": { "hero": {"nombre": "Superhéroe", "icono": "hero"} } },
  "enemigos": {
    "wander": { "comportamiento": "vagabundo",   "nombre": "Opinólogo", "desc": "…", "icono": "speech",
                "color": "#e76f51", "velocidad": 1.9, "vida": 1, "puntos": 100, "accesorio": "opinologo" },
    "boss":   { "comportamiento": "jefe", "tam": 2, "ajustes": { "oleada": 10, "alcance": 8, "fogueo": 0.35 } }
  },
  "objetos":   { "coin": { "nombre": "MX Dollar", "icono": "cash", "color": "#8ac926", "puntos": 100,
                           "quema": false, "aviso": "MX Dollars" } },
  "modelos":   { "personaje": "modelos/personaje.glb", "muro": "modelos/muro.glb" },
  "muros":     { "basalto": { "modelo": "modelos/muro.glb", "nombre": "Basalto" } },
  "fondos":    [{ "id": "comic", "nombre": "Cómic", "imagen": "fondos/comic.webp" }],
  "sonidos":   { "explosion": "sonidos/boom.ogg" },   // lo que falte usa el sintetizador
  "niveles":   ["niveles/temporada-1"],
  "caras":     "caras"
}
```

Reglas del formato:

- **Separar comportamiento de presentación.** El motor ofrece comportamientos fijos (`vagabundo`, `perseguidor`,
  `bombardero`, `jefe`) y efectos de objeto fijos (`puntos`, `bomba+1`, `alcance+1`, `velocidad`, `patada`,
  `atravesar`, `escudo`, `vida`, `llave`, `tiempo+N`). El paquete declara sus tipos y los asigna a esos
  comportamientos/efectos. Un paquete puede tener, p. ej., dos enemigos distintos con el mismo comportamiento.
- Los ids `wander`, `chaser`, `bomber`, `boss`, `coin`… se mantienen en el paquete por defecto para que los niveles
  ya guardados sigan valiendo.
- **Orden de fusión:** motor (`base`) ← paquete (y sus `hereda`) ← nivel (`skins`, `rules`) ← ajustes del usuario.
- Todo es opcional salvo `formato`, `version` e `id`: lo que falta sale del paquete `base`.
- Rutas relativas a la carpeta del paquete; nada de código ejecutable (ni JS en el paquete: solo datos, CSS e imágenes),
  para poder importar paquetes de terceros sin riesgo. `tema.css` se limita a variables y selectores del juego.
- Escribir el esquema en `docs/paquete.schema.json` y un validador en `js/core/paquetes.js`.
- Pruebas unitarias del validador y de la fusión con paquetes de ejemplo válidos e inválidos (`tests/fixtures/paquetes/`).

## Fase 3 — Extraer el contenido al paquete `frikimalismo`

**Estado: hecha** (2026-12-07). `js/web/paquete.js` carga el paquete activo antes que nada (`?paquete=<id>`; desde el
2026-12-07 es obligatorio: sin él, «Falta Paquete de Personalización») y rellena los catálogos de `js/core/catalogo.js`; la IA, los objetos y la dificultad van por
`comportamiento`/`efecto`; textos con `t()` y `data-t`; tema, fuentes, logo, fondos, modelos, muros y niveles salen del
paquete; `modelos/`, `fondos/` y la Temporada 1 están en `paquetes/frikimalismo/`. Las capturas con `frikimalismo` y la
dificultad de los 11 niveles no cambian; hay pruebas en navegador con `?paquete=base` y una prueba unitaria con el
criterio de hecho (nada de la marca en `juego.html`, `caras.html` ni `js/`). Diferencias con lo previsto:
- Textos: pasan a `textos/es.json` los de la plantilla (menús, ayuda, objetivos, avisos de la partida, fin, AR). Los
  demás textos de interfaz (lista de niveles, errores de importar/exportar, nombres de la dificultad…) siguen en el
  código, en español: no son de la marca; quedan para cuando haga falta traducir.
- Caras (paso 10): la marca PNG pasa a `CaraJuego` (se siguen leyendo las `Frikibomber`), pero el reparto por defecto en
  el paquete (campo `caras`) queda reservado: el juego aún no lo lee.
- Los niveles de un paquete no pueden llevar assets propios (su `assets.json` se ignora).
- Los modelos hechos por código de reserva conservan sus piezas (`acc_opinologo`, `acc_spoiler`, `acc_troll`…): el
  paquete `base` las usa con sus propios nombres de enemigo.
- `manifest.webmanifest` sigue en la raíz (uno por publicación, como estaba previsto en la fase 4).

Cada paso deja el juego funcionando y se prueba con la lista de la fase 0.

1. **Cargador de paquetes** (`js/core/paquetes.js`): lee `paquetes/index.json`, carga el activo, fusiona con `base`,
   valida y expone un objeto `Pack` de solo lectura. El arranque espera a `Pack` antes que a `modelsReady`.
2. **Catálogos**: `ENEMY_TYPES`, `ITEM_TYPES`, `SPECIAL_ITEMS`, `DEFAULT_RULES`, `UPGRADES`, `BOSS_*`, `COSTUMES`,
   `PLAYER_COLOR` pasan a leerse de `Pack`. El código de IA pasa a indexarse por `comportamiento`, no por id.
   `normalizeLevel` valida contra los tipos del paquete activo (si un nivel usa un tipo desconocido: se avisa y se
   descarta, como ahora).
3. **Textos**: sacar todas las cadenas a `textos/es.json` con una función `t('clave', {vars})`. El HTML usa
   `data-t="clave"`. Esto deja preparada la traducción, aunque solo haya español.
4. **Identidad y tema**: título, lema, logo y `--variables` vienen del paquete; el bloque «Tema Cómic» se mueve a
   `paquetes/frikimalismo/tema.css`. El paquete `base` lleva un tema sobrio. `caras.html` usa el mismo tema.
5. **Modelos y muros**: `MODEL_NAMES` → mapa del paquete; `WALL_STYLES` → `muros` del paquete (los generadores
   procedurales quedan en el motor como reserva). Mover `modelos/` a `paquetes/frikimalismo/modelos/`
   (y `modelos/LEEME.md` a `docs/MODELOS.md`, válido para cualquier paquete).
6. **Iconos**: el motor trae los de interfaz; el paquete puede añadir o sustituir los de enemigos y objetos.
7. **Sonido**: `Sfx` admite archivos por evento; sin archivo, sigue el sintetizador.
8. **Fondos**: `BG_BUILTIN` sale del paquete.
9. **Niveles**: `BUILTIN_PACK` → `paquetes/frikimalismo/niveles/temporada-1/` en formato `.niveles.zip`
   desempaquetado. Ids `builtin-fb01…` se conservan (récords y «último nivel» guardados).
10. **Caras**: reparto por defecto opcional en el paquete; la marca PNG `Frikibomber` pasa a ser genérica
    (se siguen leyendo las antiguas).
11. **Claves técnicas**: `DB_NAME`, `localStorage` y extensiones se dejan como están; se documenta que son del
    motor, no de la marca. Si algún día se renombran, con migración.

Pruebas en esta fase: tras cada paso, toda la batería (la dificultad de los 11 niveles y las capturas con
`frikimalismo` deben quedar idénticas: la extracción no debe cambiar nada visible). Al terminar se añaden la prueba
de textos y las pruebas en navegador con `?paquete=base`.

Criterio de hecho: `grep -iE "frikimalismo|opinólogo|mx dollar|maximus|temporada"` en `juego.html` y `js/` no
encuentra nada (también como prueba automática); borrar `paquetes/frikimalismo/` deja un juego neutro que funciona
con el paquete `base`.

## Fase 4 — Gestionar paquetes desde el juego

**Estado: hecha** (2026-12-07). Configuración → **Paquete**: los incluidos y los importados, con usar (recarga la
página), exportar `.paquete.zip` y borrar (los importados). Importar valida el paquete, descarta lo que no son datos,
estilos o recursos (`.js`, `.html`…), comprueba que estén todos los archivos que nombra y lo carga de prueba
(herencia, textos, niveles) antes de guardarlo. IndexedDB pasa a la versión 2 con el almacén `packs` (la migración solo
lo crea). Los archivos de un paquete importado se sirven como URL `blob:` (también las `url()` de su `tema.css`). Los
niveles importados y exportados guardan `paquete: { id, comportamientos, efectos }`; con otro paquete, cada tipo que no
exista se cambia por el que tiene el mismo comportamiento/efecto, o se quita, y se avisa. Pruebas: `migracion`,
`paquetes-zip` (unitarias) y `paquetes.spec.js` (navegador).

- Configuración → **Paquete**: elegir entre los servidos (`paquetes/index.json`) y los importados.
- **Importar / exportar** `.paquete.zip` (se guardan en IndexedDB, nuevo almacén `packs`: subir `DB_VER` a 2 con
  migración que no toque `levels`/`assets`/`meta`).
- `?paquete=<id>` en la URL dice cuál se usa. Cambio posterior (2026-12-07): es obligatorio, no hay paquete por defecto ni
  se recuerda el elegido; sin él la página muestra «Falta Paquete de Personalización» y no arranca.
- Al cambiar de paquete: recargar la página (más simple y seguro que reconstruir en caliente).
- Los niveles propios guardan el `paquete` con el que se crearon; si se juegan con otro, los tipos que no existan se
  sustituyen por su comportamiento equivalente o se avisa.
- `manifest.webmanifest` es estático: cada publicación con marca propia lleva el suyo (documentarlo).
- Pruebas: migración `DB_VER` 1 → 2 con datos de la versión 1 (unitaria, `fake-indexeddb`); en navegador, importar un
  `.paquete.zip`, elegirlo, recargar y ver su título; exportarlo y volver a importarlo; rechazar un paquete inválido.

## Fase 5 — Especificaciones del editor de niveles separado

**Estado: hecha** (2026-12-07). [docs/ESPEC-EDITOR.md](docs/ESPEC-EDITOR.md), con los esquemas
[nivel.schema.json](docs/nivel.schema.json) y [grupo-niveles.schema.json](docs/grupo-niveles.schema.json) (una prueba
comprueba que describen los niveles y grupos de los paquetes). Quedan anotados como pendientes en el juego, para
cuando se haga el editor: el visor desde otro origen (`?preview=1&origen=…`, versión `v` del protocolo, assets en el
mensaje) y `juego.html?nivel=<url>` para probar sin importar.

Entregable: `docs/ESPEC-EDITOR.md` (+ esquemas JSON). Contenido:

- **Alcance**: aplicación independiente (otro repo o carpeta), solo escritorio, que produce niveles y paquetes de
  niveles para cualquier paquete de personalización.
- **Entradas**: el `paquete.json` de destino (para conocer enemigos, objetos, muros, modelos y reglas disponibles).
- **Salidas**: `level.json` / `.zip` de nivel y `.niveles.zip` (formato actual, documentado con esquema), y la
  posibilidad de editar la carpeta `niveles/` de un paquete.
- **Funciones** (las del editor actual, como punto de partida): pintar terreno, jugador, enemigos, objetos y salida;
  goma y clic derecho; tamaño 5–41, patrón clásico, bloques al azar, esconder objetos; pestaña de reglas y ajustes por
  enemigo; aspecto (caras, colores, imágenes, `.glb`) y gestor de assets; deshacer/rehacer; dificultad y tiempo
  necesario en vivo (reutilizando `js/core/dificultad.js`); avisos de validación.
- **Vista 3D y «Probar»**: contrato con el juego — `juego.html?preview=1` en un iframe con el protocolo `postMessage`
  documentado (mensajes, versiones, origen permitido) y `juego.html?nivel=<url>` o importación directa para probar
  (el editor externo no comparte IndexedDB si está en otro origen).
- **Código compartido**: `js/core/datos.js`, `dificultad.js`, `iconos.js` y `paquetes.js` como dependencias
  versionadas (copiadas o por URL fija), para que ambas apps validen igual.
- **Pruebas que debe traer el editor**: que lo que exporta pasa el validador de `js/core/` y lo abre el juego (prueba
  en navegador que lo importe y lo juegue con la partida guiada); que su dificultad coincide con la del juego.
- **Referencia**: `editor.html` en el commit `560a2da`.

---

## Decisiones abiertas (con recomendación)

- **D1. Paquete `base` neutro vs. solo `frikimalismo`.** Recomendado: `base` neutro. Obliga a que el motor no dependa
  de la marca y sirve de plantilla para paquetes nuevos.
- **D2. Modo vista previa.** Recomendado: conservarlo como API del visor para el editor externo; cuesta poco y evita
  reimplementar el render en el editor.
- **D3. Estructura de código.** Recomendado: módulos ES sin bundler (mantiene el despliegue estático actual).
- **D4. Idiomas.** Recomendado: extraer los textos ahora con `t()` aunque solo haya español.
- **D5. `caras.html`.** No es el editor de niveles: se queda, pero adopta el tema y el cargador de paquetes.

## Riesgos

- **Datos guardados**: niveles en IndexedDB con `skins` que apuntan a assets y tipos `wander/chaser/…`. Mantener ids y
  `DB_NAME`; cualquier cambio de esquema, con migración y probado con una copia de datos reales.
- **Rendimiento del arranque**: cargar `paquete.json`, textos y CSS añade peticiones; cargar en paralelo con los
  modelos y mantener los modelos procedurales de reserva.
- **Seguridad** de paquetes importados: solo datos; nada de `innerHTML` con textos del paquete sin `esc()`; CSS
  restringido.
- **Pruebas frágiles en navegador**: WebGL por software y tiempos variables. Se mitiga con la semilla, avanzando el
  tiempo desde `window.FB` en lugar de esperar y con tolerancia en las capturas. Si una prueba falla de forma
  intermitente, se arregla o se quita; no se deja reintentando.
- **Lo que no cubren las pruebas**: AR, cámara y sensación de juego (lista manual en `docs/PRUEBAS.md`).

## Orden y tamaño estimado

| Fase | Depende de | Tamaño |
|---|---|---|
| 0. Pruebas + módulos compartidos | — | Medio-grande |
| 1. Quitar editor | 0 (o en paralelo, es pequeña) | Pequeño |
| 2. Formato de paquete | — | Pequeño (documento + esquema) |
| 3. Extraer contenido | 0, 2 | Grande (11 pasos) |
| 4. Gestión de paquetes | 3 | Medio |
| 5. Especificación del editor | 1, 2, 3 | Medio (documento) |

## Después del plan — PakEd, editor de paquetes

**Estado: hecho** (2026-12-07). `paked.html` edita un paquete de personalización con formularios, sin tocar el JSON:
trabaja sobre una capa (el `paquete.json` y sus archivos) y enseña lo heredado como sugerencia; un campo vacío vuelve a
heredarse. Cubre todo el formato salvo `caras` (reservado): ficha, identidad, tema (variables, fuentes, CSS e imágenes
para el CSS), textos, reglas y mejoras, jugador y trajes, enemigos, objetos, modelos, muros, fondos, iconos, sonidos,
niveles y un editor del `paquete.json` tal cual. Comprueba con `validarPaquete`, los archivos que faltan y la carga
completa con herencia (`cargarPaquete`); exporta `.paquete.zip`, guarda en IndexedDB (como un importado) y lo prueba en
un iframe con `juego.html?paquete=<id>`. El borrador se guarda en IndexedDB (`meta 'pakedBorrador'`).

- Código: `paked.html`, `js/core/paked.js` (sin DOM, con pruebas) y `js/web/fuentes-paquetes.js` (de dónde salen los
  paquetes en el navegador; lo comparten el juego y PakEd).
- Los niveles no se editan aquí (eso es el editor de niveles de la fase 5): se añaden grupos desde un `.niveles.zip` o
  desde los niveles propios del juego. Las imágenes y modelos propios de un nivel no pueden ir en un paquete.
- Quitar o desactivar lo heredado (2026-12-08): la fusión no borra, así que se marca y `filtrarPaquete` lo quita tras
  fusionar: trajes `quitar` (no el básico) y `seleccionable`, enemigos y objetos `incluir`, fondos `usar`, modelos y
  muros `usarGlb`. PakEd carga lo heredado sin filtrar (`filtrar: false`) para enseñarlo con sus marcas.
- Modelos hechos con código (2026-12-08): los modelos de `base` pasan de `PROC_MODELS` (código en juego.html) a
  `.json` en `paquetes/base/modelos/` (formato `modelo-codigo`, docs/MODELOS.md), que monta `js/web/modelo-codigo.js`.
  Montan lo mismo que el código de antes (mismos vértices, materiales y nombres; las capturas no cambian). Un modelo
  puede tener `.json` y `.glb` a la vez. En PakEd, una pestaña por pieza: copiar el heredado, colores, instrucciones,
  `.glb` y vista 3D. Los muros siguen hechos con código en el juego (texturas horneadas).
