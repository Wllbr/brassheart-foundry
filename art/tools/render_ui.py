"""Render Brassheart Foundry UI art in Blender (Cycles): reel frame, logo, win plaques, coin spin, loading bar.

Usage: python3 art/tools/render_ui.py OUT_DIR [ids...]
ids: ui_frame ui_logo win_nice win_big win_huge win_mega win_max coin ui_bar
"""
import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import blib as B  # noqa: E402

import bpy  # noqa: E402

R90 = (math.pi / 2, 0, 0)
FONT = os.path.join(os.path.dirname(__file__), "..", "fonts", "AlfaSlabOne-Regular.ttf")


def setup(w, h, ortho, center=(0, 0), samples=96):
    sc = B.reset((w, h), samples=samples)
    B.camera(loc=(center[0], -20, center[1]), target=(center[0], 0, center[1]), ortho=ortho)
    B.studio(2.2, key=1400, under=700, rim=900)
    return sc


def frame_box(w, h, bw, depth, loc, mat, bev=0.1):
    """A rectangular picture-frame ring: outer w x h, border width bw."""
    outer = B.box((w, depth, h), loc=loc, mat=mat)
    inner = B.box((w - 2 * bw, depth * 3, h - 2 * bw), loc=loc)
    B.bool_cut(outer, inner)
    B.bevel(outer, bev, 4)
    return outer


# ---------------- reel frame ----------------
# window (where the 5x3 reels sit) is 12 x 7.2 units, centred at the origin. 1 unit = 100 px.
FRAME = {"w": 16.4, "h": 12.0, "cz": 0.4, "win_w": 12.0, "win_h": 7.2}


def ui_frame():
    F = FRAME
    setup(int(F["w"] * 100), int(F["h"] * 100), F["w"], (0, F["cz"]), samples=80)
    brass = B.patina_metal("fbrass", B.PAL["brass"], amount=0.2, rough=0.25)
    copper = B.metal("fcopper", B.PAL["copper"], 0.25)
    iron = B.metal("firon", (0.07, 0.06, 0.055), 0.45)
    panel = B.plain("fpanel", (0.012, 0.008, 0.007), 0.7, metallic=0.2)
    hot = B.molten("fhot", 10, crust=0.3, scale=6)
    W, H = F["win_w"], F["win_h"]
    # reel panel behind the symbols, with brass column dividers
    B.box((W + 0.2, 0.2, H + 0.2), loc=(0, 0.5, 0), mat=panel)
    for x in (-3.6, -1.2, 1.2, 3.6):
        b = B.box((0.06, 0.1, H), loc=(x, 0.38, 0), mat=B.metal("fdiv", B.PAL["brass"], 0.3))
        _ = b
    # main frame: brass outer molding, iron middle, copper inner lip
    frame_box(W + 2.2, H + 2.2, 1.1, 0.7, (0, 0, 0), brass, 0.18)
    frame_box(W + 0.7, H + 0.7, 0.42, 0.5, (0, -0.25, 0), iron, 0.08)
    frame_box(W + 0.3, H + 0.3, 0.2, 0.4, (0, -0.4, 0), copper, 0.06)
    # rivets around the brass molding
    for i in range(29):
        x = -W / 2 - 0.55 + i * (W + 1.1) / 28
        for z in (H / 2 + 0.55, -H / 2 - 0.55):
            B.sphere(0.09, loc=(x, -0.42, z), mat=copper)
    for i in range(1, 17):
        z = -H / 2 - 0.55 + i * (H + 1.1) / 17
        for x in (W / 2 + 0.55, -W / 2 - 0.55):
            B.sphere(0.09, loc=(x, -0.42, z), mat=copper)
    # corner gears
    for sx in (-1, 1):
        for sz in (-1, 1):
            B.gear(1.0, 0.35, 12, 0.18, hole=0.25, spokes=0, loc=(sx * (W / 2 + 1.0), -0.5, sz * (H / 2 + 1.0)), rot=R90, mat=brass)
            B.cyl(0.3, 0.5, loc=(sx * (W / 2 + 1.0), -0.6, sz * (H / 2 + 1.0)), rot=R90, mat=copper)
    # side pipes with valves
    for sx in (-1, 1):
        B.cyl(0.22, H + 1.6, loc=(sx * (W / 2 + 1.42), 0.2, 0), mat=copper)
        for z in (-2.2, 0, 2.2):
            B.torus(0.25, 0.07, loc=(sx * (W / 2 + 1.42), 0.2, z), mat=brass)
    # top crest: arched plate with a molten heart porthole
    crest = [(math.cos(t) * 2.6, math.sin(t) * 1.6) for t in [i * math.pi / 40 for i in range(41)]]
    crest += [(-2.6, -0.3), (2.6, -0.3)]
    B.slab(crest, 0.5, loc=(0, -0.1, H / 2 + 0.9), rot=R90, mat=brass, bev=0.1, seg=4)
    B.slab([(x * 0.9, y * 0.9) for x, y in crest], 0.3, loc=(0, -0.4, H / 2 + 0.95), rot=R90, mat=iron, bev=0.04, seg=2)
    heart = B.heart_outline(0.95)
    B.slab(heart, 0.25, loc=(0, -0.55, H / 2 + 1.55), rot=R90, mat=copper, bev=0.04, seg=3)
    B.pillow(B.heart_outline(0.88), 0.3, loc=(0, -0.68, H / 2 + 1.55), rot=R90, mat=hot)
    B.light("POINT", (0, -1.5, H / 2 + 1.5), 60, (1, 0.4, 0.1), 0.3)
    # bottom nameplate
    plate = B.box((4.2, 0.4, 0.8), loc=(0, -0.45, -H / 2 - 0.62), mat=iron)
    B.bevel(plate, 0.1, 3)
    for x in (-1.9, 1.9):
        B.sphere(0.1, loc=(x, -0.68, -H / 2 - 0.62), mat=brass)
    B.text3d("BRASSHEART FOUNDRY", 0.42, 0.05, 0.01, loc=(0, -0.7, -H / 2 - 0.64), mat=brass, font=FONT)


# ---------------- logo ----------------
def ui_logo():
    setup(1600, 900, 16, (0, 0.2))
    gold = B.metal("lgold", B.PAL["gold"], 0.14, 0.04)
    copper = B.metal("lcopper", B.PAL["copper"], 0.2)
    iron = B.metal("liron", (0.05, 0.03, 0.025), 0.4)
    brass = B.patina_metal("lbrass", B.PAL["brass"], amount=0.15, rough=0.22)
    hot = B.molten("lhot", 12, crust=0.3, scale=5)
    # big gear behind the title
    B.gear(3.6, 0.4, 24, 0.4, hole=0.8, spokes=6, loc=(0, 1.2, 0.6), rot=R90, mat=B.metal("lgear", (0.42, 0.2, 0.1), 0.3))
    # BRASSHEART: gold letters on a dark offset outline
    t = B.text3d("BRASSHEART", 2.3, 0.35, 0.05, loc=(0, -0.6, 1.1), mat=gold, font=FONT, spacing=0.98)
    o = B.text3d("BRASSHEART", 2.3, 0.2, 0.0, loc=(0, -0.2, 1.1), mat=iron, font=FONT, spacing=0.98)
    o.data.offset = 0.09
    _ = t
    # FOUNDRY on a riveted iron banner
    ban = B.box((8.6, 0.4, 1.55), loc=(0, -0.35, -1.25), mat=iron)
    B.bevel(ban, 0.15, 4)
    frame_box(8.9, 1.85, 0.16, 0.45, (0, -0.4, -1.25), copper, 0.05)
    for x in (-4.1, 4.1):
        B.sphere(0.12, loc=(x, -0.68, -1.25), mat=brass)
    B.text3d("FOUNDRY", 1.25, 0.2, 0.03, loc=(0, -0.75, -1.27), mat=copper, font=FONT, spacing=1.25)
    # molten heart badge between the words
    B.slab(B.heart_outline(0.75), 0.3, loc=(0, -0.7, -0.15), rot=R90, mat=gold, bev=0.05, seg=3)
    B.pillow(B.heart_outline(0.66), 0.3, loc=(0, -0.86, -0.15), rot=R90, mat=hot)
    B.light("POINT", (0, -2, -0.2), 90, (1, 0.4, 0.1), 0.3)
    # banner tails
    for sx in (-1, 1):
        tail = [(0, 0.75), (1.4, 0.75), (1.0, 0), (1.4, -0.75), (0, -0.75)]
        B.slab([(sx * x, y) for x, y in tail], 0.3, loc=(sx * 4.3, -0.15, -1.25), rot=R90, mat=B.enamel("lred", (0.45, 0.06, 0.03)), bev=0.04, seg=2)


# ---------------- win plaques ----------------
TIERS = {
    "win_nice": ("NICE WIN", (0.12, 0.3, 0.32), 0.0),
    "win_big": ("BIG WIN", (0.32, 0.1, 0.05), 0.6),
    "win_huge": ("HUGE WIN", (0.06, 0.2, 0.45), 1.0),
    "win_mega": ("MEGA WIN", (0.45, 0.04, 0.04), 1.4),
    "win_max": ("MAX WIN", (0.3, 0.04, 0.5), 2.0),
}


def win_plaque(sid):
    text, enamel_col, heat = TIERS[sid]
    setup(1400, 640, 14, (0, 0.2))
    gold = B.metal("pgold", B.PAL["gold"], 0.12, 0.04)
    brass = B.patina_metal("pbrass", B.PAL["brass"], amount=0.15, rough=0.22)
    iron = B.metal("piron", (0.05, 0.03, 0.025), 0.4)
    enamel = B.enamel("penamel", enamel_col)
    # plaque: stretched hexagon in enamel with brass rim
    hexa = [(-5.6, 0), (-4.7, 1.45), (4.7, 1.45), (5.6, 0), (4.7, -1.45), (-4.7, -1.45)]
    B.slab([(x * 1.06, y * 1.12) for x, y in hexa], 0.45, loc=(0, 0.1, 0), rot=R90, mat=brass, bev=0.12, seg=4)
    B.slab(hexa, 0.3, loc=(0, -0.2, 0), rot=R90, mat=enamel, bev=0.06, seg=3)
    for x in (-4.3, -2.2, 0, 2.2, 4.3):
        for z in (1.36, -1.36):
            B.sphere(0.1, loc=(x, -0.42, z), mat=gold)
    # gears behind both ends, bigger with the tier
    r = 1.6 + 0.25 * heat
    for sx in (-1, 1):
        B.gear(r, 0.35, 14, 0.25, hole=0.3, spokes=5, loc=(sx * 5.6, 0.5, 0.2), rot=R90, mat=brass)
    if heat >= 1.0:
        # crown crest for HUGE and above
        crest = [(math.cos(t) * 1.6, math.sin(t) * 1.0) for t in [i * math.pi / 30 for i in range(31)]]
        B.slab(crest, 0.4, loc=(0, 0.0, 1.45), rot=R90, mat=brass, bev=0.08, seg=3)
        B.slab(B.heart_outline(0.55), 0.25, loc=(0, -0.3, 1.95), rot=R90, mat=gold, bev=0.04, seg=3)
        B.pillow(B.heart_outline(0.5), 0.22, loc=(0, -0.43, 1.95), rot=R90, mat=B.molten("phot", 12, crust=0.3, scale=5))
    o = B.text3d(text, 1.75, 0.15, 0.0, loc=(0, -0.3, -0.1), mat=iron, font=FONT, spacing=1.02)
    o.data.offset = 0.07
    B.text3d(text, 1.75, 0.3, 0.04, loc=(0, -0.6, -0.1), mat=gold, font=FONT, spacing=1.02)
    if heat:
        B.light("AREA", (0, -3, -3), 300 * heat, (1, 0.35, 0.06), 6)


# ---------------- coin spin ----------------
def coin(out):
    frames = 12
    for f in range(frames):
        setup(160, 160, 2.6, samples=48)
        gold = B.metal("cgold", B.PAL["gold"], 0.16, 0.05)
        rim = B.metal("crim", (1.0, 0.7, 0.3), 0.2)
        piv = bpy.data.objects.new("piv", None)
        bpy.context.scene.collection.objects.link(piv)
        parts = [B.cyl(1.0, 0.16, rot=R90, mat=gold), B.torus(0.98, 0.07, rot=R90, mat=rim)]
        for sy in (-1, 1):
            parts.append(B.slab(B.heart_outline(0.55), 0.06, loc=(0, sy * 0.08, -0.03), rot=R90, mat=rim, bev=0.02, seg=2))
        for p in parts:
            p.parent = piv
        piv.rotation_euler = (0, 0, f * math.pi / frames)
        path = os.path.join(out, "coin_%02d.png" % f)
        B.render(path)


# ---------------- loading bar ----------------
def ui_bar(out):
    # three layers the SDK's LoadingProgress stacks: background, fill (cropped by progress), frame
    w, h = 984, 173
    for part in ("bg", "fill", "frame"):
        setup(w, h, 9.84, samples=64)
        if part == "bg":
            b = B.box((9.0, 0.3, 0.9), mat=B.plain("bbg", (0.04, 0.025, 0.02), 0.6, metallic=0.3))
            B.bevel(b, 0.4, 6)
        elif part == "fill":
            b = B.box((8.9, 0.3, 0.75), loc=(0, -0.1, 0), mat=B.molten("bfill", 14, crust=0.2, scale=4))
            B.bevel(b, 0.35, 6)
        else:
            frame_box(9.5, 1.45, 0.3, 0.4, (0, -0.3, 0), B.patina_metal("bbrass", B.PAL["brass"], amount=0.15, rough=0.22), 0.13)
            for x in (-4.5, 4.5):
                B.gear(0.6, 0.3, 10, 0.12, hole=0.12, spokes=0, loc=(x, -0.45, 0), rot=R90, mat=B.metal("bcop", B.PAL["copper"], 0.25))
        B.render(os.path.join(out, "bar_%s.png" % part))


if __name__ == "__main__":
    out = sys.argv[1]
    ids = sys.argv[2:] or ["ui_frame", "ui_logo", *TIERS, "coin", "ui_bar"]
    os.makedirs(out, exist_ok=True)
    for sid in ids:
        if sid == "coin":
            coin(out)
        elif sid == "ui_bar":
            ui_bar(out)
        else:
            {"ui_frame": ui_frame, "ui_logo": ui_logo}.get(sid, lambda: win_plaque(sid))()
            B.render(os.path.join(out, sid + ".png"))
        print("rendered", sid, flush=True)
    with open(os.path.join(out, "frame_meta.json"), "w") as fh:
        json.dump(FRAME, fh)
