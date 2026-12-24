import bpy, math, os, sys
from mathutils import Euler, Vector

FPS = 30.0
def R(deg): return math.radians(deg)
def smooth(u): return u*u*(3-2*u)
def clamp01(v): return max(0.0, min(1.0, v))

arm = bpy.data.objects['Armature']
scene = bpy.context.scene
scene.frame_set(0)
bpy.context.view_layer.update()

# ---- capture base pose (Idle frame 0) ----
BASE_ROT = {}
BASE_LOC = {}
for pb in arm.pose.bones:
    BASE_ROT[pb.name] = tuple(pb.rotation_euler)
    BASE_LOC[pb.name] = tuple(pb.location)
BASE_HIPS_LOC = Vector(BASE_LOC['hips'])

# semantic channel -> bone euler offsets (degrees). Axes verified from rig:
# spine chain: pitch=X, roll=Y, yaw=Z. wings: flap=X (mirrored R). legs flex=X. jaw open = -X. lids: L +X / R -X.
def apply_pose(ch):
    def g(k, d=0.0): return ch.get(k, d)
    for pb in arm.pose.bones:
        e = list(BASE_ROT[pb.name])
        n = pb.name
        if n == 'hips':
            e[0] += R(g('hipsP')); e[1] += R(g('hipsR')); e[2] += R(g('hipsY'))
            pb.location = BASE_HIPS_LOC + Vector((g('locX'), g('locY'), g('locZ')))
        elif n == 'spine': e[0] += R(g('spineP'))
        elif n == 'chest': e[0] += R(g('chestP')); e[2] += R(g('chestY')); e[1] += R(g('chestR'))
        elif n == 'neck': e[0] += R(g('neckP')); e[2] += R(g('neckY'))
        elif n == 'head': e[0] += R(g('headP')); e[1] += R(g('headR')); e[2] += R(g('headY'))
        elif n == 'jaw': e[0] -= R(g('jaw'))
        elif n == 'eyeLidL': e[0] += R(g('lid'))
        elif n == 'eyeLidR': e[0] -= R(g('lid'))
        elif n in ('wingRootL','wingMidL','wingTipL'):
            seg = 'flap' if n == 'wingRootL' else ('flapMid' if n == 'wingMidL' else 'flapTip')
            e[0] += R(g(seg)); e[2] += R(g('sweep')); e[1] += R(g('wingTwist'))
        elif n in ('wingRootR','wingMidR','wingTipR'):
            # NB: right wing bone axes are already mirrored vs left, so the SAME
            # euler signs produce mirrored world motion (verified by preview).
            seg = 'flap' if n == 'wingRootR' else ('flapMid' if n == 'wingMidR' else 'flapTip')
            e[0] += R(g(seg)); e[2] += R(g('sweep')); e[1] += R(g('wingTwist'))
        elif n.startswith('legUpper'):
            e[0] += R(g('leg' + n[-2:]))
        elif n.startswith('legLower'):
            e[0] -= R(g('low' + n[-2:]))
        elif n.startswith('foot'):
            e[0] += R(g('leg' + n[-2:]) * 0.4)
        elif n.startswith('tail'):
            idx = n[-1]
            e[2] += R(g('tailYaw' + idx))
            e[0] += R(g('tailP') * (1.0 if idx == '1' else 0.55))
        pb.rotation_euler = Euler(e, 'XYZ')

def insert_frame(f):
    for pb in arm.pose.bones:
        pb.keyframe_insert('rotation_euler', frame=f)
    arm.pose.bones['hips'].keyframe_insert('location', frame=f)

def sample_action(keys, end_frame):
    """keys: list of (frame, channeldict). Returns interpolated dict at frame f (smoothstep)."""
    chans = set()
    for _, d in keys: chans.update(d.keys())
    def at(f):
        if f <= keys[0][0]: return dict(keys[0][1])
        if f >= keys[-1][0]: return dict(keys[-1][1])
        for i in range(len(keys)-1):
            f0, d0 = keys[i]; f1, d1 = keys[i+1]
            if f0 <= f <= f1:
                u = smooth((f-f0)/max(1,(f1-f0)))
                return {c: d0.get(c,0.0) + (d1.get(c,0.0)-d0.get(c,0.0))*u for c in chans}
        return {}
    return at

def build_action(name, keys, end_frame):
    act = bpy.data.actions.new(name)
    if not arm.animation_data: arm.animation_data_create()
    arm.animation_data.action = act
    try:
        if getattr(act, 'slots', None) and len(act.slots) and getattr(arm.animation_data, 'action_slot', None) is None:
            arm.animation_data.action_slot = act.slots[0]
    except Exception as e:
        print("slot warn", e)
    at = sample_action(keys, end_frame)
    frames = list(range(0, end_frame+1, 3))
    if frames[-1] != end_frame: frames.append(end_frame)
    for f in frames:
        apply_pose(at(f))
        insert_frame(f)
    # ensure endpoints are pure base for non-accumulative channels is handled by authored keys
    return act

def sin_keys(end_frame, fn, every=6):
    keys = []
    f = 0
    while f <= end_frame:
        keys.append((f, fn(f/FPS)))
        f += every
    if keys[-1][0] != end_frame: keys.append((end_frame, fn(end_frame/FPS)))
    return keys

def sstep01(x):
    x = clamp01(x); return x*x*(3-2*x)

# ---------------- DANCE (72f / 2.4s) ----------------
def dance_fn(t):
    ph = 2*math.pi*t/0.6
    sway = math.sin(2*math.pi*t/1.2)
    spin = 360*sstep01((t-0.9)/0.6) if t > 0.9 else 0.0
    bounce = 0.5-0.5*math.cos(ph)
    return {
        'hipsR': 10*sway, 'hipsY': spin + 8*sway, 'hipsP': -3+3*math.sin(ph+0.6),
        'locX': 0.07*sway, 'locZ': 0.05*bounce,
        'chestY': -0.55*10*sway, 'chestP': -5+4*math.sin(ph+0.9),
        'headR': -6*sway, 'headP': 7*math.sin(ph+0.7), 'headY': 6*math.sin(2*math.pi*t/1.2+0.4),
        'flap': 24+15*math.sin(ph), 'flapMid': 20+13*math.sin(ph-0.55), 'flapTip': 16+12*math.sin(ph-1.1),
        'legFL': -16*(max(0.0, math.sin(ph))**2), 'legFR': -16*(max(0.0, math.sin(ph+math.pi))**2),
        'legHL': -10*(max(0.0, math.sin(ph+math.pi))**2), 'legHR': -10*(max(0.0, math.sin(ph))**2),
        'tailYaw1': 18*math.sin(ph-0.3), 'tailYaw2': 22*math.sin(ph-0.8), 'tailYaw3': 20*math.sin(ph-1.3), 'tailYaw4': 16*math.sin(ph-1.8),
        'tailP': -6+4*math.sin(ph-0.5),
        'jaw': 13*(max(0.0, math.sin(ph+0.3))**5),
    }
# spin accumulates to 360 at end; add explicit final carry in sampler via keys (fn returns 360 after 1.5s)

# ---------------- STUDY (120f / 4s) ----------------
def study_fn(t):
    blink = 24*(max(0.0, math.sin(math.pi*t/1.0))**10)
    return {
        'locZ': -0.06, 'spineP': 4, 'chestP': 5, 'neckP': 9,
        'headP': 15+3*math.sin(2*math.pi*t/2.0), 'headY': 13*math.sin(2*math.pi*t/2.0), 'headR': 4,
        'lid': blink,
        'flap': -6, 'flapMid': -4, 'flapTip': -2,
        'tailYaw3': 5*math.sin(2*math.pi*t/0.8-0.4), 'tailYaw4': 11*math.sin(2*math.pi*t/0.8),
        'chestR': 2*math.sin(2*math.pi*t/4.0),
    }

# ---------------- AURA (120f / 4s) ----------------
def aura_keys():
    K = [
        (0,   {'locZ':-0.12,'hipsP':6,'headP':-16,'flap':-14,'flapMid':-10,'flapTip':-6,'tailP':6}),
        (20,  {'locZ':-0.12,'hipsP':6,'headP':-16,'flap':-18,'flapMid':-13,'flapTip':-8,'tailP':6,'chestP':-4}),
        (30,  {'locZ':-0.10,'hipsP':8,'headP':-10,'flap':-13,'flapMid':-9,'flapTip':-5,'tailP':2,'chestP':2}),
        (40,  {'locZ':0.12,'hipsP':14,'headP':14,'flap':54,'flapMid':40,'flapTip':28,'chestP':10,'jaw':8,'tailP':-10,'locY':0.1}),
        (58,  {'locZ':0.14,'hipsP':14,'hipsY':26,'headP':13,'headY':-7,'flap':46,'flapMid':35,'flapTip':24,'chestP':8,'jaw':4,'tailP':-10,'locY':0.1}),
        (76,  {'locZ':0.12,'hipsP':14,'hipsY':10,'headP':15,'headY':6,'flap':52,'flapMid':39,'flapTip':27,'chestP':9,'jaw':4,'tailP':-9,'locY':0.1}),
        (94,  {'locZ':0.13,'hipsP':14,'hipsY':-8,'headP':13,'headY':-5,'flap':47,'flapMid':36,'flapTip':25,'chestP':8,'tailP':-10,'locY':0.08}),
        (108, {'locZ':0.0,'hipsP':10,'hipsY':0,'headP':-4,'headY':0,'flap':10,'flapMid':6,'flapTip':3,'chestP':2,'tailP':0,'locY':0.03}),
        (120, {'locZ':-0.12,'hipsP':6,'headP':-16,'flap':-14,'flapMid':-10,'flapTip':-6,'tailP':6}),
    ]
    return K

# ---------------- JUMP (108f / 3.6s, two backflips + twist, hero hold) ----------------
def jump_keys():
    base_land = {'spineP':10,'chestP':6,'headP':-8,'tailP':10}
    K = [
        (0,   {}),
        (5,   {'locZ':-0.12,'spineP':10,'chestP':7,'headP':-8,'flap':-10,'flapMid':-8,'legFL':20,'legFR':20,'legHL':24,'legHR':24,'lowFL':22,'lowFR':22,'lowHL':26,'lowHR':26}),
        (10,  {'locZ':0.30,'hipsP':-24,'flap':42,'flapMid':30,'flapTip':20,'legFL':30,'legFR':30,'legHL':28,'legHR':28,'lowFL':26,'lowFR':26,'lowHL':28,'lowHR':28,'headP':6}),
        (16,  {'locZ':0.92,'hipsP':-150,'flap':-14,'flapMid':-10,'flapTip':-6,'legFL':38,'legFR':34,'legHL':36,'legHR':32,'lowFL':34,'lowFR':30,'lowHL':32,'lowHR':28,'headP':-6,'tailP':-14}),
        (22,  {'locZ':0.55,'hipsP':-285,'flap':-10,'flapMid':-8,'legFL':30,'legFR':34,'legHL':30,'legHR':34,'lowFL':28,'lowFR':32,'lowHL':28,'lowHR':30,'headP':-4}),
        (28,  {'locZ':0.04,'hipsP':-360,'flap':46,'flapMid':34,'flapTip':22,'legFL':18,'legFR':18,'legHL':20,'legHR':20,'lowFL':16,'lowFR':16,'lowHL':18,'lowHR':18,'tailP':12}),
        (34,  {'locZ':-0.08,'hipsP':-360,'spineP':10,'chestP':6,'headP':-8,'flap':30,'flapMid':22,'legFL':14,'legFR':14,'legHL':16,'legHR':16,'lowFL':12,'lowFR':12,'lowHL':14,'lowHR':14,'tailP':10}),
        (42,  {'locZ':0.0,'hipsP':-360,'flap':20,'flapMid':15,'flapTip':12,'tailP':2}),
        (47,  {'locZ':-0.12,'hipsP':-372,'spineP':10,'chestP':7,'headP':-8,'flap':-10,'flapMid':-8,'legFL':20,'legFR':20,'legHL':24,'legHR':24,'lowFL':22,'lowFR':22,'lowHL':26,'lowHR':26,'hipsY':0}),
        (54,  {'locZ':0.45,'hipsP':-430,'hipsY':90,'flap':40,'flapMid':28,'legFL':32,'legFR':30,'legHL':30,'legHR':28,'lowFL':28,'lowFR':26,'lowHL':28,'lowHR':26,'headP':4}),
        (62,  {'locZ':0.80,'hipsP':-585,'hipsY':205,'flap':-12,'flapMid':-9,'legFL':36,'legFR':36,'legHL':34,'legHR':34,'lowFL':32,'lowFR':32,'lowHL':30,'lowHR':30,'headP':-6,'tailP':-12}),
        (70,  {'locZ':0.35,'hipsP':-700,'hipsY':320,'flap':6,'flapMid':2,'legFL':24,'legFR':24,'legHL':24,'legHR':24,'headP':-2}),
        (76,  {'locZ':0.02,'hipsP':-720,'hipsY':360,'flap':44,'flapMid':32,'flapTip':20,'legFL':16,'legFR':16,'legHL':18,'legHR':18,'tailP':12}),
        (84,  {'locZ':0.10,'hipsP':-706,'hipsY':360,'chestP':-14,'headP':12,'flap':42,'flapMid':30,'flapTip':20,'jaw':17,'tailP':-12,'legFL':10,'legFR':10,'legHL':8,'legHR':8}),
        (98,  {'locZ':0.06,'hipsP':-712,'hipsY':360,'chestP':-10,'headP':8,'flap':34,'flapMid':25,'jaw':8,'tailP':-8,'legFL':6,'legFR':6,'legHL':5,'legHR':5}),
        (108, {'hipsP':-720,'hipsY':360}),
    ]
    return K

# ---------------- FLY (90f / 3s) ----------------
def fly_keys():
    return [
        (0,  {'locZ':-0.08,'legFL':20,'legFR':14,'legHL':22,'legHR':16,'lowFL':20,'lowFR':16,'lowHL':22,'lowHR':18,'headP':4}),
        (7,  {'locZ':-0.04,'hipsP':6,'legFL':52,'legFR':8,'legHL':46,'legHR':12,'lowFL':30,'lowHL':28,'flap':8,'headP':6}),
        (12, {'locZ':0.02,'hipsP':8,'legFL':8,'legFR':52,'legHL':12,'legHR':46,'lowFR':30,'lowHR':28,'flap':22,'headP':6}),
        (17, {'locZ':0.18,'hipsP':-4,'legFL':40,'legFR':14,'legHL':36,'legHR':16,'flap':38,'flapMid':28,'headP':-2}),
        (22, {'locZ':0.55,'hipsP':-14,'legFL':-14,'legFR':-14,'legHL':-16,'legHR':-16,'lowFL':-8,'lowFR':-8,'lowHL':-8,'lowHR':-8,'flap':46,'flapMid':34,'flapTip':24,'headP':-10,'tailP':-10}),
        (28, {'locZ':0.82,'hipsP':-10,'legFL':-16,'legFR':-16,'legHL':-18,'legHR':-18,'flap':-12,'flapMid':-9,'flapTip':-6,'headP':-10,'tailP':-12}),
        (34, {'locZ':1.28,'hipsP':-8,'flap':44,'flapMid':32,'flapTip':22,'headP':-8,'tailP':-10}),
        (40, {'locZ':1.38,'hipsP':-6,'flap':-10,'flapMid':-8,'headP':-8,'tailP':-10}),
        (48, {'locZ':1.28,'hipsP':-6,'flap':30,'flapMid':22,'flapTip':14,'headP':-8,'tailP':-8}),
        (60, {'locZ':1.38,'hipsP':-6,'flap':24,'flapMid':18,'flapTip':12,'headP':-8,'tailP':-9,'headY':5}),
        (72, {'locZ':1.24,'hipsP':-6,'flap':29,'flapMid':21,'flapTip':13,'headP':-8,'tailP':-8,'headY':-5}),
        (82, {'locZ':0.55,'hipsP':-2,'flap':36,'flapMid':26,'legFL':6,'legFR':6,'legHL':6,'legHR':6,'headP':-4,'tailP':-4}),
        (90, {'locZ':-0.08,'legFL':20,'legFR':14,'legHL':22,'legHR':16,'lowFL':20,'lowFR':16,'lowHL':22,'lowHR':18,'headP':4}),
    ]

# ---------------- SPARKLES (84f / 2.8s) ----------------
def sparkles_keys():
    return [
        (0,  {}),
        (8,  {'locZ':-0.06,'hipsP':14,'chestP':-8,'headP':-20,'flap':-8,'flapMid':-6,'tailP':8}),
        (16, {'locZ':0.0,'hipsP':4,'chestP':6,'headP':8,'legFL':52,'legFR':42,'lowFL':18,'lowFR':14,'flap':30,'flapMid':22,'jaw':8}),
        (24, {'locZ':0.06,'hipsP':2,'chestP':8,'headP':10,'headY':16,'legFL':38,'legFR':58,'lowFL':12,'lowFR':22,'flap':36,'flapMid':26,'jaw':12,'tailYaw1':10}),
        (30, {'locZ':0.30,'hipsY':40,'headP':12,'headY':-10,'legFL':40,'legFR':40,'flap':50,'flapMid':38,'flapTip':26,'tailYaw1':20,'tailYaw2':24,'tailYaw3':20,'tailYaw4':14,'jaw':14}),
        (38, {'locZ':0.42,'hipsY':170,'headP':10,'flap':52,'flapMid':40,'flapTip':28,'tailYaw1':24,'tailYaw2':26,'tailYaw3':22,'tailYaw4':16,'jaw':12}),
        (46, {'locZ':0.30,'hipsY':310,'headP':8,'flap':48,'flapMid':36,'flapTip':24,'tailYaw1':20,'tailYaw2':22,'tailYaw3':18,'tailYaw4':12}),
        (54, {'locZ':0.04,'hipsY':360,'hipsP':10,'chestP':-10,'headP':-16,'flap':24,'flapMid':18,'legFL':16,'legFR':16,'tailP':8,'jaw':6}),
        (66, {'locZ':0.0,'hipsY':360,'chestP':4,'headP':10,'flap':34,'flapMid':25,'legFL':8,'legFR':8,'jaw':13,'tailYaw4':10}),
        (76, {'locZ':-0.02,'hipsY':360,'hipsP':6,'chestP':-4,'headP':-8,'flap':18,'flapMid':14,'jaw':4}),
        (84, {'hipsY':360}),
    ]

# ---------------- VICTORY (96f / 3.2s) ----------------
def victory_keys():
    return [
        (0,  {}),
        (6,  {'locZ':-0.09,'spineP':10,'chestP':6,'headP':-10,'flap':-12,'flapMid':-9,'legFL':22,'legFR':22,'legHL':24,'legHR':24,'tailP':8}),
        (14, {'locZ':0.28,'hipsP':38,'chestP':18,'headP':16,'jaw':19,'flap':44,'flapMid':32,'flapTip':22,'legFL':58,'legFR':52,'lowFL':14,'lowFR':12,'legHL':-14,'legHR':-14,'lowHL':-8,'lowHR':-8,'tailP':-14}),
        (20, {'locZ':0.30,'hipsP':36,'chestP':16,'headP':14,'jaw':16,'flap':-16,'flapMid':-12,'flapTip':-8,'legFL':54,'legFR':48,'tailP':16}),
        (26, {'locZ':0.32,'hipsP':38,'chestP':18,'headP':16,'jaw':18,'flap':40,'flapMid':30,'flapTip':20,'legFL':56,'legFR':50,'tailP':-12}),
        (33, {'locZ':0.02,'hipsP':10,'chestP':6,'headP':4,'jaw':6,'flap':22,'flapMid':16,'legFL':18,'legFR':18,'legHL':10,'legHR':10,'lowFL':10,'lowFR':10,'tailP':6}),
        (41, {'locZ':0.16,'hipsP':20,'chestP':12,'headP':12,'jaw':12,'flap':36,'legFL':64,'legFR':16,'lowFL':10,'tailP':-6}),
        (49, {'locZ':0.02,'hipsP':10,'chestP':8,'headP':8,'jaw':6,'flap':22,'legFL':16,'legFR':16,'tailP':2}),
        (57, {'locZ':0.16,'hipsP':20,'chestP':12,'headP':12,'jaw':12,'flap':36,'legFL':16,'legFR':64,'lowFR':10,'tailP':-6}),
        (65, {'locZ':0.02,'hipsP':10,'chestP':8,'headP':8,'jaw':6,'flap':22,'legFL':16,'legFR':16,'tailP':2}),
        (73, {'locZ':0.18,'hipsP':24,'chestP':14,'headP':13,'jaw':14,'flap':38,'legFL':62,'legFR':20,'tailP':-8}),
        (84, {'locZ':0.24,'hipsP':32,'chestP':16,'headP':14,'jaw':17,'flap':42,'flapMid':30,'legFL':54,'legFR':46,'tailP':-12}),
        (96, {}),
    ]

# ---------------- LEGENDARY (180f / 6s) ----------------
def legendary_keys():
    return [
        (0,   {}),
        (10,  {'locZ':-0.12,'spineP':12,'chestP':8,'headP':-14,'flap':-16,'flapMid':-12,'legFL':24,'legFR':24,'legHL':26,'legHR':26,'lowFL':24,'lowFR':24,'lowHL':26,'lowHR':26,'tailP':10}),
        (20,  {'locZ':0.55,'hipsP':22,'hipsY':0,'chestP':4,'headP':-6,'flap':48,'flapMid':36,'flapTip':24,'legFL':-12,'legFR':-12,'legHL':-14,'legHR':-14,'lowFL':-8,'lowFR':-8,'lowHL':-8,'lowHR':-8,'tailP':-10}),
        (32,  {'locZ':1.15,'hipsP':38,'hipsY':175,'chestP':10,'headP':10,'flap':42,'flapMid':32,'flapTip':22,'legFL':30,'legFR':26,'legHL':28,'legHR':24,'lowFL':26,'lowFR':22,'lowHL':24,'lowHR':20,'tailYaw1':18,'tailYaw2':20,'tailYaw3':16,'tailP':-6}),
        (44,  {'locZ':1.45,'hipsP':16,'hipsY':355,'chestP':14,'headP':18,'jaw':20,'flap':58,'flapMid':44,'flapTip':30,'legFL':22,'legFR':22,'legHL':20,'legHR':20,'tailP':-14}),
        (56,  {'locZ':1.20,'hipsP':10,'hipsY':540,'chestP':10,'headP':8,'flap':40,'flapMid':30,'legFL':26,'legFR':30,'tailYaw1':20,'tailYaw2':22,'tailYaw3':18,'tailYaw4':12,'jaw':10}),
        (68,  {'locZ':0.50,'locY':1.1,'hipsP':-26,'hipsY':720,'chestP':2,'headP':-14,'flap':16,'flapMid':10,'legFL':-16,'legFR':-16,'legHL':-18,'legHR':-18,'tailP':-16,'jaw':4}),
        (80,  {'locZ':0.22,'locY':1.7,'hipsP':18,'hipsY':720,'chestP':8,'headP':6,'flap':52,'flapMid':38,'flapTip':26,'legFL':44,'legFR':40,'lowFL':18,'lowFR':16,'legHL':10,'legHR':10,'tailP':-6}),
        (92,  {'locZ':-0.05,'locY':2.0,'hipsP':10,'hipsY':720,'chestP':6,'headP':-4,'flap':44,'flapMid':32,'legFL':18,'legFR':18,'legHL':16,'legHR':16,'tailP':16,'jaw':6}),
        (104, {'locZ':0.26,'locY':1.55,'hipsP':36,'hipsY':720,'chestP':16,'headP':15,'jaw':18,'flap':46,'flapMid':34,'flapTip':24,'legFL':52,'legFR':44,'legHL':-12,'legHR':-12,'tailP':-12}),
        (126, {'locZ':0.30,'locY':1.55,'hipsP':34,'hipsY':720,'chestP':15,'headP':14,'jaw':14,'flap':42,'flapMid':31,'flapTip':22,'legFL':48,'legFR':42,'tailP':-11}),
        (140, {'locZ':0.30,'locY':1.55,'hipsP':34,'hipsY':720,'chestP':15,'headP':14,'jaw':16,'flap':50,'flapMid':37,'legFL':50,'legFR':46,'tailP':20}),
        (158, {'locZ':0.08,'locY':0.9,'hipsP':16,'hipsY':720,'chestP':8,'headP':4,'flap':30,'flapMid':22,'legFL':24,'legFR':24,'legHL':16,'legHR':16,'jaw':8,'tailP':4}),
        (180, {'hipsY':720}),
    ]

ACTIONS = [
    ('Dance',     sin_keys(72, dance_fn), 72),
    ('Study',     sin_keys(120, study_fn), 120),
    ('Aura',      aura_keys(), 120),
    ('Jump',      jump_keys(), 108),
    ('Fly',       fly_keys(), 90),
    ('Sparkles',  sparkles_keys(), 84),
    ('Victory',   victory_keys(), 96),
    ('Legendary', legendary_keys(), 180),
]

created = []
for name, keys, endf in ACTIONS:
    build_action(name, keys, endf)
    created.append(name)
    print("BUILT", name, "end", endf)

# ---- preview render setup ----
outdir = os.path.join(os.environ.get('TEMP', 'C:/Users/visur/AppData/Local/Temp'), 'petprev')
os.makedirs(outdir, exist_ok=True)
scene.render.engine = 'BLENDER_EEVEE'
scene.render.resolution_x = 512; scene.render.resolution_y = 512; scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
world = bpy.data.worlds['World'] if 'World' in bpy.data.worlds else bpy.data.worlds.new('W')
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes.get('Background')
if bg:
    bg.inputs[0].default_value = (0.03, 0.045, 0.09, 1.0)
    bg.inputs[1].default_value = 1.0
cam_data = bpy.data.cameras.new('PrevCam'); cam_data.lens = 38
cam = bpy.data.objects.new('PrevCam', cam_data)
scene.collection.objects.link(cam)
cam.location = (7.6, 10.5, 4.6)
target = Vector((0, 0.4, 1.15))
direction = target - cam.location
cam.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
scene.camera = cam

for name, keys, endf in ACTIONS:
    arm.animation_data.action = bpy.data.actions[name]
    for frac in (0.0, 0.22, 0.45, 0.68, 0.92):
        f = int(endf * frac)
        scene.frame_set(f)
        bpy.context.view_layer.update()
        path = os.path.join(outdir, f"{name}_{f}.png")
        scene.render.filepath = path
        bpy.ops.render.render(write_still=True)
        print("RENDERED", path)
print("PREVIEW_DIR", outdir)
print("ALL_ACTIONS", [a.name for a in bpy.data.actions])

if '--save-export' in sys.argv:
    blend_path = r"C:\Users\visur\OneDrive\Documents\Default Project\studybuddy\assets\pet\blender\arrowstudy-dragon.blend"
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    print("SAVED", blend_path)
    arm.animation_data.action = bpy.data.actions['Idle']
    scene.frame_set(0)
    for dest in [r"C:\Users\visur\OneDrive\Documents\Default Project\studybuddy\assets\pet\blender\arrowstudy-dragon.glb",
                 r"C:\Users\visur\OneDrive\Documents\Default Project\studybuddy\assets\pet\arrowstudy-dragon.glb"]:
        bpy.ops.export_scene.gltf(filepath=dest, export_format='GLB', export_animations=True, export_animation_mode='ACTIONS', export_frame_range=False, export_force_sampling=True)
        print("EXPORTED", dest, os.path.getsize(dest))
print("DONE")
