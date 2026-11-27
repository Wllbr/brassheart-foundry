"""Render Brassheart, the foundry's automaton smith (Blender, Cycles), as a transparent bust.

Usage: python3 art/tools/render_character.py OUT_DIR
A grown-up brass automaton: boiler chest with the molten heart in a porthole, riveted helmet with
glowing goggle eyes and a moustache-like steam grille, chimney stack, heavy pauldrons, and a hammer
over the shoulder. Built from primitives so it stays fully original.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import blib as B  # noqa: E402

R90 = (math.pi / 2, 0, 0)


def brassheart():
    B.reset((900, 1100), samples=96)
    B.camera(loc=(1.6, -18, 1.2), target=(1.0, 0, 0.9), lens=52)
    B.studio(2.4, key=1500, under=800, rim=1200)
    brass = B.patina_metal("brass", B.PAL["brass"], amount=0.2, rough=0.24)
    copper = B.metal("copper", B.PAL["copper"], 0.24)
    iron = B.metal("iron", (0.08, 0.07, 0.065), 0.38)
    leather = B.plain("leather", (0.22, 0.09, 0.04), 0.55)
    hot = B.molten("hot", 12, crust=0.3, scale=6)
    eye = B.emission("eye", (1.0, 0.55, 0.12), 6)
    glass = B.glass("glass", (1, 0.9, 0.75))

    # torso: barrel boiler, slightly tapered, with copper bands and rivets
    B.cone(2.1, 2.4, 3.2, loc=(0, 0, -1.2), mat=brass)
    for z in (-2.5, -1.2, 0.2):
        B.torus(2.2 + 0.09 * (z + 2.5), 0.09, loc=(0, 0, z), mat=copper)
    for i in range(10):
        a = math.pi + i * math.pi / 9
        for z in (-2.3, 0.05):
            B.sphere(0.07, loc=(2.32 * math.cos(a), 2.32 * math.sin(a), z), mat=copper)
    # shoulders / collar
    B.cyl(2.5, 0.5, loc=(0, 0, 0.55), mat=iron)
    B.bevel(B.cyl(1.0, 0.6, loc=(0, 0, 1.0), mat=copper), 0.08, 3)
    for sx in (-1, 1):
        B.sphere(1.15, loc=(sx * 2.55, 0, 0.35), scale=(1.0, 1.0, 0.8), mat=brass)
        B.torus(1.0, 0.1, loc=(sx * 2.55, -0.1, 0.35), rot=(0, sx * 0.9, 0), mat=copper)
        B.cyl(0.55, 2.2, loc=(sx * 2.9, 0, -1.3), rot=(0, sx * 0.2, 0), mat=iron)
    # heart porthole in the chest
    B.torus(0.85, 0.16, loc=(0, -2.25, -0.95), rot=R90, mat=copper)
    B.cyl(0.8, 0.2, loc=(0, -2.15, -0.95), rot=R90, mat=iron)
    B.slab(B.heart_outline(0.62), 0.15, loc=(0, -2.3, -0.95), rot=R90, mat=hot, bev=0.04, seg=3)
    B.pillow(B.heart_outline(0.6), 0.18, loc=(0, -2.38, -0.95), rot=R90, mat=hot)
    B.cyl(0.82, 0.04, loc=(0, -2.5, -0.95), rot=R90, mat=glass)
    for i in range(8):
        a = i * math.pi / 4
        B.sphere(0.06, loc=(0.85 * math.cos(a), -2.48, -0.95 + 0.85 * math.sin(a)), mat=brass)
    B.light("POINT", (0, -3.4, -0.95), 120, (1, 0.4, 0.1), 0.4)

    # head: riveted helmet dome over a jaw box
    B.sphere(1.25, loc=(0, 0, 2.35), scale=(1, 0.95, 1.05), mat=brass)
    jaw = B.box((2.0, 1.9, 1.0), loc=(0, -0.1, 1.55), mat=brass)
    B.bevel(jaw, 0.3, 5)
    B.torus(1.27, 0.08, loc=(0, 0, 2.15), mat=copper)
    B.box((0.22, 2.4, 1.5), loc=(0, 0.05, 2.75), mat=copper)  # crest ridge
    # visor band with goggle eyes
    B.box((2.4, 0.4, 0.42), loc=(0, -1.05, 2.15), mat=iron)
    for sx in (-1, 1):
        B.cyl(0.36, 0.35, loc=(sx * 0.52, -1.25, 2.15), rot=R90, mat=copper)
        B.cyl(0.27, 0.1, loc=(sx * 0.52, -1.42, 2.15), rot=R90, mat=eye)
        B.torus(0.33, 0.06, loc=(sx * 0.52, -1.45, 2.15), rot=R90, mat=brass)
        B.light("POINT", (sx * 0.52, -1.9, 2.15), 8, (1, 0.5, 0.1), 0.1)
    # steam grille "moustache" mouth
    for k in range(5):
        B.cyl(0.06, 1.0, loc=(0, -1.07, 1.45 + k * 0.12 - 0.24), rot=(0, math.pi / 2, 0), mat=iron)
    for sx in (-1, 1):
        B.cyl(0.18, 0.35, loc=(sx * 1.05, -0.2, 1.75), rot=(0, math.pi / 2, 0), mat=copper)  # ear valves
    # chimney stack on the head with a cap
    B.cyl(0.32, 1.1, loc=(0.55, 0.25, 3.6), rot=(0, 0.15, 0), mat=iron)
    B.cone(0.48, 0.32, 0.25, loc=(0.63, 0.25, 4.2), rot=(0, 0.15, 0), mat=copper)

    # hammer over the right shoulder
    B.cyl(0.13, 4.6, loc=(3.1, 0.6, 1.6), rot=(0, 0.55, 0), mat=leather)
    head = B.box((0.85, 0.8, 2.0), loc=(4.3, 0.6, 3.56), rot=(0, 0.55 + math.pi / 2, 0), mat=iron)
    B.bevel(head, 0.1, 3)
    B.cyl(0.45, 0.2, loc=(5.15, 0.6, 3.04), rot=(0, 0.55 + math.pi / 2, 0), mat=hot)
    B.light("POINT", (5.4, -0.6, 3.0), 60, (1, 0.4, 0.1), 0.3)


if __name__ == "__main__":
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    brassheart()
    B.render(os.path.join(out, "char_brassheart.png"))
    print("rendered char_brassheart", flush=True)
