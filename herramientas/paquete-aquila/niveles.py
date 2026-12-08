"""Genera los 5 niveles del paquete «aquila» (paquetes/aquila/niveles/navidad).

Uso:  python herramientas/paquete-aquila/niveles.py
Cada nivel: muros fijos en cuadrícula, regalos (bloques) repartidos al azar con una semilla fija (siempre salen
iguales), los enemigos lejos del jugador, y las mejoras, la llave y la salida escondidas bajo los regalos.
"""
import json
import os
import random

RAIZ = os.path.normpath(os.path.join(os.path.dirname(__file__), '..', '..'))
DIR = os.path.join(RAIZ, 'paquetes', 'aquila', 'niveles', 'navidad')

NIVELES = [
    dict(carpeta='01-primera-nevada', nombre='Primera nevada', w=13, h=11, semilla=11, muro='nieve', densidad=0.5,
         reglas={'timeLimit': 300, 'lives': 5, 'victory': 'enemies-exit'},
         enemigos=['wander', 'wander', 'wander'],
         ocultos=['bomb', 'bomb', 'fire', 'fire', 'speed', 'life', 'coin', 'coin', 'coin'], sueltos=['coin', 'coin']),
    dict(carpeta='02-el-taller-de-los-elfos', nombre='El taller de los elfos', w=15, h=11, semilla=22, muro='jengibre', densidad=0.55,
         reglas={'timeLimit': 280, 'lives': 4},
         enemigos=['wander', 'wander', 'chaser', 'chaser'],
         ocultos=['key', 'bomb', 'bomb', 'fire', 'fire', 'speed', 'kick', 'shield', 'coin', 'coin', 'coin'], sueltos=['coin', 'coin', 'coin']),
    dict(carpeta='03-lluvia-de-petardos', nombre='Lluvia de petardos', w=15, h=13, semilla=33, muro='nieve', densidad=0.55,
         reglas={'timeLimit': 300},
         enemigos=['wander', 'wander', 'chaser', 'bomber', 'bomber'],
         ocultos=['key', 'bomb', 'bomb', 'fire', 'fire', 'fire', 'speed', 'kick', 'shield', 'life', 'coin', 'coin', 'coin'], sueltos=['coin', 'coin']),
    dict(carpeta='04-la-fabrica-de-turron', nombre='La fábrica de turrón', w=17, h=13, semilla=44, muro='jengibre', densidad=0.6,
         reglas={'timeLimit': 320},
         enemigos=['wander', 'chaser', 'chaser', 'bomber', 'bomber', 'chaser'],
         ocultos=['key', 'bomb', 'bomb', 'bomb', 'fire', 'fire', 'fire', 'speed', 'speed', 'kick', 'pass', 'shield', 'life', 'coin', 'coin', 'coin', 'coin'],
         sueltos=['coin', 'coin', 'coin']),
    dict(carpeta='05-papa-noel', nombre='¡Papá Noel!', w=17, h=13, semilla=55, muro='nieve', densidad=0.5, plaza=(5, 3, 11, 9),
         reglas={'timeLimit': 360, 'lives': 4},
         jefe=(7, 5), enemigos=['wander', 'chaser', 'bomber'],
         ocultos=['key', 'bomb', 'bomb', 'bomb', 'fire', 'fire', 'fire', 'speed', 'speed', 'kick', 'shield', 'shield', 'life', 'life', 'coin', 'coin'],
         sueltos=['coin', 'coin']),
]


def generar(n, i):
    rnd = random.Random(n['semilla'])
    W, H = n['w'], n['h']
    plaza = n.get('plaza')
    en_plaza = lambda x, y: plaza and plaza[0] <= x <= plaza[2] and plaza[1] <= y <= plaza[3]
    g = [['#' if x in (0, W - 1) or y in (0, H - 1) or (x % 2 == 0 and y % 2 == 0 and not en_plaza(x, y)) else '.'
          for x in range(W)] for y in range(H)]
    jugador = (1, 1)
    libres_inicio = {(1, 1), (2, 1), (1, 2), (3, 1), (1, 3)}
    # Enemigos: en las casillas libres más alejadas del jugador, separados entre sí
    reservado = set(libres_inicio)
    enemigos = []
    if n.get('jefe'):
        jx, jy = n['jefe']
        enemigos.append({'type': 'boss', 'x': jx, 'y': jy})
        reservado |= {(jx + dx, jy + dy) for dx in range(-1, 3) for dy in range(-1, 3)}
    candidatas = [(x, y) for y in range(1, H - 1) for x in range(1, W - 1) if g[y][x] == '.' and abs(x - 1) + abs(y - 1) >= 8]
    rnd.shuffle(candidatas)
    for t in n['enemigos']:
        for c in candidatas:
            if c not in reservado and all(abs(c[0] - e['x']) + abs(c[1] - e['y']) >= 4 for e in enemigos):
                enemigos.append({'type': t, 'x': c[0], 'y': c[1]})
                reservado |= {(c[0] + dx, c[1] + dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1)}
                break
    # Regalos
    for y in range(1, H - 1):
        for x in range(1, W - 1):
            if g[y][x] == '.' and (x, y) not in reservado and rnd.random() < n['densidad'] * (0.55 if en_plaza(x, y) else 1):
                g[y][x] = 'B'
    bloques = [(x, y) for y in range(H) for x in range(W) if g[y][x] == 'B']
    rnd.shuffle(bloques)
    # Salida: bajo el regalo más lejano del jugador (de los 6 más lejanos, uno al azar)
    lejos = sorted(bloques, key=lambda c: -(abs(c[0] - 1) + abs(c[1] - 1)))[:6]
    salida = rnd.choice(lejos)
    bloques.remove(salida)
    items = []
    for t in n['ocultos']:
        if t == 'key':      # la llave, en la mitad lejana
            c = next(b for b in bloques if abs(b[0] - 1) + abs(b[1] - 1) > (W + H) / 2)
        else:
            c = bloques[0]
        bloques.remove(c)
        items.append({'type': t, 'x': c[0], 'y': c[1]})
    suelo = [(x, y) for y in range(1, H - 1) for x in range(1, W - 1) if g[y][x] == '.' and (x, y) not in reservado
             and not any(e['x'] == x and e['y'] == y for e in enemigos)]
    rnd.shuffle(suelo)
    for t, c in zip(n['sueltos'], suelo):
        items.append({'type': t, 'x': c[0], 'y': c[1]})
    return {
        'id': f'builtin-aq{i + 1:02d}', 'name': n['nombre'], 'rules': n['reglas'],
        'skins': {'blocks': {'wallStyle': n['muro']}},
        'player': {'x': jugador[0], 'y': jugador[1]}, 'exit': {'x': salida[0], 'y': salida[1]},
        'tiles': [''.join(r) for r in g], 'enemies': enemigos, 'items': items,
    }


if __name__ == '__main__':
    grupo = {'tipo': 'paquete-niveles', 'version': 1, 'id': 'aquila-navidad', 'nombre': 'Navidad en el Aquila', 'niveles': []}
    for i, n in enumerate(NIVELES):
        L = generar(n, i)
        d = os.path.join(DIR, n['carpeta'])
        os.makedirs(d, exist_ok=True)
        with open(os.path.join(d, 'level.json'), 'w', encoding='utf8', newline='\n') as f:
            json.dump(L, f, ensure_ascii=False, indent=2)
            f.write('\n')
        with open(os.path.join(d, 'assets.json'), 'w', encoding='utf8', newline='\n') as f:
            f.write('[]\n')
        grupo['niveles'].append({'carpeta': n['carpeta'] + '/', 'nombre': n['nombre']})
        print(n['carpeta'], f"{len(L['enemies'])} enemigos, {len(L['items'])} objetos")
        print('\n'.join('   ' + r for r in L['tiles']))
    with open(os.path.join(DIR, 'grupo.json'), 'w', encoding='utf8', newline='\n') as f:
        json.dump(grupo, f, ensure_ascii=False, indent=2)
        f.write('\n')
