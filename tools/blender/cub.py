# Coyote cub: one organic mesh (skin-modifier limbs + clay forms, voxel-remeshed), painted fur colours,
# a real armature with automatic weights, Sleep / Wake / Idle clips. Exports GLB and preview renders.
# blender -b --factory-startup -P tools/blender/cub.py -- <out.glb> [preview_dir]
import bpy, bmesh, sys, math, os
from mathutils import Vector, Euler, Quaternion

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = argv[0] if argv else os.path.abspath('assets/models/cub.glb')
PREV = argv[1] if len(argv) > 1 else None
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; sc.render.fps = 30
coll = sc.collection

def lin(h): return tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4))
def smoothstep(a, b, x): t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def mixc(a, b, t): return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))
def select_only(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o

# ---------------- body: limbs, spine, tail and snout as one skin-modifier graph ----------------
# (x, y, z, radius_x, radius_y); front of the cub faces -Y
P = {}
def v(name, x, y, z, rx, ry=None): P[name] = (Vector((x, y, z)), (rx, ry or rx))
v('hip', 0, .15, .33, .1, .095); v('mid', 0, .0, .34, .105, .1); v('chest', 0, -.14, .37, .11, .115)
v('neck', 0, -.21, .45, .075); v('head', 0, -.27, .53, .07)
v('snout', 0, -.37, .51, .055, .045); v('nose', 0, -.44, .5, .032, .028)
v('tail0', 0, .25, .33, .045); v('tail1', 0, .33, .28, .07); v('tail2', 0, .42, .22, .07); v('tail3', 0, .5, .17, .045); v('tail4', 0, .54, .15, .015)
for s, x in (('L', 1), ('R', -1)):
    v('fs' + s, .065 * x, -.15, .3, .05); v('fe' + s, .07 * x, -.15, .17, .036); v('fp' + s, .07 * x, -.16, .04, .032); v('ft' + s, .07 * x, -.19, .03, .034, .028)
    v('bs' + s, .07 * x, .14, .29, .065); v('bk' + s, .075 * x, .1, .18, .042); v('bh' + s, .075 * x, .17, .09, .032); v('bp' + s, .075 * x, .15, .035, .03); v('bt' + s, .075 * x, .12, .028, .033, .027)
E = [('hip', 'mid'), ('mid', 'chest'), ('chest', 'neck'), ('neck', 'head'), ('head', 'snout'), ('snout', 'nose'),
     ('hip', 'tail0'), ('tail0', 'tail1'), ('tail1', 'tail2'), ('tail2', 'tail3'), ('tail3', 'tail4')]
for s in 'LR':
    E += [('chest', 'fs' + s), ('fs' + s, 'fe' + s), ('fe' + s, 'fp' + s), ('fp' + s, 'ft' + s),
          ('hip', 'bs' + s), ('bs' + s, 'bk' + s), ('bk' + s, 'bh' + s), ('bh' + s, 'bp' + s), ('bp' + s, 'bt' + s)]
names = list(P)
me = bpy.data.meshes.new('skel'); me.from_pydata([P[n][0] for n in names], [(names.index(a), names.index(b)) for a, b in E], [])
body = bpy.data.objects.new('CubBody', me); coll.objects.link(body)
body.modifiers.new('skin', 'SKIN')
for i, n in enumerate(names):
    sv = me.skin_vertices[0].data[i]; sv.radius = P[n][1]; sv.use_root = (n == 'mid')
body.modifiers.new('sub', 'SUBSURF').levels = 2
select_only(body)
for m in list(body.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)

# clay forms: round skull, cheeks, chest ruff, haunches, ears
def blob(loc, scale, rot=(0, 0, 0), kind='sphere'):
    if kind == 'sphere': bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=1)
    else: bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=1, radius2=0.02, depth=2)
    o = bpy.context.active_object; o.location = loc; o.scale = scale; o.rotation_euler = [math.radians(a) for a in rot]
    return o
forms = [blob((0, -.27, .565), (.135, .125, .118)),                 # skull (big: a cub)
         blob((0, -.3, .5), (.095, .085, .07)),                      # jaw
         blob((0, -.16, .36), (.1, .09, .11)),                       # chest ruff
         blob((0, .13, .34), (.105, .1, .1))]                        # haunches
for x in (1, -1):
    forms += [blob((.085 * x, -.31, .51), (.06, .06, .055)),         # cheek fluff
              blob((.1 * x, -.25, .7), (.075, .03, .12), (8, 18 * x, 0), 'cone'),   # big ears
              blob((.075 * x, .14, .31), (.06, .1, .09))]            # thigh
for o in forms: o.select_set(True)
body.select_set(True); bpy.context.view_layer.objects.active = body
bpy.ops.object.join()
body.data.remesh_voxel_size = .0055; bpy.ops.object.voxel_remesh()
sm = body.modifiers.new('smooth', 'SMOOTH'); sm.factor = .6; sm.iterations = 6
bpy.ops.object.modifier_apply(modifier='smooth')
dc = body.modifiers.new('dec', 'DECIMATE'); dc.ratio = .3; bpy.ops.object.modifier_apply(modifier='dec')
bpy.ops.object.shade_smooth()

# ---------------- fur colours painted per vertex ----------------
C = dict(back=lin('6e4c36'), side=lin('b97a42'), leg=lin('c4823f'), cream=lin('efdcc0'), dark=lin('3b2b23'),
         ear_in=lin('e9b9a0'), paw=lin('a3734f'), nose=lin('231916'))
col = body.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
body.data.update()
for vx in body.data.vertices:
    x, y, z = vx.co; nx, ny, nz = vx.normal; ax = abs(x)
    c = mixc(C['side'], C['back'], smoothstep(.36, .45, z) * smoothstep(-.2, -.05, y) * (1 - smoothstep(.45, .7, z)))  # darker saddle
    c = mixc(c, C['leg'], smoothstep(.24, .12, z))                                       # ochre legs
    c = mixc(c, C['paw'], smoothstep(.06, .03, z))                                       # paws
    belly = smoothstep(.27, .23, z) * smoothstep(.07, .04, ax) * smoothstep(.12, .05, y) * (z > .21)
    chest = smoothstep(-.12, -.2, y) * smoothstep(.47, .4, z) * smoothstep(-.1, -.5, ny) * smoothstep(.06, .04, ax) * (z > .29)
    face = (y < -.3) * smoothstep(.52, .49, z)                                           # muzzle underside / chin
    cheek = smoothstep(.06, .09, ax) * smoothstep(-.25, -.3, y) * smoothstep(.54, .5, z) * (z > .44)
    brow = (y < -.33) * smoothstep(.06, .03, ax) * smoothstep(.56, .6, z) * .0
    c = mixc(c, C['cream'], max(belly, chest, face, cheek, brow))
    if z > .6 and ax > .04:                                                              # ears: pale inside, dark tips
        c = mixc(c, C['ear_in'], smoothstep(-.1, -.6, ny) * smoothstep(.82, .7, z))
        c = mixc(c, C['dark'], smoothstep(.76, .82, z) * .8)
    c = mixc(c, C['dark'], smoothstep(.47, .52, y) * (z < .3))                           # tail tip
    c = mixc(c, C['nose'], smoothstep(-.42, -.445, y) * smoothstep(.47, .5, z))          # nose
    col.data[vx.index].color = c + (1,)

def mat(name, base=None, rough=.8, sheen=0, emit=0, use_col=False):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    if use_col:
        a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; nt.links.new(a.outputs['Color'], b.inputs['Base Color'])
    else: b.inputs['Base Color'].default_value = base + (1,)
    b.inputs['Roughness'].default_value = rough
    if sheen: b.inputs['Sheen Weight'].default_value = sheen; b.inputs['Sheen Tint'].default_value = (1, .9, .8, 1)
    if emit: b.inputs['Emission Color'].default_value = base + (1,); b.inputs['Emission Strength'].default_value = emit
    return m
body.data.materials.append(mat('Fur', rough=.8, sheen=.2, use_col=True))

# ---------------- armature ----------------
arm_d = bpy.data.armatures.new('CubRig'); arm = bpy.data.objects.new('Cub', arm_d); coll.objects.link(arm)
select_only(arm); bpy.ops.object.mode_set(mode='EDIT')
def bone(n, h, t, parent=None, deform=True):
    b = arm_d.edit_bones.new(n); b.head = h; b.tail = t; b.use_deform = deform
    if parent: b.parent = arm_d.edit_bones[parent]
bone('root', (0, 0, 0), (0, 0, .08), deform=False)
bone('spine', (0, .16, .33), (0, -.02, .35), 'root')
bone('chest', (0, -.02, .35), (0, -.17, .4), 'spine')
bone('neck', (0, -.17, .4), (0, -.24, .5), 'chest')
bone('head', (0, -.24, .5), (0, -.45, .52), 'neck')
bone('tail1', (0, .2, .33), (0, .33, .28), 'spine'); bone('tail2', (0, .33, .28), (0, .44, .21), 'tail1'); bone('tail3', (0, .44, .21), (0, .55, .15), 'tail2')
for s, x in (('L', 1), ('R', -1)):
    bone('ear' + s, (.085 * x, -.25, .62), (.11 * x, -.24, .8), 'head')
    bone('eye' + s, (.062 * x, -.37, .57), (.062 * x, -.37, .6), 'head', False)
    bone('legF' + s, (.065 * x, -.15, .31), (.07 * x, -.15, .17), 'chest'); bone('footF' + s, (.07 * x, -.15, .17), (.07 * x, -.17, .02), 'legF' + s)
    bone('legB' + s, (.07 * x, .14, .3), (.075 * x, .1, .18), 'spine'); bone('shinB' + s, (.075 * x, .1, .18), (.075 * x, .17, .08), 'legB' + s)
    bone('footB' + s, (.075 * x, .17, .08), (.075 * x, .13, .02), 'shinB' + s)
bone('mouth', (0, -.42, .465), (0, -.42, .49), 'head', False)
bpy.ops.object.mode_set(mode='OBJECT')
select_only(body); arm.select_set(True); bpy.context.view_layer.objects.active = arm
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
print('GROUPS', len(body.vertex_groups), 'VERTS', len(body.data.vertices))

# eyes, nose shine, mouth: small separate parts riding non-deform bones
def part(bname, loc, scale, m):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=1)
    o = bpy.context.active_object; o.location = loc; o.scale = scale; o.data.materials.append(m); bpy.ops.object.shade_smooth()
    bpy.context.view_layer.update(); mw = o.matrix_world.copy()
    o.parent = arm; o.parent_type = 'BONE'; o.parent_bone = bname
    bpy.context.view_layer.update(); o.matrix_world = mw
EYE, SHINE, NOSE, MOUTH = mat('Eye', lin('15100e'), .15), mat('Shine', lin('ffffff'), .2, emit=3), mat('Nose', lin('1f1614'), .25), mat('Mouth', lin('4a1c1c'), .6)
for s, x in (('L', 1), ('R', -1)):
    part('eye' + s, (.064 * x, -.372, .575), (.026, .014, .03), EYE)
    part('eye' + s, (.072 * x, -.384, .588), (.008, .004, .008), SHINE)
part('head', (0, -.453, .505), (.028, .02, .02), NOSE)
part('mouth', (0, -.41, .47), (.024, .03, .018), MOUTH)

# ---------------- animation: rotations given about world axes, converted per bone ----------------
pb = arm.pose.bones
for p in pb: p.rotation_mode = 'QUATERNION'
def to_local(p, rot, loc):
    rr = p.bone.matrix_local.to_quaternion(); ri = rr.inverted()
    qw = Euler([math.radians(a) for a in rot], 'XYZ').to_quaternion()
    return ri @ qw @ rr, ri @ Vector(loc)

def clip(name, keys):
    act = bpy.data.actions.new(name); arm.animation_data_create(); arm.animation_data.action = act
    for f, pose in keys:
        for p in pb:
            st = dict(rot=(0, 0, 0), loc=(0, 0, 0), scl=(1, 1, 1)); st.update(pose.get(p.name, {}))
            if p.name == 'mouth' and 'scl' not in pose.get('mouth', {}): st['scl'] = (0, 0, 0)
            q, l = to_local(p, st['rot'], st['loc']); p.rotation_quaternion = q; p.location = l
            sx, sy, sz = st['scl']; p.scale = (sx, sz, sy)          # eye / mouth bones point up: local Y = world Z
            for path in ('location', 'rotation_quaternion', 'scale'): p.keyframe_insert(path, frame=f)
    tr = arm.animation_data.nla_tracks.new(); tr.name = name; tr.strips.new(name, 1, act); arm.animation_data.action = None

def mix(*ps):
    out = {}
    for p in ps:
        for n, val in p.items(): out.setdefault(n, {}).update(val)
    return out
closed = {'eyeL': dict(scl=(1, 1, .1)), 'eyeR': dict(scl=(1, 1, .1))}
SLEEP = mix(closed, {'root': dict(loc=(0, 0, -.19)),
    'legFL': dict(rot=(-78, 0, 0)), 'legFR': dict(rot=(-78, 0, 0)), 'footFL': dict(rot=(10, 0, 0)), 'footFR': dict(rot=(10, 0, 0)),
    'legBL': dict(rot=(70, 0, -10)), 'legBR': dict(rot=(70, 0, 10)), 'shinBL': dict(rot=(10, 0, 0)), 'shinBR': dict(rot=(10, 0, 0)),
    'neck': dict(rot=(38, 0, 0)), 'head': dict(rot=(14, 0, 18)),
    'tail1': dict(rot=(-10, 0, 55)), 'tail2': dict(rot=(0, 0, 50)), 'tail3': dict(rot=(0, 0, 45)),
    'earL': dict(rot=(-28, 0, 0)), 'earR': dict(rot=(-28, 0, 0))})
breath = {'chest': dict(rot=(-2, 0, 0)), 'spine': dict(rot=(-1.5, 0, 0))}
clip('Sleep', [(1, SLEEP), (45, mix(SLEEP, breath)), (60, mix(SLEEP, breath, {'earL': dict(rot=(-8, 0, -12))})), (66, SLEEP), (90, SLEEP)])

open_ = {'eyeL': dict(scl=(1, 1, 1)), 'eyeR': dict(scl=(1, 1, 1))}
up = mix(SLEEP, {'neck': dict(rot=(5, 0, 0)), 'head': dict(rot=(-5, 0, 10)), 'earL': dict(rot=(0, 0, 0)), 'earR': dict(rot=(0, 0, 0))})
yawn = mix(up, closed, {'neck': dict(rot=(-5, 0, 0)), 'head': dict(rot=(-30, 0, 0)), 'mouth': dict(scl=(1, 1.3, 1.4)),
                        'earL': dict(rot=(-30, 0, -12)), 'earR': dict(rot=(-30, 0, 12))})
def wag(a, lift=18): return {'tail1': dict(rot=(lift, 0, a)), 'tail2': dict(rot=(6, 0, a * .9)), 'tail3': dict(rot=(4, 0, a * .8))}
STAND = {}
bow = {'root': dict(loc=(0, 0, -.06)), 'spine': dict(rot=(14, 0, 0)), 'legFL': dict(rot=(-52, 0, 0)), 'legFR': dict(rot=(-52, 0, 0)),
       'legBL': dict(rot=(-14, 0, 0)), 'legBR': dict(rot=(-14, 0, 0)), 'neck': dict(rot=(-22, 0, 0)), 'head': dict(rot=(-14, 0, 0)), **wag(0, 40)}
happy = {'head': dict(rot=(-4, 14, 0)), 'earL': dict(rot=(6, 0, 0)), 'earR': dict(rot=(6, 0, 0))}
hop = {'root': dict(loc=(0, 0, .12)), 'legFL': dict(rot=(-30, 0, 0)), 'legFR': dict(rot=(-30, 0, 0)), 'legBL': dict(rot=(30, 0, 0)), 'legBR': dict(rot=(30, 0, 0))}
clip('Wake', [
    (1, SLEEP), (10, mix(SLEEP, {'earL': dict(rot=(-5, 0, -12))})), (16, SLEEP),
    (30, up), (36, mix(up, open_)), (40, up), (44, mix(up, open_)),
    (56, yawn), (70, yawn), (78, mix(up, open_)),
    (92, mix(STAND, open_, wag(0))),
    (106, mix(bow, open_)), (118, mix(bow, open_)),
    (128, mix(STAND, open_)), (134, mix(STAND, open_, hop, wag(20))), (140, mix(STAND, open_, wag(-25))),
    (146, mix(STAND, open_, happy, wag(28))), (152, mix(STAND, open_, happy, wag(-28))), (160, mix(STAND, open_, happy, wag(0)))])
clip('Idle', [(1, mix(open_, happy, wag(0))), (8, mix(open_, happy, wag(26))), (16, mix(open_, happy, wag(-26))),
              (24, mix(open_, happy, wag(22), {'chest': dict(rot=(-2, 0, 0))})), (32, mix(open_, happy, wag(-22))),
              (38, mix(closed, happy, wag(0))), (42, mix(open_, happy, wag(18), {'earR': dict(rot=(10, 0, 14))})),
              (50, mix(open_, happy, wag(-18))), (60, mix(open_, happy, wag(0)))])

bpy.ops.object.select_all(action='SELECT')
kw = dict(filepath=OUT, export_format='GLB', export_animation_mode='NLA_TRACKS', export_apply=False)
try: bpy.ops.export_scene.gltf(**kw, export_vertex_color='ACTIVE')
except TypeError: bpy.ops.export_scene.gltf(**kw)
print('EXPORTED', OUT)

if PREV:
    os.makedirs(PREV, exist_ok=True)
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (.05, .06, .09, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .7
    for n, loc, e, c in (('key', (2, -3, 3), 450, (1, .88, .75)), ('rim', (-2, 3, 2), 300, (.6, .7, 1))):
        ld = bpy.data.lights.new(n, 'AREA'); ld.energy = e; ld.color = c; ld.size = 2
        lo = bpy.data.objects.new(n, ld); lo.location = loc; coll.objects.link(lo)
        lo.rotation_euler = (Vector((0, 0, .3)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    cd = bpy.data.cameras.new('cam'); cd.lens = 50; cam = bpy.data.objects.new('cam', cd); coll.objects.link(cam); sc.camera = cam
    try: sc.render.engine = 'BLENDER_EEVEE'
    except TypeError: sc.render.engine = 'BLENDER_EEVEE_NEXT'
    sc.render.resolution_x = sc.render.resolution_y = 480
    shots = (('Sleep', 1, (1.3, -1.9, .75)), ('Wake', 60, (1.3, -1.9, .75)), ('Wake', 112, (1.3, -1.9, .75)),
             ('Idle', 16, (1.3, -1.9, .75)), ('Idle', 1, (2.2, 0, .5)), ('Idle', 1, (0, -2.3, .6)))
    for k, (name, f, cpos) in enumerate(shots):
        for tr in arm.animation_data.nla_tracks: tr.mute = tr.name != name
        sc.frame_set(f)
        cam.location = cpos; cam.rotation_euler = (Vector((0, -.02, .32)) - Vector(cpos)).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = os.path.join(PREV, f'v2_{k}_{name}_{f:03d}.png'); bpy.ops.render.render(write_still=True)
    print('PREVIEWS', PREV)
