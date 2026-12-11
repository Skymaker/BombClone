# Modelos 3D

Los modelos los pone cada paquete (`modelos` y `muros` de su `paquete.json`). Cada pieza (personaje, bomba, llama,
bloque, objeto, llave y salida) puede tener dos:

- **Hecho con código**: un `.json` con las formas que lo componen (ver [Modelos hechos con código](#modelos-hechos-con-código)).
  El paquete `base` trae así los suyos, en `paquetes/base/modelos/`, y los demás los heredan.
- **Modelo 3D**: un `.glb`, con sus texturas. Los de Frikibomber están en `paquetes/frikimalismo/modelos/`.

Si hay `.glb`, se usa ese, salvo que el paquete lo desactive (`"usarGlb": false`): entonces se usa el hecho con código.
En `paquete.json`, `"bomba": "modelos/bomba.glb"` (o `.json`) es la forma corta; la larga es
`"bomba": { "codigo": "modelos/bomba.json", "glb": "modelos/bomba.glb", "usarGlb": true }`, y cada campo que falte
se hereda. PakEd (*Modelos 3D y muros*) tiene una pestaña por pieza para copiar y cambiar el hecho con código, subir
un `.glb`, activarlo o no, y verlo en 3D.
Esta guía vale para cualquier paquete: el juego busca por nombre las piezas que anima y los materiales que cambia. Los accesorios de los enemigos (`acc_<accesorio>`) y los trajes (`traje_<pieza>`) se
eligen con los campos `accesorio` y `pieza` del paquete.
Se pueden abrir y retocar en Blender (*Archivo → Importar → glTF 2.0*) y volver a guardar con
*Archivo → Exportar → glTF 2.0*, formato **glTF Binary (.glb)** y el mismo nombre de archivo.
El juego los carga al arrancar.

| Archivo          | Qué es                                                        |
|------------------|---------------------------------------------------------------|
| `personaje.glb`  | Jugador y enemigos: campesino low-poly sin cabeza, con todos los accesorios y trajes (61 KB) |
| `bomba.glb`      | Bomba                                                         |
| `llama.glb`      | Una lengua de fuego (el juego pone varias por casilla en llamas) |
| `muro.glb`       | Muro fijo: cubo de basalto con textura de color y de relieve, seis caras sutilmente distintas (133 KB) |
| `muro_marmol.glb` | Muro fijo de mármol blanco, igual que `muro.glb` (84 KB). Se carga sólo si un nivel lo elige |
| `bloque.glb`     | Bloque que se rompe                                           |
| `objeto.glb`     | Ficha de los objetos (monedas, mejoras, llave…)               |
| `llave.glb`      | Llave: ZPM con vidriera ámbar, verde y roja (20 KB, sin texturas) |
| `salida.glb`     | Salida: anillo tipo Stargate con chevrones (19 KB, sin texturas) |

## Reglas generales

- **1 unidad = 1 casilla.** El origen es el centro de la casilla, a ras de suelo (salvo `objeto.glb`, ver abajo).
- **El frente del personaje mira hacia +Z** (en Blender, hacia −Y; el exportador lo convierte solo).
- Se pueden cambiar formas, colores, texturas y añadir piezas libremente.
- **Hay que respetar los nombres** de las piezas y materiales que aparecen abajo: el juego los busca para animarlos
  o cambiarlos. Mayúsculas, minúsculas y sufijos como `.001` dan igual.
- Si un `.glb` no se puede cargar, el juego usa el hecho con código; si tampoco lo hay, una caja gris (los muros,
  su versión hecha con código).
- Se pueden recuperar los originales desde el historial de git.

## Nombres que usa el juego

### personaje.glb
- Piezas animadas: `cuerpo` (sube y baja al andar), `piernaI`, `piernaD`, `brazoI`, `brazoD` (giran en su eje X).
  Conviene que el origen de piernas y brazos esté en la cadera y el hombro.
- `antebrazoI`, `antebrazoD` (opcionales): hijos de su brazo con el origen en el codo; el juego los dobla hacia
  delante al andar, más cuando su brazo va adelante. El modelo ya trae los codos un poco doblados.
- Material **`piel`**: se pinta con el color de cada personaje (en el modelo actual, la camisa y las mangas).
  El resto se queda como está: material `ropa`, con una textura de paleta (32 × 32 px, 16 colores en cuadros de 8 px).
  Si el paquete da una `ropa` al jugador o a un enemigo (`jugador.ropa`, `enemigos.<tipo>.ropa`: una imagen), esa
  imagen pasa a ser la textura del material `ropa` de su cuerpo, con la UV del modelo. Así cada personaje lleva su
  ropa con un solo cuerpo (el paquete `spacewars` lo hace con las pieles de los personajes de Kenney).
  Un modelo puede no tener material `piel`: entonces el color del personaje no cambia el cuerpo.
- Accesorios: el juego deja solo el que toca y quita los demás.
  - `acc_troll`: mochila bomba del Troll (dentro de `cuerpo`, para que bote con él).
  - `acc_jefe`: bastón con micrófono de podcast del jefe final. El modelo no lo trae: lo hace el juego (`makeStaffMic`)
    y lo cuelga del puño de `antebrazoD`. Si se añade aquí una pieza con ese nombre, se usa esa (con el origen en el puño).
    El jefe es este mismo personaje escalado al doble.
  - `acc_opinologo_cara` (antena con chispa) y `acc_spoiler_cara` (cuernos): van **encima de la cara**. Todo lo que se
    llame `acc_…_cara` o `traje_…_cara` lo coloca el juego en cada momento en el borde de arriba de la tarjeta (o de la
    cara recortada), mirando a la cámara como ella. Su origen es ese borde: en el modelo están a la altura de la tarjeta.
  - `traje_heroe`: traje de superhéroe. Su `capa` ondea al andar.
  - `traje_locutor`: traje de locutor. `traje_locutor_micro` es el micrófono, colgado de `antebrazoD` (o de `brazoD` si no hay antebrazo) para que se mueva con la mano.
  - Cualquier pieza nueva cuyo nombre empiece por `traje_heroe_…` o `acc_troll_…` (por ejemplo) se trata igual.
- La cara (tarjeta o recortada) la pone el juego encima: no forma parte del modelo.

### bomba.glb
- `bola`: rueda al darle una patada. `chispa`: parpadea. El juego escala la bomba entera al latir.

### llama.glb
- Una lengua de fuego de 1 de alto con la base en el origen (unos 0,6 de ancho), con los colores en los vértices
  (amarillo abajo, naranja y rojo en la punta). El juego pone 7 en el centro de la explosión y 5 en cada casilla de los
  brazos, y escala y balancea cada una por separado.
- Solo se usa con la explosión `llamas`. Los demás efectos (`confeti`, `purpurina`, `serpentinas`, `pompas`,
  `estrellas`, `caramelos`, `polvos`, `nieve`) los dibuja el motor (`js/web/explosiones.js`); el paquete los elige en
  `explosion` (ver [paquete.schema.json](paquete.schema.json)).

### muro.glb y bloque.glb
- Material `muro` / `bloque`: si un nivel usa una imagen propia para muros o bloques, sustituye a ese material
  (si ninguno se llama así, a todos).
- `muro.glb` es un **cubo de 0,96** (12 triángulos) con la base a ras de suelo, pieza `muro_piedra`.
  El aspecto lo dan dos texturas JPEG de 768 × 512: color y relieve (mapa de normales), en un atlas de 3 × 2
  con una casilla de 256 px por cara. La piedra sigue sin cortes de una cara a otra; cada cara tiene un detalle
  sutil propio: +X lisa, −X poros (vacuolas), +Y grieta fina, −Y marcas de labra, +Z desconchón, −Z veta clara.
  `TEXCOORD_0` es la UV del atlas; `TEXCOORD_1` es una UV entera por cara, para que la imagen propia de un nivel
  se vea completa en cada cara. Si se rehace en Blender, hay que conservar las dos UV.
- `muro_marmol.glb` es el mismo cubo con mármol blanco de vetas grises: +X pulida (vetas más suaves),
  −X vetas más gruesas, +Y grieta fina, −Y marcas de cincel, +Z desconchón, −Z mancha de óxido.
- Cada nivel usa una sola textura de muro, la que fija el nivel en `skins.blocks.wallStyle`:
  basalto (por defecto, `muro.glb`) o mármol (`muro_marmol.glb`). Una imagen propia de muro sustituye a la textura.
  Para añadir otra piedra: su generador en juego.html y una entrada en `WALL_STYLES`.
- El juego apoya cada muro sobre una de sus seis caras y lo gira 0/90/180/270° al azar (siempre igual para la
  misma casilla del mismo nivel), girándolo alrededor del centro del modelo: conviene que siga siendo un cubo.
  Dos muros vecinos no enseñan la misma cara hacia el mismo lado (arriba ni en los costados).
- `bloque.glb`, con la base a ras de suelo y centrado en su casilla. El juego gira cada bloque un poco alrededor del eje
  vertical, al azar pero siempre igual para la misma casilla: tanto como le deje su planta sin salirse de la casilla
  (con un margen) y como mucho 15°. Cuanto más pequeño, más se gira. Si trae `TEXCOORD_1` (una UV entera por cara, como
  los muros), la imagen propia de un nivel va completa en cada cara.

### objeto.glb
- Ficha centrada en el origen (el juego la levanta y la hace girar).
- Material `cara`: el juego pone el dibujo de cada objeto. Material `borde`: se pinta del color de cada objeto.

### llave.glb
- ZPM de pie, con la base a ras de suelo. El juego lo escala a 0,62 de alto, lo hace flotar y girar, le pone un halo
  ámbar y hace latir el brillo (la luz propia, *emisión*, de todos sus materiales).
- Materiales `ambar`, `verde`, `rojo`, `centro` (con brillo propio) y `plomo` (las líneas oscuras de la vidriera).
- Sin texturas ni normales, como la salida. Un nivel puede cambiarla por una imagen o un `.glb` propio (`skins.items.key`).

### salida.glb
- De pie, mirando a +Z, con el centro del anillo a media altura (mide 1 casilla de ancho). El juego la hace girar despacio.
- Pieza `remolino`: círculo de **radio 1** en su plano XY local (en Blender, el plano XZ), escalado al hueco del anillo.
  El juego dibuja encima el remolino de olas azules, que aparece al abrirse la salida.
- Material `luz`: las luces de los chevrones; el juego las deja casi apagadas mientras la salida está cerrada.
- Para que pese poco no lleva texturas ni normales (el juego la ilumina en facetado) y usa colores lisos:
  materiales `salida`, `glifo`, `pista` y `pedestal`.

## Modelos hechos con código

Un `.json` con las instrucciones para montar el modelo con formas sencillas. Lo comprueba `js/core/modelo-codigo.js`
y lo monta `js/web/modelo-codigo.js`. Ejemplo (la bomba de `base`, resumida):

```json
{
  "formato": "modelo-codigo", "version": 1, "nombre": "bomba",
  "materiales": {
    "bomba": { "color": "#22253f", "rugosidad": 0.35, "metal": 0.2, "plano": true },
    "chispa": { "color": "#fff176", "sinLuz": true }
  },
  "piezas": [
    { "nombre": "bola", "forma": "icosaedro", "medidas": { "radio": 0.33, "detalle": 1 }, "material": "bomba", "pos": [0, 0.33, 0] },
    { "nombre": "chispa", "forma": "icosaedro", "medidas": { "radio": 0.07 }, "material": "chispa", "pos": [0.13, 0.77, 0] }
  ]
}
```

- **Piezas** (`piezas`, y dentro de cada una `hijos`): `nombre` (el que busca el juego), `forma`, `medidas`,
  `material`, `pos` [x, y, z], `rot` [x, y, z] en grados, `escala` (número o [x, y, z]). `moverForma` y `girarForma`
  mueven o giran la forma dentro de la pieza (para poner su origen en una articulación, como la cadera o el hombro).
  `degradado` pinta los vértices a lo largo de un eje: `{ "eje": "y", "colores": [[0, "#fff27a"], [1, "#e02a1a"]] }`
  (con un material `coloresVertice`).
- **Formas y sus medidas** (lo que falte toma el valor de Three.js):
  `caja` (ancho, alto, fondo) · `cajaRedondeada` (… y radio, segmentos) · `esfera` (radio, lados, franjas, y arcos en
  grados) · `icosaedro` (radio, detalle) · `cilindro` (radioArriba, radioAbajo, alto, lados, franjas, abierto) ·
  `cono` (radio, alto, lados) · `capsula` (radio, largo, segmentosTapa, lados) · `toro` (radio, tubo, lados, segmentos,
  arco) · `circulo` (radio, lados) · `plano` (ancho, alto, segAncho, segAlto) · `torno` (perfil: [[radio, altura]…],
  lados) · `grupo` (sin forma: solo junta hijos).
- **Materiales**: `color` y `emisivo` (#rrggbb), `brillo` (intensidad del emisivo), `rugosidad`, `metal` y `opacidad`
  (0–1), `plano` (facetado), `dobleCara`, `sinLuz` (no le afecta la luz) y `coloresVertice`. Dos cosas las pone el
  motor: `"textura": "cajon"` (el cajón de madera del bloque) y `"motor": "emblema:<pieza>"` (la chapa del pecho de un
  traje, con su emblema).
- **Dibujos del motor**: `"textura": { "dibujo": "cuadros", "colores": ["#c8102e", "#1a1a1a"], "repetir": 2 }`.
  Dibujos: `cuadros` (escocés), `rayas` (con `"diagonal": true`, a 45°), `lunares`, `copos` (de nieve) y `ladrillos`.
  De 2 a 4 colores, el primero de fondo; `repetir` es cuántas veces se repite en la pieza (número o `[x, y]`). El
  `color` del material tiñe el dibujo: con un dibujo en blancos y grises, el color del material decide el tono.
- **Variantes**: `"variantes": [{ "bloque": "#d62839", "lazo": "#ffd23f" }, …]` en la raíz del modelo. Cada
  combinación cambia el color de los materiales que nombra; el juego elige una al azar en cada bloque rompible (los
  regalos de colores del paquete `aquila`). Con una imagen de bloque propia del nivel, no se usan.
- **Muros**: un muro de «muros» puede traer su modelo hecho con código (`"codigo": "modelos/muro_nieve.json"`). Tiene
  que ser un cubo de 0,96 con la base a ras de suelo (el juego lo gira al azar) y su material principal llamarse `muro`.
- **Encima de la cara** (`acc_…_cara`, `traje_…_cara`): el juego pone su origen en el borde de arriba de la cara en
  cada fotograma (y pisa su posición). Para bajarlo un poco, mete las piezas en un grupo de dentro con su `pos`.

## Lo que no está aquí

El suelo y la base (dependen del tamaño de cada nivel; el paquete elige sus colores o una imagen en «suelo»), las
caras (el paquete puede traer las suyas: `jugador.cara` y `enemigos.<tipo>.cara`), la burbuja del escudo, el remolino
de la salida y las partículas se generan con código en `juego.html`.
Los objetos y la salida de un nivel concreto se pueden cambiar además en el propio nivel (`skins`: imagen o modelo `.glb`).
