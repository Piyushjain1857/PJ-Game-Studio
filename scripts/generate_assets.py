#!/usr/bin/env python3
"""Generate original high-resolution portal artwork assets for PJ Color Rush."""

import os
import random
from PIL import Image, ImageDraw, ImageFilter, ImageFont

OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets")
COLORS = [
    (0, 240, 255),   # Cyan
    (255, 45, 149),  # Magenta
    (255, 230, 0),   # Solar Gold
    (157, 77, 255),  # Electric Violet
]

FONT_CANDIDATES = [
    "/System/Library/Fonts/Supplemental/Arial Black.ttf",
    "/System/Library/Fonts/Supplemental/Impact.ttf",
    "/System/Library/Fonts/Helvetica.ttc",
    "/System/Library/Fonts/SFNS.ttf",
]


def load_font(size):
    for path in FONT_CANDIDATES:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, max(12, int(size)))
            except Exception:
                pass
    return ImageFont.load_default()


def fit_font(draw, lines, max_w, start_sz):
    sz = int(start_sz)
    while sz > 14:
        font = load_font(sz)
        widest = 0
        for line in lines:
            bbox = draw.textbbox((0, 0), line, font=font)
            widest = max(widest, bbox[2] - bbox[0])
        if widest <= max_w:
            return font
        sz = int(sz * 0.9)
    return load_font(14)


def make_gradient(w, h):
    img = Image.new("RGBA", (w, h))
    px = img.load()
    c_top = (8, 7, 26)
    c_bot = (29, 10, 56)
    for y in range(h):
        t = y / max(1, h - 1)
        r = int(c_top[0] + (c_bot[0] - c_top[0]) * t)
        g = int(c_top[1] + (c_bot[1] - c_top[1]) * t)
        b = int(c_top[2] + (c_bot[2] - c_top[2]) * t)
        for x in range(w):
            px[x, y] = (r, g, b, 255)
    return img


def draw_starfield(base, seed=42):
    rng = random.Random(seed)
    w, h = base.size
    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    count = max(45, (w * h) // 14000)
    for _ in range(count):
        x = rng.randint(0, w - 1)
        y = rng.randint(0, h - 1)
        rad = rng.choice([1, 1, 2, 3])
        alpha = rng.randint(70, 210)
        col = rng.choice([(255, 255, 255), (170, 240, 255), (255, 190, 235)])
        d.ellipse((x - rad, y - rad, x + rad, y + rad), fill=col + (alpha,))
    grid_step = max(48, min(w, h) // 10)
    for x in range(0, w, grid_step):
        d.line([(x, 0), (x, h)], fill=(255, 255, 255, 10), width=1)
    for y in range(0, h, grid_step):
        d.line([(0, y), (w, y)], fill=(255, 255, 255, 10), width=1)
    return Image.alpha_composite(base, overlay)


def draw_neon_arc_ring(layer_glow, layer_sharp, cx, cy, r, thickness, start_deg=0):
    dg = ImageDraw.Draw(layer_glow)
    ds = ImageDraw.Draw(layer_sharp)
    bbox = (cx - r, cy - r, cx + r, cy + r)
    for k in range(4):
        a0 = start_deg + k * 90 + 3
        a1 = start_deg + (k + 1) * 90 - 3
        col = COLORS[k]
        dg.arc(bbox, a0, a1, fill=col + (210,), width=int(thickness * 1.45))
        ds.arc(bbox, a0, a1, fill=col + (255,), width=thickness)


def draw_symbol(draw, kind, cx, cy, s, fill=(7, 6, 15, 230)):
    if kind == 0:
        draw.ellipse((cx - s, cy - s, cx + s, cy + s), outline=fill, width=max(2, int(s * 0.34)))


def render_artwork(w, h, include_title=True, layout="landscape"):
    sw, sh = w * 2, h * 2
    base = draw_starfield(make_gradient(sw, sh), seed=w + h)
    glow = Image.new("RGBA", (sw, sh), (0, 0, 0, 0))
    sharp = Image.new("RGBA", (sw, sh), (0, 0, 0, 0))

    min_dim = min(sw, sh)
    if layout == "landscape" and include_title:
        ring_cx = int(sw * 0.72)
        ring_cy = int(sh * 0.5)
        ring_r = int(min(sw * 0.22, sh * 0.35))
    elif layout == "portrait" and include_title:
        ring_cx = int(sw * 0.5)
        ring_cy = int(sh * 0.64)
        ring_r = int(min_dim * 0.31)
    elif layout == "square" and include_title:
        ring_cx = int(sw * 0.5)
        ring_cy = int(sh * 0.64)
        ring_r = int(min_dim * 0.27)
    else:
        ring_cx = int(sw * 0.5)
        ring_cy = int(sh * 0.5)
        ring_r = int(min_dim * 0.35)

    thick = max(12, int(ring_r * 0.17))

    draw_neon_arc_ring(glow, sharp, ring_cx, ring_cy, ring_r, thick, start_deg=-32)
    draw_neon_arc_ring(glow, sharp, ring_cx, ring_cy, int(ring_r * 0.63), max(8, int(thick * 0.68)), start_deg=25)

    ball_r = max(12, int(ring_r * 0.22))
    dg = ImageDraw.Draw(glow)
    ds = ImageDraw.Draw(sharp)

    for i in range(5):
        ty = ring_cy + ball_r + i * int(ball_r * 0.45)
        tr = max(4, int(ball_r * (0.58 - i * 0.08)))
        alpha = max(35, 190 - i * 32)
        dg.ellipse((ring_cx - tr, ty - tr, ring_cx + tr, ty + tr), fill=(0, 240, 255, alpha))

    dg.ellipse((ring_cx - ball_r * 1.4, ring_cy - ball_r * 1.4, ring_cx + ball_r * 1.4, ring_cy + ball_r * 1.4), fill=(0, 240, 255, 160))
    ds.ellipse((ring_cx - ball_r, ring_cy - ball_r, ring_cx + ball_r, ring_cy + ball_r), fill=(0, 240, 255, 255), outline=(255, 255, 255, 235), width=max(2, ball_r // 6))
    draw_symbol(ds, 0, ring_cx, ring_cy, int(ball_r * 0.44))

    # Title typography (strictly title only, safely bounded inside non-overlapping zones)
    if include_title:
        lines = ["PJ COLOR", "RUSH"]
        if layout == "landscape":
            max_text_w = int(sw * 0.40)
            font = fit_font(ds, lines, max_text_w, min_dim * 0.145)
            tx = int(sw * 0.07)
            b1 = ds.textbbox((0, 0), lines[0], font=font)
            line_h = b1[3] - b1[1]
            ty1 = int(sh * 0.5 - line_h * 1.15)
            ty2 = int(sh * 0.5 + line_h * 0.12)
            dg.text((tx, ty1 + 4), lines[0], font=font, fill=(0, 240, 255, 185))
            dg.text((tx, ty2 + 4), lines[1], font=font, fill=(255, 45, 149, 185))
            ds.text((tx, ty1), lines[0], font=font, fill=(255, 255, 255, 255))
            ds.text((tx, ty2), lines[1], font=font, fill=(255, 230, 0, 255))
        else:
            max_text_w = int(sw * 0.82)
            font = fit_font(ds, lines, max_text_w, sw * 0.135)
            b1 = ds.textbbox((0, 0), lines[0], font=font)
            b2 = ds.textbbox((0, 0), lines[1], font=font)
            line_h = b1[3] - b1[1]
            ty1 = int(sh * (0.10 if layout == "portrait" else 0.07))
            ty2 = ty1 + int(line_h * 1.22)
            tx1 = (sw - (b1[2] - b1[0])) // 2
            tx2 = (sw - (b2[2] - b2[0])) // 2
            dg.text((tx1, ty1 + 4), lines[0], font=font, fill=(0, 240, 255, 190))
            dg.text((tx2, ty2 + 4), lines[1], font=font, fill=(255, 45, 149, 190))
            ds.text((tx1, ty1), lines[0], font=font, fill=(255, 255, 255, 255))
            ds.text((tx2, ty2), lines[1], font=font, fill=(255, 230, 0, 255))

    glow = glow.filter(ImageFilter.GaussianBlur(radius=max(5, min_dim // 45)))
    combined = Image.alpha_composite(base, glow)
    combined = Image.alpha_composite(combined, sharp)
    return combined.resize((w, h), Image.Resampling.LANCZOS).convert("RGB")


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    specs = [
        ("cover-landscape-1920x1080.png", 1920, 1080, True, "landscape"),
        ("cover-portrait-800x1200.png", 800, 1200, True, "portrait"),
        ("cover-square-800x800.png", 800, 800, True, "square"),
        ("icon-512x512.png", 512, 512, False, "square"),
        ("thumb-512x384.png", 512, 384, True, "landscape"),
        ("thumb-200x120.png", 200, 120, True, "landscape"),
        ("promo-1280x720.png", 1280, 720, True, "landscape"),
        ("promo-1280x550.png", 1280, 550, True, "landscape"),
    ]
    for name, w, h, title, layout in specs:
        path = os.path.join(OUT_DIR, name)
        img = render_artwork(w, h, include_title=title, layout=layout)
        img.save(path, format="PNG", optimize=True)
        print(f"Generated {name}: {img.size[0]}x{img.size[1]} ({os.path.getsize(path)} bytes)")


if __name__ == "__main__":
    main()
