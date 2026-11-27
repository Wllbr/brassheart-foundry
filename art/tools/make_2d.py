"""2D art made in code (numpy + PIL): particle sprites, the gold bitmap font, and the press-to-continue line.

Usage: python3 art/tools/make_2d.py OUT_DIR
Writes particles_*.png, press_continue.png, and goldFont/gold.xml + gold.png (AngelCode BMFont, face "gold").
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

FONT = os.path.join(os.path.dirname(__file__), "..", "fonts", "AlfaSlabOne-Regular.ttf")


def radial(size, falloff, color, core=None):
    y, x = np.mgrid[0:size, 0:size].astype(np.float32)
    d = np.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2)
    a = np.clip(1 - d, 0, 1) ** falloff
    rgb = np.ones((size, size, 3), np.float32) * np.array(color, np.float32)
    if core:
        c = np.clip(1 - d / core, 0, 1)[..., None]
        rgb = rgb * (1 - c) + c * np.array([1.0, 0.97, 0.85])
    return Image.fromarray((np.dstack([rgb, a]) * 255).astype(np.uint8), "RGBA")


def spark(size=64):
    """Hot streak: a stretched glow with a white core."""
    im = radial(size, 2.0, (1.0, 0.55, 0.15), core=0.25)
    return im.resize((size // 3, size), Image.LANCZOS)


def steam(size=128, seed=1):
    rng = np.random.default_rng(seed)
    noise = rng.random((size // 8, size // 8)).astype(np.float32)
    n = np.asarray(Image.fromarray((noise * 255).astype(np.uint8)).resize((size, size), Image.BICUBIC)).astype(np.float32) / 255
    y, x = np.mgrid[0:size, 0:size].astype(np.float32)
    d = np.hypot(x - size / 2, y - size / 2) / (size / 2)
    a = np.clip(1 - d, 0, 1) ** 1.6 * (0.5 + 0.5 * n) * 0.8
    rgb = np.ones((size, size, 3), np.float32) * np.array([0.95, 0.9, 0.85])
    return Image.fromarray((np.dstack([rgb, a]) * 255).astype(np.uint8), "RGBA")


def gold_text(text, size, pad=12, spacing=0, vref=None):
    """Gold-gradient slab lettering with a dark outline and a soft shadow (Alfa Slab One, OFL)."""
    font = ImageFont.truetype(FONT, size)
    bbox = list(font.getbbox(text))
    if vref:  # fixed vertical box so every glyph of a font shares one gradient
        vb = font.getbbox(vref)
        bbox[1], bbox[3] = vb[1], vb[3]
    w, h = bbox[2] - bbox[0] + 2 * pad + spacing * len(text), bbox[3] - bbox[1] + 2 * pad
    mask = Image.new("L", (w, h))
    d = ImageDraw.Draw(mask)
    x = pad - bbox[0]
    for ch in text:
        d.text((x, pad - bbox[1]), ch, font=font, fill=255)
        x += font.getlength(ch) + spacing
    stroke = mask.filter(ImageFilter.MaxFilter(2 * max(1, size // 14) + 1))
    shadow = stroke.filter(ImageFilter.GaussianBlur(size / 14))
    y = np.linspace(0, 1, h)[:, None]
    # gold ramp: bright cream top, rich gold middle, deep amber bottom, with a hard horizon band
    top = np.array([1.0, 0.97, 0.78])
    mid = np.array([1.0, 0.78, 0.25])
    bot = np.array([0.78, 0.38, 0.06])
    t = np.clip(y, 0, 1)[..., None]
    grad = np.where(t < 0.5, top * (1 - t * 2) + mid * (t * 2), mid * (1 - (t - 0.5) * 2) + bot * ((t - 0.5) * 2))
    grad = np.broadcast_to(grad, (h, w, 3))
    m = np.asarray(mask, np.float32)[..., None] / 255
    s = np.asarray(stroke, np.float32)[..., None] / 255
    sh = np.asarray(shadow, np.float32)[..., None] / 255
    outline = np.array([0.2, 0.07, 0.02])
    rgb = grad * m + outline * (1 - m)
    a = np.clip(np.maximum(s, sh * 0.6), 0, 1)
    return Image.fromarray((np.dstack([rgb, a]) * 255).astype(np.uint8), "RGBA")


def bitmap_font(out_dir, face="gold", size=96):
    """AngelCode BMFont (XML) so the game's BitmapText can use fontFamily 'gold'."""
    chars = "0123456789.,:-+xX$€£¥%/!?'&() ABCDEFGHIJKLMNOPQRSTUVWXYZ"
    glyphs = []
    for ch in chars:
        if ch == " ":
            glyphs.append((ch, None))
            continue
        glyphs.append((ch, gold_text(ch, size, pad=10, vref="H$gy,")))
    cols = 10
    cell_w = max(g.width for _, g in glyphs if g) + 2
    cell_h = max(g.height for _, g in glyphs if g) + 2
    rows = (len(glyphs) + cols - 1) // cols
    sheet = Image.new("RGBA", (cols * cell_w, rows * cell_h))
    font = ImageFont.truetype(FONT, size)
    ascent, _ = font.getmetrics()
    lines = []
    for i, (ch, g) in enumerate(glyphs):
        x, y = (i % cols) * cell_w, (i // cols) * cell_h
        adv = int(font.getlength(ch)) + 4
        if g is None:
            lines.append(f'<char id="{ord(ch)}" x="0" y="0" width="0" height="0" xoffset="0" yoffset="0" xadvance="{adv}" page="0" chnl="15"/>')
            continue
        sheet.paste(g, (x, y))
        bb = (font.getbbox(ch)[0], font.getbbox("H$gy,")[1])
        lines.append(
            f'<char id="{ord(ch)}" x="{x}" y="{y}" width="{g.width}" height="{g.height}" xoffset="{bb[0] - 10}" yoffset="{bb[1] - 10}" xadvance="{adv}" page="0" chnl="15"/>'
        )
    os.makedirs(out_dir, exist_ok=True)
    sheet.save(os.path.join(out_dir, f"{face}.png"))
    xml = f"""<?xml version="1.0"?>
<font>
  <info face="{face}" size="{size}" bold="0" italic="0" charset="" unicode="1" stretchH="100" smooth="1" aa="1" padding="0,0,0,0" spacing="1,1"/>
  <common lineHeight="{int(size * 1.25)}" base="{ascent}" scaleW="{sheet.width}" scaleH="{sheet.height}" pages="1" packed="0"/>
  <pages><page id="0" file="{face}.png"/></pages>
  <chars count="{len(lines)}">
    {chr(10).join('    ' + ln for ln in lines).strip()}
  </chars>
</font>
"""
    with open(os.path.join(out_dir, f"{face}.xml"), "w") as fh:
        fh.write(xml)


if __name__ == "__main__":
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    radial(64, 2.2, (1.0, 0.45, 0.08), core=0.18).save(os.path.join(out, "particle_ember.png"))
    radial(128, 1.6, (1.0, 0.6, 0.2)).save(os.path.join(out, "particle_glow.png"))
    spark().save(os.path.join(out, "particle_spark.png"))
    steam().save(os.path.join(out, "particle_steam.png"))
    gold_text("PRESS ANYWHERE TO CONTINUE", 64, pad=16, spacing=2).save(os.path.join(out, "press_continue.png"))
    bitmap_font(os.path.join(out, "goldFont"))
    print("2d art written to", out)
