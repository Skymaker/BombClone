"""Genera los modelos hechos con código del paquete «aquila» (X-mas Crackers, AMPA Colegio Aquila).

Uso:  python herramientas/paquete-aquila/modelos.py
Escribe paquetes/aquila/modelos/*.json (formato modelo-codigo, ver js/core/modelo-codigo.js y docs/MODELOS.md).
El personaje parte del de paquetes/base: conserva sus piezas animadas (cuerpo, piernas, brazos) y cambia los trajes y
los accesorios por los navideños.
"""
import copy
import json
import math
import os

RAIZ = os.path.normpath(os.path.join(os.path.dirname(__file__), '..', '..'))
SALIDA = os.path.join(RAIZ, 'paquetes', 'aquila', 'modelos')


def P(nombre, forma=None, medidas=None, material=None, pos=None, rot=None, escala=None, hijos=None,
      mover=None, girar=None, degradado=None):
    """Una pieza del modelo; lo que vale None no se escribe."""
    p = {'nombre': nombre}
    if forma and forma != 'grupo':
        p['forma'] = forma
    if medidas:
        p['medidas'] = medidas
    if material:
        p['material'] = material
    for k, v in (('pos', pos), ('rot', rot), ('escala', escala), ('moverForma', mover), ('girarForma', girar),
                 ('degradado', degradado)):
        if v is not None:
            p[k] = [round(x, 4) for x in v] if isinstance(v, (list, tuple)) and k != 'degradado' else v
    if hijos:
        p['hijos'] = hijos
    return p


def G(nombre, hijos, pos=None, rot=None, escala=None):
    return P(nombre, pos=pos, rot=rot, escala=escala, hijos=hijos)


def encima_de_la_cara(nombre, hijos, bajar):
    """Pieza «…_cara»: el juego coloca su origen en el borde de arriba de la cara (y pisa su posición), así que
    el ajuste va en un grupo de dentro: «bajar» la mete un poco en la cabeza."""
    return G(nombre, [G(nombre.replace('acc_', '').replace('traje_', '') + '_ajuste', hijos, pos=[0, -bajar, 0])])


def modelo(nombre, materiales, piezas, **extra):
    return {'formato': 'modelo-codigo', 'version': 1, 'nombre': nombre, 'materiales': materiales, 'piezas': piezas, **extra}


def guardar(nombre, M):
    os.makedirs(SALIDA, exist_ok=True)
    with open(os.path.join(SALIDA, nombre + '.json'), 'w', encoding='utf8', newline='\n') as f:
        json.dump(M, f, ensure_ascii=False, indent=1)
        f.write('\n')


# Colores comunes
PIEL = '#f1c27d'
ORO = {'color': '#f2c14e', 'rugosidad': 0.3, 'metal': 0.6}
BLANCO_PELO = {'color': '#fbfbf7', 'rugosidad': 1}

# =====================================================================
#  PERSONAJE: jugador (trajes) y enemigos (accesorios) comparten modelo
# =====================================================================
# Medidas del cuerpo del modelo base (ver paquetes/base/modelos/personaje.json): cuerpo cápsula r 0,2 a y 0,5;
# piernas con la cadera en y 0,28 y 0,24 de largo; brazos con el hombro en y 0,64 y la mano en y −0,225 (local).
MANO_Y = -0.225


def pantalones(prefijo, mat, zapato, lado):
    """Pernera con zapato, hija de la pierna (origen en la cadera)."""
    return P(f'{prefijo}{lado}', 'caja', {'ancho': 0.125, 'alto': 0.22, 'fondo': 0.145}, mat, mover=[0, -0.11, 0], hijos=[
        P(f'{prefijo}{lado}_zapato', 'cajaRedondeada', {'ancho': 0.135, 'alto': 0.065, 'fondo': 0.19, 'radio': 0.025, 'segmentos': 2},
          zapato, pos=[0, -0.21, 0.025]),
    ])


def manga(nombre, mat, puno=None, r=0.064):
    hijos = [P(nombre + '_puno', 'toro', {'radio': r - 0.005, 'tubo': 0.018, 'lados': 6, 'segmentos': 14}, puno,
               pos=[0, -0.175, 0], rot=[90, 0, 0])] if puno else None
    return P(nombre, 'capsula', {'radio': r, 'largo': 0.11, 'segmentosTapa': 3, 'lados': 10}, mat, mover=[0, -0.065, 0], hijos=hijos)


def torso(nombre, mat, r=0.213, largo=0.22, bajar=0.0):
    return P(nombre, 'capsula', {'radio': r, 'largo': largo, 'segmentosTapa': 4, 'lados': 14}, mat, pos=[0, -bajar, 0])


def traje_casual():
    """Básico: camisa de cuadros roja y negra, vaqueros y zapatillas."""
    cuerpo = G('traje_casual', [
        torso('camisa', 'camisa'),
        P('camisa_cuello', 'toro', {'radio': 0.105, 'tubo': 0.03, 'lados': 6, 'segmentos': 16}, 'camisa', pos=[0, 0.27, 0], rot=[90, 0, 0]),
        *[P(f'boton_{n}', 'esfera', {'radio': 0.014, 'lados': 8, 'franjas': 6}, 'boton', pos=[0, y, 0.212 - abs(y) * 0.05])
          for n, y in (('a', 0.12), ('b', 0.03), ('c', -0.06))],
    ])
    return cuerpo, {
        'piernaI': [pantalones('traje_casual_vaquero', 'vaquero', 'zapatilla', 'I')],
        'piernaD': [pantalones('traje_casual_vaquero', 'vaquero', 'zapatilla', 'D')],
        'brazoI': [manga('traje_casual_mangaI', 'camisa')],
        'brazoD': [manga('traje_casual_mangaD', 'camisa')],
    }


def traje_jersey():
    """Jersey navideño rojo con copos y remates verdes, con vaqueros."""
    cuerpo = G('traje_jersey', [
        torso('jersey', 'jersey', r=0.215),
        P('jersey_bajo', 'toro', {'radio': 0.2, 'tubo': 0.03, 'lados': 6, 'segmentos': 20}, 'punto_verde', pos=[0, -0.25, 0], rot=[90, 0, 0]),
        P('jersey_cuello', 'toro', {'radio': 0.1, 'tubo': 0.035, 'lados': 6, 'segmentos': 16}, 'punto_verde', pos=[0, 0.275, 0], rot=[90, 0, 0]),
    ])
    return cuerpo, {
        'piernaI': [pantalones('traje_jersey_vaquero', 'vaquero', 'zapatilla', 'I')],
        'piernaD': [pantalones('traje_jersey_vaquero', 'vaquero', 'zapatilla', 'D')],
        'brazoI': [manga('traje_jersey_mangaI', 'jersey', 'punto_verde')],
        'brazoD': [manga('traje_jersey_mangaD', 'jersey', 'punto_verde')],
    }


def gorro_lana():
    """Gorro de lana a rayas con pompón (encima de la cara)."""
    return encima_de_la_cara('traje_abrigo_cara', [
        P('gorro_copa', 'esfera', {'radio': 0.23, 'lados': 18, 'franjas': 8, 'thetaArco': 90}, 'gorro_lana', escala=[1, 0.95, 0.75]),
        P('gorro_vuelta', 'toro', {'radio': 0.225, 'tubo': 0.05, 'lados': 8, 'segmentos': 22}, 'lana_blanca', rot=[90, 0, 0], escala=[1, 0.75, 1]),
        P('gorro_pompon', 'icosaedro', {'radio': 0.075, 'detalle': 1}, 'lana_blanca', pos=[0, 0.23, 0]),
    ], 0.15)


def traje_abrigo():
    """Abrigo azul marino con botones dorados, bufanda a rayas, gorro de lana y botas."""
    cuerpo = G('traje_abrigo', [
        torso('abrigo', 'abrigo', r=0.222, largo=0.27, bajar=0.03),
        *[P(f'abrigo_boton_{n}', 'esfera', {'radio': 0.018, 'lados': 8, 'franjas': 6}, 'oro', pos=[0.05 * s, y, 0.214])
          for n, (s, y) in enumerate(((1, 0.1), (-1, 0.1), (1, -0.02), (-1, -0.02), (1, -0.14), (-1, -0.14)))],
        P('bufanda', 'toro', {'radio': 0.135, 'tubo': 0.05, 'lados': 8, 'segmentos': 18}, 'bufanda', pos=[0, 0.25, 0], rot=[90, 0, 0]),
        P('bufanda_punta', 'cajaRedondeada', {'ancho': 0.08, 'alto': 0.22, 'fondo': 0.035, 'radio': 0.012, 'segmentos': 1},
          'bufanda', pos=[0.09, 0.12, 0.215], rot=[-8, 0, -10]),
    ])
    return cuerpo, {
        'piernaI': [pantalones('traje_abrigo_vaquero', 'vaquero', 'bota_marron', 'I')],
        'piernaD': [pantalones('traje_abrigo_vaquero', 'vaquero', 'bota_marron', 'D')],
        'brazoI': [manga('traje_abrigo_mangaI', 'abrigo', 'abrigo', r=0.068)],
        'brazoD': [manga('traje_abrigo_mangaD', 'abrigo', 'abrigo', r=0.068)],
        'cara': [gorro_lana()],
    }


def gorro_elfo(nombre):
    """Gorro de elfo del color del traje (material piel), doblado hacia un lado y con cascabel en la punta."""
    return encima_de_la_cara(nombre, [
        P('elfo_banda', 'toro', {'radio': 0.2, 'tubo': 0.04, 'lados': 8, 'segmentos': 22}, 'banda_elfo', rot=[90, 0, 0], escala=[1, 0.7, 1]),
        P('elfo_copa', 'cilindro', {'radioAbajo': 0.2, 'radioArriba': 0.11, 'alto': 0.2, 'lados': 14}, 'piel', pos=[0, 0.1, 0], escala=[1, 1, 0.7]),
        G('elfo_punta', [
            P('elfo_punta_cono', 'cono', {'radio': 0.11, 'alto': 0.3, 'lados': 14}, 'piel', pos=[0, 0.15, 0], escala=[1, 1, 0.7]),
            P('elfo_cascabel', 'esfera', {'radio': 0.045, 'lados': 10, 'franjas': 8}, 'oro', pos=[0, 0.3, 0]),
        ], pos=[0, 0.19, 0], rot=[0, 0, -38]),
    ], 0.15)


def cuello_picos(prefijo, mat):
    """Cuello de elfo: 8 picos alrededor del cuello, hacia fuera y abajo."""
    return [G(f'{prefijo}_pico_{chr(97 + i)}', [
        P(f'{prefijo}_pico_{chr(97 + i)}_cono', 'cono', {'radio': 0.05, 'alto': 0.11, 'lados': 4}, mat, pos=[0, 0, 0.17], rot=[115, 0, 0]),
    ], pos=[0, 0.24, 0], rot=[0, i * 45, 0]) for i in range(8)]


def elfo(acc, extra_cuerpo=(), extra_brazoD=()):
    """Accesorio de un elfo: cuello de picos, cinturón, mallas a rayas, zapatos de punta, manos y gorro."""
    a = f'acc_{acc}'
    cuerpo = G(a, [
        *cuello_picos(a, 'cuello_elfo'),
        P(f'{a}_cinturon', 'toro', {'radio': 0.205, 'tubo': 0.03, 'lados': 6, 'segmentos': 22}, 'cinturon', pos=[0, -0.06, 0], rot=[90, 0, 0]),
        P(f'{a}_hebilla', 'caja', {'ancho': 0.075, 'alto': 0.065, 'fondo': 0.02}, 'oro', pos=[0, -0.06, 0.232]),
        *extra_cuerpo,
    ])

    def pierna(lado):
        return P(f'{a}_malla{lado}', 'caja', {'ancho': 0.12, 'alto': 0.23, 'fondo': 0.14}, 'malla', mover=[0, -0.115, 0], hijos=[
            P(f'{a}_zapato{lado}', 'cono', {'radio': 0.06, 'alto': 0.2, 'lados': 8}, 'zapato_elfo', pos=[0, -0.21, 0.05], rot=[80, 0, 0],
              escala=[1, 1, 0.6]),
        ])

    def mano(lado):
        return P(f'{a}_mano{lado}', 'esfera', {'radio': 0.058, 'lados': 10, 'franjas': 8}, 'mano', pos=[0, MANO_Y, 0])

    return cuerpo, {
        'piernaI': [pierna('I')], 'piernaD': [pierna('D')],
        'brazoI': [mano('I')], 'brazoD': [mano('D'), *extra_brazoD],
        'cara': [gorro_elfo(f'{a}_cara')],
    }


def papa_noel():
    """Accesorio del jefe (acc_jefe): barriga, ribetes blancos, cinturón, botas, guantes, gorro y la campana en la mano.
    La pieza «acc_jefe» es lo que lleva en la mano (el juego la levanta al lanzar cada oleada)."""
    cuerpo = G('acc_jefe_traje', [
        P('noel_barriga', 'esfera', {'radio': 0.235, 'lados': 18, 'franjas': 12}, 'piel', pos=[0, -0.05, 0.05], escala=[1, 0.95, 1]),
        P('noel_ribete', 'toro', {'radio': 0.21, 'tubo': 0.045, 'lados': 8, 'segmentos': 22}, 'pelo_blanco', pos=[0, -0.26, 0.01], rot=[90, 0, 0]),
        P('noel_cuello', 'toro', {'radio': 0.12, 'tubo': 0.045, 'lados': 8, 'segmentos': 18}, 'pelo_blanco', pos=[0, 0.27, 0], rot=[90, 0, 0]),
        P('noel_franja', 'caja', {'ancho': 0.07, 'alto': 0.18, 'fondo': 0.03}, 'pelo_blanco', pos=[0, 0.13, 0.215], rot=[-12, 0, 0]),
        P('noel_cinturon', 'toro', {'radio': 0.245, 'tubo': 0.035, 'lados': 6, 'segmentos': 24}, 'cinturon', pos=[0, -0.07, 0.035], rot=[90, 0, 0]),
        P('noel_hebilla', 'caja', {'ancho': 0.11, 'alto': 0.085, 'fondo': 0.025}, 'oro', pos=[0, -0.07, 0.29], hijos=[
            P('noel_hebilla_hueco', 'caja', {'ancho': 0.06, 'alto': 0.04, 'fondo': 0.03}, 'cinturon'),
        ]),
    ])

    def pierna(lado):
        return P(f'acc_jefe_pantalon{lado}', 'caja', {'ancho': 0.13, 'alto': 0.15, 'fondo': 0.15}, 'piel', mover=[0, -0.075, 0], hijos=[
            P(f'acc_jefe_bota{lado}', 'cajaRedondeada', {'ancho': 0.14, 'alto': 0.1, 'fondo': 0.19, 'radio': 0.03, 'segmentos': 2},
              'bota', pos=[0, -0.19, 0.02]),
            P(f'acc_jefe_vuelta{lado}', 'caja', {'ancho': 0.145, 'alto': 0.03, 'fondo': 0.155}, 'pelo_blanco', pos=[0, -0.14, 0]),
        ])

    def guante(lado):
        return P(f'acc_jefe_guante{lado}', 'esfera', {'radio': 0.062, 'lados': 10, 'franjas': 8}, 'guante', pos=[0, MANO_Y, 0])

    campana = G('acc_jefe', [
        P('campana_mango', 'cilindro', {'radioArriba': 0.022, 'radioAbajo': 0.026, 'alto': 0.12, 'lados': 8}, 'madera', pos=[0, 0.02, 0]),
        P('campana_cuerpo', 'torno', {'perfil': [[0.0, -0.035], [0.03, -0.035], [0.042, -0.06], [0.048, -0.1], [0.06, -0.14],
                                                 [0.082, -0.17], [0.086, -0.185], [0.08, -0.185]], 'lados': 16}, 'campana'),
        P('campana_badajo', 'esfera', {'radio': 0.022, 'lados': 8, 'franjas': 6}, 'cinturon', pos=[0, -0.18, 0]),
    ], pos=[0, MANO_Y - 0.02, 0.01])
    gorro = encima_de_la_cara('acc_jefe_cara', [
        P('noel_gorro_banda', 'toro', {'radio': 0.16, 'tubo': 0.05, 'lados': 8, 'segmentos': 22}, 'pelo_blanco', rot=[90, 0, 0], escala=[1, 0.75, 1]),
        P('noel_gorro_copa', 'cilindro', {'radioAbajo': 0.155, 'radioArriba': 0.085, 'alto': 0.16, 'lados': 14}, 'piel', pos=[0, 0.08, 0], escala=[1, 1, 0.7]),
        G('noel_gorro_punta', [
            P('noel_gorro_cono', 'cono', {'radio': 0.085, 'alto': 0.24, 'lados': 14}, 'piel', pos=[0, 0.12, 0], escala=[1, 1, 0.7]),
            P('noel_gorro_pompon', 'icosaedro', {'radio': 0.055, 'detalle': 1}, 'pelo_blanco', pos=[0, 0.25, 0]),
        ], pos=[0, 0.15, 0], rot=[0, 0, -55]),
    ], 0.12)
    return cuerpo, {
        'piernaI': [pierna('I')], 'piernaD': [pierna('D')],
        'brazoI': [guante('I')], 'brazoD': [guante('D'), campana],
        'cara': [gorro],
    }


def personaje():
    base = json.load(open(os.path.join(RAIZ, 'paquetes', 'base', 'modelos', 'personaje.json'), encoding='utf8'))
    piezas = {p['nombre']: copy.deepcopy(p) for p in base['piezas']}
    # Fuera los accesorios y trajes de base: se quedan cuerpo, piernas y brazos
    quitar = lambda p: not (p['nombre'].startswith('acc_') or p['nombre'].startswith('traje_'))
    piezas['cuerpo']['hijos'] = []
    for k in ('brazoI', 'brazoD', 'piernaI', 'piernaD'):
        piezas[k]['hijos'] = [h for h in piezas[k].get('hijos', []) if quitar(h)]
    raiz = [piezas[k] for k in ('cuerpo', 'piernaI', 'piernaD', 'brazoI', 'brazoD')]

    partes = [
        traje_casual(), traje_jersey(), traje_abrigo(),
        # Jingle (deambula): cascabel grande en el pecho
        elfo('cascabel', extra_cuerpo=[
            P('cascabel_bola', 'esfera', {'radio': 0.06, 'lados': 12, 'franjas': 10}, 'oro', pos=[0, 0.17, 0.215]),
            P('cascabel_ranura', 'caja', {'ancho': 0.07, 'alto': 0.012, 'fondo': 0.02}, 'cinturon', pos=[0, 0.155, 0.27]),
        ]),
        # Tinsel (persigue): bastón de caramelo en la mano
        elfo('caramelo', extra_brazoD=[G('acc_caramelo_baston', [
            P('baston_cana', 'cilindro', {'radioArriba': 0.022, 'radioAbajo': 0.022, 'alto': 0.42, 'lados': 8}, 'caramelo', pos=[0, 0.02, 0]),
            P('baston_curva', 'toro', {'radio': 0.06, 'tubo': 0.022, 'lados': 8, 'segmentos': 12, 'arco': 180}, 'caramelo', pos=[0.06, 0.23, 0]),
        ], pos=[0, MANO_Y, 0.05])]),
        # Pepito (suelta bombas): saco de petardos a la espalda
        elfo('saco', extra_cuerpo=[
            P('saco_bulto', 'esfera', {'radio': 0.18, 'lados': 12, 'franjas': 10}, 'saco', pos=[0, 0.02, -0.27], escala=[1, 1.15, 0.8]),
            P('saco_atadura', 'toro', {'radio': 0.05, 'tubo': 0.02, 'lados': 6, 'segmentos': 12}, 'cuerda', pos=[0, 0.22, -0.27], rot=[90, 0, 0]),
            P('saco_petardo', 'cilindro', {'radioArriba': 0.035, 'radioAbajo': 0.035, 'alto': 0.16, 'lados': 8}, 'petardo', pos=[0.03, 0.29, -0.27], rot=[0, 0, -20]),
            P('saco_correa', 'caja', {'ancho': 0.035, 'alto': 0.45, 'fondo': 0.03}, 'cuerda', pos=[0.07, 0.05, 0.2], rot=[0, 0, 25]),
        ]),
        papa_noel(),
    ]
    destino = {k: piezas[k] for k in ('piernaI', 'piernaD', 'brazoI', 'brazoD')}
    for cuerpo, otros in partes:
        piezas['cuerpo']['hijos'].append(cuerpo)
        for k, lista in otros.items():
            if k == 'cara':
                raiz.extend(lista)          # encima de la cara: el juego los pone en el borde de arriba
            else:
                destino[k].setdefault('hijos', []).extend(lista)

    materiales = {
        'piel': {'color': '#ffffff', 'rugosidad': 0.6, 'plano': True},
        'oscuro': {'color': '#2b2d42', 'rugosidad': 0.7, 'plano': True},
        'camisa': {'color': '#ffffff', 'rugosidad': 0.85, 'textura': {'dibujo': 'cuadros', 'colores': ['#c8102e', '#1a1a1a', '#0d0d0d'], 'repetir': 2}},
        'boton': {'color': '#f2f2f2', 'rugosidad': 0.4},
        'vaquero': {'color': '#3d5f96', 'rugosidad': 0.9, 'plano': True},
        'zapatilla': {'color': '#f4f4f4', 'rugosidad': 0.6, 'plano': True},
        'jersey': {'color': '#ffffff', 'rugosidad': 0.95, 'textura': {'dibujo': 'copos', 'colores': ['#b3121f', '#ffffff', '#ffd23f'], 'repetir': 2}},
        'punto_verde': {'color': '#1f7a3a', 'rugosidad': 0.95, 'plano': True},
        'abrigo': {'color': '#24345e', 'rugosidad': 0.85, 'plano': True},
        'bufanda': {'color': '#ffffff', 'rugosidad': 0.95, 'textura': {'dibujo': 'rayas', 'colores': ['#c8102e', '#ffffff', '#1f7a3a', '#ffffff'], 'repetir': 2, 'diagonal': True}},
        'gorro_lana': {'color': '#ffffff', 'rugosidad': 0.95, 'textura': {'dibujo': 'rayas', 'colores': ['#c8102e', '#ffffff'], 'repetir': [1, 3]}},
        'lana_blanca': {'color': '#fbfbf7', 'rugosidad': 1, 'plano': True},
        'bota_marron': {'color': '#6b4226', 'rugosidad': 0.7, 'plano': True},
        'oro': ORO,
        'mano': {'color': PIEL, 'rugosidad': 0.7},
        'cuello_elfo': {'color': '#f2c14e', 'rugosidad': 0.6, 'plano': True},
        'banda_elfo': {'color': '#fbfbf7', 'rugosidad': 0.9, 'plano': True},
        'cinturon': {'color': '#1f1a17', 'rugosidad': 0.5, 'plano': True},
        'malla': {'color': '#ffffff', 'rugosidad': 0.9, 'textura': {'dibujo': 'rayas', 'colores': ['#ffffff', '#c8102e'], 'repetir': [1, 3]}},
        'zapato_elfo': {'color': '#6b3d1e', 'rugosidad': 0.6, 'plano': True},
        'caramelo': {'color': '#ffffff', 'rugosidad': 0.3, 'textura': {'dibujo': 'rayas', 'colores': ['#ffffff', '#d62839'], 'repetir': 3, 'diagonal': True}},
        'saco': {'color': '#9a6a3a', 'rugosidad': 1, 'plano': True},
        'cuerda': {'color': '#d9b77e', 'rugosidad': 1, 'plano': True},
        'petardo': {'color': '#d62839', 'rugosidad': 0.5, 'plano': True},
        'pelo_blanco': BLANCO_PELO,
        'bota': {'color': '#16130f', 'rugosidad': 0.4, 'plano': True},
        'guante': {'color': '#fbfbf7', 'rugosidad': 0.8},
        'madera': {'color': '#7a4a24', 'rugosidad': 0.8, 'plano': True},
        'campana': {'color': '#ffcc33', 'rugosidad': 0.25, 'metal': 0.8, 'dobleCara': True, 'plano': True},
    }
    return modelo('personaje', materiales, raiz)


# =====================================================================
#  BOMBA: petardo navideño (cracker) con lazo dorado
# =====================================================================
def bomba():
    lado = lambda s: [
        P(f'petardo_cuello_{"d" if s > 0 else "i"}', 'cilindro', {'radioArriba': 0.09, 'radioAbajo': 0.09, 'alto': 0.07, 'lados': 14},
          'petardo', pos=[s * 0.235, 0, 0], girar=[0, 0, 90]),
        P(f'petardo_boca_{"d" if s > 0 else "i"}', 'cilindro', {'radioArriba': 0.18, 'radioAbajo': 0.09, 'alto': 0.12, 'lados': 14},
          'petardo', pos=[s * 0.33, 0, 0], girar=[0, 0, -90 * s]),
        P(f'petardo_filo_{"d" if s > 0 else "i"}', 'toro', {'radio': 0.178, 'tubo': 0.016, 'lados': 6, 'segmentos': 18},
          'oro', pos=[s * 0.39, 0, 0], rot=[0, 90, 0]),
    ]
    bola = G('bola', [
        P('petardo_cuerpo', 'cilindro', {'radioArriba': 0.19, 'radioAbajo': 0.19, 'alto': 0.4, 'lados': 18}, 'petardo', girar=[0, 0, 90]),
        *[P(f'petardo_banda_{n}', 'cilindro', {'radioArriba': 0.195, 'radioAbajo': 0.195, 'alto': 0.04, 'lados': 18}, 'oro',
            pos=[x, 0, 0], girar=[0, 0, 90]) for n, x in (('i', -0.12), ('d', 0.12))],
        P('petardo_estrella', 'icosaedro', {'radio': 0.06, 'detalle': 0}, 'oro', pos=[0, 0, 0.18], escala=[1, 1, 0.4]),
        *lado(1), *lado(-1),
        P('lazo_lazada_i', 'toro', {'radio': 0.06, 'tubo': 0.02, 'lados': 6, 'segmentos': 14}, 'oro', pos=[-0.06, 0.22, 0], rot=[0, 0, 35], escala=[1, 0.7, 1]),
        P('lazo_lazada_d', 'toro', {'radio': 0.06, 'tubo': 0.02, 'lados': 6, 'segmentos': 14}, 'oro', pos=[0.06, 0.22, 0], rot=[0, 0, -35], escala=[1, 0.7, 1]),
        P('lazo_nudo', 'esfera', {'radio': 0.03, 'lados': 8, 'franjas': 6}, 'oro', pos=[0, 0.195, 0]),
        P('mecha', 'cilindro', {'radioArriba': 0.012, 'radioAbajo': 0.014, 'alto': 0.09, 'lados': 6}, 'mecha', pos=[0.45, 0.03, 0], girar=[0, 0, -70]),
    ], pos=[0, 0.27, 0])
    piezas = [bola, P('chispa', 'icosaedro', {'radio': 0.065, 'detalle': 0}, 'chispa', pos=[0.5, 0.32, 0])]
    materiales = {
        'petardo': {'color': '#d62839', 'rugosidad': 0.45, 'metal': 0.1},
        'oro': {'color': '#f2c14e', 'rugosidad': 0.25, 'metal': 0.7},
        'mecha': {'color': '#c9a66b', 'rugosidad': 0.9},
        'chispa': {'color': '#fff176', 'sinLuz': True},
    }
    return modelo('bomba', materiales, piezas)


# =====================================================================
#  LLAMA: explosión de confeti y purpurina (rojo, verde y dorado)
# =====================================================================
def llama():
    base = [[0, 0], [0.195949, 0.083333], [0.26447, 0.166667], [0.294819, 0.25], [0.300558, 0.333333], [0.28872, 0.416667],
            [0.264004, 0.5], [0.229924, 0.583333], [0.189269, 0.666667], [0.144314, 0.75], [0.096945, 0.833333],
            [0.048738, 0.916667], [0.001, 1]]
    # Perfil con más alturas (para que quepan las franjas de colores)
    perfil = []
    for i in range(len(base) - 1):
        (r0, y0), (r1, y1) = base[i], base[i + 1]
        for k in range(3):
            t = k / 3
            perfil.append([round(r0 + (r1 - r0) * t, 5), round(y0 + (y1 - y0) * t, 5)])
    perfil.append(base[-1])
    # Franjas de confeti: dorado, rojo, verde, blanco… con el borde marcado
    colores = ['#ffd23f', '#ff2d55', '#2ecc71', '#fff6d6', '#ffd23f', '#ff2d55', '#2ecc71', '#ffd23f']
    paradas = []
    n = len(colores)
    for i, c in enumerate(colores):
        a, b = i / n, (i + 1) / n
        paradas += [[round(a + 0.01, 3), c], [round(b - 0.01, 3), c]]
    piezas = [
        P('lengua', 'torno', {'perfil': perfil, 'lados': 10}, 'llama', degradado={'eje': 'y', 'colores': paradas}),
        P('purpurina_a', 'icosaedro', {'radio': 0.06, 'detalle': 0}, 'purpurina', pos=[0.22, 0.55, 0.1]),
        P('purpurina_b', 'icosaedro', {'radio': 0.045, 'detalle': 0}, 'purpurina_blanca', pos=[-0.18, 0.78, -0.08]),
    ]
    materiales = {
        'llama': {'color': '#ffffff', 'sinLuz': True, 'coloresVertice': True},
        'purpurina': {'color': '#ffe066', 'sinLuz': True},
        'purpurina_blanca': {'color': '#ffffff', 'sinLuz': True},
    }
    return modelo('llama', materiales, piezas)


# =====================================================================
#  BLOQUE: regalo con lazo; el juego le da a cada uno una combinación de colores al azar
# =====================================================================
def bloque():
    alto = 0.72
    piezas = [
        P('bloque_caja', 'cajaRedondeada', {'ancho': 0.82, 'alto': alto, 'fondo': 0.82, 'segmentos': 2, 'radio': 0.035}, 'bloque', pos=[0, alto / 2, 0]),
        P('cinta_x', 'caja', {'ancho': 0.836, 'alto': alto + 0.012, 'fondo': 0.13}, 'lazo', pos=[0, alto / 2, 0]),
        P('cinta_z', 'caja', {'ancho': 0.13, 'alto': alto + 0.012, 'fondo': 0.836}, 'lazo', pos=[0, alto / 2, 0]),
        P('lazada_i', 'toro', {'radio': 0.11, 'tubo': 0.035, 'lados': 6, 'segmentos': 16}, 'lazo', pos=[-0.1, alto + 0.07, 0], rot=[0, 0, 38], escala=[1, 0.75, 1.6]),
        P('lazada_d', 'toro', {'radio': 0.11, 'tubo': 0.035, 'lados': 6, 'segmentos': 16}, 'lazo', pos=[0.1, alto + 0.07, 0], rot=[0, 0, -38], escala=[1, 0.75, 1.6]),
        P('lazo_nudo', 'esfera', {'radio': 0.055, 'lados': 10, 'franjas': 8}, 'lazo', pos=[0, alto + 0.03, 0]),
    ]
    materiales = {
        'bloque': {'color': '#d62839', 'rugosidad': 0.55, 'textura': {'dibujo': 'rayas', 'colores': ['#ffffff', '#ffffff', '#cfcfcf'], 'repetir': 2, 'diagonal': True}},
        'lazo': {'color': '#ffd23f', 'rugosidad': 0.35, 'metal': 0.25},
    }
    variantes = [
        {'bloque': '#d62839', 'lazo': '#ffd23f'}, {'bloque': '#1f8a4c', 'lazo': '#d62839'}, {'bloque': '#2f6fd6', 'lazo': '#ffffff'},
        {'bloque': '#f4c430', 'lazo': '#c8102e'}, {'bloque': '#8e44ad', 'lazo': '#f4c430'}, {'bloque': '#f7f7f2', 'lazo': '#d62839'},
        {'bloque': '#ff7eb6', 'lazo': '#ffffff'}, {'bloque': '#16a5a5', 'lazo': '#ffd23f'},
        # Colores del colegio: naranja, azul marino y blanco
        {'bloque': '#002855', 'lazo': '#e5720a'}, {'bloque': '#e5720a', 'lazo': '#ffffff'}, {'bloque': '#ffffff', 'lazo': '#002855'},
    ]
    return modelo('bloque', materiales, piezas, variantes=variantes)


# =====================================================================
#  OBJETO: bola de árbol del color de la mejora, con su icono delante y detrás
# =====================================================================
def objeto():
    piezas = [
        P('bola_arbol', 'esfera', {'radio': 0.3, 'lados': 24, 'franjas': 14}, 'borde', escala=[1, 1, 0.8]),
        P('cara_delante', 'circulo', {'radio': 0.19, 'lados': 28}, 'cara', pos=[0, 0, 0.246]),
        P('cara_detras', 'circulo', {'radio': 0.19, 'lados': 28}, 'cara', pos=[0, 0, -0.246], girar=[0, 180, 0]),
        P('bola_tapa', 'cilindro', {'radioArriba': 0.07, 'radioAbajo': 0.075, 'alto': 0.07, 'lados': 12}, 'tapa', pos=[0, 0.31, 0]),
        P('bola_anilla', 'toro', {'radio': 0.035, 'tubo': 0.012, 'lados': 6, 'segmentos': 12}, 'tapa', pos=[0, 0.375, 0]),
    ]
    materiales = {
        'cara': {'color': '#ffffff', 'rugosidad': 0.45},
        'borde': {'color': '#ffd166', 'rugosidad': 0.2, 'metal': 0.45},
        'tapa': {'color': '#d9b44a', 'rugosidad': 0.3, 'metal': 0.8, 'plano': True},
    }
    return modelo('objeto', materiales, piezas)


# =====================================================================
#  LLAVE: llave dorada de pie, con lazo rojo
# =====================================================================
def llave():
    piezas = [
        P('llave_aro', 'toro', {'radio': 0.16, 'tubo': 0.05, 'lados': 8, 'segmentos': 24}, 'oro', pos=[0, 0.8, 0]),
        P('llave_adorno', 'icosaedro', {'radio': 0.06, 'detalle': 0}, 'oro', pos=[0, 0.8, 0]),
        P('llave_cana', 'cilindro', {'radioArriba': 0.045, 'radioAbajo': 0.045, 'alto': 0.6, 'lados': 10}, 'oro', pos=[0, 0.36, 0]),
        P('llave_diente_a', 'caja', {'ancho': 0.15, 'alto': 0.06, 'fondo': 0.07}, 'oro', pos=[0.09, 0.1, 0]),
        P('llave_diente_b', 'caja', {'ancho': 0.11, 'alto': 0.06, 'fondo': 0.07}, 'oro', pos=[0.07, 0.22, 0]),
        P('llave_lazada_i', 'toro', {'radio': 0.07, 'tubo': 0.025, 'lados': 6, 'segmentos': 14}, 'lazo', pos=[-0.075, 0.6, 0.02], rot=[0, 0, 30], escala=[1, 0.7, 1]),
        P('llave_lazada_d', 'toro', {'radio': 0.07, 'tubo': 0.025, 'lados': 6, 'segmentos': 14}, 'lazo', pos=[0.075, 0.6, 0.02], rot=[0, 0, -30], escala=[1, 0.7, 1]),
        P('llave_nudo', 'esfera', {'radio': 0.035, 'lados': 8, 'franjas': 6}, 'lazo', pos=[0, 0.59, 0.03]),
        P('llave_cola_i', 'caja', {'ancho': 0.04, 'alto': 0.14, 'fondo': 0.015}, 'lazo', pos=[-0.03, 0.52, 0.04], rot=[0, 0, -18]),
        P('llave_cola_d', 'caja', {'ancho': 0.04, 'alto': 0.14, 'fondo': 0.015}, 'lazo', pos=[0.03, 0.52, 0.04], rot=[0, 0, 18]),
    ]
    materiales = {
        'oro': {'color': '#ffcc33', 'rugosidad': 0.3, 'metal': 0.6, 'emisivo': '#a86b00', 'brillo': 0.45},
        'lazo': {'color': '#d62839', 'rugosidad': 0.5, 'emisivo': '#5a0010', 'brillo': 0.4},
    }
    return modelo('llave', materiales, piezas)


# =====================================================================
#  SALIDA: chimenea de ladrillo con calcetines; el fuego (material «luz») se enciende al abrirse
# =====================================================================
def salida():
    piezas = [
        P('chimenea_hogar', 'caja', {'ancho': 0.8, 'alto': 0.72, 'fondo': 0.56}, 'ladrillo', pos=[0, 0.36, 0]),
        P('chimenea_repisa', 'cajaRedondeada', {'ancho': 0.92, 'alto': 0.08, 'fondo': 0.66, 'radio': 0.02, 'segmentos': 1}, 'piedra', pos=[0, 0.76, 0]),
        P('chimenea_tiro', 'caja', {'ancho': 0.46, 'alto': 0.34, 'fondo': 0.4}, 'ladrillo_tiro', pos=[0, 0.97, -0.03]),
        P('chimenea_nieve', 'cajaRedondeada', {'ancho': 0.52, 'alto': 0.07, 'fondo': 0.46, 'radio': 0.03, 'segmentos': 2}, 'nieve', pos=[0, 1.16, -0.03]),
        P('chimenea_brasa', 'caja', {'ancho': 0.28, 'alto': 0.02, 'fondo': 0.22}, 'luz', pos=[0, 1.2, -0.03]),
        P('chimenea_hueco', 'caja', {'ancho': 0.5, 'alto': 0.42, 'fondo': 0.04}, 'hueco', pos=[0, 0.25, 0.27]),
        P('tronco_a', 'cilindro', {'radioArriba': 0.045, 'radioAbajo': 0.045, 'alto': 0.38, 'lados': 8}, 'tronco', pos=[0, 0.09, 0.3], girar=[0, 0, 90]),
        P('tronco_b', 'cilindro', {'radioArriba': 0.04, 'radioAbajo': 0.04, 'alto': 0.3, 'lados': 8}, 'tronco', pos=[0, 0.15, 0.29], girar=[0, 0, 90], rot=[0, 25, 0]),
        P('fuego_centro', 'cono', {'radio': 0.12, 'alto': 0.26, 'lados': 8}, 'luz', pos=[0, 0.3, 0.3]),
        P('fuego_i', 'cono', {'radio': 0.07, 'alto': 0.16, 'lados': 8}, 'luz', pos=[-0.12, 0.24, 0.3]),
        P('fuego_d', 'cono', {'radio': 0.07, 'alto': 0.16, 'lados': 8}, 'luz', pos=[0.12, 0.24, 0.3]),
    ]
    for n, x in (('i', -0.26), ('d', 0.26)):
        piezas.append(G(f'calcetin_{n}', [
            P(f'calcetin_{n}_pierna', 'caja', {'ancho': 0.1, 'alto': 0.16, 'fondo': 0.04}, 'calcetin', pos=[0, -0.1, 0]),
            P(f'calcetin_{n}_pie', 'cajaRedondeada', {'ancho': 0.13, 'alto': 0.07, 'fondo': 0.04, 'radio': 0.015, 'segmentos': 1}, 'calcetin', pos=[0.025 if x > 0 else -0.025, -0.19, 0]),
            P(f'calcetin_{n}_ribete', 'caja', {'ancho': 0.12, 'alto': 0.045, 'fondo': 0.05}, 'nieve', pos=[0, -0.02, 0]),
        ], pos=[x, 0.73, 0.34]))
    materiales = {
        'ladrillo': {'color': '#ffffff', 'rugosidad': 0.95, 'plano': True, 'textura': {'dibujo': 'ladrillos', 'colores': ['#e8dcc8', '#a33a2a', '#8c2f22', '#b4452f'], 'repetir': [2, 2]}},
        'ladrillo_tiro': {'color': '#ffffff', 'rugosidad': 0.95, 'plano': True, 'textura': {'dibujo': 'ladrillos', 'colores': ['#e8dcc8', '#a33a2a', '#8c2f22', '#b4452f'], 'repetir': [1, 1]}},
        'piedra': {'color': '#efe9df', 'rugosidad': 0.8, 'plano': True},
        'nieve': {'color': '#fbfdff', 'rugosidad': 1},
        'hueco': {'color': '#1a0f0a', 'rugosidad': 1},
        'tronco': {'color': '#5a3a22', 'rugosidad': 0.9, 'plano': True},
        'luz': {'color': '#ff8a00', 'emisivo': '#ff6a00', 'rugosidad': 0.4, 'plano': True},
        'calcetin': {'color': '#d62839', 'rugosidad': 0.9, 'plano': True},
    }
    return modelo('salida', materiales, piezas)


# =====================================================================
#  MUROS: bloque de nieve y bloque de pan de jengibre (cubos de 0,96: el juego los gira al azar)
# =====================================================================
L = 0.96


def muro_nieve():
    piezas = [P('muro_nieve', 'cajaRedondeada', {'ancho': L, 'alto': L, 'fondo': L, 'segmentos': 3, 'radio': 0.14}, 'muro', pos=[0, L / 2, 0])]
    materiales = {'muro': {'color': '#f2f7ff', 'rugosidad': 0.95, 'textura': {'dibujo': 'lunares', 'colores': ['#ffffff', '#e4ecf7', '#edf2fa'], 'repetir': 2}}}
    return modelo('muro_nieve', materiales, piezas)


def muro_jengibre():
    c, e = L / 2, 0.445          # centro del cubo y distancia de las aristas glaseadas al centro
    piezas = [P('muro_jengibre', 'cajaRedondeada', {'ancho': L, 'alto': L, 'fondo': L, 'segmentos': 2, 'radio': 0.1}, 'muro', pos=[0, c, 0])]
    largo = 0.74
    n = 0
    for a in (-e, e):
        for b in (-e, e):
            n += 1
            piezas.append(P(f'glaseado_x{n}', 'cilindro', {'radioArriba': 0.032, 'radioAbajo': 0.032, 'alto': largo, 'lados': 6}, 'glaseado', pos=[0, c + a, b], girar=[0, 0, 90]))
            piezas.append(P(f'glaseado_y{n}', 'cilindro', {'radioArriba': 0.032, 'radioAbajo': 0.032, 'alto': largo, 'lados': 6}, 'glaseado', pos=[a, c, b]))
            piezas.append(P(f'glaseado_z{n}', 'cilindro', {'radioArriba': 0.032, 'radioAbajo': 0.032, 'alto': largo, 'lados': 6}, 'glaseado', pos=[a, c + b, 0], girar=[90, 0, 0]))
    for i, (sx, sy, sz) in enumerate([(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)]):
        d = c + 0.005
        rot = [90 if sy else 0, 90 if sx else 0, 0]
        piezas.append(P(f'caramelo_{"abcdef"[i]}', 'esfera', {'radio': 0.075, 'lados': 12, 'franjas': 8},
                        'caramelo_rojo' if i % 2 else 'caramelo_verde', pos=[sx * d, c + sy * d, sz * d], rot=rot, escala=[1, 1, 0.45]))
        piezas.append(P(f'puntos_{"abcdef"[i]}', 'toro', {'radio': 0.17, 'tubo': 0.016, 'lados': 4, 'segmentos': 20},
                        'glaseado', pos=[sx * d, c + sy * d, sz * d], rot=rot))
    materiales = {
        'muro': {'color': '#b8692e', 'rugosidad': 0.85, 'plano': True, 'textura': {'dibujo': 'lunares', 'colores': ['#ffffff', '#d9c2ad'], 'repetir': 3}},
        'glaseado': {'color': '#fffaf0', 'rugosidad': 0.5},
        'caramelo_rojo': {'color': '#e0253b', 'rugosidad': 0.25},
        'caramelo_verde': {'color': '#2bb35a', 'rugosidad': 0.25},
    }
    return modelo('muro_jengibre', materiales, piezas)


if __name__ == '__main__':
    for nombre, f in (('personaje', personaje), ('bomba', bomba), ('llama', llama), ('bloque', bloque), ('objeto', objeto),
                      ('llave', llave), ('salida', salida), ('muro_nieve', muro_nieve), ('muro_jengibre', muro_jengibre)):
        guardar(nombre, f())
        print('modelos/' + nombre + '.json')
