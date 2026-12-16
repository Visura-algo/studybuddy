"""ArrowStudy premium dragon — procedural Blender 5.0 production script.

Builds an original dragon in Blender: sculpt-displaced ellipsoids, tube
neck/tail/limbs/horns, custom wing membranes, baked procedural scale
textures (generated as Blender images), a full armature with weight
painting, and five animation clips (Idle/Attention/Happy/Resting/Excited).
Exports a GLB for the web and saves the editable .blend.

Run: blender --background --factory-startup --python build_dragon.py
Optional env: DRAGON_RENDER=1 renders front/side/top QC stills to %TEMP%.
"""
import bpy, math, os, random, sys
from mathutils import Vector

random.seed(42)
HERE = os.path.dirname(os.path.abspath(__file__))
WEB_GLB = os.path.join(HERE, "..", "arrowstudy-dragon.glb")
SRC_GLB = os.path.join(HERE, "arrowstudy-dragon.glb")
BLEND_OUT = os.path.join(HERE, "arrowstudy-dragon.blend")
TEX_DIR = os.path.join(HERE, "textures")
os.makedirs(TEX_DIR, exist_ok=True)
RENDER_QC = os.environ.get("DRAGON_RENDER") == "1"

# ---------------------------------------------------------------- scene reset
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 32
scene.render.resolution_x = 640
scene.render.resolution_y = 512
scene.frame_start, scene.frame_end = 0, 240
scene.render.fps = 30

# ---------------------------------------------------------------- textures
def _hash2(a, b):
    n = math.sin(a * 127.1 + b * 311.7) * 43758.5453
    return n - math.floor(n)

def make_image(name, w, h, fn, srgb=True):
    img = bpy.data.images.get(name)
    if img: bpy.data.images.remove(img)
    img = bpy.data.images.new(name, w, h, alpha=False)
    px = [0.0] * (w * h * 4)
    for y in range(h):
        row = y * w * 4
        for x in range(w):
            r, g, b = fn(x, y, w, h)
            i = row + x * 4
            px[i], px[i+1], px[i+2], px[i+3] = r, g, b, 1.0
    # NOTE: set colorspace BEFORE writing pixels — changing it afterwards
    # resets a generated Image datablock to black in Blender 5.
    img.colorspace_settings.name = 'sRGB' if srgb else 'Non-Color'
    img.pixels.foreach_set(px)
    img.update()
    img.filepath_raw = os.path.join(TEX_DIR, name + ".png")
    img.save()
    return img

def scale_height(x, y, w, h):
    """Overlapping scale rows: returns 0..1 height."""
    sw, sh = 30, 26
    row = y // sh
    off = (sw // 2) if row % 2 else 0
    lx = ((x + off) % sw) / sw - 0.5
    ly = ((y % sh) / sh) - 0.5
    d = math.sqrt(lx*lx*1.4 + ly*ly)
    dome = max(0.0, 1.0 - d * 2.0)
    edge = 0.55 + 0.45 * dome
    var = 0.85 + 0.3 * _hash2(x // sw + (row % 2), row)
    return max(0.0, min(1.0, dome * edge * var))

def scale_albedo(x, y, w, h):
    ht = scale_height(x, y, w, h)
    base = (0.17, 0.20, 0.27)      # obsidian charcoal
    hi = (0.32, 0.38, 0.50)        # blue-grey scale face
    groove = (0.06, 0.07, 0.10)
    t = ht ** 1.4
    r = groove[0]*(1-t) + base[0]*t + (hi[0]-base[0]) * max(0.0, t-0.55) * 1.6
    g = groove[1]*(1-t) + base[1]*t + (hi[1]-base[1]) * max(0.0, t-0.55) * 1.6
    b = groove[2]*(1-t) + base[2]*t + (hi[2]-base[2]) * max(0.0, t-0.55) * 1.6
    # subtle electric-blue mineral flecks
    if _hash2(x // 7, y // 7) > 0.997:
        r, g, b = 0.10, 0.35, 0.70
    return (min(r,1), min(g,1), min(b,1))

def scale_rough(x, y, w, h):
    ht = scale_height(x, y, w, h)
    v = 0.62 - 0.28 * ht          # grooves rougher, scale faces smoother
    return (v, v, v)

def scale_normal(x, y, w, h):
    e = 2.0
    hx1 = scale_height((x-e) % w, y, w, h); hx0 = scale_height((x+e) % w, y, w, h)
    hy1 = scale_height(x, (y-e) % h, w, h); hy0 = scale_height(x, (y+e) % h, w, h)
    nx, ny, nz = (hx0-hx1)*1.6, (hy0-hy1)*1.6, 1.0
    l = math.sqrt(nx*nx+ny*ny+nz*nz)
    return (nx/l*0.5+0.5, ny/l*0.5+0.5, nz/l*0.5+0.5)

def belly_albedo(x, y, w, h):
    band = (y % 64) / 64.0
    plate = 0.82 + 0.18 * math.sin(band * math.pi)
    seam = 0.55 if band < 0.08 else 1.0
    v = plate * seam
    return (0.30*v, 0.34*v, 0.42*v)

wing_tex = make_image("dragon_scales_albedo", 1024, 1024, scale_albedo)
make_image("dragon_scales_roughness", 1024, 1024, scale_rough, srgb=False)
make_image("dragon_scales_normal", 1024, 1024, scale_normal, srgb=False)
belly_img = make_image("dragon_belly_albedo", 512, 512, belly_albedo)
print("[dragon] textures written to", TEX_DIR)

# ---------------------------------------------------------------- materials
def principled(name, color, rough=0.6, metal=0.0, albedo=None, rough_img=None,
               normal_img=None, alpha=1.0, emission=None, emission_strength=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    bsdf.inputs["Alpha"].default_value = alpha
    if emission:
        for key in ("Emission Color", "Emission"):
            if key in bsdf.inputs:
                bsdf.inputs[key].default_value = (*emission, 1.0); break
        if "Emission Strength" in bsdf.inputs:
            bsdf.inputs["Emission Strength"].default_value = emission_strength
    nt = m.node_tree
    def tex_node(img):
        n = nt.nodes.new("ShaderNodeTexImage"); n.image = img; return n
    if albedo:
        mix = nt.nodes.new("ShaderNodeMixRGB"); mix.blend_type = 'MULTIPLY'; mix.inputs["Fac"].default_value = 1.0
        mix.inputs[2].default_value = (*color, 1.0) if color != (1, 1, 1) else (1, 1, 1, 1)
        nt.links.new(tex_node(albedo).outputs["Color"], mix.inputs[1])
        nt.links.new(mix.outputs["Color"], bsdf.inputs["Base Color"])
    if rough_img:
        nt.links.new(tex_node(rough_img).outputs["Color"], bsdf.inputs["Roughness"])
    if normal_img:
        nrm = nt.nodes.new("ShaderNodeNormalMap"); nrm.inputs["Strength"].default_value = 0.55
        nt.links.new(tex_node(normal_img).outputs["Color"], nrm.inputs["Color"])
        nt.links.new(nrm.outputs["Normal"], bsdf.inputs["Normal"])
    if alpha < 1.0:
        m.surface_render_method = 'DITHERED' if hasattr(m, "surface_render_method") else m.surface_render_method
    m.use_backface_culling = False
    return m

MAT_SCALES = principled("DragonScales", (0.9, 0.92, 1.0), 0.6, 0.12,
                        albedo=wing_tex,
                        rough_img=bpy.data.images["dragon_scales_roughness"],
                        normal_img=bpy.data.images["dragon_scales_normal"])
MAT_SCALES_DARK = principled("DragonScalesDark", (0.52, 0.58, 0.68), 0.45, 0.28,
                             albedo=wing_tex, normal_img=bpy.data.images["dragon_scales_normal"])
MAT_BELLY = principled("DragonBelly", (0.52, 0.58, 0.66), 0.62, 0.05, albedo=belly_img)
MAT_WING = principled("DragonWing", (0.025, 0.06, 0.14), 0.55, 0.05, alpha=0.98)
MAT_HORN = principled("DragonHorn", (0.10, 0.09, 0.07), 0.55, 0.05)
MAT_CLAW = principled("DragonClaw", (0.035, 0.03, 0.028), 0.85, 0.0)
MAT_EYE = principled("DragonEye", (0.02, 0.02, 0.03), 0.22, 0.0)
MAT_IRIS = principled("DragonIris", (0.01, 0.09, 0.30), 0.25, 0.0,
                      emission=(0.01, 0.14, 0.45), emission_strength=0.55)
MAT_TEETH = principled("DragonTeeth", (0.55, 0.52, 0.45), 0.45, 0.0)
MAT_SPINE = principled("DragonSpine", (0.035, 0.075, 0.16), 0.50, 0.15,
                       emission=(0.005, 0.03, 0.10), emission_strength=0.12)
MAT_MOUTH = principled("DragonMouth", (0.07, 0.02, 0.03), 0.7, 0.0)

# ---------------------------------------------------------------- mesh helpers
def _finish(obj, mat, smooth=True):
    if mat: obj.data.materials.append(mat)
    if smooth:
        for p in obj.data.polygons: p.use_smooth = True
    return obj

def ellipsoid(name, loc, scale, mat, rot=(0,0,0), seg=24, rings=16, bump=0.0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=rings, radius=1.0, location=loc)
    o = bpy.context.active_object; o.name = name
    o.scale = scale; o.rotation_euler = rot
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bump:
        me = o.data
        for v in me.vertices:
            d = v.co.normalized()
            n = math.sin(d.x*22.0 + d.y*17.0) * math.sin(d.z*19.0 - d.y*13.0)
            n += 0.5 * math.sin(d.x*47.0 - d.z*31.0)
            v.co += d * (n * bump)
        me.update()
    return _finish(o, mat)

def cone(name, loc, radius, depth, mat, rot=(0,0,0), verts=14, flatten_x=1.0):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=radius, radius2=0.001,
                                    depth=depth, location=loc)
    o = bpy.context.active_object; o.name = name
    o.rotation_euler = rot
    if flatten_x != 1.0: o.scale.x = flatten_x
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return _finish(o, mat, smooth=False)

def tube(name, points, radii, mat, radial=14, smooth=True):
    pts = [Vector(p) for p in points]
    verts, faces, uvs_v = [], [], []
    for i, p in enumerate(pts):
        if i == 0: tan = (pts[1]-pts[0]).normalized()
        elif i == len(pts)-1: tan = (pts[-1]-pts[-2]).normalized()
        else: tan = (pts[i+1]-pts[i-1]).normalized()
        ref = Vector((0, 0, 1)) if abs(tan.z) < 0.9 else Vector((1, 0, 0))
        n1 = tan.cross(ref).normalized()
        n2 = tan.cross(n1).normalized()
        for j in range(radial):
            a = 2*math.pi*j/radial
            verts.append(tuple(p + (n1*math.cos(a) + n2*math.sin(a)) * radii[i]))
            uvs_v.append((j/radial, i*0.8))
    for i in range(len(pts)-1):
        for j in range(radial):
            a = i*radial+j; b = i*radial+(j+1) % radial
            c = (i+1)*radial+(j+1) % radial; d = (i+1)*radial+j
            faces.append((a, b, c, d))
    # end caps
    c0 = len(verts); verts.append(tuple(pts[0])); uvs_v.append((0.5, 0))
    c1 = len(verts); verts.append(tuple(pts[-1])); uvs_v.append((0.5, len(pts)*0.8))
    base = (len(pts)-1)*radial
    for j in range(radial):
        faces.append((c0, j, (j+1) % radial))
        faces.append((c1, base+(j+1) % radial, base+j))
    me = bpy.data.meshes.new(name+"Mesh")
    me.from_pydata(verts, [], faces); me.update()
    uv = me.uv_layers.new(name="UVMap")
    for loop in me.loops:
        uv.data[loop.index].uv = uvs_v[loop.vertex_index]
    o = bpy.data.objects.new(name, me)
    scene.collection.objects.link(o)
    return _finish(o, mat, smooth=smooth)

def mesh_obj(name, verts, faces, mat, uv_fn=None, smooth=True):
    me = bpy.data.meshes.new(name+"Mesh")
    me.from_pydata(verts, [], faces); me.update()
    if uv_fn:
        uv = me.uv_layers.new(name="UVMap")
        for loop in me.loops:
            uv.data[loop.index].uv = uv_fn(verts[loop.vertex_index])
    o = bpy.data.objects.new(name, me)
    scene.collection.objects.link(o)
    return _finish(o, mat, smooth=smooth)

# ---------------------------------------------------------------- body plan
parts = []   # (obj, weight_fn(world_co) -> {bone: w})

def reg(obj, fn):
    parts.append((obj, fn)); return obj

def w_const(bone):
    return lambda co: {bone: 1.0}

def w_body(co):
    y = co.y
    if y < -0.45: return {"hips": 1.0}
    if y < 0.05: t = (y+0.45)/0.5; return {"hips": 1-t, "spine": t}
    if y < 0.65: t = (y-0.05)/0.6; return {"spine": 1-t, "chest": t}
    return {"chest": 1.0}

def w_neck(co):
    t = max(0.0, min(1.0, (co.y - 0.55) / 0.9))
    return {"chest": 1-t*t, "neck": t*t} if t < 0.55 else {"neck": 1.0, "head": (t-0.55)/0.45*0.7}

body = reg(ellipsoid("Body", (0, -0.05, 1.08), (0.60, 1.02, 0.54), MAT_SCALES, seg=36, rings=26, bump=0.012), w_body)
chest_m = reg(ellipsoid("Chest", (0, 0.62, 1.22), (0.56, 0.60, 0.52), MAT_SCALES, seg=36, rings=26, bump=0.012), w_body)
hips_m = reg(ellipsoid("Hips", (0, -0.68, 1.05), (0.54, 0.62, 0.48), MAT_SCALES, seg=36, rings=26, bump=0.012), w_body)
belly = reg(ellipsoid("Belly", (0, 0.18, 0.80), (0.46, 0.92, 0.36), MAT_BELLY, seg=32, rings=22), w_body)

neck_pts = [(0,0.72,1.28),(0,1.02,1.52),(0,1.24,1.74),(0,1.44,1.88)]
neck = reg(tube("Neck", neck_pts, [0.40,0.34,0.28,0.25], MAT_SCALES, radial=18), w_neck)
# neck underside plates

# --- head ---
HEAD = (0, 1.62, 1.95)
reg(ellipsoid("Skull", HEAD, (0.34,0.42,0.33), MAT_SCALES, seg=36, rings=26, bump=0.008), w_const("head"))
reg(ellipsoid("Snout", (0,1.94,1.86), (0.24,0.31,0.21), MAT_SCALES_DARK, seg=32, rings=22, bump=0.006), w_const("head"))
reg(ellipsoid("BrowL", (-0.20,1.84,2.16), (0.13,0.14,0.06), MAT_SCALES_DARK, rot=(0,0, 0.35)), w_const("head"))
reg(ellipsoid("BrowR", ( 0.20,1.84,2.16), (0.13,0.14,0.06), MAT_SCALES_DARK, rot=(0,0,-0.35)), w_const("head"))
reg(ellipsoid("Jaw", (0,1.92,1.64), (0.19,0.34,0.13), MAT_SCALES_DARK, seg=28, rings=20), w_const("jaw"))
for s, sx in (("L", -1), ("R", 1)):
    reg(ellipsoid(f"Eye{s}", (sx*0.25,1.90,2.00), (0.082,0.082,0.095), MAT_EYE, seg=20, rings=14), w_const("head"))
    reg(ellipsoid(f"Iris{s}", (sx*0.315,1.94,2.01), (0.015,0.033,0.042), MAT_IRIS, seg=16, rings=12), w_const("head"))
    reg(ellipsoid(f"Nostril{s}", (sx*0.08,2.20,1.90), (0.026,0.034,0.020), MAT_EYE), w_const("head"))
    # main curved horn
    reg(tube(f"Horn{s}", [(sx*0.16,1.54,2.16),(sx*0.24,1.34,2.36),(sx*0.29,1.12,2.44)],
             [0.042,0.026,0.007], MAT_HORN, radial=12), w_const("head"))
    # cheek horn + ear fin
    reg(cone(f"CheekHorn{s}", (sx*0.34,1.46,1.90), 0.034, 0.19, MAT_HORN,
             rot=(math.radians(95), 0, math.radians(sx*-55))), w_const("head"))
    reg(ellipsoid(f"EarFin{s}", (sx*0.35,1.44,1.94), (0.030,0.13,0.17), MAT_SCALES_DARK,
                  rot=(0,0,math.radians(sx*-30)), seg=18, rings=12), w_const("head"))
    reg(cone(f"TempHorn{s}", (sx*0.13,1.66,2.22), 0.045, 0.20, MAT_HORN,
             rot=(math.radians(38), 0, math.radians(sx*-18))), w_const("head"))
# teeth
for i, x in enumerate((-0.12,-0.05,0.05,0.12)):
    reg(cone(f"ToothU{i}", (x, 2.14 - abs(x)*0.4, 1.72), 0.028, 0.10, MAT_TEETH,
             rot=(math.radians(180),0,0)), w_const("head"))
    reg(cone(f"ToothL{i}", (x*0.85, 2.16 - abs(x)*0.4, 1.72), 0.022, 0.08, MAT_TEETH), w_const("jaw"))
# crown spikes
for i, (yy, zz, hh) in enumerate([(1.78,2.24,0.20),(1.60,2.26,0.17),(1.40,2.20,0.14)]):
    reg(cone(f"CrownSpike{i}", (0, yy, zz), 0.05, hh, MAT_SPINE, rot=(math.radians(-28),0,0), flatten_x=0.4), w_const("head"))

# eyelids (bone-scaled blink covers)
for s, sx in (("L", -1), ("R", 1)):
    reg(ellipsoid(f"Eyelid{s}", (sx*0.27,1.92,2.011), (0.035,0.095,0.105), MAT_SCALES_DARK, seg=16, rings=12),
        w_const(f"eyeLid{s}"))

# --- dorsal spines + scale plates ---
spine_line = [(0,1.42,2.02),(0,1.18,1.98),(0,0.92,1.90),(0,0.62,1.82),(0,0.30,1.72),
              (0,-0.02,1.63),(0,-0.34,1.55),(0,-0.66,1.47),(0,-0.98,1.36)]
for i, p in enumerate(spine_line):
    hgt = 0.21 - i*0.015
    reg(cone(f"Spine{i}", (p[0], p[1], p[2]+hgt*0.32), 0.075, hgt, MAT_SPINE,
             rot=(math.radians(-32),0,0), flatten_x=0.35), w_body if i > 1 else w_neck)
# tail spines handled below with tail points

def body_z(x, y):
    q = 1 - (y/1.05)**2 - (x/0.60)**2
    return 1.08 + 0.54 * math.sqrt(max(0.0, q))

idx = 0
for yi in range(-2, 3):
    y = yi * 0.34
    for xo in (-0.34, 0.0, 0.34):
        if abs(y) > 0.7: continue
        z = body_z(xo, y)
        reg(ellipsoid(f"ScalePlate{idx}", (xo, y, z+0.01), (0.11,0.16,0.045), MAT_SCALES_DARK,
                      rot=(math.radians(-18),0,0), seg=14, rings=10), w_body)
        idx += 1

# --- legs ---
def leg(side_name, sx, front=True):
    if front:
        sh=(sx*0.42,0.55,0.95); el=(sx*0.56,0.55,0.52); wr=(sx*0.56,0.64,0.14); ft=(sx*0.56,0.78,0.09)
        r1, r2 = [0.17,0.12,0.09], [0.12,0.09,0.07]
        names = (f"legUpper{side_name}", f"legLower{side_name}", f"foot{side_name}")
        wb = ["chest"]*2
    else:
        sh=(sx*0.46,-0.68,0.98); el=(sx*0.64,-0.48,0.56); wr=(sx*0.60,-0.80,0.18); ft=(sx*0.60,-0.68,0.09)
        r1, r2 = [0.22,0.14,0.10], [0.13,0.10,0.08]
        names = (f"legUpper{side_name}", f"legLower{side_name}", f"foot{side_name}")
        wb = ["hips"]*2
    reg(tube(names[0], [sh, el], r1, MAT_SCALES, radial=14), w_const(names[0]))
    reg(tube(names[1], [el, wr], r2, MAT_SCALES, radial=14), w_const(names[1]))
    reg(ellipsoid(names[2], ft, (0.15,0.23,0.09), MAT_SCALES_DARK, seg=18, rings=12), w_const(names[2]))
    for t in (-1, 0, 1):
        tx = ft[0] + t*0.11; ty = ft[1] + 0.22
        reg(ellipsoid(f"Toe{side_name}{t+1}", (tx, ty, 0.075), (0.055,0.11,0.05), MAT_SCALES_DARK, seg=12, rings=10), w_const(names[2]))
        reg(cone(f"Claw{side_name}{t+1}", (tx, ty+0.11, 0.055), 0.026, 0.11, MAT_CLAW,
                 rot=(math.radians(102), 0, math.radians(t*-10))), w_const(names[2]))

leg("FL", -1, True); leg("FR", 1, True); leg("HL", -1, False); leg("HR", 1, False)

# --- wings ---
def wing(s, sx):
    sn = "L" if sx < 0 else "R"
    root=(sx*0.38, 0.42, 1.48); elbow=(sx*1.02, 0.18, 1.86); wrist=(sx*1.62, -0.05, 2.02)
    tips=[(sx*2.02,-0.52,1.84),(sx*1.84,-1.02,1.56),(sx*1.38,-1.34,1.30)]
    attach=[(sx*0.42,-0.55,1.32),(sx*0.40,-1.02,1.16)]
    reg(tube(f"WingRoot{s}", [root, elbow], [0.11,0.085], MAT_SCALES, radial=12), w_const(f"wingRoot{s}"))
    reg(tube(f"WingMid{s}", [elbow, wrist], [0.085,0.055], MAT_SCALES, radial=12), w_const(f"wingMid{s}"))
    for i, tp in enumerate(tips):
        reg(tube(f"WingFinger{s}{i}", [wrist, tp], [0.045,0.012], MAT_SCALES_DARK, radial=10), w_const(f"wingTip{s}"))
    # membrane: subdivided outline -> mid ring (sagging) -> centre
    def scallop(a, b):
        return tuple((a[i]+b[i])/2*0.72 + wrist[i]*0.28 for i in range(3))[:2] + (((a[2]+b[2])/2)*0.72 + wrist[2]*0.28 - 0.12,)
    outline_raw = [wrist, tips[0], scallop(tips[0], tips[1]), tips[1], scallop(tips[1], tips[2]),
                   tips[2], attach[1], attach[0], root]
    outline = []
    for i in range(len(outline_raw)):
        a = outline_raw[i]; b = outline_raw[(i+1) % len(outline_raw)]
        for k in range(3):
            f = k/3.0
            outline.append(tuple(a[j] + (b[j]-a[j])*f for j in range(3)))
    cx = sum(p[0] for p in outline_raw)/len(outline_raw); cy = sum(p[1] for p in outline_raw)/len(outline_raw)
    cz = sum(p[2] for p in outline_raw)/len(outline_raw) - 0.06
    mid = [tuple(p[j] + ((cx,cy,cz)[j]-p[j])*0.45 for j in range(3))[:2] + (p[2] + ((cz)-p[2])*0.45 - 0.07,) for p in outline]
    verts = [tuple(p) for p in outline] + [tuple(p) for p in mid] + [(cx, cy, cz)]
    n = len(outline); ci = len(verts)-1
    faces = []
    for i in range(n):
        j = (i+1) % n
        faces.append((i, j, n+j, n+i))
        faces.append((n+i, n+j, ci))
    def w_wing(co):
        t = max(0.0, min(1.0, (abs(co.x) - 0.35) / 1.3))
        if t < 0.5: u = t*2; return {f"wingRoot{s}": 1-u*0.7, f"wingMid{s}": u*0.7}
        u = (t-0.5)*2; return {f"wingMid{s}": 0.7*(1-u), f"wingTip{s}": 0.3+0.7*u}
    reg(mesh_obj(f"WingMembrane{s}", verts, faces, MAT_WING,
                 uv_fn=lambda c: ((c[0]*sx)+2.2)/4.4 if False else (abs(c[0])/2.2, (c[1]+1.4)/3.0)), w_wing)
    # claw at wrist
    reg(cone(f"WingClaw{s}", (wrist[0], wrist[1]-0.02, wrist[2]+0.08), 0.035, 0.16, MAT_CLAW,
             rot=(math.radians(70),0,math.radians(sx*-20))), w_const(f"wingMid{s}"))

wing("L", -1); wing("R", 1)

# --- tail ---
tail_pts = [(0,-0.92,1.12),(0,-1.55,0.80),(0.10,-2.10,0.48),(0.38,-2.62,0.30),
            (0.78,-2.98,0.25),(1.20,-3.12,0.24),(1.58,-3.14,0.24)]
tail_rad = [0.30,0.25,0.19,0.14,0.10,0.065,0.02]
def w_tail(co):
    seg = max(0, min(3, int((co.y * -1 - 0.9) / 0.55)))
    return {f"tail{seg+1}": 1.0}
tail = reg(tube("Tail", tail_pts, tail_rad, MAT_SCALES, radial=16), w_tail)
reg(ellipsoid("TailClub", (1.70,-3.14,0.24), (0.16,0.07,0.06), MAT_SPINE, rot=(0,0,math.radians(-70)), seg=14, rings=10), w_const("tail4"))
for i, p in enumerate(tail_pts[1:-1]):
    reg(cone(f"TailSpine{i}", (p[0], p[1], p[2]+tail_rad[i+1]+0.05), 0.055, 0.16-i*0.02, MAT_SPINE,
             rot=(math.radians(-40),0,0), flatten_x=0.35), w_tail)

print(f"[dragon] modelled parts: {len(parts)}")

# ---------------------------------------------------------------- rig
arm_data = bpy.data.armatures.new("DragonRig")
arm = bpy.data.objects.new("Armature", arm_data)
scene.collection.objects.link(arm)
bpy.context.view_layer.objects.active = arm
arm.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')

def bone(name, head, tail, parent=None):
    b = arm_data.edit_bones.new(name)
    b.head = head; b.tail = tail
    if parent: b.parent = arm_data.edit_bones[parent]
    b.use_connect = False
    return b

bone("hips", (0,-0.45,1.08), (0,0.10,1.12))
bone("spine", (0,0.10,1.12), (0,0.68,1.22), "hips")
bone("chest", (0,0.68,1.22), (0,1.08,1.48), "spine")
bone("neck", (0,1.08,1.48), (0,1.38,1.80), "chest")
bone("head", (0,1.38,1.80), (0,1.70,1.95), "neck")
bone("jaw", (0,1.66,1.68), (0,2.05,1.62), "head")
bone("tail1", (0,-0.45,1.08), (0,-1.15,0.95), "hips")
bone("tail2", (0,-1.15,0.95), (0.05,-1.85,0.62), "tail1")
bone("tail3", (0.05,-1.85,0.62), (0.55,-2.70,0.30), "tail2")
bone("tail4", (0.55,-2.70,0.30), (1.45,-3.12,0.24), "tail3")
for s, sx in (("L", -1), ("R", 1)):
    bone(f"eyeLid{s}", (sx*0.25,1.90,2.00), (sx*0.27,1.90,2.14), "head")
    bone(f"wingRoot{s}", (sx*0.38,0.42,1.48), (sx*1.02,0.18,1.86), "chest")
    bone(f"wingMid{s}", (sx*1.02,0.18,1.86), (sx*1.62,-0.05,2.02), f"wingRoot{s}")
    bone(f"wingTip{s}", (sx*1.62,-0.05,2.02), (sx*2.02,-0.52,1.84), f"wingMid{s}")
leg_bones = {
 "FL": ((-0.42,0.55,0.95),(-0.56,0.55,0.52),(-0.56,0.64,0.14),(-0.56,0.84,0.09), "chest"),
 "FR": (( 0.42,0.55,0.95),( 0.56,0.55,0.52),( 0.56,0.64,0.14),( 0.56,0.84,0.09), "chest"),
 "HL": ((-0.46,-0.68,0.98),(-0.64,-0.48,0.56),(-0.60,-0.80,0.18),(-0.60,-0.60,0.09), "hips"),
 "HR": (( 0.46,-0.68,0.98),( 0.64,-0.48,0.56),( 0.60,-0.80,0.18),( 0.60,-0.60,0.09), "hips"),
}
for nm, (a, b, c, d, par) in leg_bones.items():
    bone(f"legUpper{nm}", a, b, par); bone(f"legLower{nm}", b, c, f"legUpper{nm}"); bone(f"foot{nm}", c, d, f"legLower{nm}")

bpy.ops.object.mode_set(mode='OBJECT')

# weights: world coords == local (objects at origin except location-based ellipsoids
# whose locations ARE their centres; convert vertex to world via matrix_world)
bpy.context.view_layer.update()
for obj, wfn in parts:
    me = obj.data
    needed = {}
    for v in me.vertices:
        wco = obj.matrix_world @ v.co
        w = wfn(wco)
        for bn, wt in w.items(): needed.setdefault(bn, []).append((v.index, wt))
    for bn, lst in needed.items():
        if bn not in obj.vertex_groups:
            obj.vertex_groups.new(name=bn)
        g = obj.vertex_groups[bn]
        for vi, wt in lst: g.add([vi], max(0.001, wt), 'REPLACE')
    mod = obj.modifiers.new("Armature", 'ARMATURE'); mod.object = arm
    obj.parent = arm

# ---------------------------------------------------------------- animations
arm.animation_data_create()
POSE = arm.pose.bones
def all_rest():
    for pb in POSE:
        pb.rotation_mode = 'XYZ'
        pb.rotation_euler = (0,0,0); pb.location = (0,0,0); pb.scale = (1,1,1)

def key(bn, frame, rot=None, loc=None, scl=None):
    pb = POSE[bn]
    if rot is not None:
        pb.rotation_euler = rot; pb.keyframe_insert("rotation_euler", frame=frame)
    if loc is not None:
        pb.location = loc; pb.keyframe_insert("location", frame=frame)
    if scl is not None:
        pb.scale = scl; pb.keyframe_insert("scale", frame=frame)

def blink(frame):
    for s in ("L", "R"):
        key(f"eyeLid{s}", frame, scl=(0.001,0.001,0.001))
        key(f"eyeLid{s}", frame+3, scl=(1,1,1))
        key(f"eyeLid{s}", frame+6, scl=(0.001,0.001,0.001))

def make_clip(name, end, fn):
    act = bpy.data.actions.new(name)
    if not arm.animation_data:
        arm.animation_data_create()
    arm.animation_data.action = act
    scene.frame_set(0); all_rest(); fn(); scene.frame_set(0)
    print(f"[dragon] clip {name}: frames 0..{end}")

D = math.radians
def clip_idle():
    for f in (0, 30, 60, 90, 120):
        ph = math.sin(f/120*2*math.pi)
        key("chest", f, rot=(D(1.6)*ph, 0, 0), scl=(1+0.018*ph, 1, 1+0.022*ph))
        key("neck", f, rot=(D(-1.2)*ph, D(2.2)*math.sin(f/120*2*math.pi+0.6), 0))
        key("head", f, rot=(D(1.0)*ph, D(3.0)*math.sin(f/120*2*math.pi+1.1), D(1.2)*math.sin(f/120*2*math.pi+0.3)))
        key("jaw", f, rot=(D(0.8), 0, 0))
    for bname, amp in (("tail1",3),("tail2",4),("tail3",5),("tail4",6)):
        for f in (0, 40, 80, 120):
            key(bname, f, rot=(0, 0, D(amp)*math.sin(f/120*2*math.pi - abs(hash(bname))%3)))
    for s, sgn in (("L",1),("R",-1)):
        for f in (0, 60, 120):
            key(f"wingRoot{s}", f, rot=(0, 0, D(sgn*2.0)*math.sin(f/120*2*math.pi)))
            key(f"wingMid{s}", f, rot=(0, 0, D(sgn*1.5)*math.sin(f/120*2*math.pi+0.5)))
    for s in ("L","R"):
        key(f"eyeLid{s}", 0, scl=(0.001,0.001,0.001)); key(f"eyeLid{s}", 120, scl=(0.001,0.001,0.001))
    blink(52); blink(100 - 6)

def clip_attention():
    seq = [(0, 0,0,0, 0), (20, -8, -14, 0, 0), (45, -6, -18, -4, 0), (70, -8, -10, 0, 0), (90, 0,0,0,0)]
    for f, rx, ry, wrot, jawr in seq:
        key("neck", f, rot=(D(rx*0.6), D(ry*0.6), 0))
        key("head", f, rot=(D(rx), D(ry), D(2*math.sin(f))))
        key("wingRootL", f, rot=(0,0,D(wrot+4*math.sin(f/90*6.28))))
        key("wingRootR", f, rot=(0,0,D(-wrot-4*math.sin(f/90*6.28))))
        key("jaw", f, rot=(D(4 + jawr),0,0))
    for bname, amp in (("tail2",5),("tail3",7),("tail4",9)):
        for f in (0, 30, 60, 90):
            key(bname, f, rot=(0,0,D(amp)*math.sin(f/90*6.28)))
    blink(30)

def clip_happy():
    for f in (0, 20, 40, 60, 80, 100, 120):
        ph = math.sin(f/120*4*math.pi)
        key("head", f, rot=(D(-3+4*ph), D(5)*math.sin(f/120*4*math.pi+0.7), D(4)*ph))
        key("neck", f, rot=(D(-2+2.5*ph), 0, 0))
        key("jaw", f, rot=(D(9+3*ph), 0, 0))
        key("wingRootL", f, rot=(0,0,D(10+8*ph))); key("wingRootR", f, rot=(0,0,D(-10-8*ph)))
        key("wingMidL", f, rot=(0,0,D(6+5*ph))); key("wingMidR", f, rot=(0,0,D(-6-5*ph)))
        key("hips", f, loc=(0, 0, 0.03*abs(ph)))
    for bname, amp in (("tail1",6),("tail2",8),("tail3",10),("tail4",12)):
        for f in (0, 30, 60, 90, 120):
            key(bname, f, rot=(0,0,D(amp)*math.sin(f/120*4*math.pi)))
    blink(66)

def clip_resting():
    for f in (0, 37, 75, 112, 150):
        ph = math.sin(f/150*2*math.pi)
        key("hips", f, loc=(0,0,-0.10))
        key("spine", f, rot=(D(4),0,0)); key("chest", f, rot=(D(3),0,0), scl=(1+0.015*ph,1,1+0.02*ph))
        key("neck", f, rot=(D(10),0,0)); key("head", f, rot=(D(12+1.5*ph), D(3)*math.sin(f/150*6.28), 0))
        key("jaw", f, rot=(D(3),0,0))
        key("wingRootL", f, rot=(D(6),0,D(-14))); key("wingRootR", f, rot=(D(6),0,D(14)))
        key("wingMidL", f, rot=(0,0,D(10))); key("wingMidR", f, rot=(0,0,D(-10)))
    for bname in ("tail2","tail3","tail4"):
        for f in (0, 75, 150): key(bname, f, rot=(0,0,0))
    blink(90)

def clip_excited():
    for f in range(0, 91, 15):
        ph = math.sin(f/90*6*math.pi)
        key("head", f, rot=(D(-6+3*ph), D(6)*ph, 0))
        key("neck", f, rot=(D(-4+2*ph),0,0))
        key("jaw", f, rot=(D(13+4*ph),0,0))
        key("wingRootL", f, rot=(0,0,D(18+16*ph))); key("wingRootR", f, rot=(0,0,D(-18-16*ph)))
        key("wingMidL", f, rot=(0,0,D(12+10*ph))); key("wingMidR", f, rot=(0,0,D(-12-10*ph)))
        key("wingTipL", f, rot=(0,0,D(8+7*ph))); key("wingTipR", f, rot=(0,0,D(-8-7*ph)))
        key("hips", f, loc=(0,0,0.05+0.04*abs(ph)))
        key("chest", f, rot=(D(-3),0,0))
    for bname, amp in (("tail1",7),("tail2",10),("tail3",13),("tail4",16)):
        for f in (0, 22, 45, 67, 90):
            key(bname, f, rot=(0,0,D(amp)*math.sin(f/90*6*math.pi+1.2)))
    blink(40)

make_clip("Idle", 120, clip_idle)
make_clip("Attention", 90, clip_attention)
make_clip("Happy", 120, clip_happy)
make_clip("Resting", 150, clip_resting)
make_clip("Excited", 90, clip_excited)
scene.frame_set(0)

# ---------------------------------------------------------------- camera/lights (Blend source + QC)
def add_light(name, loc, energy, color, size=4.0):
    ld = bpy.data.lights.new(name, 'AREA'); ld.energy = energy; ld.color = color; ld.shape = 'DISK'; ld.size = size
    o = bpy.data.objects.new(name, ld); o.location = loc
    scene.collection.objects.link(o)
    direction = Vector((0, 0.2, 1.2)) - Vector(loc)
    o.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    return o
add_light("KeyLight", (3.5, 3.5, 4.5), 1600, (1.0, 0.95, 0.88))
add_light("RimLight", (-4.0, -3.5, 3.0), 1200, (0.45, 0.75, 1.0))
add_light("FillLight", (-2.5, 3.0, 1.2), 600, (0.7, 0.85, 1.0))
cam_data = bpy.data.cameras.new("DragonCam"); cam_data.lens = 55
cam = bpy.data.objects.new("DragonCam", cam_data)
scene.collection.objects.link(cam); scene.camera = cam

# world backdrop
world = bpy.data.worlds.new("DragonWorld"); scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bg.inputs[0].default_value = (0.03, 0.06, 0.12, 1.0); bg.inputs[1].default_value = 1.1

if RENDER_QC:
    arm.animation_data.action = bpy.data.actions["Idle"]
    views = {"front": ((4.0, 5.4, 2.6), (0, 0.1, 1.2)), "side": ((6.0, -0.3, 2.0), (0, -0.4, 1.1)),
             "top": ((0.6, 0.4, 7.5), (0, -0.4, 0.8)), "head": ((1.9, 3.8, 2.7), (0, 1.6, 1.9))}
    outdir = os.path.join(os.environ.get("TEMP", "."), "dragon_qc"); os.makedirs(outdir, exist_ok=True)
    for nm, (loc, look) in views.items():
        cam.location = loc
        d = Vector(look) - Vector(loc)
        cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
        scene.frame_set(30 if nm != "head" else 10)
        scene.render.filepath = os.path.join(outdir, f"dragon_{nm}.png")
        bpy.ops.render.render(write_still=True)
        print("[dragon] rendered", nm)

# ---------------------------------------------------------------- save + export
bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT)
print("[dragon] saved", BLEND_OUT)

props = bpy.context.scene
try:
    bpy.ops.export_scene.gltf(
        filepath=WEB_GLB, export_format='GLB', export_yup=True,
        export_apply=False, export_skins=True, export_animations=True,
        export_animation_mode='ACTIONS', export_force_sampling=True,
        export_frame_range=False,
    )
    print("[dragon] exported", WEB_GLB)
except Exception as e:
    print("[dragon] export fallback (minimal args):", e)
    bpy.ops.export_scene.gltf(filepath=WEB_GLB, export_format='GLB')
    print("[dragon] exported minimal", WEB_GLB)
import shutil
shutil.copyfile(WEB_GLB, SRC_GLB)
me_total = 0; obj_count = 0
for o in bpy.data.objects:
    if o.type == 'MESH':
        obj_count += 1
        me_total += len(o.data.polygons)
print(f"[dragon] DONE meshes={obj_count} polys={me_total}")
