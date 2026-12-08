Un jueguecillo para pasar el rato...

# Frikibomber

Juego tipo Bomberman en 3D, jugable en AR, con caras personalizables a partir de fotos.
Cada página HTML lleva su CSS y su JS propio; lo común está en módulos de `js/` (sin compilar). Three.js se carga desde CDN.
El plan de trabajo está en [PLAN.md](PLAN.md).

- `juego.html` — el juego.
- `caras.html` — caras y paquetes de personajes: creador de caras (cámara o foto), repartos por temática, exportar/importar.
- `paked.html` — **PakEd**, el editor de paquetes de personalización (ver más abajo).
- `js/core/` — capa de datos común, sin DOM ni Three.js: paquetes, catálogos, textos, formato de nivel, IndexedDB, `.zip`, dificultad e iconos.
- `js/web/` — piezas comunes del navegador: el paquete activo (`paquete.js`), descargas, iconos como imagen y dibujo de las caras.
- `paquetes/` — **paquetes de personalización** (ver más abajo): `base` (neutro), `frikimalismo` (Frikibomber), `aquila` (X-mas Crackers, edición de Navidad del AMPA del Colegio Aquila de Parla) y `vacio` (plantilla con todo lo personalizable entre corchetes). `paquetes/index.json` dice cuáles se sirven.
- `tests/` — pruebas automáticas; ver [docs/PRUEBAS.md](docs/PRUEBAS.md).
- `docs/` — formato de paquete ([paquete.schema.json](docs/paquete.schema.json)), modelos 3D ([MODELOS.md](docs/MODELOS.md)) y pruebas.

## Paquetes de personalización

Todo lo que da personalidad al juego sale de un **paquete**: nombre, título, lema y logo; tema (CSS y fuentes); textos;
reglas por defecto; enemigos, objetos y trajes (nombre, icono, color, valores) con el comportamiento o el efecto que tienen
en el motor; modelos 3D, muros, fondos, iconos, sonidos y niveles incluidos. Un paquete es una carpeta con un
`paquete.json` (formato en [docs/paquete.schema.json](docs/paquete.schema.json), plantilla comentada en
[paquetes/vacio/](paquetes/vacio/LEEME.md)) que **hereda** del paquete `base` lo que no trae. Solo datos, CSS e imágenes:
nada de código.

- El paquete va **siempre en la dirección**: `juego.html?paquete=<id>` (y `caras.html?paquete=<id>`). No hay paquete
  por defecto: sin `?paquete=`, o con uno que no existe o no carga, la página no arranca y muestra
  **«Falta Paquete de Personalización»** con enlaces a los que hay. Los enlaces entre páginas conservan el paquete.
- En **Configuración → Paquete** se cambia a otro (se recarga la página con su `?paquete=`), se **importan** paquetes
  `.paquete.zip` (quedan guardados en el dispositivo), se exportan y se borran los importados (no el que está en uso).
- Un nivel guarda con qué paquete se hizo y qué es cada tipo; si se juega con otro paquete, cada enemigo u objeto que
  no exista se cambia por el que hace lo mismo (o se quita) y se avisa.
- Cada publicación con marca propia lleva su `manifest.webmanifest` (nombre e icono al instalarla): es estático. Su
  `start_url` dice con qué paquete abre la aplicación instalada (aquí `juego.html?paquete=frikimalismo`).
- **PakEd** (`paked.html`, o Configuración → Paquete → *Crear o editar paquetes*) edita un paquete sin tocar el JSON:
  ficha, identidad y logo, colores y letra (variables del tema y CSS), todos los textos, reglas y mejoras, jugador y
  trajes (también quitarlos, menos el básico, o que no se puedan elegir), enemigos y objetos (también nuevos, o dejarlos
  fuera del paquete), modelos (una pestaña por pieza: el hecho con código, que se copia y se cambia, y el `.glb`, que se
  activa o no, con vista 3D), muros, fondos (que se usan o no), iconos, sonidos y grupos de niveles (de un
  `.niveles.zip` o de los niveles propios del juego), y un apartado *Avanzado* con el `paquete.json` tal cual. Cada
  campo vacío toma el valor del paquete del que hereda, que se ve como sugerencia. Comprueba el paquete mientras se
  edita (también completo, con lo heredado), lo **exporta** como `.paquete.zip`, lo **guarda en el juego** del
  navegador y lo **prueba** en una vista previa. Abre paquetes del juego (`paked.html?abrir=<id>`) y `.paquete.zip`;
  lo que se está editando se guarda solo en el navegador. Un paquete incluido con el juego se puede exportar, pero
  para guardarlo en el juego hay que cambiarle el id.
- `base` es el juego neutro: sin marca, con los modelos hechos con código (`paquetes/base/modelos/*.json`, ver
  [MODELOS.md](docs/MODELOS.md)) y un nivel de práctica.
- `aquila` (**X-mas Crackers**, `juego.html?paquete=aquila`) es la edición de Navidad del AMPA del Colegio Aquila (Parla):
  jugador con vaqueros y camisa de cuadros (y trajes de jersey navideño y de abrigo con bufanda), tres elfos (Jingle,
  Tinsel y Pepito) y Papá Noel de jefe final con su campana, regalos de colores al azar, petardos, explosiones de confeti,
  muros de nieve y de pan de jengibre, chimenea de salida, sonidos propios y 5 niveles. Todo se genera con los scripts de
  `herramientas/paquete-aquila/` (modelos, imágenes, sonidos y niveles; el logo del AMPA se pasa como argumento a
  `imagenes.py`).
- Claves técnicas del motor que no son de la marca y no cambian (para no perder datos guardados): la base de datos
  `frikibomber`, las claves `fb…` de `localStorage`, la extensión `.frikibomber.zip`, los mensajes `frikibomber-preview`
  del visor y los ids de tipo `wander`, `coin`… de los niveles.

## Probar en local

```
python -m http.server 8765
```

(o `npm run serve`, sin Python). Pruebas: `npm test` y `npm run test:e2e` (ver [docs/PRUEBAS.md](docs/PRUEBAS.md)).

Abre <http://localhost:8765/juego.html?paquete=frikimalismo> o `?paquete=base` (lo mismo con `caras.html`).
También está publicado en <https://skymaker.github.io/BombClone/juego.html?paquete=frikimalismo>. Para jugar en el móvil (y para la AR en Android) hace falta servirlo por HTTPS.

El juego se pone a pantalla completa con el primer toque (se puede desactivar en el menú o en la pausa) y no deja ampliar con dos dedos.
En iPhone el navegador no permite la pantalla completa: hay que usar «Compartir → Añadir a pantalla de inicio» (`manifest.webmanifest`).

Controles: joystick táctil + botón de bomba, o WASD/flechas + espacio en PC (Esc pausa). En el menú está «Cómo jugar».

## Menú

- **Estilo Cómic** en toda la interfaz del juego: paneles amarillos con tramado de puntos, contornos negros gruesos,
  sombras duras y letra de viñeta (Bangers). El marcador y los avisos son bocadillos blancos (las vidas, en rojo), el
  botón de bomba es un estallido amarillo y el título FRIKIBOMBER va en rojo inclinado. La bomba del logo de
  Frikimalismo FM es la de siempre. Todo está en el tema del paquete, `paquetes/frikimalismo/tema.css` (también las
  reglas de la página de caras, `caras.html`); con el paquete `base` el juego tiene su estilo sobrio.
- El menú principal solo tiene **Jugar**, **Cómo jugar**, **Configuración** y el **carrusel de niveles**: el nivel elegido
  en el centro (vista previa del mapa y nombre) y sus vecinos cortados a los lados, desvaneciéndose hacia fuera. Se cambia
  deslizando, con las flechas (también del teclado) o tocando uno de los lados; tocar el del centro o Intro lo juega.
  Orden: paquete incluido, los de los grupos activos y los sueltos (del más reciente al más antiguo).
  Se recuerda el último. Al ganar, **Siguiente nivel** pasa al siguiente del carrusel.
- **Configuración**: mejoras aleatorias, sonido, pantalla completa, fondo, paquete de personajes y caras, la lista de niveles
  (exportar, borrar, con su dificultad), importar y los paquetes de niveles.
- **Fondo** (en Configuración): el degradado de siempre, con un selector para cambiarle el color (el centro es el color
  elegido; el medio y el borde salen oscureciéndolo), los del paquete (**Cómic**, `paquetes/frikimalismo/fondos/comic.webp`, 1920×1080) o imágenes
  propias con **Subir imagen**. Las subidas se reducen a 1920 px por el lado más largo, se recomprimen (WebP, o JPEG si el
  navegador no sabe hacer WebP) y se guardan en el dispositivo (IndexedDB, meta `background`); se pueden borrar.
  La imagen cubre toda la pantalla (recortada al centro si la proporción no coincide). En realidad aumentada no hay fondo.
- La pausa solo tiene continuar, reiniciar, editar el nivel, pantalla completa y volver al menú.

## Paquete incluido: «Temporada 1»

Once niveles integrados (`paquetes/frikimalismo/niveles/temporada-1/`, ids `builtin-fb01` … `builtin-fb11`): diez de dificultad creciente
y uno extra con el jefe final. El tiempo necesario estimado va apretando cada vez más el límite (del 37 % al 80 %):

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

El nivel extra es más grande: una arena central abierta, con cuatro columnas para cubrirse, donde el jefe se mueve a
gusto, y una franja estrecha en el borde (pilares cada dos casillas y muchos bloques) por la que casi no cabe. Ahí están
los esbirros, las mejoras, la llave y la salida.

Los dos primeros se ganan eliminando a los enemigos y llegando a la salida; desde el tercero hace falta también la llave.
Cada vez hay menos mejoras escondidas.

### Dificultad (1-100)

`levelDifficulty(L)` (`js/core/dificultad.js`) suma ocho factores ponderados, cada uno entre 0 y 1:

- **Tiempo 25**: tiempo necesario estimado / tiempo límite. Hasta un 25 % no aprieta; desde el 90 %, al máximo.
- **Enemigos 30**: Opinólogo 1, Spoiler 2,2, Troll 3, por su velocidad y vida respecto a las normales (/22).
- **Mejoras 12**: cuantas menos mejoras en el mapa (y menos bombas, alcance y velocidad iniciales), más difícil.
- **Vidas 10**, **densidad 8** (enemigos por 100 casillas transitables), **cercanía 7** (pasos hasta el enemigo
  más cercano), **objetivo 4** (solo enemigos, con salida o con llave) y **tamaño 4**.

**Tiempo necesario** (`estimateLevelTime(L)`), en segundos:

- Recorrido: el camino más barato inicio → llave → salida. Cada casilla cuesta 1/velocidad efectiva (70 % de la
  inicial) y cada bloque, además, mecha + llama + 1 s. Si la llave o la salida están bajo un bloque, ese tramo ×1,6.
- Enemigos: por cada uno, la mitad del camino hasta su sitio, más los intentos × (mecha + 1,5 s): Opinólogo 1,5,
  Spoiler 1,2 y Troll 1,5 por cada vida.
- Margen de 10 s.

Configuración muestra la dificultad de cada nivel. El editor externo debe mostrarla en vivo, con el detalle de cada
factor, y avisar si el tiempo no alcanza o va muy justo (más del 90 % del límite).

El paquete incluido no se edita ni se borra; se puede desactivar y exportar como `.niveles.zip` (al importarlo, sus
niveles pasan a ser propios y editables).

## Grupos de niveles

- En Configuración → Paquetes de niveles: el incluido y los grupos propios. Cada uno tiene un interruptor para
  activarlo o desactivarlo: los niveles de un paquete desactivado no salen en el carrusel (salvo que estén también en uno activo).
- Grupos propios: crear, renombrar, borrar (no borra sus niveles) y elegir sus niveles con casillas.
  Un nivel puede estar en varios grupos.
- **Exportar** un grupo genera `<nombre>.niveles.zip`: `grupo.json` (`{tipo:'paquete-niveles', version:1, nombre, niveles:[{carpeta, nombre}]}`)
  y cada nivel en `niveles/NN-nombre/` con su `level.json`, `assets.json` y `assets/` (como el .zip de un nivel suelto).
- **Importar** (en Configuración) reconoce el paquete y lo añade como grupo nuevo con todos sus niveles.
- Se guardan en IndexedDB (`meta 'levelGroups'` = `{groups:[{id, name, levels, created, off}], builtinOff}`).

## Estado

Todas las fases están hechas:


1. Datos: formato de nivel, IndexedDB, exportar/importar `.zip`
2. Motor 3D: tablero, bombas, explosiones en cadena, movimiento, controles
3. Items y power-ups, llave y puerta de salida (skins por imagen o `.glb`)
4. Enemigos configurables (vagabundo, perseguidor, bombardero)
5. Caras desde foto o cámara (quitar fondo con MediaPipe + encuadre)
6. AR: WebXR sobre superficies (solo Android compatible)
7. Editor de niveles (retirado del juego: pasa a ser una aplicación aparte)
8. Nivel de prueba diseñado a mano y pulido: presentación con el objetivo, récords por nivel, resumen al acabar, sonido sí/no y pantalla «Cómo jugar» (el nivel de prueba se retiró después: lo sustituye el paquete «Temporada 1»)

## Mejoras

- Al morir se pierden todas las mejoras (bombas, alcance, velocidad, patada y atravesar). Cada nivel puede desactivarlo en Reglas.
- Al pasar al siguiente nivel por la salida («Siguiente nivel») se conservan las mejoras conseguidas: bombas, alcance,
  velocidad, patada y atravesar bloques, sin pasar de los topes del nuevo nivel. El escudo y las vidas no: cada nivel empieza
  con las suyas. Reintentar un nivel o empezarlo desde el menú lo empieza sin mejoras.
- Opción «Mejoras: aleatorias en cada partida» en el menú y en la pausa: reparte las mismas mejoras del nivel en bloques al azar cada vez que se juega.

## Realidad aumentada

Solo en móviles Android compatibles (Chrome con ARCore), con WebXR: el tablero se coloca sobre el suelo o una mesa.
En el resto de dispositivos (iPhone incluido) el botón de AR no aparece y se juega en 3D normal.

## Salida

La salida es un anillo tipo Stargate (`paquetes/frikimalismo/modelos/salida.glb`, modelo propio de 19 KB). Gira despacio sobre sí misma; si está
entre dos muros arriba y abajo empieza girada 45°. Cerrada, el anillo está vacío y las luces apagadas; al abrirse, sale del
centro un remolino de olas azules. Con una imagen propia del nivel, la imagen gira dentro del anillo; un `.glb` propio
sustituye al anillo.

## Llave

La llave es un ZPM propio (`paquetes/frikimalismo/modelos/llave.glb`, 20 KB, sin texturas) con los colores de una vidriera: ámbar, verde y
rojo con líneas de plomo y la tapa en flor. Flota, gira y brilla con un halo ámbar que late, para que destaque entre los
bloques. Bloqueada (mientras quedan enemigos) se ve semitransparente y sin brillo.

Las llamas son **lenguas de fuego** (`paquetes/frikimalismo/modelos/llama.glb`, una sola lengua amarilla en la base y roja en la punta):
7 en la casilla de la bomba y 5 en cada casilla de los brazos, cada una con su altura y su baile. La explosión **se
expande** desde el centro: llega a cada casilla 0,05 s después que a la anterior (0,2 s en total como mucho, por largo
que sea el alcance) y cada tramo sale estirándose hacia fuera con un pequeño rebote. Es solo el dibujo: la llama quema
desde el primer momento en todo su alcance.

## Enemigos

Los enemigos no saben dónde están las bombas: solo se apartan de las que ven. Ven una bomba si está en su campo de visión
(120°, hacia donde miran), a menos de 10 casillas y sin muros ni bloques en medio; también las suyas y aquellas con las que
se topan. Una vez vista, la recuerdan hasta que explota. Las llamas sí las evitan siempre.
Al enterarse de una bomba (verla, toparse con ella o ponerla), con **1/6** de probabilidad le hacen caso omiso: no se
apartan de su explosión, aunque siguen sin poder atravesarla. Maximus Influencer no: siempre las evita.

Tocar a un enemigo es morir, pero solo cuenta su cuerpo: sus centros tienen que estar a menos de 0,45 casillas
(se puede pasar rozándole).

### Jefe final: Maximus Influencer (`boss`)

- Ocupa **2×2 casillas** (en el nivel, `x`/`y` es la de arriba a la izquierda) y solo se mueve por huecos de 2×2 libres.
  Es el mismo cuerpo que los demás al doble, con un micrófono de podcast montado en un bastón que agarra con la mano
  derecha (en reposo, apoyado en el suelo). Su cara va al 150 % de la de un enemigo normal: se dibuja a 512 px y la imagen se amplía con
  interpolación de calidad y un leve desenfoque para que no se vea pixelada; la recortada va algo más alta.
- Aguanta **20 bombazos**: le quita un punto cualquier llama en cualquiera de sus casillas, con 1,2 s de parpadeo
  entre golpe y golpe. La vida que le queda sale en el marcador. Tocarle es morir, pero solo cuenta su cuerpo: un
  círculo de 0,8 casillas de radio en el centro de sus 4 casillas (se puede pasar rozando sus esquinas).
- Va a la **mitad de la velocidad inicial del jugador** (1,7 con las reglas por defecto), salvo que el nivel le fije otra.
- Si tiene al jugador a 8 casillas o menos, levanta el bastón y **lanza hasta 4 bombas** (del tamaño normal, llama de
  1 casilla) a casillas libres que están a 2 pasos de las suyas, las más cercanas al jugador: su explosión no le alcanza.
  Mientras vuelan y hasta **2 s** después de que estalle la última, no se mueve. Cuando han estallado todas, espera
  **10 s** para la siguiente oleada.
- **Bombas de fogueo**: en un 35 % de las oleadas, una de sus bombas no explota y suelta una mejora (+1 bomba,
  +1 alcance, velocidad, escudo, patada o vida extra).
- **Reloj de arena**: si quedan **30 s o menos**, en cada oleada una de sus bombas se convierte en un reloj de arena
  que da **60 s más**. Al bajar de 30 s acorta la espera y lanza aunque el jugador esté lejos, para que dé tiempo a
  cogerlo. Es un objeto especial (`SPECIAL_ITEMS`): solo aparece así, no se pone en los niveles y estos no lo admiten.
  Las bombas de fogueo y la del reloj no explotan nunca, ni aunque les llegue una llama.
- Conoce todas las bombas (las suyas, también las que van por el aire, y las del jugador) y se aparta de sus
  explosiones con sus 4 casillas: sus propias bombas sí le harían daño, pero no se mete en ellas.

## Personajes

- Cuerpo propio (`paquetes/frikimalismo/modelos/personaje.glb`, 61 KB): campesino low-poly sin cabeza con capucha, cinturón y botas, textura de
  paleta propia; la camisa se pinta del color de cada personaje. Los codos se doblan al andar.
- Cara en **tarjeta** (sobre los hombros) o **recortada** (sin marco, con borde de pegatina, grande y delante del cuerpo).
- Trajes del jugador: básico, superhéroe (capa y emblema) y locutor (micrófono y chapa FM).
- Enemigos y objetos con guiños a Frikimalismo FM: Opinólogo (antena encima de la cara), Spoiler (cuernos encima de la cara) y Troll (mochila bomba); MX Dollars (al cogerlos sale un aviso fugaz «MX Dollars» en grande).
- Cada nivel puede fijar los suyos (`skins` y `rules` del nivel); lo que no fije sale del paquete de caras en uso.

## Caras y paquetes (`caras.html`)

- Un **paquete** es un reparto completo por temática (p. ej. «Frikimalismo FM», «Familia»): cara, color y estilo de cara
  del jugador, Opinólogo, Spoiler y Troll (y el traje del jugador), más las caras sueltas del tema.
- El juego usa el paquete **en uso** y cambia a todos los personajes a la vez. Se elige en `caras.html` o, si hay varios,
  con el botón «Personajes: …» del menú del juego, que pasa al siguiente.
- **Nueva cara**: cámara o foto, quitar el fondo con MediaPipe y encuadrar; se añade al paquete y al personaje elegido.
- **Caras del paquete**: tocar una se la pone al personaje elegido; con el lápiz se renombra, se descarga como PNG o se
  quita del paquete. En «Otras caras» están las de los demás paquetes y las sueltas: tocar una la añade.
  Una cara puede estar en varios paquetes; borrar un paquete no borra sus caras.
- **Exportar** un paquete genera `<nombre>.caras.zip` con `paquete.json` (reparto) y `caras/*.png`. **Importar** lo
  recupera entero como un paquete nuevo; un .zip cualquiera de imágenes también vale (paquete con el nombre del .zip).
  - Cada PNG exportado lleva dentro una marca (bloque tEXt «Frikibomber» con nombre e id): al importar en otro navegador
    conserva el nombre y no se duplica la que ya estaba (mismo id, o mismo nombre y tamaño).
  - Imágenes `.png` (también `.jpg` o `.webp`), en la raíz o en carpetas; se ignoran `__MACOSX` y ocultos. Lo ideal:
    cuadradas, unos 432 × 432 px y con fondo transparente. Más de 1024 px se reducen. Hasta 200 por .zip.
- Se guarda en IndexedDB (`meta 'facePacks'`). La primera vez, el reparto anterior y todas las caras pasan a «Mi paquete».

## Ordenador y móvil

- Se considera ordenador el dispositivo cuyo puntero principal es un ratón o un panel táctil
  (`(hover: hover) and (pointer: fine)`). En ordenador el juego no muestra el joystick ni el botón de bomba (se juega con
  el teclado) y la ayuda solo explica los controles de cada versión.

## Editor de niveles

El juego ya no trae editor: será una aplicación aparte (fase 5 de [PLAN.md](PLAN.md); especificación en
`docs/ESPEC-EDITOR.md`). Los niveles propios se meten importando un `.zip`, un `.json` o un `.niveles.zip`.
El editor que había está en el historial de git (`editor.html`, commit `560a2da`). Para el editor externo el juego ofrece
un visor 3D: `juego.html?preview=1` en un iframe, que monta los niveles que recibe por `postMessage`.

## Código

- Los iconos son SVG propios (sin emojis), en `js/core/iconos.js`.
- La capa de datos (formato de nivel, IndexedDB, `.zip`, paquetes de caras) está en `js/core/` y la usan `juego.html` y
  `caras.html`.
