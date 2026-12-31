"""Turns art/raw/ (tools/art.ts) into what the stage draws: each pose cut off its green, trimmed, 900 px tall; each set
cropped inside any frame the model drew round it, with a small blurred copy to fill the rest of a tall screen.

    python3 content/videos/blood/tools/cut.py
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ART = Path(__file__).resolve().parents[1] / "art"
SETS = ("graveyard", "library", "doorway")

for path in sorted((ART / "raw").glob("*.png")):
    name = path.stem
    if name.endswith("_ref"):
        continue
    img = Image.open(path).convert("RGB")
    if name in SETS:
        edge = 0 if name == "library" else 46
        w, h = img.size
        img = img.crop((edge, edge, w - edge, h - edge)).resize((1080, 1350), Image.LANCZOS)
        img.save(ART / f"{name}.jpg", quality=86)
        img.resize((270, 480)).filter(ImageFilter.GaussianBlur(12)).save(ART / f"amb_{name}.jpg", quality=80)
        continue
    a = np.asarray(img).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    other = np.maximum(r, b)
    alpha = np.clip(1 - (g - other - 24) / 110, 0, 1)
    a[..., 1] = np.minimum(g, other + 6)  # no green left on the edges
    cut = Image.fromarray(np.dstack([a, alpha * 255]).astype(np.uint8), "RGBA")
    solid = Image.fromarray(((alpha > 0.5) * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3))
    cut = cut.crop(solid.getbbox())
    cut = cut.resize((round(cut.width * 900 / cut.height), 900), Image.LANCZOS)
    cut.save(ART / f"{name}.webp", quality=88, method=6)
    print(name, cut.size)
