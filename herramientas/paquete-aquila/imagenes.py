"""Genera las imágenes del paquete «aquila»: caras (jugador, tres elfos y Papá Noel), fondo de noche nevada, logo e
icono de la aplicación (un cracker de Navidad con el logo en medio).

Uso:  python herramientas/paquete-aquila/imagenes.py [logo-del-ampa.png|.webp]
El logo del AMPA no se dibuja: se copia (reducido) del archivo que se pase; sin él, se conserva el que ya haya.
Necesita Pillow. Se dibuja al doble de tamaño y se reduce, para que los bordes salgan suaves.
"""
import math
import os
import random
import sys

from PIL import Image, ImageDraw, ImageFilter

RAIZ = os.path.normpath(os.path.join(os.path.dirname(__file__), '..', '..'))
PAQ = os.path.join(RAIZ, 'paquetes', 'aquila')
S = 1024                       # lienzo de trabajo de las caras (se guardan a 512)
TINTA = (40, 26, 22, 255)
PIEL = (241, 194, 125, 255)
PIEL_SOMBRA = (222, 166, 104, 255)
MEJILLA = (240, 110, 110, 120)


def lienzo(w=S, h=S):
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    return im, ImageDraw.Draw(im)


def capa(base, dibujar):
    """Dibuja en una capa aparte (para transparencias) y la mezcla."""
    c, d = lienzo(*base.size)
    dibujar(d)
    base.alpha_composite(c)


def elipse(d, cx, cy, rx, ry, fill, outline=None, width=0):
    d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=fill, outline=outline, width=width)


def guardar(im, ruta, tam=512):
    os.makedirs(os.path.dirname(ruta), exist_ok=True)
    im.resize((tam, tam), Image.LANCZOS).save(ruta, optimize=True)
    print(os.path.relpath(ruta, PAQ).replace('\\', '/'))


# ---------------------------------------------------------------- piezas de la cara
def ojos(d, y=520, sep=150, r=58, mirar=(0, 6), pupila=30, bizco=False, guino=None):
    for i, s in enumerate((-1, 1)):
        cx = 512 + s * sep
        if guino == i:
            d.arc([cx - r, y - r * 0.6, cx + r, y + r * 0.9], 200, 340, fill=TINTA, width=18)
            continue
        elipse(d, cx, y, r, r * 1.12, (255, 255, 255, 255), TINTA, 10)
        dx, dy = mirar
        if bizco:
            dx = 22 * -s
        elipse(d, cx + dx, y + dy, pupila, pupila * 1.1, TINTA)
        elipse(d, cx + dx - pupila * 0.35, y + dy - pupila * 0.4, pupila * 0.33, pupila * 0.33, (255, 255, 255, 255))


def cejas(d, y=420, sep=150, color=TINTA, enfado=0, ancho=22):
    for s in (-1, 1):
        cx = 512 + s * sep
        e = enfado * -s                 # enfado > 0: el extremo de dentro de cada ceja baja
        d.line([(cx - 60, y - e), (cx + 60, y + e)], fill=color, width=ancho)


def mejillas(base, y=640, sep=230, r=62):
    capa(base, lambda d: [elipse(d, 512 + s * sep, y, r, r * 0.75, MEJILLA) for s in (-1, 1)])


def sonrisa(d, y=650, ancho=150, alto=110, dientes=True, lengua=False):
    caja = [512 - ancho, y - alto, 512 + ancho, y + alto]
    d.chord(caja, 15, 165, fill=(120, 30, 40, 255), outline=TINTA, width=12)
    if dientes:
        d.rectangle([512 - ancho * 0.62, y + 4, 512 + ancho * 0.62, y + 34], fill=(255, 255, 255, 255))
    if lengua:
        elipse(d, 512 + 30, y + alto * 0.78, 55, 40, (235, 90, 110, 255))
    d.arc(caja, 15, 165, fill=TINTA, width=12)


def nariz(d, y=585, r=34, color=PIEL_SOMBRA):
    elipse(d, 512, y, r, r * 0.85, color)


def pecas(base, y=600):
    rnd = random.Random(7)
    capa(base, lambda d: [elipse(d, 512 + s * (190 + rnd.uniform(-40, 40)), y + rnd.uniform(-30, 30), 9, 9, (170, 95, 60, 150))
                          for s in (-1, 1) for _ in range(5)])


def cabeza(d, cy=560, rx=320, ry=345, color=PIEL):
    elipse(d, 512, cy, rx, ry, color, TINTA, 14)


# ---------------------------------------------------------------- caras
def cara_jugador():
    im, d = lienzo()
    for s in (-1, 1):
        elipse(d, 512 + s * 320, 590, 62, 80, PIEL, TINTA, 12)
    cabeza(d)
    pelo = (92, 58, 30, 255)
    # Pelo: casquete y flequillo
    d.chord([180, 200, 844, 760], 180, 360, fill=pelo, outline=TINTA, width=14)
    d.polygon([(205, 455), (300, 330), (360, 405), (430, 320), (510, 400), (590, 315), (650, 395), (730, 330), (820, 455), (840, 420), (512, 200), (184, 420)],
              fill=pelo)
    d.arc([180, 200, 844, 760], 180, 360, fill=TINTA, width=14)
    cejas(d, y=438, color=(70, 42, 20, 255), ancho=20)
    ojos(d)
    nariz(d)
    mejillas(im)
    sonrisa(d)
    return im


def orejas_elfo(d):
    for s in (-1, 1):
        x = 512 + s * 300
        d.polygon([(x, 520), (x + s * 185, 400), (x + s * 40, 680)], fill=PIEL, outline=TINTA)
        d.line([(x, 520), (x + s * 185, 400), (x + s * 40, 680)], fill=TINTA, width=12, joint='curve')
        d.polygon([(x + s * 20, 545), (x + s * 140, 445), (x + s * 45, 640)], fill=PIEL_SOMBRA)


def cara_elfo(tipo):
    im, d = lienzo()
    orejas_elfo(d)
    cabeza(d, cy=575, rx=300, ry=330)
    pelo = {'cascabel': (214, 120, 40, 255), 'caramelo': (120, 70, 35, 255), 'saco': (235, 190, 90, 255)}[tipo]
    # Flequillo que asoma bajo el gorro
    d.chord([212, 245, 812, 640], 185, 355, fill=pelo, outline=TINTA, width=12)
    for k in range(7):
        x = 270 + k * 80
        d.polygon([(x - 45, 350), (x + 45, 350), (x + 10, 405 + (k % 2) * 20)], fill=pelo)
    if tipo == 'cascabel':          # despistado: bizco y con la lengua fuera
        cejas(d, y=455, color=(150, 80, 30, 255))
        ojos(d, y=530, bizco=True, r=60)
        nariz(d, y=600)
        pecas(im)
        mejillas(im, y=650)
        sonrisa(d, y=665, ancho=125, alto=90, dientes=False, lengua=True)
    elif tipo == 'caramelo':        # pícaro: cejas en V y sonrisa torcida
        cejas(d, y=455, enfado=22, color=(80, 45, 20, 255))
        ojos(d, y=530, r=52, pupila=27, mirar=(14, 6))
        nariz(d, y=600)
        mejillas(im, y=650)
        d.chord([360, 590, 700, 740], 10, 150, fill=(120, 30, 40, 255), outline=TINTA, width=12)
        d.rectangle([420, 668, 640, 692], fill=(255, 255, 255, 255))
        d.arc([360, 590, 700, 740], 10, 150, fill=TINTA, width=12)
    else:                            # petardero: guiño, hollín y sonrisa con mella
        cejas(d, y=455, color=(170, 120, 40, 255))
        ojos(d, y=530, guino=0)
        nariz(d, y=600)
        capa(im, lambda q: [elipse(q, 700, 650, 55, 35, (60, 60, 60, 110)), elipse(q, 660, 690, 30, 20, (60, 60, 60, 90))])
        mejillas(im, y=650)
        sonrisa(d, y=665)
        d.rectangle([500, 670, 528, 700], fill=(120, 30, 40, 255))
    return im


def cara_noel():
    im, d = lienzo()
    blanco = (250, 250, 247, 255)
    sombra = (222, 226, 232, 255)
    for s in (-1, 1):
        elipse(d, 512 + s * 300, 520, 55, 75, PIEL, TINTA, 12)
    cabeza(d, cy=470, rx=290, ry=300)
    # Pelo blanco a los lados
    for s in (-1, 1):
        for k, (dx, dy, r) in enumerate(((290, 420, 70), (300, 520, 80), (280, 610, 80))):
            elipse(d, 512 + s * dx, dy, r, r, blanco, TINTA, 10)
    # Barba: nube de círculos
    for (dx, dy, r) in ((0, 820, 170), (-170, 740, 140), (170, 740, 140), (-260, 620, 110), (260, 620, 110),
                        (-110, 880, 120), (110, 880, 120), (0, 930, 90)):
        elipse(d, 512 + dx, dy, r, r, blanco, TINTA, 12)
    for (dx, dy, r) in ((0, 820, 150), (-170, 740, 120), (170, 740, 120), (-260, 620, 92), (260, 620, 92),
                        (-110, 880, 100), (110, 880, 100), (0, 930, 72)):
        elipse(d, 512 + dx, dy, r, r, blanco)
    for (dx, dy) in ((-90, 800), (90, 800), (0, 880), (-200, 700), (200, 700)):
        d.arc([512 + dx - 45, dy - 30, 512 + dx + 45, dy + 30], 20, 160, fill=sombra, width=10)
    # Boca y bigote
    d.chord([440, 600, 584, 700], 0, 180, fill=(120, 30, 40, 255), outline=TINTA, width=10)
    for s in (-1, 1):
        elipse(d, 512 + s * 95, 590, 115, 60, blanco, TINTA, 12)
    elipse(d, 512, 585, 60, 50, blanco)
    # Ojos sonrientes, cejas pobladas, nariz roja y mejillas
    for s in (-1, 1):
        cx = 512 + s * 130
        d.arc([cx - 55, 400, cx + 55, 480], 200, 340, fill=TINTA, width=20)
        for k in range(4):
            elipse(d, cx + s * (k * 26 - 40), 350 - k * 6 + (k == 0) * 6, 38, 30, blanco, TINTA, 8)
        for k in range(4):
            elipse(d, cx + s * (k * 26 - 40), 350 - k * 6 + (k == 0) * 6, 30, 22, blanco)
    mejillas(im, y=520, sep=210, r=70)
    elipse(d, 512, 505, 62, 54, (226, 90, 90, 255), TINTA, 12)
    elipse(d, 492, 485, 18, 14, (255, 190, 190, 255))
    # Gafas redondas
    for s in (-1, 1):
        elipse(d, 512 + s * 130, 440, 82, 70, None, (190, 150, 60, 255), 12)
    d.arc([462, 410, 562, 470], 200, 340, fill=(190, 150, 60, 255), width=12)
    return im


# ---------------------------------------------------------------- fondo de noche nevada
def fondo_noche(w=1920, h=1080):
    rnd = random.Random(2024)
    im = Image.new('RGBA', (w, h))
    px = im.load()
    arriba, abajo = (10, 18, 48), (38, 64, 120)
    for y in range(h):
        t = y / (h - 1)
        c = tuple(int(arriba[i] + (abajo[i] - arriba[i]) * t) for i in range(3)) + (255,)
        for x in range(w):
            px[x, y] = c
    d = ImageDraw.Draw(im)
    for _ in range(260):                                          # estrellas
        x, y, r = rnd.uniform(0, w), rnd.uniform(0, h * 0.65), rnd.choice((1, 1, 1.5, 2))
        elipse(d, x, y, r, r, (255, 255, 230, rnd.randint(120, 255)))
    # Colinas nevadas
    for capa_i, (base_y, amp, col) in enumerate(((h * 0.78, 50, (200, 216, 238, 255)), (h * 0.86, 40, (232, 240, 252, 255)))):
        pts = [(0, h)]
        for x in range(0, w + 40, 40):
            pts.append((x, base_y + math.sin(x / 260 + capa_i * 2) * amp + math.sin(x / 90) * 8))
        pts.append((w, h))
        d.polygon(pts, fill=col)
    # Abetos sobre la colina del fondo
    for _ in range(26):
        x = rnd.uniform(0, w)
        y = h * 0.78 + math.sin(x / 260) * 50 + 10
        s = rnd.uniform(40, 90)
        for k in range(3):
            d.polygon([(x - s * (1 - k * 0.25), y - k * s * 0.5), (x + s * (1 - k * 0.25), y - k * s * 0.5), (x, y - s * 1.1 - k * s * 0.5)],
                      fill=(20, 70, 60, 255))
        d.polygon([(x - s * 0.55, y - s * 0.95), (x + s * 0.55, y - s * 0.95), (x, y - s * 1.6)], fill=(235, 242, 252, 255))
    # Guirnalda de luces arriba
    for fila, (y0, comba) in enumerate(((40, 90), (10, 70))):
        pts = [(x, y0 + comba * math.sin(math.pi * ((x % 640) / 640))) for x in range(0, w + 1, 8)]
        d.line(pts, fill=(25, 30, 35, 255), width=4)
        colores = [(255, 60, 70), (60, 220, 110), (255, 210, 60), (90, 170, 255)]
        for i, x in enumerate(range(20 + fila * 40, w, 80)):
            y = y0 + comba * math.sin(math.pi * ((x % 640) / 640))
            c = colores[(i + fila) % 4]
            halo = Image.new('RGBA', (120, 120), c + (0,))
            ImageDraw.Draw(halo).ellipse([30, 30, 90, 90], fill=c + (120,))
            halo = halo.filter(ImageFilter.GaussianBlur(14))
            im.alpha_composite(halo, (int(x - 60), int(y - 40)))
            elipse(d, x, y + 18, 10, 15, c + (255,))
            d.rectangle([x - 5, y + 2, x + 5, y + 8], fill=(80, 80, 80, 255))
    # Copos de nieve (algunos desenfocados, en primer plano)
    nieve = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    dn = ImageDraw.Draw(nieve)
    for _ in range(420):
        x, y, r = rnd.uniform(0, w), rnd.uniform(0, h), rnd.choice((2, 2, 3, 3, 4, 5))
        elipse(dn, x, y, r, r, (255, 255, 255, rnd.randint(150, 240)))
    im.alpha_composite(nieve)
    grandes = Image.new('RGBA', (w, h), (255, 255, 255, 0))
    dg = ImageDraw.Draw(grandes)
    for _ in range(40):
        x, y, r = rnd.uniform(0, w), rnd.uniform(0, h), rnd.uniform(8, 16)
        elipse(dg, x, y, r, r, (255, 255, 255, 170))
    im.alpha_composite(grandes.filter(ImageFilter.GaussianBlur(4)))
    return im.convert('RGB')


def logo(origen):
    im = Image.open(origen).convert('RGBA')
    im.thumbnail((512, 512), Image.LANCZOS)
    fondo = Image.new('RGBA', (512, 512), (0, 0, 0, 0))
    fondo.alpha_composite(im, ((512 - im.width) // 2, (512 - im.height) // 2))
    fondo.save(os.path.join(PAQ, 'logo.png'), optimize=True)
    print('logo.png')
    # El icono de la aplicación (icono_cracker) se hace después a partir de este logo.png


# ---------- Icono de la aplicación: un cracker de Navidad verde metalizado con el logo en medio ----------
def _metal(w, h, base, semilla):
    """Papel de aluminio de color: brillo en franjas horizontales (es un cilindro visto de lado) y arrugas."""
    import numpy as np
    rng = np.random.default_rng(semilla)
    t = np.linspace(0, 1, h)[:, None]
    # Perfil del cilindro: oscuro en los bordes, brillo fuerte arriba y otro suave abajo
    luz = 0.35 + 0.55 * np.sin(np.pi * t) ** 1.5 + 0.9 * np.exp(-((t - 0.28) / 0.07) ** 2) + 0.35 * np.exp(-((t - 0.72) / 0.09) ** 2)
    # Arrugas: ruido suave a dos escalas
    # Arrugas alargadas a lo ancho, como el papel de aluminio enrollado
    def ruido(ny, nx, sigma):
        r = Image.fromarray((rng.random((max(2, h // ny), max(2, w // nx))) * 255).astype('uint8')).resize((w, h), Image.BICUBIC)
        return np.asarray(r.filter(ImageFilter.GaussianBlur(sigma)), dtype=float) / 255 - 0.5
    arrugas = 0.32 * ruido(14, 70, 4) + 0.16 * ruido(6, 24, 1.5)
    k = np.clip(luz + arrugas, 0.15, 2.2)[..., None]
    col = np.array(base, dtype=float)[None, None, :] * k
    col = col + np.clip(k - 1.15, 0, None) * 160          # los brillos tiran a blanco
    a = np.dstack([np.clip(col, 0, 255), np.full((h, w, 1), 255.0)]).astype('uint8')
    return Image.fromarray(a, 'RGBA')


def _voluta(d, cx, cy, r, sentido, color, ancho):
    """Una voluta de filigrana: espiral que se cierra, con una hojita en la punta."""
    pts = []
    for i in range(70):
        th = i / 69 * 2.6 * math.pi
        rr = r * (1 - i / 69 * 0.85)
        pts.append((cx + sentido * rr * math.cos(th), cy + rr * math.sin(th)))
    d.line(pts, fill=color, width=ancho, joint='curve')
    x, y = pts[0]
    d.ellipse([x - ancho * 0.9, y - ancho * 1.8, x + ancho * 0.9, y + ancho * 1.8], fill=color)


def _filigrana(im, caja, color, ancho, sombra):
    """Adorno simétrico (como el de la imagen de inspiración): volutas en espejo a izquierda y derecha y arriba y abajo."""
    x0, y0, x1, y1 = caja
    c = Image.new('RGBA', im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(c)
    cx, cy, w, h = (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0
    for sy in (-1, 1):
        for sx in (-1, 1):
            _voluta(d, cx + sx * w * 0.22, cy + sy * h * 0.22, min(w, h) * 0.2, sx, color, ancho)
            # Tallo que une la voluta con el centro
            d.arc([cx + min(0, sx) * w * 0.5, cy + min(0, sy) * h * 0.46, cx + max(0, sx) * w * 0.5, cy + max(0, sy) * h * 0.46],
                  0, 360, fill=color, width=ancho) if False else None
            d.line([(cx, cy + sy * h * 0.05), (cx + sx * w * 0.08, cy + sy * h * 0.3), (cx + sx * w * 0.22, cy + sy * h * 0.42)], fill=color, width=ancho, joint='curve')
            _voluta(d, cx + sx * w * 0.36, cy + sy * h * 0.36, min(w, h) * 0.09, -sx, color, max(2, ancho * 2 // 3))
    d.ellipse([cx - ancho * 2, cy - ancho * 2, cx + ancho * 2, cy + ancho * 2], fill=color)
    relieve = c.copy()
    relieve.putdata([(*sombra, a) for *_, a in c.getdata()])
    im.alpha_composite(relieve, (ancho // 2, ancho // 2))
    im.alpha_composite(c)


def _cordon(im, cx, cy, alto, grosor):
    """Cordón plateado retorcido que estrangula el papel entre dos tramos."""
    capa_c = Image.new('RGBA', im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(capa_c)
    forma = Image.new('L', im.size, 0)
    ImageDraw.Draw(forma).rounded_rectangle([cx - grosor, cy - alto / 2, cx + grosor, cy + alto / 2], radius=grosor, fill=255)
    d.rounded_rectangle([cx - grosor, cy - alto / 2, cx + grosor, cy + alto / 2], radius=grosor, fill=(120, 124, 134, 255))
    n = 12
    for i in range(n + 1):
        y = cy - alto / 2 + i * alto / n
        d.line([(cx - grosor * 0.85, y + alto / n * 0.45), (cx + grosor * 0.85, y - alto / n * 0.45)], fill=(232, 234, 240, 255), width=int(grosor * 0.55))
        d.line([(cx - grosor * 0.5, y + alto / n * 0.3), (cx + grosor * 0.2, y - alto / n * 0.05)], fill=(255, 255, 255, 255), width=int(grosor * 0.18))
    capa_c.putalpha(Image.composite(capa_c.getchannel('A'), Image.new('L', im.size, 0), forma))
    im.alpha_composite(capa_c)


def icono_cracker(logo_ruta, tam=512, fondo=True):
    """El cracker con el logo. Con fondo: el icono de la aplicación; sin él (fondo=False), recortado y con fondo
    transparente, para la cabecera del menú (logo-menu.png)."""
    W = 2048
    im = Image.new('RGBA', (W, W), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    # Fondo: cuadrado redondeado azul marino del colegio con un ribete naranja
    if fondo: d.rounded_rectangle([0, 0, W - 1, W - 1], radius=int(W * 0.22), fill=(0, 40, 85, 255))
    if fondo: d.rounded_rectangle([40, 40, W - 41, W - 41], radius=int(W * 0.2), outline=(229, 114, 10, 255), width=36)
    # Copos al fondo
    rnd = random.Random(7)
    for _ in range(45 if fondo else 0):
        x, y, r = rnd.uniform(120, W - 120), rnd.uniform(120, W - 120), rnd.uniform(4, 13)
        d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255, rnd.randint(60, 150)))
    VERDE = (22, 120, 62)
    alto, cy = 580, W // 2 + 20
    # Tramos: extremo, cuello, centro, cuello, extremo (x0, x1, alto relativo)
    tramos = [(130, 540, 1.0), (540, 680, 0.94), (680, 1368, 1.0), (1368, 1508, 0.94), (1508, 1918, 1.0)]
    # Sombra en el suelo
    sombra = Image.new('RGBA', (W, W), (0, 0, 0, 0))
    ImageDraw.Draw(sombra).ellipse([200, cy + alto / 2 - 30, W - 200, cy + alto / 2 + 90], fill=(0, 0, 0, 120))
    im.alpha_composite(sombra.filter(ImageFilter.GaussianBlur(40)))
    for n, (x0, x1, rel) in enumerate(tramos):
        h = int(alto * rel)
        papel = _metal(x1 - x0, h, VERDE if rel == 1 else tuple(int(c * 0.85) for c in VERDE), semilla=n)
        mascara = Image.new('L', papel.size, 0)
        md = ImageDraw.Draw(mascara)
        if rel == 1:
            md.rounded_rectangle([0, 0, papel.width - 1, h - 1], radius=26, fill=255)
        else:
            # Cuello fruncido: más estrecho en el centro
            md.polygon([(0, 0), (papel.width * 0.4, h * 0.24), (papel.width * 0.6, h * 0.24), (papel.width, 0),
                        (papel.width, h), (papel.width * 0.6, h * 0.76), (papel.width * 0.4, h * 0.76), (0, h)], fill=255)
        im.paste(papel, (x0, cy - h // 2), mascara)
        if rel == 1:
            # Borde del papel (la boca del cilindro en los extremos)
            ImageDraw.Draw(im).rounded_rectangle([x0, cy - h // 2, x1, cy + h // 2], radius=26, outline=(8, 60, 30, 255), width=8)
            if n in (0, 4):
                _filigrana(im, (x0 + 70, cy - h // 2 + 50, x1 - 70, cy + h // 2 - 50), (214, 216, 224, 255), 14, (40, 60, 50))
                # Punta cerrada, como en la foto: solo un filo más claro en el borde, sin que se vea el interior
                bx = x0 + 14 if n == 0 else x1 - 14
                ImageDraw.Draw(im).line([(bx, cy - h // 2 + 22), (bx, cy + h // 2 - 22)], fill=(120, 190, 140, 255), width=8)
    for x in (610, 1438):
        _cordon(im, x, cy, alto * 0.56, 30)
    # Centro: filigrana a los lados y el logo del AMPA en un medallón blanco con borde plateado
    for xa, xb in ((715, 870), (1178, 1333)):
        _filigrana(im, (xa, cy - 250, xb, cy + 250), (214, 216, 224, 255), 12, (40, 60, 50))
    R = 248
    med = Image.new('RGBA', (W, W), (0, 0, 0, 0))
    md = ImageDraw.Draw(med)
    md.ellipse([W / 2 - R - 26, cy - R - 26, W / 2 + R + 26, cy + R + 26], fill=(196, 198, 206, 255))
    md.ellipse([W / 2 - R - 26, cy - R - 26, W / 2 + R + 26, cy + R + 26], outline=(120, 124, 134, 255), width=8)
    md.ellipse([W / 2 - R, cy - R, W / 2 + R, cy + R], fill=(255, 255, 255, 255))
    sm = Image.new('RGBA', (W, W), (0, 0, 0, 0))
    ImageDraw.Draw(sm).ellipse([W / 2 - R - 20, cy - R + 4, W / 2 + R + 40, cy + R + 50], fill=(0, 0, 0, 110))
    im.alpha_composite(sm.filter(ImageFilter.GaussianBlur(18)))
    im.alpha_composite(med)
    logo = Image.open(logo_ruta).convert('RGBA')
    logo = logo.crop(logo.getbbox())
    logo.thumbnail((int(R * 1.86), int(R * 1.86)), Image.LANCZOS)
    im.alpha_composite(logo, (W // 2 - logo.width // 2, cy - logo.height // 2))
    if not fondo:
        im = im.crop(im.getbbox())
        return im.resize((tam, round(tam * im.height / im.width)), Image.LANCZOS)
    return im.resize((tam, tam), Image.LANCZOS)


if __name__ == '__main__':
    guardar(cara_jugador(), os.path.join(PAQ, 'caras', 'jugador.png'))
    for t in ('cascabel', 'caramelo', 'saco'):
        guardar(cara_elfo(t), os.path.join(PAQ, 'caras', f'elfo-{t}.png'))
    guardar(cara_noel(), os.path.join(PAQ, 'caras', 'papa-noel.png'))
    os.makedirs(os.path.join(PAQ, 'fondos'), exist_ok=True)
    fondo_noche().save(os.path.join(PAQ, 'fondos', 'noche.webp'), quality=82, method=6)
    print('fondos/noche.webp')
    if len(sys.argv) > 1:
        logo(sys.argv[1])
    icono_cracker(os.path.join(PAQ, 'logo.png')).save(os.path.join(PAQ, 'icono.png'), optimize=True)
    print('icono.png')
    icono_cracker(os.path.join(PAQ, 'logo.png'), tam=640, fondo=False).save(os.path.join(PAQ, 'logo-menu.png'), optimize=True)
    print('logo-menu.png')
