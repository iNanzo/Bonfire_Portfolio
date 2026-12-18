"""The Hangman. Blender 5.3 → Aseprite 1.3 → Combat Lab.

blender --background --factory-startup --python-exit-code 1 --python tools/last-rest/hangman.py
Pass -- 0 12 16 to inspect selected frames in .scratch/hangman instead.
Set ASEPRITE to the Aseprite executable to override the Windows Steam path.
"""
import json
import os
import random
import subprocess
import sys
from math import sin, cos, pi, radians, tau
from pathlib import Path

import bpy
from mathutils import Euler, Vector as V


ROOT = Path(__file__).resolve().parents[2]
WORK = ROOT / ".scratch/hangman"
SRC = ROOT / "assets/source/last-rest/hangman.aseprite"
ART = ROOT / "public/six-feet-under/lab/art"
ASE = os.environ.get("ASEPRITE", "D:/SteamLibrary/steamapps/common/Aseprite/Aseprite.exe")
WORK.mkdir(exist_ok=True, parents=True)
SRC.parent.mkdir(exist_ok=True, parents=True)
SCALE = .64
# Rig offsets use the orthographic camera basis. X across, Y up, Z toward us.
AXES = Euler((radians(54.736), 0, 0))
BASIS = AXES.to_matrix()
EYE = V((0, 0, 1))
X, Y = V((1, 0, 0)), V((0, 1, 0))
rng = random.Random()
# Cloth absorbs light. Polished edges catch cool moonlight and brass lamp light.
# RGB in shadow, midtone, light, highlight and rim.
palette = {
    "hood": "0e0d20 28223f 413b66 8a7fb8 e2c7ff",
    "mantle": "110e21 322b45 5c4c6c 907392 edc0cf",
    "rag": "0b0918 1b192e 3c364d 645978 b5a1bd",
    "fray": "292133 514059 796378 b39ca5 ffe0bb",
    "black": "070611 100f19 1c1a2b 29253a 48405f",
    "steel": "161220 3e384c 696278 b29ba6 e9cfbc",
    "silver": "1e1a2b 484559 83819c c5bccb fff2de",
    "leather": "0d0a14 251c22 423138 765047 bc8662",
    "brass": "28111a 6c3521 ad6640 e4ad67 ffe3ac",
    "bone": "291824 765950 b79177 ead1ad fff6d6",
    "blood": "3a0816 681121 98242b e54434 ff9e6f",
    "rope": "e94708 ff710c ff9824 ffc237 fff398",
    "flame": "ff8e14 ffc533 fff089 fff694 fffbca",
    "ember": "c03505 e14704 fd8206 ffd32e ffed5c",
    "void": "060411 06040c 09060c 0a0713 0b0913",
}
colors = {
    key: [tuple((int(c[i:i + 2], 16)/255)**2.2 for i in [0, 2, 4]) + (1,)
          for c in rgb.split()]
    for key, rgb in palette.items()
}
moon = V((-.64, .71, .3)).normalized()
sun = V((.78, .53, .2)).normalized()
vertices, faces, paints = [], [], []


def face(points, mat, shade=0):
    # Store palette bands on the Blender mesh before Cycles samples the edges.
    pts = [V(p) for p in points]
    n = (pts[1] - pts[0]).cross(pts[2] - pts[0])
    n.normalize()
    if n.z < 0:
        n.negate()
    key = max(n.dot(moon), n.dot(sun)*.8)
    value = sum(key > t for t in [.02, .39, .74, .952])
    if n.z < .24 and n.y > 0:
        value = max(value, 3)
    if mat in ("rope", "flame"):
        value = max(2, value)
    paints.append(colors[mat][max(0, min(4, value + shade))])
    faces.append(tuple(range(len(vertices), len(vertices) + len(pts))))
    vertices.extend(BASIS @ (p*.01) for p in pts)


def loft(rows, mat, shade=0, cap=True):
    n = len(rows[0])
    for row, row2 in zip(rows, rows[1:]):
        for i in range(n):
            face([row[i - 1], row[i], row2[i], row2[i - 1]], mat, shade)
    if cap:
        face(rows[0], mat, shade)
        face(rows[-1], mat, shade)


def tube(a, b, r, mat, R=None, n=8, shade=0):
    a, b = V(a), V(b)
    if R is None:
        R = r
    d = (b - a).normalized()
    u = d.cross(EYE).normalized() if abs(d.z) < .99 else X
    v = d.cross(u)
    offs = [u*cos(i*tau/n) + v*sin(i*tau/n) for i in range(n)]
    loft([[p + q*s for q in offs] for p, s in [(a, r), (b, R)]], mat, shade)


def rings(center, rows, mat, n=10, shade=0):
    loft([[V(center) + V((rx*cos(i*tau/n), h, rz*sin(i*tau/n)))
           for i in range(n)] for h, rx, rz in rows], mat, shade)


def bulb(c, w, h, d, mat, n=9, shade=0):
    rings(c, [(h*y, r*w, r*d) for y, r in [(-.97, .3), (-.53, .85), (.21, 1), (.82, .66), (.99, .25)]], mat, n, shade)


def chain(seq, rad, mat, shade=0):
    for a, b in zip(seq, seq[1:]):
        tube(a, b, rad, mat, n=6, shade=shade)


def band(a, b, t, width, r, mat, shade=0):
    tube(a.lerp(b, t), a.lerp(b, t + width), r, mat, n=10, shade=shade)


def buckle(a, b, r):
    mid = (a + b)*.5 + EYE*r
    bulb(mid, 6, 6, 3, "brass", 7)
    bulb(mid + EYE*2, 3, 3, 2, "black", 7)


def link(a, b, rad):
    side = (a - b).cross(EYE).normalized()*rad
    chain([a, a.lerp(b, .22) + side, a.lerp(b, .78) + side, b,
           a.lerp(b, .78) - side, a.lerp(b, .22) - side, a], 1.55, "brass", 1)


def legs(hip, stride, step):
    for s in [-1, 1]:
        foot = V((s*130 - s*stride*31, 24 + 18*s + max(0, step*s)*34 + s*stride*11, -s*30))
        thigh = hip + X*(s*40) - Y*19
        knee = thigh.lerp(foot, .54) + V((-19, 3, 30))
        tube(thigh, knee, 35, "black", 26)
        bulb(knee, 28, 21, 22, "rag")
        bulb(knee + EYE*17, 19, 17, 9, "steel", 7, -1)
        tube(knee, foot, 20, "leather", 15)
        band(knee, foot, .20, .32, 23, "black")
        for t, r in [(.17, 25), (.26, 25), (.55, 21), (.80, 18)]:
            band(knee, foot, t, .07, r, "steel")
        tube(knee + EYE*18, foot + EYE*15, 5, "steel", 4, n=5)
        buckle(knee.lerp(foot, .22), knee.lerp(foot, .31), 24)
        toe = foot + V((s*24, -18, 22))
        base = foot.lerp(toe, .47) - Y*9
        tube(foot - Y*12, toe - Y*8, 16, "black", 14, 8, -1)
        tube(foot, toe, 18, "leather", 17, 9)
        bulb(toe, 18, 11, 16, "steel", 9, -1)
        band(foot, toe, .30, .24, 19, "steel")
        band(foot, toe, .55, .045, 20, "brass")
        chain([base - X*14 - Y*11, base - Y*13, toe - Y*12], 2, "black")


def tatters(a, b, w, mat, k, phase, shade=0):
    """Folded, ripped strips of the mantle, different wind lag at each edge."""
    b = b + V((sin(k*1.13 + phase)*12, cos(k + phase)*6, 0))
    u = V((b.y - a.y, a.x - b.x, 0)).normalized()
    m = a.lerp(b, .38) + u*(sin(phase + k)*11) + EYE*9
    t = a.lerp(b, .78) + u*(cos(k - phase)*14) + EYE*4
    def arc(p, radius):
        return [p - u*radius, p + u*radius*.18 + EYE*radius*.66, p + u*radius]
    rows = [arc(a, w*.64), arc(m, w), arc(t, w*.53)]
    for p, q in zip(rows, rows[1:]):
        face([p[0], q[0], q[1], p[1]], mat, shade)
        face([p[1], q[1], q[2], p[2]], mat, shade - 1)
        if k%3 == 1:
            face([p[1] + EYE, q[1] + EYE, p[1].lerp(p[0], .32) + EYE], "mantle", shade)
    x, y, z = rows[-1]
    for p, q in [(x, y), (y, z)]:
        split = p.lerp(q, .4)
        corner = b.lerp(split, .05 + .55*rng.random()) + u*rng.uniform(-10, 10)
        face([p, q, corner], mat, shade)
        if k%2 == 0:
            face([p + EYE, corner + EYE, p.lerp(q, .31) + EYE], "fray", shade)
        tail = b.lerp(p, .15) + u*9
        face([p, split, tail], mat, shade - 1)
    if k%3 == 0:
        chain([rows[0][0], rows[1][0], x], 1.2, "steel")
        tube(x, b.lerp(x, .16), 1.2, "steel", .1, 5)
    if k%4 == 0:
        # Loose threads travel farther than the heavier fold.
        loose = rows[1][0].lerp(x, .5) - u*w*.61 + EYE*5
        point = b - u*w*.74 + EYE*8
        face([rows[1][0], x, loose], "mantle")
        face([loose, x, point], "fray", shade)
        tube(loose, point, 1.8, "fray", .1, n=4)


def robe(hip, chest, phase, wind):
    for i in range(19):
        a = i*tau/19
        s = cos(a)
        start = chest + V((s*60, -20, sin(a)*39 - 25))
        end = hip + V((s*186 + wind, -103 + 52*abs(s) + rng.uniform(-18, 23), sin(a)*71 - 15))
        tatters(start, end, 29, ["rag", "black", "hood"][i%3], i, phase, -1)
    tube(hip, chest, 68, "black", 85, 12)
    for i in range(10):
        f = i/9
        start = hip + V(((f - .5)*135, 3, 54))
        end = hip + V(((f - .5)*202 + wind, -107 + rng.uniform(-23, 36), 75))
        tatters(start, end, 18, ["rag", "black", "mantle", "black"][i%4], i, phase, -1)
    rings(hip, [(0, 77, 74), (4, 79, 78), (22, 79, 78), (27, 74, 72)], "leather", 16)
    rings(hip, [(18, 80, 80), (21, 80, 80)], "brass", 16, -1)
    for i in range(-4, 5):
        bulb(hip + V((i*16, 8, 82 - i*i*1.7)), 2.2, 2.2, 3, "brass", 6, 1)
    path = [hip + V((i*12 - 42, 10 - 49*sin(i*pi/9), 91)) for i in range(10)]
    for i, (a, b) in enumerate(zip(path, path[1:])):
        link(a, b, 1 if i%2 else 4)
    for p in (path[0], path[-1]):
        bulb(p, 6, 7, 5, "brass", 6)
        bulb(p + EYE*4, 3, 4, 2, "leather", 6)


def stole(chest, hip, phase, wind):
    # Arched chest plates and a pair of ragged stoles under the hanging rope.
    for s in [-1, 1]:
        a = chest + V((s*39, 35, 23))
        b = chest + V((s*81, 59, 32))
        tri = chest + V((-1, -39, 83))
        face([a, b, tri], "hood", 1)
        if s > 0:
            chain([b, tri], 3, "brass")
        for i in range(3):
            root = chest + V((s*(61 + 9*i), -7 - i*16, 68))
            mid = root + V((-s*32, -27, 12))
            tip = root + V((-s*47, -54, 19))
            face([root, root + Y*24, mid + Y*7, tip], "mantle")
            face([root, tip, mid - Y*15], "rag")
            tube(root + Y*24, mid + Y*7, 2, "steel", .3)
        c = chest + V((s*40, -39, 91))
        bulb(c, 10, 11, 7, "brass", 6)
        bulb(c + EYE*6, 7, 8, 4, "black", 6)
        tube(c + EYE*11 + Y*4, c + EYE*11 - Y*5, 2, "brass")
        start = hip + V((s*45, 14, 82))
        end = hip + V((s*60 + wind, -121, 84))
        tatters(start, end, 17, "mantle", s + 5, phase)
        # Torn silk ribbons, independent of the heavier cloak below.
        for i in range(5):
            root = chest + V((s*(76 + 5*i), 12 - i*21, 58))
            tail = chest + V((s*(200 - 6*i) + wind, -65 - i*34, 57 - i*8))
            mat = ["mantle", "rag", "black", "mantle", "rag"][i]
            tatters(root, tail, 17 + i%3*4, mat, i, phase)


def skull(neck):
    # Skull seated forward of the hood. Separate eye sockets, jaw and teeth.
    c = neck + V((-15, 3, 54))
    bulb(c, 23, 25, 19, "bone", 9)
    bulb(c + V((-2, -16, 1)), 16, 13, 14, "bone", 7, -1)
    bulb(c + V((-3, -13, 11)), 16, 7, 7, "void")
    for i in range(-2, 3):
        tube(c + V((i*5 - 5, -8, 19)), c + V((i*5 - 5, -13 + (i%2), 19)), 2.2, "bone", 1.5, 5, 1)
        tube(c + V((i*4 - 4, -22, 15)), c + V((i*4 - 4, -18 + (i%2), 17)), 1.7, "bone", 1, 5, 1)
    for s in [-1, 1]:
        eye = c + V((s*11 - 5, 4, 16))
        bulb(eye, 9, 8, 8, "void", 7)
        tube(eye + V((-s*7, 4, 9)), eye + V((s*10, 11, 2)), 3, "bone", 5, n=5)
        bulb(eye + V((-1, -1, 9)), 2, 2.3, 2, "flame", 7, 2)
        tube(eye + V((s*4, -9, 1)), eye + V((-s*2, -7, 5)), 4, "bone", 2, 6)
    face([c + V((-6, -1, 22)), c + V((-10, -8, 22)), c + V((-2, -8, 22))], "void")


def hood(neck):
    # Deep pointed hood with flared side folds, a double rim and a violet lining.
    bulb(neck, 57, 51, 48, "hood", 10)
    rim = [(-49, -16, 73), (-42, 23, 80), (-19, 43, 84), (6, 33, 81),
         (27, 2, 77), (42, -29, 65), (6, -41, 50), (-31, -33, 57)]
    edge = [V(p) + neck for p in rim]
    outer = [neck + V(p) for p in [(-59, -21, 40), (-48, 29, 42), (-21, 51, 47),
           (18, 41, 45), (46, 17, 37), (59, -35, 13), (16, -52, 39), (-45, -41, 31)]]
    center = neck + V((-5, 3, 29))
    for i, p in enumerate(edge):
        face([p, edge[i - 1], center], "void")
        face([p, edge[i - 1], outer[i - 1], outer[i]], "hood", 0 if i < 4 else -1)
        face([outer[i], outer[i - 1], neck + V((28, 4, -33))], "mantle")
        tube(p, edge[i - 1], 1.6, "mantle", n=5, shade=1 if i < 4 else 0)
    skull(neck)


def noose(chest, phase, heat):
    knot = chest + V((-6, -36, 102))
    base = knot + V((sin(phase)*5, -63, 12))
    diag = knot + V((-49, 35, -49))
    contour = [diag, knot, knot + V((15, 49, -24)), knot + V((5, 83, -77))]
    loop = [knot, knot + V((-9, -22, 9))]
    loop.extend([base + V((17*cos(a), 17 + 17*sin(a), 0)) for a in [pi + i*pi/10 for i in range(11)]])
    loop.extend([knot + V((9, -23, 8)), knot])
    for path in (contour, loop):
        for a, b in zip(path, path[1:]):
            tube(a, b, 4.2, "ember", shade=heat)
            count = max(1, round((b - a).length/5))
            u = (a - b).cross(EYE).normalized()*2
            for j in range(count):
                m = a.lerp(b, (j + .5)/count) + EYE*3.7
                tube(m - u - Y*1.4, m + u + Y*1.4, 1.9, "flame", n=5, shade=heat)
    for i in range(-2, 3):
        c = knot + V((0, i*4, 7))
        tube(c - X*9 - Y*2, c + X*9 + Y*2, 2.6, "rope", shade=heat)
        tube(c - X*5 + EYE*3, c + X*6 + Y*2 + EYE*3, 1.5, "flame", shade=heat)
    return knot


def halberd(lower, d):
    u = V((d.y, -d.x, 0))
    core = lower + 226*d
    start = lower - 46*d
    tube(start, core, 8, "leather", 9, 10)
    tube(start + EYE*6 - u*5, core + EYE*6 - u*5, 1.1, "brass", shade=1)
    for t in [0, .025, .092, .264, .278, .307, .329, .81, .838, .893]:
        band(start, core, t, .014, 10.8, "steel" if t < .8 else "brass", 1)
    tube(core - 27*d, core + 23*d, 15, "steel", 13)
    tube(core + 23*d, core + 37*d, 13, "silver", 1)
    buckle(core - 11*d, core + d, 15)
    def pt(x, y, z=0):
        return core + (d*x + u*y)*.86 + EYE*z
    # Hook, rear spike and cleaver. Three beveled cutting planes catch the rim.
    rear = [(14, -8), (33, -19), (22, -43), (-5, -61), (3, -39), (-12, -19), (-10, -9)]
    for i, p in enumerate(rear):
        face([pt(*p), pt(*rear[i - 1]), pt(12, -25, 9)], "steel", 1 if i in [2, 3] else 0)
    chain([pt(*p) for p in rear[1:4]], 1.8, "silver", 2)
    parts = [(21, 10), (28, 40), (46, 66), (72, 87), (-1, 101), (-73, 84), (-106, 65),
           (-62, 52), (-40, 39), (-31, 22), (-30, 10)]
    for i, (x, y) in enumerate(parts):
        a, b = pt(x, y), pt(*parts[i - 1])
        m = pt(-9, 52, 8)
        face([a, b, m], "silver" if i in [3, 4, 5, 6] else "steel")
        face([a, b, b - EYE*9, a - EYE*9], "steel", -1)
        if i in [4, 5, 6]:
            row = lambda k:a.lerp(b, k)
            face([a, b, b.lerp(m, .25) + EYE, a.lerp(m, .25) + EYE], "silver", 1)
            for j in range(6):
                q = row((j + .02)/6) + EYE*3
                face([q, row((j + 1)/6) + EYE*3, q.lerp(m, rng.uniform(.1, .54)) + EYE*4], "blood")
                if j%3 == 0:
                    tube(q, q - Y*rng.uniform(7, 28), 1.5, "blood", .45)
                r = q.lerp(m, rng.uniform(.24, .81)) + EYE*2
                bulb(r, 1 + rng.random()*2, rng.uniform(2, 5), 2, "blood", 5)
            tube(a + EYE*4, b + EYE*4, 1.2, "silver", shade=2)
        if i in [1, 2, 3, 7, 8, 9]:
            tube(a, b, 2, "silver", shade=1)
    for j in range(3):
        bulb(pt(-22 + j*16, 29, 9), 3, 3, 3, "brass", 6)
    return pt(-11, 98)


def arms(chest, lower, d, phase, wind):
    u = V((d.y, -d.x, 0))
    for s in [-1, 1]:
        shoulder = chest + V((s*76, 14 + 18*s, -3))
        grip = lower if s < 0 else lower + 139*d
        elbow = shoulder.lerp(grip, .51) + V((s*31, -44, -7))
        for i in range(7):
            cuff = shoulder + V((s*(9*i - 36), 11 - rng.random()*18, 25 - i*6))
            tail = chest + V((s*(93 + i*17) + wind, -190 + i*20 + rng.uniform(-3, 15), -20))
            tatters(cuff, tail, 22, "rag" if i%2 else "mantle", i + s*7, phase, -1)
        tube(shoulder, elbow, 37, "rag", 24)
        bulb(elbow, 24, 23, 23, "black", 8)
        for i in range(3):
            c = shoulder + V((s*16*i, -i*11, 4*i))
            rings(c, [(-18, 49 - 4*i, 42), (-14, 50 - 5*i, 40), (7, 37 - 3*i, 31),
                     (21, 13, 12)], "hood" if i == 0 else "mantle", 9)
            tube(c + V((-38, -8, 20)), c + V((28, -6, 39)), 1.6, "steel", n=5, shade=1)
            if i != 1:
                tube(c + V((s*28, 7, 9)), c + V((s*59, 26, 5)), 10, "steel", .5, 6)
        for i in range(4):
            a = shoulder + V((s*(12*i - 11), 18 - 3*i, 44))
            b = a + V((s*(35 + i*7) + wind, -63 - i*5, 0))
            tatters(a, b, 16, "mantle", i + 1, phase)
        tube(elbow, grip, 20, "steel", 12, 9, -1)
        for t, r, mat in [(.07, 24, "steel"), (.14, 24, "leather"), (.27, 21, "steel"),
                        (.66, 17, "leather"), (.71, 17, "brass")]:
            band(elbow, grip, t, .07, r, mat)
        buckle(elbow.lerp(grip, .17), elbow.lerp(grip, .21), 24)
        bulb(grip, 21, 17, 17, "leather", 8)
        for i in range(4):
            c = grip + d*(i*8 - 12) + EYE*14
            tube(c - u*13 - d*5, c + u*4, 4.55, "steel", 4, 7, 1)
            tube(c + u*4, c + u*12 - EYE*5, 4, "silver", 3, 6)
        tube(grip + EYE*17 - u*12 - d*11, grip + EYE*18 - u*3 + d*8, 6, "steel", 5, 8, 1)


def pose(i):
    # Reuse the same cloth cuts and blade chips for every animation sample.
    rng.seed(89)
    phase = i*tau/4
    breath = sin(phase)*6
    stride = step = wind = lean = heat = 0
    angle = 46 + sin(phase)*2
    lower = V((25, 147 + breath, 131))
    if 4 <= i < 12:
        phase = (i - 4)*tau/8
        stride, step = cos(phase), sin(phase)
        breath = -11 + 10*abs(step)
        lean = -11 + stride*5
        wind = 10
        angle += stride*4
        lower = V((19 + step*13, 143 + breath, 131))
    elif i >= 12:
        phase = (i - 12)*.86
        k = i - 12
        lean = [10, 20, 23, 12, -23, -42, -61, -42][k]
        breath = [-9, -16, -18, -21, -3, -26, -39, -29][k]
        angle = [51, 58, 67, 72, 121, 165, 198, 213][k]
        x, y = [(37, 152), (52, 163), (49, 177), (41, 191), (42, 151), (11, 145), (-4, 149), (-6, 159)][k]
        lower = V((x, y, 137))
        heat = 1
        wind = 15 if k < 4 else 62
    hip = V((lean*.26, 161 + breath*.45, 0))
    chest = V((lean + 2, 272 + breath, 0))
    neck = chest + V((-26 + lean*.24, 22 + sin(phase)*1.7, 14))
    legs(hip, stride, step)
    robe(hip, chest, phase, wind)
    d = V((cos(radians(angle)), sin(radians(angle)), 0))
    arms(chest, lower, d, phase, wind)
    stole(chest, hip, phase, wind)
    hood(neck)
    glow = noose(chest, phase, heat)
    blade = halberd(lower, d)
    return glow, blade


def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 12
    scene.cycles.use_denoising = False
    scene.render.threads_mode = "FIXED"
    scene.render.threads = 4
    scene.render.resolution_x = scene.render.resolution_y = 400
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.dither_intensity = 0
    scene.view_settings.view_transform = "Standard"
    cam = bpy.data.cameras.new("Last Rest isometric")
    cam.type = "ORTHO"
    cam.ortho_scale = 4/SCALE
    camera = bpy.data.objects.new("Hangman camera", cam)
    camera.rotation_euler = AXES
    camera.location = BASIS @ V((0, 1.10/SCALE, 10))
    scene.collection.objects.link(camera)
    scene.camera = camera
    mat = bpy.data.materials.new("Midnight enamel")
    nodes = mat.node_tree.nodes
    nodes.clear()
    attr = nodes.new("ShaderNodeAttribute")
    attr.attribute_name = "Moonlight"
    emit = nodes.new("ShaderNodeEmission")
    links = mat.node_tree.links
    links.new(attr.outputs["Color"], emit.inputs["Color"])
    links.new(emit.outputs[0], nodes.new("ShaderNodeOutputMaterial").inputs["Surface"])
    return scene, mat


def render(scene, mat, i):
    vertices.clear()
    faces.clear()
    paints.clear()
    def xy(v):
        return [round(200 + SCALE*v.x), round(310 - SCALE*v.y)]

    glow, blade = pose(i)
    mesh = bpy.data.meshes.new("Grim raiment")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    colors = mesh.color_attributes.new("Moonlight", "FLOAT_COLOR", "CORNER")
    colors.data.foreach_set("color", [c for f, p in zip(faces, paints) for _ in f for c in p])
    obj = bpy.data.objects.new("Hangman", mesh)
    scene.collection.objects.link(obj)
    obj.data.materials.append(mat)
    scene.render.filepath = str(WORK / f"pose{i}.png")
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.meshes.remove(mesh)
    return xy(glow), xy(blade)


def aseprite(*args):
    result = subprocess.run([ASE, "-b", *args], capture_output=True, text=True)
    if result.returncode:
        print(result.stdout, result.stderr)
    result.check_returncode()


def export(frames):
    temp = WORK / "Hangman.aseprite"
    flat = WORK / "flat.aseprite"
    sheet = WORK / "hangman.png"
    for generated in (temp, flat, sheet):
        generated.unlink(missing_ok=True)
    aseprite("--script-param", f"dir={WORK}", "--script-param", f"src={temp}",
             "--script", str(Path(__file__).with_suffix(".lua")))
    aseprite(str(flat), "--color-mode", "indexed", "--sheet-type", "rows",
             "--sheet-columns", "5", "--sheet", str(sheet))
    temp.replace(SRC)
    sheet.replace(ART / "hangman.png")
    meta = dict(cell=400, columns=5, pivot=[200, 310], height=215, idle=list(range(4)),
                walk=list(range(4, 12)), wind=list(range(12, 16)), strike=list(range(16, 20)),
                glow=[row[0] for row in frames], blade=[row[1] for row in frames])
    (ART / "hangman.js").write_text(
        "// Generated by tools/last-rest/hangman.py. Anchors in cell pixels.\n"
        "window.Hangman = " + json.dumps(meta) + ";\n", encoding="utf8", newline="\n"
    )


scene, material = setup()
preview = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
if preview:
    for index in preview:
        render(scene, material, int(index))
else:
    export([render(scene, material, i) for i in range(20)])
