# Paquete vacío (plantilla)

Plantilla para crear un paquete de personalización desde cero. **Todo lo que se puede personalizar va entre
corchetes**, con su nombre: `"[NOMBRE DEL JUEGO]"`. Para crear un paquete:

1. Copia esta carpeta a `paquetes/<id-de-tu-paquete>/`.
2. Sustituye cada `[…]` por su valor (sin los corchetes). Lo que esté sin corchetes es técnico y no se cambia.
3. Lo que no quieras personalizar, **bórralo**: el juego usa el valor del paquete `base`. Un paquete con algún `[…]`
   sin rellenar no se puede cargar.

> Estado: el formato es el borrador de la fase 2 de [PLAN.md](../../PLAN.md). El juego todavía no carga paquetes;
> lo hará en la fase 3.

## Archivos

| Archivo / carpeta | Qué es |
|---|---|
| `paquete.json` | Ficha del paquete: identidad, tema, reglas, enemigos, objetos, modelos, sonidos… |
| `textos/[IDIOMA POR DEFECTO].json` | Todos los textos de la interfaz en el idioma por defecto (renómbralo, p. ej. `textos/es.json`). Otro idioma: otro archivo (`textos/en.json`) y su línea en `paquete.json → textos` |
| `tema.css` | Colores y letra |
| `manifest.webmanifest` | Para instalar el juego en el móvil (nombre, colores, icono) |
| `logo/` | Logo del menú e icono de la aplicación |
| `fondos/` | Imágenes de fondo |
| `modelos/` | Modelos 3D `.glb` (ver [docs de modelos](../../modelos/LEEME.md)) |
| `iconos/` | Iconos SVG propios (24 × 24) |
| `sonidos/` | Sonidos (`.ogg`, `.mp3` o `.wav`) |
| `niveles/<carpeta>/` | Un paquete de niveles, igual que un `.niveles.zip` descomprimido: `grupo.json` y una carpeta por nivel con `level.json` y `assets.json` |
| `caras/` | Reparto de caras por defecto, igual que un `.caras.zip` descomprimido: `paquete.json` y las imágenes en `caras/caras/` |

Las rutas que se escriben en los `.json` son relativas a la carpeta del paquete (salvo dentro de `niveles/` y `caras/`,
que siguen su propio formato). No se admite JavaScript en un paquete: solo datos, CSS e imágenes, modelos y sonidos.

## Tipos de valor

| En el nombre del hueco | Qué poner | Ejemplo |
|---|---|---|
| `COLOR` | Color CSS | `"#ffb703"` |
| `ID` | Minúsculas, números y guiones, único | `"piratas"` |
| `NOMBRE`, `TEXTO`, `AVISO`, `MENSAJE`, `DESCRIPCIÓN` | Texto | `"Capitán Garfio"` |
| `(s)` | Segundos (número) | `180` |
| `VELOCIDAD` | Casillas por segundo (número) | `2.3` |
| `VIDA`, `PUNTOS`, `BOMBAS`, `ALCANCE` | Número entero | `100` |
| `PESO` | Número ≥ 0: lo probable que salga, frente a los demás pesos de su grupo | `5` |
| `PROBABILIDAD` | Número entre 0 y 1 | `0.35` |
| `(sí/no)` | `true` o `false` | `true` |
| `ARCHIVO`, `MODELO`, `IMAGEN`, `SONIDO` | Ruta dentro del paquete | `"modelos/personaje.glb"` |
| `ICONO` | Nombre de un icono del juego o de `iconos` | `"bomb"` |
| `ESTILO DE CARA` | `"card"` (tarjeta) o `"cutout"` (recortada) | `"card"` |
| `OBJETIVO` | `"exit"`, `"key-exit"`, `"enemies-exit"`, `"enemies-key-exit"` o `"enemies"` | `"enemies-key-exit"` |
| `PIEZA DEL MODELO` | Prefijo de las piezas de `personaje.glb` que se muestran (`acc_…`, `traje_…`) | `"acc_pirata"` |
| `(usa {x})` | Texto que puede llevar ese dato entre llaves | `"¡Has derrotado a {enemigo}!"` |

## paquete.json, apartado por apartado

- **Ficha**: `id` (también el nombre de la carpeta), `nombre`, `autor`, `descripcion` y `motorMinimo`
  (versión del juego que hace falta, p. ej. `"1.0"`).
- **identidad**: nombre del juego (pestaña del navegador y al instalarlo), nombre corto (bajo el icono), título del
  menú, lema bajo el título, logo (`.svg` o `.png` cuadrado, dentro de la bomba del menú), `logoMenu` (opcional: una
  imagen con fondo transparente que sustituye a la bomba entera) e icono de la aplicación (`.png` de 512 × 512).
- **tema**: el CSS, las fuentes (URL de Google Fonts o archivos `.woff2` del paquete) y el fondo con el que empieza
  (`inicial`: el `id` de uno de `fondos`, o `"degradado"` para el degradado de color).
- **textos**: un archivo por idioma. La clave es el código del idioma (`"es"`).
- **reglas**: valores por defecto de los niveles (cada nivel puede cambiarlos).
- **mejorasAleatorias**: con «Mejoras: aleatorias», cuánto sale cada mejora.
- **jugador**: color de la camisa, estilo de cara, traje por defecto y la lista de **trajes**. Cada traje dice qué
  piezas del modelo enseña (`pieza`) y qué dibujo lleva en el pecho (`emblema`: texto corto o imagen). Para añadir
  trajes, copia el bloque. `"seleccionable": false` lo quita de los que se pueden elegir; `"quitar": true` quita uno
  heredado (el básico, `basic`, no se puede quitar). `cara`: imagen de la cara por defecto (`.png` con el fondo
  transparente); la que elija el jugador en «Caras» la sustituye. `ropa`: imagen que sustituye la textura del material
  `ropa` del cuerpo (con la UV del modelo), para que el jugador lleve otra ropa que los enemigos.
- **enemigos**: los cuatro huecos que hoy reconocen los niveles. La clave (`wander`, `chaser`, `bomber`, `boss`) y el
  `comportamiento` son técnicos:
  - `vagabundo`: deambula; `perseguidor`: va a por el jugador y esquiva bombas; `bombardero`: pone bombas cuando
    tiene al jugador a tiro; `jefe`: ocupa 2 × 2 casillas y lanza oleadas de bombas (sus `ajustes`).
  - `accesorio`: piezas del modelo del personaje que lleva (antenas, cuernos, mochila…).
  - `cara`: imagen de su cara por defecto, como la del jugador.
  - `ropa`: textura de su cuerpo, como la del jugador.
- **objetos**: igual, con su `efecto` técnico. `aviso` (solo la moneda) es el letrero grande al cogerla.
  El reloj de arena es `especial`: solo lo suelta el jefe, no se pone en los niveles.
  En enemigos y objetos, `"incluir": false` deja uno (también heredado) fuera del juego; la llave no se puede dejar fuera.
- **modelos**: por pieza, un `.glb` o un modelo hecho con código (`.json`); o los dos con
  `{ "codigo": …, "glb": …, "usarGlb": false }` para no usar el `.glb`. Lo que no se ponga se hereda (de `base`, los
  hechos con código). Los nombres de piezas y materiales que tienen que llevar, y el formato del `.json`, están en
  [docs/MODELOS.md](../../docs/MODELOS.md).
- **muros** y **muroPorDefecto**: texturas de muro entre las que elige cada nivel (copia el bloque para más). Cada
  muro puede ser un `.glb` (`modelo`) o un modelo hecho con código (`codigo`, `.json`).
- **suelo**: los dos `colores` de las casillas, el color de la `base` del tablero y, si se quiere, la `imagen` de una
  casilla (se repite en todas). Un nivel con imagen de suelo propia la sustituye.
- **explosion**: el efecto de la explosión por defecto (`porDefecto`) y los demás que el jugador puede elegir en
  Configuración (`opciones`): `llamas` (con el modelo «llama»), `confeti`, `purpurina`, `serpentinas`, `pompas`,
  `estrellas`, `caramelos`, `polvos` o `nieve`. Borra las que no quieras; sin este bloque, llamas.
- **fondos**: imágenes de fondo que se ofrecen en Configuración (1920 px por el lado largo, `.webp` o `.jpg`).
  `"usar": false` deja uno (también heredado) sin usar.
- **iconos**: iconos propios o que sustituyen a los del juego. La clave es su nombre (el mismo que se pone en `icono`).
- **sonidos**: un archivo por momento del juego (`oleada`: cuando el jefe lanza sus bombas). Los que no se pongan
  usan el sonido sintetizado.
- **niveles**: las carpetas de paquetes de niveles que trae (salen en el carrusel en este orden).
- **caras**: la carpeta con el reparto por defecto.

## Nivel (`level.json`)

Mapa en `tiles`: una cadena por fila, todas del mismo largo: `#` muro, `B` bloque que se rompe, `.` suelo.
Las posiciones son columna (`x`) y fila (`y`) desde 0, arriba a la izquierda. `type` de enemigos y objetos: una
clave de `enemigos` u `objetos`. Un objeto o la salida sobre un `B` queda escondido hasta que se rompe el bloque.
Formato completo en `js/core/nivel.js`.
