"""Draw the sample images the landing page traces.

Minimal pixel art on the brand palette. Each image is drawn on a small grid and
scaled up with nearest-neighbour, so the grid stays visible. `hard.png` is the
one exception: a smooth, noisy gradient, there to show what a heavy trace costs.

Run: python3 brand/art/make-sources.py   (needs Pillow)
Writes brand/art/src/*.png
"""

import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

INK = (15, 17, 21)
BLUE = (124, 196, 255)
DEEP = (13, 98, 184)
GREY = (154, 161, 173)
PAPER = (236, 238, 242)

OUT = Path(__file__).parent / "src"
OUT.mkdir(exist_ok=True)


def grid(w, h, bg):
    img = Image.new("RGB", (w, h), bg)
    return img, ImageDraw.Draw(img)


def save(img, name, scale):
    img.resize((img.width * scale, img.height * scale), Image.NEAREST).save(
        OUT / name, optimize=True
    )


# Logo: a badge on a 16x16 grid.
img, d = grid(16, 16, PAPER)
d.rectangle((2, 2, 13, 13), fill=INK)
d.rectangle((7, 8, 8, 12), fill=BLUE)
d.rectangle((4, 5, 7, 7), fill=BLUE)
d.rectangle((8, 4, 11, 6), fill=BLUE)
d.point([(4, 5), (11, 4)], fill=INK)
save(img, "logo.png", 32)

# Icon: a heart on a 12x12 grid.
img, d = grid(12, 12, PAPER)
d.rectangle((2, 3, 9, 5), fill=DEEP)
d.rectangle((3, 2, 4, 2), fill=DEEP)
d.rectangle((7, 2, 8, 2), fill=DEEP)
d.rectangle((3, 6, 8, 6), fill=DEEP)
d.rectangle((4, 7, 7, 7), fill=DEEP)
d.rectangle((5, 8, 6, 8), fill=DEEP)
d.point([(3, 3), (3, 4)], fill=BLUE)
save(img, "icon.png", 40)

# Scene: a night sky, a moon, two hills and a house, on a 48x27 grid.
img, d = grid(48, 27, INK)
d.ellipse((34, 3, 41, 10), fill=PAPER)
d.ellipse((37, 3, 43, 9), fill=INK)
for x, y in [(6, 4), (14, 8), (22, 3), (28, 9), (44, 14), (3, 12)]:
    d.point((x, y), fill=GREY)
d.polygon([(0, 27), (0, 19), (10, 15), (22, 20), (30, 27)], fill=DEEP)
d.polygon([(18, 27), (30, 18), (40, 16), (48, 20), (48, 27)], fill=(27, 63, 110))
d.rectangle((9, 17, 17, 22), fill=PAPER)
d.polygon([(8, 17), (13, 12), (18, 17)], fill=BLUE)
d.rectangle((12, 19, 14, 22), fill=INK)
d.rectangle((15, 18, 16, 19), fill=BLUE)
save(img, "scene.png", 16)

# Hard: smooth blobs and noise. Not a good trace, and meant not to be.
random.seed(7)
small = Image.new("RGB", (12, 12))
px = small.load()
for y in range(12):
    for x in range(12):
        t = y / 11
        base = (int(15 + 200 * t), int(40 + 90 * (1 - t)), int(110 + 80 * (1 - t)))
        n = random.randint(-10, 10)
        px[x, y] = tuple(max(0, min(255, c + n)) for c in base)
big = small.resize((320, 320), Image.BICUBIC).filter(ImageFilter.GaussianBlur(1.2))
big.save(OUT / "hard.png", optimize=True)

print("wrote", sorted(p.name for p in OUT.iterdir()))
