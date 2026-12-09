# Especificación del editor de niveles (aplicación separada)

El juego ya no trae editor (fase 1 del [plan](../PLAN.md)). Este documento describe el editor externo: qué lee, qué
escribe, qué tiene que hacer y cómo habla con el juego. La referencia de partida es el editor que se retiró:
`git show 560a2da:editor.html` (1767 líneas; sus funciones se resumen abajo).

## 1. Alcance

- Aplicación web independiente (otro repositorio o carpeta), **solo para escritorio** (ratón y teclado; pantalla
  ancha), estática como el juego: HTML y módulos ES sin compilar.
- Crea y edita **niveles** y **paquetes de niveles** para **cualquier paquete de personalización** (el de Frikibomber, el neutro
  `base` o uno de terceros). No edita paquetes de personalización (textos, tema, modelos…): eso es otra herramienta.
- Trabaja sin servidor propio: lo que guarda va al navegador (IndexedDB propia) y a archivos que descarga.

## 2. Entradas

| Entrada | Para qué |
|---|---|
| **Paquete de juego** de destino: carpeta servida (`paquetes/<id>/`), `.paquete.zip` o URL de un juego publicado | Saber qué enemigos, objetos, muros, reglas por defecto, objetivos e iconos hay |
| Niveles: `level.json`, `.zip` de nivel, `.niveles.zip` o la carpeta `niveles/<grupo>/` de un paquete | Abrirlos para editarlos |
| Imágenes y modelos `.glb` | Aspecto propio del nivel (caras, bloques, muros, objetos, salida) |

El paquete se lee con `cargarPaquete(id, leerJSON, { indice, resolverRuta })` de `js/core/paquetes.js`, que resuelve
la herencia (`hereda`, y si no `base`), valida y devuelve el paquete fusionado. El editor pone `leerJSON`: `fetch` para
un juego servido, o los archivos de un `.zip` (con `leerPaqueteZip` de `js/core/paquetes-zip.js`). Necesita también
el paquete `base` (viene con el juego). Con `catalogosDe(P)` obtiene los catálogos con los nombres del motor
(`ENEMY_TYPES`, `ITEM_TYPES`, `DEFAULT_RULES`…); `aplicarPaquete(P)` de `js/core/catalogo.js` los deja puestos para
que `normalizeLevel` y la dificultad funcionen igual que en el juego.

Lo que el editor usa de cada parte del paquete:

- `enemigos.<tipo>`: nombre, icono, color, `comportamiento` (el jefe ocupa 2×2), velocidad, vida y puntos por defecto.
- `objetos.<tipo>`: nombre, icono, color y `efecto`. Los `especial: true` no se ponen en los niveles. Tiene que haber
  exactamente un objeto con efecto `llave`.
- `reglas`: los valores por defecto de la pestaña de reglas.
- `muros` y `muroPorDefecto`: las texturas de muro que se pueden elegir (`skins.blocks.wallStyle`).
- `iconos` y los del motor (`js/core/iconos.js`): la paleta de pintar.
- Objetivos: los cinco del motor (`OBJETIVOS` en `js/core/paquetes.js`), con sus textos en `textosCargados.objetivos`.

## 3. Salidas

Formatos (los mismos que importa el juego; esquemas en [nivel.schema.json](nivel.schema.json) y
[grupo-niveles.schema.json](grupo-niveles.schema.json)):

- **Nivel**: `level.json`, o un `.zip` con `level.json`, `assets.json` (lista de `{ id, name, kind, mime, path }`) y
  `assets/` con los archivos. Nombre propuesto: `<nombre>.frikibomber.zip` (la extensión es una clave técnica del
  motor, no de la marca).
- **Paquete de niveles**: `.niveles.zip` con `grupo.json` (`{ tipo: "paquete-niveles", version: 1, nombre, niveles:
  [{ carpeta, nombre }] }`) y una carpeta por nivel con su `level.json`, `assets.json` y `assets/`.
- **Carpeta `niveles/<grupo>/` de un paquete de personalización**: lo mismo, desempaquetado, para ponerla en `paquetes/<id>/` y
  nombrarla en `niveles` del `paquete.json`. Los niveles de un paquete aún **no** pueden llevar assets (el juego ignora
  su `assets.json`): el editor debe avisar si se exporta así un nivel con imágenes o modelos propios.

Reglas para lo que escribe:

- Ids: `level_<aleatorio>` (`uid('level')` de `js/core/util.js`). El prefijo `builtin-` es de los niveles incluidos en
  un paquete: el juego cambia el id de los que se importan con él. Para niveles de un paquete de personalización, ids estables
  con ese prefijo (`builtin-<paquete><nn>`), porque los récords y el «último nivel» se guardan por id.
- Cada nivel lleva `paquete: { id, comportamientos: { tipo: comportamiento }, efectos: { tipo: efecto } }` (lo hace
  `anotarPaquete` de `js/core/nivel.js`). Así, jugado con otro paquete, cada tipo se cambia por el que hace lo mismo.
- Todo nivel que se exporta pasa antes por `normalizeLevel` sin perder nada (ni enemigos ni objetos descartados):
  si `normalizeLevel` descartaría algo, es un error de validación del editor.
- `version: 1` (`LEVEL_VERSION`). Sin campos calculados (`width`, `height`, `updated`, `avisos`).

## 4. Funciones

Las del editor retirado, como punto de partida:

- **Pintar** (pestaña principal): terreno (suelo `.`, muro `#`, bloque `B`), jugador (uno), enemigos y objetos del
  paquete, salida (una) y goma. Clic o arrastrar pinta; clic derecho borra (primero el enemigo u objeto, luego el
  terreno). Lo que se pone sobre un bloque queda escondido hasta que se rompe (en la vista 3D flota encima).
- **Mapa**: tamaño de 5 a 41 por lado (impar recomendado), patrón clásico (borde y pilares), rellenar con bloques al
  azar, esconder los objetos sueltos bajo bloques, quitar todos los bloques, vaciar.
- **Reglas**: las de `reglas` del paquete (tiempo, vidas, mecha, llama, bombas, alcance y velocidad iniciales y
  máximas, escudo, «las llamas queman las mejoras», «al morir se pierden las mejoras») y el objetivo.
- **Aspecto**: por tipo de enemigo, cara, color, estilo de cara (`card`, `cutout`), velocidad, vida y puntos
  (`skins.enemies`, con los límites de `enemyConfig`: velocidad 0,5–8, vida 1–10, el jefe hasta 50); jugador (cara,
  color, estilo, traje del paquete); imagen de cada objeto, de la salida, de bloque y de muro (o modelo `.glb`); textura
  de muro (`wallStyle`).
- **Assets**: subir imágenes y modelos `.glb`, verlos y borrarlos.
- **Niveles**: nuevo, abrir, duplicar, borrar, importar (`.json`, `.zip`, `.niveles.zip`) y exportar el actual; marca
  de cambios sin guardar; guardar con Ctrl+S. Nuevo respecto al retirado: exportar un grupo (`.niveles.zip`) y la
  carpeta `niveles/` de un paquete.
- **Deshacer y rehacer** (Ctrl+Z / Ctrl+Y) de todo cambio del nivel.
- **Dificultad y tiempo necesario** en vivo, con el desglose por factores (`levelDifficulty(L, true)` y
  `estimateLevelTime(L)` de `js/core/dificultad.js`): el número tiene que coincidir con el que muestra el juego.
- **Validación** en vivo (errores impiden exportar; avisos no):
  - error: el objetivo pide llave y no hay; el objetivo es eliminar enemigos y no hay ninguno; enemigos encerrados que
    el objetivo obliga a eliminar; algo que `normalizeLevel` descartaría.
  - aviso: más de una llave; falta la salida y el objetivo la usa (o sobra); objetivo con enemigos y sin enemigos;
    enemigos encerrados lejos del jugador; el jugador empieza sin hueco libre; el jefe sin huecos de 2×2 para moverse;
    enemigos muy cerca del inicio; tiempo muy justo (necesario > 90 % del límite) o imposible (> 100 %).

## 5. Vista 3D y «Probar»: contrato con el juego

### Visor (`juego.html?preview=1` en un iframe)

El juego, abierto con `?preview=1`, no enseña menús ni marcador: solo pinta el nivel que recibe, con lo escondido en
fantasma. Mensajes (`postMessage`, objetos planos):

| Dirección | Mensaje | Cuándo |
|---|---|---|
| juego → editor | `{ type: 'frikibomber-preview-ready' }` | al terminar de arrancar el visor |
| editor → juego | `{ type: 'frikibomber-preview', level }` | cada vez que cambia el nivel (el editor espera ~350 ms entre envíos) |
| editor → juego | `{ type: 'frikibomber-preview', view: { yaw, pitch, zoom, alto, distancia } }` | para colocar la cámara (`yaw` en radianes, `pitch` 0,25–1,5, `zoom` 0,35–2; por defecto 0, 1,05 y 1). Opcionales: `alto`, la altura del punto al que mira (por defecto 0, el suelo), y `distancia`, la distancia a él (en vez de la que da `zoom`); los usa caras.html para enseñar un personaje de cerca. Doble clic vuelve a esta vista |

En el visor se gira arrastrando, se acerca con la rueda o pellizcando y doble clic vuelve a la vista por defecto.
`level` es un nivel en el formato de arriba; las referencias `asset_…` se buscan en la IndexedDB del juego, así que
solo se ven si el editor y el juego comparten origen. El paquete del visor es el que diga
`?paquete=<id>` en la URL del iframe, que es **obligatorio** (sin él el juego no arranca: «Falta Paquete de
Personalización»): el editor lo pone para ver el nivel con el paquete de destino.

Hoy el juego **solo acepta mensajes de su mismo origen** (`e.origin === location.origin`). Para un editor en otro
origen hace falta, en el juego (pendiente):

1. `?preview=1&origen=<origen del editor>`: el visor acepta mensajes de ese origen y contesta solo a él; el juego
   puede limitar los orígenes permitidos con una lista en su configuración de publicación.
2. Un campo `v: 1` en los mensajes (versión del protocolo): el visor ignora las versiones que no conoce y contesta
   `frikibomber-preview-ready` con `{ v, paquete: <id> }` para que el editor sepa qué paquete está viendo.
3. Assets dentro del mensaje: `level` con `assets: { asset_…: { mime, data: ArrayBuffer } }`, que el visor usa sin
   guardarlos, para que se vean las imágenes y modelos propios desde otro origen.

### Probar

- **Mismo origen** (editor y juego servidos juntos): el editor guarda el nivel en la IndexedDB del juego (base de
  datos `frikibomber`, almacén `levels`, con `Store.putLevel` de `js/core/almacen.js`, versión 2) y abre
  `juego.html?paquete=<id>`; el nivel aparece en la lista del juego.
- **Otro origen**: hoy, exportar y que el jugador lo importe en Configuración. Pendiente en el juego:
  `juego.html?nivel=<url de un level.json o .zip>` (con CORS) que lo cargue y lo juegue directamente sin guardarlo, y
  `?nivel=` con un `.niveles.zip` para jugar un grupo entero.

## 6. Código compartido

El editor usa los mismos módulos que el juego, para que valide, normalice y puntúe igual:

| Módulo | Para qué |
|---|---|
| `js/core/paquetes.js` | leer, validar y fusionar el paquete de destino (`cargarPaquete`, `catalogosDe`, `validarPaquete`) |
| `js/core/paquetes-zip.js` | abrir un `.paquete.zip` |
| `js/core/catalogo.js` | catálogos del paquete aplicado; `enemyConfig`, `isBoss`, `typeWithEffect` |
| `js/core/nivel.js` | `normalizeLevel` y `anotarPaquete` |
| `js/core/dificultad.js` | dificultad y tiempo necesario |
| `js/core/zip.js`, `js/core/almacen.js` | leer y escribir `.zip` y `.niveles.zip`; IndexedDB |
| `js/core/iconos.js`, `js/core/util.js`, `js/core/textos.js` | iconos SVG, `uid`/`slug`/`esc`, textos `t()` |

Todos son módulos puros (sin DOM ni Three.js). Se usan como **dependencia fijada**: copiados de un commit concreto del
juego (y anotado cuál) o importados por URL fija de una versión publicada (p. ej. una etiqueta de GitHub servida por
jsDelivr). Nunca de la rama principal sin fijar: un cambio del formato rompería el editor sin avisar. `VERSION_MOTOR`
(en `paquetes.js`) y `LEVEL_VERSION` (en `catalogo.js`) dicen qué versión del formato habla cada copia.

## 7. Pruebas que debe traer el editor

- Unitarias (`node --test`, como las del juego): lo que exporta pasa `normalizeLevel` sin perder nada y valida contra
  los esquemas; ida y vuelta (exportar → importar) de un nivel con assets, de un grupo y de la carpeta de un paquete;
  la validación da los errores y avisos de la sección 4 con niveles de ejemplo.
- Con el juego (Playwright, mismo origen): un nivel hecho en el editor se importa en el juego y se juega con la
  partida guiada (`FB.jugar`, `FB.avanzar`, `FB.estado`; ver [PRUEBAS.md](PRUEBAS.md)); su dificultad en el juego es
  la que mostraba el editor; el visor recibe el nivel y lo pinta sin errores (como `tests/e2e/visor.spec.js`).
- Con al menos dos paquetes de destino: `frikimalismo` y `base` (y uno con tipos propios, como el de
  `tests/fixtures/paquetes/ok-hereda`).

## 8. Fuera de alcance

Editar paquetes de personalización, caras (eso lo hace `caras.html`), modo móvil, edición colaborativa y servidor propio.
