"""Pack rendered art into PixiJS texture atlases (TexturePacker JSON hash format) for the game.

Usage: python3 art/tools/pack.py RENDER_DIR ASSET_DIR
RENDER_DIR holds symbols/, bg/, ui/ and 2d/ from the render scripts. ASSET_DIR is
frontend/apps/brassheart/static/assets/brassheart.
"""
import json
import os
import shutil
import sys

from PIL import Image


def pack(items, out_png, max_w=2048, pad=2):
    """Shelf-pack [(name, Image)] into one sheet; write PNG + Pixi JSON next to it."""
    items = sorted(items, key=lambda it: -it[1].height)
    x = y = shelf_h = 0
    pos = {}
    width = 0
    for name, im in items:
        if x + im.width > max_w:
            x, y, shelf_h = 0, y + shelf_h + pad, 0
        pos[name] = (x, y)
        x += im.width + pad
        width = max(width, x)
        shelf_h = max(shelf_h, im.height)
    height = y + shelf_h
    sheet = Image.new("RGBA", (width, height))
    frames = {}
    for name, im in items:
        px, py = pos[name]
        sheet.paste(im, (px, py))
        frames[name] = {
            "frame": {"x": px, "y": py, "w": im.width, "h": im.height},
            "rotated": False,
            "trimmed": False,
            "spriteSourceSize": {"x": 0, "y": 0, "w": im.width, "h": im.height},
            "sourceSize": {"w": im.width, "h": im.height},
        }
    sheet.save(out_png, optimize=True)
    meta = {"image": os.path.basename(out_png), "format": "RGBA8888", "size": {"w": width, "h": height}, "scale": "1"}
    with open(out_png[:-4] + ".json", "w") as fh:
        json.dump({"frames": frames, "meta": meta}, fh, indent=1)
    return width, height


def load(path, size=None):
    im = Image.open(path).convert("RGBA")
    if size:
        im = im.resize(size, Image.LANCZOS)
    return im


def main(src, dst):
    os.makedirs(dst, exist_ok=True)
    # symbols: 256 px each (drawn at 120 game units, so crisp up to ~2x)
    sym = [(f[:-4] + ".png", load(os.path.join(src, "symbols", f), (256, 256))) for f in sorted(os.listdir(os.path.join(src, "symbols"))) if f.startswith("sym_") and f.endswith(".png")]
    print("symbols", pack(sym, os.path.join(dst, "symbols.png")))
    # ui: frame, logo, plaques, bar, press text, particles
    ui = os.path.join(src, "ui")
    items = []
    for f, size in (
        ("ui_frame.png", (1230, 900)),
        ("ui_logo.png", (1200, 675)),
        ("win_nice.png", (700, 320)),
        ("win_big.png", (1050, 480)),
        ("win_huge.png", (1050, 480)),
        ("win_mega.png", (1050, 480)),
        ("win_max.png", (1050, 480)),
        ("bar_bg.png", (492, 87)),
        ("bar_fill.png", (492, 87)),
        ("bar_frame.png", (492, 87)),
        ("char_brassheart.png", (450, 550)),
    ):
        items.append((f, load(os.path.join(ui, f), size)))
    for f in ("press_continue.png", "particle_ember.png", "particle_glow.png", "particle_spark.png", "particle_steam.png"):
        items.append((f, load(os.path.join(src, "2d", f))))
    print("ui", pack(items, os.path.join(dst, "ui.png")))
    # coins: spin frames, one sheet ('spriteSheet' asset, frames in order)
    coins = [(f, load(os.path.join(ui, f), (96, 96))) for f in sorted(os.listdir(ui)) if f.startswith("coin_")]
    print("coins", pack(coins, os.path.join(dst, "coins.png")))
    # backgrounds as JPEG (opaque, big)
    for f in sorted(os.listdir(os.path.join(src, "bg"))):
        if f.endswith(".png"):
            Image.open(os.path.join(src, "bg", f)).convert("RGB").save(os.path.join(dst, f[:-4] + ".jpg"), quality=86, optimize=True, progressive=True)
    # gold bitmap font
    shutil.copytree(os.path.join(src, "2d", "goldFont"), os.path.join(dst, "goldFont"), dirs_exist_ok=True)
    with open(os.path.join(src, "ui", "frame_meta.json")) as fh:
        meta = json.load(fh)
    print("frame meta", meta)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
