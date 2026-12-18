"""Model and render Elias Bell, then ink, tag and export through Aseprite.

blender --background --factory-startup --python-exit-code 1 --python tools/last-rest/elias.py
Set ASEPRITE to override the Windows Steam path. Add -- proof to render just a few views.
Blender units are centimeters. +X is forward, -Y is the gun arm side, Z is up.
"""

import json
import os
import subprocess
import sys
from math import cos, sin, tau, radians
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector as V, Matrix


ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / "public/six-feet-under/lab/art"
OUT = ROOT / ".scratch/elias"
OUT.mkdir(parents=True, exist_ok=True)
CELL, X, Y, SCALE = 224, 112, 176, .748
INK, LINING, WOOL, COAT, TAIL = "11101b", "171725", "221f30", "302c38", "3b3549"
BLACK, BOOT, LEATHER = "110f14", "261e24", "452d25"
SCARLET, RED, CLARET = "ff3012", "e60f1a", "961416"
GOLD, BRASS, IVORY, STEEL = "ffbf48", "b27028", "ffdfad", "93adcd"
SKIN, CHEEK, SHADOW, SILVER = "925031", "ba7252", "472523", "cbc7bf"
WAX, FIRE, CORE = "fff1ce", "!ff3600", "!fff09c"
UP = V((0, 0, 1))


def turn(angle):
    return Matrix.Rotation(radians(angle), 3, "Z")


class Sculpt:
    """Rigid solids, beveled plates and strips share one per-face color mesh."""
    def __init__(self):
        self.vertices, self.faces, self.colors = [], [], []

    def poly(self, vertices, color):
        i = len(self.vertices)
        self.vertices.extend(vertices)
        self.faces.append(tuple(range(i, len(self.vertices))))
        self.colors.append(color)

    def loft(self, rings, color, caps=True):
        if caps:
            self.poly(rings[0][::-1], color)
            self.poly(rings[-1], color)
        for a, b in zip(rings, rings[1:]):
            for j in range(len(a)):
                self.poly((a[j-1], a[j], b[j], b[j-1]), color)

    def profile(self, pos, steps, color, n=10, basis=None):
        basis = basis if basis is not None else Matrix.Identity(3)
        angles = [(i+.5)*tau/n for i in range(n)]
        self.loft([[V(pos) + basis @ V((rx*cos(t), ry*sin(t), z)) for t in angles]
                   for z, rx, ry in steps], color)

    def rod(self, a, b, r, color, end=None, n=8):
        d = V(b) - V(a)
        s = r if end is None else end
        self.profile(a, [(0,r,r),(d.length,s,s)], color, n, UP.rotation_difference(d).to_matrix())

    def oval(self, p, w, d, h, color, n=8):
        self.profile(p, [(h*z,w*r,d*r) for z,r in
                         [(-.98,.28),(-.52,.90),(.27,1),(.76,.70),(.99,.32)]], color, n)

    def box(self, p, w, d, h, color):
        self.profile(p, [(-h/2,w*.7071,d*.7071),(h/2,w*.7071,d*.7071)], color, 4)

    def chain(self, pts, r, color, n=6):
        for a,b in zip(pts,pts[1:]):
            self.rod(a,b,r,color,n=n)

    def mesh(self):
        data = bpy.data.meshes.new("Elias")
        data.from_pydata(self.vertices, [], self.faces)
        data.update()
        obj = bpy.data.objects.new("Bell", data)
        bpy.context.collection.objects.link(obj)
        data.materials.append(mat)
        return obj


def head(m, h, flicker, portrait):
    # Carved cheekbones, swept-back silver hair, pointed beard and recessed eyes.
    def p(x, y, z):
        return h + V((x,y,z))
    m.profile(h,[(-11,7,7),(-6,10,10),(3,11,11),(10,9,10),(14,6,8)],SKIN)
    m.profile(p(-4,0,3),[(-8,7,9),(-2,10,12),(9,9,11),(14,5,7)],SILVER)
    m.profile(p(7,0,-9),[(-7,2,3),(-5,4,7),(0,6,9),(3,5,9)],SILVER)
    m.rod(p(10,0,2), p(14,0,-4), 1.25, CHEEK, 2.2)
    m.rod(p(12.7,-3,-9), p(12.7,3,-9), .85,SHADOW)
    for side in (-1,1):
        s = side
        m.oval(p(-.6,s*10,-1),2.4,1.7,4,SKIN)
        m.rod(p(0,s*10,5),p(4,s*9,-7),2,SILVER,1)
        m.rod(p(-10,s*7,4),p(-16,s*8,-8),3,SILVER,.2,4)
        m.rod(p(3,s*8,-5),p(7,s*6,-12),2,SILVER,2.8)
        m.rod(p(11,s*.4,-6),p(13,s*6,-8),1.5,SILVER,.5)
        m.rod(p(11,s*2,2.8),p(7,s*8,5),1.9,SHADOW,.9)
        m.oval(p(10,s*5,1),1.2,3,1.3,INK)
        m.rod(p(11.6,s*3,.7),p(10.6,s*6,1.4),.72,CORE)
        m.oval(p(12,s*4,1.3),.6,.6,.62,BLACK)
        m.rod(p(7,s*8,.3),p(11,s*5,-2),.95,CHEEK,.15)
        m.rod(p(6,s*7,-7),p(10,s*3,-16.8),1.9,SILVER,.2)
        m.rod(p(11,s*3,-10),p(11,s*3,-16),1.6,SILVER,.1)
    m.rod(p(9,5,1),p(12,5,1),3.7,BRASS,n=14)
    m.rod(p(12,5,1),p(12.5,5,1),2.8,GOLD,n=14)
    m.oval(p(12.6,4,2),.6,.8,1.1,CORE)
    cutoff = len(m.vertices)
    # An upturned leading edge keeps the face clear at the iso camera angle.
    brim = p(0,0,11)
    tilt = Matrix.Rotation(radians(-10 if portrait else -29),3,"X")
    m.profile(brim, [(-1.3,39,39),(0,42,42),(1,36,36),(2,13,13)], BLACK, 32, tilt)
    m.profile(brim,[(.1,41.9,41.9),(.5,41,41)],LEATHER,32,tilt)
    m.profile(brim,[(0,15,15),(6,13,13),(9,12,12)],INK,18,tilt)
    m.profile(brim,[(3,14.8,14.8),(4,14.5,14.5)],RED,18,tilt)
    for j in (-1,0,1):
        base = brim + V((j*8, 0, 6))
        height = (13 if not j else 10) + j
        m.profile(base,[(0,4,4),(height-2,3.7,3.7),(height,3.4,3.4)],WAX)
        for k in range(6):
            u = V((cos(k*tau/6),sin(k*tau/6),0))
            m.rod(base + 3*u + UP*(height-1),base + 4*u + UP*(height-3-(k+2*j)%6),
                  1.43,WAX,.65)
        top = base + UP*height
        wind = V((-1+1.6*sin(flicker+j),0,0))
        m.rod(top,top+UP*2,.6,INK)
        m.oval(top+UP*4,2.35,2.35,3.9,FIRE)
        m.rod(top+UP*4,top+UP*(10+sin(2*flicker+j))+wind,2.5,FIRE,.15)
        m.oval(top+UP*3+V((0,-1.4,0)),1.5,1.4,2.7,CORE)
    return brim + UP*23, cutoff


def coffin(m, origin, angle):
    # Brass beading around the lid, headed tacks, and red sealing wax.
    rot = Matrix.Rotation(radians(angle),3,"Y")
    def p(x,y,z):
        return origin + rot @ V((x,y,z))
    corners = [(-15,43),(15,43),(26,20),(17,-37),(-17,-37),(-26,20)]
    def ring(depth, scale):
        return [p(depth,y*scale,z*scale) for y,z in corners]
    m.loft([ring(-7,1),ring(5,1),ring(7,.92)],BOOT)
    m.loft([ring(-9,.94),ring(-7.5,1.01),ring(-6,1)],BRASS)
    m.loft([ring(-10,.91),ring(-9,.96)],BLACK)
    m.loft([ring(-10.6,.83),ring(-10.2,.86)],INK)
    m.chain(ring(-10,.85)+[ring(-10,.85)[0]],.53,LEATHER)
    for y,z in corners:
        m.oval(p(-11,.85*y,.85*z),1.8,2.4,2.4,GOLD)
    m.rod(p(-10,0,7),p(-12,0,7),11,RED,n=10)
    m.rod(p(-12,0,7),p(-13,0,7),8.5,CLARET,n=10)
    m.rod(p(-13,0,7),p(-14,0,7),7.2,SCARLET,n=10)
    m.rod(p(-14,0,12),p(-14,0,1),1.2,INK)
    m.rod(p(-14,-4,8),p(-14,4,8),1.2,INK)
    for j in (-1,0,1):
        m.rod(p(-11,6*j,2),p(-11,6*j,-15+6*abs(j)),2,RED,.6)


def legs(m, hip, phase, moving):
    for i in (-1,1):
        stride = i*cos(phase) if moving else -i*.86
        raise_foot = max(0, -i*sin(phase))*19 if moving else 0
        ankle = V((46*stride, i*(12 if moving else 18),12+raise_foot))
        pelvis = hip + V((0,10*i,0))
        bend = 9 + 17*max(stride,0) + 12*raise_foot/19
        knee = (pelvis+ankle)*.5 + V((bend, i*5,8*stride))
        m.rod(pelvis,knee,11,WOOL,8.7)
        m.oval(knee,8.6,8.6,9.5,LINING)
        m.rod(knee,ankle,8.5,LINING,6)
        for t in (.08,.23,.36):
            m.rod(knee.lerp(ankle,t),knee.lerp(ankle,t+.055),9.6,WOOL,7)
        calf = ankle.lerp(knee,.71)
        m.rod(ankle,calf,6.2,BOOT,8)
        m.rod(calf,calf+UP*3,8.1,LEATHER,9.1)
        m.rod(ankle,ankle+UP*3,7.4,GOLD,7.2)
        m.box(ankle+V((1,i*7,2)),4.5,1.9,5.3,GOLD)
        m.rod(ankle,ankle+V((-11,0,0)),1.7,BRASS)
        for n in range(3):
            d = V((cos(n*tau/6)*4,0,sin(n*tau/6)*4))
            m.rod(ankle+V((-11,0,0))-d,ankle+V((-11,0,0))+d,.84,GOLD)
        m.oval(ankle+V((6,0,-5)),14.7,7.1,6.8,BOOT)
        m.oval(ankle+V((8,0,-9)),14,7.3,2.9,BLACK)
        m.box(ankle+V((0,0,-10)),11,12,4,BLACK)


def gun(m, palm, kick, blade, swing):
    pitch = Matrix.Rotation(radians(-kick),3,"Y")
    orient = turn(swing) @ pitch
    def p(x,y=0,z=0):
        return palm + orient @ V((x,y,z))
    def bar(x,y,z,w,d,h,color):
        m.profile(p(x,y,z),[(-h/2,w*.7071,d*.7071),(h/2,w*.7071,d*.7071)],color,4,orient)
    if blade:
        m.rod(p(-11),p(8),2.1,LEATHER)
        m.oval(p(-11),3,3,3,GOLD)
        m.rod(p(8,0,-9),p(8,0,9),1.6,GOLD)
        m.chain([p(8,0,-8),p(3,0,-10),p(-6,0,-8),p(-10)],1.4,BRASS)
        m.rod(p(8),p(13),3,GOLD)
        sections = [(12,0,3),(44,0,3.5),(59,3,3),(68,8,.15)]
        for side in (-1,1):
            for layer,mat_color in ((-1,IVORY),(1,STEEL)):
                for (x,z,w),(a,b,c) in zip(sections,sections[1:]):
                    m.poly([p(x,side,z),p(x,0,z+w*layer),p(a,0,b+c*layer),p(a,side,b)],mat_color)
        return p(68,0,8)
    m.rod(p(-4,0,-7),p(1,0,6),2.9,IVORY)
    bar(7,0,6,15,5,8,BRASS)
    m.rod(p(4,0,6),p(14,0,6),4.1,INK,n=10)
    for side in (-1,1):
        bar(9,side*4,6,8,.8,1,GOLD)
        bar(7,side*4,6,1,.8,5,GOLD)
    for start,end,r,color in [(14,18,3.4,GOLD),(18,41,2.5,BLACK),(40,43,2.7,GOLD)]:
        m.rod(p(start,0,7),p(end,0,7),r,color)
    bar(27,0,9,30,1.4,.9,BRASS)
    bar(41,0,10,2,1.1,2.2,IVORY)
    m.rod(p(2,0,8),p(-4,0,12),1.6,GOLD,1)
    return p(43,0,7)

def pose(index, direction, portrait=False):
    m = Sculpt()
    saber = index >= 10
    move = 2 <= index < 8 or 11 <= index < 17
    phase = (index - (11 if saber else 2))*tau/6 if move else index*tau/4
    kick = {8:20, 9:8, 17:32, 18:6, 19:-26}.get(index, -15 if saber else 2)
    swing = {17:49, 18:0, 19:-67}.get(index, -15 if saber else 0)
    lean = 18 if move else {8:2,9:7,17:8,18:19,19:21}.get(index,11)
    bob = (6*sin(phase)**2-4 if move else sin(phase)*1.5)
    hip = V((0,0,86+bob))
    spine = Matrix.Rotation(radians(lean),3,"Y")
    def body(x,y,z):
        return hip + spine @ V((x,y,z))
    legs(m,hip,phase,move)
    m.profile(hip,[(-10,16,22),(12,11,17),(43,15,23),(54,10,19)],WOOL,12,spine)
    m.profile(hip,[(3,15,21),(10,14,19)],LEATHER,12,spine)
    for z in range(9,43,6):
        m.oval(body(12+(z-9)*.11,0,z),1.1,1.3,1.3,GOLD)
    m.chain([body(14-2*i,-i*5,11-.9*i*(4-i)) for i in range(5)],.83,GOLD)
    m.profile(hip,[(29,18,32),(46,19,28),(54,14,18),(58,12,12)],COAT,12,spine)
    for i in (-1,1):
        m.poly([body(14,i*12,55),body(20,i*4,36),body(19,i*17,45)],INK)
        for j in (0,1):
            # Independent tails flutter behind each leg.
            a = body(-9+j*8,i*(10+j*9),10)
            b = a + V((-21,i*5,-37+5*j))
            c = a + V((-63-5*j-9*move,i*7+8*sin(phase+i*j),-61+10*j+6*sin(phase+i)))
            offset = V((8,i*11,5))
            m.poly([a,b,c,b-offset,a-offset],TAIL if j else LINING)
            m.poly([a,a+offset,b+offset,c,b],COAT if j else WOOL)
            m.poly([b,b+offset,b+offset+V((11,0,-28))],LINING)
    coffin(m,body(-20,0,17),lean)
    m.profile(hip,[(54,12,12),(64,11,12),(68,12,13)],INK,12,spine)
    m.profile(hip,[(65,12,13),(67,13,14)],GOLD,12,spine)
    m.profile(hip,[(52,13,14),(55,15,16),(61,13,14)],RED,12,spine)
    m.profile(hip,[(55,15,16),(57,15,16)],SCARLET,12,spine)
    # Red silk, folded as it streams to the side of the coffin.
    ribbon = [body(0,10,56),body(-16,28,48),body(-36,31,22),
              body(-59,33,9+8*cos(phase)),body(-82,29,15+7*sin(phase)),
              body(-115,34,-8+10*sin(phase+.7))]
    for k,(a,b) in enumerate(zip(ribbon,ribbon[1:])):
        flap = V((1,4,12 if k else 7))
        m.poly([a,b,b-flap*(.18 if k==4 else 1),a-flap],[SCARLET,RED,CLARET,SCARLET,RED][k])
    skull = body(0,0,68) + V((4,0,23 if portrait else 29+2.3*sin(phase)))
    spark = body(0,0,66)
    tendril = [spark,spark+V((3,1,4)),spark+V((-1,0,9)),skull]
    m.chain(tendril,2.7,FIRE)
    m.chain([v+V((0,-2,0)) for v in tendril],1.1,"!ff9617")
    # Keep a modest tilt relative to the lens in every exported direction.
    for i in (-1,1):
        shoulder = body(0,21*i,46)
        if i == -1:
            carry = -48 if portrait else 3*sin(phase) if move else 0
            palm = shoulder + turn(swing*.75) @ V((52-max(0,kick)*.55,1,kick*.63+4+carry))
            elbow = (shoulder+palm)*.5 + V((0,-5,-8-max(0,kick)*.21+carry))
            muzzle = gun(m,palm,kick,saber,swing)
        else:
            follow = -16*cos(phase) if move else -8
            elbow = shoulder + V((follow,8,-26))
            palm = shoulder + V((8+follow,5,-42))
        m.rod(shoulder,elbow,10,COAT,7.4)
        m.rod(shoulder,shoulder.lerp(elbow,.48),11,TAIL,10.6)
        m.oval(elbow,8,8,8,WOOL)
        m.rod(elbow,palm,7.7,WOOL,5)
        for j in (.12,.31,.73):
            m.rod(elbow.lerp(palm,j),elbow.lerp(palm,j+.09),7.4,COAT,6)
        m.rod(elbow.lerp(palm,.77),elbow.lerp(palm,.90),5.8,IVORY,5.4)
        for t in (.42,.54,.66):
            m.oval(elbow.lerp(palm,t)+V((0,6.3*i,1)),1.2,1,1.2,GOLD)
        m.oval(palm,5.4,4.2,5.2,IVORY)
        for n in range(3):
            m.rod(palm+V((2,-3,2.3*n-3)),palm+V((5,0,2.3*n-3)),1.6,IVORY)
    rotation = turn(-direction*45)
    m.vertices = [rotation @ V(v) for v in m.vertices]
    face = Sculpt()
    fire, cutoff = head(face,skull,phase,portrait)
    # Transform the hat separately around the camera horizontal.
    offset = len(m.vertices)
    m.vertices.extend(rotation @ (skull + (v-skull)*(1.18 if portrait else 1.03))
                      for v in face.vertices[:cutoff])
    hat_scale = V((1.05,1,.84)) if portrait else V((1,1,1))
    m.vertices.extend((v-skull)*hat_scale+rotation @ skull for v in face.vertices[cutoff:])
    m.faces.extend([tuple(i+offset for i in f) for f in face.faces])
    m.colors.extend(face.colors)
    markers = dict(head=rotation @ skull, muzzle=rotation @ muzzle, flame=rotation @ skull + fire-skull)
    return m, markers


def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 16
    scene.cycles.device = 'CPU'
    scene.cycles.use_denoising = False
    scene.cycles.max_bounces = 0
    scene.render.threads_mode = 'FIXED'
    scene.render.threads = 5
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.resolution_percentage = 100
    scene.render.dither_intensity = 0
    scene.view_settings.view_transform = 'Standard'
    camera = bpy.data.cameras.new('Isometric')
    camera.type = 'ORTHO'
    camera.clip_end = 2000
    scene.camera = bpy.data.objects.new('Camera', camera)
    scene.collection.objects.link(scene.camera)
    mat = bpy.data.materials.new("Baked three-point light")
    t = mat.node_tree
    t.nodes.clear()
    output = t.nodes.new('ShaderNodeOutputMaterial')
    emit = t.nodes.new('ShaderNodeEmission')
    attribute = t.nodes.new('ShaderNodeAttribute')
    attribute.attribute_name = 'ink'
    t.links.new(attribute.outputs[0], emit.inputs[0])
    t.links.new(emit.outputs[0], output.inputs[0])
    return scene, mat


def light(obj, colors):
    data = obj.data
    n = len(data.polygons)
    normals = np.empty((n,3), dtype=np.float32)
    data.polygons.foreach_get("normal", normals.ravel())
    def intensity(v):
        return (normals @ np.array(v).reshape(3,1)).clip(0,1)
    sky = intensity((-.5,-.37,.78))
    warm = intensity((.84,.35,.40))
    rim = intensity((-.47,.85,.22))
    palette = {c:list(bytes.fromhex(c.lstrip("!"))) for c in set(colors)}
    base = np.array([palette[c] for c in colors], dtype=float)
    shaded = base * (.46+.7*sky+.72*warm)
    shaded += sky**4 * [18,25,38] + warm**5 * [90,52,28] + rim**4 * [95,92,140]
    shaded += [2,3,8]
    rgb = np.where(np.array([c.startswith('!') for c in colors])[:,None],base,shaded)
    ink = np.ones((n,4), dtype=np.float32)
    ink[:,:3] = ((rgb.clip(0,255)/255+.055)/1.055)**2.4
    attr = data.attributes.new("ink","FLOAT_COLOR","FACE")
    attr.data.foreach_set("color", ink.ravel())


def render(slot, portrait=False):
    index, direction = slot%20, slot//20
    m, markers = pose(index,1.2 if portrait else direction,portrait)
    obj = m.mesh()
    light(obj, m.colors)
    size, scale = (256,3.24) if portrait else (CELL,SCALE)
    cam = scene.camera
    angle = radians(5 if portrait else 35.264)
    up = V((0,sin(angle),cos(angle)))
    center = markers["head"] - UP*4 if portrait else up*((Y-size/2)/scale)
    cam.location = center+V((0,-cos(angle),sin(angle)))*700
    cam.rotation_euler = (tau/4-angle,0,0)
    cam.data.ortho_scale = size / scale
    scene.render.resolution_x = scene.render.resolution_y = size
    scene.render.filepath = str(OUT / ("portrait.png" if portrait else f"elias{slot:03}.png"))
    bpy.ops.render.render(write_still=True)
    bpy.data.meshes.remove(obj.data,do_unlink=True)
    return {k:[round(X+p.x*scale),round(Y-p.dot(up)*scale)] for k,p in markers.items()}


def deliver(frames):
    exe = os.environ.get("ASEPRITE", "D:/SteamLibrary/steamapps/common/Aseprite/Aseprite.exe")
    script = Path(__file__).with_suffix(".lua")
    def batch(*args):
        run = subprocess.run([exe, "-b", *args], cwd=ROOT, capture_output=True, text=True)
        if run.returncode:
            print(run.stdout, run.stderr)
        run.check_returncode()
    source = ROOT / "assets/source/last-rest"
    source.mkdir(parents=True, exist_ok=True)
    batch("--script",script)
    batch(OUT/"flat.aseprite","--color-mode","indexed","--script-param","palette=1","--script",script,
          "--sheet-type","rows","--sheet-columns","16","--sheet",OUT/"elias.png",
          "--list-tags","--data",OUT/"meta.json")
    info = json.loads((OUT/"meta.json").read_text())
    clips = info["meta"]["frameTags"]
    assert len(info["frames"]) == 160 and len(clips) == 48
    assert [tag["to"]-tag["from"]+1 for tag in clips] == [2,6,2,1,6,3]*8
    meta = dict(cell=CELL,cols=16,x=X,y=Y,frames=frames)
    (OUT/"elias.js").write_text("// Elias Bell frame anchors in sheet cell pixels. Generated by tools/last-rest/elias.py.\n"
                                + "window.Elias = " + json.dumps(meta, separators=(',',':')) + ";\n",
                                encoding='utf8', newline="\n")
    for name in ("elias.aseprite","elias-portrait.aseprite"):
        (OUT/name).replace(source/name)
    for name in ("elias.js","elias.png","elias-portrait.png"):
        (OUT/name).replace(ART/name)
    print("Elias Bell: 160 poses, 48 tagged clips and 1 portrait exported")


scene,mat = setup()
proof = 'proof' in sys.argv
render(0,True)
frames = [render(i) for i in ([0,20,40,60,80,100,120,140,142,148,150,157,158,159] if proof else range(160))]
if not proof:
    deliver(frames)
