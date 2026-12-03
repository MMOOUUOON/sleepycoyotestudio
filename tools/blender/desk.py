# Night desk set (wall, window, desk, monitor with a 'Screen' mesh, lamp with 'Bulb', mug, books, plant, cushion).
# blender -b --factory-startup -P tools/blender/desk.py -- <out.glb> [preview.png]
import bpy, sys, math, os
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = argv[0] if argv else os.path.abspath('assets/models/desk.glb')
PREV = argv[1] if len(argv) > 1 else None
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

def mat(name, hexcol, rough=.7, emit=0, metal=0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    c = tuple((int(hexcol[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4)) + (1,)
    b.inputs['Base Color'].default_value = c; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emit: b.inputs['Emission Color'].default_value = c; b.inputs['Emission Strength'].default_value = emit
    return m
WALL, WOOD, DWOOD, BEZEL, SCREEN, KEYS, MUG, LAMP, BULB, GLASS, CUSH, LEAF, POT, B1, B2, B3, NOTE = (
    mat('Wall', '2c3550', .9), mat('Wood', 'a06a45', .55), mat('DarkWood', '6b4530', .6), mat('Bezel', '1b1e27', .4),
    mat('Screen', '3a6ea5', .3, 1.5), mat('Keys', 'd9d4cc', .5), mat('Mug', 'e8735a', .35), mat('Lamp', 'e0b14a', .35, 0, .3),
    mat('Bulb', 'ffe2a8', .3, 6), mat('Glass', '1b2f5c', .2, .8), mat('Cushion', '5f8f8b', .95), mat('Leaf', '5e9a5a', .6),
    mat('Pot', 'c9714f', .7), mat('Book1', '3f6c9e', .7), mat('Book2', 'd9a441', .7), mat('Book3', 'b5524a', .7), mat('Note', 'f4d35e', .8))

def add(kind, name, loc, scale, m, rot=(0, 0, 0), smooth=False, bevel=0, **kw):
    if kind == 'box': bpy.ops.mesh.primitive_cube_add(size=1, **kw)
    elif kind == 'cyl': bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=.5, depth=1, **kw)
    elif kind == 'sphere': bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=.5, **kw)
    elif kind == 'cone': bpy.ops.mesh.primitive_cone_add(vertices=40, radius1=.5, radius2=.18, depth=1, **kw)
    elif kind == 'plane': bpy.ops.mesh.primitive_plane_add(size=1, **kw)
    elif kind == 'torus': bpy.ops.mesh.primitive_torus_add(major_radius=.5, minor_radius=.12, **kw)
    o = bpy.context.active_object; o.name = name
    o.location = loc; o.scale = scale; o.rotation_euler = [math.radians(a) for a in rot]
    o.data.materials.append(m)
    if smooth: bpy.ops.object.shade_smooth()
    if bevel:
        bm = o.modifiers.new('b', 'BEVEL'); bm.width = bevel; bm.segments = 3; bm.limit_method = 'ANGLE'
        bpy.ops.object.shade_auto_smooth() if hasattr(bpy.ops.object, 'shade_auto_smooth') else None
    return o

# room
add('box', 'Wall', (0, .62, 1.3), (4.5, .05, 2.6), WALL)
add('box', 'WinFrame', (-.62, .59, 1.55), (1.0, .04, .9), DWOOD, bevel=.01)
add('plane', 'WindowGlass', (-.62, .565, 1.55), (.88, .78, 1), GLASS, rot=(90, 0, 0))
add('box', 'WinBarV', (-.62, .55, 1.55), (.03, .02, .78), DWOOD)
add('box', 'WinBarH', (-.62, .55, 1.55), (.88, .02, .03), DWOOD)
add('box', 'Sill', (-.62, .52, 1.09), (1.1, .12, .035), DWOOD, bevel=.01)
# desk
add('box', 'DeskTop', (0, .1, .73), (1.9, .8, .05), WOOD, bevel=.012)
for x in (-.88, .88):
    for y in (-.25, .45): add('box', 'DeskLeg', (x, y, .36), (.05, .05, .7), DWOOD)
# monitor
add('box', 'MonStand', (.35, .3, .82), (.06, .05, .16), BEZEL)
add('box', 'MonFoot', (.35, .27, .76), (.24, .14, .014), BEZEL, bevel=.006)
add('box', 'Monitor', (.35, .3, 1.08), (.74, .035, .44), BEZEL, bevel=.012)
add('plane', 'Screen', (.35, .28, 1.085), (.69, .39, 1), SCREEN, rot=(90, 0, 0))
add('box', 'Note1', (.68, .278, 1.24), (.05, .004, .05), NOTE, rot=(0, 8, 0))
add('box', 'Note2', (.015, .278, 1.0), (.05, .004, .05), mat('Note2', 'f29bb2', .8), rot=(0, -6, 0))
# keyboard + mouse
add('box', 'Keyboard', (.32, -.08, .765), (.44, .14, .018), KEYS, bevel=.006)
for i in range(4):
    for j in range(12): add('box', 'Key', (.32 - .2 + j * .036, -.08 - .045 + i * .03, .777), (.028, .022, .008), mat('KeyCap', 'f6f2ea', .5) if not bpy.data.materials.get('KeyCap') else bpy.data.materials['KeyCap'])
add('sphere', 'Mouse', (.66, -.08, .765), (.06, .09, .035), KEYS, smooth=True)
# mug with steam handle
add('cyl', 'Mug', (.82, .1, .81), (.09, .09, .11), MUG, smooth=True)
add('cyl', 'Coffee', (.82, .1, .862), (.08, .08, .005), mat('Coffee', '3b2217', .2))
add('torus', 'MugHandle', (.875, .1, .81), (.07, .07, .07), MUG, rot=(90, 0, 0), smooth=True)
# lamp
add('cyl', 'LampBase', (-.72, .3, .765), (.16, .16, .03), LAMP, smooth=True)
add('cyl', 'LampArm1', (-.72, .3, .965), (.04, .04, .37), LAMP, smooth=True)
add('sphere', 'LampJoint', (-.72, .3, 1.15), (.05, .05, .05), LAMP, smooth=True)
add('cyl', 'LampArm2', (-.72, .19, 1.175), (.04, .04, .23), LAMP, rot=(77, 0, 0), smooth=True)
add('cone', 'LampShade', (-.72, .06, 1.15), (.2, .2, .14), LAMP, smooth=True)
add('sphere', 'Bulb', (-.72, .06, 1.1), (.08, .08, .08), BULB, smooth=True)
# books
for i, (m, h, r) in enumerate(((B1, .05, 4), (B2, .04, -3), (B3, .045, 6))):
    add('box', 'Book', (-.42, .3, .755 + .05 * i + h / 2), (.3, .22, h), m, rot=(0, 0, r), bevel=.004)
# plant
add('cyl', 'Pot', (.82, .38, .82), (.13, .13, .14), POT, smooth=True)
for k, (dx, dy, dz, s) in enumerate(((0, 0, .98, .16), (.05, .03, 1.05, .11), (-.05, -.02, 1.03, .12), (.0, .04, 1.1, .09))):
    add('sphere', 'Leaf', (.82 + dx, .38 + dy, dz), (s, s, s * 1.1), LEAF, smooth=True)
# cushion for the cub
add('sphere', 'Cushion', (-.2, -.02, .78), (.62, .46, .09), CUSH, smooth=True)
# pencil cup
add('cyl', 'PencilCup', (-.02, .38, .81), (.07, .07, .12), mat('Cup', '8aa1c4', .5), smooth=True)
for dx, c in ((-.01, 'e8735a'), (.012, 'f4d35e'), (0, '5e9a5a')):
    add('cyl', 'Pencil', (-.02 + dx, .38, .9), (.008, .008, .2), mat('P' + c, c, .5), rot=(dx * 600, 0, 0))

bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_apply=True, export_yup=True)
print('EXPORTED', OUT)

if PREV:
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (.03, .04, .07, 1)
    pl = bpy.data.lights.new('lamp', 'POINT'); pl.energy = 60; pl.color = (1, .8, .55); pl.shadow_soft_size = .05
    lo = bpy.data.objects.new('lamp', pl); lo.location = (-.72, .0, 1.12); sc.collection.objects.link(lo)
    ml = bpy.data.lights.new('moon', 'AREA'); ml.energy = 60; ml.color = (.55, .65, 1); ml.size = 1
    mo = bpy.data.objects.new('moon', ml); mo.location = (-.6, .4, 1.6); mo.rotation_euler = (math.radians(-60), 0, 0); sc.collection.objects.link(mo)
    fl = bpy.data.lights.new('fill', 'AREA'); fl.energy = 40; fl.color = (.6, .65, .9); fl.size = 3
    fo = bpy.data.objects.new('fill', fl); fo.location = (0, -2.5, 1.6); fo.rotation_euler = (math.radians(70), 0, 0); sc.collection.objects.link(fo)
    cd = bpy.data.cameras.new('cam'); cd.lens = 35; cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam
    cam.location = (.4, -2.2, 1.35); cam.rotation_euler = (Vector((0, .2, .95)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    try: sc.render.engine = 'BLENDER_EEVEE'
    except TypeError: sc.render.engine = 'BLENDER_EEVEE_NEXT'
    sc.render.resolution_x, sc.render.resolution_y = 960, 600
    sc.render.filepath = PREV; bpy.ops.render.render(write_still=True)
