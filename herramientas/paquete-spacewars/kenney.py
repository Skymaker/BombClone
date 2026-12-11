"""Monta los modelos del paquete «spacewars» a partir de los kits de Kenney (www.kenney.nl, licencia CC0).

Uso (con Blender 4.x, sin abrir la ventana):

    blender -b --factory-startup -P herramientas/paquete-spacewars/kenney.py -- <carpeta con los kits>

<carpeta con los kits> tiene los tres zips de Kenney descomprimidos, cada uno en su carpeta:

    space-kit/                          (Space Kit)
    space-station-kit/                  (Space Station Kit)
    animated-characters-protagonists/   (Animated Characters Protagonists)

Escribe en paquetes/spacewars/:

    modelos/muro_estructura.glb   cubo de estructura cerrada del Space Kit (structure_closed), de 0,96
    modelos/muro_refuerzos.glb    el mismo con refuerzos en diagonal (structure_detailed)
    modelos/bloque.glb            contenedor de la estación (container-wide), 0,72 de ancho
    modelos/personaje.glb         cuerpo del Animated Characters (character-medium), partido en las piezas que
                                  anima el juego, sin cabeza (ahí va la cara) y con los accesorios y trajes de
                                  paquetes/frikimalismo/modelos/personaje.glb
    ropa/<piel>.png               las pieles de los personajes, a 512 px (una por personaje en paquete.json)
"""
import bpy, bmesh, sys, os
from mathutils import Vector, Matrix

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PAQUETE = os.path.join(RAIZ, 'paquetes', 'spacewars')
KITS = os.path.abspath(sys.argv[sys.argv.index('--') + 1])
SPACE = os.path.join(KITS, 'space-kit', 'Models', 'GLTF format')
STATION = os.path.join(KITS, 'space-station-kit', 'Models', 'GLB format')
CHARS = os.path.join(KITS, 'animated-characters-protagonists')
PIELES = ['adventurer', 'criminal-masculine', 'cyborg-feminine', 'skater-feminine', 'skater-masculine']


def vaciar():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def importar(ruta):
    antes = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=ruta)
    return [o for o in bpy.data.objects if o not in antes]


def mallas():
    return [o for o in bpy.context.scene.objects if o.type == 'MESH']


def caja(objs):
    pts = [o.matrix_world @ Vector(c) for o in objs for c in o.bound_box]
    return Vector([min(p[i] for p in pts) for i in range(3)]), Vector([max(p[i] for p in pts) for i in range(3)])


def exportar(ruta, nombre=None):
    os.makedirs(os.path.dirname(ruta), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=ruta, export_format='GLB', export_yup=True, export_apply=True,
                              export_animations=False, export_skins=False, export_morph=False,
                              export_vertex_color='NONE', export_extras=False, export_cameras=False,
                              export_lights=False, export_image_format='AUTO')
    print('  ', os.path.relpath(ruta, RAIZ), f'{os.path.getsize(ruta) // 1024} KB')


def pieza_unica(ruta, nombre, ancho, alto=None):
    """Un modelo del kit, centrado, con la base a ras de suelo y escalado para que mida 'ancho' (o 'alto') de lado."""
    vaciar()
    objs = importar(ruta)
    for o in objs:
        if o.type != 'MESH':
            continue
    ms = mallas()
    # Aplica las transformaciones y junta todo en una malla
    for o in ms:
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if len(ms) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    for x in [x for x in bpy.data.objects if x != o]:
        bpy.data.objects.remove(x)
    mn, mx = caja([o])
    tam = mx - mn
    k = ancho / max(tam.x, tam.y) if alto is None else alto / tam.z
    c = Vector(((mn.x + mx.x) / 2, (mn.y + mx.y) / 2, mn.z))
    o.data.transform(Matrix.Scale(k, 4) @ Matrix.Translation(-c))
    o.location = (0, 0, 0)
    o.name = o.data.name = nombre
    # Los materiales del Space Kit son metal puro: sin reflejos del entorno, en el juego se ven casi negros
    for m in o.data.materials:
        b = m.node_tree.nodes.get('Principled BSDF') if m and m.use_nodes else None
        if b and b.inputs['Metallic'].default_value > 0.3:
            b.inputs['Metallic'].default_value = 0.25
            b.inputs['Roughness'].default_value = 0.55
    return o


def rellenar(o, lado, material):
    """Cierra por dentro una estructura hueca: un cubo de 'lado' con la base a ras de suelo y el material dado.
    El juego apoya cada muro sobre una cara al azar, así que no puede quedar ninguna cara abierta."""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    i = next(k for k, m in enumerate(o.data.materials) if m.name.split('.')[0] == material)
    nuevo = bmesh.ops.create_cube(bm, size=lado, matrix=Matrix.Translation((0, 0, ancho_mitad(o) )))
    for f in {f for v in nuevo['verts'] for f in v.link_faces}:
        f.material_index = i
    bm.to_mesh(o.data)
    bm.free()


def ancho_mitad(o):
    mn, mx = caja([o])
    return (mn.z + mx.z) / 2


# ---------------------------------------------------------------- Muros y bloque
def muros_y_bloque():
    for archivo, nombre, salida in (('structure_closed.glb', 'muro_estructura', 'muro_estructura.glb'),
                                    ('structure_detailed.glb', 'muro_refuerzos', 'muro_refuerzos.glb')):
        o = pieza_unica(os.path.join(SPACE, archivo), nombre, 0.96)
        rellenar(o, 0.9, 'metalDark')
        exportar(os.path.join(PAQUETE, 'modelos', salida))
    pieza_unica(os.path.join(STATION, 'container-wide.glb'), 'bloque_contenedor', 0.72)
    exportar(os.path.join(PAQUETE, 'modelos', 'bloque.glb'))


# ---------------------------------------------------------------- Personaje
# Hueso de Kenney → pieza del juego. El personaje mira a −Y en Blender (+Z en el juego); su izquierda está en +X,
# que en el personaje del juego es el lado «D» (se mira de frente). La cabeza se quita: ahí va la tarjeta de la cara.
PIEZA = {}
for h in ('HipsCtrl', 'Hips', 'Spine', 'Chest', 'UpperChest', 'Neck', 'LeftShoulder', 'RightShoulder'):
    PIEZA[h] = 'cuerpo'
for lado, s in (('Left', 'D'), ('Right', 'I')):
    for h in ('UpLeg', 'Leg', 'Foot', 'Toes', 'FootCtrl', 'FootRollCtrl', 'HeelRoll', 'ToeRoll', 'FootIK', 'KneeCtrl'):
        PIEZA[lado + h] = 'pierna' + s
    PIEZA[lado + 'Arm'] = 'brazo' + s
    for h in ('ForeArm', 'Hand', 'HandIndex1', 'HandIndex2', 'HandIndex3', 'HandThumb1', 'HandThumb2'):
        PIEZA[lado + h] = 'antebrazo' + s
PIEZA['Head'] = None

BAJAR_BRAZO = 1.22     # rad: de la T a colgando junto al cuerpo, un poco separados
CODO = 0.25            # rad: los codos, algo doblados hacia delante (como el personaje del juego)
ALTO_CUELLO = 0.72     # alto del cuello en el juego (donde se apoya la tarjeta de la cara)


def personaje():
    vaciar()
    importar(os.path.join(CHARS, 'Models', 'GLB format', 'character-medium.glb'))
    arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
    cuerpo = next(o for o in mallas() if o.vertex_groups)
    for o in mallas():
        if o != cuerpo:
            bpy.data.objects.remove(o)
    huesos = {b.name: (arm.matrix_world @ b.head_local) for b in arm.data.bones}
    grupos = {g.index: g.name for g in cuerpo.vertex_groups}
    me = cuerpo.data
    mw = cuerpo.matrix_world.copy()

    # Pesos de cada vértice por pieza
    def pesos(v):
        p = {}
        for g in v.groups:
            pz = PIEZA.get(grupos[g.group], 'cuerpo')
            p[pz] = p.get(pz, 0) + g.weight
        return p

    # Baja los brazos girando alrededor del hombro y dobla los codos; con los pesos, para que el hombro no se rompa
    pos = {}
    pieza_de = {}
    for v in me.vertices:
        p = pesos(v)
        co = mw @ v.co
        dom = max(p, key=p.get) if p else 'cuerpo'
        pieza_de[v.index] = dom
        for s, signo, lado in (('D', 1, 'Left'), ('I', -1, 'Right')):
            wa = p.get('brazo' + s, 0) + p.get('antebrazo' + s, 0)
            if wa <= 0:
                continue
            wf = p.get('antebrazo' + s, 0)
            codo = huesos[lado + 'ForeArm']
            if wf > 0:   # codo: en la T el antebrazo se dobla hacia delante (−Y) girando en vertical (Z)
                r = Matrix.Rotation(-signo * CODO * min(1, wf), 4, 'Z')
                co = codo + (r @ (co - codo))
            hombro = huesos[lado + 'Arm']
            r = Matrix.Rotation(signo * BAJAR_BRAZO * min(1, wa), 4, 'Y')
            co = hombro + (r @ (co - hombro))
        pos[v.index] = co

    # Dónde quedan las articulaciones después de bajar los brazos
    def girar_brazo(punto, lado, signo):
        hombro = huesos[lado + 'Arm']
        r = Matrix.Rotation(signo * BAJAR_BRAZO, 4, 'Y')
        return hombro + (r @ (punto - hombro))
    art = {
        'cuerpo': Vector((0, 0, huesos['Hips'].z)),
        'piernaD': huesos['LeftUpLeg'], 'piernaI': huesos['RightUpLeg'],
        'brazoD': huesos['LeftArm'], 'brazoI': huesos['RightArm'],
        'antebrazoD': girar_brazo(huesos['LeftForeArm'], 'Left', 1),
        'antebrazoI': girar_brazo(huesos['RightForeArm'], 'Right', -1),
    }

    # Escala: el cuello (arriba del pecho) a ALTO_CUELLO
    k = ALTO_CUELLO / huesos['Neck'].z
    mat = bpy.data.materials.new('ropa')
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes['Principled BSDF']
    tex = mat.node_tree.nodes.new('ShaderNodeTexImage')
    tex.image = bpy.data.images.load(os.path.join(PAQUETE, 'ropa', PIELES[0] + '.png'))
    tex.interpolation = 'Closest'
    mat.node_tree.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = 0.8

    # Cada cara va a la pieza que más vértices tiene en ella; las de la cabeza se quitan
    uv = me.uv_layers.active.data
    caras = {}
    for f in me.polygons:
        cuenta = {}
        for vi in f.vertices:
            cuenta[pieza_de[vi]] = cuenta.get(pieza_de[vi], 0) + 1
        pz = max(cuenta, key=cuenta.get)
        if pz is not None:
            caras.setdefault(pz, []).append(f)

    raiz = bpy.data.objects.new('personaje', None)
    bpy.context.scene.collection.objects.link(raiz)
    piezas = {}
    for nombre, fs in caras.items():
        origen = art[nombre] * k
        idx, verts, polys, uvs = {}, [], [], []
        for f in fs:
            pol = []
            for vi, li in zip(f.vertices, f.loop_indices):
                if vi not in idx:
                    idx[vi] = len(verts)
                    verts.append(pos[vi] * k - origen)
                pol.append(idx[vi])
                uvs.append(uv[li].uv.copy())
            polys.append(pol)
        m = bpy.data.meshes.new(nombre)
        m.from_pydata(verts, [], polys)
        capa = m.uv_layers.new(name='UVMap')
        for l, c in zip(capa.data, uvs):
            l.uv = c
        m.materials.append(mat)
        for p in m.polygons:
            p.use_smooth = False
        o = bpy.data.objects.new(nombre, m)
        bpy.context.scene.collection.objects.link(o)
        o.location = origen
        piezas[nombre] = o
    # Antebrazos, hijos de su brazo (el juego los dobla en el codo)
    for s in 'DI':
        fa, br = piezas['antebrazo' + s], piezas['brazo' + s]
        fa.parent = br
        fa.location = fa.location - br.location
    for nombre in ('cuerpo', 'piernaD', 'piernaI', 'brazoD', 'brazoI'):
        piezas[nombre].parent = raiz
    for o in (arm, cuerpo):
        bpy.data.objects.remove(o)
    accesorios(raiz, piezas)
    for o in list(bpy.context.scene.objects):
        o.select_set(o == raiz or raiz in _padres(o))
    bpy.context.view_layer.objects.active = raiz
    os.makedirs(os.path.join(PAQUETE, 'modelos'), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(PAQUETE, 'modelos', 'personaje.glb'), export_format='GLB',
                              export_yup=True, use_selection=True, export_animations=False, export_skins=False,
                              export_vertex_color='NONE', export_extras=False, export_image_format='AUTO')
    print('   paquetes/spacewars/modelos/personaje.glb',
          os.path.getsize(os.path.join(PAQUETE, 'modelos', 'personaje.glb')) // 1024, 'KB')


def _padres(o):
    r = []
    while o.parent:
        o = o.parent
        r.append(o)
    return r


def accesorios(raiz, piezas):
    """Los accesorios y trajes del personaje de Frikimalismo (acc_*, traje_*), en el mismo sitio del cuerpo nuevo."""
    nuevos = importar(os.path.join(RAIZ, 'paquetes', 'frikimalismo', 'modelos', 'personaje.glb'))
    bpy.context.view_layer.update()
    viejo = {o.name.split('.')[0]: o for o in nuevos if o.name.split('.')[0] in piezas}
    # Pecho y espalda del cuerpo nuevo y del viejo, a la altura de la chapa
    def fondo(o, z0, z1):
        ys = [(o.matrix_world @ v.co).y for v in o.data.vertices if z0 <= (o.matrix_world @ v.co).z <= z1]
        return min(ys), max(ys)
    nf, nb = fondo(piezas['cuerpo'], 0.45, 0.6)
    vf, vb = fondo(viejo['cuerpo'], 0.45, 0.6)
    for o in [o for o in nuevos if o.name.split('.')[0].startswith(('acc_', 'traje_'))]:
        base = o.name.split('.')[0]
        padre = o.parent
        if padre is None or padre.name.split('.')[0] not in piezas and padre.type != 'EMPTY':
            continue
        if padre.type == 'EMPTY' and padre.name.split('.')[0] not in piezas:
            destino = raiz          # acc_*_cara: el juego los coloca encima de la cara
        else:
            destino = piezas[padre.name.split('.')[0]]
        mw = o.matrix_world.copy()
        o.parent = destino
        o.matrix_world = mw
        o.name = base
        # Lo del pecho y la espalda se pega al cuerpo nuevo
        for h in o.children_recursive:
            if h.type != 'MESH':
                continue
            n = h.name.split('.')[0]
            if n.startswith('emblema'):
                h.matrix_world = Matrix.Translation((0, nf - vf, 0)) @ h.matrix_world
            elif n in ('capa', 'mochila_bomba', 'mochila_mecha'):
                h.matrix_world = Matrix.Translation((0, nb - vb, 0)) @ h.matrix_world
    for o in nuevos:
        if o.name.split('.')[0] in piezas or (o.type == 'EMPTY' and o.name.split('.')[0] == 'personaje'):
            if o.name != 'personaje' or o != raiz:
                bpy.data.objects.remove(o, do_unlink=True)


def pieles():
    """Las pieles, a 512 px, en paquetes/spacewars/ropa/."""
    os.makedirs(os.path.join(PAQUETE, 'ropa'), exist_ok=True)
    for n in PIELES:
        im = bpy.data.images.load(os.path.join(CHARS, 'Skins', n + '.png'))
        im.scale(512, 512)
        im.filepath_raw = os.path.join(PAQUETE, 'ropa', n + '.png')
        im.file_format = 'PNG'
        im.save()
        print('  ', 'paquetes/spacewars/ropa/' + n + '.png')


if __name__ == '__main__':
    muros_y_bloque()
    pieles()
    personaje()
