# Modelos 3D

Los modelos 3D los pone cada paquete (`modelos` y `muros` de su `paquete.json`), en formato `.glb`; los de
Frikibomber están en `paquetes/frikimalismo/modelos/`. Lo que el paquete no trae (el paquete `base` no trae ninguno)
lo hace el juego con código. Esta guía vale para cualquier paquete: el juego busca por nombre las piezas que anima y
los materiales que cambia. Los accesorios de los enemigos (`acc_<accesorio>`) y los trajes (`traje_<pieza>`) se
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
- Si falta un archivo o no se puede cargar, el juego usa su versión integrada (la original).
- Se pueden recuperar los originales desde el historial de git.

## Nombres que usa el juego

### personaje.glb
- Piezas animadas: `cuerpo` (sube y baja al andar), `piernaI`, `piernaD`, `brazoI`, `brazoD` (giran en su eje X).
  Conviene que el origen de piernas y brazos esté en la cadera y el hombro.
- `antebrazoI`, `antebrazoD` (opcionales): hijos de su brazo con el origen en el codo; el juego los dobla hacia
  delante al andar, más cuando su brazo va adelante. El modelo ya trae los codos un poco doblados.
- Material **`piel`**: se pinta con el color de cada personaje (en el modelo actual, la camisa y las mangas).
  El resto se queda como está: material `ropa`, con una textura de paleta (32 × 32 px, 16 colores en cuadros de 8 px).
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

## Lo que no está aquí

El suelo y la base (dependen del tamaño de cada nivel), las caras, la burbuja del escudo, el remolino de la salida
y las partículas se generan con código en `juego.html`.
Los objetos y la salida de un nivel concreto se pueden cambiar además en el propio nivel (`skins`: imagen o modelo `.glb`).
