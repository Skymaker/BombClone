# BombClone

Motor de juego web tipo Bomberman en 3D, jugable en el navegador (también en el móvil y en realidad aumentada), con caras
de personajes hechas a partir de fotos. **El motor no tiene marca**: el nombre, el aspecto, los personajes, los textos,
los modelos, los sonidos y los niveles salen de un **paquete de personalización**.

Hay tres clases de paquetes:

- **Paquetes de personalización**: cambian el juego completo (nombre, aspecto, personajes, textos, modelos, sonidos y
  niveles incluidos). Se elige solo en la dirección (`?paquete=<id>`); desde el juego no se cambia, ni se descarga ni
  se carga otro.
- **Paquetes de caras**: cambian las caras del jugador y de los enemigos (`caras.html`, archivos `.caras.zip`).
- **Paquetes de niveles**: añaden niveles al juego (Configuración → Paquetes de niveles, archivos `.niveles.zip`).

Paquetes de personalización incluidos:

| Paquete | Juego | Para quién | Dirección |
|---|---|---|---|
| `frikimalismo` | **Frikibomber** | Frikimalismo FM | `juego.html?paquete=frikimalismo` |
| `aquila` | **X-mas Crackers** | AMPA del Colegio Aquila (Parla), edición de Navidad | `juego.html?paquete=aquila` |
| `spacewars` | **Frikibomber** | Frikimalismo en una estación espacial, con modelos de Kenney | `juego.html?paquete=spacewars` |
| `base` | **Bombas 3D** | El juego neutro, sin marca, del que heredan los demás | `juego.html?paquete=base` |

Publicado en <https://skymaker.github.io/BombClone/juego.html?paquete=frikimalismo> (o `?paquete=aquila`).
El plan de trabajo está en [PLAN.md](PLAN.md).

## Contenido

Páginas HTML autónomas, cada una con su CSS y su JS; lo común está en módulos de `js/`. Sin paso de compilación:
se publica tal cual. Three.js se carga desde CDN.

- `juego.html` — el juego.
- `caras.html` — caras y repartos de personajes: creador de caras (cámara o foto), repartos por temática, exportar e importar.
- `paked.html` — **PakEd**, el editor de paquetes de personalización.
- `js/core/` — capa de datos común, sin DOM ni Three.js: paquetes, catálogos, textos, formato de nivel, IndexedDB,
  `.zip`, dificultad, iconos y validación de modelos hechos con código.
- `js/web/` — piezas comunes del navegador: el paquete activo, fuentes, descargas, iconos como imagen, dibujo de las
  caras y construcción de los modelos hechos con código.
- `paquetes/` — los paquetes (`frikimalismo`, `aquila`, `spacewars`, `base`) y `vacio`, una plantilla con todo lo personalizable
  entre corchetes. `paquetes/index.json` dice cuáles se sirven.
- `herramientas/paquete-aquila/` — scripts de Python que generan los recursos del paquete `aquila`.
- `herramientas/paquete-spacewars/` — los scripts que montan los modelos del paquete `spacewars`: de los kits de Kenney (`kenney.py`, con Blender) y de sus láminas (`modelos.py`).
- `ejemplos/` — pruebas de diseño sueltas (cuerpos, jefe, llamas, muros, logo, interfaz).
- `docs/` — formatos de paquete ([paquete.schema.json](docs/paquete.schema.json)), nivel
  ([nivel.schema.json](docs/nivel.schema.json)) y paquete de niveles ([grupo-niveles.schema.json](docs/grupo-niveles.schema.json)),
  modelos 3D ([MODELOS.md](docs/MODELOS.md)), pruebas ([PRUEBAS.md](docs/PRUEBAS.md)) y especificación del editor de
  niveles externo ([ESPEC-EDITOR.md](docs/ESPEC-EDITOR.md)).
- `tests/` — pruebas unitarias y de navegador.

## Probar en local

```
python -m http.server 8765
```

(o `npm run serve`, sin Python). Abre <http://localhost:8765/juego.html?paquete=aquila>, `?paquete=frikimalismo` o
`?paquete=base` (lo mismo con `caras.html`). PakEd está en <http://localhost:8765/paked.html>.
Para jugar en el móvil (y para la AR en Android) hace falta servirlo por HTTPS.

Pruebas (ver [docs/PRUEBAS.md](docs/PRUEBAS.md)):

```
npm install
npx playwright install chromium
npm test
npm run test:e2e
```

`npm test` son las pruebas unitarias de `js/core/` (segundos); `npm run test:e2e`, las de navegador con Playwright
(unos minutos). Comprueban también que los paquetes servidos son válidos y cargan.

## Cómo se juega

- Controles: joystick táctil y botón de bomba en el móvil; WASD o flechas y espacio en el ordenador (Esc pausa).
  Se considera ordenador el dispositivo cuyo puntero principal es un ratón o un panel táctil
  (`(hover: hover) and (pointer: fine)`): ahí no salen el joystick ni el botón, y la ayuda solo explica sus controles.
- El juego se pone a pantalla completa con el primer toque (se puede desactivar en el menú o en la pausa) y no deja
  ampliar con dos dedos. En iPhone no hay pantalla completa: «Compartir → Añadir a pantalla de inicio».
- Según el nivel, se gana eliminando a los enemigos, llegando además a la salida o consiguiendo antes la llave.
- El menú principal tiene **Jugar**, **Cómo jugar**, **Configuración** y el **carrusel de niveles**: el nivel elegido en el
  centro (vista previa del mapa y nombre) y sus vecinos cortados a los lados. Se cambia deslizando, con las flechas o
  tocando un lado; tocar el del centro o Intro lo juega. Orden: niveles del paquete, los de los paquetes de niveles activos y los
  sueltos (del más reciente al más antiguo). Se recuerda el último. Al ganar, **Siguiente nivel** pasa al siguiente.
- **Configuración**: mejoras aleatorias, sonido, efecto de la explosión (si el paquete ofrece varios), pantalla completa, fondo, paquetes de caras,
  la lista de niveles (exportar, borrar, con su dificultad), importar y los paquetes de niveles. El paquete de personalización
  no aparece: es el de la dirección.
- **Fondo**: el degradado (con selector de color), los fondos del paquete o imágenes propias con **Subir imagen** (se
  reducen a 1920 px, se recomprimen en WebP o JPEG y se guardan en el dispositivo). En realidad aumentada no hay fondo.
- La pausa tiene continuar, reiniciar, pantalla completa y volver al menú.

### Mejoras

- Al morir se pierden todas las mejoras (bombas, alcance, velocidad, patada y atravesar). Cada nivel puede desactivarlo en sus reglas.
- Al pasar al siguiente nivel por la salida se conservan las mejoras, sin pasar de los topes del nuevo nivel. El escudo y
  las vidas no: cada nivel empieza con las suyas. Reintentar o empezar desde el menú es sin mejoras.
- «Mejoras: aleatorias en cada partida» (menú y pausa) reparte las mismas mejoras del nivel en bloques al azar cada vez.

### Enemigos

El motor tiene cuatro comportamientos; cada paquete les da nombre, color, cara, accesorio y valores:

| Id | Comportamiento | Frikibomber | X-mas Crackers |
|---|---|---|---|
| `wander` | Vagabundo: va a su aire | Opinólogo | Jingle |
| `chaser` | Perseguidor: va a por el jugador | Spoiler | Tinsel |
| `bomber` | Bombardero: pone bombas | Troll | Pepito |
| `boss` | Jefe final | Maximus Influencer | Papá Noel |

- No saben dónde están las bombas: solo se apartan de las que ven (campo de visión de 120°, menos de 10 casillas, sin
  muros ni bloques en medio), las suyas y aquellas con las que se topan; las recuerdan hasta que explotan. Las llamas
  las evitan siempre. Con 1/6 de probabilidad le hacen caso omiso a una bomba (el jefe no).
- Tocar a un enemigo es morir, pero solo cuenta su cuerpo: centros a menos de 0,45 casillas.

**Jefe final** (valores del paquete `base`; cada paquete puede cambiarlos):

- Ocupa **2×2 casillas** (en el nivel, `x`/`y` es la de arriba a la izquierda) y solo se mueve por huecos de 2×2 libres.
  Es el cuerpo de los demás al doble, con lo que lleve en la mano (por defecto, un micrófono en un bastón) y la cara al 150 %.
- Aguanta **20 bombazos** (Papá Noel, 14), con 1,2 s de parpadeo entre golpe y golpe; la vida sale en el marcador.
  Tocarle es morir, pero solo cuenta un círculo de 0,8 casillas de radio en su centro.
- Va a la mitad de la velocidad inicial del jugador, salvo que el nivel fije otra.
- Si tiene al jugador a 8 casillas o menos, **lanza hasta 4 bombas** a casillas libres a 2 pasos de las suyas. Mientras
  vuelan y hasta 2 s después de la última, no se mueve; luego espera **10 s** (Papá Noel, 11) para la siguiente oleada.
- **Bombas de fogueo**: en un 35 % de las oleadas una no explota y suelta una mejora.
- **Reloj de arena**: con 30 s o menos, en cada oleada una bomba es un reloj que da 60 s más (y lanza antes, aunque el
  jugador esté lejos). Es un objeto especial: no se pone en los niveles.
- Conoce todas las bombas y se aparta de sus explosiones con sus 4 casillas.

### Personajes y caras

- Jugador y enemigos comparten un cuerpo (modelo `personaje` del paquete); la ropa se pinta del color de cada personaje
  y cada uno muestra solo sus piezas (accesorio del enemigo o traje del jugador).
- La cara va en **tarjeta** (sobre los hombros) o **recortada** (sin marco, con borde de pegatina). Los paquetes pueden
  traer caras propias para el jugador y cada enemigo.
- **`caras.html`** (Caras y paquetes de caras): un **paquete de caras** es un reparto completo (cara, color y estilo
  del jugador y de cada enemigo, y el traje). El juego usa el paquete de caras en uso (botón «Personajes: …» del menú).
  **Nueva cara**: cámara o foto, se quita el fondo con MediaPipe y se encuadra. Los paquetes de caras se exportan como
  `<nombre>.caras.zip` (`paquete.json` y `caras/*.png`, cada PNG con su marca de nombre e id para no duplicarse al
  importar) y se importan; un `.zip` de imágenes también vale. Se pueden borrar todos menos el último.
  **Posición de la cara**: para cada personaje del reparto se puede mover la cara respecto al cuerpo (de lado y en
  altura) y, aparte, lo que lleva encima (gorro, antena, cuernos…). Se ve al momento en el visor del juego
  (`juego.html?preview=1`, dentro de la página), con el personaje tal cual sale en la partida. El paquete de caras
  guarda la posición de cada cara en cada personaje (y la lleva en su `.caras.zip`, en `posiciones`): al volver a
  ponerle a un personaje una cara, vuelve con la posición que tenía en él.
- Cada nivel puede fijar sus propias caras y reglas (`skins` y `rules`).

### Realidad aumentada

Solo en móviles Android compatibles (Chrome con ARCore), con WebXR: el tablero se coloca sobre el suelo o una mesa.
En el resto de dispositivos (iPhone incluido) el botón de AR no aparece y se juega en 3D normal.

## Paquetes de personalización

Todo lo que da personalidad al juego sale de un paquete: nombre, título, lema, logo e icono; tema (CSS y fuentes);
textos; reglas por defecto; jugador y trajes, enemigos y objetos (nombre, icono, color, cara, valores) con el
comportamiento o efecto que tienen en el motor; modelos 3D, muros, suelo del tablero, fondos, iconos, sonidos y niveles.

Un paquete es una carpeta con un `paquete.json` (formato en [docs/paquete.schema.json](docs/paquete.schema.json),
plantilla comentada en [paquetes/vacio/](paquetes/vacio/LEEME.md)) que **hereda** de otro paquete lo que no trae.
Solo datos, CSS, imágenes y sonidos: nada de código.

- El paquete va **siempre en la dirección** (`juego.html?paquete=<id>`) y **solo ahí** se elige: el juego no tiene
  opciones para cambiarlo, descargarlo ni cargar otro. Sin él, o con uno que no carga, la página muestra «Falta Paquete
  de Personalización» con enlaces a los que hay. Los enlaces entre páginas lo conservan.
- Los paquetes que PakEd **guarda en el juego** quedan en el navegador y se abren igual, con su id en la dirección.
- Un nivel guarda con qué paquete se hizo; si se juega con otro, cada enemigo u objeto que no exista se cambia por el
  que hace lo mismo (o se quita) y se avisa.
- **Modelos 3D**: cada pieza (personaje, bomba, llama, bloque, objeto, llave, salida y muros) puede ser un `.glb` o un
  **modelo hecho con código** (JSON de piezas sencillas, con texturas dibujadas —cuadros, rayas, lunares, copos,
  ladrillos— y variantes de color al azar). Ver [docs/MODELOS.md](docs/MODELOS.md).
- **Explosión**: además de las llamas (con el modelo `llama`), el motor dibuja confeti, purpurina, serpentinas, pompas de
  jabón, estrellas doradas, caramelos, polvos de colores y bolas de nieve (`js/web/explosiones.js`). El paquete dice cuál
  va por defecto y cuáles más se pueden elegir en Configuración (`explosion.porDefecto` y `explosion.opciones`).
  Muestra de todos, también de otras ideas descartadas: `ejemplos/explosiones/`.
- **Sonidos**: el motor los sintetiza; un paquete puede sustituir cualquiera por un archivo (bomba, explosión, moneda,
  mejora, muerte, victoria, oleada del jefe…).
- Cada publicación con marca propia lleva su `manifest.webmanifest` (nombre, icono y paquete con el que abre la
  aplicación instalada; aquí, `frikimalismo`).
- Claves técnicas que no cambian, para no perder datos guardados: la base de datos `frikibomber`, las claves `fb…` de
  `localStorage`, la extensión `.frikibomber.zip`, los mensajes `frikibomber-preview` y los ids de tipo `wander`, `coin`…

### PakEd

`paked.html` edita un paquete de personalización sin tocar el JSON: ficha,
identidad y logo, colores y letra, textos, reglas y mejoras, jugador y trajes, enemigos y objetos (también nuevos, o
fuera del paquete), caras, modelos (el hecho con código, que se copia y se cambia —colores, texturas dibujadas y variantes de color de
cada material—, y el `.glb`, con vista 3D), muros (también los materiales de su modelo hecho con código), accesorios y
piezas de traje sacados del modelo del personaje,
suelo, fondos, iconos, sonidos y grupos de niveles, y un apartado *Avanzado* con el `paquete.json` tal cual. Cada campo
vacío toma el valor heredado, que se ve como sugerencia. Comprueba el paquete mientras se edita, lo **exporta** como
`.paquete.zip`, lo **guarda en el juego** del navegador (se abre con `juego.html?paquete=<id>`) y lo **prueba** en una vista previa. Abre los paquetes del juego
(`paked.html?abrir=<id>`) y archivos `.paquete.zip`; lo que se edita se guarda solo en el navegador.

### `base` — Bombas 3D

El juego neutro: sin marca, estilo sobrio, con todos los modelos hechos con código (`paquetes/base/modelos/*.json`),
muros de basalto y mármol, enemigos Vagabundo, Perseguidor, Bombardero y Jefe, y un nivel de práctica.

### `aquila` — X-mas Crackers

Edición de Navidad para el AMPA del Colegio Aquila (Parla), pensada para toda la primaria.

- **Aspecto**: colores del colegio (naranja `#E5720A`, azul marino `#002855` y blanco) con toques navideños: tarjetas
  con franja de bastón de caramelo, título con letra *Mountains of Christmas*, logo del AMPA en una bola de Navidad y
  fondo de noche nevando con luces de colores.
- **Personajes**: el jugador lleva vaqueros y camisa de cuadros rojos y negros, con trajes de jersey navideño y de abrigo
  con bufanda. Tres elfos con gorro, que se distinguen por el color del traje: Jingle (cascabel), Tinsel (bastón de
  caramelo) y Pepito (saco). El jefe es Papá Noel, con barriga y campana. Todos con caras recortadas propias.
- **Tablero**: regalos con lazo en colores al azar (también los del colegio), petardos con lazo, explosiones de confeti
  (en Configuración se puede cambiar por purpurina, serpentinas, pompas de jabón, estrellas doradas, caramelos, polvos
  de colores o bolas de nieve), muros de nieve y de pan de jengibre, suelo nevado, llave dorada y chimenea de salida.
- **Objetos** con nombres navideños: Turrón, +1 petardo, +1 confeti, Botas de nieve, Patada de reno, Polvo de estrellas,
  Bufanda mágica, Chocolate caliente, Llave dorada y Calendario de Adviento.
- **Sonidos** propios (campanitas, cascabeles…) y **5 niveles** de dificultad creciente («Navidad en el Aquila»): Primera
  nevada, El taller de los elfos, Lluvia de petardos, La fábrica de turrón y ¡Papá Noel!
- Todo se genera con los scripts de `herramientas/paquete-aquila/` (Python con Pillow y NumPy):

  ```
  python herramientas/paquete-aquila/modelos.py
  python herramientas/paquete-aquila/imagenes.py <logo-del-ampa>
  python herramientas/paquete-aquila/sonidos.py
  python herramientas/paquete-aquila/niveles.py
  ```

  `imagenes.py` hace las caras y el fondo; con la imagen del logo como argumento, también `logo.png` e `icono.png`.

### `spacewars` — Frikibomber en una estación espacial

Hereda todo de `frikimalismo` y cambia el tablero y los cuerpos, con modelos de [Kenney](https://www.kenney.nl)
(licencia CC0: Space Kit, Space Station Kit y Animated Characters Protagonists):

- **Muros** (`modelos/muro_estructura.glb`, el de por defecto, y `muro_refuerzos.glb`): el cubo de estructura cerrada del
  Space Kit, con el marco naranja, cerrado por dentro para que se vea bien apoyado sobre cualquier cara.
  También está el muro de laberinto (`muro_laberinto.glb`), y basalto y mármol siguen disponibles para los niveles.
- **Bloques que se rompen** (`modelos/bloque.glb`): el contenedor de la estación (Space Station Kit), de 0,72 de ancho;
  el juego lo gira un poco al ponerlo (hasta 15°). La caja de carga de antes queda en `bloque_carga.glb`.
- **Personajes** (`modelos/personaje.glb`): el cuerpo de Animated Characters, sin cabeza (ahí va la cara) y partido en las
  piezas que anima el juego, con los accesorios y trajes de Frikimalismo. Cada uno lleva su ropa (`ropa/*.png`, las
  pieles de Kenney): el jugador, la de aventurero; el Opinólogo y el Troll, las de skater; el Spoiler, la de cíborg;
  y el jefe, el traje blanco.
- **Suelo**: casillas lila claro, como las baldosas de la estación.
- Los modelos de Kenney salen de `herramientas/paquete-spacewars/kenney.py`, con Blender, a partir de los zips de Kenney
  descomprimidos en una carpeta (`space-kit/`, `space-station-kit/` y `animated-characters-protagonists/`):

  ```
  blender -b --factory-startup -P herramientas/paquete-spacewars/kenney.py -- <carpeta con los kits>
  ```

  El muro de laberinto y la caja de carga salen de `herramientas/paquete-spacewars/modelos.py`, que recorta las caras de
  las láminas de `herramientas/paquete-spacewars/fuentes/`:

  ```
  python herramientas/paquete-spacewars/modelos.py
  ```

### `frikimalismo` — Frikibomber

El juego con los guiños a Frikimalismo FM.

- **Estilo Cómic**: paneles amarillos con tramado de puntos, contornos negros gruesos, sombras duras y letra de viñeta
  (Bangers); marcador y avisos en bocadillos, botón de bomba en estallido y título FRIKIBOMBER en rojo inclinado.
  Todo en `paquetes/frikimalismo/tema.css`. Fondo **Cómic** (`fondos/comic.webp`).
- **Personajes**: cuerpo de campesino low-poly con capucha (`modelos/personaje.glb`), trajes básico, superhéroe y
  locutor. Enemigos Opinólogo (antena), Spoiler (cuernos) y Troll (mochila bomba); jefe Maximus Influencer, con su
  micrófono de podcast. Las monedas son MX Dollars (al cogerlas sale un aviso en grande).
- **Modelos propios**: la salida es un anillo tipo Stargate que gira y, al abrirse, suelta un remolino de olas azules; la
  llave es un ZPM con colores de vidriera que flota, gira y brilla; las llamas son lenguas de fuego que se expanden
  desde el centro de la explosión.
- **«Temporada 1»**: once niveles (`niveles/temporada-1/`, ids `builtin-fb01` … `builtin-fb11`), diez de dificultad
  creciente y uno extra con el jefe:

| Nº | Nivel | Tamaño | Enemigos | Vidas | Tiempo necesario / límite | Dificultad |
|---|---|---|---|---|---|---|
| 1 | Primeros pasos | 13×11 | 3 Opinólogos | 5 | 1:55 / 5:10 | 20 |
| 2 | Opiniones en cadena | 13×11 | 4 Opinólogos | 5 | 1:28 / 3:30 | 26 |
| 3 | Hilo infinito | 15×11 | 2 Opinólogos, 1 Spoiler | 4 | 2:24 / 4:40 | 31 |
| 4 | Estreno exclusivo | 15×13 | 2 Opinólogos, 2 Spoilers | 4 | 2:29 / 4:40 | 37 |
| 5 | Trending topic | 15×13 | 2 Opinólogos, 2 Spoilers, 1 Troll | 4 | 3:16 / 5:40 | 42 |
| 6 | Zona de spoilers | 17×13 | 2 Opinólogos, 1 Spoiler, 1 Troll | 3 | 3:05 / 4:50 | 48 |
| 7 | Granja de trolls | 17×13 | 1 Opinólogo, 2 Spoilers, 2 Trolls | 3 | 2:51 / 4:20 | 53 |
| 8 | Guerra de flames | 19×13 | 1 Opinólogo, 3 Spoilers rápidos, 2 Trolls | 3 | 3:56 / 5:30 | 59 |
| 9 | El algoritmo | 19×15 | 2 Opinólogos, 2 Spoilers y 2 Trolls más rápidos | 3 | 3:29 / 4:30 | 64 |
| 10 | Final de temporada | 21×15 | 4 Spoilers y 2 Trolls, aún más rápidos | 3 | 4:09 / 5:10 | 70 |
| 11 | Maximus Influencer (extra) | 25×17 | el jefe, 1 Opinólogo, 2 Spoilers, 2 Trolls | 3 | 5:05 / 6:20 | 74 |

  Los dos primeros se ganan eliminando a los enemigos y llegando a la salida; desde el tercero hace falta también la
  llave. El extra tiene una arena central abierta para el jefe y una franja estrecha en el borde con los esbirros, las
  mejoras, la llave y la salida.

## Niveles

- Los niveles de un paquete no se editan ni se borran; se pueden desactivar y exportar como `.niveles.zip` (al
  importarlo, pasan a ser propios).
- Los niveles propios se meten importando un `.zip`, un `.json` o un `.niveles.zip`.
- **Paquetes de niveles** (Configuración → Paquetes de niveles): crear, renombrar, borrar (no borra sus niveles), elegir
  sus niveles y activarlos o desactivarlos; un nivel puede estar en varios. Exportar un paquete de niveles genera
  `<nombre>.niveles.zip` (`grupo.json` y cada nivel en `niveles/NN-nombre/`, formato en
  [grupo-niveles.schema.json](docs/grupo-niveles.schema.json)).

### Dificultad (1-100)

`levelDifficulty(L)` (`js/core/dificultad.js`) suma ocho factores ponderados, cada uno entre 0 y 1:

- **Tiempo 25**: tiempo necesario estimado / tiempo límite. Hasta un 25 % no aprieta; desde el 90 %, al máximo.
- **Enemigos 30**: vagabundo 1, perseguidor 2,2, bombardero 3 y jefe 12, por su velocidad y vida respecto a las normales (/22).
- **Mejoras 12**: cuantas menos mejoras en el mapa (y menos bombas, alcance y velocidad iniciales), más difícil.
- **Vidas 10**, **densidad 8** (enemigos por 100 casillas transitables), **cercanía 7** (pasos hasta el enemigo
  más cercano), **objetivo 4** (solo enemigos, con salida o con llave) y **tamaño 4**.

**Tiempo necesario** (`estimateLevelTime(L)`): el camino más barato inicio → llave → salida (cada casilla a la
velocidad efectiva y cada bloque con su mecha, llama y 1 s), más lo que cuesta llegar a cada enemigo y eliminarlo, más
10 s de margen. Configuración muestra la dificultad de cada nivel.

### Editor de niveles

El juego no trae editor: será una aplicación aparte (especificación en [docs/ESPEC-EDITOR.md](docs/ESPEC-EDITOR.md)).
El que había está en el historial de git (`editor.html`, commit `560a2da`). Para el editor externo el juego ofrece un
visor 3D: `juego.html?preview=1` en un iframe, que monta los niveles que recibe por `postMessage`.

## Código

- Sin compilar ni dependencias en tiempo de ejecución salvo Three.js (CDN); las de `package.json` son solo para las pruebas.
- Los iconos son SVG propios (sin emojis), en `js/core/iconos.js`; los paquetes pueden añadir los suyos.
- Los datos del usuario (niveles, caras, fondos, paquetes guardados desde PakEd) se guardan en IndexedDB.

Licencia: ver [LICENSE](LICENSE).
