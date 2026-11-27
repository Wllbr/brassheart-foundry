"""Render the Brassheart Foundry symbol set in Blender (Cycles).

Usage: python3 art/tools/render_symbols.py OUT_DIR [ids...]
Each symbol is modelled from primitives in code, lit with the house studio rig, and rendered to a
transparent 512x512 PNG. Camera looks along +Y, so the symbol faces -Y (the XZ plane is the screen).
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import blib as B  # noqa: E402

R90 = (math.pi / 2, 0, 0)  # rotate a Z-up primitive to face the camera


def badge(color, rim_mat=None):
    """Round enamel badge with a riveted brass rim (low pays)."""
    brass = rim_mat or B.metal("brass", B.PAL["brass"], 0.22)
    B.cyl(1.55, 0.22, loc=(0, 0.12, 0), rot=R90, mat=B.enamel("enamel", color))
    B.torus(1.6, 0.13, loc=(0, 0.0, 0), rot=R90, mat=brass)
    B.cyl(1.72, 0.3, loc=(0, 0.25, 0), rot=R90, mat=B.metal("iron", B.PAL["iron"], 0.45))
    for i in range(8):
        a = i * math.pi / 4 + math.pi / 8
        B.sphere(0.075, loc=(1.6 * math.cos(a), -0.13, 1.6 * math.sin(a)), mat=brass)
    return brass


def setup(cam_dist=12, ortho=4.4):
    B.reset((512, 512), samples=96)
    B.camera(loc=(0, -cam_dist, 0.0), ortho=ortho)
    B.studio(1.0)


# ---------------- low pays ----------------
def sym_L1():
    setup()
    badge(B.PAL["gas_blue"])
    steel = B.metal("steel", B.PAL["steel"], 0.18)
    dome = B.sphere(0.85, loc=(0, -0.05, 0), scale=(1, 0.55, 1), mat=steel)
    B.cyl(1.0, 0.12, loc=(0, -0.02, 0), rot=R90, mat=B.metal("steel2", (0.45, 0.46, 0.5), 0.3))
    return dome


def sym_L2():
    setup()
    badge(B.PAL["verdigris"])
    brass = B.metal("brass2", B.PAL["brass"], 0.2)
    B.cyl(1.0, 0.3, loc=(0, -0.1, 0), rot=R90, mat=brass)
    B.cyl(0.85, 0.05, loc=(0, -0.26, 0), rot=R90, mat=B.plain("face", (0.85, 0.8, 0.68), 0.5))
    ink = B.plain("ink", (0.03, 0.02, 0.02), 0.5)
    for i in range(9):
        a = math.radians(225 - i * 33.75)
        B.box((0.04, 0.02, 0.16), loc=(0.68 * math.cos(a), -0.3, 0.68 * math.sin(a)), rot=(0, -a + math.pi / 2, 0), mat=ink)
    red = B.enamel("redz", B.PAL["red"])
    B.box((0.4, 0.02, 0.06), loc=(0.45, -0.3, -0.3), rot=(0, math.radians(35), 0), mat=red)
    B.box((0.07, 0.03, 0.72), loc=(0.17, -0.33, 0.2), rot=(0, math.radians(-40), 0), mat=ink)
    B.cyl(0.09, 0.08, loc=(0, -0.34, 0), rot=R90, mat=brass)
    B.cyl(0.88, 0.08, loc=(0, -0.34, 0), rot=R90, mat=B.glass("glass"))


def sym_L3():
    setup()
    badge(B.PAL["violet"])
    steel = B.metal("chrome", (0.8, 0.81, 0.85), 0.14)
    ang = math.radians(45)
    d = (math.sin(ang), math.cos(ang))  # handle direction in XZ
    handle = B.box((0.3, 0.16, 1.7), loc=(0, -0.22, 0), rot=(0, ang, 0), mat=steel)
    B.bevel(handle, 0.07, 4)
    hx, hz = 0.82 * d[0], 0.82 * d[1]
    head = B.cyl(0.46, 0.2, loc=(hx, -0.22, hz), rot=R90, mat=steel)
    jaw = B.box((0.36, 0.8, 0.8), loc=(hx + 0.32 * d[0], -0.22, hz + 0.32 * d[1]), rot=(0, ang, 0))
    B.bool_cut(head, jaw)
    B.bevel(head, 0.03, 3)
    ring = B.cyl(0.36, 0.2, loc=(-hx, -0.22, -hz), rot=R90, mat=steel)
    B.bool_cut(ring, B.cyl(0.17, 1.0, loc=(-hx, -0.22, -hz), rot=R90))
    B.bevel(ring, 0.03, 3)


def sym_L4():
    setup()
    badge(B.PAL["brown"])
    red = B.enamel("redwheel", B.PAL["red"], 0.15)
    B.torus(0.95, 0.12, loc=(0, -0.25, 0), rot=R90, mat=red)
    for i in range(5):
        a = i * 2 * math.pi / 5 + math.pi / 2
        B.cyl(0.07, 0.9, loc=(0.47 * math.cos(a), -0.25, 0.47 * math.sin(a)), rot=(0, -a + math.pi / 2, 0), mat=red)
    brass = B.metal("brasshub", B.PAL["brass"], 0.2)
    B.cyl(0.25, 0.3, loc=(0, -0.28, 0), rot=R90, mat=brass)
    B.cyl(0.12, 0.2, loc=(0, -0.45, 0), rot=R90, mat=brass)


# ---------------- high pays ----------------
def sym_H1():
    """Mechanical brass heart with a molten core showing through a glass porthole."""
    setup()
    brass = B.patina_metal("heartbrass", B.PAL["brass"], amount=0.18, rough=0.25)
    copper = B.metal("heartcopper", B.PAL["copper"], 0.25)
    # heart: pillowy extruded heart outline, lying in XZ facing the camera
    B.slab(B.heart_outline(1.75), 0.5, loc=(0, 0.05, -0.05), rot=R90, mat=brass, bev=0.08, seg=4)
    B.pillow(B.heart_outline(1.72), 0.55, loc=(0, -0.19, -0.05), rot=R90, mat=brass)
    B.slab(B.heart_outline(1.9), 0.3, loc=(0, 0.35, -0.08), rot=R90, mat=B.metal("hback", B.PAL["iron"], 0.4), bev=0.08, seg=3)
    # seams: copper rivet band down the middle
    for i in range(6):
        B.sphere(0.06, loc=(-0.95 + 0.38 * i, -0.6, 0.95 - 0.06 * abs(i - 2.5)), mat=copper)
    # porthole with molten core
    B.torus(0.48, 0.09, loc=(0, -0.74, 0.15), rot=R90, mat=copper)
    B.cyl(0.46, 0.3, loc=(0, -0.6, 0.15), rot=R90, mat=B.molten("core", 14, crust=0.3, scale=7))
    B.cyl(0.47, 0.03, loc=(0, -0.77, 0.15), rot=R90, mat=B.glass("hglass", (1, 0.9, 0.8)))
    for i in range(8):
        a = i * math.pi / 4
        B.sphere(0.05, loc=(0.48 * math.cos(a), -0.82, 0.15 + 0.48 * math.sin(a)), mat=brass)
    # pipes on top
    B.cyl(0.13, 0.8, loc=(-0.55, 0.05, 1.5), mat=copper)
    B.cyl(0.11, 0.65, loc=(0.6, 0.05, 1.45), rot=(0, math.radians(20), 0), mat=copper)
    B.torus(0.15, 0.05, loc=(-0.55, 0.05, 1.9), mat=brass)
    B.light("POINT", (0, -1.3, 0.15), 40, (1, 0.5, 0.15), 0.3)


def sym_H2():
    """Brass gas lantern with a bright flame."""
    setup()
    brass = B.patina_metal("lbrass", B.PAL["brass"], amount=0.12, rough=0.22)
    iron = B.metal("liron", B.PAL["iron"], 0.4)
    B.cyl(0.85, 0.25, loc=(0, 0, -1.35), mat=brass)
    B.cyl(0.7, 0.15, loc=(0, 0, -1.15), mat=iron)
    B.cyl(0.62, 1.7, loc=(0, 0, -0.25), mat=B.glass("lglass", (1, 0.92, 0.75), 0.05), verts=8)
    for i in range(8):
        a = i * math.pi / 4 + math.pi / 8
        B.box((0.06, 0.06, 1.75), loc=(0.62 * math.cos(a), 0.62 * math.sin(a), -0.25), mat=brass)
    B.cone(0.9, 0.2, 0.6, loc=(0, 0, 0.9), mat=brass, verts=8)
    B.cyl(0.25, 0.2, loc=(0, 0, 1.28), mat=brass)
    B.torus(0.4, 0.07, loc=(0, 0, 1.68), rot=R90, mat=iron)
    flame = B.sphere(0.28, loc=(0, 0, -0.3), scale=(1, 1, 2.0), mat=B.emission("flame", (1.0, 0.62, 0.2), 30))
    B.sphere(0.13, loc=(0, -0.05, -0.45), scale=(1, 1, 1.6), mat=B.emission("flamecore", (1.0, 0.95, 0.8), 60))
    B.light("POINT", (0, 0, -0.3), 200, (1, 0.6, 0.25), 0.2)
    return flame


def sym_H3():
    """Twin steam pistons in a riveted copper housing."""
    setup()
    copper = B.metal("pcopper", B.PAL["copper"], 0.25)
    chrome = B.metal("pchrome", (0.86, 0.87, 0.9), 0.08, 0.03)
    iron = B.metal("piron", B.PAL["iron"], 0.45)
    hous = B.box((2.6, 1.1, 0.9), loc=(0, 0, -1.0), mat=copper)
    B.bevel(hous, 0.12, 4)
    for x in (-0.6, 0.6):
        B.cyl(0.36, 1.6, loc=(x, 0, 0.1), mat=chrome)
        B.cyl(0.46, 0.25, loc=(x, 0, -0.55), mat=iron)
        B.cyl(0.2, 0.5, loc=(x, 0, 1.1), mat=chrome)
        B.cyl(0.32, 0.18, loc=(x, 0, 1.4), mat=copper)
    brass = B.metal("pbrass", B.PAL["brass"], 0.2)
    for x in (-1.1, -0.4, 0.4, 1.1):
        for z in (-0.72, -1.28):
            B.sphere(0.06, loc=(x, -0.56, z), mat=brass)
    B.cyl(0.13, 2.0, loc=(0, -0.2, 0.5), rot=(0, math.pi / 2, 0), mat=copper)


def sym_H4():
    """Big copper gear with a brass gear meshed behind."""
    setup()
    copper = B.patina_metal("gcopper", B.PAL["copper"], amount=0.15, rough=0.25)
    brass = B.metal("gbrass", B.PAL["brass"], 0.22)
    B.gear(1.55, 0.4, 16, 0.22, hole=0.28, spokes=5, loc=(-0.15, 0, 0.1), rot=R90, mat=copper)
    B.gear(0.85, 0.3, 10, 0.17, hole=0.15, spokes=0, loc=(1.2, 0.35, -1.05), rot=R90, mat=brass)
    B.cyl(0.33, 0.55, loc=(-0.15, -0.1, 0.1), rot=R90, mat=brass)
    B.cyl(0.16, 0.6, loc=(-0.15, -0.2, 0.1), rot=R90, mat=B.metal("giron", B.PAL["iron"], 0.4))


# ---------------- specials ----------------
def sym_W():
    setup()
    gold = B.metal("wgold", B.PAL["gold"], 0.15, 0.05)
    hot = B.emission("whot", (1.0, 0.42, 0.06), 2.2)
    g = B.gear(1.7, 0.45, 12, 0.3, hole=0, spokes=0, loc=(0, 0.1, 0), rot=R90, mat=gold)
    B.torus(1.42, 0.06, loc=(0, -0.13, 0), rot=R90, mat=hot)
    B.cyl(1.2, 0.2, loc=(0, -0.08, 0), rot=R90, mat=B.metal("wiron", (0.06, 0.03, 0.02), 0.35))
    B.text3d("WILD", 0.78, 0.12, 0.025, loc=(0, -0.3, -0.05), mat=gold, spacing=0.95)
    return g


def _ingot(mat_top, mat_side, glow=True):
    import bpy
    import bmesh

    bm = bmesh.new()
    w0, d0, w1, d1, h = 1.6, 0.8, 1.15, 0.5, 0.8
    pts = [(-w0, -d0, -h / 2), (w0, -d0, -h / 2), (w0, d0, -h / 2), (-w0, d0, -h / 2),
           (-w1, -d1, h / 2), (w1, -d1, h / 2), (w1, d1, h / 2), (-w1, d1, h / 2)]
    v = [bm.verts.new(p) for p in pts]
    for f in ((0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)):
        bm.faces.new([v[i] for i in f])
    me = bpy.data.meshes.new("ingot")
    bm.to_mesh(me)
    ob = bpy.data.objects.new("ingot", me)
    bpy.context.scene.collection.objects.link(ob)
    ob.data.materials.append(mat_side)
    ob.data.materials.append(mat_top)
    for p in ob.data.polygons:
        p.material_index = 1 if p.normal.z > 0.9 else 0
    B.bevel(ob, 0.09, 4)
    B.smooth(ob, 50)
    ob.rotation_euler = (math.radians(58), 0, math.radians(0))
    return ob


def sym_I(variant="bronze"):
    setup()
    if variant == "bronze":
        side = B.metal("bside", (0.55, 0.24, 0.1), 0.26)
        top = B.metal("btop", (0.7, 0.33, 0.15), 0.16, 0.04)
    elif variant == "silver":
        side = B.metal("sside", (0.8, 0.82, 0.86), 0.18)
        top = B.metal("stop", (0.9, 0.92, 0.95), 0.1, 0.02)
    else:
        side = B.metal("gside", B.PAL["gold"], 0.15)
        top = B.metal("gtop", (1.0, 0.86, 0.5), 0.08, 0.02)
    ob = _ingot(top, side)
    ob.scale = (1.05, 1.05, 1.05)
    if True:
        B.light("AREA", (0, -3, 3), 250, (1, 0.9, 0.8), 3)
    return ob


def sym_CR():
    """Crucible tipping molten metal: the Pour trigger."""
    import bpy

    setup()
    iron = B.metal("ciron", (0.12, 0.1, 0.09), 0.4)
    purple = B.enamel("cpurple", (0.38, 0.08, 0.6))
    brass = B.metal("cbrass", B.PAL["brass"], 0.2)
    hot = B.molten("cm", 12, 0.3, 5)
    parts = []
    body = B.cone(0.72, 1.05, 1.6, mat=iron)
    B.bool_cut(body, B.cone(0.6, 0.93, 1.6, loc=(0, 0, 0.12)))
    parts.append(body)
    parts.append(B.cyl(0.9, 0.05, loc=(0, 0, 0.5), mat=hot))
    parts.append(B.torus(1.06, 0.07, loc=(0, 0, 0.8), mat=brass))
    for z in (-0.15, 0.25):
        parts.append(B.torus(0.86 + 0.1 * (z + 0.15) / 0.4, 0.06, loc=(0, 0, z), mat=purple))
    for sx in (-1, 1):
        parts.append(B.torus(0.22, 0.05, loc=(sx * 1.02, 0, 0.1), rot=(math.pi / 2, 0, 0), mat=brass))
    piv = bpy.data.objects.new("piv", None)
    bpy.context.scene.collection.objects.link(piv)
    for o in parts:
        o.parent = piv
    piv.location = (-0.55, 0, 0.35)
    piv.rotation_euler = (0.5, math.radians(48), 0)
    stream_mat = B.molten("cstream", 14, 0.15, 8)
    pts = [(0.55, -0.4, 0.2), (0.85, -0.4, 0.02), (0.98, -0.35, -0.5), (1.0, -0.3, -1.05), (1.0, -0.25, -1.45)]
    B.tube(pts, 0.18, radii=[1.2, 0.9, 0.7, 0.6, 0.75], mat=stream_mat)
    B.sphere(0.6, loc=(1.0, -0.2, -1.6), scale=(1.4, 1, 0.25), mat=stream_mat)
    B.light("POINT", (0.9, -1.0, -1.2), 120, (1, 0.4, 0.1), 0.4)
    B.light("POINT", (-0.3, -1.4, 0.9), 60, (1, 0.4, 0.1), 0.4)


def sym_HM():
    """Forge hammer: brass head with one glowing hot face, leather-wrapped handle."""
    setup()
    brass = B.patina_metal("hbrass", B.PAL["brass"], amount=0.1, rough=0.2)
    iron = B.metal("hiron", (0.16, 0.15, 0.15), 0.3)
    wood = B.plain("hwood", (0.35, 0.16, 0.06), 0.45)
    leather = B.plain("hleather", (0.2, 0.08, 0.04), 0.6)
    copper = B.metal("hband", B.PAL["copper"], 0.25)
    ang = math.radians(40)
    d = (math.sin(ang), math.cos(ang))
    n = (-d[1], d[0])  # head axis, perpendicular to handle
    hc = (0.35, 0.55)
    B.cyl(0.15, 3.0, loc=(hc[0] - 1.35 * d[0], 0, hc[1] - 1.35 * d[1]), rot=(0, ang, 0), mat=wood)
    B.cyl(0.18, 1.1, loc=(hc[0] - 2.2 * d[0], 0, hc[1] - 2.2 * d[1]), rot=(0, ang, 0), mat=leather)
    for k in (-0.5, 0.5):
        t = 2.2 - k
        B.torus(0.18, 0.04, loc=(hc[0] - t * d[0], 0, hc[1] - t * d[1]), rot=(0, ang, 0), mat=copper)
    head = B.box((0.85, 0.8, 2.1), loc=(hc[0], 0, hc[1]), rot=(0, ang - math.pi / 2, 0), mat=brass)
    B.bevel(head, 0.12, 4)
    for sgn, mat in ((1, iron), (-1, B.molten("hhot", 12, crust=0.25, scale=6))):
        B.cyl(0.5, 0.22, loc=(hc[0] + sgn * 1.1 * n[0], 0, hc[1] + sgn * 1.1 * n[1]), rot=(0, ang - math.pi / 2, 0), mat=mat)
    for k in (-0.55, 0.55):
        B.box((0.95, 0.85, 0.1), loc=(hc[0] + k * n[0], 0, hc[1] + k * n[1]), rot=(0, ang - math.pi / 2, 0), mat=copper)
    hot = (hc[0] - 1.25 * n[0], hc[1] - 1.25 * n[1])
    B.light("POINT", (hot[0], -0.8, hot[1]), 80, (1, 0.45, 0.1), 0.3)
    emb = B.emission("hember", (1.0, 0.25, 0.02), 3)
    import random

    random.seed(5)
    for _i in range(14):
        r = random.uniform(0.25, 1.0)
        a = random.uniform(-0.9, 0.9) + math.atan2(-n[1], -n[0])
        B.sphere(random.uniform(0.025, 0.06), loc=(hot[0] + r * math.cos(a), -0.3, hot[1] + r * math.sin(a)), mat=emb)


def sym_BL():
    """Forge bellows seen from the front: teardrop board, leather pleats, brass nozzle, ember puff."""
    setup()
    wood = B.plain("bwood", (0.36, 0.15, 0.06), 0.4)
    leather = B.plain("bleather", (0.16, 0.07, 0.035), 0.55)
    brass = B.patina_metal("bbrass", B.PAL["brass"], amount=0.1, rough=0.2)
    copper = B.metal("bcopper", B.PAL["copper"], 0.25)
    # teardrop outline in local XY (point at -Y), rounded top
    pts = []
    for i in range(72):
        t = 2 * math.pi * i / 72
        w = 1.05 * (0.25 + 0.75 * (1 + math.cos(t)) / 2) ** 0.8
        pts.append((w * math.sin(t), 0.25 + 1.0 * math.cos(t) - 0.55 * (1 - math.cos(t)) / 2))
    tilt = math.radians(-28)
    rot = (math.pi / 2, tilt, 0)
    c = (-0.15, 0.2)
    B.slab(pts, 0.16, loc=(c[0], -0.25, c[1]), rot=rot, mat=wood, bev=0.06, seg=4)
    for k in range(4):
        sc = 0.95 if k % 2 else 1.0
        B.slab([(x * sc, y * sc) for x, y in pts], 0.1, loc=(c[0], -0.08 + 0.1 * k, c[1]), rot=rot, mat=leather, bev=0.04, seg=3)
    B.slab(pts, 0.14, loc=(c[0], 0.38, c[1]), rot=rot, mat=wood, bev=0.05, seg=3)
    B.gear(0.42, 0.08, 10, 0.08, hole=0.12, spokes=0, loc=(c[0], -0.36, c[1] + 0.3), rot=R90, mat=brass)

    def to_world(x, y):  # local outline point -> XZ after the tilt about Y
        return (c[0] + x * math.cos(tilt) + y * math.sin(tilt), c[1] - x * math.sin(tilt) + y * math.cos(tilt))

    for i in range(7):
        t = 2 * math.pi * (i + 0.5) / 7
        w = 0.8 * (0.25 + 0.75 * (1 + math.cos(t)) / 2) ** 0.8
        x, z = to_world(w * math.sin(t), 0.25 + 0.78 * math.cos(t) - 0.42 * (1 - math.cos(t)) / 2)
        B.sphere(0.045, loc=(x, -0.36, z), mat=copper)
    for off in (-0.28, 0.28):
        x, z = to_world(off, 1.55)
        B.cyl(0.09, 0.9, loc=(x, 0.05, z), rot=(0, tilt, 0), mat=wood)
        x2, z2 = to_world(off, 2.0)
        B.sphere(0.13, loc=(x2, 0.05, z2), mat=brass)
    tx, tz = to_world(0, -1.05)
    nx, nz = to_world(0, -1.45)
    B.cone(0.24, 0.07, 0.9, loc=(nx, 0, nz), rot=(0, math.pi + tilt, 0), mat=brass)
    B.torus(0.24, 0.05, loc=(tx, 0, tz), rot=(0, tilt, 0), mat=copper)
    emb = B.emission("bember", (1.0, 0.25, 0.02), 3)
    import random

    random.seed(3)
    ex, ez = to_world(0, -2.1)
    for _i in range(16):
        B.sphere(random.uniform(0.03, 0.07), loc=(ex + random.uniform(-0.45, 0.45), -0.3, ez + random.uniform(-0.45, 0.35)), mat=emb)


SYMBOLS = {
    "sym_L1": sym_L1, "sym_L2": sym_L2, "sym_L3": sym_L3, "sym_L4": sym_L4,
    "sym_H1": sym_H1, "sym_H2": sym_H2, "sym_H3": sym_H3, "sym_H4": sym_H4,
    "sym_W": sym_W, "sym_CR": sym_CR, "sym_HM": sym_HM, "sym_BL": sym_BL,
    "sym_I_bronze": lambda: sym_I("bronze"), "sym_I_silver": lambda: sym_I("silver"), "sym_I_gold": lambda: sym_I("gold"),
}

if __name__ == "__main__":
    out = sys.argv[1]
    ids = sys.argv[2:] or list(SYMBOLS)
    os.makedirs(out, exist_ok=True)
    for sid in ids:
        SYMBOLS[sid]()
        B.render(os.path.join(out, sid + ".png"))
        print("rendered", sid, flush=True)
