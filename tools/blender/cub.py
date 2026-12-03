# Coyote pup: rigs the Hunyuan 3D model with a quadruped armature placed from the mesh's own landmarks,
# weights via a voxel proxy, Sleep / Wake / Idle clips. Exports GLB (+ previews).
# blender -b --factory-startup -P tools/blender/cub.py -- <in.glb> <out.glb> [preview_dir]
import bpy, sys, math, os
from mathutils import Vector, Euler, Matrix

argv = sys.argv[sys.argv.index('--') + 1:]
SRC, OUT = argv[0], argv[1]
PREV = argv[2] if len(argv) > 2 else None
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; sc.render.fps = 30; coll = sc.collection
def select_only(*objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]

# ---------------- import, join, normalise: ground at 0, nose towards -Y, ear tips at 0.82 ----------------
bpy.ops.import_scene.gltf(filepath=SRC)
meshes = [o for o in sc.objects if o.type == 'MESH']
select_only(*meshes)
if len(meshes) > 1: bpy.ops.object.join()
body = bpy.context.active_object; body.name = 'CubBody'
bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
for o in [o for o in sc.objects if o.type != 'MESH']: bpy.data.objects.remove(o)
select_only(body); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

def verts(): return [v.co.copy() for v in body.data.vertices]
def centroid(pts): return sum(pts, Vector()) / len(pts)
V = verts()
mx = sum(v.x for v in V) / len(V); my = sum(v.y for v in V) / len(V)
sxx = sum((v.x - mx) ** 2 for v in V); syy = sum((v.y - my) ** 2 for v in V); sxy = sum((v.x - mx) * (v.y - my) for v in V)
ang = 0.5 * math.atan2(2 * sxy, sxx - syy)                 # long axis angle from +X
body.data.transform(Matrix.Rotation(math.pi / 2 - ang, 4, 'Z') @ Matrix.Translation((-mx, -my, 0)))
V = verts(); zlo, zhi = min(v.z for v in V), max(v.z for v in V)
top = [v for v in V if v.z > zhi - .15 * (zhi - zlo)]
if centroid(top).y > 0: body.data.transform(Matrix.Rotation(math.pi, 4, 'Z'))   # head end -> -Y
V = verts(); z0 = min(v.z for v in V); s = .82 / (max(v.z for v in V) - z0)
body.data.transform(Matrix.Scale(s, 4) @ Matrix.Translation((0, 0, -z0)))
V = verts(); H = max(v.z for v in V)

# ---------------- landmarks ----------------
low = [v for v in V if v.z < .06 * H]
cy = centroid(low).y
paw = {k: centroid([v for v in low if v.x * fx > 0 and (v.y - cy) * fy > 0]) for k, fx, fy in
       (('FL', 1, -1), ('FR', -1, -1), ('BL', 1, 1), ('BR', -1, 1))}
yF = (paw['FL'].y + paw['FR'].y) / 2; yB = (paw['BL'].y + paw['BR'].y) / 2
torso = [v for v in V if yF < v.y < yB and abs(v.x) < .05]
zt = max(v.z for v in torso); zb = min(v.z for v in torso if v.z > .15 * H)
zj = zb + .55 * (zt - zb)                                   # shoulder / hip joint height
hc = centroid([v for v in V if v.y < yF and v.z > zt]); nose = min(V, key=lambda v: v.y)
ears = {k: max([v for v in V if v.x * f > .01 and v.y < yF], key=lambda v: v.z) for k, f in (('L', 1), ('R', -1))}
tail_pts = [v for v in V if v.y > yB + .03 and v.z > zb * .8]
tip = max(tail_pts, key=lambda v: v.y)
def tail_at(t):
    y = yB + (tip.y - yB) * t; sl = [v for v in tail_pts if abs(v.y - y) < .02]
    return centroid(sl) if sl else tip
print('LANDMARKS H %.3f zj %.3f yF %.3f yB %.3f nose %s tip %s' % (H, zj, yF, yB, tuple(round(c, 3) for c in nose), tuple(round(c, 3) for c in tip)))

# ---------------- armature ----------------
arm_d = bpy.data.armatures.new('CubRig'); arm = bpy.data.objects.new('Cub', arm_d); coll.objects.link(arm)
select_only(arm); bpy.ops.object.mode_set(mode='EDIT')
def bone(n, h, t, parent=None, deform=True):
    b = arm_d.edit_bones.new(n); b.head = h; b.tail = t; b.use_deform = deform
    if parent: b.parent = arm_d.edit_bones[parent]
hip, chest = Vector((0, yB, zj)), Vector((0, yF, zj + .02))
neck_top = hc.lerp(chest, .35)
bone('root', (0, 0, 0), (0, 0, .08), deform=False)
bone('spine', hip, hip.lerp(chest, .5), 'root'); bone('chest', hip.lerp(chest, .5), chest, 'spine')
bone('neck', chest, neck_top, 'chest'); bone('head', neck_top, nose, 'neck')
t1, t2 = tail_at(.3), tail_at(.62)
bone('tail1', hip, t1, 'spine'); bone('tail2', t1, t2, 'tail1'); bone('tail3', t2, tip, 'tail2')
for sd in 'LR':
    e = ears[sd]; bone('ear' + sd, Vector((e.x * .7, e.y + .02, hc.z + .02)), e, 'head')
    for fb, par in (('F', 'chest'), ('B', 'spine')):
        p = paw[fb + sd]; sh = Vector((p.x * .9, p.y, zj)); kn = Vector((p.x, p.y + (.01 if fb == 'F' else -.03), zj * .5))
        bone(f'leg{fb}{sd}', sh, kn, par); bone(f'foot{fb}{sd}', kn, Vector((p.x, p.y, .02)), f'leg{fb}{sd}')
bpy.ops.object.mode_set(mode='OBJECT')

# ---------------- weights: inverse distance to bone segments, legs / ears kept to their own side ----------------
# ponytail: closed-form skinning instead of heat (heat fails on this scan-like mesh); fine for a toy-sized cub
from mathutils.geometry import intersect_point_line
segs = {b.name: (b.head_local.copy(), b.tail_local.copy()) for b in arm_d.bones if b.use_deform}
groups = {n: body.vertex_groups.new(name=n) for n in segs}
def seg_dist(p, a, b):
    q, t = intersect_point_line(p, a, b); t = min(1, max(0, t)); return (p - a.lerp(b, t)).length
for v in body.data.vertices:
    p = v.co; ws = {}
    for n, (a, b) in segs.items():
        if n.startswith(('leg', 'foot')):
            if (n[-1] == 'L') != (p.x > 0) or p.z > zj + .06: continue
            if (n[-2] == 'F') != (p.y < (yF + yB) / 2): continue
        if n.startswith('ear') and ((n[-1] == 'L') != (p.x > 0) or p.z < hc.z): continue
        if n.startswith('tail') and p.y < yB - .02: continue
        ws[n] = 1 / (seg_dist(p, a, b) + .004) ** 4
    top = sorted(ws.items(), key=lambda kv: -kv[1])[:3]; tot = sum(w for _, w in top)
    for n, w in top: groups[n].add([v.index], w / tot, 'REPLACE')
am = body.modifiers.new('arm', 'ARMATURE'); am.object = arm; body.parent = arm
print('GROUPS', len(body.vertex_groups), 'VERTS', len(body.data.vertices))

# ---------------- animation: rotations about world axes, converted per bone ----------------
pb = arm.pose.bones
for p in pb: p.rotation_mode = 'QUATERNION'
def to_local(p, rot, loc):
    rr = p.bone.matrix_local.to_quaternion(); ri = rr.inverted()
    return ri @ Euler([math.radians(a) for a in rot], 'XYZ').to_quaternion() @ rr, ri @ Vector(loc)
def clip(name, keys):
    act = bpy.data.actions.new(name); arm.animation_data_create(); arm.animation_data.action = act
    for f, pose in keys:
        for p in pb:
            st = dict(rot=(0, 0, 0), loc=(0, 0, 0)); st.update(pose.get(p.name, {}))
            q, l = to_local(p, st['rot'], st['loc']); p.rotation_quaternion = q; p.location = l
            for path in ('location', 'rotation_quaternion'): p.keyframe_insert(path, frame=f)
    tr = arm.animation_data.nla_tracks.new(); tr.name = name; tr.strips.new(name, 1, act); arm.animation_data.action = None
def mix(*ps):
    out = {}
    for p in ps:
        for n, val in p.items(): out.setdefault(n, {}).update(val)
    return out
SLEEP = {'root': dict(loc=(0, 0, -zj * .62)),
    'legFL': dict(rot=(-78, 0, 0)), 'legFR': dict(rot=(-78, 0, 0)), 'footFL': dict(rot=(10, 0, 0)), 'footFR': dict(rot=(10, 0, 0)),
    'legBL': dict(rot=(-58, 0, -10)), 'legBR': dict(rot=(-58, 0, 10)), 'footBL': dict(rot=(118, 0, 0)), 'footBR': dict(rot=(118, 0, 0)),
    'neck': dict(rot=(40, 0, -15)), 'head': dict(rot=(22, 0, -45)),
    'tail1': dict(rot=(-10, 0, 55)), 'tail2': dict(rot=(0, 0, 50)), 'tail3': dict(rot=(0, 0, 45)),
    'earL': dict(rot=(-25, 0, 0)), 'earR': dict(rot=(-25, 0, 0))}
breath = {'chest': dict(rot=(-2, 0, 0)), 'spine': dict(rot=(-1.5, 0, 0))}
clip('Sleep', [(1, SLEEP), (45, mix(SLEEP, breath)), (60, mix(SLEEP, breath, {'earL': dict(rot=(-8, 0, -12))})), (66, SLEEP), (90, SLEEP)])
up = mix(SLEEP, {'neck': dict(rot=(5, 0, 0)), 'head': dict(rot=(-5, 0, 10)), 'earL': dict(rot=(0, 0, 0)), 'earR': dict(rot=(0, 0, 0))})
yawn = mix(up, {'neck': dict(rot=(-5, 0, 0)), 'head': dict(rot=(-32, 0, 0)), 'earL': dict(rot=(-30, 0, -12)), 'earR': dict(rot=(-30, 0, 12))})
def shake(a): return {'head': dict(rot=(0, a, 0))}
def wag(a, lift=18): return {'tail1': dict(rot=(lift, 0, a)), 'tail2': dict(rot=(6, 0, a * .9)), 'tail3': dict(rot=(4, 0, a * .8))}
bow = {'root': dict(loc=(0, 0, -.06)), 'spine': dict(rot=(14, 0, 0)), 'legFL': dict(rot=(-52, 0, 0)), 'legFR': dict(rot=(-52, 0, 0)),
       'legBL': dict(rot=(-14, 0, 0)), 'legBR': dict(rot=(-14, 0, 0)), 'neck': dict(rot=(-22, 0, 0)), 'head': dict(rot=(-14, 0, 0)), **wag(0, 40)}
happy = {'head': dict(rot=(-4, 14, 0)), 'earL': dict(rot=(6, 0, 0)), 'earR': dict(rot=(6, 0, 0))}
hop = {'root': dict(loc=(0, 0, .12)), 'legFL': dict(rot=(-30, 0, 0)), 'legFR': dict(rot=(-30, 0, 0)), 'legBL': dict(rot=(30, 0, 0)), 'legBR': dict(rot=(30, 0, 0))}
clip('Wake', [
    (1, SLEEP), (10, mix(SLEEP, {'earL': dict(rot=(-5, 0, -12))})), (16, SLEEP), (30, up), (40, mix(up, shake(8))), (46, up),
    (56, yawn), (70, yawn), (80, up), (92, wag(0)), (106, bow), (118, bow), (128, {}), (134, mix(hop, wag(20))), (140, wag(-25)),
    (146, mix(happy, wag(28))), (152, mix(happy, wag(-28))), (160, mix(happy, wag(0)))])
clip('Idle', [(1, mix(happy, wag(0))), (8, mix(happy, wag(26))), (16, mix(happy, wag(-26))),
              (24, mix(happy, wag(22), {'chest': dict(rot=(-2, 0, 0))})), (32, mix(happy, wag(-22))),
              (42, mix(happy, wag(18), {'earR': dict(rot=(10, 0, 14))})), (50, mix(happy, wag(-18))), (60, mix(happy, wag(0)))])

select_only(arm, body)
kw = dict(filepath=OUT, export_format='GLB', export_animation_mode='NLA_TRACKS', use_selection=True)
try: bpy.ops.export_scene.gltf(**kw, export_image_format='JPEG', export_image_quality=85)
except TypeError: bpy.ops.export_scene.gltf(**kw)
print('EXPORTED', OUT)

if PREV:
    os.makedirs(PREV, exist_ok=True)
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (.05, .06, .09, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .8
    for n, loc, e, c in (('key', (2, -3, 3), 450, (1, .9, .8)), ('rim', (-2, 3, 2), 300, (.6, .7, 1))):
        ld = bpy.data.lights.new(n, 'AREA'); ld.energy = e; ld.color = c; ld.size = 2
        lo = bpy.data.objects.new(n, ld); lo.location = loc; coll.objects.link(lo)
        lo.rotation_euler = (Vector((0, 0, .3)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    cd = bpy.data.cameras.new('cam'); cd.lens = 50; cam = bpy.data.objects.new('cam', cd); coll.objects.link(cam); sc.camera = cam
    try: sc.render.engine = 'BLENDER_EEVEE'
    except TypeError: sc.render.engine = 'BLENDER_EEVEE_NEXT'
    sc.render.resolution_x = sc.render.resolution_y = 480
    for k, (name, f, cpos) in enumerate((('Sleep', 1, (1.3, -1.9, .75)), ('Wake', 60, (1.3, -1.9, .75)), ('Wake', 112, (1.3, -1.9, .75)),
                                          ('Idle', 16, (1.3, -1.9, .75)), ('Idle', 1, (2.2, 0, .5)), ('Idle', 1, (0, -2.3, .6)))):
        for tr in arm.animation_data.nla_tracks: tr.mute = tr.name != name
        sc.frame_set(f)
        cam.location = cpos; cam.rotation_euler = (Vector((0, 0, .35)) - Vector(cpos)).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = os.path.join(PREV, f'h_{k}_{name}_{f:03d}.png'); bpy.ops.render.render(write_still=True)
    print('PREVIEWS', PREV)
