"""Monta los modelos del paquete «starwars»: el muro de laberinto y la caja de carga que se rompe.

Uso:  python herramientas/paquete-starwars/modelos.py
Lee las dos láminas de fuentes/ (el cubo desplegado en cruz: arriba, izquierda, centro, derecha, atrás y abajo),
recorta las seis caras, las junta en un atlas de 3 × 2 (256 px por cara) y saca de su luminosidad un mapa de relieve
suave (mapa de normales). Escribe paquetes/starwars/modelos/muro_laberinto.glb y bloque.glb.
Necesita Pillow y NumPy.

Los dos son cubos de 12 triángulos, como muro.glb (ver docs/MODELOS.md): TEXCOORD_0 es la UV del atlas y
TEXCOORD_1 una UV entera por cara, para que la imagen propia de un nivel se vea completa en cada cara.
"""
import io
import json
import os
import struct

import numpy as np
from PIL import Image, ImageFilter

AQUI = os.path.dirname(__file__)
RAIZ = os.path.normpath(os.path.join(AQUI, '..', '..'))
SALIDA = os.path.join(RAIZ, 'paquetes', 'starwars', 'modelos')
CELDA = 256

# Caras en el orden de BoxGeometry de three.js: +x, −x, +y, −y, +z, −z → (columna, fila) en la cruz de la lámina.
# +z es el frente (mira a la cámara del juego); −z, la de atrás.
EN_CRUZ = [(2, 1), (0, 1), (1, 0), (1, 2), (1, 1), (3, 1)]
# Para cada cara: normal, «derecha» y «arriba» de su imagen vista desde fuera (derecha × arriba = normal)
EJES = [
    ((1, 0, 0), (0, 0, -1), (0, 1, 0)),
    ((-1, 0, 0), (0, 0, 1), (0, 1, 0)),
    ((0, 1, 0), (1, 0, 0), (0, 0, -1)),
    ((0, -1, 0), (1, 0, 0), (0, 0, 1)),
    ((0, 0, 1), (1, 0, 0), (0, 1, 0)),
    ((0, 0, -1), (-1, 0, 0), (0, 1, 0)),
]


def atlas(lamina, x0, x1, y0, y1):
    """Recorta las seis caras de la cruz (la zona que ocupa: x0..x1, y0..y1) y las junta en un atlas de 3 × 2."""
    im = Image.open(lamina).convert('RGB')
    fw, fh, margen = (x1 - x0) / 4, (y1 - y0) / 3, 2.5   # el margen quita la raya de fondo entre caras
    a = Image.new('RGB', (3 * CELDA, 2 * CELDA))
    for k, (c, f) in enumerate(EN_CRUZ):
        caja = (x0 + c * fw + margen, y0 + f * fh + margen, x0 + (c + 1) * fw - margen, y0 + (f + 1) * fh - margen)
        cara = im.crop(tuple(round(v) for v in caja)).resize((CELDA, CELDA), Image.LANCZOS)
        a.paste(cara, ((k % 3) * CELDA, (k // 3) * CELDA))
    return a


def relieve(color, fuerza):
    """Mapa de normales a partir de la luminosidad: lo oscuro (ranuras, rejillas) queda hundido."""
    alto = np.asarray(color.convert('L').filter(ImageFilter.GaussianBlur(1.2)), dtype=np.float32) / 255
    a = np.empty_like(alto)
    for k in range(6):   # cada cara por separado, para que no se mezclen en los bordes de las celdas
        x, y = (k % 3) * CELDA, (k // 3) * CELDA
        a[y:y + CELDA, x:x + CELDA] = alto[y:y + CELDA, x:x + CELDA]
    gy, gx = np.gradient(a)
    n = np.dstack([-gx * fuerza, gy * fuerza, np.ones_like(a)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    return Image.fromarray(((n * 0.5 + 0.5) * 255).astype(np.uint8))


def jpeg(im):
    b = io.BytesIO()
    im.save(b, 'JPEG', quality=88)
    return b.getvalue()


def cubo(lado):
    """Cubo con la base a ras de suelo: posiciones, normales, UV del atlas, UV por cara e índices."""
    h, pos, nor, uv0, uv1, idx = lado / 2, [], [], [], [], []
    inset = 1.5 / CELDA   # medio píxel largo dentro de la celda, para no coger el color de la vecina
    for k, (n, r, u) in enumerate(EJES):
        n, r, u = map(np.array, (n, r, u))
        c = n * h + np.array([0, h, 0])
        base = len(pos)
        for s, t in ((0, 0), (1, 0), (0, 1), (1, 1)):   # arriba-izquierda, arriba-derecha, abajo-izq., abajo-der.
            p = c + r * h * (2 * s - 1) + u * h * (1 - 2 * t)
            pos.append(p.tolist()); nor.append(n.tolist())
            ss, tt = inset + s * (1 - 2 * inset), inset + t * (1 - 2 * inset)
            uv0.append([((k % 3) + ss) / 3, ((k // 3) + tt) / 2]); uv1.append([s, t])
        idx += [base, base + 2, base + 1, base + 1, base + 2, base + 3]
    return pos, nor, uv0, uv1, idx


def glb(ruta, nombre, pieza, material, lado, color, normales, metal, rugosidad, escala_relieve):
    pos, nor, uv0, uv1, idx = cubo(lado)
    datos, vistas, accesores = bytearray(), [], []

    def vista(b, objetivo=None):
        while len(datos) % 4: datos.append(0)
        v = {'buffer': 0, 'byteOffset': len(datos), 'byteLength': len(b)}
        if objetivo: v['target'] = objetivo
        datos.extend(b); vistas.append(v)
        return len(vistas) - 1

    def accesor(valores, tipo, comp, objetivo, minmax=False):
        a = np.array(valores, dtype=np.float32 if comp == 5126 else np.uint16)
        ac = {'bufferView': vista(a.tobytes(), objetivo), 'componentType': comp, 'count': len(valores), 'type': tipo}
        if minmax: ac['min'] = a.min(axis=0).tolist(); ac['max'] = a.max(axis=0).tolist()
        accesores.append(ac)
        return len(accesores) - 1

    atributos = {
        'POSITION': accesor(pos, 'VEC3', 5126, 34962, True),
        'NORMAL': accesor(nor, 'VEC3', 5126, 34962),
        'TEXCOORD_0': accesor(uv0, 'VEC2', 5126, 34962),
        'TEXCOORD_1': accesor(uv1, 'VEC2', 5126, 34962),
    }
    indices = accesor(idx, 'SCALAR', 5123, 34963)
    imagenes = [{'bufferView': vista(jpeg(color)), 'mimeType': 'image/jpeg'},
                {'bufferView': vista(jpeg(normales)), 'mimeType': 'image/jpeg'}]
    while len(datos) % 4: datos.append(0)
    doc = {
        'asset': {'version': '2.0', 'generator': 'herramientas/paquete-starwars/modelos.py'},
        'scene': 0, 'scenes': [{'nodes': [1]}],
        'nodes': [{'name': pieza, 'mesh': 0}, {'name': nombre, 'children': [0]}],
        'meshes': [{'name': pieza, 'primitives': [{'attributes': atributos, 'indices': indices, 'material': 0, 'mode': 4}]}],
        'materials': [{'name': material,
                       'pbrMetallicRoughness': {'baseColorTexture': {'index': 0, 'texCoord': 0}, 'metallicFactor': metal, 'roughnessFactor': rugosidad},
                       'normalTexture': {'index': 1, 'texCoord': 0, 'scale': escala_relieve}}],
        'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}],
        'textures': [{'source': 0, 'sampler': 0}, {'source': 1, 'sampler': 0}],
        'images': imagenes, 'accessors': accesores, 'bufferViews': vistas,
        'buffers': [{'byteLength': len(datos)}],
    }
    js = json.dumps(doc, separators=(',', ':')).encode()
    js += b' ' * (-len(js) % 4)
    with open(ruta, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(datos)))
        f.write(struct.pack('<II', len(js), 0x4E4F534A) + js)
        f.write(struct.pack('<II', len(datos), 0x004E4942) + bytes(datos))
    print(f'{os.path.relpath(ruta, RAIZ)}: {os.path.getsize(ruta) // 1024} KB')


def main():
    os.makedirs(SALIDA, exist_ok=True)
    fuentes = os.path.join(AQUI, 'fuentes')
    # Muro: el cubo de laberinto, del mismo tamaño que los demás muros (0,96)
    a = atlas(os.path.join(fuentes, 'cubo-laberinto.jpg'), 105, 831, 140, 683)
    glb(os.path.join(SALIDA, 'muro_laberinto.glb'), 'muro', 'muro_laberinto', 'muro', 0.96,
        a, relieve(a, 6), 0.1, 0.7, 1.0)
    # Caja que se rompe: el contenedor de carga, más pequeño que una casilla (el juego la gira un poco al ponerla)
    a = atlas(os.path.join(fuentes, 'contenedor-carga.jpg'), 103, 831, 139, 685)
    glb(os.path.join(SALIDA, 'bloque.glb'), 'bloque', 'bloque_caja', 'bloque', 0.72,
        a, relieve(a, 5), 0.0, 0.7, 0.8)


if __name__ == '__main__':
    main()
