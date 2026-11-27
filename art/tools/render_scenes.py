"""Render Brassheart Foundry backgrounds in Blender (Cycles): the foundry hall behind the reels.

Usage: python3 art/tools/render_scenes.py OUT_DIR [ids...]
ids: bg_base_land bg_base_port bg_pour_land bg_pour_port
The base hall is warm and calm; the Pour version runs hotter: more molten light and red haze.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
import blib as B  # noqa: E402

import bpy  # noqa: E402


def brick(name, base=(0.16, 0.06, 0.035), mortar=(0.03, 0.02, 0.015), scale=1.3):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bs = nt.nodes["Principled BSDF"]
    tex = nt.nodes.new("ShaderNodeTexBrick")
    tex.inputs["Color1"].default_value = (*base, 1)
    tex.inputs["Color2"].default_value = (base[0] * 0.7, base[1] * 0.7, base[2] * 0.7, 1)
    tex.inputs["Mortar"].default_value = (*mortar, 1)
    tex.inputs["Scale"].default_value = scale
    tex.inputs["Mortar Size"].default_value = 0.025
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    comb = nt.nodes.new("ShaderNodeCombineXYZ")
    add = nt.nodes.new("ShaderNodeMath")
    nt.links.new(tc.outputs["Object"], sep.inputs[0])
    nt.links.new(sep.outputs["X"], add.inputs[0])
    nt.links.new(sep.outputs["Y"], add.inputs[1])
    nt.links.new(add.outputs[0], comb.inputs["X"])
    nt.links.new(sep.outputs["Z"], comb.inputs["Y"])
    nt.links.new(comb.outputs[0], tex.inputs["Vector"])  # bricks lie horizontal on vertical walls
    nt.links.new(tex.outputs["Color"], bs.inputs["Base Color"])
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.4
    nt.links.new(tex.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bs.inputs["Normal"])
    bs.inputs["Roughness"].default_value = 0.8
    return m


def hall(pour=False):
    hot = 1.8 if pour else 1.0
    soot = B.plain("soot", (0.03, 0.022, 0.018), 0.7)
    brickm = brick("brick", (0.2, 0.075, 0.04) if pour else (0.15, 0.07, 0.045))
    iron = B.metal("iron", (0.1, 0.09, 0.085), 0.4)
    brass = B.patina_metal("brass", B.PAL["brass"], amount=0.25, rough=0.3)
    copper = B.metal("copper", B.PAL["copper"], 0.3)
    molten = B.molten("molten", 6 * hot, crust=0.35 if pour else 0.5, scale=3)
    glow = B.molten("glow", 9 * hot, crust=0.12, scale=2.5)
    lampm = B.emission("lamp", (1.0, 0.7, 0.35), 12)

    # back wall + floor + side walls
    B.box((60, 1, 30), loc=(0, 10, 8), mat=brickm)
    B.box((60, 30, 0.5), loc=(0, 0, -0.25), mat=iron)
    for sx in (-1, 1):
        B.box((1, 30, 30), loc=(sx * 16, 0, 8), rot=(0, 0, 0), mat=brickm)

    # central furnace: big domed kiln with a glowing mouth (it sits behind the reels; its glow frames them)
    B.cyl(5.2, 9, loc=(0, 8.5, 4.5), mat=brickm)
    B.sphere(5.2, loc=(0, 8.5, 9), scale=(1, 1, 0.7), mat=brickm)
    B.cyl(3.2, 0.6, loc=(0, 3.3, 3.6), rot=(math.pi / 2, 0, 0), mat=glow)
    B.torus(3.45, 0.35, loc=(0, 3.1, 3.6), rot=(math.pi / 2, 0, 0), mat=brass)
    for i in range(16):
        a = i * math.pi / 8
        B.sphere(0.14, loc=(3.45 * math.cos(a), 2.75, 3.6 + 3.45 * math.sin(a)), mat=copper)
    B.light("POINT", (0, 1.0, 3.6), 2500 * hot, (1.0, 0.32, 0.05), 2.5)

    # chimney pipes climbing to the roof
    for x in (-3.8, 3.8):
        B.cyl(0.7, 20, loc=(x, 7.5, 14), mat=copper)
        for z in (4, 8, 12):
            B.torus(0.72, 0.12, loc=(x, 7.5, z), mat=brass)

    # brick columns with brass bands, and arches between them
    for x in (-13, -8.5, 8.5, 13):
        B.box((1.6, 1.6, 22), loc=(x, 4, 10), mat=brickm)
        for z in (1, 6, 11):
            b = B.box((1.8, 1.8, 0.3), loc=(x, 4, z), mat=brass)
            B.bevel(b, 0.05, 2)
    for x0, x1 in ((-13, -8.5), (8.5, 13)):
        cx = (x0 + x1) / 2
        B.torus((x1 - x0) / 2, 0.5, loc=(cx, 4, 12), rot=(math.pi / 2, 0, 0), mat=brickm)

    # wall gears turning (half sunk into the side walls)
    B.gear(3.2, 0.5, 22, 0.35, hole=0.6, spokes=6, loc=(-10.8, 7.8, 7.5), rot=(math.pi / 2, 0, 0.2), mat=brass)
    B.gear(2.0, 0.5, 14, 0.3, hole=0.4, spokes=5, loc=(-7.2, 7.6, 10.4), rot=(math.pi / 2, 0, 0.0), mat=copper)
    B.gear(2.6, 0.5, 18, 0.32, hole=0.5, spokes=6, loc=(10.8, 7.8, 8.5), rot=(math.pi / 2, 0, 0.1), mat=brass)
    B.gear(1.5, 0.5, 12, 0.25, hole=0.3, spokes=0, loc=(8.0, 7.6, 5.6), rot=(math.pi / 2, 0, 0.0), mat=copper)

    # horizontal steam pipes along the back wall with valves and gauges
    for z, mat in ((1.6, copper), (2.3, brass)):
        B.cyl(0.22, 30, loc=(0, 9.3, z), rot=(0, math.pi / 2, 0), mat=mat)
    for x in (-11, -6.5, 6.5, 11):
        B.cyl(0.55, 0.2, loc=(x, 9.0, 3.4), rot=(math.pi / 2, 0, 0), mat=brass)
        B.cyl(0.47, 0.05, loc=(x, 8.85, 3.4), rot=(math.pi / 2, 0, 0), mat=B.plain("gface", (0.85, 0.78, 0.6), 0.5))
        B.cyl(0.08, 1.2, loc=(x, 9.2, 2.6), mat=brass)

    # molten channels on the floor running toward the camera
    for x in (-5.5, 5.5):
        B.box((0.9, 16, 0.12), loc=(x, -2, 0.02), mat=molten)
        for sx in (-0.6, 0.6):
            B.box((0.25, 16, 0.3), loc=(x + sx, -2, 0.12), mat=iron)
        B.light("AREA", (x, -2, 0.8), 500 * hot, (1.0, 0.28, 0.03), 2)

    # hanging chains and lamps
    for x, z in ((-11.5, 13), (11.5, 13), (-6.0, 15), (6.0, 15)):
        B.cyl(0.04, 8, loc=(x, 2.5, z + 4), mat=iron)
        B.cone(0.7, 0.15, 0.6, loc=(x, 2.5, z), mat=brass)
        B.sphere(0.25, loc=(x, 2.5, z - 0.35), mat=lampm)
        B.light("POINT", (x, 2.3, z - 0.7), 260, (1.0, 0.65, 0.3), 0.3)

    # crucibles and ingot stacks at the floor edges
    for x in (-12.5, 12.5):
        B.cone(0.9, 1.3, 1.8, loc=(x, -1, 0.9), mat=iron)
        B.cyl(1.15, 0.1, loc=(x, -1, 1.75), mat=molten)
        B.light("POINT", (x, -1.5, 2.6), 250 * hot, (1.0, 0.4, 0.1), 0.6)
    gold = B.metal("gold", B.PAL["gold"], 0.2)
    for x in (-9.5, 9.5):
        for k in range(3):
            for j in range(3 - k):
                b = B.box((0.9, 0.5, 0.35), loc=(x + (j - (2 - k) / 2) * 0.95, -3.5, 0.18 + k * 0.36), mat=gold)
                B.bevel(b, 0.05, 2)

    # sparks: tiny glowing streaks drifting up from the furnace and channels
    random.seed(11 if pour else 7)
    spark = B.emission("spark", (1.0, 0.3, 0.03), 6)
    for _ in range(90 if pour else 45):
        x = random.uniform(-14, 14)
        z = random.uniform(0.5, 16)
        y = random.uniform(-4, 6)
        s = random.uniform(0.015, 0.035)
        B.sphere(s, loc=(x, y, z), scale=(1, 1, random.uniform(1.2, 2.2)), mat=spark)

    # fill light so the hall reads, plus a cool rim from the roof
    B.light("AREA", (0, -10, 12), 2200, (1.0, 0.6, 0.35), 10)
    B.light("AREA", (0, 4, 20), 1800, (0.35, 0.5, 0.85), 14)
    if pour:
        B.light("AREA", (0, -6, -1), 2500, (1.0, 0.18, 0.02), 12)
    # roof: iron trusses so the portrait crop has something above the hall
    for y in (0, 4, 8):
        B.box((34, 0.5, 0.6), loc=(0, y, 18.5), mat=iron)
    for x in range(-15, 16, 3):
        b = B.box((0.35, 0.35, 6.5), loc=(x, 4, 18.5), rot=(math.pi / 2, 0.6 if x % 2 else -0.6, 0), mat=iron)
        _ = b
    B.box((60, 30, 0.5), loc=(0, 0, 21), mat=brickm)
    _ = soot


def post(path, pour):
    """Bloom, haze and vignette: cheap compositing in PIL instead of volumetrics."""
    import numpy as np
    from PIL import Image, ImageFilter

    im = Image.open(path).convert("RGB")
    a = np.asarray(im).astype(np.float32) / 255.0
    lum = a.max(axis=2)
    bright = np.clip((lum - 0.6) / 0.4, 0, 1)[..., None] * a
    bimg = Image.fromarray((bright * 255).astype(np.uint8))
    w = im.width
    bloom = np.zeros_like(a)
    for r, k in ((w / 200, 0.6), (w / 60, 0.5), (w / 18, 0.45)):
        bloom += np.asarray(bimg.filter(ImageFilter.GaussianBlur(r))).astype(np.float32) / 255.0 * k
    a = a + bloom
    h, ww = a.shape[:2]
    yy, xx = np.mgrid[0:h, 0:ww]
    # warm haze rising from the floor
    haze = np.clip(yy / h - 0.35, 0, 1) ** 1.5
    tint = np.array([1.0, 0.35, 0.08] if pour else [0.85, 0.4, 0.15])
    a = a + haze[..., None] * tint * (0.22 if pour else 0.12)
    d = np.sqrt(((xx - ww / 2) / (ww / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2)
    a = a * (1 - 0.55 * np.clip(d - 0.45, 0, 1) ** 1.3)[..., None]
    a = 1 - np.exp(-a * 1.35)  # soft shoulder instead of hard clipping
    if pour:
        a = a * np.array([1.08, 0.78, 0.62])
    g = a.mean(axis=2, keepdims=True)
    a = g + (a - g) * 1.35
    Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(path)


SIZES = {"land": (2039, 1000), "port": (1242, 2208)}


def render_bg(out, sid):
    _, kind, orient = sid.split("_")
    pour = kind == "pour"
    w, h = SIZES[orient]
    sc = B.reset((w, h), samples=24, transparent=False)
    sc.view_settings.exposure = 0.0
    B.world(strength=0.25, top=(0.15, 0.12, 0.14), bottom=(0.6, 0.2, 0.04))
    hall(pour)
    if orient == "land":
        B.camera(loc=(0, -17, 5.5), target=(0, 4, 5.8), lens=24)
    else:
        B.camera(loc=(0, -19, 6.5), target=(0, 4, 7.0), lens=19)
    path = os.path.join(out, sid + ".png")
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    post(path, pour)


if __name__ == "__main__":
    out = sys.argv[1]
    ids = sys.argv[2:] or ["bg_base_land", "bg_base_port", "bg_pour_land", "bg_pour_port"]
    os.makedirs(out, exist_ok=True)
    for sid in ids:
        render_bg(out, sid)
        print("rendered", sid, flush=True)
