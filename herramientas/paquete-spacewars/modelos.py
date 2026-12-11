"""Monta los modelos del paquete «spacewars»: el muro de laberinto y la caja de carga que se rompe.

Uso:  python herramientas/paquete-spacewars/modelos.py
Lee las dos láminas de fuentes/ (el cubo desplegado en cruz: arriba, izquierda, centro, derecha, atrás y abajo),
recorta las seis caras, las junta en un atlas de 3 × 2 (256 px por cara) y saca de su dibujo un mapa de normales
(placas que salen, ranuras y rejillas hundidas, tornillos y aristas en bisel) para que la luz del juego dé relieve. Escribe paquetes/spacewars/modelos/muro_laberinto.glb y bloque_carga.glb (la caja de carga; el paquete usa el contenedor de Kenney, ver kenney.py).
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
SALIDA = os.path.join(RAIZ, 'paquetes', 'spacewars', 'modelos')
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


def suavizar(alto, radio):
    im = Image.fromarray((np.clip(alto, 0, 1) * 255).astype(np.uint8))
    return np.asarray(im.filter(ImageFilter.GaussianBlur(radio)), dtype=np.float32) / 255


def altura(cara, bisel):
    """Altura de una cara (0 hundido, 1 saliente) sacada de su dibujo: las placas claras salen y las ranuras, rejillas
    y huecos oscuros se hunden. Dos escalas: la forma de las placas (suave) y el detalle (tornillos, ranuras finas).
    El borde de la cara baja en bisel, así las aristas del cubo se ven achaflanadas."""
    L = np.asarray(cara.convert('L'), dtype=np.float32) / 255
    lo, hi = np.percentile(L, 3), np.percentile(L, 97)
    L = np.clip((L - lo) / max(hi - lo, 1e-3), 0, 1)
    h = 0.6 * suavizar(L, 3.0) + 0.4 * suavizar(L, 1.0)
    y, x = np.mgrid[0:CELDA, 0:CELDA]
    d = np.minimum.reduce([x, y, CELDA - 1 - x, CELDA - 1 - y]).astype(np.float32)
    t = np.clip(d / bisel, 0, 1)
    return h + 0.9 * t * t * (3 - 2 * t)


def relieve(color, fuerza, bisel=9):
    """Mapa de normales (convención de glTF: verde hacia arriba de la imagen), cara por cara para que no se mezclen."""
    out = np.zeros((2 * CELDA, 3 * CELDA, 3), dtype=np.float32)
    for k in range(6):
        x, y = (k % 3) * CELDA, (k // 3) * CELDA
        h = altura(color.crop((x, y, x + CELDA, y + CELDA)), bisel)
        gy, gx = np.gradient(h)
        n = np.dstack([-gx * fuerza, gy * fuerza, np.ones_like(h)])
        out[y:y + CELDA, x:x + CELDA] = n / np.linalg.norm(n, axis=2, keepdims=True)
    return Image.fromarray(((out * 0.5 + 0.5) * 255).round().astype(np.uint8))


def jpeg(im, calidad=88):
    b = io.BytesIO()
    im.save(b, 'JPEG', quality=calidad)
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
                {'bufferView': vista(jpeg(normales, 95)), 'mimeType': 'image/jpeg'}]
    while len(datos) % 4: datos.append(0)
    doc = {
        'asset': {'version': '2.0', 'generator': 'herramientas/paquete-spacewars/modelos.py'},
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
        a, relieve(a, 12), 0.1, 0.7, 1.0)
    # Caja que se rompe: el contenedor de carga, más pequeño que una casilla (el juego la gira un poco al ponerla)
    a = atlas(os.path.join(fuentes, 'contenedor-carga.jpg'), 103, 831, 139, 685)
    glb(os.path.join(SALIDA, 'bloque_carga.glb'), 'bloque', 'bloque_caja', 'bloque', 0.72,
        a, relieve(a, 12), 0.0, 0.7, 1.0)


if __name__ == '__main__':
    main()
