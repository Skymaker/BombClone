# Pruebas

Las herramientas de pruebas solo se usan al desarrollar (`package.json`, `devDependencies`). El juego se publica tal
cual: páginas HTML y módulos de `js/`, sin compilar y sin `node_modules`.

Primera vez:

```
npm install
npx playwright install chromium
```

| Orden | Qué hace | Tiempo |
|---|---|---|
| `npm test` | Pruebas unitarias de `js/core/` con `node --test` (sin navegador) | segundos |
| `npm run test:e2e` | Pruebas en navegador con Playwright (Chromium sin ventana, WebGL por software) | 3-4 min |
| `npm run test:capturas` | Compara las capturas de referencia | 1 min |
| `npm run test:capturas:actualizar` | Rehace las capturas de referencia (solo cuando el cambio de aspecto es buscado) | 1 min |
| `npm run test:all` | Todo | 4-5 min |
| `npm run serve` | Servidor estático en <http://localhost:8765> (el mismo que usan las pruebas) | — |

Playwright arranca solo su servidor (`tests/servidor.mjs`, puerto 8799). Tras un fallo, el informe con capturas y
trazas está en `test-results/` (y en el CI, en el artefacto `informe-playwright`).

## Qué hay

```
tests/
  unit/          node --test: js/core sin DOM ni Three.js
    entorno.js   IndexedDB en memoria (fake-indexeddb), JSZip de npm y el paquete frikimalismo (leído del disco)
    paquete-disco.js  cargar un paquete de paquetes/ desde el disco
    util, nivel, catalogo, dificultad, almacen, zip
    paquetes     validador, fusión, herencia, base y frikimalismo completos, «sin marca en el motor»
    paquetes-zip importar/exportar .paquete.zip, niveles de otro paquete (tipos por comportamiento/efecto)
    migracion    IndexedDB de la versión 1 a la 2 (almacén packs) sin perder nada
    paquete-vacio  la plantilla paquetes/vacio cubre todo lo personalizable
    paked        PakEd sin página: caminos (poner/quitar con poda), variables CSS, textos, grupos de niveles
    modelo-codigo  formato de los modelos hechos con código: los de base son válidos, errores de forma, medidas y materiales
  e2e/           Playwright
    ayuda.js     abrirJuego, jugar, estado, avanzar…
    arranque     el juego y caras.html abren sin errores; los modelos .glb cargan
    partida      partida guiada: mover, bomba, bloque, objeto, morir, sin vidas, sin tiempo, salida, enemigo, semilla
    niveles      dificultad de «Temporada 1», todos los niveles incluidos montan y corren, carrusel
    importar     nivel .json/.zip y paquete .niveles.zip (ida y vuelta), archivos rotos
    caras        caras.html: importar y exportar un paquete .caras.zip
    interfaz     menús, pausa, controles por dispositivo y capturas (@captura); en ordenador y en móvil
    paquetes     ?paquete=base (juego neutro), sin paquete («Falta Paquete de Personalización»), enlaces entre
                 páginas con el paquete, un paquete guardado desde PakEd se abre por la dirección, Configuración sin
                 apartado de paquete de personalización
    visor        el visor ?preview=1 para el editor de niveles externo
    paked        PakEd: crear y editar un paquete, exportarlo, probarlo en el juego, errores, abrir uno incluido;
                 quitar trajes, dejar fuera enemigos y objetos, copiar y cambiar un modelo hecho con código y su .glb
  fixtures/      niveles de prueba, la dificultad esperada de «Temporada 1» y paquetes válidos e inválidos (paquetes/)
  servidor.mjs   servidor estático
  png.js         PNG mínimos para las pruebas
```

## Ganchos del juego para las pruebas

`juego.html` acepta dos parámetros que no cambian nada si no se ponen:

- `?semilla=N`: todo el azar (`Math.random`) sale de una semilla, así una partida se repite igual.
- `?prueba`: el tiempo de juego no corre solo; lo avanza `FB.avanzar(segundos)`.

Y `window.FB` (la consola de depuración) tiene, además de lo de siempre:

| | |
|---|---|
| `FB.listo` | `true` cuando el juego ha terminado de arrancar |
| `FB.jugar(nivel, semilla = 1)` | empieza un nivel (objeto JSON) con el azar recién sembrado |
| `FB.empezar()` | salta la presentación del nivel |
| `FB.avanzar(s)` | avanza `s` segundos de juego en pasos de 1/60 |
| `FB.mover(dir, s)` | mantiene pulsada una dirección (`'u' 'd' 'l' 'r'`) durante `s` segundos |
| `FB.irA(x, y)` | lleva al jugador al centro de una casilla |
| `FB.bomba()` | pone una bomba |
| `FB.estado()` | resumen de la partida: jugador, enemigos, bombas, objetos, salida, casillas (`#` muro, `B` bloque, `*` ardiendo) y pantalla visible |
| `FB.semilla(n)` | vuelve a poner la semilla |

Todo esto se puede usar también a mano desde la consola del navegador para reproducir un fallo.

## Capturas de referencia

Están en `tests/e2e/interfaz.spec.js-snapshots/` y dependen del sistema operativo y de las fuentes (el nombre del
archivo lleva `-win32`, `-linux`…). Por eso el CI no las ejecuta: se comprueban en local antes de subir un cambio que
toque el aspecto. Si el cambio es buscado, se rehacen con `npm run test:capturas:actualizar` y se suben junto con él.

## Lo que no se prueba automáticamente

Comprobar a mano antes de publicar un cambio que pueda afectarles:

- [ ] **Realidad aumentada** en un Android con ARCore: aparece el botón, se coloca el tablero y se juega.
- [ ] **Cámara** en `caras.html`: hacer una foto, quitar el fondo (MediaPipe), encuadrar y usar la cara.
- [ ] **Sensación de juego** en móvil y en ordenador: joystick, botón de bomba, teclado, sonido, pantalla completa.
- [ ] **iPhone**: «Añadir a pantalla de inicio» abre a pantalla completa.
