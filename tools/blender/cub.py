# Builds the coyote cub (rigid toy parts on bones), its Sleep / Wake / Idle clips, exports GLB and preview renders.
# blender -b --factory-startup -P tools/blender/cub.py -- <out.glb> [preview_dir]
import bpy, sys, math, os
from mathutils import Matrix, Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = argv[0] if argv else os.path.abspath('assets/models/cub.glb')
PREV = argv[1] if len(argv) > 1 else None

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.fps = 30

def mat(name, hexcol, rough=.75, emit=0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    c = tuple(int(hexcol[i:i + 2], 16) / 255 for i in (0, 2, 4))
    c = tuple(x ** 2.2 for x in c) + (1,)
    b.inputs['Base Color'].default_value = c; b.inputs['Roughness'].default_value = rough
    if emit: b.inputs['Emission Color'].default_value = c; b.inputs['Emission Strength'].default_value = emit
    return m
FUR, CREAM, DARK, INNER, EYE, SHINE, MOUTH = (mat('Fur', 'c98545'), mat('Cream', 'f4dfc4'), mat('Dark', '3a2620'),
    mat('EarInner', 'f0a98e'), mat('Eye', '1c1310', .25), mat('Shine', 'ffffff', .2, 2), mat('Mouth', '6e2a2a', .6))

# armature: every bone points +Z with roll 0, so each bone's local frame = world axes (X, Z, -Y)
arm_data = bpy.data.armatures.new('CubRig'); arm = bpy.data.objects.new('Cub', arm_data)
sc.collection.objects.link(arm); bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode='EDIT')
J = {}
def bone(name, head, parent=None):
    b = arm_data.edit_bones.new(name); b.head = head; b.tail = Vector(head) + Vector((0, 0, .05)); b.roll = 0
    if parent: b.parent = arm_data.edit_bones[parent]
    J[name] = Vector(head)
bone('root', (0, 0, 0))
bone('body', (0, 0, .30), 'root')
bone('head', (0, -.17, .42), 'body')
for s, x in (('L', 1), ('R', -1)):
    bone('ear' + s, (.085 * x, -.24, .62), 'head')
    bone('eye' + s, (.068 * x, -.385, .52), 'head')
    bone('legF' + s, (.085 * x, -.12, .22), 'body')
    bone('legB' + s, (.09 * x, .14, .22), 'body')
bone('mouth', (0, -.42, .42), 'head')
bone('tail1', (0, .22, .34), 'body')
bone('tail2', (0, .34, .46), 'tail1')
bpy.ops.object.mode_set(mode='OBJECT')

def part(kind, bname, loc, scale=(1, 1, 1), m=FUR, rot=(0, 0, 0), **kw):
    if kind == 'sphere': bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=20, radius=1, **kw)
    elif kind == 'cone': bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=1, radius2=0, depth=2, **kw)
    elif kind == 'cyl': bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=1, depth=2, **kw)
    o = bpy.context.active_object; o.name = f'{bname}_{len(arm.children)}'
    o.scale = scale; o.rotation_euler = [math.radians(a) for a in rot]; o.location = loc
    o.data.materials.append(m)
    if kind != 'cyl': bpy.ops.object.shade_smooth()
    else:
        bpy.ops.object.shade_smooth()
    bpy.context.view_layer.update(); mw = o.matrix_world.copy()
    o.parent = arm; o.parent_type = 'BONE'; o.parent_bone = bname
    bpy.context.view_layer.update(); o.matrix_world = mw
    return o

# body + belly
part('sphere', 'body', (0, .01, .30), (.165, .25, .155))
part('sphere', 'body', (0, -.13, .27), (.12, .1, .12), CREAM)
part('sphere', 'body', (0, -.02, .2), (.11, .18, .06), CREAM)
# head (big, chibi)
H = Vector((0, -.25, .50))
part('sphere', 'head', H, (.175, .16, .155))
part('sphere', 'head', H + Vector((0, -.14, -.05)), (.072, .11, .055), CREAM)        # muzzle
part('sphere', 'head', H + Vector((0, -.245, -.025)), (.026, .02, .02), DARK)          # nose
for x in (1, -1):
    part('sphere', 'head', H + Vector((.1 * x, -.07, -.06)), (.08, .07, .06), CREAM)   # cheek fluff
    part('sphere', 'eye' + ('L' if x > 0 else 'R'), H + Vector((.068 * x, -.135, .02)), (.028, .016, .034), EYE)
    part('sphere', 'eye' + ('L' if x > 0 else 'R'), H + Vector((.078 * x, -.15, .035)), (.009, .005, .009), SHINE)
    s = 'L' if x > 0 else 'R'
    part('cone', 'ear' + s, (.095 * x, -.24, .72), (.085, .035, .13), FUR, (0, 20 * x, 0))
    part('cone', 'ear' + s, (.093 * x, -.262, .71), (.055, .012, .1), INNER, (0, 20 * x, 0))
part('sphere', 'head', H + Vector((0, .0, .14)), (.06, .05, .04))                      # head tuft
part('sphere', 'mouth', H + Vector((0, -.17, -.08)), (.045, .03, .04), MOUTH)
# legs: stubby, dark paws
for s, x in (('L', 1), ('R', -1)):
    for b, y in (('legF', -.12), ('legB', .14)):
        part('cyl', b + s, (.085 * x if b == 'legF' else .09 * x, y, .13), (.045, .045, .095), FUR)
        part('sphere', b + s, (.085 * x if b == 'legF' else .09 * x, y - .012, .035), (.052, .06, .038), DARK)
# tail: bushy two segments, cream tip
part('sphere', 'tail1', (0, .31, .41), (.08, .16, .08), FUR, (-45, 0, 0))
part('sphere', 'tail2', (0, .4, .53), (.085, .14, .085), FUR, (-55, 0, 0))
part('sphere', 'tail2', (0, .46, .63), (.055, .07, .055), DARK, (-55, 0, 0))

# ---------- animation ----------
pb = arm.pose.bones
for p in pb: p.rotation_mode = 'XYZ'
REST = {n: dict(loc=(0, 0, 0), rot=(0, 0, 0), scl=(1, 1, 1)) for n in J}; REST['mouth']['scl'] = (0, 0, 0)
def L(v): return Vector((v[0], v[2], -v[1]))                       # world-axis offset -> bone local
def R(v): return Vector([math.radians(a) for a in (v[0], v[2], -v[1])])
def S(v): return Vector((v[0], v[2], v[1]))

SLEEP = {'body': dict(loc=(0, 0, -.14)), 'head': dict(rot=(30, 0, 22)),
         'legFL': dict(rot=(-84, 0, 0)), 'legFR': dict(rot=(-84, 0, 0)), 'legBL': dict(rot=(84, 0, 0)), 'legBR': dict(rot=(84, 0, 0)),
         'tail1': dict(rot=(-30, 0, 115)), 'tail2': dict(rot=(-10, 0, 40)),
         'eyeL': dict(scl=(1, 1, .12)), 'eyeR': dict(scl=(1, 1, .12)), 'mouth': dict(scl=(0, 0, 0)),
         'earL': dict(rot=(25, 0, 0)), 'earR': dict(rot=(25, 0, 0))}
STAND = {'mouth': dict(scl=(0, 0, 0))}

def clip(name, frames, keys, cyclic=False):
    act = bpy.data.actions.new(name); arm.animation_data_create(); arm.animation_data.action = act
    for f, pose in keys:
        for n in J:
            st = dict(REST[n]); st.update(pose.get(n, {}))
            p = pb[n]; p.location = L(st['loc']); p.rotation_euler = R(st['rot']); p.scale = S(st['scl'])
            for path in ('location', 'rotation_euler', 'scale'): p.keyframe_insert(path, frame=f)
    tr = arm.animation_data.nla_tracks.new(); tr.name = name
    tr.strips.new(name, 1, act); arm.animation_data.action = None
    return act

def mix(*poses):
    out = {}
    for p in poses:
        for n, v in p.items(): out.setdefault(n, {}).update(v)
    return out

breath_in = {'body': dict(loc=(0, 0, -.14), scl=(1.04, 1, 1.05))}
clip('Sleep', 90, [(1, SLEEP), (45, mix(SLEEP, breath_in)), (60, mix(SLEEP, breath_in, {'earL': dict(rot=(40, 0, -10))})),
                   (66, mix(SLEEP, {'earL': dict(rot=(25, 0, 0))})), (90, SLEEP)])

up = mix(SLEEP, {'head': dict(rot=(-8, 0, 10))})
eyes_open = {'eyeL': dict(scl=(1, 1, 1)), 'eyeR': dict(scl=(1, 1, 1))}
yawn = mix(SLEEP, {'head': dict(rot=(-28, 0, 0)), 'mouth': dict(scl=(1, 1, 1.25)), 'eyeL': dict(scl=(1, 1, .1)), 'eyeR': dict(scl=(1, 1, .1)),
                   'earL': dict(rot=(30, 0, -15)), 'earR': dict(rot=(30, 0, 15))})
bow = {'body': dict(loc=(0, -.02, -.07), rot=(16, 0, 0)), 'legFL': dict(rot=(-55, 0, 0)), 'legFR': dict(rot=(-55, 0, 0)),
       'legBL': dict(rot=(-14, 0, 0)), 'legBR': dict(rot=(-14, 0, 0)), 'head': dict(rot=(-30, 0, 0)), 'tail1': dict(rot=(40, 0, 0)), 'tail2': dict(rot=(20, 0, 0))}
def wag(a): return {'tail1': dict(rot=(25, 0, a)), 'tail2': dict(rot=(10, 0, a * .8))}
happy = {'head': dict(rot=(-6, 14, 0)), 'earL': dict(rot=(-8, 0, 0)), 'earR': dict(rot=(-8, 0, 0))}
clip('Wake', 160, [
    (1, SLEEP), (10, mix(SLEEP, {'earL': dict(rot=(5, 0, -12))})), (16, SLEEP),
    (30, up), (36, mix(up, eyes_open)), (40, up), (44, mix(up, eyes_open)),
    (56, yawn), (70, yawn), (78, mix(up, eyes_open)),
    (92, mix(STAND, eyes_open, wag(0))),
    (106, mix(bow, eyes_open)), (118, mix(bow, eyes_open)),
    (128, mix(STAND, eyes_open, {'root': dict(loc=(0, 0, 0))})),
    (134, mix(STAND, eyes_open, {'root': dict(loc=(0, 0, .14))}, {'legFL': dict(rot=(-25, 0, 0)), 'legFR': dict(rot=(-25, 0, 0)), 'legBL': dict(rot=(25, 0, 0)), 'legBR': dict(rot=(25, 0, 0))}, wag(20))),
    (140, mix(STAND, eyes_open, wag(-25))),
    (146, mix(STAND, eyes_open, happy, wag(28))), (152, mix(STAND, eyes_open, happy, wag(-28))), (160, mix(STAND, eyes_open, happy, wag(0)))])

clip('Idle', 60, [(1, mix(STAND, eyes_open, happy, wag(0))), (8, mix(STAND, eyes_open, happy, wag(26))),
                  (16, mix(STAND, eyes_open, happy, wag(-26))), (24, mix(STAND, eyes_open, happy, wag(22), {'body': dict(scl=(1.03, 1, 1.03))})),
                  (32, mix(STAND, eyes_open, happy, wag(-22))), (38, mix(STAND, {'eyeL': dict(scl=(1, 1, .1)), 'eyeR': dict(scl=(1, 1, .1))}, happy, wag(0))),
                  (42, mix(STAND, eyes_open, happy, wag(18), {'earR': dict(rot=(10, 0, 14))})), (50, mix(STAND, eyes_open, happy, wag(-18))),
                  (60, mix(STAND, eyes_open, happy, wag(0)))])

for o in bpy.data.objects: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_animation_mode='NLA_TRACKS', export_apply=True)
print('EXPORTED', OUT)

if PREV:
    os.makedirs(PREV, exist_ok=True)
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (.05, .06, .09, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .6
    for n, loc, e, c in (('key', (2, -3, 3), 400, (1, .85, .7)), ('rim', (-2, 3, 2), 250, (.6, .7, 1))):
        ld = bpy.data.lights.new(n, 'AREA'); ld.energy = e; ld.color = c; ld.size = 2
        lo = bpy.data.objects.new(n, ld); lo.location = loc; sc.collection.objects.link(lo)
        lo.rotation_euler = (Vector((0, 0, .3)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    cd = bpy.data.cameras.new('cam'); cd.lens = 50; cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam
    cam.location = (1.3, -1.9, .75); cam.rotation_euler = (Vector((0, -.05, .32)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    try: sc.render.engine = 'BLENDER_EEVEE'
    except TypeError: sc.render.engine = 'BLENDER_EEVEE_NEXT'
    sc.render.resolution_x = sc.render.resolution_y = 480
    for name, frames in (('Sleep', (1,)), ('Wake', (30, 60, 112, 134)), ('Idle', (16,))):
        arm.animation_data.action = bpy.data.actions[name]
        for tr in arm.animation_data.nla_tracks: tr.mute = True
        for f in frames:
            sc.frame_set(f); sc.render.filepath = os.path.join(PREV, f'{name}_{f:03d}.png'); bpy.ops.render.render(write_still=True)
    print('PREVIEWS', PREV)
